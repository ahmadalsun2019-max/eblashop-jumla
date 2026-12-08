/* إيبلا شوب جملة · الواجهة (صفحة واحدة، بلا أدوات بناء) · الهوية «شقيق + بيان» مع شيخ الكار */
'use strict';
const readCart = () => { try { const c = JSON.parse(localStorage.getItem('jcart') || '[]'); return Array.isArray(c) ? c : []; } catch (e){ return []; } };
const S = { token: localStorage.getItem('jt') || '', user: null, cfg: {}, cats: [], cart: readCart() };
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANGS = ['ar', 'en', 'fr'];
let L = (() => { const s = localStorage.getItem('jlang'); if (LANGS.includes(s)) return s; return /^fr/i.test(navigator.language) ? 'fr' : /^en/i.test(navigator.language) ? 'en' : 'ar'; })();

/* t(): the Arabic text is the key; I18N (i18n.js) holds English and French. {x} placeholders are filled from vars */
function t(s, vars){
  let o = L === 'ar' ? s : (((window.I18N || {})[s] || [])[L === 'en' ? 0 : 1] || trPattern(s));
  if (vars) o = o.replace(/\{(\w+)\}/g, (m, k) => vars[k] == null ? '' : vars[k]);
  return o;
}
function trPattern(s){ for (const [re, en, fr] of (window.I18N_PATTERNS || [])){ const m = re.exec(s); if (m) return (L === 'en' ? en : fr).replace(/\$(\d)/g, (x, i) => t(m[i])); } return s; }
const pname = p => (p.i18n && p.i18n[L] && p.i18n[L].name) || p.name;
const pdesc = p => (p.i18n && p.i18n[L] && p.i18n[L].description) || p.description;
const cname = c => (c.i18n && c.i18n[L]) || t(c.name);
const fmt = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = n => n == null ? '' : `<span class="num">$${fmt(n)}</span>`;           // داخل HTML
const usdT = n => n == null ? '' : '⁦$' + fmt(n) + '⁩';                   // نص عادي (رسائل، واتساب)
const date = d => new Date(d).toLocaleDateString(L === 'ar' ? 'ar-SY-u-nu-latn' : L === 'fr' ? 'fr-FR' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
const pad = n => String(n).padStart(4, '0');
const pcode = p => p.sku || 'EB-' + pad(p.id);
const ocode = o => (o.kind === 'quote' ? 'Q-' : 'W-') + pad(o.id);
const safeImg = u => /^\/?img\/[A-Za-z0-9._-]+$/.test(u || '') ? u : '';
const waNum = () => /^\d{6,15}$/.test(S.cfg.whatsapp || '') ? S.cfg.whatsapp : '';
const waHref = text => waNum() ? `https://wa.me/${waNum()}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';

const TIER = { domestic: ['تاجر محلي', 'داخل سوريا'], export: ['تاجر تصدير', 'خارج سوريا'] };
const USTATUS = { pending: ['قيد المراجعة', '', 'PENDING'], approved: ['معتمد', 'tl', 'APPROVED'], rejected: ['مرفوض', '', 'REJECTED'], suspended: ['موقوف', '', 'SUSPENDED'] };
const OSTATUS = { new: ['جديد', 'gd', 'NEW'], quoted: ['بانتظار تأكيد التاجر', '', 'AWAITING'], confirmed: ['مؤكد', 'tl', 'CONFIRMED'], shipped: ['تم الشحن', 'tl', 'SHIPPED'], delivered: ['تم التسليم', 'tl', 'DELIVERED'], cancelled: ['ملغي', '', 'CANCELLED'] };
const COUNTRIES = ['سوريا', 'العراق', 'الأردن', 'لبنان', 'السعودية', 'الإمارات', 'الكويت', 'قطر', 'البحرين', 'عُمان', 'مصر', 'ليبيا', 'تونس', 'الجزائر', 'المغرب', 'السودان', 'اليمن', 'فلسطين', 'تركيا', 'أخرى'];
const ACTIVITIES = ['محل ألبسة', 'موزّع', 'مستورد', 'متجر إلكتروني'];
const stamp = (txt, cls, en) => `<span class="stamp ${cls || ''}"><small>${esc(en)}</small>${esc(t(txt))}</span>`;

/* ---------- icons (hand-drawn, stroke = currentColor) ---------- */
const IC = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  box: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  scroll: '<path d="M7 3h11a2 2 0 012 2v2h-4"/><path d="M16 5v14a2 2 0 01-2 2H6a2 2 0 01-2-2v-2h10"/><path d="M8 8h5M8 12h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  truck: '<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  wa: '<path d="M4 20l1.5-4A8 8 0 1112 20a8 8 0 01-4-1z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',
  pin: '<path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  store: '<path d="M4 9l1-5h14l1 5"/><path d="M4 9a2.7 2.7 0 005 0 2.7 2.7 0 005 0 2.7 2.7 0 005 0"/><path d="M5 11v9h14v-9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 15c2 .6 3.4 2.2 4 5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  out: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const backIc = () => `<svg class="i ${L === 'ar' ? '' : 'flip'}" viewBox="0 0 24 24" aria-hidden="true">${IC.back}</svg>`;

/* ---------- basics ---------- */
function toast(m){ const el = $('#toast'); el.textContent = t(m); el.classList.add('show'); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('show'), 3200); }
async function api(path, opt){
  opt = opt || {};
  let r;
  try {
    r = await fetch(path, { method: opt.method || 'GET', cache: 'no-store', headers: Object.assign({ 'Content-Type': 'application/json' }, S.token ? { Authorization: 'Bearer ' + S.token } : {}),
      body: opt.body ? JSON.stringify(opt.body) : undefined });
  } catch (e){ throw new Error('تعذّر الاتصال، حاول مرة أخرى'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && S.token && path !== '/api/login' && path !== '/api/me/password'){ setToken(''); S.user = null; }
  if (!r.ok) throw new Error(j.error || 'تعذّر الاتصال، حاول مرة أخرى');
  return j;
}
function setToken(v){ S.token = v; v ? localStorage.setItem('jt', v) : localStorage.removeItem('jt'); }
function saveCart(){ localStorage.setItem('jcart', JSON.stringify(S.cart)); }
const isAdmin = () => !!S.user && S.user.role === 'admin';
const approved = () => !!S.user && S.user.status === 'approved';
const cartCount = () => S.cart.length;
const view = html => { $('#view').innerHTML = html; window.scrollTo(0, 0); };
const go = h => { if (location.hash === h) route(); else location.hash = h; };
const busy = (btn, on) => { if (btn) btn.disabled = on; };

/* ---------- header + bottom nav ---------- */
function chrome(o){
  o = o || {};
  const key = o.key || '';
  const top = [['/', t('الكتالوج'), 'home']];
  top.push(['/terms', t('أصول الكار'), 'scroll']);
  if (isAdmin()) top.push(['/admin', t('الإدارة'), 'gear']);
  else if (S.user) top.push(['/orders', t('طلباتي'), 'box']);
  const tn = top.map(x => `<a href="#${x[0]}" class="${key === x[0] ? 'on' : ''}">${x[1]}</a>`).join('');
  const right = !S.user ? `<a class="hlink" href="#/login">${t('دخول')}</a>`
    : `${!isAdmin() ? `<a class="ib" href="#/cart" aria-label="${t('السلة')}">${ic('bag')}${cartCount() ? `<em>${cartCount()}</em>` : ''}</a>` : ''}<a class="ib" href="#/account" aria-label="${t('حسابي')}">${ic('user')}</a>`;
  $('#hdr').innerHTML = `<div class="hin"><div class="r1">
      <a class="logo" href="#/"><img src="/img/logo-96.png" alt="" width="42" height="42"><b>${t('إيبلا شوب')}</b><span class="pill">${t('جملة')}</span></a>
      <nav class="topnav" aria-label="${t('القائمة')}">${tn}</nav><span class="sp"></span>
      <select id="lang" aria-label="Language"><option value="ar">عربي</option><option value="en">EN</option><option value="fr">FR</option></select>${right}</div>
    ${o.search ? `<form class="srch" id="sf" role="search">${ic('search')}<input name="q" maxlength="80" placeholder="${t('ابحث عن منتج أو رمز…')}" value="${esc(o.q || '')}" enterkeyhint="search"><button>${t('بحث')}</button></form>` : ''}
    ${o.title ? `<h1 class="htitle">${esc(o.title)}</h1>` : ''}${o.extra || ''}</div>`;
  const ls = $('#lang'); ls.value = L; ls.onchange = () => setLang(ls.value);
  const sf = $('#sf');
  if (sf) sf.onsubmit = e => { e.preventDefault(); const v = sf.q.value.trim(); location.hash = '#/?' + new URLSearchParams(Object.assign(o.cat ? { cat: o.cat } : {}, v ? { q: v } : {})); };
  let items;
  if (!S.user) items = [['/', 'الكتالوج', 'home'], ['/terms', 'أصول الكار', 'scroll'], ['/register', 'سجّل كتاجر', 'store'], ['/login', 'دخول', 'user']];
  else if (isAdmin()) items = [['/admin', 'الإدارة', 'gear'], ['/admin/orders', 'الطلبات', 'box'], ['/admin/products', 'المنتجات', 'tag'], ['/', 'الكتالوج', 'home'], ['/account', 'حسابي', 'user']];
  else items = [['/', 'الكتالوج', 'home'], ['/orders', 'طلباتي', 'box'], ['/cart', 'السلة', 'bag', 'fab'], ['/terms', 'أصول الكار', 'scroll'], ['/account', 'حسابي', 'user']];
  $('#bnav').innerHTML = items.map(x => `<a href="#${x[0]}" class="${x[3] || ''} ${key === x[0] ? 'on' : ''}"><span class="ic">${ic(x[2])}${x[0] === '/cart' && cartCount() ? `<em>${cartCount()}</em>` : ''}</span>${t(x[1])}</a>`).join('');
  $('#bnav').setAttribute('aria-label', t('القائمة'));
}

/* ---------- welcome (first visit) with شيخ الكار ---------- */
function welcome(){
  if (S.user || localStorage.getItem('jseen')) return;
  const w = document.createElement('div');
  w.className = 'welcome'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
  w.innerHTML = `<div class="top"><div class="langs">${LANGS.map(l => `<button data-l="${l}" class="${l === L ? 'on' : ''}">${{ ar: 'عربي', en: 'English', fr: 'Français' }[l]}</button>`).join('')}</div>
      <div class="brandrow"><img src="/img/logo-192.png" alt="" width="96" height="96"><div><h1>${t('إيبلا شوب')}</h1><span class="tag">${t('جملة')}</span></div></div>
      <p class="lead">${t('منتجات سورية بسعر الجملة، للتجار داخل سوريا وخارجها.')}</p></div>
    <div class="stage"><span class="circ"></span><img class="fig" src="/img/sheikh-st.webp" alt="${t('شيخ الكار')}">
      <div class="bub"><small>${t('شيخ الكار')}</small>${t('أهلين وسهلين! هون بتلاقي بضاعة سورية بسعر الجملة. سجّل كتاجر، وبس نعتمد حسابك بتبين لك الأسعار.')}</div></div>
    <div class="bot"><div class="feat"><div><span>${ic('lock')}</span>${t('الأسعار للتجار المعتمدين')}</div><div><span>${ic('truck')}</span>${t('الدفع عند الاستلام')}</div><div><span>${ic('shield')}</span>${t('تأكيد مرتين قبل الشحن')}</div></div>
      <a class="btn" href="#/register" data-close>${t('سجّل كتاجر')}</a><button class="btn gh" data-close>${t('تصفّح الكتالوج')}</button>
      <p>${t('لديك حساب؟')} <a href="#/login" data-close>${t('ادخل')}</a></p></div>`;
  document.body.appendChild(w); document.body.style.overflow = 'hidden';
  const close = () => { localStorage.setItem('jseen', '1'); w.remove(); document.body.style.overflow = ''; };
  $$('[data-close]', w).forEach(b => b.addEventListener('click', close));
  $$('[data-l]', w).forEach(b => b.onclick = () => { w.remove(); document.body.style.overflow = ''; setLang(b.dataset.l); welcome(); });
}

/* ---------- catalog ---------- */
const pcs = n => `${n} ${t((L === 'ar' ? n >= 3 && n <= 10 : n !== 1) ? 'قطع' : 'قطعة')}`;
const unitLine = p => `${esc(t(p.unit_label))}${p.pieces_per_unit > 1 ? ` · ${pcs(p.pieces_per_unit)}` : ''}`;
function lockText(){ return !S.user ? t('سجّل كتاجر لرؤية السعر') : isAdmin() ? '' : t('السعر بعد اعتماد حسابك'); }
function priceCell(p, prices){
  if (prices && isAdmin()) return `<div class="pr"><small>${t('محلي')}</small> <b>${p.price_domestic == null ? '—' : usd(p.price_domestic)}</b> <small>· ${t('تصدير')}</small> <b>${p.price_export == null ? '—' : usd(p.price_export)}</b></div>`;
  if (prices && p.price != null) return `<div class="pr"><b>${usd(p.price)}</b> <small>/ ${esc(t(p.unit_label))}</small></div>`;
  if (prices) return `<div class="lockp">${t('السعر عند الطلب')}</div>`;
  return `<div class="lockp">${ic('lock')} ${lockText()}</div>`;
}
function tierHeader(){
  if (!approved() || isAdmin() || !S.user.tier) return '';
  return `<div class="plist"><div class="ph"><span>${t('قائمتك:')} ${t(S.user.tier === 'export' ? 'أسعار التصدير' : 'أسعار السوق المحلي')}</span><span class="mono">USD</span></div></div>`;
}
async function catalog(params){
  const cat = params.get('cat') || '', qs = params.get('q') || '';
  chrome({ key: '/', search: true, q: qs, cat });
  view(`<div class="empty">${t('جارٍ التحميل…')}</div>`);
  const d = await api('/api/products?' + new URLSearchParams({ cat, q: qs }));
  const join = !S.user ? `<a class="join" href="#/register" style="text-decoration:none"><span class="lk">${ic('lock')}</span><p><b>${t('الأسعار للتجار المعتمدين')}</b>${t('سجّل حسابك كتاجر، وبعد موافقة الإدارة تظهر لك أسعار الجملة.')}</p><span class="btn sm">${t('سجّل')}</span></a>`
    : (!isAdmin() && S.user.status !== 'approved') ? `<a class="join" href="#/account" style="text-decoration:none"><span class="lk">${ic('clock')}</span><p><b>${t('حسابك {s}', { s: t(USTATUS[S.user.status][0]) })}</b>${t('تظهر لك الأسعار ويمكنك الطلب بعد اعتماد حسابك.')}</p></a>` : '';
  view(`${join}${tierHeader()}
    <div class="chips"><a class="chip ${cat ? '' : 'on'}" href="#/${qs ? '?q=' + encodeURIComponent(qs) : ''}">${t('كل المنتجات')}</a>${S.cats.map(c => `<a class="chip ${String(c.id) === cat ? 'on' : ''}" href="#/?cat=${c.id}">${esc(cname(c))}</a>`).join('')}</div>
    ${qs ? `<p class="small muted" style="margin:8px 2px 0">${t('نتائج البحث عن')} «${esc(qs)}» · <a href="#/${cat ? '?cat=' + cat : ''}">${t('مسح')}</a></p>` : ''}
    ${d.products.length ? `<div class="grid">${d.products.map(p => { const im = safeImg(p.images[0]); return `
      <a class="card pc" href="#/p/${p.id}"><div class="im">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : ''}<span class="code">${esc(pcode(p))}</span><span class="un">${unitLine(p)}</span></div>
      <h4 dir="auto">${esc(pname(p))}</h4>${p.brand ? `<div class="mk" dir="auto">${esc(p.brand)}</div>` : ''}
      <div class="mt">${t('أقل طلب')}: ${p.min_units} ${esc(t(p.unit_label))}</div>
      ${priceCell(p, d.prices)}</a>`; }).join('')}</div>`
      : `<div class="empty">${t(qs ? 'لا توجد نتائج. جرّب كلمة أخرى.' : 'لا توجد منتجات هنا بعد.')}</div>`}`);
}

/* ---------- product ---------- */
async function product(id){
  chrome({ key: '/' });
  const d = await api('/api/products/' + encodeURIComponent(id)), p = d.product;
  const cat = S.cats.find(c => c.id === p.category_id);
  const rows = (cat ? cat.fields : []).filter(f => p.attrs[f.key]).map(f => `<tr><td>${esc(t(f.label))}</td><td dir="auto">${esc(p.attrs[f.key])}</td></tr>`).join('');
  const canBuy = d.prices && p.price != null && !isAdmin() && approved();
  const imgs = p.images.map(safeImg).filter(Boolean);
  let price = '';
  if (d.prices && isAdmin()) price = `<div class="plist"><div class="ph"><span>${t('أسعار القائمتين')}</span><span class="mono">USD</span></div><div class="pb"><div class="p1"><small>${t('تاجر محلي')}</small><b>${p.price_domestic == null ? '—' : usd(p.price_domestic)}</b></div><div class="p2"><small>${t('تاجر تصدير')}</small><b>${p.price_export == null ? '—' : usd(p.price_export)}</b></div></div></div>`;
  else if (d.prices && p.price != null) price = `<div class="plist"><div class="ph"><span>${t('قائمتك:')} ${t(S.user.tier === 'export' ? 'أسعار التصدير' : 'أسعار السوق المحلي')}</span><span class="mono">USD</span></div>
      <div class="pb"><div class="p1"><small>${t('سعر')} ${esc(t(p.unit_label))}</small><b>${usd(p.price)}</b></div>${p.pieces_per_unit > 1 ? `<div class="p2"><small>${t('للقطعة')}</small><b>${usd(p.price / p.pieces_per_unit)}</b></div>` : ''}${stamp('حساب معتمد', 'tl', 'APPROVED')}</div></div>`;
  else if (d.prices) price = `<div class="lockp" style="margin-top:12px;padding:14px">${t('السعر عند الطلب')}</div>`;
  else price = `<div class="lockp" style="margin-top:12px;padding:14px;font-size:14px">${ic('lock')} ${lockText()}</div>`;
  view(`<a class="back" href="#/">${backIc()} ${t('كل المنتجات')}</a>
    <div class="pd"><div class="gal"><div class="pim">${imgs[0] ? `<img class="main" id="gm" src="${esc(imgs[0])}" alt="">` : ''}<span class="code">${esc(pcode(p))}</span><span class="bd">${unitLine(p)}</span><span class="bar"></span></div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((u, i) => `<button type="button" class="${i ? '' : 'on'}" data-u="${esc(u)}" aria-label="${i + 1}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}</div>
      <div class="pt"><h1 dir="auto">${esc(pname(p))}</h1>${p.brand ? `<div class="mk" dir="auto">${esc(p.brand)}</div>` : ''}<div class="s">${cat ? esc(cname(cat)) + ' · ' : ''}<span class="mono">${esc(pcode(p))}</span></div>
        ${price}
        <table class="attrs"><tr><td>${t('وحدة البيع')}</td><td>${unitLine(p)}</td></tr><tr><td>${t('أقل كمية للطلب')}</td><td><span class="minb">${p.min_units} ${esc(t(p.unit_label))}</span></td></tr>${rows}</table>
        ${pdesc(p) ? `<p dir="auto" style="white-space:pre-line;margin:14px 2px 0">${esc(pdesc(p))}</p>` : ''}
        <div class="codl">${stamp('عند الاستلام', 'gd', 'C.O.D')}<span><b>${t('الدفع عند الاستلام')}</b> ${t('عبر شركة الشحن. لا يوجد بيع بالآجل، ولا إرجاع بعد التأكيد إلا لعيب أو مخالفة للمواصفات.')} <a href="#/terms">${t('أصول الكار')}</a></span></div>
        ${canBuy ? `<div class="fld"><label for="qo">${t('ملاحظة على الطلب (لون، مقاس… اختياري)')}</label><input class="in" id="qo" maxlength="200"></div>
          <div class="bbar"><div class="step"><button type="button" id="qm" aria-label="-">−</button><input id="qv" inputmode="numeric" value="${p.min_units}" aria-label="${t('الكمية')}"><button type="button" id="qp" aria-label="+">+</button></div>
          <button class="btn" id="add">${t('أضف إلى السلة')}<small id="qt"></small></button></div>`
        : !S.user ? `<a class="btn blk" style="margin-top:14px" href="#/register">${t('سجّل كتاجر لترى السعر وتطلب')}</a>`
        : (!isAdmin() && !approved()) ? `<a class="btn gh blk" style="margin-top:14px" href="#/account">${t('حالة حسابك')}</a>` : ''}
      </div></div>`);
  $$('.thumbs button').forEach(b => b.onclick = () => { $('#gm').src = b.dataset.u; $$('.thumbs button').forEach(x => x.classList.toggle('on', x === b)); });
  if (!canBuy) return;
  const qv = $('#qv'), n = () => Math.max(0, parseInt(qv.value, 10) || 0);
  const upd = () => { $('#qt').textContent = `${usdT(n() * p.price)}${p.pieces_per_unit > 1 ? ` · ${pcs(n() * p.pieces_per_unit)}` : ''}`; };
  $('#qm').onclick = () => { qv.value = Math.max(p.min_units, n() - 1); upd(); };
  $('#qp').onclick = () => { qv.value = Math.min(9999, n() + 1); upd(); };
  qv.oninput = () => { qv.value = qv.value.replace(/\D/g, '').slice(0, 4); upd(); }; upd();
  $('#add').onclick = () => {
    if (n() < p.min_units) return toast(t('أقل كمية {n} {u}', { n: p.min_units, u: t(p.unit_label) }));
    const opt = $('#qo').value.trim(), ex = S.cart.find(l => l.product_id === p.id && l.options === opt);
    if (ex) ex.qty = Math.min(9999, ex.qty + n()); else S.cart.push({ product_id: p.id, name: pname(p), brand: p.brand || '', unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit, min_units: p.min_units, price: p.price, image: imgs[0] || '', qty: n(), options: opt });
    saveCart(); chrome({ key: '/' }); toast('أُضيف إلى السلة');
  };
}

/* ---------- أصول الكار: payment and returns ---------- */
const TERMS_AR = [
  { h: 'البيع بالجملة فقط', b: 'للتجار وأصحاب المحلات داخل سوريا وخارجها. الأسعار بالدولار وتظهر بعد موافقة الإدارة على حسابك، والإدارة تحدد نوع حسابك: محلي أو تصدير.' },
  { h: 'خطوات الطلب', b: '<ol><li>تختار المنتجات والكميات وترسل الطلب من السلة.</li><li>نراجع الطلب ونرسل لك <b>المبلغ النهائي</b> شاملًا أجرة الشحن.</li><li><b>تؤكد مرتين:</b> أولًا في التطبيق، ثم برسالة على واتساب.</li><li>بعد التأكيدين فقط تخرج البضاعة من عند المنتج إلى شركة الشحن.</li></ol>' },
  { h: 'الدفع: طريقة واحدة فقط', b: '<p><b>الدفع عند الاستلام عبر شركة الشحن.</b></p><ul><li>المنتج يسلّم الطرد لشركة الشحن.</li><li>شركة الشحن توصله إليك، داخل سوريا أو خارجها.</li><li>تدفع المبلغ النهائي لشركة الشحن عند الاستلام، وهي تحوّله إلينا.</li><li>لا يوجد بيع بالآجل أبدًا، ولا دفع داخل التطبيق.</li></ul>' },
  { h: 'لا تبديل ولا إرجاع بعد التأكيد', red: true, b: 'إلا إذا وصلت البضاعة <b>معيوبة</b> أو <b>غير مطابقة للمواصفات المتفق عليها</b> (الصنف، المقاس، اللون، الخامة، الكمية). عندها فقط يُرجع الطلب، و<b>يتحمل إيبلا شوب جملة كلفة الإرجاع</b> كاملة.' },
  { h: 'راجع قبل أن تؤكد', b: 'راجع المنتج والكمية والمبلغ جيدًا قبل التأكيد. إن كان عندك أي سؤال، اسألنا قبل أن تؤكد.' },
  { h: 'إن وصلت البضاعة معيوبة أو مخالفة', b: 'تواصل معنا فور الاستلام على {wa}، وأرسل صورًا واضحة للطرد والبضاعة ورقم الطلب.' }
];
function terms(){
  chrome({ key: '/terms' });
  const rules = L !== 'ar' && window.TERMS && window.TERMS[L] ? window.TERMS[L] : TERMS_AR;
  const wa = waHref(), waWord = L === 'ar' ? 'واتساب' : 'WhatsApp';
  const waLink = wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">${waWord}</a>` : waWord;
  view(`<div class="narrow" style="max-width:760px">
    <div class="mhero"><span class="shk" role="img" aria-label="${t('شيخ الكار')}"></span><div><small>${t('من شيخ الكار')}</small><h1>${t('أصول الكار')}</h1><p>${t('«اللي أوّله شرط، آخره نور»')}</p></div></div>
    <p class="muted" style="margin:12px 4px 0">${t('القواعد نفسها للتجار داخل سوريا وخارجها.')}</p>
    <div class="rules">${rules.map((r, i) => `<div class="card rule ${r.red ? 'rd' : ''}"><b>${i + 1}</b><div><h3>${r.h}</h3>${(/^</.test(r.b) ? r.b : `<p>${r.b}</p>`).replace('{wa}', waLink)}</div></div>`).join('')}</div>
    ${wa ? `<a class="card codc" href="${esc(wa)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;background:#fff;margin-top:12px">${ic('wa')}<div><b>${t('عندك سؤال قبل أن تطلب؟')}</b><p>${t('راسلنا على واتساب ونجيبك.')}</p></div></a>` : ''}
    ${S.user ? '' : `<a class="btn blk" style="margin-top:14px" href="#/register">${t('سجّل كتاجر')}</a>`}</div>`);
}

/* ---------- cart ---------- */
function cart(){
  if (!S.user) return go('#/login');
  if (isAdmin()) return go('#/admin');
  chrome({ key: '/cart', title: t('السلة') });
  if (!S.cart.length) return view(`<div class="narrow card pad" style="text-align:center">
      <div class="stage"><span class="circ"></span><img class="fig" src="/img/sheikh.webp" alt="${t('شيخ الكار')}" style="height:240px"><div class="bub" style="text-align:start"><small>${t('شيخ الكار')}</small><b>${t('سلّتك فارغة')}</b><br>${t('أضف سيريات من الكتالوج، وأنا بستناك هون.')}</div></div>
      <a class="btn blk" href="#/" style="margin-top:14px">${t('تصفّح الكتالوج')}</a><a class="back" href="#/orders" style="margin-top:12px">${t('طلباتي السابقة')}</a></div>`);
  const exp = S.user.tier === 'export', ok = approved();
  const total = S.cart.reduce((s, l) => s + l.qty * (l.price || 0), 0);
  view(`<div class="narrow" style="max-width:720px">
    ${S.cart.map((l, i) => { const im = safeImg(l.image); return `<div class="card it"><div class="th">${im ? `<img src="${esc(im)}" alt="">` : ''}</div>
      <div class="tx"><h4 dir="auto">${esc(l.name)}</h4><div class="q">${l.pieces_per_unit > 1 ? `${esc(t(l.unit_label))} = ${pcs(l.pieces_per_unit)} · ` : ''}${usd(l.price)} ${t('لكل')} ${esc(t(l.unit_label))}${l.options ? ` · <span dir="auto">${esc(l.options)}</span>` : ''}</div>
        <div class="step"><button type="button" data-dec="${i}" aria-label="-">−</button><input data-q="${i}" inputmode="numeric" value="${l.qty}" aria-label="${t('الكمية')}"><button type="button" data-inc="${i}" aria-label="+">+</button></div></div>
      <div class="pr"><span>${usd(l.qty * (l.price || 0))}</span><button class="rm" data-rm="${i}">${t('حذف')}</button></div></div>`; }).join('')}
    <div class="card sum"><div class="r"><span>${t('المجموع قبل الشحن')}</span><b>${usd(total)}</b></div>
      <p>${t(exp ? 'أنت تاجر تصدير: سيصل طلبك كطلب عرض سعر. نراجعه ونرسل لك السعر النهائي مع أجرة الشحن قبل التنفيذ.' : 'نرسل لك المبلغ النهائي مع أجرة الشحن لتؤكده، ثم يخرج الطلب مع شركة الشحن.')}</p></div>
    <div class="codc">${stamp('عند الاستلام', 'gd', 'C.O.D')}<div><b>${t('الدفع عند الاستلام')}</b><p>${t('تدفع لشركة الشحن عند استلام الطرد. لا آجل.')}</p></div></div>
    <div class="warnb"><b>${ic('alert')} ${t('لا تبديل ولا إرجاع بعد التأكيد')}</b>${t('إلا إذا وصلت البضاعة معيوبة أو غير مطابقة للمواصفات المتفق عليها، وعندها نتحمل نحن كلفة الإرجاع.')} <a href="#/terms">${t('أصول الكار')}</a></div>
    <div class="fld"><label for="note">${t('ملاحظات (عنوان التسليم، موعد، تفاصيل…)')}</label><textarea class="in" id="note" maxlength="1000"></textarea></div>
    <label class="chk"><input type="checkbox" id="terms"> <span>${t('قرأت شروط الدفع والإرجاع وأوافق عليها')} <a href="#/terms">(${t('الشروط كاملة')})</a></span></label>
    ${ok ? '' : `<div class="note rd">${ic('clock')} ${t('يمكنك الطلب بعد اعتماد حسابك.')}</div>`}
    <button class="btn blk" style="margin-top:14px" id="send" ${ok ? '' : 'disabled'}>${t(exp ? 'أرسل طلب عرض السعر' : 'أرسل الطلب')}</button></div>`);
  const setQ = (i, v) => { const l = S.cart[i]; l.qty = Math.min(9999, Math.max(l.min_units || 1, v)); saveCart(); cart(); };
  $$('[data-rm]').forEach(b => b.onclick = () => { S.cart.splice(+b.dataset.rm, 1); saveCart(); cart(); });
  $$('[data-inc]').forEach(b => b.onclick = () => setQ(+b.dataset.inc, S.cart[+b.dataset.inc].qty + 1));
  $$('[data-dec]').forEach(b => b.onclick = () => { const l = S.cart[+b.dataset.dec]; if (l.qty <= (l.min_units || 1)) return toast(t('أقل كمية {n} {u}', { n: l.min_units, u: t(l.unit_label) })); setQ(+b.dataset.dec, l.qty - 1); });
  $$('[data-q]').forEach(inp => inp.onchange = () => setQ(+inp.dataset.q, parseInt(inp.value, 10) || 0));
  $('#send').onclick = async e => {
    if (!$('#terms').checked) return toast('وافق على الشروط أولًا');
    busy(e.currentTarget, true);
    try {
      const r = await api('/api/orders', { method: 'POST', body: { items: S.cart.map(l => ({ product_id: l.product_id, qty: l.qty, options: l.options })), note: $('#note').value, accept_terms: true } });
      S.cart = []; saveCart(); toast(r.kind === 'quote' ? 'وصل طلب عرض السعر' : 'وصل طلبك'); go('#/orders');
    } catch (err){ toast(err.message); busy(e.target.closest('button'), false); }
  };
}

/* ---------- orders ---------- */
function waConfirmText(o){ return t('أؤكد طلب الجملة رقم {n} بمبلغ {x}$ والدفع عند الاستلام، وأوافق على شروط البيع.', { n: ocode(o), x: fmt(o.final_total) }); }
function orderCard(o, admin){
  const st = OSTATUS[o.status] || [o.status, '', ''];
  const stLabel = o.status === 'quoted' && !admin ? 'بانتظار تأكيدك' : st[0];
  const sigOn = o.final_total != null && o.status !== 'cancelled' && o.status !== 'new';
  const wa = !admin && o.buyer_confirmed_at && !o.whatsapp_confirmed_at ? waHref(waConfirmText(o)) : '';
  const sig = sigOn ? `<div class="sig"><div><div class="lb"><em>1</em>${t(admin ? 'تأكيد التاجر في التطبيق' : 'تأكيدك في التطبيق')}</div>${o.buyer_confirmed_at ? `<div class="v"><span class="bx">${ic('check')}</span>${date(o.buyer_confirmed_at)}</div>` : `<div class="v off">${t('لم يؤكد بعد')}</div>`}</div>
      <div><div class="lb"><em>2</em>${t(admin ? 'تأكيد التاجر على واتساب' : 'تأكيدك على واتساب')}</div>${o.whatsapp_confirmed_at ? `<div class="v"><span class="bx">${ic('check')}</span>${t('وصل التأكيد')}</div>`
        : wa ? `<div class="v"><a href="${esc(wa)}" target="_blank" rel="noopener">${ic('wa')} ${t('أرسل التأكيد على واتساب')}</a></div>` : `<div class="v off">${t(o.buyer_confirmed_at ? 'بانتظار رسالتك' : 'رسالة جاهزة بعد الخطوة 1')}</div>`}</div></div>` : '';
  const trader = admin && o.trader ? `<div class="small muted" style="margin-top:6px">${esc(o.trader.business)} · ${esc(o.trader.name)} · ${esc(t(o.trader.country))}${o.trader.city ? ' / ' + esc(o.trader.city) : ''} · <a href="https://wa.me/${esc(o.trader.phone)}" target="_blank" rel="noopener" class="num">+${esc(o.trader.phone)}</a> · ${t(o.tier === 'export' ? 'تصدير' : 'محلي')}</div>` : '';
  const ask = !admin && o.status === 'quoted' && o.final_total != null ? `<div class="warnb"><b>${ic('alert')} ${t('انتبه قبل التأكيد')}</b>${t('المبلغ {x} يُدفع لشركة الشحن عند الاستلام. لا آجل.', { x: usd(o.final_total) })}<br>${t('بعد التأكيد لا يمكن تبديل الطلب ولا إرجاعه، إلا إذا وصل معيوبًا أو غير مطابق للمواصفات المتفق عليها، وعندها نتحمل نحن كلفة الإرجاع.')}<br>${t('البضاعة لا تخرج من المعمل قبل التأكيدين.')}</div>
      <label class="chk"><input type="checkbox" data-terms="${o.id}"> <span>${t('أوافق على المبلغ والشروط')} <a href="#/terms">(${t('الشروط كاملة')})</a></span></label>
      <div class="btns"><button class="btn" data-ok="${o.id}">${t('أوافق، أرسلوا الطلب')}</button><button class="btn rd" data-no="${o.id}">${t('لا أريد الطلب')}</button></div>
      <p class="terms">${t('بعد الضغط على «أوافق» يفتح واتساب برسالة تأكيد جاهزة، أرسلها لنا.')}</p>` : '';
  return `<div class="card ord"><div class="oh"><div><h3>${t(o.kind === 'quote' ? 'طلب عرض سعر' : 'طلب جملة')}</h3><div class="ref"><span class="mono">${ocode(o)}</span><span class="small muted">${date(o.created_at)}</span><span class="bar"></span></div></div>${stamp(stLabel, st[1], st[2])}</div>${trader}
    <div style="margin-top:8px">${o.items.map(i => `<div class="ln"><span class="nm"><span dir="auto">${esc(i.name)}${i.options ? ` · ${esc(i.options)}` : ''}</span></span><span class="muted small" style="white-space:nowrap">${i.qty} ${esc(t(i.unit_label))} × ${usd(i.price)}</span><b>${usd(i.line)}</b></div>`).join('')}
      <div class="ln"><span>${t('المجموع قبل الشحن')}</span><b>${usd(o.total)}</b></div></div>
    ${o.final_total != null ? `<div class="fin"><span>${t('المبلغ النهائي')}<small>${t('مع الشحن · يُدفع لشركة الشحن عند الاستلام')}</small></span><b>${usd(o.final_total)}</b></div>` : ''}
    <div class="ofoot">${sig}
    ${!admin && o.status === 'new' ? `<div class="note">${ic('clock')} ${t('نراجع طلبك الآن، ونرسل لك المبلغ النهائي مع أجرة الشحن.')}</div>` : ''}
    ${ask}
    ${o.note ? `<div class="note cr">${t('ملاحظة التاجر:')} <span dir="auto">${esc(o.note)}</span></div>` : ''}${o.admin_note && !admin ? `<div class="note">${t('من الإدارة:')} <span dir="auto">${esc(o.admin_note)}</span></div>` : ''}
    ${admin ? adminOrderForm(o) : ''}</div></div>`;
}
function adminOrderForm(o){
  return `${o.status !== 'cancelled' && !(o.buyer_confirmed_at && o.whatsapp_confirmed_at) ? `<p class="small muted">${t('الخطوات: اكتب المبلغ النهائي واختر «أُرسل المبلغ النهائي»، ثم يؤكد التاجر في التطبيق وعلى واتساب. لا يمكن الشحن قبل التأكيدين.')}</p>` : ''}
    <div class="f2"><div class="fld"><label>${t('الحالة')}</label><select class="in" data-st="${o.id}">${Object.keys(OSTATUS).map(k => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${t(k === 'quoted' ? 'أُرسل المبلغ النهائي' : OSTATUS[k][0])}</option>`).join('')}</select></div>
      <div class="fld"><label>${t('المبلغ النهائي $ مع الشحن')}</label><input class="in" data-fin="${o.id}" inputmode="decimal" dir="ltr" value="${o.final_total == null ? '' : o.final_total}" ${o.buyer_confirmed_at ? 'readonly' : ''}></div></div>
    ${o.buyer_confirmed_at ? `<label class="chk"><input type="checkbox" data-wa="${o.id}" ${o.whatsapp_confirmed_at ? 'checked' : ''}> ${t('وصل تأكيد التاجر على واتساب')}</label>` : ''}
    <div class="fld"><label>${t('رسالة للتاجر')}</label><input class="in" data-an="${o.id}" maxlength="1000" placeholder="${t('رسالة للتاجر (مثلًا: موعد التسليم المتوقع)')}" value="${esc(o.admin_note)}"></div>
    <button class="btn tl sm" style="margin-top:12px" data-save="${o.id}">${t('حفظ')}</button>`;
}
async function orders(){
  if (!S.user) return go('#/login');
  if (isAdmin()) return go('#/admin/orders');
  chrome({ key: '/orders', title: t('طلباتي') });
  const list = await api('/api/orders');
  view(`<div class="narrow" style="max-width:720px">${list.length ? list.map(o => orderCard(o)).join('') : `<div class="card pad empty">${t('لا توجد طلبات بعد.')}<br><a class="btn sm" style="margin-top:12px" href="#/">${t('تصفّح الكتالوج')}</a></div>`}</div>`);
  $$('[data-ok]').forEach(b => b.onclick = async () => {
    const id = b.dataset.ok; if (!$(`[data-terms="${id}"]`).checked) return toast('ضع علامة الموافقة على الشروط أولًا');
    const o = list.find(x => String(x.id) === id);
    busy(b, true);
    /* نفتح نافذة واتساب فورًا (قبل انتظار الخادم) حتى لا يمنعها المتصفح */
    const href = waHref(waConfirmText(o)), win = href ? window.open('about:blank', '_blank') : null;
    try {
      await api(`/api/orders/${id}/confirm`, { method: 'POST', body: { accept_terms: true } });
      toast('تم التأكيد. أرسل الآن التأكيد على واتساب');
      if (win){ win.opener = null; win.location.href = href; } else if (href) location.href = href;
      orders();
    } catch (e){ if (win) win.close(); toast(e.message); busy(b, false); }
  });
  $$('[data-no]').forEach(b => b.onclick = async () => {
    if (!confirm(t('إلغاء هذا الطلب؟'))) return;
    try { await api(`/api/orders/${b.dataset.no}/decline`, { method: 'POST', body: {} }); toast('أُلغي الطلب'); orders(); } catch (e){ toast(e.message); }
  });
}

/* ---------- accounts ---------- */
function login(){
  if (S.user) return go(isAdmin() ? '#/admin' : '#/');
  chrome({ key: '/login', title: t('دخول التجار') });
  const wa = waHref();
  view(`<form class="narrow card pad" id="f" autocomplete="on">
    <div class="fld" style="margin-top:0"><label for="ph">${t('رقم الهاتف مع رمز البلد')}</label><input class="in" id="ph" name="phone" dir="ltr" inputmode="tel" autocomplete="username" placeholder="+963 9xx xxx xxx" required maxlength="24"></div>
    <div class="fld"><label for="pw">${t('كلمة السر')}</label><input class="in" id="pw" name="password" type="password" autocomplete="current-password" required maxlength="200"></div>
    <button class="btn tl blk" style="margin-top:16px">${t('دخول')}</button>
    <div class="note cr">${ic('key')}<span>${t('نسيت كلمة السر؟ راسلنا على واتساب من رقمك المسجّل، ونرسل لك كلمة سر جديدة.')}${wa ? ` <a href="${esc(wa)}" target="_blank" rel="noopener">${t('راسلنا')}</a>` : ''}</span></div>
    <p class="small muted" style="text-align:center;margin:14px 0 0">${t('ليس لديك حساب؟')} <a href="#/register">${t('سجّل كتاجر')}</a></p></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault(); const btn = $('button', e.target); busy(btn, true);
    try { const r = await api('/api/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); setToken(r.token); S.user = r.user; go(r.user.role === 'admin' ? '#/admin' : r.user.status === 'approved' ? '#/' : '#/account'); }
    catch (err){ toast(err.message); busy(btn, false); }
  };
}
const progBar = n => `<div class="prog">${['١ · بياناتك', '٢ · المراجعة', '٣ · الأسعار'].map((s, i) => `<div class="${i < n ? 'done' : i === n ? 'on' : ''}">${t(s)}</div>`).join('')}</div>`;
function register(){
  if (S.user) return go('#/account');
  chrome({ key: '/register', title: t('تسجيل تاجر جديد'), extra: progBar(0) });
  view(`<form class="narrow card pad" id="f" autocomplete="on">
    <p class="small muted" style="margin:0">${t('البيع بالجملة فقط، والدفع عند الاستلام عبر شركة الشحن (لا بيع بالآجل). بعد التسجيل تراجع الإدارة حسابك وتحدد نوعه (محلي أو تصدير)، ثم تظهر لك الأسعار.')}</p>
    <div class="fld"><label for="r1">${t('الاسم الكامل')}</label><input class="in" id="r1" name="name" required maxlength="80" autocomplete="name"></div>
    <div class="fld"><label for="r2">${t('اسم المحل أو الشركة')}</label><input class="in" id="r2" name="business" required maxlength="120" autocomplete="organization"></div>
    <div class="fld"><label for="r3">${t('نوع النشاط')}</label><div class="chips" style="margin-bottom:6px">${ACTIVITIES.map(a => `<button type="button" class="chip" data-act="${esc(a)}">${t(a)}</button>`).join('')}</div><input class="in" id="r3" name="activity" maxlength="300"></div>
    <div class="f2"><div class="fld"><label for="r4">${t('البلد')}</label><select class="in" id="r4" name="country" required>${COUNTRIES.map(c => `<option value="${c}">${t(c)}</option>`).join('')}</select></div><div class="fld"><label for="r5">${t('المدينة')}</label><input class="in" id="r5" name="city" maxlength="60" autocomplete="address-level2"></div></div>
    <div class="fld"><label for="r6">${t('رقم واتساب مع رمز البلد')}</label><input class="in" id="r6" name="phone" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="+963 9xx xxx xxx" required maxlength="24"></div>
    <div class="fld"><label for="r7">${t('البريد الإلكتروني (اختياري)')}</label><input class="in" id="r7" name="email" type="email" dir="ltr" maxlength="120" autocomplete="email"></div>
    <div class="fld"><label for="r8">${t('كلمة السر (8 أحرف على الأقل)')}</label><input class="in" id="r8" name="password" type="password" minlength="8" maxlength="200" required autocomplete="new-password"></div>
    <label class="chk"><input type="checkbox" required> <span>${t('قرأت شروط الدفع والإرجاع وأوافق عليها')} <a href="#/terms">(${t('الشروط كاملة')})</a></span></label>
    <div class="note cr" style="align-items:center">${stamp('قيد المراجعة', '', 'PENDING')}<span>${t('بعد الإرسال يُختم حسابك «قيد المراجعة» حتى تراجعه الإدارة وتحدد نوعه، ثم تظهر لك الأسعار.')}</span></div>
    <button class="btn blk" style="margin-top:16px">${t('أرسل طلب التسجيل')}</button><p class="small muted" style="text-align:center;margin:14px 0 0">${t('لديك حساب؟')} <a href="#/login">${t('ادخل')}</a></p></form>`);
  $$('[data-act]').forEach(b => b.onclick = () => { b.classList.toggle('on'); $('#r3').value = $$('[data-act].on').map(x => x.dataset.act).join('، '); });
  $('#f').onsubmit = async e => {
    e.preventDefault(); const btn = $('button.btn', e.target); busy(btn, true);
    try { const r = await api('/api/register', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); setToken(r.token); S.user = r.user; toast('وصل طلب تسجيلك'); go('#/account'); }
    catch (err){ toast(err.message); busy(btn, false); }
  };
}
function pwForm(){
  return `<details class="card pad" style="margin-top:12px"><summary style="margin:0">${ic('key')} ${t('تغيير كلمة السر')}</summary><form id="pwf">
    <div class="fld"><label for="p0">${t('كلمة السر الحالية')}</label><input class="in" id="p0" type="password" autocomplete="current-password" required maxlength="200"></div>
    <div class="fld"><label for="p1">${t('كلمة السر الجديدة')}</label><input class="in" id="p1" type="password" autocomplete="new-password" minlength="8" maxlength="200" required></div>
    <div class="fld"><label for="p2">${t('أعد كتابتها')}</label><input class="in" id="p2" type="password" autocomplete="new-password" minlength="8" maxlength="200" required></div>
    <button class="btn tl sm" style="margin-top:12px">${t('حفظ')}</button></form></details>`;
}
function bindPw(){
  const f = $('#pwf'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    if ($('#p1').value !== $('#p2').value) return toast('كلمتا السر غير متطابقتين');
    const btn = $('button', f); busy(btn, true);
    try { const r = await api('/api/me/password', { method: 'POST', body: { current: $('#p0').value, password: $('#p1').value } }); setToken(r.token); f.reset(); toast('تم تغيير كلمة السر'); }
    catch (err){ toast(err.message); }
    busy(btn, false);
  };
}
function account(){
  if (!S.user) return go('#/login');
  const u = S.user, us = USTATUS[u.status] || USTATUS.pending, wa = waHref();
  if (!isAdmin() && u.status !== 'approved'){
    const pending = u.status === 'pending';
    chrome({ key: '/account', title: t('حالة حسابك'), extra: pending ? progBar(1) : '' });
    view(`<div class="narrow card pad">
      <div class="stage"><span class="circ"></span><img class="fig" src="/img/sheikh.webp" alt="${t('شيخ الكار')}" style="height:250px">
        <div class="bub"><small>${t('شيخ الكار')}</small>${pending ? `<b>${t('وصلنا طلبك يا {n}', { n: esc(u.name.split(' ')[0]) })}</b><br>${t('الإدارة عم تراجع بياناتك. بس ينختم حسابك «معتمد» بتبين لك الأسعار.')}` : u.status === 'rejected' ? t('لم تتم الموافقة على حسابك. راسلنا لنعرف السبب.') : t('حسابك موقوف حاليًا.')}</div></div>
      <div style="display:flex;align-items:center;gap:12px;margin-top:12px"><h2 style="margin:0;flex:1" dir="auto">${esc(u.business)}<br><small class="muted" style="font-weight:500">${esc(u.name)}</small></h2>${stamp(us[0], us[1], us[2])}</div>
      ${pending ? `<div class="steps" style="margin-top:14px"><div class="done"><b>${ic('check')}</b>${t('أرسلت بياناتك')}</div><div class="cur"><b>2</b>${t('الإدارة تراجعها وتحدد نوع حسابك')}</div><div><b>3</b>${t('تظهر لك أسعار قائمتك')}</div></div>` : ''}
      <div class="btns" style="grid-template-columns:1fr 1fr;margin-top:16px"><a class="btn gh sm" href="#/">${t('تصفّح بدون أسعار')}</a>${wa ? `<a class="btn tl sm" href="${esc(wa)}" target="_blank" rel="noopener">${ic('wa')} ${t('راسلنا')}</a>` : ''}</div>
      </div><div class="narrow"><a class="btn rd sm blk" style="margin-top:12px" href="#/logout">${ic('out')} ${t('خروج')}</a></div>`);
    return;
  }
  chrome({ key: '/account', title: t('حسابي') });
  const tier = TIER[u.tier];
  view(`<div class="narrow"><div class="card tr" style="margin:0"><div class="h"><span class="av">${esc((u.business || u.name || '?').trim().charAt(0))}</span><h3 dir="auto">${esc(u.business || t('الإدارة'))}<small>${esc(u.name)}</small></h3>${isAdmin() ? stamp('الإدارة', 'gd', 'ADMIN') : stamp(us[0], us[1], us[2])}</div>
      <div class="inf"><span>${ic('phone')}<span class="num">+${esc(u.phone)}</span></span>${u.country ? `<span>${ic('pin')}${esc(t(u.country))}${u.city ? ' / ' + esc(u.city) : ''}</span>` : ''}${tier ? `<span class="badge tl">${t(tier[0])} · ${t(tier[1])}</span>` : ''}</div></div>
    <div class="card list" style="margin-top:12px">${isAdmin() ? `<a class="row" href="#/admin" style="color:inherit;text-decoration:none">${ic('gear')} ${t('لوحة الإدارة')}</a>` : `<a class="row" href="#/orders" style="color:inherit;text-decoration:none">${ic('box')} ${t('طلباتي')}</a>`}
      <a class="row" href="#/terms" style="color:inherit;text-decoration:none">${ic('scroll')} ${t('أصول الكار: الدفع والإرجاع')}</a>${wa && !isAdmin() ? `<a class="row" href="${esc(wa)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${ic('wa')} ${t('راسلنا على واتساب')}</a>` : ''}</div>
    ${pwForm()}<a class="btn rd sm blk" style="margin-top:12px" href="#/logout">${ic('out')} ${t('خروج')}</a></div>`);
  bindPw();
}

/* ---------- admin ---------- */
async function admin(tab){
  if (!isAdmin()) return go('#/login');
  tab = tab || 'traders';
  chrome({ key: tab === 'orders' ? '/admin/orders' : tab === 'products' ? '/admin/products' : '/admin', title: t('لوحة إدارة الجملة') });
  const st = await api('/api/admin/stats');
  const tabs = [['traders', t('التجار')], ['orders', t('الطلبات')], ['products', t('المنتجات')], ['cats', t('الأقسام')], ['settings', t('الإعدادات')]];
  view(`<div class="stats"><a href="#/admin/traders" class="card ${st.pending ? 'hot' : ''}" style="text-decoration:none"><i>${ic('users')}</i><span><b>${st.pending}</b>${t('تاجر بانتظار الموافقة')}</span></a>
      <a href="#/admin/traders" class="card" style="text-decoration:none"><i>${ic('shield')}</i><span><b>${st.traders}</b>${t('تاجر معتمد')}</span></a>
      <a href="#/admin/orders" class="card" style="text-decoration:none"><i>${ic('box')}</i><span><b>${st.open_orders}</b>${t('طلب مفتوح')}</span></a>
      <a href="#/admin/products" class="card" style="text-decoration:none"><i>${ic('tag')}</i><span><b>${st.products}</b>${t('منتج معروض')}</span></a></div>
    <div class="chips" style="margin-bottom:12px">${tabs.map(x => `<a class="chip ${x[0] === tab ? 'on' : ''}" href="#/admin/${x[0]}">${x[1]}</a>`).join('')}</div><div id="adm"><div class="empty">${t('جارٍ التحميل…')}</div></div>`);
  await ({ traders: aTraders, orders: aOrders, products: aProducts, cats: aCats, settings: aSettings }[tab] || aTraders)();
}
async function aTraders(){
  const list = await api('/api/admin/users');
  $('#adm').innerHTML = list.length ? `<div class="adm2">${list.map(u => { const s = USTATUS[u.status]; const tier = u.tier || (u.country === 'سوريا' ? 'domestic' : 'export'); return `<div class="card tr" data-u="${u.id}" data-tier="${tier}">
    <div class="h"><span class="av">${esc((u.business || '?').trim().charAt(0))}</span><h3 dir="auto">${esc(u.business)}<small>${esc(u.name)}</small></h3>${stamp(s[0], s[1], s[2])}</div>
    <div class="inf"><span>${ic('wa')}<a class="num" href="https://wa.me/${esc(u.phone)}" target="_blank" rel="noopener">+${esc(u.phone)}</a></span><span>${ic('pin')}${esc(t(u.country))}${u.city ? ' / ' + esc(u.city) : ''}</span><span>${ic('clock')}${date(u.created_at)}</span>${u.email ? `<span dir="ltr">${esc(u.email)}</span>` : ''}</div>
    ${u.activity ? `<div class="small" style="margin-top:6px">${t('النشاط:')} <span dir="auto">${esc(u.activity)}</span></div>` : ''}
    <div class="lbl" style="margin-top:12px">${t('نوع الحساب (يحدد السعر الذي يراه)')}</div>
    <div class="seg">${Object.keys(TIER).map(k => `<button type="button" data-t="${k}" class="${tier === k ? 'on' : ''}">${t(TIER[k][0])}<small>${t(TIER[k][1])}</small></button>`).join('')}</div>
    <div class="fld"><label>${t('ملاحظة داخلية')}</label><input class="in" data-note maxlength="500" value="${esc(u.admin_note)}"></div>
    <div class="ac">${u.status !== 'approved' ? `<button class="btn tl sm" data-act="approved">${t('موافقة')}</button>` : `<button class="btn tl sm" data-act="approved">${t('حفظ')}</button>`}
      ${u.status === 'pending' ? `<button class="btn rd sm" data-act="rejected">${t('رفض')}</button>` : ''}
      ${u.status === 'approved' ? `<button class="btn rd sm" data-act="suspended">${t('إيقاف')}</button>` : ''}
      ${u.status === 'suspended' || u.status === 'rejected' ? `<button class="btn gh sm" data-act="pending">${t('إعادة للمراجعة')}</button>` : ''}
      <button class="btn gh sm wide" data-reset>${ic('key')} ${t('كلمة سر جديدة')}</button></div><div data-out></div></div>`; }).join('')}</div>` : `<div class="card pad empty">${t('لا يوجد تجار مسجلون بعد.')}</div>`;
  $$('.tr[data-u]').forEach(card => {
    const id = card.dataset.u;
    $$('[data-t]', card).forEach(b => b.onclick = () => { card.dataset.tier = b.dataset.t; $$('[data-t]', card).forEach(x => x.classList.toggle('on', x === b)); });
    $$('[data-act]', card).forEach(b => b.onclick = async () => {
      if (b.dataset.act === 'suspended' && !confirm(t('إيقاف هذا التاجر؟ لن يرى الأسعار ولن يستطيع الطلب.'))) return;
      busy(b, true);
      try { await api('/api/admin/users/' + id, { method: 'PATCH', body: { status: b.dataset.act, tier: card.dataset.tier, admin_note: $('[data-note]', card).value } }); toast('تم الحفظ'); admin('traders'); }
      catch (e){ toast(e.message); busy(b, false); }
    });
    $('[data-reset]', card).onclick = async () => {
      if (!confirm(t('إنشاء كلمة سر جديدة لهذا التاجر؟ ستتوقف كلمة السر القديمة.'))) return;
      try {
        const r = await api(`/api/admin/users/${id}/reset-password`, { method: 'POST', body: {} });
        const phone = $('.inf a', card).textContent.replace(/\D/g, '');
        const msg = t('كلمة السر الجديدة لحسابك في إيبلا شوب جملة: {p}', { p: r.password });
        $('[data-out]', card).innerHTML = `<div class="note cr">${ic('key')}<span>${t('كلمة السر الجديدة:')} <b class="mono">${esc(r.password)}</b><br>${t('أرسلها للتاجر على واتساب، ثم يغيّرها من «حسابي».')} <a href="https://wa.me/${esc(phone)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${t('أرسل')}</a></span></div>`;
      } catch (e){ toast(e.message); }
    };
  });
}
async function aOrders(){
  const list = await api('/api/admin/orders');
  $('#adm').innerHTML = list.length ? `<div class="adm2" style="align-items:start">${list.map(o => orderCard(o, true)).join('')}</div>` : `<div class="card pad empty">${t('لا توجد طلبات بعد.')}</div>`;
  $$('[data-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.save, wa = $(`[data-wa="${id}"]`);
    const body = { status: $(`[data-st="${id}"]`).value, admin_note: $(`[data-an="${id}"]`).value };
    const fin = $(`[data-fin="${id}"]`); if (!fin.readOnly) body.final_total = fin.value.trim();
    if (wa) body.whatsapp_confirmed = wa.checked;
    busy(b, true);
    try { await api('/api/admin/orders/' + id, { method: 'PATCH', body }); toast('تم الحفظ'); admin('orders'); }
    catch (e){ toast(e.message); busy(b, false); }
  });
}
async function aProducts(){
  const d = await api('/api/products?all=1');
  $('#adm').innerHTML = `<a class="btn sm" href="#/admin/edit/new">${ic('plus')} ${t('منتج جديد')}</a><div class="card list" style="margin-top:12px">${d.products.map(p => { const im = safeImg(p.images[0]); return `<div class="row">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : '<div class="noimg"></div>'}
    <div style="flex:1;min-width:0"><b dir="auto">${esc(p.name)}</b>${p.brand ? ` <span class="small" style="color:var(--gold-d)">· ${esc(p.brand)}</span>` : ''} ${p.active ? '' : `<span class="badge rd">${t('مخفي')}</span>`}
      <div class="small muted"><span class="mono">${esc(pcode(p))}</span> · ${t('محلي:')} ${p.price_domestic == null ? '—' : usd(p.price_domestic)} · ${t('تصدير:')} ${p.price_export == null ? '—' : usd(p.price_export)} / ${esc(t(p.unit_label))}${p.supplier_name ? ' · ' + t('المورد:') + ' ' + esc(p.supplier_name) : ''}</div></div>
    <a class="btn gh sm" href="#/admin/edit/${p.id}">${t('تعديل')}</a></div>`; }).join('') || `<div class="empty">${t('لا توجد منتجات بعد.')}</div>`}</div>`;
}
function shrink(file){
  return new Promise((ok, no) => {
    if (!/^image\//.test(file.type)) return no(new Error('صيغة الصورة غير مدعومة (PNG أو JPG أو WEBP)'));
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const m = 1400, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let out = c.toDataURL('image/webp', 0.85); if (!/^data:image\/webp/.test(out)) out = c.toDataURL('image/jpeg', 0.85);
      ok(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('تعذّر قراءة الصورة')); }; img.src = url;
  });
}
const fld = (label, inner) => `<div class="fld"><label>${label}</label>${inner}</div>`;
async function editProduct(id){
  if (!isAdmin()) return go('#/login');
  chrome({ key: '/admin/products', title: t(id === 'new' ? 'منتج جديد' : 'تعديل منتج') });
  const p = id === 'new' ? { name: '', description: '', sku: '', unit_label: 'سيرية', brand: '', i18n: {}, pieces_per_unit: 6, min_units: 1, price_domestic: '', price_export: '', attrs: {}, images: [], supplier_name: '', supplier_phone: '', active: true, category_id: (S.cats[0] || {}).id }
    : (await api('/api/products/' + encodeURIComponent(id))).product;
  let imgs = p.images.map(safeImg).filter(Boolean);
  const tr = (l, k) => esc(((p.i18n || {})[l] || {})[k] || '');
  const fieldsFor = cid => ((S.cats.find(c => c.id === +cid) || {}).fields || []).map(f => fld(esc(t(f.label)), `<input class="in" data-attr="${esc(f.key)}" maxlength="200" value="${esc(p.attrs[f.key] || '')}">`)).join('');
  view(`<a class="back" href="#/admin/products">${backIc()} ${t('المنتجات')}</a><form class="card pad" id="f" style="max-width:720px;margin:0 auto">
    ${fld(t('الاسم'), `<input class="in" name="name" required maxlength="120" value="${esc(p.name)}">`)}
    <div class="f2">${fld(t('القسم'), `<select class="in" name="category_id">${S.cats.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(cname(c))}</option>`).join('')}</select>`)}
      ${fld(t('رمز المنتج (اختياري)'), `<input class="in" name="sku" dir="ltr" maxlength="40" value="${esc(p.sku)}" placeholder="EB-0001">`)}</div>
    ${fld(t('الماركة أو اسم المعمل (اختياري، يظهر للتجار تحت اسم المنتج)'), `<input class="in" name="brand" maxlength="80" value="${esc(p.brand || '')}">`)}
    <div class="f2">${fld(t('وحدة البيع'), `<input class="in" name="unit_label" list="units" maxlength="20" value="${esc(p.unit_label)}"><datalist id="units"><option value="سيرية"></option><option value="كرتونة"></option><option value="دزينة"></option><option value="قطعة"></option><option value="طرد"></option></datalist>`)}
      ${fld(t('عدد القطع في الوحدة'), `<input class="in" name="pieces_per_unit" inputmode="numeric" value="${p.pieces_per_unit}">`)}</div>
    ${fld(t('أقل كمية للطلب (بالوحدات)'), `<input class="in" name="min_units" inputmode="numeric" value="${p.min_units}">`)}
    <div class="f2">${fld(t('سعر الوحدة للتاجر المحلي $'), `<input class="in" name="price_domestic" inputmode="decimal" dir="ltr" value="${p.price_domestic == null ? '' : p.price_domestic}">`)}
      ${fld(t('سعر الوحدة لتاجر التصدير $'), `<input class="in" name="price_export" inputmode="decimal" dir="ltr" value="${p.price_export == null ? '' : p.price_export}">`)}</div>
    <div id="attrs">${fieldsFor(p.category_id)}</div>
    ${fld(t('الوصف'), `<textarea class="in" name="description" maxlength="3000">${esc(p.description)}</textarea>`)}
    <details><summary>${t('الاسم والوصف بالإنجليزية والفرنسية (اختياري)')}</summary>
      ${fld('English name', `<input class="in" data-i18n="en.name" dir="ltr" maxlength="120" value="${tr('en', 'name')}">`)}${fld('English description', `<textarea class="in" data-i18n="en.description" dir="ltr" maxlength="3000">${tr('en', 'description')}</textarea>`)}
      ${fld('Nom en français', `<input class="in" data-i18n="fr.name" dir="ltr" maxlength="120" value="${tr('fr', 'name')}">`)}${fld('Description en français', `<textarea class="in" data-i18n="fr.description" dir="ltr" maxlength="3000">${tr('fr', 'description')}</textarea>`)}</details>
    ${fld(t('الصور'), `<div class="imgs" id="imgs"></div><input type="file" id="file" accept="image/png,image/jpeg,image/webp" multiple style="margin-top:8px">`)}
    <div class="f2">${fld(t('المنتِج / المورد (لا يظهر للتجار)'), `<input class="in" name="supplier_name" maxlength="120" value="${esc(p.supplier_name)}">`)}
      ${fld(t('هاتف المورد (لا يظهر للتجار)'), `<input class="in" name="supplier_phone" dir="ltr" maxlength="24" value="${esc(p.supplier_phone)}">`)}</div>
    <label class="chk"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> ${t('معروض في المتجر')}</label>
    <button class="btn tl blk" style="margin-top:16px">${t('حفظ')}</button></form>`);
  const drawImgs = () => { $('#imgs').innerHTML = imgs.map((u, i) => `<div><img src="${esc(u)}" alt=""><button type="button" data-x="${i}" aria-label="${t('حذف')}">×</button></div>`).join('');
    $$('[data-x]').forEach(b => b.onclick = () => { imgs.splice(+b.dataset.x, 1); drawImgs(); }); };
  drawImgs();
  $('[name=category_id]').onchange = e => { $('#attrs').innerHTML = fieldsFor(e.target.value); };
  $('#file').onchange = async e => {
    for (const f of e.target.files){ try { toast('جارٍ رفع الصورة…'); const r = await api('/api/admin/images', { method: 'POST', body: { data: await shrink(f) } }); imgs.push(r.url); drawImgs(); } catch (err){ toast(err.message); } }
    e.target.value = '';
  };
  $('#f').onsubmit = async e => {
    e.preventDefault(); const btn = $('button.btn', e.target); busy(btn, true);
    const b = Object.fromEntries(new FormData(e.target)); b.active = !!e.target.active.checked; b.images = imgs; b.attrs = {};
    $$('[data-attr]').forEach(i => { b.attrs[i.dataset.attr] = i.value; });
    b.i18n = { en: {}, fr: {} }; $$('[data-i18n]').forEach(i => { const [l, k] = i.dataset.i18n.split('.'); b.i18n[l][k] = i.value; });
    try { await api(id === 'new' ? '/api/admin/products' : '/api/admin/products/' + encodeURIComponent(id), { method: id === 'new' ? 'POST' : 'PUT', body: b }); toast('تم الحفظ'); go('#/admin/products'); }
    catch (err){ toast(err.message); busy(btn, false); }
  };
}
async function aCats(){
  S.cats = await api('/api/categories');
  $('#adm').innerHTML = `<div class="note cr">${t('كل قسم له خانات خاصة به. مثال: الألبسة (المقاسات، الألوان، الخامة)، والزيوت (الحجم، نوع العبوة، بلد المنشأ). اكتب الخانات مفصولة بفاصلة.')}</div>
    <div class="adm2" style="margin-top:12px">${S.cats.map(c => `<div class="card tr"><div class="f2">${fld(t('اسم القسم'), `<input class="in" data-cn="${c.id}" maxlength="60" value="${esc(c.name)}"><input class="in" data-cen="${c.id}" dir="ltr" placeholder="English" maxlength="60" value="${esc((c.i18n || {}).en || '')}" style="margin-top:6px"><input class="in" data-cfr="${c.id}" dir="ltr" placeholder="Français" maxlength="60" value="${esc((c.i18n || {}).fr || '')}" style="margin-top:6px">`)}
      ${fld(t('الخانات'), `<textarea class="in" data-cf="${c.id}">${esc(c.fields.map(f => f.label).join('، '))}</textarea>`)}</div>
      <div class="ac" style="align-items:center"><label class="chk" style="margin:0;flex:1"><input type="checkbox" data-ca="${c.id}" ${c.active ? 'checked' : ''}> ${t('ظاهر')}</label><button class="btn tl sm" data-cs="${c.id}">${t('حفظ')}</button></div></div>`).join('')}
    <div class="card tr"><h3>${t('قسم جديد')}</h3><div class="f2">${fld(t('اسم القسم'), `<input class="in" id="nn" maxlength="60" placeholder="${t('مثال: زيوت وصابون')}">`)}${fld(t('الخانات'), `<input class="in" id="nf" placeholder="${t('الحجم، نوع العبوة، بلد المنشأ')}">`)}</div><div class="ac"><button class="btn sm" id="nadd">${ic('plus')} ${t('إضافة')}</button></div></div></div>`;
  const parse = (s, old) => s.split(/[،,]/).map(x => x.trim()).filter(Boolean).map(label => { const o = (old || []).find(f => f.label === label); return { key: o ? o.key : label, label }; });
  $$('[data-cs]').forEach(b => b.onclick = async () => { const id = b.dataset.cs, c = S.cats.find(x => x.id === +id);
    try { await api('/api/admin/categories/' + id, { method: 'PUT', body: { name: $(`[data-cn="${id}"]`).value, fields: parse($(`[data-cf="${id}"]`).value, c.fields), active: $(`[data-ca="${id}"]`).checked, sort: c.sort, i18n: { en: $(`[data-cen="${id}"]`).value, fr: $(`[data-cfr="${id}"]`).value } } }); toast('تم الحفظ'); }
    catch (e){ toast(e.message); } });
  $('#nadd').onclick = async () => { try { await api('/api/admin/categories', { method: 'POST', body: { name: $('#nn').value, fields: parse($('#nf').value), sort: S.cats.length + 1 } }); toast('أُضيف القسم'); admin('cats'); } catch (e){ toast(e.message); } };
}
async function aSettings(){
  const c = S.cfg;
  $('#adm').innerHTML = `<div class="card pad" style="max-width:720px">${fld(t('اسم المتجر'), `<input class="in" id="sn" maxlength="60" value="${esc(c.store_name)}">`)}
    ${fld(t('رقم واتساب الإدارة (يظهر للتجار للتواصل)'), `<input class="in" id="sw" dir="ltr" maxlength="24" value="${c.whatsapp ? '+' + esc(c.whatsapp) : ''}" placeholder="+963…">`)}
    ${fld(t('نبذة قصيرة'), `<textarea class="in" id="sa" maxlength="600">${esc(c.about || '')}</textarea>`)}<button class="btn tl" style="margin-top:14px" id="ss">${t('حفظ')}</button></div>`;
  $('#ss').onclick = async () => { try { await api('/api/admin/settings', { method: 'PUT', body: { store_name: $('#sn').value, whatsapp: $('#sw').value, about: $('#sa').value } }); S.cfg = await api('/api/config'); toast('تم الحفظ'); } catch (e){ toast(e.message); } };
}

/* ---------- router ---------- */
async function route(){
  const [p, qs] = (location.hash.slice(1) || '/').split('?');
  const params = new URLSearchParams(qs || ''), parts = p.split('/').filter(Boolean);
  if (p === '/logout'){ await api('/api/logout', { method: 'POST' }).catch(() => {}); setToken(''); S.user = null; S.cart = []; saveCart(); location.hash = '#/'; return; }
  try {
    if (!parts.length) await catalog(params);
    else if (parts[0] === 'p') await product(parts[1]);
    else if (parts[0] === 'terms') terms();
    else if (parts[0] === 'login') login();
    else if (parts[0] === 'register') register();
    else if (parts[0] === 'cart') cart();
    else if (parts[0] === 'orders') await orders();
    else if (parts[0] === 'account') account();
    else if (parts[0] === 'admin' && parts[1] === 'edit') await editProduct(parts[2]);
    else if (parts[0] === 'admin') await admin(parts[1]);
    else await catalog(params);
  } catch (e){ if (!$('#hdr').innerHTML) chrome({}); view(`<div class="card pad empty">${esc(t(e.message))}<br><a class="btn sm" style="margin-top:12px" href="#/">${t('الكتالوج')}</a></div>`); }
}
/* تغيير اللغة بدون إعادة تحميل الصفحة */
function applyLang(){ document.documentElement.lang = L; document.documentElement.dir = L === 'ar' ? 'rtl' : 'ltr'; document.title = t('إيبلا شوب جملة'); }
function setLang(v){ if (!LANGS.includes(v)) return; L = v; localStorage.setItem('jlang', v); applyLang(); route(); }
(async function start(){
  applyLang();
  try {
    const [me, cfg, cats] = await Promise.all([api('/api/me'), api('/api/config'), api('/api/categories')]);
    S.user = me.user; S.cfg = cfg; S.cats = cats;
    if (!S.user && S.token) setToken('');
  } catch (e){ /* offline: route() shows the error */ }
  addEventListener('hashchange', route); await route(); welcome();
})();
