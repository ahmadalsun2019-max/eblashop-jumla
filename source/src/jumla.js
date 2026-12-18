/* ================= إيبلا شوب جملة: طبقة الجملة فوق واجهة التجزئة =================
   - كل المبالغ داخليًا بالسنت الأمريكي (RATE ثابت = 100) وتظهر بالدولار.
   - الخادم لا يرسل أي سعر لزائر أو لتاجر لم توافق عليه الإدارة، فيصل المنتج بلا سعر (lock).
     هنا نعرض مكان السعر «للتجار المعتمدين»، ونحوّل أزرار الشراء إلى «سجّل كتاجر».
   - وحدة البيع (سيرية، كرتونة، دزينة…) وعدد القطع فيها، وأقل كمية للطلب.
   - الدفع: طريقة واحدة فقط، عند الاستلام عبر شركة الشحن. لا بيع بالآجل.
   - لا تبديل ولا إرجاع إلا لبضاعة معيبة أو مخالفة للمواصفات (صفحة «أصول الكار»). */

/* ---------- العملة: دولار ---------- */
RATE = 100;
setRate = function(){ RATE = 100; };
function jmUsd(c){ const v = Math.round(Number(c) || 0) / 100; return v.toLocaleString('en-US', {minimumFractionDigits:v % 1 ? 2 : 0, maximumFractionDigits:2}); }
const JM_LOCK_T = 'للتجار المعتمدين';
money = function(s){
  if (typeof s !== 'number' || !isFinite(s)) return '<span class="m jm-lockp">' + ic('lock', 14, 2.4) + '<small>' + L(JM_LOCK_T, 'Approved traders only') + '</small></span>';
  return '<span class="m"><small>$</small>' + jmUsd(s) + '</span>';
};
moneyT = function(s){ return typeof s !== 'number' || !isFinite(s) ? L(JM_LOCK_T, 'Approved traders only') : '$' + jmUsd(s); };
pS = function(p){ if (!p || p.lock || !(Number(p.p) > 0)) return NaN; return syp(p.p); };

/* ---------- أقسام الجملة: الألبسة أولًا، وبعدها الزيوت والصابون والأغذية (تظهر حين يُضاف لها منتج) ---------- */
[['kids', 'teddy'], ['women', 'shirt'], ['men', 'shirt'], ['under', 'bed'], ['oil', 'flame'], ['soap', 'shower'], ['food', 'coffee']].forEach(function(x){ if (!CI[x[0]]) CI[x[0]] = CI[x[1]]; });
CATS.splice(0, CATS.length, ...[['kids', 'ألبسة ولادية'], ['women', 'ألبسة نسائية'], ['men', 'ألبسة رجالية'], ['under', 'ألبسة داخلية وبيجامات'], ['shoe', 'أحذية'], ['bag', 'حقائب'], ['bed', 'بياضات ومفروشات'], ['oil', 'زيوت وزيت زيتون'], ['soap', 'صابون ومنظفات'], ['food', 'أغذية ومونة']].map(function(c){ return {id:c[0], n:c[1]}; }));

/* ---------- حالة التاجر ---------- */
function jmTr(){ const m = S.me; return m && m.role === 'cust' && m.tr ? m.tr : null; }
function jmTeam(){ return !!(S.me && S.me.role && S.me.role !== 'cust'); }
function jmOk(){ const t = jmTr(); return jmTeam() || !!(t && t.st === 'ok'); }
function jmMoq(p){ return Math.max(1, parseInt(p && p.moq, 10) || 1); }
function jmUnit(p){ return (p && p.unit) || L('قطعة', 'piece'); }
function jmQtyText(p, n){ return n + ' ' + jmUnit(p); }
function jmUnitLine(p){
  if (!p) return '';
  const a = [];
  if (p.unit) a.push(L('يُباع', 'Sold per') + ' ' + esc(p.unit) + (p.upc ? ' (' + p.upc + ' ' + L('قطعة', 'pcs') + ')' : ''));
  if (jmMoq(p) > 1) a.push(L('أقل كمية', 'Min. order') + ': ' + jmQtyText(p, jmMoq(p)));
  return a.join(' · ');
}
function jmQtySum(p){
  const el = $('#jmQs'); if (!el || !p) return;
  const s = S.sel[p.id] || {q:1}, q = Number(s.q) || 0;
  el.innerHTML = jmOk() && isFinite(pS(p)) ? L('المجموع', 'Total') + ': ' + moneyT(pS(p) * q) + (p.upc ? ' · ' + (q * p.upc) + ' ' + L('قطعة', 'pcs') : '') : '';
}
function jmWaSt(){
  const t = jmTr();
  return waLink(S.set.waS, 'مرحبًا إيبلا شوب جملة، سجّلت حساب تاجر' + (S.me && S.me.shop ? ' باسم «' + S.me.shop + '»' : '') + ' برقم ' + ((S.me && S.me.phone) || '') + '، وأنتظر الموافقة' + (t && t.kind === 'export' ? ' (تصدير)' : '') + '.');
}
/* بطاقة الحالة: تظهر للزائر وللتاجر قبل الموافقة */
function jmGateCard(compact){
  if (jmOk()) return '';
  const t = jmTr();
  if (!t) return '<div class="jm-gate card">' + (compact ? '' : shk('wave', 64)) + '<div class="t"><b>' + L('الأسعار للتجار المعتمدين فقط', 'Prices are for approved traders only') + '</b><span>' + L('سجّل حساب تاجر (محل أو شركة)، وبعد موافقة الإدارة تظهر لك أسعار الجملة وتقدر تطلب.', 'Register a trader account; once approved you will see wholesale prices and can order.') + '</span>'
    + '<div class="jm-gbtns"><a class="btn sm" href="#signup">' + L('سجّل كتاجر', 'Register as trader') + '</a><a class="btn sm line" href="#login">' + L('عندي حساب', 'I have an account') + '</a></div></div></div>';
  if (t.st === 'pending') return '<div class="jm-gate card pend">' + (compact ? '' : shk('stamp', 64)) + '<div class="t"><b>' + L('حسابك قيد المراجعة', 'Your account is under review') + '</b><span>' + L('شيخ الكار عم يراجع طلبك. أول ما توافق الإدارة بتظهرلك الأسعار وبتوصلك رسالة.', 'We are reviewing your account. Prices appear as soon as it is approved.') + '</span>'
    + '<div class="jm-gbtns"><a class="btn sm line" target="_blank" rel="noopener" href="' + jmWaSt() + '">' + ic('wa', 18) + L('سرّع الموافقة عبر واتساب', 'Speed it up on WhatsApp') + '</a></div></div></div>';
  return '<div class="jm-gate card stop"><div class="t"><b>' + L('حسابك متوقف عن الطلب', 'Your account is paused') + '</b><span>' + L('راسلنا عبر واتساب لنعرف السبب ونحلّه.', 'Message us on WhatsApp to sort it out.') + '</span><div class="jm-gbtns"><a class="btn sm line" target="_blank" rel="noopener" href="' + waLink(S.set.waS, 'مرحبًا إيبلا شوب جملة، حسابي متوقف عن الطلب. رقمي: ' + ((S.me && S.me.phone) || '')) + '">' + ic('wa', 18) + 'واتساب</a></div></div></div>';
}
function jmGate(){
  openSheet(L('الطلب للتجار المعتمدين', 'Approved traders only'), jmGateCard(true).replace('jm-gate card', 'jm-gate'));
}

/* ---------- السلة: التجار المعتمدون فقط، وأقل كمية ---------- */
addToCart = (function(prev){
  return function(id, ci, sz, q){
    if (!jmOk()){ jmGate(); return false; }
    const p = PMAP[id], mq = jmMoq(p);
    const ex = S.cart.find(function(it){ return it.id === id && it.ci === ci && it.sz === sz; });
    q = Math.max(Number(q) || 1, ex ? 1 : mq);
    if (oos(id) || oosSz(id, sz)) return prev(id, ci, sz, q);
    if (ex) ex.q = Math.min(99999, ex.q + q); else S.cart.push({id:id, ci:ci, sz:sz, q:q});
    persist(); updateBadges(); return true;
  };
})(addToCart);

/* ---------- صفحة المنتج ---------- */
Object.keys(RET_LABEL).forEach(function(k){ RET_LABEL[k] = ['لا تبديل ولا إرجاع', 'إلا إذا وصلت معيبة أو مخالفة للمواصفات، والتكلفة علينا']; });
function jmBarGate(){ return '<div class="bar pp-bar">' + (jmTr() ? '<a class="btn" target="_blank" rel="noopener" href="' + jmWaSt() + '">' + ic('wa', 20) + L('حسابك قيد المراجعة', 'Account under review') + '</a>' : '<a class="btn acc" href="#signup">' + ic('user', 20) + L('سجّل كتاجر لترى السعر وتطلب', 'Register to see price and order') + '</a>') + '</div>'; }
if (typeof l13Bar === 'function') l13Bar = (function(prev){
  return function(p){
    if (!jmOk() && !oos(p.id)) return jmBarGate();
    let b = prev(p);
    const per = (p.unit ? L('لكل', 'per') + ' ' + esc(p.unit) : '') + (jmMoq(p) > 1 ? (p.unit ? ' · ' : '') + L('أقل كمية', 'min') + ' ' + jmMoq(p) : '');
    if (per) b = b.replace('>الدفع عند الاستلام</span>', '>' + per + '</span>');
    return b;
  };
})(l13Bar);
vProduct = (function(prev){
  return function(p){
    const sel = S.sel[p.id] || (S.sel[p.id] = {ci:0, sz:'', q:1});
    if (sel.q < jmMoq(p)) sel.q = jmMoq(p);
    const out = prev(p);
    if (!out || !out.html) return out;
    const ul = jmUnitLine(p);
    if (ul) out.html = out.html.replace('<div class="sealrow">', '<div class="jm-unit">' + ic('box', 18) + '<span>' + ul + '</span></div><div class="sealrow">');
    if (ul) out.html = out.html.replace('<p class="pp-fx">', '<div class="jm-unit">' + ic('box', 18) + '<span>' + ul + '</span></div><p class="pp-fx">');
    if (!jmOk()) out.html = out.html.replace('<div class="pp-sec pp-facts">', jmGateCard(true) + '<div class="pp-sec pp-facts">');
    out.html = out.html.replace(/<b id="pqv">(\d+)<\/b>/, '<input id="pqv" type="number" inputmode="numeric" dir="ltr" min="' + jmMoq(p) + '" max="99999" value="$1" aria-label="الكمية">')
      .replace('<div class="lab">الكمية</div>', '<div class="lab">' + L('الكمية', 'Quantity') + (p.unit ? ' <small class="muted">(' + esc(p.unit) + ')</small>' : '') + '<div class="jm-qs" id="jmQs"></div></div>');
    if (!jmOk()){
      out.html = out.html.replace('<div class="sealrow">', jmGateCard(true) + '<div class="sealrow">');
      if (out.bottom && /data-act="addcart"|data-l13="add"/.test(out.bottom)) out.bottom = jmBarGate();
    }
    const after = out.after;
    out.after = function(){ if (after) after(); jmQtySum(p); };
    return out;
  };
})(vProduct);
document.addEventListener('input', function(e){
  if (!e.target || e.target.id !== 'pqv') return;
  const p = PMAP[(route || '').slice(2)]; if (!p || !S.sel[p.id]) return;
  const v = parseInt(e.target.value, 10);
  if (v > 0) S.sel[p.id].q = Math.min(99999, v);
  jmQtySum(p);
}, true);
document.addEventListener('change', function(e){
  if (!e.target || e.target.id !== 'pqv') return;
  const p = PMAP[(route || '').slice(2)]; if (!p || !S.sel[p.id]) return;
  const mq = jmMoq(p);
  if (!(S.sel[p.id].q >= mq)){ S.sel[p.id].q = mq; e.target.value = mq; toast(L('أقل كمية', 'Minimum') + ': ' + jmQtyText(p, mq)); }
  jmQtySum(p);
}, true);

/* ---------- تسجيل التاجر ---------- */
vLogin = (function(prev){
  return function(sign){
    const out = prev(sign);
    if (!out || !out.html || !SERVER) return out;
    let h = out.html;
    if (sign){
      h = h.replace("tb('إنشاء حساب'", '').replace('>إنشاء حساب<', '>' + L('حساب تاجر جديد', 'New trader account') + '<')
        .replace(/<div class="fld"><label for="cuDob">[\s\S]*?<\/div><\/div>/, '')
        .replace(/<div class="fld"><label for="cuRef">[\s\S]*?<\/div>/, '')
        .replace('<div class="fld"><label for="cuName">الاسم</label>', '<div class="jm-hint">' + ic('info', 18) + '<span>' + L('الجملة للتجار فقط. بعد التسجيل تراجع الإدارة حسابك وتحدد نوعه (محلي داخل سوريا أو تصدير)، وبعدها تظهر الأسعار.', 'Wholesale is for traders only. After you register we review your account and set its type (local or export); then prices appear.') + '</span></div>'
          + '<div class="fld"><label for="cuName">' + L('اسمك', 'Your name') + '</label>')
        .replace('<div class="fld"><label for="cuPhone">', '<div class="fld"><label for="cuShop">' + L('اسم المحل أو الشركة', 'Shop or company name') + '</label><input id="cuShop" type="text" autocomplete="organization"></div>'
          + '<div class="fld"><label for="cuAct">' + L('نوع النشاط', 'Business type') + ' <small>(' + L('مثلًا: محل ألبسة ولادية، تاجر جملة، سلسلة محلات', 'e.g. kids clothing shop, wholesaler') + ')</small></label><input id="cuAct" type="text"></div>'
          + '<div class="fld"><label for="cuPhone">')
        .replace('<div class="fld" id="cuCountryF" hidden>', '<div class="fld"><label for="cuCity">' + L('المدينة', 'City') + '</label><input id="cuCity" type="text" autocomplete="address-level2"></div><div class="fld" id="cuCountryF" hidden>')
        .replace('طلبات خارج سوريا نتفق على شحنها ودفعها عبر واتساب.', 'حسابات خارج سوريا تُعتمد كحسابات تصدير بأسعار التصدير، ونتفق معك على الشحن عبر واتساب.')
        .replace('>أنشئ حسابي<', '>' + L('أرسل طلب فتح الحساب', 'Send account request') + '<');
    } else {
      h = h.replace(' · أو يُنشأ مع أول طلب', '').replace('ليس لديك حساب؟', L('تاجر جديد؟', 'New trader?')).replace('>أنشئ حسابًا<', '>' + L('سجّل كتاجر', 'Register as trader') + '<');
    }
    out.html = h;
    return out;
  };
})(vLogin);

/* ---------- صفحة «أصول الكار»: الدفع والإرجاع ---------- */
function vJmTerms(){
  const li = function(t){ return '<li>' + ic('check', 18, 2.6) + '<span>' + t + '</span></li>'; };
  const h = tb(L('أصول الكار', 'Trade terms'), {sub:L('الدفع والإرجاع في إيبلا شوب جملة', 'Payment and returns')})
    + shkSay('present', L('اللي أوّله شرط، آخره نور.', 'Clear terms first, peace of mind later.'), '', '')
    + '<div class="fsec card"><h3>' + ic('cash', 20) + L('الدفع: طريقة وحدة فقط', 'Payment: one method only') + '</h3><ul class="cond">'
    + li('الدفع عند الاستلام عبر شركة الشحن، داخل سوريا وخارجها.')
    + li('لا يوجد بيع بالآجل أبدًا، ولا دفع داخل التطبيق.')
    + li('المنتج يسلّم الطرد لشركة الشحن، والشركة توصله لك وتستلم المبلغ منك، ثم تحوّله لنا.')
    + '</ul></div>'
    + '<div class="fsec card"><h3>' + ic('doc', 20) + L('تأكيد الطلب مرتين', 'Two confirmations') + '</h3><ul class="cond">'
    + li('ترسل طلبك من التطبيق، ونكتب لك المبلغ النهائي مع أجرة الشحن.')
    + li('تؤكد الطلب في التطبيق، ثم برسالة واتساب. لا تخرج البضاعة قبل التأكيدين.')
    + li('تاجر التصدير يرسل طلبه بأسعار التصدير، ونتفق معه على الشحن قبل التأكيد.')
    + '</ul></div>'
    + '<div class="fsec card jm-warn"><h3>' + ic('swap', 20) + L('لا تبديل ولا إرجاع', 'No exchange, no return') + '</h3><ul class="cond">'
    + li('بعد تأكيدك الطلب لا يوجد تبديل ولا إرجاع.')
    + li('إلا إذا وصلت البضاعة معيبة أو مخالفة للمواصفات المتفق عليها. عندها يتحمل إيبلا شوب جملة كلفة الإرجاع.')
    + '</ul></div><div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}

/* ---------- بعد بناء كل شاشة: كلمات الجملة، وبطاقة الحالة ---------- */
const JM_TXT = [
  ['<div class="bn big"><b>إيبلا شوب</b>', '<div class="bn big"><b>إيبلا شوب<span class="jm-pill">جملة</span></b>'],
  ['<p class="pp-fx">' + FX_SHORT + '</p>', ''],
  [FX_NOTE_CO, 'الأسعار بالدولار الأمريكي، والمبلغ النهائي مع أجرة الشحن نؤكده معك قبل الشحن.'],
  [FX_NOTE, 'الأسعار بالدولار الأمريكي.'],
  [FX_SHORT, 'الأسعار بالدولار الأمريكي'],
  ['المقاس غير مناسب؟ نبدّله خلال 3 أيام، وأجرة شحن التبديل عليك.', ''],
  ['<span>أو بالتحويل إلى حساب إيبلا شوب عبر شام كاش</span>', '<span>عبر شركة الشحن، داخل سوريا وخارجها. لا بيع بالآجل</span>'],
  ['<button type="button" data-act="retPolicy">الشروط</button>', '<button type="button" data-jm="terms">أصول الكار</button>'],
  ['<b>يُباع ويُوصَّل من إيبلا شوب</b><span>منتج مفحوص قبل التغليف</span>', '<b>بالجملة من إيبلا شوب جملة</b><span>من معامل ومنتجين سوريين، مفحوصة قبل الشحن</span>'],
  ['أو بالتحويل إلى حساب إيبلا شوب عبر شام كاش', 'عبر شركة الشحن، داخل سوريا وخارجها. لا بيع بالآجل'],
  ['الدفع عند الاستلام، أو بالتحويل عبر شام كاش', 'الدفع عند الاستلام عبر شركة الشحن فقط'],
  ['<b>يصلك خلال 2 إلى 4 أيام</b>', '<b>الشحن مع شركة الشحن</b>'],
  ['يُنشأ لك حساب تلقائيًا عند أول طلب', 'سجّل كتاجر لترى أسعار الجملة'],
  ['data-act="retPolicy">الشروط</button>', 'data-jm="terms">أصول الكار</button>']
];
function jmPost(h, out){
  if (!out) return out;
  const fix = function(s){ if (!s) return s; JM_TXT.forEach(function(x){ s = s.split(x[0]).join(x[1]); }); return s; };
  out.html = fix(out.html); out.bottom = fix(out.bottom);
  if ((h === 'home' || h === '') && out.html && !jmOk()) out.html = out.html.replace('</header>', '</header>' + jmGateCard(false));
  if (h === 'account' && out.html && !isCust() && !jmTeam()) out.html = out.html.replace('<div class="menu card"><a href="#orders">', jmGateCard(true) + '<div class="menu card"><a href="#orders">');
  if (h === 'account' && out.html && isCust()){
    const t = jmTr(), card = jmOk() ? '<div class="jm-gate card ok"><div class="t"><b>' + ic('check', 18, 2.6) + L('حساب تاجر معتمد', 'Approved trader') + ' · ' + (t && t.kind === 'export' ? L('تصدير', 'Export') : L('محلي', 'Local')) + '</b><span>' + esc((S.me && S.me.shop) || '') + '</span></div></div>' : jmGateCard(true);
    out.html = out.html.replace('<div class="menu card"><a href="#orders">', card + '<div class="menu card"><a href="#jm-terms">' + ic('doc', 22) + L('أصول الكار: الدفع والإرجاع', 'Trade terms') + '<span class="v">' + ic('chev', 16, 2.2) + '</span></a><a href="#orders">');
  }
  return out;
}
resolve = (function(prev){
  return function(h){
    if (h === 'jm-terms') return jmPost(h, vJmTerms());
    return jmPost(h, prev(h));
  };
})(resolve);
document.addEventListener('click', function(e){
  const t = e.target.closest && e.target.closest('[data-jm]'); if (!t) return;
  if (t.dataset.jm === 'terms'){ e.preventDefault(); go('jm-terms'); }
}, true);

/* بعد الموافقة أو الإيقاف: تتغير الأسعار، فنعيد رسم الشاشة */
setMe = (function(prev){
  return function(m){
    const before = jmTr() ? jmTr().st : '';
    const r = prev(m);
    const after = jmTr() ? jmTr().st : '';
    if (before && after && before !== after) setTimeout(function(){ try { refresh(); } catch (e) {} }, 0);
    return r;
  };
})(setMe);

/* ---------- الشحن: أجرته تختلف حسب حجم الطلبية والوجهة، فنؤكدها مع التاجر قبل الشحن ---------- */
shipFor = function(){ return {fee:0, jm:true}; };
shipRow = function(){ return '<div><span>' + L('الشحن', 'Shipping') + '</span><span class="muted" style="font-weight:700">' + L('نؤكد أجرته معك قبل الشحن', 'Confirmed with you before shipping') + '</span></div>'; };
