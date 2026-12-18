/* ---- persistence (viewer's browser only, optional) ---- */
function load(key, def){ try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function save(key, v){ try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

/* ---- internal supplier codes (never shown to customers) ---- */
const SUP_OF_CAT = {pot:'M011', bulb:'M011', shirt:'M014', shoe:'M014', sofa:'M020', gift:'M023', lipstick:'M023', perfume:'M023'};
let MY_SUP = EMPTY ? 'M001' : 'M014';
const SUPS = EMPTY ? {M001:'المورد 1'} : {M011:'مورد 011 · سرمدا', M014:'مورد 014 · الدانا', M020:'مورد 020 · سرمدا', M023:'مورد 023 · الدانا'};
(function(){
  const cnt = {};
  PRODUCTS.forEach(function(p, i){
    p.sup = SUP_OF_CAT[p.cat] || 'M011';
    cnt[p.sup] = (cnt[p.sup] || 0) + 1;
    p.sku = p.sup + '-' + String(cnt[p.sup]).padStart(4, '0');
    p.pub = 'SQ' + (1001 + i);
  });
})();
/* return policy per product: 'no' = not returnable once opened (unless defective), 'wear' = clothes/shoes, 'sealed' = box & seal intact */
function retType(p){
  if (p.ret && RET_LABEL[p.ret]) return p.ret;
  if (p.cat === 'gift' || p.id === 'dryer' || p.id === 'straight') return 'no';
  if (p.cat === 'shirt' || p.cat === 'shoe') return 'wear';
  return 'sealed';
}
const RET_LABEL = {
  no:['لا يُرجَع بعد فتحه', 'إلا إذا كان فيه عيب أو وصلك بالخطأ'],
  wear:['قابل للاستبدال خلال 3 أيام', 'دون استعمال، ومع بقاء البطاقة عليه'],
  sealed:['قابل للاستبدال خلال 3 أيام', 'العلبة والختم سليمان مع جميع الملحقات']
};
const NEVER_RETURN = ['الألبسة الداخلية', 'العطور ومستحضرات التجميل بعد فتحها', 'أدوات الحلاقة والعناية الشخصية', 'السماعات', 'الورد والنباتات'];

/* ---- currency: prices are stored in USD (or SYP), shown only in the new Syrian pound ---- */
let RATE = load('sq_rate', 115);
function setRate(r){ RATE = r; save('sq_rate', r); }
function syp(usd){ return Math.round(usd * RATE / 10) * 10; }
function pS(p){ return p.ps ? p.ps : syp(p.p); }
function oS(p){ return p.os ? p.os : p.o ? syp(p.o) : 0; }
function fmtN(n){ return Math.round(n).toLocaleString('en-US'); }
function money(s){ return '<span class="m">' + fmtN(s) + '<small> ل.س</small></span>'; }
function moneyT(s){ return fmtN(s) + ' ل.س'; }
/* البند 108 (قرار 14 و17 كانون الأول 2026): ملاحظة سعر الصرف ظاهرة للجميع. السعر يثبت لحظة تأكيد الطلب */
const FX_NOTE = 'الأسعار محسوبة حسب سعر صرف الدولار، وقد تتغير بتغيّره.';
const FX_NOTE_CO = FX_NOTE + ' السعر يثبت عند تأكيد الطلب.';
const FX_SHORT = 'الأسعار محسوبة حسب سعر صرف الدولار';
function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function imgSrc(p, ci){ const k = pImg(p, ci); return /^(data:|blob:|https?:|\/)/.test(k) ? k : 'img/' + k + '.jpg'; }
/* بلا عربون (قرار 12 كانون الأول 2026): الطلب الذي يزيد على الحد يحتاج تأكيدًا على واتساب قبل التجهيز، ولا يُطلب أي مبلغ مسبق */
const BIG_USD = 50;
function setv(k){ try { return S.set ? S.set[k] : undefined; } catch (e) { return undefined; } }
function bigUsd(){ const v = Number(setv('bigUsd')); return v > 0 ? v : BIG_USD; }
function needsConf(total){ return total > syp(bigUsd()); }
function depositFor(total){ return 0; }
const COUPONS = {};  /* لا كوبونات حاليًا */
function couponOff(code, sub){ const c = COUPONS[code]; if (!c) return 0; return Math.min(syp(c.maxUsd), Math.round(sub * c.pct / 100 / 10) * 10); }

/* ---- dates ---- */
const DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MONTHS = ['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
function addDays(d, n){ d = new Date(d); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()); }
function fmtDate(d){ d = new Date(d); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
function fmtTime(d){ d = new Date(d); return d.getHours() + ':' + pad2(d.getMinutes()); }
function pad2(n){ return (n < 10 ? '0' : '') + n; }
function etaText(from, area){
  const d = areaDays(area), a = addDays(from || Date.now(), d[0]), b = addDays(from || Date.now(), d[1]);
  const left = a.getMonth() === b.getMonth() ? DAYS[a.getDay()] + ' ' + a.getDate() : fmtDate(a);
  return 'بين ' + left + ' و' + fmtDate(b);
}

/* ---- المحافظات: نوصل إلى كل سوريا مع أريافها عبر شركة شحن (قرار 8 كانون الأول 2026) ---- */
const AREAS = [
  {id:'damascus', n:'دمشق'}, {id:'rif', n:'ريف دمشق'}, {id:'aleppo', n:'حلب'}, {id:'idlib', n:'إدلب'},
  {id:'homs', n:'حمص'}, {id:'hama', n:'حماة'}, {id:'latakia', n:'اللاذقية'}, {id:'tartus', n:'طرطوس'},
  {id:'daraa', n:'درعا'}, {id:'sweida', n:'السويداء'}, {id:'quneitra', n:'القنيطرة'},
  {id:'deir', n:'دير الزور', east:1}, {id:'raqqa', n:'الرقة', east:1}, {id:'hasaka', n:'الحسكة', east:1}
];
AREAS.forEach(function(a){ a.t = 'hand'; });
/* رموز المناطق القديمة (قبل التوصيل لكل سوريا) تُقرأ بمحافظتها */
const OLD_AREAS = {dana:'idlib', sarmada:'idlib', tal:'aleppo'};
function areaId(id){ return OLD_AREAS[id] || id || ''; }
/* 'abroad' ليست محافظة: زبون خارج سوريا، يظهر اسمها في الطلبات ولا تدخل قائمة المحافظات ولا جداول الشحن */
const AREA_ABROAD = {id:'abroad', n:'خارج سوريا', abroad:1, t:'abroad'};
function areaById(id){ id = areaId(id); if (id === 'abroad') return AREA_ABROAD; for (const a of AREAS) if (a.id === id) return a; return null; }
/* المدة بالأيام: المنطقة الشرقية (دير الزور والرقة والحسكة) 4 إلى 6، وباقي المحافظات 2 إلى 4 */
function areaDays(id){ const a = areaById(id); return a && a.east ? [4, 6] : [2, 4]; }
function daysText(id){ const d = areaDays(id); return 'خلال ' + d[0] + ' إلى ' + d[1] + ' أيام'; }
const COVER_TEXT = 'نوصل إلى كل سوريا مع أريافها عبر شركة شحن، خلال 2 إلى 4 أيام (المنطقة الشرقية من 4 إلى 6 أيام)، والدفع عند الاستلام.';
const COVER_EN = 'We deliver to all of Syria, including the countryside, with a shipping company, in 2 to 4 days (4 to 6 days for the eastern region). You pay on delivery.';

/* ---- order lifecycle ---- */
function steps(o){
  const s = [];
  if (o.dep) s.push(['dep', o.depFull ? 'الدفع بشام كاش' : 'الدفعة المسبقة', 'تأكدنا من التحويل']);
  else if (o.conf) s.push(['dep', 'تأكيد الطلب على واتساب', 'أكّدت طلبك معنا']);
  s.push(['new', 'استلمنا طلبك', 'ونعمل على تجهيز القطع']);
  s.push(['prep', 'جهّزنا طلبك', 'فحصنا كل قطعة وغلّفناها']);
  s.push(['way', 'سلّمناه لشركة الشحن', 'في الطريق إلى عنوانك']);
  s.push(['done', 'وصل طلبك', 'استلمته من شركة الشحن']);
  return s;
}
const ORDER_FLOW = ['dep', 'new', 'prep', 'way', 'done'];
function statusLabel(o){
  if (o.status === 'cancel') return 'ملغى';
  const st = steps(o).find(function(x){ return x[0] === o.status; });
  if (o.status === 'dep') return o.dep ? 'بانتظار تأكيد التحويل' : 'بانتظار تأكيدك على واتساب';
  return st ? st[1] : '';
}
function seedOrders(){
  const now = Date.now(), H = 3600000, D = 86400000;
  const it = function(id, q, sz, ci){ return {id:id, q:q, sz:sz || '', ci:ci || 0}; };
  return [
    {no:'SQ-1027', mine:true, sample:true, area:'idlib', name:'أحمد', phone:'0933 000 000', addr:'الدانا، جانب الجامع الكبير، الطابق الثاني', items:[it('kettle', 1), it('tee', 2, 'L')], placed:now - 4 * D, delivered:now - D, status:'done', pay:'cod', dep:0, depOk:false, trk:'70451090', carrierName:'شركة الشحن', payRec:{m:'cash', cur:'ل.س', amt:'', by:'ship', handed:now - D}},
    {no:'SQ-1031', area:'aleppo', name:'أبو خالد', phone:'0944 210 330', addr:'حلب، الشهباء، جانب الحديقة', items:[it('leathersofa', 1)], placed:now - 5 * H, status:'dep', pay:'cod', dep:0, conf:true},
    {no:'SQ-1032', area:'idlib', name:'سارة', phone:'0955 118 220', addr:'إدلب، حي الثورة، بناء الأمل', items:[it('airfryer', 1, '', 1), it('kettle', 1)], placed:now - 26 * H, status:'way', pay:'cod', trk:'70451822', carrierName:'شركة الشحن', trkSt:'وصلت إلى فرع إدلب'},
    {no:'SQ-1033', area:'hasaka', name:'محمود', phone:'0936 440 551', addr:'الحسكة، حي الصالحية، جانب المدرسة', items:[it('hoodie', 1, 'M'), it('sneaker', 1, '42')], placed:now - 30 * H, status:'way', pay:'cod'},
    {no:'SQ-1034', area:'homs', name:'أم يوسف', phone:'0991 300 400', addr:'حمص، الإنشاءات، شارع السوق، جانب الصيدلية', items:[it('blender', 1), it('tulip', 2)], placed:now - 2 * H, status:'new', pay:'sham', shot:true}
  ];
}
function orderTotals(items, coupon){
  const sub = items.reduce(function(s, x){ const p = PMAP[x.id]; return s + (x.ps || (p ? pS(p) : 0)) * x.q; }, 0);
  const off = coupon ? couponOff(coupon, sub) : 0;
  const total = Math.max(0, sub - off);
  return {sub:sub, off:off, total:total, dep:depositFor(total)};
}


/* الكفالة: حسب المورد كما في وصف المنتج، وإلا «بدون كفالة» */
function warText(p){
  if (p && p.war) return String(p.war);
  const sp = (p && p.specs) || [];
  for (let i = 0; i < sp.length; i++) if (/كفال|ضمان/.test(sp[i][0]) && sp[i][1] && !/بدون|لا يوجد/.test(sp[i][1])) return sp[i][1];
  return 'بدون كفالة';
}
/* ---- assistant (scripted, keyword based) ---- */
function norm(s){ return String(s).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي'); }
function has(t, list){ for (const w of list) if (t.indexOf(norm(w)) >= 0) return true; return false; }
const STOP = {'غير':1,'هل':1,'لديكم':1,'عندكم':1,'عندكن':1,'اريد':1,'بدي':1,'ممكن':1,'يوجد':1,'في':1,'من':1,'علي':1,'عن':1,'مع':1,'الي':1,'ما':1,'كيف':1,'متي':1,'اين':1,'لماذا':1,'كلام':1,'مفهوم':1};
/* كلمات يكتبها الناس بأكثر من شكل: أي كلمة من المجموعة تجد باقيها */
const SYN = [['تيشيرت','تيشرت','تشيرت','تي شيرت','تيشورت','كنزه نص كم','tshirt','t-shirt'], ['بنطال','بنطلون','بنطرون','سروال','بناطيل'], ['حذاء','بوط','كندره','جزمه','صباط','سبادري','احذيه','بوتين'], ['هاتف','موبايل','جوال','تلفون','خليوي','موبايلات'], ['كنبه','اريكه','صوفا','كنبايه','كنبات'], ['غلايه','كاتل','سخان ماء','غلايات'], ['مكواه','مكوي','مكوايه','مكاوي'], ['ثلاجه','براد','برادات'], ['غساله','غسالات'], ['مقلاه','مقلايه','قلايه','مقالي'], ['خلاط','خلاطه','بلندر'], ['ساعه','ساعات'], ['جاكيت','جاكيته','ستره','جكيت','جاكيتات'], ['فستان','فساتين','روب'], ['حقيبه','شنطه','شنته','جزدان','شناتي','حقائب'], ['عطر','عطور','برفان','بارفان'], ['لابتوب','حاسوب','كمبيوتر','لاب توب','كومبيوتر'], ['سماعه','سماعات','هيدفون'], ['شاحن','شواحن'], ['لعبه','العاب'], ['سجاده','سجاد','موكيت','سجاجيد'], ['ستاره','ستائر','برادي','برداي'], ['مدفاه','مدفايه','صوبه','صوبا','دفايه'], ['قميص','قمصان'], ['طقم','اطقم','بدله','بدلات'], ['كرسي','كراسي'], ['طاوله','طاولات','ترابيزه'], ['مروحه','مراوح'], ['مكنسه','مكانس'], ['هوديه','هودي','هوديز','سويت شيرت'], ['بيجاما','بيجامه','بجامه','بيجامات'], ['جينز','جنز','جينزات']];
const SYN_MAP = {}; SYN.forEach(function(g){ g.forEach(function(w){ SYN_MAP[w] = g; }); });
function stemAr(w){ return w.length > 3 ? w.replace(/^(ال|وال|بال|لل)/, '') : w; }
/* مسافة الأخطاء بين كلمتين (حرف ناقص أو زائد أو مبدّل)، بحد أقصى صغير */
function nearWord(a, b, lim){
  if (Math.abs(a.length - b.length) > lim) return false;
  let prev = [], i, j; for (j = 0; j <= b.length; j++) prev[j] = j;
  for (i = 1; i <= a.length; i++){
    const cur = [i]; let best = i;
    for (j = 1; j <= b.length; j++){ cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; }
    if (best > lim) return false; prev = cur;
  }
  return prev[b.length] <= lim;
}
function searchHay(p){ return norm(p.n + ' ' + (p.ne || '') + ' ' + (p.kw || '') + ' ' + catById(p.cat).n + ' ' + (p.pub || '') + ' ' + (p.showBrand && p.brand ? p.brand : '')); }
function searchAll(q){
  const t = norm(q).replace(/[؟?!.,،]/g, ' ').trim(); if (!t) return [];
  const words = t.split(/\s+/).filter(function(w){ return w.length > 1; }), out = [], loose = [];
  /* الكلمة تطابق: حرفيًا، أو بمرادف، أو (في المحاولة الثانية) بخطأ إملائي صغير */
  const hit = function(hay, hw, w, fuzzy){
    const stem = stemAr(w);
    if (hay.indexOf(stem) >= 0) return 2;
    const g = SYN_MAP[w] || SYN_MAP[stem];
    if (g) for (const s of g) if (hay.indexOf(s) >= 0) return 2;
    if (!fuzzy || stem.length < 4) return 0;
    const lim = stem.length >= 7 ? 2 : 1;
    for (const x of hw){ const y = stemAr(x); if (y.length >= 3 && (nearWord(stem, y, lim) || (y.length > stem.length && nearWord(stem, y.slice(0, stem.length), lim - 1 < 0 ? 0 : lim - 1) && stem.length >= 5))) return 1; }
    return 0;
  };
  for (const p of PRODUCTS){
    const hay = searchHay(p), hw = hay.split(/\s+/);
    let exact = true, near = true, score = 0;
    for (const w of words){ const a = hit(hay, hw, w, false); if (a) score += a; else { exact = false; const b = hit(hay, hw, w, true); if (b) score += b; else { near = false; break; } } }
    if (exact) out.push(p); else if (near) loose.push([score, p]);
  }
  if (out.length) return out;
  return loose.sort(function(a, b){ return b[0] - a[0]; }).map(function(x){ return x[1]; });
}
function popWords(){
  const seen = {}, out = [];
  PRODUCTS.slice().reverse().forEach(function(p){ const w = String((typeof pN === 'function' ? pN(p) : p.n) || '').trim().split(/\s+/)[0] || '', k = norm(w); if (w.length > 2 && !seen[k]){ seen[k] = 1; out.push(w); } });
  return out.slice(0, 8);
}
function findProducts(q, max){
  const t = norm(q).replace(/[؟?!.,،]/g, ' '), words = t.split(/\s+/).filter(function(w){ return w.length > 2 && !STOP[w]; });
  const scored = [];
  for (const p of PRODUCTS){
    const hay = norm(p.n + ' ' + (p.kw || '') + ' ' + catById(p.cat).n);
    let s = 0;
    for (const w of words){ const stem = w.replace(/^ال/, ''); if (stem.length > 2 && hay.indexOf(stem) >= 0) s += stem.length; }
    if (s) scored.push([s, p]);
  }
  /* لا تطابق حرفي: نجرّب البحث المتسامح (مرادفات وأخطاء إملائية) */
  if (!scored.length && words.length) return searchAll(words.join(' ')).slice(0, max || 4);
  scored.sort(function(a, b){ return b[0] - a[0]; });
  const top = scored.length ? scored[0][0] : 0;
  return scored.filter(function(x){ return x[0] >= top * 0.6; }).slice(0, max || 4).map(function(x){ return x[1]; });
}
function botReply(text, ctx){
  const t = norm(text);
  const R = {text:'', chips:[], products:[], link:null, pose:'smile'};
  const C = {
    when:L('إيمتى بيوصل طلبي؟', 'When will my order arrive?'), pay:L('كيف بدفع؟', 'How do I pay?'),
    photo:L('بدي غرض مو موجود', 'I want something not listed'), swap:L('بدي بدّل قطعة', 'I want to exchange an item'),
    deals:L('في عروض؟', 'Any deals?'), area:L('بتوصلوا لمحافظتي؟', 'Do you deliver to my governorate?'), fryer:L('عندكن مقلاة هوائية؟', 'Do you have an air fryer?')
  };
  if (has(t, ['منطقتي', 'محافظتي', 'ليست في القائمه', 'ليست بالقائمه', 'مو بالقائمه', 'not listed', 'my area', 'my governorate'])){
    R.text = L('إي منوصل! ' + COVER_TEXT, 'Yes we do! ' + COVER_EN);
    R.pose = 'present'; R.chips = [C.pay, C.photo]; return R;
  }
  const prods = findProducts(text, 3);
  const wantsTrack = has(t, ['تتبع','وين طلبي','طلبي','طلبيتي','وين وصل','حاله الطلب','رقم الشحنه','الشحنه','track','my order','order status']);
  if (wantsTrack && (ctx.lastOrder || has(t, ['تتبع','وين','شحنه','track']))){
    const o = ctx.lastOrder;
    if (o){ R.text = L('طلبك ' + o.no + ' حالته: «' + statusLabel(o) + '». ' + (o.status !== 'done' ? 'بيوصلك ' + etaText(o.placed, o.area) + (o.trk ? '، ورقم الشحنة ' + o.trk + ' بتتبّعه من صفحة الطلب.' : '، ورقم الشحنة بيطلع بصفحة الطلب بس نسلّمه لشركة الشحن.') : ''), 'Your order ' + o.no + ' is: «' + statusLabel(o) + '». ' + (o.status !== 'done' ? 'It arrives ' + etaText(o.placed, o.area) + (o.trk ? '. Shipment number ' + o.trk + ': track it from the order page.' : '. The shipment number appears on the order page once we hand it to the shipping company.') : '')); R.link = [L('تفاصيل الطلب', 'Order details'), 'o-' + o.no]; R.pose = 'hand'; }
    else { R.text = L('ما في طلبات عَ هالجهاز لهلق. بعد ما تطلب، بتلاقي كل مرحلة ورقم الشحنة بـ«طلباتي».', 'No orders on this device yet. After you order, you\'ll find every step and your shipment number in «My orders».'); R.pose = 'halfwink'; }
    R.chips = [C.swap, C.when]; return R;
  }
  if (has(t, ['ارجاع','ارجع','رجع','برجع','ترجيع','رد الطلب','رد القطعه','استبدال','تبديل','استرجاع','مرتجع','بدي بدل','ابدل','بدل مقاس','بدل قطعه','بدل لون','ما عجبني','ما عجبتني','return','exchange','refund'])){
    R.text = L('معك 3 أيام من يوم التسليم لتبدّل القطعة. لازم تكون سليمة وبتغليفها، ومعها الفاتورة أو رقم الطلب، وأجرة شحن التبديل عليك. في أغراض ما بتتبدّل بعد ما تنفتح (متل العطور والألبسة الداخلية والورد). وإذا فيها عيب أو وصلتك غلط، منبدّلها أو منرجّعلك مصاريك والتكلفة علينا.', 'You have 3 days from delivery to exchange an item. It must be intact, in its packaging, with the invoice or order number, and you pay the exchange shipping. Some items can\'t be exchanged once opened (perfume, underwear, flowers). If it\'s faulty or wrong, we replace it or refund you at our cost.');
    R.link = [L('قدّم طلب استبدال', 'Request an exchange'), 'returns']; R.pose = 'present'; return R;
  }
  if (has(t, ['مقاس','قياس','نمره','سايز','قد ايش','طولي','وزني','size'])){
    R.text = L('بصفحة كل قطعة لبس في «دليل المقاسات»: اكتب طولك ووزنك ومنقترحلك المقاس. وإذا ما زبط، فيك تبدّل خلال 3 أيام من التسليم.', 'Every clothing page has a «Size guide»: enter your height and weight and we suggest a size. If it doesn\'t fit, exchange it within 3 days of delivery.');
    if (prods.length) R.products = prods; R.pose = 'thumb'; return R;
  }
  if (has(t, ['دفع','ادفع','كاش','نقد','شام كاش','حواله','بطاقه','فيزا','عربون','مقدم','سعر الصرف','دولار','تركي','ليره','pay','cash','deposit'])){
    R.text = L('بتدفع عند الاستلام بكل سوريا، وما في عربون ولا دفع مسبق. وإذا بتحب، فيك تحوّل عَ حساب إيبلا شوب عبر شام كاش. الطلب اللي فوق ' + moneyT(syp(bigUsd())) + ' منأكّده معك عَ واتساب قبل ما نجهّزه، وبس.', 'You pay on delivery anywhere in Syria: no deposit and no prepayment. If you prefer, you can transfer to the Ebla Shop account via Sham Cash. For orders over ' + moneyT(syp(bigUsd())) + ' we just confirm with you on WhatsApp before preparing.');
    R.pose = 'present'; R.chips = [C.when, C.deals]; return R;
  }
  if (has(t, ['عرض','عروض','خصم','كوبون','تخفيض','حسم','كود خصم','deal','discount','coupon','offer'])){
    R.text = L('هي أقوى عروض هالأسبوع:', 'Here are this week\'s best deals:');
    R.products = PRODUCTS.filter(function(p){ return p.o; }).sort(function(a, b){ return disc(b) - disc(a); }).slice(0, 3); R.pose = 'wink'; return R;
  }
  if (has(t, ['مو موجود','مش موجود','ما لقيت','غير موجود','غير متوفر','لم اجد','اطلبه','بدي منتج','صوره','لقطه شاشه','فيسبوك','not listed','photo','picture','not found','cant find'])){
    R.text = L('ولا يهمك! صوّرلي الغرض أو ابعتلي لقطة شاشة من فيسبوك مع كلمتين وصف، وأنا بلاقيلك ياه وبرد عليك بالسعر.', 'No problem! Send me a photo or a Facebook screenshot with a short description, and I\'ll find it and reply with the price.');
    R.link = [L('صوّرها وابعتلي', 'Send a photo'), 'request']; R.pose = 'inspect'; return R;
  }
  if (has(t, ['اصلي','كفاله','ضمان','نوعيه','جوده','مضروب','تقليد','من وين','original','warranty','quality','fake'])){
    R.text = L('كل قطعة بفحصها بإيدي وبختمها قبل التغليف. الكفالة حسب المورد ومكتوبة بوصف كل منتج، وإذا ما في كفالة منكتب «بدون كفالة». وإذا وصلتك وفيها مشكلة، منبدّلها.', 'I inspect and stamp every item by hand before packing. Warranty is provided by the supplier and written on each product page; if there is none, it says «No warranty». If it arrives with a problem, we replace it.');
    R.pose = 'inspect'; R.chips = [C.swap, C.when]; return R;
  }
  if (has(t, ['توصيل','يوصل','بيوصل','توصل','يصل','تصل','تصلون','متى','امتى','ايمت','ايمتي','موعد','شحن','مناطق','منطقه','محافظه','وين بتوصلو','حلب','ادلب','دمشق','الشام','حمص','حماه','اللاذقيه','طرطوس','درعا','السويدا','القنيطره','دير الزور','الرقه','الحسكه','deliver','delivery','when','arrive','shipping','aleppo','idlib','damascus','homs','hama','latakia'])){
    R.text = L('اطلب أي وقت. ' + COVER_TEXT + ' وبس نسلّم طلبك لشركة الشحن بيطلعلك رقم الشحنة بصفحة الطلب لتتبّعه.', 'Order any time. ' + COVER_EN + ' Once we hand your order to the shipping company, the shipment number appears on your order page so you can track it.');
    if (prods.length) R.products = prods; R.pose = 'hand'; R.chips = [C.pay, C.area]; return R;
  }
  if (prods.length){
    R.text = prods.length > 1 ? L('إي موجود! وهي من أحسن الشي عنا، وكلها مفحوصة ومختومة:', 'Yes, available! Here are our best, all inspected and stamped:') : L('إي، موجود ومفحوص:', 'Yes, it\'s available and inspected:');
    R.products = prods; R.pose = 'laugh'; R.chips = [C.when, C.pay]; return R;
  }
  if (has(t, ['مرحبا','السلام','اهلين','اهلا','مساء الخير','هلا','صباح','مسا','هاي','hello','hi','hey','salam'])){
    R.text = L('أهلين وسهلين! أنا شيخ الكار. اسألني عن أي غرض، أو عن التوصيل والدفع والتبديل. شو بتحب تعرف؟', 'Welcome! I\'m Sheikh al-Kar. Ask me about any product, delivery, payment or exchanges. What would you like to know?');
    R.pose = 'wave'; R.chips = [C.when, C.pay, C.fryer, C.photo]; return R;
  }
  if (has(t, ['شكرا','يسلمو','تسلم','يعطيك','مشكور','ممنون','thank','thanks'])){ R.text = L('تكرم عينك! إذا احتجت شي تاني أنا هون.', 'You\'re welcome! I\'m here if you need anything else.'); R.pose = 'thumb'; return R; }
  if (has(t, ['موظف','شخص','بشري','اتصال','رقم','واتس','مدير','شكوى','شكوي','human','agent','whatsapp','complaint','call'])){
    R.text = L('أكيد. فيك تحكي مع خدمة العملاء عَ واتساب، وبيستقبلوا الشكاوى كمان.', 'Sure. You can reach customer service on WhatsApp; they also handle complaints.'); R.pose = 'present'; return R;
  }
  if (!prods.length && has(t, ['عندك','عندكم','عندكن','في عندك','موجود','متوفر','بدي','اريد','بتبيعو','ببيعو','بلاقي','do you have','have you','looking for','i want','i need'])){
    R.text = L('هالغرض مو عنا لهلق. صوّرلي ياه أو ابعتلي لقطة شاشة مع كلمتين وصف، وأنا بدوّر عليه وبرد عليك بالسعر.', 'We don\'t have that yet. Send me a photo or a screenshot with a short description, and I\'ll look for it and reply with the price.');
    R.link = [L('اطلبه منا بصورة', 'Request it with a photo'), 'request']; R.pose = 'inspect'; return R;
  }
  R.text = L('ما فهمت عليك منيح. اسألني عن غرض (مثلًا «عندكن خلاط؟») أو عن التوصيل والدفع والتبديل، أو صوّرلي الغرض وأنا بلاقيلك ياه.', 'I didn\'t quite get that. Ask me about a product (e.g. «Do you have a blender?») or about delivery, payment and exchanges, or send me a photo and I\'ll find it.');
  R.pose = 'surprised'; R.link = [L('صوّرها وابعتلي', 'Send a photo'), 'request']; R.chips = [C.when, C.pay, C.photo];
  return R;
}
