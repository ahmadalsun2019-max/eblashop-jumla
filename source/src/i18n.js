/* ===== إيبلا شوب · English layer =====
   الواجهة تُكتب بالعربية. عند اختيار English تُترجَم النصوص الظاهرة من القاموس EN
   (عبارات كاملة أولًا، ثم المقاطع داخل الجمل)، وينقلب الاتجاه إلى LTR.
   النصوص التي تحمل data-noi18n مترجمة مسبقًا (كلام شيخ الكار) أو كتبها المستخدم. */
/* القاموس ملف مستقل (js/en.js) يُحمَّل أول مرة يختار فيها الزائر English */
const EN = {};
let _enRe = null;
window.eblaEn = function(d){ Object.assign(EN, d); _enRe = null; };
function enRx(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function enBuild(){
  const keys = Object.keys(EN).filter(function(k){ return k.length > 1; }).sort(function(a, b){ return b.length - a.length; });
  const AL = /[ء-ي]/;
  _enRe = keys.length ? new RegExp(keys.map(function(k){ return (AL.test(k[0]) ? '(?<![\\u0621-\\u064A])' : '') + enRx(k) + (AL.test(k[k.length - 1]) ? '(?![\\u0621-\\u064A])' : ''); }).join('|'), 'g') : null;
}
const AR_DIG = /[٠-٩]/g;
function enPunct(s){ return s.replace(/،/g, ',').replace(/؟/g, '?').replace(/؛/g, ';').replace(/[«»]/g, '"').replace(AR_DIG, function(d){ return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
let _pn = null, _pnLen = -1;
function isPData(k){
  if (typeof PRODUCTS === 'undefined') return false;
  if (_pnLen !== PRODUCTS.length){ _pn = new Set(); PRODUCTS.forEach(function(p){ _pn.add(p.n); if (p.d) _pn.add(String(p.d).trim()); }); _pnLen = PRODUCTS.length; }
  return _pn.has(k);
}
function trText(s){
  if (!s || !/[؀-ۿ]/.test(s)) return s;
  const k = s.trim();
  if (isPData(k)) return s;
  if (EN[k] != null) return enPunct(s.replace(k, EN[k]));
  if (_enRe === null) enBuild();
  if (!_enRe) return s;
  return enPunct(s.replace(_enRe, function(m){ return EN[m]; }));
}
const TR_ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
function trSkip(el){ return !el || el.closest && el.closest('[data-noi18n],script,style,textarea,[contenteditable]'); }
function trEl(el){
  if (el.nodeType !== 1 || trSkip(el)) return;
  for (const a of TR_ATTR){ const v = el.getAttribute(a); if (v && /[؀-ۿ]/.test(v)){ const n = trText(v); if (n !== v) el.setAttribute(a, n); } }
  if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && /[؀-ۿ]/.test(el.value)) el.value = trText(el.value);
}
function trTree(root){
  if (LANG !== 'en' || !root) return;
  if (root.nodeType === 3){ if (!trSkip(root.parentElement)){ const n = trText(root.nodeValue); if (n !== root.nodeValue) root.nodeValue = n; } return; }
  if (root.nodeType !== 1 || trSkip(root)) return;
  trEl(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {acceptNode:function(n){ return n.nodeType === 1 && n.hasAttribute && n.hasAttribute('data-noi18n') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }});
  let n;
  while ((n = w.nextNode())){
    if (n.nodeType === 1){ if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)) continue; trEl(n); }
    else if (n.parentElement && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName)){ const v = trText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  }
}
const trMO = new MutationObserver(function(muts){
  if (LANG !== 'en') return;
  for (const m of muts){
    if (m.type === 'characterData') trTree(m.target);
    else if (m.type === 'attributes') trEl(m.target);
    else for (const n of m.addedNodes) trTree(n);
  }
});
function applyLang(){
  const en = LANG === 'en', d = document.documentElement;
  if (en && typeof loadChunk === 'function' && !chunkReady('en')) loadChunk('en', function(ok){ if (ok && LANG === 'en') applyLang(); });
  d.lang = en ? 'en' : 'ar'; d.dir = en ? 'ltr' : 'rtl';
  document.body.classList.toggle('en', en);
  document.title = en ? 'Ebla Shop' : 'إيبلا شوب · Ebla Shop';
  trMO.disconnect();
  if (en){ trTree(document.body); trMO.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:TR_ATTR}); }
}
function setLang(l){
  LANG = l === 'en' ? 'en' : 'ar';
  try { localStorage.setItem('ebla_lang', LANG); } catch (e) {}
  applyLang();
  if (typeof render === 'function') render();
  toast(LANG === 'en' ? 'English' : 'العربية');
}
