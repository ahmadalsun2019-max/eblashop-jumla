/* إيبلا شوب · كتابة تفاصيل المنتج من الصورة (Claude API)
   لصاحب المتجر فقط، ومن البلدان التي تدعمها Anthropic فقط (القائمة أدناه، أو AI_COUNTRIES).
   المفتاح يُقرأ من ANTHROPIC_API_KEY على الخادم ولا يصل إلى المتصفح. */
'use strict';
const KEY = process.env.ANTHROPIC_API_KEY || '';
const MODEL = process.env.AI_MODEL || 'claude-haiku-5-5';
/* البلدان التي تدعمها Anthropic للـ API (anthropic.com/supported-countries، بتاريخ 8/12/2026). سوريا ليست منها. */
const SUPPORTED = 'AD,AE,AG,AL,AM,AO,AR,AT,AU,AZ,BA,BB,BD,BE,BF,BG,BH,BI,BJ,BN,BO,BR,BS,BT,BW,BZ,CA,CD,CF,CG,CH,CI,CL,CM,CO,CR,CV,CY,CZ,DE,DJ,DK,DM,DO,DZ,EC,EE,EG,ER,ES,ET,FI,FJ,FM,FR,GA,GB,GD,GE,GH,GM,GN,GQ,GR,GT,GW,GY,HN,HR,HT,HU,ID,IE,IL,IN,IQ,IS,IT,JM,JO,JP,KE,KG,KH,KI,KM,KN,KR,KW,KZ,LA,LB,LC,LI,LK,LR,LS,LT,LU,LV,LY,MA,MC,MD,ME,MG,MH,MK,ML,MN,MR,MT,MU,MV,MW,MX,MY,MZ,NA,NE,NG,NI,NL,NO,NP,NR,NZ,OM,PA,PE,PG,PH,PK,PL,PS,PT,PW,PY,QA,RO,RS,RW,SA,SB,SC,SD,SE,SG,SI,SK,SL,SM,SN,SO,SR,SS,ST,SV,SZ,TD,TG,TH,TJ,TL,TM,TN,TO,TR,TT,TV,TW,TZ,UA,UG,US,UY,UZ,VA,VC,VN,VU,WS,ZA,ZM,ZW';
const COUNTRIES = (process.env.AI_COUNTRIES || SUPPORTED).split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
const geoCache = new Map();

async function getJson(url, ms){
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 4000);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) return null; return await r.json(); }
  catch (e) { return null; } finally { clearTimeout(t); }
}
async function countryOf(ip, fetchJson){
  ip = String(ip || '').replace(/^::ffff:/, '');
  if (!ip) return '';
  const hit = geoCache.get(ip);
  if (hit && Date.now() - hit.at < 6 * 3600000) return hit.cc;
  const get = fetchJson || getJson;
  let cc = '';
  const a = await get('https://ipwho.is/' + encodeURIComponent(ip) + '?fields=success,country_code');
  if (a && a.success && a.country_code) cc = String(a.country_code).toUpperCase();
  if (!cc){ const b = await get('https://ipapi.co/' + encodeURIComponent(ip) + '/json/'); if (b && b.country_code) cc = String(b.country_code).toUpperCase(); }
  if (cc) geoCache.set(ip, { cc, at: Date.now() });
  return cc;
}

function parseImage(dataUrl){
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return null;
  if (m[2].length > 6.5e6) return { tooBig: true };
  return { mime: m[1], b64: m[2] };
}
function prompt(cats){
  const list = cats.map(c => c.id + ' = ' + c.n).join('\n');
  return 'أنت كاتب محتوى لمتجر إلكتروني سوري اسمه «إيبلا شوب». انظر إلى صورة المنتج واكتب بياناته.\n'
    + 'اكتب بالعربية الفصحى البسيطة، بجمل قصيرة وصادقة، كما يكتب بائع يعرف بضاعته. لا تستعمل كلمات دعائية عامة مثل: مثالي، رائع، فاخر، عصري، أنيق، لا غنى عنه، يجمع بين. لا تخترع ماركة أو مقاسًا أو مادة أو سعرًا لا يظهر في الصورة. ما لا تراه بوضوح لا تذكره.\n'
    + 'أعد JSON فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح:\n'
    + '{"n": اسم المنتج بالعربية (حتى 60 حرفًا), "ne": الاسم بالإنجليزية, "d": وصف عربي من جملتين إلى أربع، أول جملة فيه قصيرة (حتى 90 حرفًا) تقول ماذا يستفيد الزبون من المنتج بكلام عادي مما يظهر في الصورة فقط وبلا مبالغة، ثم المواصفات في الجمل التالية, "de": الوصف نفسه بالإنجليزية, '
    + '"specs": مصفوفة من 3 إلى 6 أزواج [["اللون","أسود"],["المادة","..."]] مما يظهر في الصورة فقط، مرتبة من الأهم للمشتري (الحجم أو السعة أو المقاس، ثم المادة، ثم اللون), '
    + '"kw": كلمات بحث عربية وإنجليزية مفصولة بمسافات (حتى 12 كلمة), "cat": رمز القسم الأنسب من القائمة أو "" إن لم يناسب أي قسم, '
    + '"aud": "m" للرجال أو "w" للنساء أو "k" للأطفال أو "u" للرجال والنساء أو "" إن لم يكن خاصًّا بفئة}\n'
    + 'الأقسام:\n' + list;
}
function clean(j, cats){
  const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  const ids = new Set(cats.map(c => c.id));
  const specs = Array.isArray(j.specs) ? j.specs.filter(x => Array.isArray(x) && x.length >= 2).slice(0, 8).map(x => [s(x[0], 30), s(x[1], 80)]).filter(x => x[0] && x[1]) : [];
  return { n: s(j.n, 80), ne: s(j.ne, 80), d: s(j.d, 600), de: s(j.de, 600), specs, kw: s(j.kw, 200), cat: ids.has(j.cat) ? j.cat : '', aud: ['m', 'w', 'k', 'u'].includes(j.aud) ? j.aud : '' };
}
function extractJson(text){
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
}
async function describe(img, cats, doFetch){
  const r = await (doFetch || fetch)('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 1200, messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: img.mime, data: img.b64 } },
      { type: 'text', text: prompt(cats) }] }] })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok){ const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; e.kind = j.error && j.error.type; throw e; }
  const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const out = extractJson(text);
  if (!out) throw new Error('no json in reply');
  return clean(out, cats);
}

function mount(app, d){
  app.post('/api/ai/describe', d.wrap(async (req, res) => {
    const me = await d.auth(req);
    if (!me || me.role !== 'owner') return d.bad(res, 'لصاحب المتجر فقط', 403);
    if (!KEY) return d.bad(res, 'كتابة التفاصيل بالذكاء الاصطناعي لم تُفعَّل على الخادم بعد', 503);
    if (d.throttled('ai:' + me.phone, 60)) return d.bad(res, 'طلبات كثيرة، انتظر ربع ساعة', 429);
    const cc = await countryOf(req.ip);
    if (!cc) return d.bad(res, 'تعذّر التحقق من بلد الاتصال، أعد المحاولة بعد قليل', 503);
    if (!COUNTRIES.includes(cc)) return d.bad(res, 'هذه الميزة غير متاحة في البلد الذي تتصل منه. اكتب التفاصيل يدويًا.', 403);
    const img = parseImage(req.body.img);
    if (!img) return d.bad(res, 'ارفع صورة المنتج أولًا');
    if (img.tooBig) return d.bad(res, 'الصورة كبيرة جدًّا');
    const cats = (Array.isArray(req.body.cats) ? req.body.cats : []).slice(0, 80).map(c => ({ id: String(c && c.id || '').slice(0, 30), n: String(c && c.n || '').slice(0, 60) })).filter(c => c.id && c.n);
    try {
      const out = await describe(img, cats);
      await d.audit(me, 'كتب تفاصيل منتج بالذكاء الاصطناعي', '', out.n);
      res.json({ ok: true, out });
    } catch (e) {
      console.error('ai describe:', e.status || '', e.kind || '', e.message);
      if (e.status === 401 || e.status === 403) return d.bad(res, 'مفتاح الذكاء الاصطناعي غير صالح أو غير مسموح', 502);
      if (e.status === 400 && /credit|billing/i.test(e.message)) return d.bad(res, 'انتهى رصيد الذكاء الاصطناعي', 502);
      if (e.status === 429 || e.status === 529) return d.bad(res, 'الخدمة مشغولة الآن، أعد المحاولة بعد دقيقة', 502);
      return d.bad(res, 'تعذّرت كتابة التفاصيل، أعد المحاولة أو اكتبها يدويًا', 502);
    }
  }));
}
module.exports = { mount, countryOf, parseImage, extractJson, clean, describe, prompt };
