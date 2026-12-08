/* إيبلا شوب جملة · الواجهة (صفحة واحدة، عربية، بلا أدوات بناء) */
'use strict';
const S = { token: localStorage.getItem('jt') || '', user: null, cfg: {}, cats: [], cart: JSON.parse(localStorage.getItem('jcart') || '[]') };
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = localStorage.getItem('jlang') || (/^fr/i.test(navigator.language) ? 'fr' : /^en/i.test(navigator.language) ? 'en' : 'ar');
/* t(): the Arabic text is the key; I18N (i18n.js) holds English and French. {x} placeholders are filled from vars */
function t(s, vars){ let o = L === 'ar' ? s : ((window.I18N || {})[s] || [])[L === 'en' ? 0 : 1] || (L === 'ar' ? s : trPattern(s)); if (vars) o = o.replace(/\{(\w+)\}/g, (m, k) => vars[k] == null ? '' : vars[k]); return o; }
function trPattern(s){ for (const [re, en, fr] of (window.I18N_PATTERNS || [])){ const m = re.exec(s); if (m) return (L === 'en' ? en : fr).replace(/\$(\d)/g, (x, i) => t(m[i])); } return s; }
const tu = u => t(u);   // وحدة البيع (سيرية، كرتونة…)
const pname = p => (p.i18n && p.i18n[L] && p.i18n[L].name) || p.name;
const pdesc = p => (p.i18n && p.i18n[L] && p.i18n[L].description) || p.description;
const cname = c => (c.i18n && c.i18n[L]) || t(c.name);
const usd = n => n == null ? '' : '\u2066$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u2069';
const date = d => new Date(d).toLocaleDateString(L === 'ar' ? 'ar-SY-u-nu-latn' : L === 'fr' ? 'fr-FR' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
const TIER = { domestic: 'تاجر محلي (داخل سوريا)', export: 'تاجر تصدير (خارج سوريا)' };
const USTATUS = { pending: ['قيد المراجعة', 'warn'], approved: ['معتمد', 'ok'], rejected: ['مرفوض', 'bad'], suspended: ['موقوف', 'bad'] };
const OSTATUS = { new: ['جديد', 'warn'], quoted: ['بانتظار تأكيد التاجر', 'warn'], confirmed: ['مؤكد', 'ok'], shipped: ['تم الشحن', 'ok'], delivered: ['تم التسليم', 'ok'], cancelled: ['ملغي', 'bad'] };
const PAY = 'الدفع عند الاستلام فقط: شركة الشحن تسلّمك الطرد وتستلم منك المبلغ مباشرة. لا يوجد بيع بالآجل.';
const RETURNS = 'شروط البيع بالجملة: قبل خروج البضاعة من عند المنتج نرسل لك المبلغ النهائي، وتؤكده مرتين: في التطبيق ثم على واتساب. بعد تأكيدك لا يوجد تبديل ولا إرجاع أبدًا، إلا إذا وصلت مخالفة للمواصفات المتفق عليها أو معيوبة، وعندها يتحمل إيبلا شوب جملة كلفة الإرجاع.';
const COUNTRIES = ['سوريا', 'العراق', 'الأردن', 'لبنان', 'السعودية', 'الإمارات', 'الكويت', 'قطر', 'البحرين', 'عُمان', 'مصر', 'ليبيا', 'تونس', 'الجزائر', 'المغرب', 'السودان', 'اليمن', 'فلسطين', 'تركيا', 'أخرى'];

function toast(m){ const el = $('#toast'); el.textContent = t(m); el.classList.add('show'); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('show'), 2800); }
async function api(path, opt){
  opt = opt || {};
  const r = await fetch(path, { method: opt.method || 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, S.token ? { Authorization: 'Bearer ' + S.token } : {}),
    body: opt.body ? JSON.stringify(opt.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && S.token && path !== '/api/login'){ setToken(''); S.user = null; }
  if (!r.ok) throw new Error(j.error || 'تعذّر الاتصال، حاول مرة أخرى');
  return j;
}
function setToken(t){ S.token = t; t ? localStorage.setItem('jt', t) : localStorage.removeItem('jt'); }
function saveCart(){ localStorage.setItem('jcart', JSON.stringify(S.cart)); nav(); }
const isAdmin = () => S.user && S.user.role === 'admin';
const approved = () => S.user && S.user.status === 'approved';
const view = html => { $('#view').innerHTML = html; window.scrollTo(0, 0); };

function nav(){
  const r = location.hash.slice(1) || '/';
  const a = (href, label, extra) => `<a href="#${href}" class="${r === href || (href !== '/' && r.startsWith(href)) ? 'on' : ''}">${label}${extra || ''}</a>`;
  let h = a('/', t('المنتجات')) + a('/terms', t('الدفع والإرجاع'));
  if (!S.user) h += a('/login', t('دخول')) + a('/register', t('تسجيل تاجر'));
  else if (isAdmin()) h += a('/admin', t('لوحة الإدارة')) + `<a href="#/logout">${t('خروج')}</a>`;
  else h += a('/cart', t('السلة'), S.cart.length ? `<span class="count">${S.cart.length}</span>` : '') + a('/orders', t('طلباتي')) + `<a href="#/logout">${t('خروج')}</a>`;
  $('#nav').innerHTML = h;
  let b = '';
  if (S.user && !isAdmin()){
    if (S.user.status === 'pending') b = `<div class="note">${t('حسابك قيد المراجعة. ستظهر لك الأسعار ويمكنك الطلب بعد موافقة الإدارة.')} ${waLink(t('تواصل معنا على واتساب'))}</div>`;
    else if (S.user.status === 'rejected') b = `<div class="note bad">${t('لم تتم الموافقة على حسابك.')} ${waLink(t('تواصل معنا للاستفسار'))}</div>`;
  }
  $('#banner').innerHTML = b;
}
function waLink(text){ return S.cfg.whatsapp ? ` <a href="https://wa.me/${esc(S.cfg.whatsapp)}" target="_blank" rel="noopener">${esc(text)}</a>` : ''; }
function priceBox(p, prices){
  if (prices && p.price != null) return `<div class="price">${usd(p.price)} <span class="small muted">/ ${esc(tu(p.unit_label))}</span></div>` +
    (p.pieces_per_unit > 1 ? `<div class="small muted">${usd(p.price / p.pieces_per_unit)} ${t('للقطعة')}</div>` : '');
  if (prices) return `<span class="locked">${t('السعر عند الطلب')}</span>`;
  if (!S.user) return `<span class="locked">${t('🔒 سجّل كتاجر لرؤية السعر')}</span>`;
  return `<span class="locked">${t('🔒 السعر بعد اعتماد حسابك')}</span>`;
}
const unitText = p => `${esc(tu(p.unit_label))}${p.pieces_per_unit > 1 ? ` = ${p.pieces_per_unit} ${t('قطعة')}` : ''}`;

/* ---------- catalog ---------- */
async function catalog(params){
  const cat = params.get('cat') || '', qs = params.get('q') || '';
  view(`<div class="empty">${t('جارٍ التحميل…')}</div>`);
  const d = await api('/api/products?' + new URLSearchParams({ cat, q: qs }));
  const hero = !S.user ? `<div class="hero"><h1>${t('منتجات سورية بسعر الجملة')}</h1><p>${t('للتجار وأصحاب المحلات داخل سوريا وفي كل الدول العربية. الأسعار تظهر بعد تسجيل حسابك وموافقة الإدارة عليه. الدفع عند الاستلام عبر شركة الشحن.')} <a href="#/terms" style="color:#e3b448">${t('اقرأ شروط الدفع والإرجاع')}</a></p><a class="btn gold" href="#/register">${t('سجّل كتاجر')}</a> <a class="btn light" href="#/login">${t('لدي حساب')}</a></div>` : '';
  view(`${hero}
    <form class="row" id="sf" style="margin-bottom:10px"><input class="grow" name="q" placeholder="${t('ابحث عن منتج أو رمز…')}" value="${esc(qs)}"><button class="btn">${t('بحث')}</button></form>
    <div class="chips" style="margin-bottom:12px"><a class="chip ${cat ? '' : 'on'}" href="#/">${t('الكل')}</a>${S.cats.map(c => `<a class="chip ${String(c.id) === cat ? 'on' : ''}" href="#/?cat=${c.id}">${esc(cname(c))}</a>`).join('')}</div>
    ${d.products.length ? `<div class="grid">${d.products.map(p => `
      <a class="card" href="#/p/${p.id}"><div class="ph" style="${p.images[0] ? `background-image:url('${esc(p.images[0])}')` : ''}">${p.images[0] ? '' : '👕'}</div>
      <div class="bd"><div class="nm" dir="auto">${esc(pname(p))}</div>${p.brand ? `<div class="small mk" dir="auto">${esc(p.brand)}</div>` : ''}<div class="small muted">${unitText(p)}</div>
      <div class="small muted">${t('أقل طلب:')} ${p.min_units} ${esc(tu(p.unit_label))}</div><div style="margin-top:auto">${priceBox(p, d.prices)}</div></div></a>`).join('')}</div>`
      : `<div class="empty">${t('لا توجد منتجات هنا بعد.')}</div>`}`);
  $('#sf').onsubmit = e => { e.preventDefault(); const v = e.target.q.value.trim(); location.hash = '#/?' + new URLSearchParams(Object.assign(cat ? { cat } : {}, v ? { q: v } : {})); };
}
async function product(id){
  const d = await api('/api/products/' + id), p = d.product;
  const cat = S.cats.find(c => c.id === p.category_id);
  const fields = cat ? cat.fields : [];
  const rows = fields.filter(f => p.attrs[f.key]).map(f => `<tr><td>${esc(t(f.label))}</td><td dir="auto">${esc(p.attrs[f.key])}</td></tr>`).join('');
  const canBuy = d.prices && p.price != null && !isAdmin();
  view(`<p><a href="#/">${t('← كل المنتجات')}</a></p><div class="detail">
    <div class="gallery"><div class="main" id="gm" style="${p.images[0] ? `background-image:url('${esc(p.images[0])}')` : ''}"></div>
      <div class="thumbs">${p.images.map(u => `<img src="${esc(u)}" alt="" data-u="${esc(u)}">`).join('')}</div></div>
    <div><h1 dir="auto">${esc(pname(p))}</h1>${p.brand ? `<div class="mk">${t('الماركة / المعمل')}: <b dir="auto">${esc(p.brand)}</b></div>` : ''}${p.sku ? `<div class="small muted">${t('رمز المنتج:')} ${esc(p.sku)}</div>` : ''}
      <div style="margin:10px 0">${priceBox(p, d.prices)}</div>
      <table class="attrs"><tr><td>${t('وحدة البيع')}</td><td>${unitText(p)}</td></tr><tr><td>${t('أقل كمية للطلب')}</td><td>${p.min_units} ${esc(tu(p.unit_label))}</td></tr>${rows}<tr><td>${t('الدفع')}</td><td>${t('عند الاستلام عبر شركة الشحن (لا بيع بالآجل)')}</td></tr><tr><td>${t('التبديل والإرجاع')}</td><td>${t('لا يوجد، إلا إن وصلت البضاعة مخالفة للمواصفات أو معيوبة، والكلفة علينا')}</td></tr></table>
      ${pdesc(p) ? `<p dir="auto" style="white-space:pre-line">${esc(pdesc(p))}</p>` : ''}
      ${canBuy ? `<label>${t('الكمية')} (${esc(tu(p.unit_label))})</label><div class="qty"><button id="qm">−</button><input id="qv" inputmode="numeric" value="${p.min_units}"><button id="qp">+</button></div>
        <label>${t('ملاحظة على الطلب (لون، مقاس… اختياري)')}</label><input id="qo" maxlength="200">
        <p class="small muted" id="qt"></p><button class="btn gold" id="add">${t('أضف إلى السلة')}</button>`
      : !S.user ? `<a class="btn gold" href="#/register">${t('سجّل كتاجر لترى السعر وتطلب')}</a>` : ''}
    </div></div>`);
  document.querySelectorAll('.thumbs img').forEach(i => i.onclick = () => { $('#gm').style.backgroundImage = `url('${i.dataset.u}')`; });
  if (!canBuy) return;
  const qv = $('#qv'), upd = () => { const n = parseInt(qv.value, 10) || 0; $('#qt').textContent = `${t('المجموع')}: ${usd(n * p.price)}${p.pieces_per_unit > 1 ? ` (${n * p.pieces_per_unit} ${t('قطعة')})` : ''}`; };
  $('#qm').onclick = () => { qv.value = Math.max(p.min_units, (parseInt(qv.value, 10) || 0) - 1); upd(); };
  $('#qp').onclick = () => { qv.value = (parseInt(qv.value, 10) || 0) + 1; upd(); };
  qv.oninput = upd; upd();
  $('#add').onclick = () => {
    const n = parseInt(qv.value, 10) || 0;
    if (n < p.min_units) return toast(t('أقل كمية {n} {u}', { n: p.min_units, u: tu(p.unit_label) }));
    const opt = $('#qo').value.trim(), ex = S.cart.find(l => l.product_id === p.id && l.options === opt);
    if (ex) ex.qty += n; else S.cart.push({ product_id: p.id, name: pname(p), unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit, min_units: p.min_units, price: p.price, image: p.images[0] || '', qty: n, options: opt });
    saveCart(); toast('أُضيف إلى السلة');
  };
}


/* ---------- terms: how ordering, payment and returns work ---------- */
function terms(){
  const wa = S.cfg.whatsapp ? `https://wa.me/${esc(S.cfg.whatsapp)}` : '';
  const html = L !== 'ar' && window.TERMS_HTML ? window.TERMS_HTML[L](wa) : TERMS_AR(wa);
  view(`<div class="box" style="max-width:760px;margin:0 auto">${html}${S.user ? '' : `<p><a class="btn gold" href="#/register">${t('سجّل كتاجر')}</a></p>`}</div>`);
}
const TERMS_AR = wa => `<h1>كيف نعمل: الطلب والدفع والإرجاع</h1>
    <p>إيبلا شوب جملة يبيع بالجملة فقط، للتجار وأصحاب المحلات داخل سوريا وخارجها. هذه الشروط تنطبق على كل طلب، فاقرأها قبل أن تطلب.</p>
    <h2>١. خطوات الطلب</h2>
    <ol><li>تختار المنتجات والكميات وترسل الطلب من السلة.</li>
      <li>نراجع الطلب ونرسل لك <b>المبلغ النهائي</b> شاملًا أجرة الشحن.</li>
      <li><b>تؤكد الطلب مرتين:</b> أولًا بزر «أوافق» في صفحة «طلباتي»، ثم برسالة تأكيد على واتساب.</li>
      <li>بعد التأكيدين فقط تخرج البضاعة من عند المنتج إلى شركة الشحن.</li></ol>
    <h2>٢. الدفع: طريقة واحدة فقط</h2>
    <div class="note"><b>الدفع عند الاستلام عبر شركة الشحن.</b> لا يوجد بيع بالآجل أبدًا.</div>
    <ul><li>المنتج يسلّم الطرد لشركة الشحن.</li>
      <li>شركة الشحن توصل الطرد إليك في بلدك، داخل سوريا أو خارجها.</li>
      <li>تدفع المبلغ النهائي لشركة الشحن عند استلام الطرد، وهي تحوّله إلينا.</li>
      <li>لا يوجد دفع داخل الموقع أو التطبيق.</li></ul>
    <h2>٣. التبديل والإرجاع</h2>
    <div class="note bad"><b>بعد تأكيدك للطلب لا يمكن تبديله ولا إرجاعه.</b></div>
    <p>الاستثناء الوحيد: أن تصل البضاعة <b>معيوبة</b> أو <b>غير مطابقة للمواصفات المتفق عليها</b> (الصنف، المقاس، اللون، الخامة، الكمية). في هذه الحالة فقط يُرجع الطلب، و<b>يتحمل إيبلا شوب جملة كلفة الإرجاع</b> كاملة.</p>
    <p>لذلك راجع المنتج والكمية والمبلغ جيدًا قبل أن تؤكد. إن كان عندك أي سؤال، اسألنا قبل التأكيد.</p>
    <h2>٤. إن وصلت البضاعة معيوبة أو مخالفة</h2>
    <p>تواصل معنا فور الاستلام${wa ? ` على <a href="${wa}" target="_blank" rel="noopener">واتساب</a>` : ''}، وأرسل صورًا واضحة للطرد والبضاعة ورقم الطلب.</p>
    <h2>٥. الأسعار</h2>
    <p>الأسعار بالدولار وتظهر بعد موافقة الإدارة على حسابك. سعر التاجر داخل سوريا يختلف عن سعر التصدير، والإدارة تحدد نوع حسابك.</p>`;

/* ---------- cart & orders ---------- */
function cart(){
  if (!S.user) return (location.hash = '#/login');
  const exp = S.user.tier === 'export';
  if (!S.cart.length) return view(`<h1>${t('السلة')}</h1><div class="empty">${t('السلة فارغة.')} <a href="#/">${t('تصفّح المنتجات')}</a></div>`);
  const total = S.cart.reduce((s, l) => s + l.qty * l.price, 0);
  view(`<h1>${t('السلة')}</h1><div class="list">${S.cart.map((l, i) => `<div class="item">${l.image ? `<img src="${esc(l.image)}" alt="">` : '<div class="noimg"></div>'}
      <div class="grow"><b>${esc(l.name)}</b><div class="small muted">${l.qty} ${esc(tu(l.unit_label))} × ${usd(l.price)}${l.options ? ' · ' + esc(l.options) : ''}</div></div>
      <div><b>${usd(l.qty * l.price)}</b><br><button class="btn light sm" data-rm="${i}">${t('حذف')}</button></div></div>`).join('')}</div>
    <div class="box" style="margin-top:12px"><div class="row"><span class="grow">${t('المجموع')}</span><span class="total">${usd(total)}</span></div>
    <p class="small muted">${t(exp ? 'أنت تاجر تصدير: سيصل طلبك كطلب عرض سعر. نراجعه ونرسل لك السعر النهائي مع أجرة الشحن قبل التنفيذ.' : 'نرسل لك المبلغ النهائي مع أجرة الشحن لتؤكده، ثم يخرج الطلب مع شركة الشحن.')}</p>
    <p class="note small">${t(PAY)}</p>
    <p class="note small">${t(RETURNS)}</p><label style="color:var(--ink)"><input type="checkbox" id="terms" style="width:auto"> ${t('قرأت شروط الدفع والإرجاع وأوافق عليها')} <a href="#/terms" target="_blank">(${t('الشروط كاملة')})</a></label>
    <label>${t('ملاحظات (عنوان التسليم، موعد، تفاصيل…)')}</label><textarea id="note" maxlength="1000"></textarea>
    <p><button class="btn gold" id="send" ${approved() ? '' : 'disabled'}>${t(exp ? 'أرسل طلب عرض السعر' : 'أرسل الطلب')}</button></p></div>`);
  document.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { S.cart.splice(+b.dataset.rm, 1); saveCart(); cart(); });
  $('#send').onclick = async e => {
    if (!$('#terms').checked) return toast('وافق على الشروط أولًا');
    e.target.disabled = true;
    try {
      const r = await api('/api/orders', { method: 'POST', body: { items: S.cart.map(l => ({ product_id: l.product_id, qty: l.qty, options: l.options })), note: $('#note').value, accept_terms: true } });
      S.cart = []; saveCart(); toast(r.kind === 'quote' ? 'وصل طلب عرض السعر' : 'وصل طلبك'); location.hash = '#/orders';
    } catch (err){ toast(err.message); e.target.disabled = false; }
  };
}
function orderCard(o, admin){
  const st = OSTATUS[o.status] || [o.status, ''];
  return `<div class="box"><div class="row"><b class="grow">${t(o.kind === 'quote' ? 'طلب عرض سعر رقم {n}' : 'طلب رقم {n}', { n: o.id })}</b><span class="tag ${st[1]}">${t(st[0])}</span></div>
    <div class="small muted">${date(o.created_at)}${admin ? ` · ${esc(o.trader.business)} (${esc(o.trader.name)}) · ${esc(t(o.trader.country))}${o.trader.city ? ' / ' + esc(o.trader.city) : ''} · <a href="https://wa.me/${esc(o.trader.phone)}" target="_blank" rel="noopener" dir="ltr">+${esc(o.trader.phone)}</a> · ${t(o.tier === 'export' ? 'تصدير' : 'محلي')}` : ''}</div>
    <table class="attrs">${o.items.map(i => `<tr><td>${esc(i.name)}${i.options ? ' · ' + esc(i.options) : ''}</td><td>${i.qty} ${esc(tu(i.unit_label))} × ${usd(i.price)} = <b>${usd(i.line)}</b></td></tr>`).join('')}</table>
    <div class="row"><span class="grow">${t('المجموع')}${o.kind === 'quote' ? ' ' + t('(قبل الشحن)') : ''}</span><b>${usd(o.total)}</b></div>
    ${o.final_total != null ? `<div class="row"><span class="grow">${t('السعر النهائي المعتمد')}</span><b class="price">${usd(o.final_total)}</b></div>` : ''}
    ${!admin ? `<p class="small muted">${t('الدفع عند الاستلام لشركة الشحن.')}</p>` : ''}
    ${o.buyer_confirmed_at ? `<p class="small tag ok">${t('أكّد التاجر في التطبيق')} ${date(o.buyer_confirmed_at)}</p> ` : ''}${o.whatsapp_confirmed_at ? `<p class="small tag ok">${t('وصل تأكيده على واتساب')}</p>` : ''}
    ${!admin && o.status === 'quoted' && o.final_total != null ? `<div class="note"><b>${t('بانتظار تأكيدك:')}</b> ${t('المبلغ النهائي {x} يُدفع لشركة الشحن عند الاستلام.', { x: usd(o.final_total) })}<p style="font-weight:700;color:var(--bad)">${t('انتبه: بعد التأكيد لا يمكن تبديل الطلب ولا إرجاعه، إلا إذا وصل معيوبًا أو غير مطابق للمواصفات المتفق عليها، وعندها نتحمل نحن كلفة الإرجاع.')}</p><p class="small">${t('بعد الضغط على «أوافق» يفتح واتساب برسالة تأكيد جاهزة، أرسلها لنا.')} <a href="#/terms">${t('الشروط كاملة')}</a></p>
      <label style="color:var(--ink)"><input type="checkbox" data-terms="${o.id}" style="width:auto"> ${t('أوافق على المبلغ والشروط')}</label><p class="row"><button class="btn gold sm" data-ok="${o.id}">${t('أوافق، أرسلوا الطلب')}</button><button class="btn light sm" data-no="${o.id}">${t('لا أريد الطلب')}</button></p></div>` : ''}
    ${admin && o.status !== 'cancelled' && !(o.buyer_confirmed_at && o.whatsapp_confirmed_at) ? `<p class="small muted">${t('الخطوات: اكتب المبلغ النهائي واختر «أُرسل المبلغ النهائي»، ثم يؤكد التاجر في التطبيق وعلى واتساب. لا يمكن الشحن قبل التأكيدين.')}</p>` : ''}
    ${o.note ? `<p class="small">${t('ملاحظة التاجر:')} ${esc(o.note)}</p>` : ''}${o.admin_note && !admin ? `<p class="small note ok">${t('من الإدارة:')} ${esc(o.admin_note)}</p>` : ''}
    ${admin ? `<div class="two"><div><label>${t('الحالة')}</label><select data-st="${o.id}">${Object.keys(OSTATUS).map(k => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${t(OSTATUS[k][0])}</option>`).join('')}</select></div>
      <div><label>${t('المبلغ النهائي $ الذي تحصّله شركة الشحن')}</label><input data-fin="${o.id}" inputmode="decimal" value="${o.final_total == null ? '' : o.final_total}"></div></div>
      <label style="color:var(--ink)"><input type="checkbox" data-wa="${o.id}" style="width:auto" ${o.whatsapp_confirmed_at ? 'checked' : ''}> ${t('وصل تأكيد التاجر على واتساب')}</label><label>${t('رسالة للتاجر')}</label><input data-an="${o.id}" value="${esc(o.admin_note)}"><p><button class="btn sm" data-save="${o.id}">${t('حفظ')}</button></p>` : ''}</div>`;
}
async function orders(){
  if (!S.user) return (location.hash = '#/login');
  const list = await api('/api/orders');
  view(`<h1>${t('طلباتي')}</h1>${list.length ? list.map(o => orderCard(o)).join('') : `<div class="empty">${t('لا توجد طلبات بعد.')}</div>`}`);
  document.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => {
    const id = b.dataset.ok; if (!$(`[data-terms="${id}"]`).checked) return toast('ضع علامة الموافقة على الشروط أولًا');
    try { await api(`/api/orders/${id}/confirm`, { method: 'POST', body: { accept_terms: true } }); toast('تم التأكيد. أرسل الآن التأكيد على واتساب'); orders(); const o = list.find(x => String(x.id) === id);
    if (S.cfg.whatsapp) location.href = `https://wa.me/${S.cfg.whatsapp}?text=${encodeURIComponent(t('أؤكد طلب الجملة رقم {n} بمبلغ {x}$ والدفع عند الاستلام، وأوافق على شروط البيع.', { n: id, x: o.final_total }))}`; } catch (e){ toast(e.message); } });
  document.querySelectorAll('[data-no]').forEach(b => b.onclick = async () => {
    try { await api(`/api/orders/${b.dataset.no}/decline`, { method: 'POST', body: {} }); toast('أُلغي الطلب'); orders(); } catch (e){ toast(e.message); } });
}

/* ---------- accounts ---------- */
function login(){
  view(`<form class="form" id="f"><h1>${t('دخول التجار')}</h1><label>${t('رقم الهاتف مع رمز البلد')}</label><input name="phone" dir="ltr" inputmode="tel" placeholder="+963 9xx xxx xxx" required>
    <label>${t('كلمة السر')}</label><input name="password" type="password" required><p><button class="btn gold" style="width:100%">${t('دخول')}</button></p>
    <p class="small muted">${t('ليس لديك حساب؟')} <a href="#/register">${t('سجّل كتاجر')}</a></p></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('/api/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); setToken(r.token); S.user = r.user; location.hash = r.user.role === 'admin' ? '#/admin' : '#/'; }
    catch (err){ toast(err.message); }
  };
}
function register(){
  view(`<form class="form" id="f"><h1>${t('تسجيل تاجر جديد')}</h1><p class="small muted">${t('البيع بالجملة فقط، والدفع عند الاستلام عبر شركة الشحن (لا بيع بالآجل). بعد التسجيل تراجع الإدارة حسابك وتحدد نوعه (محلي أو تصدير)، ثم تظهر لك الأسعار.')}</p>
    <label>${t('الاسم الكامل')}</label><input name="name" required maxlength="80">
    <label>${t('اسم المحل أو الشركة')}</label><input name="business" required maxlength="120">
    <label>${t('نوع النشاط (محل ألبسة، موزّع، مستورد…)')}</label><input name="activity" maxlength="300">
    <div class="two"><div><label>${t('البلد')}</label><select name="country" required>${COUNTRIES.map(c => `<option value="${c}">${t(c)}</option>`).join('')}</select></div><div><label>${t('المدينة')}</label><input name="city" maxlength="60"></div></div>
    <label>${t('رقم الهاتف (واتساب) مع رمز البلد')}</label><input name="phone" dir="ltr" inputmode="tel" placeholder="+963 9xx xxx xxx" required>
    <label>${t('البريد الإلكتروني (اختياري)')}</label><input name="email" type="email" dir="ltr" maxlength="120">
    <label>${t('كلمة السر (6 أحرف على الأقل)')}</label><input name="password" type="password" minlength="6" required>
    <label style="color:var(--ink)"><input type="checkbox" required style="width:auto"> ${t('قرأت شروط الدفع والإرجاع وأوافق عليها')} <a href="#/terms" target="_blank">(${t('الشروط كاملة')})</a></label>
    <p><button class="btn gold" style="width:100%">${t('أرسل طلب التسجيل')}</button></p><p class="small muted">${t('لديك حساب؟')} <a href="#/login">${t('ادخل')}</a></p></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('/api/register', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); setToken(r.token); S.user = r.user; toast('وصل طلب تسجيلك'); location.hash = '#/'; }
    catch (err){ toast(err.message); }
  };
}

/* ---------- admin ---------- */
async function admin(tab){
  if (!isAdmin()) return (location.hash = '#/login');
  tab = tab || 'traders';
  const st = await api('/api/admin/stats');
  const tabs = [['traders', `${t('التجار')}${st.pending ? ` (${t('{n} بانتظار الموافقة', { n: st.pending })})` : ''}`], ['orders', t('الطلبات')], ['products', t('المنتجات')], ['cats', t('الأقسام')], ['settings', t('الإعدادات')]];
  const head = `<h1>${t('لوحة إدارة الجملة')}</h1><div class="stats"><div class="stat"><b>${st.pending}</b>${t('تاجر بانتظار الموافقة')}</div><div class="stat"><b>${st.traders}</b>${t('تاجر معتمد')}</div>
    <div class="stat"><b>${st.open_orders}</b>${t('طلب مفتوح')}</div><div class="stat"><b>${st.products}</b>${t('منتج معروض')}</div></div>
    <div class="tabs">${tabs.map(x => `<a class="chip ${x[0] === tab ? 'on' : ''}" href="#/admin/${x[0]}">${x[1]}</a>`).join('')}</div><div id="adm"></div>`;
  view(head);
  await ({ traders: aTraders, orders: aOrders, products: aProducts, cats: aCats, settings: aSettings }[tab] || aTraders)();
}
async function aTraders(){
  const list = await api('/api/admin/users');
  $('#adm').innerHTML = list.length ? list.map(u => { const s = USTATUS[u.status]; return `<div class="box"><div class="row"><b class="grow">${esc(u.business)} · ${esc(u.name)}</b><span class="tag ${s[1]}">${t(s[0])}</span></div>
    <div class="small muted">${esc(t(u.country))}${u.city ? ' / ' + esc(u.city) : ''} · <a dir="ltr" href="https://wa.me/${esc(u.phone)}" target="_blank" rel="noopener">+${esc(u.phone)}</a>${u.email ? ' · ' + esc(u.email) : ''} · ${t('سجّل')} ${date(u.created_at)}</div>
    ${u.activity ? `<div class="small">${t('النشاط:')} ${esc(u.activity)}</div>` : ''}
    <div class="two"><div><label>${t('نوع الحساب (يحدد السعر الذي يراه)')}</label><select data-tier="${u.id}"><option value="">${t('— اختر —')}</option>
      ${Object.keys(TIER).map(k => `<option value="${k}" ${u.tier === k || (!u.tier && (k === 'domestic') === (u.country === 'سوريا')) ? 'selected' : ''}>${t(TIER[k])}</option>`).join('')}</select></div>
      <div><label>${t('ملاحظة داخلية')}</label><input data-note="${u.id}" value="${esc(u.admin_note)}"></div></div>
    <p class="row">${u.status !== 'approved' ? `<button class="btn gold sm" data-act="approved" data-id="${u.id}">${t('موافقة')}</button>` : `<button class="btn sm" data-act="approved" data-id="${u.id}">${t('حفظ')}</button>`}
      ${u.status === 'pending' ? `<button class="btn light sm" data-act="rejected" data-id="${u.id}">${t('رفض')}</button>` : ''}
      ${u.status === 'approved' ? `<button class="btn bad sm" data-act="suspended" data-id="${u.id}">${t('إيقاف')}</button>` : ''}</p></div>`; }).join('') : `<div class="empty">${t('لا يوجد تجار مسجلون بعد.')}</div>`;
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    const id = b.dataset.id, tier = $(`[data-tier="${id}"]`).value || null;
    try { await api('/api/admin/users/' + id, { method: 'PATCH', body: { status: b.dataset.act, tier, admin_note: $(`[data-note="${id}"]`).value } }); toast('تم الحفظ'); admin('traders'); }
    catch (e){ toast(e.message); }
  });
}
async function aOrders(){
  const list = await api('/api/admin/orders');
  $('#adm').innerHTML = list.length ? list.map(o => orderCard(o, true)).join('') : `<div class="empty">${t('لا توجد طلبات بعد.')}</div>`;
  document.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.save;
    try { await api('/api/admin/orders/' + id, { method: 'PATCH', body: { status: $(`[data-st="${id}"]`).value, final_total: $(`[data-fin="${id}"]`).value.trim(), whatsapp_confirmed: $(`[data-wa="${id}"]`).checked, admin_note: $(`[data-an="${id}"]`).value } }); toast('تم الحفظ'); }
    catch (e){ toast(e.message); }
  });
}
async function aProducts(){
  const d = await api('/api/products?all=1');
  $('#adm').innerHTML = `<p><a class="btn gold" href="#/admin/edit/new">${t('+ منتج جديد')}</a></p><div class="list">${d.products.map(p => `<div class="item">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="">` : '<div class="noimg"></div>'}
    <div class="grow"><b>${esc(p.name)}</b>${p.brand ? ' · ' + esc(p.brand) : ''} ${p.active ? '' : `<span class="tag bad">${t('مخفي')}</span>`}<div class="small muted">${t('محلي:')} ${p.price_domestic == null ? '—' : usd(p.price_domestic)} · ${t('تصدير:')} ${p.price_export == null ? '—' : usd(p.price_export)} / ${esc(tu(p.unit_label))}${p.supplier_name ? ' · ' + t('المورد:') + ' ' + esc(p.supplier_name) : ''}</div></div>
    <a class="btn light sm" href="#/admin/edit/${p.id}">${t('تعديل')}</a></div>`).join('') || `<div class="empty">${t('لا توجد منتجات بعد.')}</div>`}</div>`;
}
function shrink(file){
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const m = 1400, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85)); };
    img.onerror = () => no(new Error('تعذّر قراءة الصورة')); img.src = url;
  });
}
async function editProduct(id){
  if (!isAdmin()) return (location.hash = '#/login');
  const p = id === 'new' ? { name: '', description: '', sku: '', unit_label: 'سيرية', brand: '', i18n: {}, pieces_per_unit: 6, min_units: 1, price_domestic: '', price_export: '', attrs: {}, images: [], supplier_name: '', supplier_phone: '', active: true, category_id: (S.cats[0] || {}).id }
    : (await api('/api/products/' + id)).product;
  let imgs = p.images.slice();
  const fieldsFor = cid => ((S.cats.find(c => c.id === +cid) || {}).fields || []).map(f => `<label>${esc(t(f.label))}</label><input data-attr="${esc(f.key)}" value="${esc(p.attrs[f.key] || '')}">`).join('');
  view(`<p><a href="#/admin/products">${t('← المنتجات')}</a></p><form class="form" id="f" style="max-width:640px"><h1>${t(id === 'new' ? 'منتج جديد' : 'تعديل منتج')}</h1>
    <label>${t('الاسم')}</label><input name="name" required value="${esc(p.name)}">
    <div class="two"><div><label>${t('القسم')}</label><select name="category_id">${S.cats.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(cname(c))}</option>`).join('')}</select></div>
      <div><label>${t('رمز المنتج (اختياري)')}</label><input name="sku" value="${esc(p.sku)}"></div></div>
    <label>${t('الماركة أو اسم المعمل (اختياري، يظهر للتجار تحت اسم المنتج)')}</label><input name="brand" maxlength="80" value="${esc(p.brand || '')}">
    <div class="two"><div><label>${t('وحدة البيع')}</label><input name="unit_label" list="units" value="${esc(p.unit_label)}"><datalist id="units"><option value="سيرية"></option><option value="كرتونة"></option><option value="دزينة"></option><option value="قطعة"></option><option value="طرد"></option></datalist></div>
      <div><label>${t('عدد القطع في الوحدة')}</label><input name="pieces_per_unit" inputmode="numeric" value="${p.pieces_per_unit}"></div></div>
    <label>${t('أقل كمية للطلب (بالوحدات)')}</label><input name="min_units" inputmode="numeric" value="${p.min_units}">
    <div class="two"><div><label>${t('سعر الوحدة للتاجر المحلي $')}</label><input name="price_domestic" inputmode="decimal" value="${p.price_domestic == null ? '' : p.price_domestic}"></div>
      <div><label>${t('سعر الوحدة لتاجر التصدير $')}</label><input name="price_export" inputmode="decimal" value="${p.price_export == null ? '' : p.price_export}"></div></div>
    <div id="attrs">${fieldsFor(p.category_id)}</div>
    <label>${t('الوصف')}</label><textarea name="description">${esc(p.description)}</textarea>
    <details style="margin-top:10px"><summary>${t('الاسم والوصف بالإنجليزية والفرنسية (اختياري)')}</summary>
      <label>English name</label><input data-i18n="en.name" dir="ltr" value="${esc(((p.i18n || {}).en || {}).name || '')}">
      <label>English description</label><textarea data-i18n="en.description" dir="ltr">${esc(((p.i18n || {}).en || {}).description || '')}</textarea>
      <label>Nom en français</label><input data-i18n="fr.name" dir="ltr" value="${esc(((p.i18n || {}).fr || {}).name || '')}">
      <label>Description en français</label><textarea data-i18n="fr.description" dir="ltr">${esc(((p.i18n || {}).fr || {}).description || '')}</textarea></details>
    <label>${t('الصور')}</label><div class="imgs" id="imgs"></div><input type="file" id="file" accept="image/*" multiple>
    <div class="two"><div><label>${t('المنتِج / المورد (لا يظهر للتجار)')}</label><input name="supplier_name" value="${esc(p.supplier_name)}"></div>
      <div><label>${t('هاتف المورد (لا يظهر للتجار)')}</label><input name="supplier_phone" dir="ltr" value="${esc(p.supplier_phone)}"></div></div>
    <label><input type="checkbox" name="active" style="width:auto" ${p.active ? 'checked' : ''}> ${t('معروض في المتجر')}</label>
    <p><button class="btn gold">${t('حفظ')}</button></p></form>`);
  const drawImgs = () => { $('#imgs').innerHTML = imgs.map((u, i) => `<div><img src="${esc(u)}" alt=""><button type="button" data-x="${i}">×</button></div>`).join('');
    document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { imgs.splice(+b.dataset.x, 1); drawImgs(); }); };
  drawImgs();
  $('[name=category_id]').onchange = e => { $('#attrs').innerHTML = fieldsFor(e.target.value); };
  $('#file').onchange = async e => {
    for (const f of e.target.files){ try { toast('جارٍ رفع الصورة…'); const r = await api('/api/admin/images', { method: 'POST', body: { data: await shrink(f) } }); imgs.push(r.url); drawImgs(); } catch (err){ toast(err.message); } }
    e.target.value = '';
  };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.target)); b.active = !!e.target.active.checked; b.images = imgs; b.attrs = {};
    document.querySelectorAll('[data-attr]').forEach(i => { b.attrs[i.dataset.attr] = i.value; });
    b.i18n = { en: {}, fr: {} }; document.querySelectorAll('[data-i18n]').forEach(i => { const [l, k] = i.dataset.i18n.split('.'); b.i18n[l][k] = i.value; });
    try { await api(id === 'new' ? '/api/admin/products' : '/api/admin/products/' + id, { method: id === 'new' ? 'POST' : 'PUT', body: b }); toast('تم الحفظ'); location.hash = '#/admin/products'; }
    catch (err){ toast(err.message); }
  };
}
async function aCats(){
  S.cats = await api('/api/categories');
  $('#adm').innerHTML = `<p class="small muted">${t('كل قسم له خانات خاصة به. مثال: الألبسة (المقاسات، الألوان، الخامة)، والزيوت (الحجم، نوع العبوة، بلد المنشأ). اكتب الخانات مفصولة بفاصلة.')}</p>
    ${S.cats.map(c => `<div class="box"><div class="two"><div><label>${t('اسم القسم')}</label><input data-cn="${c.id}" value="${esc(c.name)}"><input data-cen="${c.id}" dir="ltr" placeholder="English" value="${esc((c.i18n || {}).en || '')}" style="margin-top:4px"><input data-cfr="${c.id}" dir="ltr" placeholder="Français" value="${esc((c.i18n || {}).fr || '')}" style="margin-top:4px"></div><div><label>${t('الخانات')}</label><input data-cf="${c.id}" value="${esc(c.fields.map(f => f.label).join('، '))}"></div></div>
      <p class="row"><label style="margin:0"><input type="checkbox" data-ca="${c.id}" style="width:auto" ${c.active ? 'checked' : ''}> ${t('ظاهر')}</label><button class="btn sm" data-cs="${c.id}">${t('حفظ')}</button></p></div>`).join('')}
    <div class="box"><h2>${t('قسم جديد')}</h2><div class="two"><div><label>${t('اسم القسم')}</label><input id="nn" placeholder="${t('مثال: زيوت وصابون')}"></div><div><label>${t('الخانات')}</label><input id="nf" placeholder="${t('الحجم، نوع العبوة، بلد المنشأ')}"></div></div><p><button class="btn gold sm" id="nadd">${t('إضافة')}</button></p></div>`;
  const parse = (s, old) => s.split(/[،,]/).map(x => x.trim()).filter(Boolean).map(label => { const o = (old || []).find(f => f.label === label); return { key: o ? o.key : label, label }; });
  document.querySelectorAll('[data-cs]').forEach(b => b.onclick = async () => { const id = b.dataset.cs, c = S.cats.find(x => x.id === +id);
    try { await api('/api/admin/categories/' + id, { method: 'PUT', body: { name: $(`[data-cn="${id}"]`).value, fields: parse($(`[data-cf="${id}"]`).value, c.fields), active: $(`[data-ca="${id}"]`).checked, sort: c.sort, i18n: { en: $(`[data-cen="${id}"]`).value, fr: $(`[data-cfr="${id}"]`).value } } }); toast('تم الحفظ'); }
    catch (e){ toast(e.message); } });
  $('#nadd').onclick = async () => { try { await api('/api/admin/categories', { method: 'POST', body: { name: $('#nn').value, fields: parse($('#nf').value), sort: S.cats.length + 1 } }); toast('أُضيف القسم'); admin('cats'); } catch (e){ toast(e.message); } };
}
async function aSettings(){
  const c = S.cfg;
  $('#adm').innerHTML = `<div class="form" style="max-width:none"><label>${t('اسم المتجر')}</label><input id="sn" value="${esc(c.store_name)}">
    <label>${t('رقم واتساب الإدارة (يظهر للتجار للتواصل)')}</label><input id="sw" dir="ltr" value="${c.whatsapp ? '+' + esc(c.whatsapp) : ''}" placeholder="+963…">
    <label>${t('نبذة قصيرة')}</label><textarea id="sa">${esc(c.about || '')}</textarea><p><button class="btn gold" id="ss">${t('حفظ')}</button></p></div>`;
  $('#ss').onclick = async () => { try { await api('/api/admin/settings', { method: 'PUT', body: { store_name: $('#sn').value, whatsapp: $('#sw').value, about: $('#sa').value } }); S.cfg = await api('/api/config'); paintName(); toast('تم الحفظ'); } catch (e){ toast(e.message); } };
}

/* ---------- router ---------- */
function paintName(){ $('#storeName').textContent = L === 'ar' ? (S.cfg.store_name || 'إيبلا شوب جملة') : t('إيبلا شوب جملة'); document.title = $('#storeName').textContent; }
async function route(){
  const [p, qs] = (location.hash.slice(1) || '/').split('?');
  const params = new URLSearchParams(qs || ''), parts = p.split('/').filter(Boolean);
  if (p === '/logout'){ await api('/api/logout', { method: 'POST' }).catch(() => {}); setToken(''); S.user = null; S.cart = []; saveCart(); location.hash = '#/'; return; }
  nav();
  try {
    if (!parts.length) await catalog(params);
    else if (parts[0] === 'p') await product(parts[1]);
    else if (parts[0] === 'terms') terms();
    else if (parts[0] === 'login') login();
    else if (parts[0] === 'register') register();
    else if (parts[0] === 'cart') cart();
    else if (parts[0] === 'orders') await orders();
    else if (parts[0] === 'admin' && parts[1] === 'edit') await editProduct(parts[2]);
    else if (parts[0] === 'admin') await admin(parts[1]);
    else await catalog(params);
  } catch (e){ view(`<div class="empty">${esc(t(e.message))}</div>`); }
}
(async function start(){
  document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr';
  $('#tagline').textContent = t('بيع بالجملة للتجار فقط');
  const ls = $('#lang'); ls.value = L; ls.onchange = () => { localStorage.setItem('jlang', ls.value); location.reload(); };
  try {
    const [me, cfg, cats] = await Promise.all([api('/api/me'), api('/api/config'), api('/api/categories')]);
    S.user = me.user; S.cfg = cfg; S.cats = cats; paintName();
    if (!S.user && S.token) setToken('');
  } catch (e){ /* offline: route() shows the error */ }
  addEventListener('hashchange', route); route();
})();
