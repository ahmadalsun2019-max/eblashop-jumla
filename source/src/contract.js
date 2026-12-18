/* ===== عقد المورد الإلكتروني =====
   المراحل: draft (تعبئة) → signed (وافق المورد ووقّع) → approved (اعتمده صاحب إيبلا وصدر PDF) → confirmed (وصل إقرار واتساب).
   الرقم الوطني يراه صاحب إيبلا والمورد فقط: الصفحات في منطقة الإدارة المحمية (وفي نسخة الخادم للمالك وحده). */
const CT_ST = {draft:['مسودة', 'bd-p'], signed:['وقّع المورد', 'bd-acc'], approved:['معتمد · بانتظار إقرار واتساب', 'bd-acc'], confirmed:['ساري · وصل الإقرار', 'bd-grn']};
const CT_F = [
  ['date', 'تاريخ العقد'], ['place', 'مكان الإبرام'],
  ['oName', 'اسم صاحب إيبلا الثلاثي'], ['oNid', 'الرقم الوطني لصاحب إيبلا', 'ltr'], ['oAddr', 'عنوان إيبلا'], ['oWa', 'واتساب إيبلا', 'ltr'],
  ['sShop', 'اسم المحل'], ['sName', 'اسم صاحب المحل الثلاثي'], ['sNid', 'الرقم الوطني للمورد', 'ltr'], ['sAddr', 'عنوان المحل'], ['sWa', 'واتساب المورد', 'ltr'],
  ['sAct', 'النشاط'], ['sHours', 'ساعات العمل واستلام الطلبات'], ['sPrepBy', 'المسؤول عن تجهيز الطلبات']
];
function ctOf(sup){ const l = (S.contracts || []).filter(function(c){ return c.sup === sup; }); return l.length ? l[l.length - 1] : null; }
function ctOld(sup){ return (S.contracts || []).filter(function(c){ return c.sup === sup; }).slice(0, -1); }
function ctNo(){ const y = new Date().getFullYear(), n = (S.contracts || []).filter(function(c){ return c.no.indexOf('EB-' + y) === 0; }).length + 1; return 'EB-' + y + '-' + String(n).padStart(3, '0'); }
function ctItems(sup, model, comm){
  return PRODUCTS.filter(function(p){ return p.sup === sup; }).map(function(p){
    const specs = (p.specs || []).slice(0, 3).map(function(s){ return s[1]; }).join('، ') + (p.sizes ? (p.specs && p.specs.length ? ' · ' : '') + p.sizes.join(' ') : '');
    return {id:p.id, n:p.n, br:'', sp:specs, pr:model === 'fixed' ? Math.round(p.p * (1 - comm / 100) * 100) / 100 : p.p, q:'', w:warText(p)};
  });
}
function ctNew(sup, prev){
  const st = S.set || {}, d = new Date();
  const f = prev ? Object.assign({}, prev.f) : {date:d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(), place:'', oName:'', oNid:'', oAddr:'', oWa:st.waO || '', sShop:SUPS[sup] || '', sName:'', sNid:'', sAddr:'', sWa:'', sAct:'', sCash:'', sHours:'', sPrepBy:'',
    model:'fixed', comm:15, prep:24, hour:'10 صباحاً', minq:3, city:'', arb:'', rateSrc:'السوق المحلي يوم الدفع', retFee:''};
  if (prev){ f.date = d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  const c = {no:ctNo(), sup:sup, v:prev ? (prev.v || 1) + 1 : 1, st:'draft', f:f, items:ctItems(sup, f.model, f.comm), log:[[Date.now(), prev ? 'أُنشئ ملحق تعديل للعقد ' + prev.no : 'أُنشئت مسودة العقد']]};
  S.contracts = (S.contracts || []).concat([c]); persist();
  return c;
}
function ctLog(c, t){ c.log = (c.log || []).concat([[Date.now(), t]]); }
function ctFill(s, c){
  const f = c.f, v = function(k){ const x = String(f[k] == null ? '' : f[k]).trim(); return x || '…………'; };
  return s.replace(/\{(\w+)\}/g, function(_, k){
    if (k === 'no') return c.no;
    if (k === 'prep' || k === 'minq') return String(f[k] || (k === 'prep' ? 24 : 3));
    if (k === 'hour') return v('hour');
    if (k === 'city') return String(f.city || '').trim() || 'المدينة التي أُبرم فيها العقد';
    if (k === 'arb') return String(f.arb || '').trim() || 'يُسمّى عند الحاجة';
    if (k === 'retFee') return String(f.retFee || '').trim() ? '(' + f.retFee + ')' : '';
    if (k === 'rateSrc') return String(f.rateSrc || '').trim() || 'السوق المحلي يوم الدفع';
    return v(k);
  });
}
function ctModelText(c){
  return c.f.model === 'comm'
    ? '**عمولة نسبية:** يتفق الطرفان على سعر البيع، وتأخذ إيبلا عمولة ' + (c.f.comm || 15) + '% منه، وتُثبت في الملحق 3.'
    : '**سعر ثابت للمورد:** يستحق المورد «سعر المورد» المثبت في الملحق 2، وتحدد إيبلا سعر البيع للزبون ويكون الفرق لها.';
}
/* الكتل النهائية للعقد (للعرض وللـPDF) */
function ctBlocks(c){
  const out = [];
  CONTRACT_TPL.forEach(function(b){
    const t = b[0];
    if (t === 'model'){ out.push(['ul', [ctModelText(c)]]); return; }
    if (t === 'sig'){ out.push(['sig']); return; }
    if (t === 'annex1'){ out.push(['t', ['البيان', 'القيمة'], [['اسم المحل', c.f.sShop], ['اسم صاحب المحل الثلاثي', c.f.sName], ['الرقم الوطني', c.f.sNid], ['النشاط', c.f.sAct], ['العنوان', c.f.sAddr], ['واتساب (للإشعارات واعتماد العقد)', c.f.sWa], ['حساب شام كاش لاستلام الدفعات', c.f.sCashQr ? 'الباركود مرفق أدناه' : (c.f.sCash || '')], ['ساعات العمل واستلام الطلبات', c.f.sHours], ['المسؤول عن تجهيز الطلبات', c.f.sPrepBy]].map(function(r){ return [r[0], String(r[1] || '').trim() || '—']; })]); if (c.f.sCashQr) out.push(['img', c.f.sCashQr, 'باركود شام كاش للمورد']); return; }
    if (t === 'annex2'){
      const rows = (c.items || []).map(function(it, i){ return [String(i + 1), it.n, it.br || '—', it.sp || '—', it.pr ? '$' + it.pr : '—', it.q || '—', it.w || 'بدون كفالة']; });
      out.push(['t', ['#', 'المنتج', 'الماركة', 'المواصفات', c.f.model === 'comm' ? 'سعر البيع ($)' : 'سعر المورد ($)', 'الكمية', 'الكفالة'], rows.length ? rows : [['—', 'لا توجد منتجات لهذا المورد في التطبيق بعد', '', '', '', '', '']]]);
      return;
    }
    if (t === 'annex3'){ out.push(['p', c.f.model === 'comm' ? 'العمولة ' + (c.f.comm || 15) + '% لجميع الفئات، وقابلة للتفاوض مع كل مورد.' : 'لا تنطبق: اعتمد الطرفان السعر الثابت للمورد (الملحق 2).']); return; }
    if (t === 'h') out.push(['h', ctFill(b[1], c)]);
    else if (t === 'p') out.push(['p', ctFill(b[1], c)]);
    else if (t === 'ol' || t === 'ul') out.push([t, b[1].map(function(x){ return ctFill(x, c); })]);
    else if (t === 't') out.push(['t', b[1], b[2].map(function(r){ return r.map(function(x){ return ctFill(x, c); }); })]);
  });
  return out;
}
function ctMd(s){ return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
function ctWhen(t){ return t ? fmtDate(t) + ' ' + new Date(t).getFullYear() + ' · ' + fmtTime(t) : '—'; }
function ctHtml(c){
  let h = '<div class="ctdoc" data-noi18n><div class="cth">' + logo(40) + '<div><b>عقد توريد وبيع بالعمولة</b><small>إيبلا شوب · رقم ' + esc(c.no) + (c.v > 1 ? ' · ملحق تعديل ' + c.v : '') + '</small></div></div>';
  ctBlocks(c).forEach(function(b){
    if (b[0] === 'h') h += '<h4>' + esc(b[1]) + '</h4>';
    else if (b[0] === 'p') h += '<p>' + ctMd(b[1]) + '</p>';
    else if (b[0] === 'ol' || b[0] === 'ul') h += '<' + b[0] + '>' + b[1].map(function(x){ return '<li>' + ctMd(x) + '</li>'; }).join('') + '</' + b[0] + '>';
    else if (b[0] === 't') h += '<div class="cttw"><table><tr>' + b[1].map(function(x){ return '<th>' + esc(x) + '</th>'; }).join('') + '</tr>' + b[2].map(function(r){ return '<tr>' + r.map(function(x){ return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
    else if (b[0] === 'img') h += '<figure class="ctimg"><img src="' + esc(b[1]) + '" alt=""><figcaption>' + esc(b[2]) + '</figcaption></figure>';
    else if (b[0] === 'sig') h += '<div class="ctsig"><div><small>الطرف الأول (إيبلا شوب)</small><b>' + esc(c.f.oName || '—') + '</b><span>' + (c.okAt ? 'اعتُمد من لوحة الإدارة · ' + ctWhen(c.okAt) : 'بانتظار الاعتماد') + '</span></div><div><small>الطرف الثاني (المورد)</small><b>' + esc(c.f.sName || '—') + '</b>' + (c.sig ? '<img src="' + c.sig + '" alt="توقيع المورد">' : '') + '<span>' + (c.sigAt ? '«أوافق» + توقيع بالإصبع · ' + ctWhen(c.sigAt) : 'بانتظار موافقة المورد') + '</span></div></div>';
  });
  return h + '</div>';
}
function ctMissing(c){
  const need = ['oName', 'oNid', 'sShop', 'sName', 'sNid', 'sWa'];
  return need.filter(function(k){ return !String(c.f[k] || '').trim(); });
}
function ctHash(c){ const s = JSON.stringify([c.no, c.v, c.f, c.items, c.sigAt, c.okAt]); let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36).toUpperCase(); }
function ctQrText(c){ return 'EBLA-SHOP|CONTRACT|' + c.no + '|v' + (c.v || 1) + '|' + c.sup + '|' + new Date(c.okAt || Date.now()).toISOString().slice(0, 10) + '|#' + ctHash(c); }

/* ---------- صفحات الإدارة ---------- */
function vACts(){
  const sups = Object.keys(SUPS);
  let h = tb('عقود الموردين', {sub:'تعبئة وموافقة إلكترونية دون ورق'})
    + '<div class="hint2" style="margin:4px 16px 0">' + ic('lock', 18) + '<span>الرقم الوطني وبيانات العقود يراها صاحب إيبلا والمورد فقط.</span></div>'
    + '<div class="ctlist">' + sups.map(function(s){
      const c = ctOf(s), st = c ? CT_ST[c.st] : null;
      return '<a class="card" href="#admin-ct-' + s + '">' + ic('doc', 24) + '<span class="t"><b>' + esc(SUPS[s]) + '</b><small>' + (c ? esc(c.no) + (c.v > 1 ? ' · ملحق ' + c.v : '') : 'لا يوجد عقد بعد') + '</small></span>' + (st ? '<span class="badge ' + st[1] + '">' + st[0] + '</span>' : '<span class="badge bd-p">جديد</span>') + ic('chev', 16, 2.2) + '</a>';
    }).join('') + '</div>'
    + '<p class="pnote">أضف الموردين من الإعدادات. كل عقد يُفتح من صفحة مورده، ويُملأ جدول المنتجات تلقائيًا من منتجاته في التطبيق.</p><div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin'), adm:true};
}
function ctField(c, k, label, cls, ro){
  const v = c.f[k] == null ? '' : c.f[k];
  return '<div class="fld"><label for="ct_' + k + '">' + label + '</label><input id="ct_' + k + '" data-ctf="' + k + '" type="text"' + (cls === 'ltr' ? ' dir="ltr" inputmode="tel"' : '') + ' value="' + esc(v) + '"' + (ro ? ' readonly' : '') + '></div>';
}
function vACt(sup){
  if (!SUPS[sup]) return vACts();
  let c = ctOf(sup);
  if (!c) c = ctNew(sup);
  const st = CT_ST[c.st], ro = c.st !== 'draft';
  let h = tb('عقد ' + esc(SUPS[sup]), {sub:c.no + (c.v > 1 ? ' · ملحق ' + c.v : '')})
    + '<div class="ctstep card">' + ['تعبئة', 'موافقة المورد', 'اعتماد إيبلا', 'إقرار واتساب'].map(function(x, i){ const on = ['draft', 'signed', 'approved', 'confirmed'].indexOf(c.st) >= i; return '<span class="' + (on ? 'on' : '') + '"><i>' + (i + 1) + '</i>' + x + '</span>'; }).join('') + '</div>'
    + '<div class="pad" style="margin-top:8px"><span class="badge ' + st[1] + '">' + st[0] + '</span></div>';
  if (c.st === 'draft'){
    h += '<div class="fsec card"><h3>' + ic('user', 20) + 'بيانات الطرفين</h3>' + CT_F.slice(0, 11).map(function(x){ return ctField(c, x[0], x[1], x[2]); }).join('') + '</div>'
      + '<div class="fsec card"><h3>' + ic('store', 20) + 'الملحق 1: باقي بيانات المورد</h3>' + CT_F.slice(11).map(function(x){ return ctField(c, x[0], x[1], x[2]); }).join('')
        + '<div class="fld"><label>باركود شام كاش للمورد <small>(لاستلام الدفعات)</small></label><div class="shqrset">' + (c.f.sCashQr ? '<img src="' + esc(c.f.sCashQr) + '" alt="">' : '') + '<label class="upl">' + ic('upload', 20) + (c.f.sCashQr ? 'استبدل الباركود' : 'ارفع صورة الباركود') + '<input type="file" accept="image/*" data-xf="ctqr"></label>' + (c.f.sCashQr ? '<button type="button" class="btn sm ghost" data-x="ctqrdel">أزل</button>' : '') + '</div></div></div>'
      + '<div class="fsec card"><h3>' + ic('tag', 20) + 'الأسعار والمهل</h3>'
      + '<div class="seg" role="group" aria-label="طريقة الحساب" style="margin-bottom:10px"><button type="button" data-ct="model" data-v="fixed" class="' + (c.f.model !== 'comm' ? 'on' : '') + '">سعر ثابت للمورد</button><button type="button" data-ct="model" data-v="comm" class="' + (c.f.model === 'comm' ? 'on' : '') + '">عمولة نسبية</button></div>'
      + (c.f.model === 'comm' ? ctField(c, 'comm', 'نسبة العمولة %', 'ltr') : '')
      + ctField(c, 'prep', 'مهلة تجهيز الطلب (ساعة)', 'ltr') + ctField(c, 'hour', 'تحديث الكميات يوميًا قبل الساعة') + ctField(c, 'minq', 'الإبلاغ قبل النفاد عند (قطع)', 'ltr')
      + ctField(c, 'retFee', 'كلفة التوصيل والاسترجاع للمعيب (اختياري)') + ctField(c, 'city', 'محاكم المدينة') + ctField(c, 'arb', 'المحكّم المتفق عليه (اختياري)') + '</div>'
      + '<div class="fsec card"><h3>' + ic('box', 20) + 'الملحق 2: المنتجات (' + (c.items || []).length + ')</h3>'
      + ((c.items || []).length ? (c.items || []).map(function(it, i){ return '<div class="ctit"><b>' + esc(it.n) + '</b><div class="g3"><label>' + (c.f.model === 'comm' ? 'سعر البيع $' : 'سعر المورد $') + '<input data-cti="' + i + '" data-k="pr" dir="ltr" inputmode="decimal" value="' + esc(it.pr) + '"></label><label>الكمية<input data-cti="' + i + '" data-k="q" dir="ltr" inputmode="numeric" value="' + esc(it.q) + '"></label><label>الكفالة<input data-cti="' + i + '" data-k="w" value="' + esc(it.w) + '"></label></div></div>'; }).join('') : '<p class="muted" style="font-size:14px">لا توجد منتجات لهذا المورد بعد. أضف منتجاته من «المنتجات» ثم اضغط «حدّث القائمة».</p>')
      + '<button type="button" class="btn sm line" data-ct="items">' + ic('refresh', 16) + 'حدّث القائمة من منتجات المورد</button></div>'
      + '<div class="pad" style="display:grid;gap:10px;margin-top:12px"><button type="button" class="btn line" data-ct="preview">' + ic('eye', 20) + 'معاينة العقد كاملًا</button>'
      + '<button type="button" class="btn" data-ct="handover">' + ic('phone', 20) + 'سلّم الهاتف للمورد ليقرأ ويوقّع</button>'
      + '<p class="muted" style="font-size:12.5px;text-align:center">أو يوقّع المورد من «لوحة المورد» على هاتفه برمزه السري.</p></div>';
  } else {
    h += '<div class="fsec card"><h3>' + ic('doc', 20) + 'ملخص العقد</h3><div class="kv2"><div><span>المورد</span><b>' + esc(c.f.sShop) + ' · ' + esc(c.f.sName) + '</b></div><div><span>الرقم الوطني</span><b dir="ltr">' + esc(c.f.sNid) + '</b></div><div><span>واتساب</span><b dir="ltr">' + esc(c.f.sWa) + '</b></div><div><span>طريقة الحساب</span><b>' + (c.f.model === 'comm' ? 'عمولة ' + c.f.comm + '%' : 'سعر ثابت للمورد') + '</b></div><div><span>المنتجات</span><b>' + (c.items || []).length + '</b></div></div>'
      + (c.sig ? '<div class="ctsigprev"><small>توقيع المورد · ' + ctWhen(c.sigAt) + '</small><img src="' + esc(c.sig) + '" alt="توقيع المورد"></div>' : '') + '</div>'
      + '<div class="pad" style="display:grid;gap:10px;margin-top:12px"><button type="button" class="btn line" data-ct="preview">' + ic('eye', 20) + 'اقرأ العقد كاملًا</button>';
    if (c.st === 'signed') h += '<button type="button" class="btn" data-ct="approve">' + ic('check', 20, 2.4) + 'اعتمد العقد وأصدر ملف PDF</button><button type="button" class="btn ghost" data-ct="unsign">أعده للتعديل (تُلغى موافقة المورد)</button>';
    if (c.st === 'approved' || c.st === 'confirmed'){
      h += '<button type="button" class="btn" data-ct="pdf">' + ic('upload', 20) + 'حمّل ملف PDF أو شاركه</button>'
        + '<a class="btn wa" href="' + waLink(c.f.sWa, 'مرحبًا ' + (c.f.sName || '') + '، هذا عقدك مع إيبلا شوب رقم ' + c.no + '. بعد قراءته أرسل ملف العقد إلينا من رقمك هذا مع عبارة: موافق على العقد رقم ' + c.no) + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'اطلب إقرار المورد عبر واتساب</a>';
      if (c.st === 'approved') h += '<button type="button" class="btn line" data-ct="waok">' + ic('check', 20, 2.4) + 'وصلت رسالة «موافق على العقد رقم ' + esc(c.no) + '»</button>';
      h += '<button type="button" class="btn ghost" data-ct="annex">' + ic('plus', 20) + 'ملحق تعديل جديد (أسعار، عمولة، منتجات)</button>';
    }
    h += '</div>';
  }
  h += '<div class="fsec card"><h3>' + ic('clock', 20) + 'سجل العقد</h3><ul class="ctlog">' + (c.log || []).slice().reverse().map(function(l){ return '<li><b>' + esc(l[1]) + '</b><small>' + ctWhen(l[0]) + '</small></li>'; }).join('') + '</ul></div>';
  const old = ctOld(sup);
  if (old.length) h += '<div class="fsec card"><h3>' + ic('archive', 20) + 'نسخ سابقة</h3>' + old.map(function(o){ return '<button type="button" class="btn sm line" style="margin:4px 0" data-ct="pdfold" data-no="' + esc(o.no) + '">' + esc(o.no) + (o.v > 1 ? ' · ملحق ' + o.v : '') + ' · PDF</button>'; }).join('') + '</div>';
  return {html:h + '<div style="height:24px"></div>', bottom:admNav('admin'), adm:true, after:ctBindInputs};
}
function ctBindInputs(){
  const c = ctCur(); if (!c) return;
  view.querySelectorAll('[data-ctf]').forEach(function(i){ i.addEventListener('input', function(){ c.f[i.dataset.ctf] = i.value; ctSaveSoon(); }); });
  view.querySelectorAll('[data-cti]').forEach(function(i){ i.addEventListener('input', function(){ const it = c.items[+i.dataset.cti]; if (it) it[i.dataset.k] = i.value; ctSaveSoon(); }); });
}
let ctSaveT = 0;
function ctSaveSoon(){ clearTimeout(ctSaveT); ctSaveT = setTimeout(persist, 400); }
function ctCur(){
  const m = /^(?:admin-ct-|admin-sign-)(.+)$/.exec(route);
  if (m) return ctOf(m[1]);
  if (route === 'supplier-contract') return ctOf(MY_SUP);
  return null;
}

/* ---------- توقيع المورد ---------- */
function vCtSign(sup, zone){
  const c = ctOf(sup);
  if (!c || c.st !== 'draft') return zone === 'adm' ? vACt(sup) : vSupCt();
  const miss = ctMissing(c);
  let h = tb('موافقة المورد', {sub:c.no})
    + '<div class="hint2" style="margin:4px 16px 0">' + ic('info', 18) + '<span>اقرأ العقد وملاحقه كاملة، ثم اضغط «أوافق» ووقّع بإصبعك. موافقتك وتوقيعك هنا ورسالتك عبر واتساب تُعدّ توقيعًا وإقرارًا ملزمًا.</span></div>';
  if (miss.length) h += '<div class="hint2 bad" style="margin:8px 16px 0">' + ic('info', 18) + '<span>بيانات ناقصة يجب أن يكملها صاحب إيبلا أولًا: ' + miss.map(function(k){ const f = CT_F.find(function(x){ return x[0] === k; }); return f ? f[1] : k; }).join('، ') + '</span></div>';
  h += '<div class="card" style="margin:10px 16px 0;padding:14px">' + ctHtml(c) + '</div>'
    + '<div class="fsec card"><label class="chk2"><input type="checkbox" id="ctAgree"><span>قرأت العقد وملاحقه، وأوافق عليها بصفتي ' + esc(c.f.sName || 'المورد') + ' صاحب محل ' + esc(c.f.sShop || '') + '.</span></label>'
    + '<h3 style="margin-top:12px">' + ic('pencil', 20) + 'وقّع بإصبعك هنا</h3><canvas id="sigPad" class="sigpad" width="640" height="260" aria-label="مساحة التوقيع"></canvas>'
    + '<div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn sm line" data-ct="sigclear">امسح التوقيع</button></div></div>'
    + '<div class="pad" style="margin-top:12px"><button type="button" class="btn" style="width:100%" data-ct="sign" data-z="' + zone + '"' + (miss.length ? ' disabled' : '') + '>' + ic('check', 20, 2.4) + 'أوافق وأوقّع</button></div><div style="height:24px"></div>';
  return {html:h, bottom:zone === 'adm' ? admNav('admin') : supNav('supplier'), adm:zone === 'adm', sup:zone !== 'adm', after:ctPad};
}
let ctInk = false;
function ctPad(){
  const cv = $('#sigPad'); if (!cv) return;
  const x = cv.getContext('2d'); ctInk = false;
  x.lineWidth = 4.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0B1F3A';
  let down = false, lx = 0, ly = 0;
  const pos = function(e){ const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', function(e){ down = true; cv.setPointerCapture(e.pointerId); const p = pos(e); lx = p[0]; ly = p[1]; x.beginPath(); x.arc(lx, ly, 1.6, 0, 7); x.fillStyle = '#0B1F3A'; x.fill(); ctInk = true; e.preventDefault(); });
  cv.addEventListener('pointermove', function(e){ if (!down) return; const p = pos(e); x.beginPath(); x.moveTo(lx, ly); x.lineTo(p[0], p[1]); x.stroke(); lx = p[0]; ly = p[1]; ctInk = true; e.preventDefault(); });
  const up = function(){ down = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
function ctSigData(){
  const cv = $('#sigPad'); if (!cv) return '';
  /* قصّ الفراغ حول التوقيع */
  const x = cv.getContext('2d'), d = x.getImageData(0, 0, cv.width, cv.height).data;
  let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
  for (let y = 0; y < cv.height; y += 2) for (let i = 0; i < cv.width; i += 2){ if (d[(y * cv.width + i) * 4 + 3] > 10){ if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 <= x0) return '';
  const pad = 10; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(cv.width, x1 + pad); y1 = Math.min(cv.height, y1 + pad);
  const o = document.createElement('canvas'); o.width = x1 - x0; o.height = y1 - y0;
  o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}

/* ---------- لوحة المورد ---------- */
function supCtCard(){
  const c = ctOf(MY_SUP);
  if (!c) return '';
  const st = CT_ST[c.st];
  return '<a class="card ctcard" href="#supplier-contract">' + ic('doc', 24) + '<span class="t"><b>عقدك مع إيبلا شوب</b><small>' + esc(c.no) + ' · ' + st[0] + '</small></span>' + (c.st === 'draft' ? '<span class="badge bd-acc">بانتظار موافقتك</span>' : '') + ic('chev', 16, 2.2) + '</a>';
}
function vSupCt(){
  const c = ctOf(MY_SUP);
  if (!c) return {html:tb('عقدي', {sub:'مع إيبلا شوب'}) + '<div class="empty"><span class="big">' + ic('doc', 44) + '</span><h3>لا يوجد عقد بعد</h3><p>يجهّز صاحب إيبلا العقد أثناء الاتفاق، ثم يظهر هنا لتقرأه وتوافق عليه.</p></div>', bottom:supNav('supplier'), sup:true};
  if (c.st === 'draft') return vCtSign(MY_SUP, 'sup');
  const h = tb('عقدي', {sub:c.no + ' · ' + CT_ST[c.st][0]})
    + '<div class="pad" style="display:grid;gap:10px;margin-top:6px"><button type="button" class="btn" data-ct="pdf">' + ic('upload', 20) + 'حمّل العقد PDF أو شاركه</button>'
    + (c.st === 'approved' ? '<a class="btn wa" href="' + waLink((S.set && S.set.waO) || c.f.oWa, 'موافق على العقد رقم ' + c.no) + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'أرسل «موافق على العقد رقم ' + esc(c.no) + '»</a><p class="muted" style="font-size:12.5px;text-align:center">أرفق ملف PDF بالرسالة من رقمك المسجّل في العقد.</p>' : '') + '</div>'
    + '<div class="card" style="margin:10px 16px 0;padding:14px">' + ctHtml(c) + '</div><div style="height:24px"></div>';
  return {html:h, bottom:supNav('supplier'), sup:true};
}

/* ---------- الأوامر ---------- */
document.addEventListener('click', function(e){
  const t = e.target.closest('[data-ct]'); if (!t || t.disabled) return;
  const c = t.dataset.ct === 'pdfold' ? (S.contracts || []).find(function(x){ return x.no === t.dataset.no; }) : ctCur();
  if (!c) return;
  switch (t.dataset.ct){
    case 'model': c.f.model = t.dataset.v; c.items = ctItems(c.sup, c.f.model, +c.f.comm || 15); persist(); refresh(); break;
    case 'items': c.items = ctItems(c.sup, c.f.model, +c.f.comm || 15); persist(); refresh(); toast('حُدّثت قائمة المنتجات'); break;
    case 'preview': openSheet('العقد ' + c.no, ctHtml(c)); break;
    case 'handover': { const miss = ctMissing(c); if (miss.length){ toast('أكمل بيانات الطرفين أولًا (الأسماء والأرقام الوطنية وواتساب المورد)'); return; } go('admin-sign-' + c.sup); break; }
    case 'sigclear': { const cv = $('#sigPad'); if (cv){ cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); ctInk = false; } break; }
    case 'sign': {
      if (!$('#ctAgree') || !$('#ctAgree').checked){ toast('ضع علامة على «قرأت العقد وأوافق» أولًا'); return; }
      const sig = ctInk ? ctSigData() : '';
      if (!sig){ toast('وقّع بإصبعك في المساحة المخصصة'); return; }
      c.sig = sig; c.sigAt = Date.now(); c.st = 'signed'; ctLog(c, 'وافق المورد ووقّع' + (t.dataset.z === 'adm' ? ' (على هاتف إيبلا أثناء الاتفاق)' : ' (من لوحة المورد)')); persist();
      toast('سُجّلت موافقة المورد وتوقيعه');
      go(t.dataset.z === 'adm' ? 'admin-ct-' + c.sup : 'supplier-contract'); break;
    }
    case 'unsign': c.sig = ''; c.sigAt = 0; c.st = 'draft'; ctLog(c, 'أُعيد العقد للتعديل وأُلغيت موافقة المورد'); persist(); refresh(); break;
    case 'approve': c.okAt = Date.now(); c.st = 'approved'; c.hash = ctHash(c); ctLog(c, 'اعتمد صاحب إيبلا العقد وصدر ملف PDF'); persist(); refresh(); toast('اعتُمد العقد · حمّله وأرسله للمورد'); break;
    case 'waok': c.waAt = Date.now(); c.st = 'confirmed'; ctLog(c, 'وصل إقرار المورد عبر واتساب «موافق على العقد رقم ' + c.no + '»'); persist(); refresh(); toast('العقد ساري'); break;
    case 'annex': { const n = ctNew(c.sup, c); toast('أُنشئ ملحق تعديل ' + n.no); refresh(); break; }
    case 'pdf': case 'pdfold': ctSharePdf(c); break;
  }
});

/* ---------- PDF: صفحات A4 تُرسم على canvas (العربية تُشكَّل صحيحة) ثم تُجمع في ملف PDF ---------- */
const PG = {w:1240, h:1754, m:96};
function ctFonts(){ return Promise.all(['400', '700', '800'].map(function(w){ return document.fonts && document.fonts.load ? document.fonts.load(w + ' 24px SQA') : Promise.resolve(); })).catch(function(){}); }
function ctTokens(s){
  const out = []; let bold = false;
  String(s).split(/(\*\*)/).forEach(function(part){ if (part === '**'){ bold = !bold; return; } part.split(/\s+/).forEach(function(w){ if (w) out.push([w, bold]); }); });
  return out;
}
function ctLines(x, toks, width, size){
  const lines = []; let cur = [], cw = 0;
  const sp = (x.font = '400 ' + size + 'px SQA, SQL', x.measureText(' ').width);
  toks.forEach(function(t){
    x.font = (t[1] ? '800 ' : '400 ') + size + 'px SQA, SQL';
    const w = x.measureText(t[0]).width;
    if (cur.length && cw + sp + w > width){ lines.push(cur); cur = []; cw = 0; }
    cur.push([t[0], t[1], w]); cw += (cw ? sp : 0) + w;
  });
  if (cur.length) lines.push(cur);
  return {lines:lines, sp:sp};
}
function ctDrawLine(x, line, right, y, size, sp, color){
  let px = right;
  line.forEach(function(t){ x.font = (t[1] ? '800 ' : '400 ') + size + 'px SQA, SQL'; x.fillStyle = color || '#1C1917'; x.fillText(t[0], px, y); px -= t[2] + sp; });
}
function ctRender(c, qrCanvas){
  const pages = [];
  let cv, x, y, pageNo = 0;
  const R = PG.w - PG.m, W = PG.w - PG.m * 2, B = PG.h - PG.m - 30;
  const newPage = function(){
    cv = document.createElement('canvas'); cv.width = PG.w; cv.height = PG.h; x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, PG.w, PG.h); x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
    pageNo++; pages.push(cv);
    x.fillStyle = '#0E5A57'; x.fillRect(0, 0, PG.w, 14);
    x.font = '800 30px SQA, SQL'; x.fillStyle = '#1C1917'; x.fillText('إيبلا شوب · عقد توريد وبيع بالعمولة', R, PG.m - 10);
    x.textAlign = 'left'; x.direction = 'ltr'; x.font = '700 24px SQL, SQA'; x.fillStyle = '#57534E'; x.fillText(c.no + (c.v > 1 ? ' · v' + c.v : ''), PG.m, PG.m - 10); x.textAlign = 'right'; x.direction = 'rtl';
    x.strokeStyle = '#E7E5E4'; x.lineWidth = 2; x.beginPath(); x.moveTo(PG.m, PG.m + 8); x.lineTo(R, PG.m + 8); x.stroke();
    y = PG.m + 56;
  };
  const need = function(hh){ if (y + hh > B) newPage(); };
  const para = function(s, size, indent, color, gap){
    const L = ctLines(x, ctTokens(s), W - (indent || 0), size), lh = size * 1.75;
    L.lines.forEach(function(line){ need(lh); ctDrawLine(x, line, R - (indent || 0), y, size, L.sp, color); y += lh; });
    y += gap == null ? size * 0.5 : gap;
  };
  newPage();
  /* العنوان */
  x.font = '800 44px SQA, SQL'; x.fillStyle = '#1C1917'; x.fillText('عقد توريد وبيع بالعمولة', R, y + 10); y += 70;
  para('رقم العقد ' + c.no + (c.v > 1 ? ' (ملحق تعديل ' + c.v + ')' : '') + ' · فحصها شيخ الكار… ووصلت لباب الدار', 24, 0, '#57534E', 18);
  ctBlocks(c).forEach(function(b){
    if (b[0] === 'h'){ need(90); y += 14; x.font = '800 32px SQA, SQL'; x.fillStyle = '#0E5A57'; x.fillText(b[1], R, y + 6); y += 52; }
    else if (b[0] === 'p') para(b[1], 25);
    else if (b[0] === 'ol' || b[0] === 'ul'){
      b[1].forEach(function(item, i){
        const mark = b[0] === 'ol' ? (i + 1) + '.' : '•';
        const L = ctLines(x, ctTokens(item), W - 46, 25), lh = 25 * 1.75;
        L.lines.forEach(function(line, li){ need(lh); if (!li){ x.font = '700 25px SQA, SQL'; x.fillStyle = '#0E5A57'; x.fillText(mark, R, y); } ctDrawLine(x, line, R - 46, y, 25, L.sp); y += lh; });
        y += 6;
      });
      y += 8;
    }
    else if (b[0] === 't'){
      const n = b[1].length, cw = W / n, size = n > 4 ? 19 : 22, lh = size * 1.6;
      const drawRow = function(cells, head){
        const ls = cells.map(function(s){ return ctLines(x, ctTokens(head ? '**' + s + '**' : s), cw - 18, size); });
        const rh = Math.max.apply(null, ls.map(function(l){ return l.lines.length; })) * lh + 18;
        need(rh);
        if (head){ x.fillStyle = '#F5F2EE'; x.fillRect(PG.m, y, W, rh); }
        x.strokeStyle = '#D6D3D1'; x.lineWidth = 1.5; x.strokeRect(PG.m, y, W, rh);
        ls.forEach(function(l, i){
          const cr = R - i * cw; if (i) { x.beginPath(); x.moveTo(cr, y); x.lineTo(cr, y + rh); x.stroke(); }
          l.lines.forEach(function(line, li){ ctDrawLine(x, line, cr - 9, y + 9 + size + li * lh, size, l.sp); });
        });
        y += rh;
      };
      drawRow(b[1], true); b[2].forEach(function(r){ drawRow(r, false); }); y += 22;
    }
    else if (b[0] === 'img'){
      if (c.cashImg){ need(330); const im = c.cashImg, sc = Math.min(260 / im.width, 260 / im.height); x.drawImage(im, R - im.width * sc, y, im.width * sc, im.height * sc); x.font = '700 22px SQA, SQL'; x.fillStyle = '#57534E'; x.fillText(b[2], R - 280, y + 40); y += im.height * sc + 30; }
    }
    else if (b[0] === 'sig'){
      need(420);
      const bw = (W - 30) / 2, bh = 300, by = y;
      [['الطرف الأول (إيبلا شوب)', c.f.oName, 'اعتُمد من لوحة الإدارة', c.okAt, null], ['الطرف الثاني (المورد)', c.f.sName, '«أوافق» + توقيع بالإصبع', c.sigAt, c.sigImg]].forEach(function(s, i){
        const bx = R - bw - i * (bw + 30);
        x.strokeStyle = '#1C1917'; x.lineWidth = 2; x.strokeRect(bx, by, bw, bh);
        x.font = '700 22px SQA, SQL'; x.fillStyle = '#57534E'; x.fillText(s[0], bx + bw - 16, by + 38);
        x.font = '800 28px SQA, SQL'; x.fillStyle = '#1C1917'; x.fillText(s[1] || '—', bx + bw - 16, by + 80);
        if (s[4]){ const im = s[4], sc = Math.min((bw - 40) / im.width, 120 / im.height); x.drawImage(im, bx + (bw - im.width * sc) / 2, by + 96, im.width * sc, im.height * sc); }
        else if (!i){ x.font = '800 30px SQA, SQL'; x.fillStyle = '#0E5A57'; x.fillText('✓ معتمد', bx + bw - 16, by + 160); }
        x.font = '400 20px SQA, SQL'; x.fillStyle = '#57534E'; x.fillText(s[2], bx + bw - 16, by + bh - 50); x.fillText(ctWhen(s[3]), bx + bw - 16, by + bh - 20);
      });
      y = by + bh + 24;
      if (qrCanvas){
        need(230); const qy = y; x.drawImage(qrCanvas, PG.m, qy, 200, 200);
        const L = ctLines(x, ctTokens('**للتحقق:** امسح الرمز، ويجب أن يطابق رقم العقد ' + c.no + ' والرمز #' + ctHash(c) + '. أي تعديل على الملف يُبطل المطابقة.'), W - 240, 21);
        L.lines.forEach(function(line, li){ ctDrawLine(x, line, R, qy + 40 + li * 36, 21, L.sp, '#57534E'); });
        y = qy + 220;
      }
    }
  });
  /* أرقام الصفحات */
  pages.forEach(function(p, i){ const g = p.getContext('2d'); g.direction = 'rtl'; g.textAlign = 'center'; g.font = '400 20px SQA, SQL'; g.fillStyle = '#9A9AA0'; g.fillText('صفحة ' + (i + 1) + ' من ' + pages.length + ' · ' + c.no + ' · #' + ctHash(c), PG.w / 2, PG.h - 40); });
  return pages;
}
function b64bytes(b64){ const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function pdfFromJpegs(jpegs, w, h){
  /* PDF بسيط: صفحة لكل صورة JPEG بحجم A4 (595×842 نقطة) */
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = function(x){ const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = function(n, body){ offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const N = jpegs.length, kids = [];
  for (let i = 0; i < N; i++) kids.push((3 + i * 3) + ' 0 R');
  obj(1, function(){ push('<< /Type /Catalog /Pages 2 0 R >>'); });
  obj(2, function(){ push('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>'); });
  jpegs.forEach(function(j, i){
    const p = 3 + i * 3, im = p + 1, ct = p + 2, cs = 'q 595 0 0 842 0 0 cm /Im' + i + ' Do Q';
    obj(p, function(){ push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im' + i + ' ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>'); });
    obj(im, function(){ push('<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>\nstream\n'); push(j); push('\nendstream'); });
    obj(ct, function(){ push('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'); });
  });
  const total = 3 + N * 3, xref = len;
  let t = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (let i = 1; i < total; i++) t += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  push(t + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
  const out = new Uint8Array(len); let o = 0; parts.forEach(function(b){ out.set(b, o); o += b.length; });
  return out;
}
function bytesB64(u){ let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function ctBuildPdf(c){
  return ctFonts().then(function(){
    return new Promise(function(res){
      const img = new Image();
      img.onload = function(){ res(img); }; img.onerror = function(){ res(null); };
      if (c.sig) img.src = c.sig; else res(null);
    });
  }).then(function(sigImg){
    c.sigImg = sigImg;
    return new Promise(function(res){ if (!c.f.sCashQr) return res(); const q = new Image(); q.onload = function(){ c.cashImg = q; res(); }; q.onerror = function(){ res(); }; q.src = c.f.sCashQr; });
  }).then(function(){
    const q = document.createElement('div');
    try { new QRCode(q, {text:ctQrText(c), width:400, height:400, colorDark:'#0B1F1E', colorLight:'#ffffff', correctLevel:QRCode.CorrectLevel.M}); } catch (e) {}
    const qc = q.querySelector('canvas');
    const pages = ctRender(c, qc);
    delete c.sigImg; delete c.cashImg;
    const jpegs = pages.map(function(p){ return b64bytes(p.toDataURL('image/jpeg', 0.82).split(',')[1]); });
    return pdfFromJpegs(jpegs, PG.w, PG.h);
  });
}
function ctSharePdf(c){
  toast('يجهّز ملف PDF…');
  ctBuildPdf(c).then(function(bytes){
    const name = 'EblaShop-' + c.no + (c.v > 1 ? '-v' + c.v : '') + '.pdf';
    const P = window.Capacitor && window.Capacitor.Plugins, FS = P && P.Filesystem, SH = P && P.Share;
    if (FS && SH && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()){
      FS.writeFile({path:name, data:bytesB64(bytes), directory:'CACHE'}).then(function(r){
        return SH.share({title:'عقد ' + c.no, text:'عقد إيبلا شوب رقم ' + c.no, files:[r.uri], dialogTitle:'شارك العقد'});
      }).then(function(){ toast('اختر واتساب لإرسال العقد'); }).catch(function(e){ if (!/cancel/i.test(String(e && e.message))) toast('تعذّرت المشاركة: ' + (e && e.message || '')); });
      return;
    }
    const url = URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 30000);
    toast('حُمّل ملف ' + name);
  }).catch(function(e){ toast('تعذّر إنشاء الملف'); console.error(e); });
}
