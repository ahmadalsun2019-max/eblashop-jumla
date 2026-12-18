/* إيبلا شوب · قص خلفية صورة المنتج
   نموذج مفتوح المصدر (U²-Net «silueta») يعمل على خادمنا نفسه: لا مزوّد خارجي ولا مفتاح، ويعمل من أي بلد.
   المتصفح يرسل نسخة مصغّرة 320×320 من الصورة، والخادم يعيد قناعًا رماديًا بالحجم نفسه، ثم يركّب المتصفح
   الصورة الأصلية على الخلفية الموحّدة. إن غاب النموذج أو ضاقت الذاكرة يعود التطبيق إلى القص البسيط على الجهاز. */
'use strict';
const fs = require('fs'), path = require('path');
const N = 320, PX = N * N;
const MODEL = process.env.CUTOUT_MODEL || path.join(__dirname, '..', 'models', 'silueta.onnx');
const THREADS = Math.max(1, Math.min(4, Number(process.env.CUTOUT_THREADS) || 2));
const MIN_FREE_MB = Number(process.env.CUTOUT_MIN_FREE_MB) || 650;
const IDLE_MS = 3 * 60000;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

let ort = null, session = null, loading = null, idleT = null, waiting = 0, chain = Promise.resolve();

function fail(code, msg){ const e = new Error(msg || code); e.code = code; return e; }
function freeMb(){
  try { const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8')); if (m) return Math.round(Number(m[1]) / 1024); } catch (e) {}
  return Math.round(require('os').freemem() / 1048576);
}
function available(){
  if (!fs.existsSync(MODEL)) return false;
  try { require.resolve('onnxruntime-node'); return true; } catch (e) { return false; }
}
async function getSession(){
  if (session) return session;
  if (!loading) loading = (async () => {
    if (!fs.existsSync(MODEL)) throw fail('NOMODEL');
    try { ort = require('onnxruntime-node'); } catch (e) { throw fail('NORUNTIME'); }
    /* النموذج يحتاج نحو نصف غيغابايت: لا نحمّله إن لم تتوفر الذاكرة، حتى لا يتأثر المتجر */
    if (freeMb() < MIN_FREE_MB) throw fail('LOWMEM');
    session = await ort.InferenceSession.create(MODEL, { intraOpNumThreads: THREADS, interOpNumThreads: 1, executionMode: 'sequential', graphOptimizationLevel: 'all' });
    return session;
  })().finally(() => { loading = null; });
  return loading;
}
/* النموذج يُفرَّغ من الذاكرة بعد دقائق من آخر استعمال */
function touch(){
  clearTimeout(idleT);
  idleT = setTimeout(() => { const s = session; session = null; if (s && s.release) Promise.resolve(s.release()).catch(() => {}); }, IDLE_MS);
  if (idleT.unref) idleT.unref();
}
async function run(rgb){
  const s = await getSession();
  const f = new Float32Array(3 * PX);
  let mx = 1; for (let i = 0; i < rgb.length; i++) if (rgb[i] > mx) mx = rgb[i];
  for (let i = 0; i < PX; i++) for (let c = 0; c < 3; c++) f[c * PX + i] = (rgb[i * 3 + c] / mx - MEAN[c]) / STD[c];
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, N, N]) });
  const d = out[s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < PX; i++){ const v = d[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  const m = Buffer.alloc(PX), r = hi - lo || 1;
  for (let i = 0; i < PX; i++) m[i] = Math.round((d[i] - lo) / r * 255);
  touch();
  return m;
}
/* صورة واحدة في كل مرة، وطابور قصير: المعالجة تستهلك المعالج كله لنحو ثانية */
function mask(rgb){
  if (!Buffer.isBuffer(rgb) || rgb.length !== PX * 3) return Promise.reject(fail('BADINPUT'));
  if (waiting >= 3) return Promise.reject(fail('BUSY'));
  waiting++;
  const p = chain.then(() => run(rgb));
  chain = p.catch(() => {});
  return p.finally(() => { waiting--; });
}
function mount(app, d){
  app.post('/api/img/cutout', d.wrap(async (req, res) => {
    const me = await d.auth(req);
    if (!me || !['owner', 'staff', 'supplier'].includes(me.role)) return d.bad(res, 'لفريق إيبلا شوب فقط', 403);
    if (d.throttled('cut:' + me.phone, 150)) return d.bad(res, 'طلبات كثيرة، انتظر ربع ساعة', 429);
    const b64 = String((req.body && req.body.rgb) || '');
    if (b64.length !== Math.ceil(PX * 3 / 3) * 4 || !/^[A-Za-z0-9+/]+=*$/.test(b64)) return d.bad(res, 'صورة غير صالحة', 422);
    try {
      const m = await mask(Buffer.from(b64, 'base64'));
      res.json({ ok: true, n: N, mask: m.toString('base64') });
    } catch (e) {
      if (['NOMODEL', 'NORUNTIME', 'LOWMEM', 'BUSY'].includes(e.code)) return d.bad(res, 'قص الخلفية على الخادم غير متاح الآن', 503);
      if (e.code === 'BADINPUT') return d.bad(res, 'صورة غير صالحة', 422);
      throw e;
    }
  }));
}
module.exports = { mount, mask, available, N, MODEL };
