/* إيبلا شوب جملة · الواجهة (صفحة واحدة، عربية، بلا أدوات بناء) */
'use strict';
const S = { token: localStorage.getItem('jt') || '', user: null, cfg: {}, cats: [], cart: JSON.parse(localStorage.getItem('jcart') || '[]') };
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = n => n == null ? '' : '\u2066$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u2069';
const date = d => new Date(d).toLocaleDateString('ar-SY-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' });
const TIER = { domestic: 'تاجر محلي (داخل سوريا)', export: 'تاجر تصدير (خارج سوريا)' };
const USTATUS = { pending: ['قيد المراجعة', 'warn'], approved: ['معتمد', 'ok'], rejected: ['مرفوض', 'bad'], suspended: ['موقوف', 'bad'] };
const OSTATUS = { new: ['جديد', 'warn'], quoted: ['بانتظار تأكيد التاجر', 'warn'], confirmed: ['مؤكد', 'ok'], shipped: ['تم الشحن', 'ok'], delivered: ['تم التسليم', 'ok'], cancelled: ['ملغي', 'bad'] };
const PAY = 'الدفع عند الاستلام فقط: شركة الشحن تسلّمك الطرد وتستلم منك المبلغ مباشرة. لا يوجد بيع بالآجل.';
const RETURNS = 'شروط البيع بالجملة: قبل خروج البضاعة من عند المنتج نرسل لك المبلغ النهائي، وتؤكده مرتين: في التطبيق ثم على واتساب. بعد تأكيدك لا يوجد تبديل ولا إرجاع أبدًا، إلا إذا وصلت مخالفة للمواصفات المتفق عليها أو معيوبة، وعندها يتحمل إيبلا شوب جملة كلفة الإرجاع.';
const COUNTRIES = ['سوريا', 'العراق', 'الأردن', 'لبنان', 'السعودية', 'الإمارات', 'الكويت', 'قطر', 'البحرين', 'عُمان', 'مصر', 'ليبيا', 'تونس', 'الجزائر', 'المغرب', 'السودان', 'اليمن', 'فلسطين', 'تركيا', 'أخرى'];

function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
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
  let h = a('/', 'المنتجات') + a('/terms', 'الدفع والإرجاع');
  if (!S.user) h += a('/login', 'دخول') + a('/register', 'تسجيل تاجر');
  else if (isAdmin()) h += a('/admin', 'لوحة الإدارة') + `<a href="#/logout">خروج</a>`;
  else h += a('/cart', 'السلة', S.cart.length ? `<span class="count">${S.cart.length}</span>` : '') + a('/orders', 'طلباتي') + `<a href="#/logout">خروج</a>`;
  $('#nav').innerHTML = h;
  let b = '';
  if (S.user && !isAdmin()){
    if (S.user.status === 'pending') b = `<div class="note">حسابك قيد المراجعة. ستظهر لك الأسعار ويمكنك الطلب بعد موافقة الإدارة.${waLink(' تواصل معنا على واتساب')}</div>`;
    else if (S.user.status === 'rejected') b = `<div class="note bad">لم تتم الموافقة على حسابك.${waLink(' تواصل معنا للاستفسار')}</div>`;
  }
  $('#banner').innerHTML = b;
}
function waLink(text){ return S.cfg.whatsapp ? ` <a href="https://wa.me/${esc(S.cfg.whatsapp)}" target="_blank" rel="noopener">${esc(text)}</a>` : ''; }
function priceBox(p, prices){
  if (prices && p.price != null) return `<div class="price">${usd(p.price)} <span class="small muted">/ ${esc(p.unit_label)}</span></div>` +
    (p.pieces_per_unit > 1 ? `<div class="small muted">${usd(p.price / p.pieces_per_unit)} للقطعة</div>` : '');
  if (prices) return `<span class="locked">السعر عند الطلب</span>`;
  if (!S.user) return `<span class="locked">🔒 سجّل كتاجر لرؤية السعر</span>`;
  return `<span class="locked">🔒 السعر بعد اعتماد حسابك</span>`;
}
const unitText = p => `${esc(p.unit_label)}${p.pieces_per_unit > 1 ? ` = ${p.pieces_per_unit} قطعة` : ''}`;

/* ---------- catalog ---------- */
async function catalog(params){
  const cat = params.get('cat') || '', qs = params.get('q') || '';
  view('<div class="empty">جارٍ التحميل…</div>');
  const d = await api('/api/products?' + new URLSearchParams({ cat, q: qs }));
  const hero = !S.user ? `<div class="hero"><h1>منتجات سورية بسعر الجملة</h1><p>للتجار وأصحاب المحلات داخل سوريا وفي كل الدول العربية. الأسعار تظهر بعد تسجيل حسابك وموافقة الإدارة عليه. الدفع عند الاستلام عبر شركة الشحن. <a href="#/terms" style="color:#e3b448">اقرأ شروط الدفع والإرجاع</a></p><a class="btn gold" href="#/register">سجّل كتاجر</a> <a class="btn light" href="#/login">لدي حساب</a></div>` : '';
  view(`${hero}
    <form class="row" id="sf" style="margin-bottom:10px"><input class="grow" name="q" placeholder="ابحث عن منتج أو رمز…" value="${esc(qs)}"><button class="btn">بحث</button></form>
    <div class="chips" style="margin-bottom:12px"><a class="chip ${cat ? '' : 'on'}" href="#/">الكل</a>${S.cats.map(c => `<a class="chip ${String(c.id) === cat ? 'on' : ''}" href="#/?cat=${c.id}">${esc(c.name)}</a>`).join('')}</div>
    ${d.products.length ? `<div class="grid">${d.products.map(p => `
      <a class="card" href="#/p/${p.id}"><div class="ph" style="${p.images[0] ? `background-image:url('${esc(p.images[0])}')` : ''}">${p.images[0] ? '' : '👕'}</div>
      <div class="bd"><div class="nm">${esc(p.name)}</div><div class="small muted">${unitText(p)}</div>
      <div class="small muted">أقل طلب: ${p.min_units} ${esc(p.unit_label)}</div><div style="margin-top:auto">${priceBox(p, d.prices)}</div></div></a>`).join('')}</div>`
      : '<div class="empty">لا توجد منتجات هنا بعد.</div>'}`);
  $('#sf').onsubmit = e => { e.preventDefault(); const v = e.target.q.value.trim(); location.hash = '#/?' + new URLSearchParams(Object.assign(cat ? { cat } : {}, v ? { q: v } : {})); };
}
async function product(id){
  const d = await api('/api/products/' + id), p = d.product;
  const cat = S.cats.find(c => c.id === p.category_id);
  const fields = cat ? cat.fields : [];
  const rows = fields.filter(f => p.attrs[f.key]).map(f => `<tr><td>${esc(f.label)}</td><td>${esc(p.attrs[f.key])}</td></tr>`).join('');
  const canBuy = d.prices && p.price != null && !isAdmin();
  view(`<p><a href="#/">← كل المنتجات</a></p><div class="detail">
    <div class="gallery"><div class="main" id="gm" style="${p.images[0] ? `background-image:url('${esc(p.images[0])}')` : ''}"></div>
      <div class="thumbs">${p.images.map(u => `<img src="${esc(u)}" alt="" data-u="${esc(u)}">`).join('')}</div></div>
    <div><h1>${esc(p.name)}</h1>${p.sku ? `<div class="small muted">رمز المنتج: ${esc(p.sku)}</div>` : ''}
      <div style="margin:10px 0">${priceBox(p, d.prices)}</div>
      <table class="attrs"><tr><td>وحدة البيع</td><td>${unitText(p)}</td></tr><tr><td>أقل كمية للطلب</td><td>${p.min_units} ${esc(p.unit_label)}</td></tr>${rows}<tr><td>الدفع</td><td>عند الاستلام عبر شركة الشحن (لا بيع بالآجل)</td></tr><tr><td>التبديل والإرجاع</td><td>لا يوجد، إلا إن وصلت البضاعة مخالفة للمواصفات أو معيوبة، والكلفة علينا</td></tr></table>
      ${p.description ? `<p style="white-space:pre-line">${esc(p.description)}</p>` : ''}
      ${canBuy ? `<label>الكمية (${esc(p.unit_label)})</label><div class="qty"><button id="qm">−</button><input id="qv" inputmode="numeric" value="${p.min_units}"><button id="qp">+</button></div>
        <label>ملاحظة على الطلب (لون، مقاس… اختياري)</label><input id="qo" maxlength="200">
        <p class="small muted" id="qt"></p><button class="btn gold" id="add">أضف إلى السلة</button>`
      : !S.user ? `<a class="btn gold" href="#/register">سجّل كتاجر لترى السعر وتطلب</a>` : ''}
    </div></div>`);
  document.querySelectorAll('.thumbs img').forEach(i => i.onclick = () => { $('#gm').style.backgroundImage = `url('${i.dataset.u}')`; });
  if (!canBuy) return;
  const qv = $('#qv'), upd = () => { const n = parseInt(qv.value, 10) || 0; $('#qt').textContent = `المجموع: ${usd(n * p.price)}${p.pieces_per_unit > 1 ? ` (${n * p.pieces_per_unit} قطعة)` : ''}`; };
  $('#qm').onclick = () => { qv.value = Math.max(p.min_units, (parseInt(qv.value, 10) || 0) - 1); upd(); };
  $('#qp').onclick = () => { qv.value = (parseInt(qv.value, 10) || 0) + 1; upd(); };
  qv.oninput = upd; upd();
  $('#add').onclick = () => {
    const n = parseInt(qv.value, 10) || 0;
    if (n < p.min_units) return toast(`أقل كمية ${p.min_units} ${p.unit_label}`);
    const opt = $('#qo').value.trim(), ex = S.cart.find(l => l.product_id === p.id && l.options === opt);
    if (ex) ex.qty += n; else S.cart.push({ product_id: p.id, name: p.name, unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit, min_units: p.min_units, price: p.price, image: p.images[0] || '', qty: n, options: opt });
    saveCart(); toast('أُضيف إلى السلة');
  };
}


/* ---------- terms: how ordering, payment and returns work ---------- */
function terms(){
  view(`<div class="box" style="max-width:760px;margin:0 auto"><h1>كيف نعمل: الطلب والدفع والإرجاع</h1>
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
    <p>تواصل معنا فور الاستلام${S.cfg.whatsapp ? ` على <a href="https://wa.me/${esc(S.cfg.whatsapp)}" target="_blank" rel="noopener" dir="ltr">واتساب</a>` : ''}، وأرسل صورًا واضحة للطرد والبضاعة ورقم الطلب.</p>
    <h2>٥. الأسعار</h2>
    <p>الأسعار بالدولار وتظهر بعد موافقة الإدارة على حسابك. سعر التاجر داخل سوريا يختلف عن سعر التصدير، والإدارة تحدد نوع حسابك.</p>
    ${S.user ? '' : '<p><a class="btn gold" href="#/register">سجّل كتاجر</a></p>'}</div>`);
}

/* ---------- cart & orders ---------- */
function cart(){
  if (!S.user) return (location.hash = '#/login');
  const exp = S.user.tier === 'export';
  if (!S.cart.length) return view('<h1>السلة</h1><div class="empty">السلة فارغة. <a href="#/">تصفّح المنتجات</a></div>');
  const total = S.cart.reduce((s, l) => s + l.qty * l.price, 0);
  view(`<h1>السلة</h1><div class="list">${S.cart.map((l, i) => `<div class="item">${l.image ? `<img src="${esc(l.image)}" alt="">` : '<div class="noimg"></div>'}
      <div class="grow"><b>${esc(l.name)}</b><div class="small muted">${l.qty} ${esc(l.unit_label)} × ${usd(l.price)}${l.options ? ' · ' + esc(l.options) : ''}</div></div>
      <div><b>${usd(l.qty * l.price)}</b><br><button class="btn light sm" data-rm="${i}">حذف</button></div></div>`).join('')}</div>
    <div class="box" style="margin-top:12px"><div class="row"><span class="grow">المجموع</span><span class="total">${usd(total)}</span></div>
    ${exp ? '<p class="small muted">أنت تاجر تصدير: سيصل طلبك كطلب عرض سعر. نراجعه ونرسل لك السعر النهائي مع أجرة الشحن قبل التنفيذ.</p>' : '<p class="small muted">نرسل لك المبلغ النهائي مع أجرة الشحن لتؤكده، ثم يخرج الطلب مع شركة الشحن.</p>'}
    <p class="note small">${PAY}</p>
    <p class="note small">${RETURNS}</p><label style="color:var(--ink)"><input type="checkbox" id="terms" style="width:auto"> قرأت <a href="#/terms" target="_blank">شروط الدفع والإرجاع</a> وأوافق عليها</label>
    <label>ملاحظات (عنوان التسليم، موعد، تفاصيل…)</label><textarea id="note" maxlength="1000"></textarea>
    <p><button class="btn gold" id="send" ${approved() ? '' : 'disabled'}>${exp ? 'أرسل طلب عرض السعر' : 'أرسل الطلب'}</button></p></div>`);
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
  return `<div class="box"><div class="row"><b class="grow">${o.kind === 'quote' ? 'طلب عرض سعر' : 'طلب'} رقم ${o.id}</b><span class="tag ${st[1]}">${st[0]}</span></div>
    <div class="small muted">${date(o.created_at)}${admin ? ` · ${esc(o.trader.business)} (${esc(o.trader.name)}) · ${esc(o.trader.country)}${o.trader.city ? ' / ' + esc(o.trader.city) : ''} · <a href="https://wa.me/${esc(o.trader.phone)}" target="_blank" rel="noopener" dir="ltr">+${esc(o.trader.phone)}</a> · ${o.tier === 'export' ? 'تصدير' : 'محلي'}` : ''}</div>
    <table class="attrs">${o.items.map(i => `<tr><td>${esc(i.name)}${i.options ? ' · ' + esc(i.options) : ''}</td><td>${i.qty} ${esc(i.unit_label)} × ${usd(i.price)} = <b>${usd(i.line)}</b></td></tr>`).join('')}</table>
    <div class="row"><span class="grow">المجموع${o.kind === 'quote' ? ' (قبل الشحن)' : ''}</span><b>${usd(o.total)}</b></div>
    ${o.final_total != null ? `<div class="row"><span class="grow">السعر النهائي المعتمد</span><b class="price">${usd(o.final_total)}</b></div>` : ''}
    ${!admin ? `<p class="small muted">الدفع عند الاستلام لشركة الشحن.</p>` : ''}
    ${o.buyer_confirmed_at ? `<p class="small tag ok">أكّد التاجر في التطبيق ${date(o.buyer_confirmed_at)}</p> ` : ''}${o.whatsapp_confirmed_at ? `<p class="small tag ok">وصل تأكيده على واتساب</p>` : ''}
    ${!admin && o.status === 'quoted' && o.final_total != null ? `<div class="note"><b>بانتظار تأكيدك:</b> المبلغ النهائي ${usd(o.final_total)} يُدفع لشركة الشحن عند الاستلام.<p style="font-weight:700;color:var(--bad)">انتبه: بعد التأكيد لا يمكن تبديل الطلب ولا إرجاعه، إلا إذا وصل معيوبًا أو غير مطابق للمواصفات المتفق عليها، وعندها نتحمل نحن كلفة الإرجاع.</p><p class="small">بعد الضغط على «أوافق» يفتح واتساب برسالة تأكيد جاهزة، أرسلها لنا. <a href="#/terms">الشروط كاملة</a></p>
      <label style="color:var(--ink)"><input type="checkbox" data-terms="${o.id}" style="width:auto"> أوافق على المبلغ والشروط</label><p class="row"><button class="btn gold sm" data-ok="${o.id}">أوافق، أرسلوا الطلب</button><button class="btn light sm" data-no="${o.id}">لا أريد الطلب</button></p></div>` : ''}
    ${admin && o.status !== 'cancelled' && !(o.buyer_confirmed_at && o.whatsapp_confirmed_at) ? `<p class="small muted">الخطوات: اكتب المبلغ النهائي واختر «أُرسل المبلغ النهائي»، ثم يؤكد التاجر في التطبيق وعلى واتساب. لا يمكن الشحن قبل التأكيدين.</p>` : ''}
    ${o.note ? `<p class="small">ملاحظة التاجر: ${esc(o.note)}</p>` : ''}${o.admin_note && !admin ? `<p class="small note ok">من الإدارة: ${esc(o.admin_note)}</p>` : ''}
    ${admin ? `<div class="two"><div><label>الحالة</label><select data-st="${o.id}">${Object.keys(OSTATUS).map(k => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${OSTATUS[k][0]}</option>`).join('')}</select></div>
      <div><label>المبلغ النهائي $ الذي تحصّله شركة الشحن</label><input data-fin="${o.id}" inputmode="decimal" value="${o.final_total == null ? '' : o.final_total}"></div></div>
      <label style="color:var(--ink)"><input type="checkbox" data-wa="${o.id}" style="width:auto" ${o.whatsapp_confirmed_at ? 'checked' : ''}> وصل تأكيد التاجر على واتساب</label><label>رسالة للتاجر</label><input data-an="${o.id}" value="${esc(o.admin_note)}"><p><button class="btn sm" data-save="${o.id}">حفظ</button></p>` : ''}</div>`;
}
async function orders(){
  if (!S.user) return (location.hash = '#/login');
  const list = await api('/api/orders');
  view(`<h1>طلباتي</h1>${list.length ? list.map(o => orderCard(o)).join('') : '<div class="empty">لا توجد طلبات بعد.</div>'}`);
  document.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => {
    const id = b.dataset.ok; if (!$(`[data-terms="${id}"]`).checked) return toast('ضع علامة الموافقة على الشروط أولًا');
    try { await api(`/api/orders/${id}/confirm`, { method: 'POST', body: { accept_terms: true } }); toast('تم التأكيد. أرسل الآن التأكيد على واتساب'); orders(); const o = list.find(x => String(x.id) === id);
    if (S.cfg.whatsapp) location.href = `https://wa.me/${S.cfg.whatsapp}?text=${encodeURIComponent(`أؤكد طلب الجملة رقم ${id} بمبلغ ${o.final_total}$ والدفع عند الاستلام، وأوافق على شروط البيع.`)}`; } catch (e){ toast(e.message); } });
  document.querySelectorAll('[data-no]').forEach(b => b.onclick = async () => {
    try { await api(`/api/orders/${b.dataset.no}/decline`, { method: 'POST', body: {} }); toast('أُلغي الطلب'); orders(); } catch (e){ toast(e.message); } });
}

/* ---------- accounts ---------- */
function login(){
  view(`<form class="form" id="f"><h1>دخول التجار</h1><label>رقم الهاتف مع رمز البلد</label><input name="phone" dir="ltr" inputmode="tel" placeholder="+963 9xx xxx xxx" required>
    <label>كلمة السر</label><input name="password" type="password" required><p><button class="btn gold" style="width:100%">دخول</button></p>
    <p class="small muted">ليس لديك حساب؟ <a href="#/register">سجّل كتاجر</a></p></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('/api/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); setToken(r.token); S.user = r.user; location.hash = r.user.role === 'admin' ? '#/admin' : '#/'; }
    catch (err){ toast(err.message); }
  };
}
function register(){
  view(`<form class="form" id="f"><h1>تسجيل تاجر جديد</h1><p class="small muted">البيع بالجملة فقط، والدفع عند الاستلام عبر شركة الشحن (لا بيع بالآجل). بعد التسجيل تراجع الإدارة حسابك وتحدد نوعه (محلي أو تصدير)، ثم تظهر لك الأسعار.</p>
    <label>الاسم الكامل</label><input name="name" required maxlength="80">
    <label>اسم المحل أو الشركة</label><input name="business" required maxlength="120">
    <label>نوع النشاط (محل ألبسة، موزّع، مستورد…)</label><input name="activity" maxlength="300">
    <div class="two"><div><label>البلد</label><select name="country" required>${COUNTRIES.map(c => `<option>${c}</option>`).join('')}</select></div><div><label>المدينة</label><input name="city" maxlength="60"></div></div>
    <label>رقم الهاتف (واتساب) مع رمز البلد</label><input name="phone" dir="ltr" inputmode="tel" placeholder="+963 9xx xxx xxx" required>
    <label>البريد الإلكتروني (اختياري)</label><input name="email" type="email" dir="ltr" maxlength="120">
    <label>كلمة السر (6 أحرف على الأقل)</label><input name="password" type="password" minlength="6" required>
    <label style="color:var(--ink)"><input type="checkbox" required style="width:auto"> قرأت <a href="#/terms" target="_blank">شروط الدفع والإرجاع</a> وأوافق عليها</label>
    <p><button class="btn gold" style="width:100%">أرسل طلب التسجيل</button></p><p class="small muted">لديك حساب؟ <a href="#/login">ادخل</a></p></form>`);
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
  const tabs = [['traders', `التجار${st.pending ? ` (${st.pending} بانتظار الموافقة)` : ''}`], ['orders', 'الطلبات'], ['products', 'المنتجات'], ['cats', 'الأقسام'], ['settings', 'الإعدادات']];
  const head = `<h1>لوحة إدارة الجملة</h1><div class="stats"><div class="stat"><b>${st.pending}</b>تاجر بانتظار الموافقة</div><div class="stat"><b>${st.traders}</b>تاجر معتمد</div>
    <div class="stat"><b>${st.open_orders}</b>طلب مفتوح</div><div class="stat"><b>${st.products}</b>منتج معروض</div></div>
    <div class="tabs">${tabs.map(t => `<a class="chip ${t[0] === tab ? 'on' : ''}" href="#/admin/${t[0]}">${t[1]}</a>`).join('')}</div><div id="adm"></div>`;
  view(head);
  await ({ traders: aTraders, orders: aOrders, products: aProducts, cats: aCats, settings: aSettings }[tab] || aTraders)();
}
async function aTraders(){
  const list = await api('/api/admin/users');
  $('#adm').innerHTML = list.length ? list.map(u => { const s = USTATUS[u.status]; return `<div class="box"><div class="row"><b class="grow">${esc(u.business)} · ${esc(u.name)}</b><span class="tag ${s[1]}">${s[0]}</span></div>
    <div class="small muted">${esc(u.country)}${u.city ? ' / ' + esc(u.city) : ''} · <a dir="ltr" href="https://wa.me/${esc(u.phone)}" target="_blank" rel="noopener">+${esc(u.phone)}</a>${u.email ? ' · ' + esc(u.email) : ''} · سجّل ${date(u.created_at)}</div>
    ${u.activity ? `<div class="small">النشاط: ${esc(u.activity)}</div>` : ''}
    <div class="two"><div><label>نوع الحساب (يحدد السعر الذي يراه)</label><select data-tier="${u.id}"><option value="">— اختر —</option>
      ${Object.keys(TIER).map(k => `<option value="${k}" ${u.tier === k || (!u.tier && (k === 'domestic') === (u.country === 'سوريا')) ? 'selected' : ''}>${TIER[k]}</option>`).join('')}</select></div>
      <div><label>ملاحظة داخلية</label><input data-note="${u.id}" value="${esc(u.admin_note)}"></div></div>
    <p class="row">${u.status !== 'approved' ? `<button class="btn gold sm" data-act="approved" data-id="${u.id}">موافقة</button>` : `<button class="btn sm" data-act="approved" data-id="${u.id}">حفظ</button>`}
      ${u.status === 'pending' ? `<button class="btn light sm" data-act="rejected" data-id="${u.id}">رفض</button>` : ''}
      ${u.status === 'approved' ? `<button class="btn bad sm" data-act="suspended" data-id="${u.id}">إيقاف</button>` : ''}</p></div>`; }).join('') : '<div class="empty">لا يوجد تجار مسجلون بعد.</div>';
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    const id = b.dataset.id, tier = $(`[data-tier="${id}"]`).value || null;
    try { await api('/api/admin/users/' + id, { method: 'PATCH', body: { status: b.dataset.act, tier, admin_note: $(`[data-note="${id}"]`).value } }); toast('تم الحفظ'); admin('traders'); }
    catch (e){ toast(e.message); }
  });
}
async function aOrders(){
  const list = await api('/api/admin/orders');
  $('#adm').innerHTML = list.length ? list.map(o => orderCard(o, true)).join('') : '<div class="empty">لا توجد طلبات بعد.</div>';
  document.querySelectorAll('[data-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.save;
    try { await api('/api/admin/orders/' + id, { method: 'PATCH', body: { status: $(`[data-st="${id}"]`).value, final_total: $(`[data-fin="${id}"]`).value.trim(), whatsapp_confirmed: $(`[data-wa="${id}"]`).checked, admin_note: $(`[data-an="${id}"]`).value } }); toast('تم الحفظ'); }
    catch (e){ toast(e.message); }
  });
}
async function aProducts(){
  const d = await api('/api/products?all=1');
  $('#adm').innerHTML = `<p><a class="btn gold" href="#/admin/edit/new">+ منتج جديد</a></p><div class="list">${d.products.map(p => `<div class="item">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="">` : '<div class="noimg"></div>'}
    <div class="grow"><b>${esc(p.name)}</b> ${p.active ? '' : '<span class="tag bad">مخفي</span>'}<div class="small muted">محلي: ${p.price_domestic == null ? '—' : usd(p.price_domestic)} · تصدير: ${p.price_export == null ? '—' : usd(p.price_export)} / ${esc(p.unit_label)}${p.supplier_name ? ' · المورد: ' + esc(p.supplier_name) : ''}</div></div>
    <a class="btn light sm" href="#/admin/edit/${p.id}">تعديل</a></div>`).join('') || '<div class="empty">لا توجد منتجات بعد.</div>'}</div>`;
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
  const p = id === 'new' ? { name: '', description: '', sku: '', unit_label: 'سيرية', pieces_per_unit: 6, min_units: 1, price_domestic: '', price_export: '', attrs: {}, images: [], supplier_name: '', supplier_phone: '', active: true, category_id: (S.cats[0] || {}).id }
    : (await api('/api/products/' + id)).product;
  let imgs = p.images.slice();
  const fieldsFor = cid => ((S.cats.find(c => c.id === +cid) || {}).fields || []).map(f => `<label>${esc(f.label)}</label><input data-attr="${esc(f.key)}" value="${esc(p.attrs[f.key] || '')}">`).join('');
  view(`<p><a href="#/admin/products">← المنتجات</a></p><form class="form" id="f" style="max-width:640px"><h1>${id === 'new' ? 'منتج جديد' : 'تعديل منتج'}</h1>
    <label>الاسم</label><input name="name" required value="${esc(p.name)}">
    <div class="two"><div><label>القسم</label><select name="category_id">${S.cats.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div><label>رمز المنتج (اختياري)</label><input name="sku" value="${esc(p.sku)}"></div></div>
    <div class="two"><div><label>وحدة البيع</label><input name="unit_label" list="units" value="${esc(p.unit_label)}"><datalist id="units"><option>سيرية</option><option>كرتونة</option><option>دزينة</option><option>قطعة</option><option>طرد</option></datalist></div>
      <div><label>عدد القطع في الوحدة</label><input name="pieces_per_unit" inputmode="numeric" value="${p.pieces_per_unit}"></div></div>
    <label>أقل كمية للطلب (بالوحدات)</label><input name="min_units" inputmode="numeric" value="${p.min_units}">
    <div class="two"><div><label>سعر الوحدة للتاجر المحلي $</label><input name="price_domestic" inputmode="decimal" value="${p.price_domestic == null ? '' : p.price_domestic}"></div>
      <div><label>سعر الوحدة لتاجر التصدير $</label><input name="price_export" inputmode="decimal" value="${p.price_export == null ? '' : p.price_export}"></div></div>
    <div id="attrs">${fieldsFor(p.category_id)}</div>
    <label>الوصف</label><textarea name="description">${esc(p.description)}</textarea>
    <label>الصور</label><div class="imgs" id="imgs"></div><input type="file" id="file" accept="image/*" multiple>
    <div class="two"><div><label>المنتِج / المورد (لا يظهر للتجار)</label><input name="supplier_name" value="${esc(p.supplier_name)}"></div>
      <div><label>هاتف المورد (لا يظهر للتجار)</label><input name="supplier_phone" dir="ltr" value="${esc(p.supplier_phone)}"></div></div>
    <label><input type="checkbox" name="active" style="width:auto" ${p.active ? 'checked' : ''}> معروض في المتجر</label>
    <p><button class="btn gold">حفظ</button></p></form>`);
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
    try { await api(id === 'new' ? '/api/admin/products' : '/api/admin/products/' + id, { method: id === 'new' ? 'POST' : 'PUT', body: b }); toast('تم الحفظ'); location.hash = '#/admin/products'; }
    catch (err){ toast(err.message); }
  };
}
async function aCats(){
  S.cats = await api('/api/categories');
  $('#adm').innerHTML = `<p class="small muted">كل قسم له خانات خاصة به. مثال: الألبسة (المقاسات، الألوان، الخامة)، والزيوت (الحجم، نوع العبوة، بلد المنشأ). اكتب الخانات مفصولة بفاصلة.</p>
    ${S.cats.map(c => `<div class="box"><div class="two"><div><label>اسم القسم</label><input data-cn="${c.id}" value="${esc(c.name)}"></div><div><label>الخانات</label><input data-cf="${c.id}" value="${esc(c.fields.map(f => f.label).join('، '))}"></div></div>
      <p class="row"><label style="margin:0"><input type="checkbox" data-ca="${c.id}" style="width:auto" ${c.active ? 'checked' : ''}> ظاهر</label><button class="btn sm" data-cs="${c.id}">حفظ</button></p></div>`).join('')}
    <div class="box"><h2>قسم جديد</h2><div class="two"><div><label>اسم القسم</label><input id="nn" placeholder="مثال: زيوت وصابون"></div><div><label>الخانات</label><input id="nf" placeholder="الحجم، نوع العبوة، بلد المنشأ"></div></div><p><button class="btn gold sm" id="nadd">إضافة</button></p></div>`;
  const parse = (s, old) => s.split(/[،,]/).map(x => x.trim()).filter(Boolean).map(label => { const o = (old || []).find(f => f.label === label); return { key: o ? o.key : label, label }; });
  document.querySelectorAll('[data-cs]').forEach(b => b.onclick = async () => { const id = b.dataset.cs, c = S.cats.find(x => x.id === +id);
    try { await api('/api/admin/categories/' + id, { method: 'PUT', body: { name: $(`[data-cn="${id}"]`).value, fields: parse($(`[data-cf="${id}"]`).value, c.fields), active: $(`[data-ca="${id}"]`).checked, sort: c.sort } }); toast('تم الحفظ'); }
    catch (e){ toast(e.message); } });
  $('#nadd').onclick = async () => { try { await api('/api/admin/categories', { method: 'POST', body: { name: $('#nn').value, fields: parse($('#nf').value), sort: S.cats.length + 1 } }); toast('أُضيف القسم'); admin('cats'); } catch (e){ toast(e.message); } };
}
async function aSettings(){
  const c = S.cfg;
  $('#adm').innerHTML = `<div class="form" style="max-width:none"><label>اسم المتجر</label><input id="sn" value="${esc(c.store_name)}">
    <label>رقم واتساب الإدارة (يظهر للتجار للتواصل)</label><input id="sw" dir="ltr" value="${c.whatsapp ? '+' + esc(c.whatsapp) : ''}" placeholder="+963…">
    <label>نبذة قصيرة</label><textarea id="sa">${esc(c.about || '')}</textarea><p><button class="btn gold" id="ss">حفظ</button></p></div>`;
  $('#ss').onclick = async () => { try { await api('/api/admin/settings', { method: 'PUT', body: { store_name: $('#sn').value, whatsapp: $('#sw').value, about: $('#sa').value } }); S.cfg = await api('/api/config'); paintName(); toast('تم الحفظ'); } catch (e){ toast(e.message); } };
}

/* ---------- router ---------- */
function paintName(){ $('#storeName').textContent = S.cfg.store_name || 'إيبلا شوب جملة'; }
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
  } catch (e){ view(`<div class="empty">${esc(e.message)}</div>`); }
}
(async function start(){
  try {
    const [me, cfg, cats] = await Promise.all([api('/api/me'), api('/api/config'), api('/api/categories')]);
    S.user = me.user; S.cfg = cfg; S.cats = cats; paintName();
    if (!S.user && S.token) setToken('');
  } catch (e){ /* offline: route() shows the error */ }
  addEventListener('hashchange', route); route();
})();
