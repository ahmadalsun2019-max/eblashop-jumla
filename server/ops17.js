/* إيبلا شوب · إضافات 17 كانون الأول 2026 على الخادم:
   1) تقرير يومي وتنبيه امتلاء القرص على تلغرام (البند 36).
   2) مكان جاهز لـ API شركة الشحن: تتبّع الشحنة (البند 112). يعمل فقط حين تُضبط متغيرات البيئة.
   3) مكان جاهز لمزوّد ذكاء اصطناعي يرد باسم شيخ الكار (البند 113). مطفأ افتراضيًا.

   كل المفاتيح من متغيرات البيئة على الخادم (GitHub Secrets)، ولا تُكتب في المستودع ولا تصل إلى المتصفح.

   --- API شركة الشحن ---
   SHIP_API_TRACK_URL   رابط الاستعلام عن شحنة، ومكان رقم الشحنة فيه {n}. مثال: https://api.example.com/v1/shipments/{n}
   SHIP_API_KEY         مفتاح الشركة
   SHIP_API_AUTH        اسم الترويسة التي يُرسَل فيها المفتاح (الافتراضي Authorization مع Bearer)
   SHIP_API_STATUS      مسار حقل الحالة في رد الشركة، بالنقاط. مثال: data.status_text (وإن تُرك نبحث في الحقول الشائعة)
   حين تصل وثائق الشركة تُضبط هذه القيم فقط. وإن اختلف شكل الرد يُعدَّل pickStatus أدناه.

   --- مزوّد الذكاء الاصطناعي لشيخ الكار ---
   AI_CHAT_URL          رابط واجهة محادثة متوافقة مع صيغة chat/completions
   AI_CHAT_KEY          المفتاح
   AI_CHAT_MODEL        اسم النموذج
   يُشغَّل فقط حين يكون المزوّد يدعم سوريا رسميًا: الزبائن داخل سوريا هم من يتكلمون معه.
   بلا هذه القيم يبقى شيخ الكار على ردوده الجاهزة داخل التطبيق. */
'use strict';
const fs = require('fs');

function dig(o, path){ return String(path || '').split('.').filter(Boolean).reduce((v, k) => (v && typeof v === 'object' ? v[k] : undefined), o); }
/* حالة الشحنة من رد الشركة: المسار المضبوط أولًا، ثم الأسماء الشائعة */
function pickStatus(j, path){
  const tryKeys = ['status_text', 'statusText', 'status_ar', 'status', 'state', 'last_status', 'lastStatus', 'current_status'];
  let v = path ? dig(j, path) : undefined;
  const scan = o => { if (!o || typeof o !== 'object') return undefined; for (const k of tryKeys){ if (typeof o[k] === 'string' && o[k].trim()) return o[k]; if (o[k] && typeof o[k] === 'object'){ const n = o[k].name || o[k].title || o[k].text; if (typeof n === 'string' && n.trim()) return n; } } return undefined; };
  if (v === undefined) v = scan(j) || scan(j && j.data) || scan(j && j.shipment) || scan(j && j.result) || scan(Array.isArray(j && j.data) ? j.data[0] : null);
  if (v && typeof v === 'object') v = v.name || v.title || v.text;
  return typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, 80) : '';
}

module.exports = function (C) {
  const { app, q, getDoc, putDoc, listDocs, kv, auth, bad, wrap, notify, throttled, serial } = C;
  const env = process.env;
  const clean = d => { if (!d) return d; const o = Object.assign({}, d); delete o._dev; delete o._deleted; return o; };

  /* ---------- 1) التقرير اليومي ---------- */
  function diskPct(){ try { const s = fs.statfsSync('/'); return Math.round((1 - s.bavail / s.blocks) * 100); } catch (e) { return -1; } }
  function lastBackup(){
    try {
      const dir = '/var/backups/eblashop-jumla', fl = fs.readdirSync(dir).filter(f => /^db-.*\.sql\.gz$/.test(f)).map(f => fs.statSync(dir + '/' + f).mtimeMs);
      return fl.length ? Math.max.apply(null, fl) : 0;
    } catch (e) { return -1; }
  }
  async function report(){
    const r = await q('select pg_database_size(current_database()) as n'), mb = Math.round(Number(r.rows[0].n) / 1048576);
    const d = diskPct(), b = lastBackup();
    const day = new Date(Date.now() - 86400000), orders = (await listDocs('orders')).filter(x => Number(x.data.placed) > day.getTime()).length;
    return 'تقرير الخادم اليومي\n• طلبات آخر 24 ساعة: ' + orders + '\n• القرص ممتلئ: ' + (d < 0 ? 'غير معروف' : d + '%') + '\n• حجم قاعدة البيانات: ' + mb + ' ميغابايت\n• آخر نسخة احتياطية على الخادم: '
      + (b < 0 ? 'غير معروف' : !b ? 'لا توجد' : 'قبل ' + Math.round((Date.now() - b) / 3600000) + ' ساعة') + (d >= 85 ? '\n⚠️ القرص يكاد يمتلئ' : '') + (b > 0 && Date.now() - b > 36 * 3600000 ? '\n⚠️ النسخة الاحتياطية متأخرة' : '');
  }
  async function tick(){
    try {
      const st = await kv('ops17'), now = new Date(), today = now.toISOString().slice(0, 10);
      const hourDamascus = (now.getUTCHours() + 3) % 24, d = diskPct();
      if (d >= 90 && st.diskAlert !== today){ st.diskAlert = today; await putDoc('kv', 'ops17', st); await notify('⚠️ قرص الخادم ممتلئ ' + d + '%. يلزم تنظيف أو قرص أكبر.'); }
      if (hourDamascus >= 8 && st.report !== today){ st.report = today; await putDoc('kv', 'ops17', st); await notify(await report()); }
    } catch (e) { console.error('ops17', e.message); }
  }
  if (!env.SMOKE_PORT && env.NODE_ENV !== 'test'){ setInterval(tick, 30 * 60000).unref(); setTimeout(tick, 60000).unref(); }
  app.get('/api/ops/report', wrap(async (req, res) => {
    const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
    res.json({ text: await report() });
  }));

  /* ---------- 2) تتبّع الشحنة من API شركة الشحن ---------- */
  const TRACK = /^https:\/\//i.test(env.SHIP_API_TRACK_URL || '') ? env.SHIP_API_TRACK_URL : '';
  async function fetchStatus(trk){
    if (!TRACK || !trk) return '';
    const h = { accept: 'application/json' };
    if (env.SHIP_API_KEY) h[env.SHIP_API_AUTH || 'authorization'] = env.SHIP_API_AUTH ? env.SHIP_API_KEY : 'Bearer ' + env.SHIP_API_KEY;
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(TRACK.replace('{n}', encodeURIComponent(trk)), { headers: h, signal: ctl.signal });
      if (!r.ok) return '';
      return pickStatus(await r.json(), env.SHIP_API_STATUS || '');
    } catch (e) { return ''; } finally { clearTimeout(t); }
  }
  async function refreshOrder(no){
    const o = await getDoc('orders', no); if (!o || !o.trk) return null;
    const st = await fetchStatus(o.trk);
    if (st && st !== o.trkSt){ const dev = o._dev; const d = clean(o); d.trkSt = st; d.trkAt = Date.now(); await putDoc('orders', no, d, dev); return d; }
    return clean(o);
  }
  /* الزبون (صاحب الطلب) أو الفريق يطلب تحديث حالة الشحنة. بلا API مضبوط يرجع {off:true} ويبقى رقم الشحنة وزر النسخ */
  app.post('/api/track/:no', wrap(async (req, res) => {
    if (!TRACK) return res.json({ off: true });
    if (throttled('trk:' + (req.dev || req.ip), 30)) return bad(res, 'محاولات كثيرة، انتظر قليلًا', 429);
    const me = await auth(req), o = await getDoc('orders', req.params.no);
    if (!o) return bad(res, 'الطلب غير موجود', 404);
    const staff = me && ['owner', 'staff'].includes(me.role), mine = (req.dev && o._dev === req.dev) || (me && me.role === 'cust' && o.uid === me.phone);
    if (!staff && !mine) return bad(res, 'غير مسموح', 403);
    const d = await serial(() => refreshOrder(req.params.no));
    res.json({ trkSt: (d && d.trkSt) || '', trkAt: (d && d.trkAt) || 0 });
  }));
  /* كل نصف ساعة: تحديث حالة الشحنات التي في الطريق */
  if (TRACK && !env.SMOKE_PORT) setInterval(() => serial(async () => {
    try { const rows = (await listDocs('orders')).filter(r => r.data.status === 'way' && r.data.trk).slice(0, 200); for (const r of rows) await refreshOrder(r.id); } catch (e) { console.error('track', e.message); }
  }), 30 * 60000).unref();

  /* ---------- 3) شيخ الكار عبر مزوّد ذكاء اصطناعي (مطفأ إلى أن تُضبط القيم) ---------- */
  const CHAT = /^https:\/\//i.test(env.AI_CHAT_URL || '') && env.AI_CHAT_KEY && env.AI_CHAT_MODEL ? env.AI_CHAT_URL : '';
  const SYS = 'أنت «شيخ الكار»، مساعد متجر إيبلا شوب السوري. تتكلم بلهجة شامية خفيفة ومهذبة، وبجمل قصيرة. '
    + 'الحقائق الثابتة: نوصل إلى كل سوريا مع أريافها عبر شركة شحن خلال 2 إلى 4 أيام (دير الزور والرقة والحسكة 4 إلى 6 أيام). الدفع عند الاستلام، بلا أي دفع مسبق. '
    + 'الإرجاع والاستبدال خلال 3 أيام من الاستلام. القطعة المعيبة تُبدَّل أو يُعاد ثمنها والتكلفة علينا. المقاس غير المناسب نبدّله وأجرة الشحن علينا. '
    + 'الأسعار بالليرة السورية الجديدة فقط. لا تذكر أي سعر أو منتج غير موجود في القائمة المرفقة. لا تعد بشحن مجاني ولا بخصم. '
    + 'لا تقل أبدًا إن الزبون يفحص الطلب قبل الدفع. إذا لم تعرف الجواب قل له أن يتواصل مع خدمة العملاء على واتساب. اكتب «يوم ميلاد» لا «عيد ميلاد».';
  app.get('/api/chat', (req, res) => res.json({ on: !!CHAT }));
  app.post('/api/chat', wrap(async (req, res) => {
    if (!CHAT) return res.json({ off: true });
    if (throttled('chat:' + (req.dev || req.ip), 40)) return bad(res, 'أسئلة كثيرة، انتظر قليلًا', 429);
    const b = req.body || {}, text = String(b.text || '').trim().slice(0, 300); if (!text) return bad(res, 'اكتب سؤالك');
    const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map(m => ({ role: m && m.who === 'me' ? 'user' : 'assistant', content: String((m && m.text) || '').slice(0, 300) })).filter(m => m.content);
    const set = await kv('set'), rate = Number(set.rate) > 0 ? Number(set.rate) : 115;
    const words = text.split(/\s+/).filter(w => w.length > 2);
    const prods = (await listDocs('products')).map(r => r.data).filter(p => !p.hid && !p.gone && words.some(w => String(p.n + ' ' + (p.kw || '')).indexOf(w) > -1)).slice(0, 8)
      .map(p => '- ' + p.n + ': ' + Math.round(p.ps ? p.ps : Math.round(p.p * rate / 10) * 10).toLocaleString('en-US') + ' ل.س').join('\n');
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(CHAT, { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.AI_CHAT_KEY },
        body: JSON.stringify({ model: env.AI_CHAT_MODEL, max_tokens: 300, temperature: 0.4, messages: [{ role: 'system', content: SYS + (prods ? '\nمنتجات قد تفيد:\n' + prods : '') }].concat(hist, [{ role: 'user', content: text }]) }) });
      if (!r.ok) return res.json({ off: true });
      const j = await r.json(), out = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (typeof out !== 'string' || !out.trim()) return res.json({ off: true });
      res.json({ text: out.trim().slice(0, 900) });
    } catch (e) { res.json({ off: true }); } finally { clearTimeout(t); }
  }));

  return { pickStatus, report };
};
module.exports.pickStatus = pickStatus;
