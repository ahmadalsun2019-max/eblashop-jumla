/* ---------- supplier mode (internal code M014, never shown to customers) ---------- */

const COMM = 0.15;
/* عمولة المورد: يحددها المالك لكل مورد من الإعدادات (الافتراضي 15%). المورد يرى عمولته وحده */
function commOf(sup){
  const st = S.set || {}, mine = SERVER && typeof role === 'function' && role() === 'supplier';
  const v = mine ? Number(st.myComm) : (st.supComm && st.supComm[sup] !== undefined ? Number(st.supComm[sup]) : NaN);
  return v >= 0 && v <= 90 ? v / 100 : COMM;
}
function commPct(sup){ return Math.round(commOf(sup) * 1000) / 10; }
/* ---- العمولة حسب الصنف (قرار 9 كانون الأول) وطريقتا البيع لكل منتج (قرار 17 كانون الأول 2026) ----
   1) عمولة: نسبة من سعر البيع. النسبة = ما اتُّفق عليه مع المورد إن حُدِّد له رقم خاص، وإلا نسبة صنف المنتج.
   2) زيادة على السعر (p.sm = 'markup'): للمورد سعره p.sc كاملًا، وربح إيبلا شوب هو الفرق. */
const CAT_COMM_DEF = {phone:8, laptop:8, tv:10, speaker:10, cctv:10, bulb:10, flame:10, pot:15, bucket:15, lipstick:15, perfume:15, scissors:15, teddy:15, shirt:20, shoe:20, bag:20};
function catCommPct(cat){ const m = (S.set && S.set.catComm) || {}, v = Number(m[cat]); return m[cat] !== undefined && m[cat] !== '' && v >= 0 && v <= 90 ? v : (CAT_COMM_DEF[cat] !== undefined ? CAT_COMM_DEF[cat] : 15); }
function supHasComm(sup){ const st = S.set || {}; if (SERVER && typeof role === 'function' && role() === 'supplier') return st.myComm !== undefined && st.myComm !== null; return !!(st.supComm && st.supComm[sup] !== undefined); }
function prodCommPct(p){ return p && supHasComm(p.sup) ? commPct(p.sup) : catCommPct(p ? p.cat : ''); }
function isMarkup(p){ return !!(p && p.sm === 'markup' && Number(p.sc) > 0); }
/* عمولة إيبلا شوب من سطر مبيع (ليرة): sale مجموع السطر و q العدد */
function lineComm(p, sale, q){
  if (isMarkup(p)) return Math.max(0, sale - syp(Number(p.sc)) * q);
  return sale * prodCommPct(p) / 100;
}
function linesComm(arr){ return Math.round(arr.reduce(function(s, l){ return s + lineComm(l.p, l.sale, l.q); }, 0) / 10) * 10; }

const SUP_SALES = EMPTY ? [] : [['tee', 6, 1], ['hoodie', 2, 2], ['sneaker', 1, 2], ['jeans', 2, 5], ['tee', 3, 6], ['henley', 2, 8], ['hoodie', 1, 9]];
function supLines(){
  const now = new Date();
  /* في المتجر الحقيقي: كل قطعة للمورد في طلب مُسلَّم، ناقصًا ما أُعيد منها. جاهزة للتسوية بعد 3 أيام من التسليم */
  if (SERVER){
    const out = [];
    S.orders.forEach(function(o){
      if (o.status !== 'done' || !o.delivered) return;
      o.items.forEach(function(it){
        const p = PMAP[it.id]; if (!p || (p.sup && p.sup !== MY_SUP)) return;
        const q = it.q - (it.rq || 0); if (q < 1) return;
        const days = Math.floor((Date.now() - o.delivered) / 86400000);
        out.push({d:new Date(o.delivered), p:p, q:q, sale:it.ps * q, days:days, ready:days >= 3});
      });
    });
    return out.sort(function(a, b){ return b.d - a.d; });
  }
  return SUP_SALES.map(function(s){ const p = PMAP[s[0]], d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - s[2]); return {d:d, p:p, q:s[1], sale:pS(p) * s[1], days:s[2], ready:s[2] > 3}; });
}
function supPending(){
  const map = {};
  (EMPTY ? [] : [['tee', 0, 'M', 3], ['jeans', 0, '32', 1]]).forEach(function(x){ const k = x[0] + '|' + x[1] + '|' + x[2]; map[k] = {id:x[0], ci:x[1], sz:x[2], q:x[3], k:k}; });
  S.orders.forEach(function(o){ if (['new', 'prep'].indexOf(o.status) < 0) return; o.items.forEach(function(it){ if (PMAP[it.id].sup !== MY_SUP) return; const k = it.id + '|' + it.ci + '|' + it.sz; if (map[k]) map[k].q += it.q; else map[k] = {id:it.id, ci:it.ci, sz:it.sz, q:it.q, k:k, fresh:1}; }); });
  return Object.keys(map).map(function(k){ return map[k]; });
}
function vSup0(){
  const lines = supLines(), ready = lines.filter(function(l){ return l.ready; }), wait = lines.filter(function(l){ return !l.ready; });
  const net = function(arr){ const sale = arr.reduce(function(s, l){ return s + l.sale; }, 0); return sale - linesComm(arr); };
  const rs = net(ready), ws = net(wait);
  const pend = supPending(), pq = pend.reduce(function(s, x){ return s + x.q; }, 0), hr = new Date().getHours();
  let h = tb('لوحة المورد', {sub:'خاصة بك · لا تظهر للزبائن'})
    + '<div class="sup-hd"><small>' + (hr < 12 ? 'صباح الخير' : 'مساء الخير') + ' · ' + (EMPTY ? esc(SUPS[MY_SUP] || '') : 'مورد رقم 014') + '</small><b>جهّز البضاعة أنت، والباقي علينا</b><p>إيبلا شوب تصوّر وتبيع وتوصل وتتابع ما بعد البيع، ولا نُظهر اسمك للزبون في هذه المرحلة.</p></div>'
    + '<div class="kpis"><div><b>' + money(rs) + '</b><span>صافي جاهز للتسوية</span></div><div><b>' + money(ws) + '</b><span>صافي في فترة الإرجاع</span></div><div><b>' + pq + '</b><span>قطعة للتجهيز</span></div></div>'
    + '<div class="sec"><h3>جهّز للاستلام</h3><span class="muted" style="font-size:13px;font-weight:700">نمرّ عليك غدًا صباحًا</span></div><div class="pick card">'
    + pend.map(function(x){ const p = PMAP[x.id], on = !!S.ready[x.k]; return '<div class="it"><img src="' + imgSrc(p, x.ci) + '" alt=""><div class="t"><b>' + esc(p.n) + '</b><span><span class="sku">' + p.sku + '</span> · ' + (varText(p, x.ci, x.sz) || 'بدون مواصفات') + ' · ' + nq(x.q, F.piece) + (x.fresh ? ' · <b style="display:inline;color:var(--grn)">طلب جديد</b>' : '') + '</span></div><button class="ck' + (on ? ' on' : '') + '" data-act="ready" data-k="' + esc(x.k) + '" aria-pressed="' + on + '" aria-label="جاهز"><span>' + (on ? ic('check', 16, 3) : '') + '</span></button></div>'; }).join('') + (pend.length ? '' : '<p class="pickempty">لا توجد قطع للتجهيز الآن</p>') + '</div>'
    + '<div class="sec"><h3>الأكثر طلباً منك</h3><a href="#supplier-stock">كل منتجاتك' + ic('chev', 16, 2.4) + '</a></div><div class="pick card">'
    + (EMPTY ? PRODUCTS.filter(function(p){ return p.sup === MY_SUP; }).slice(0, 3).map(function(p){ return p.id; }) : ['tee', 'hoodie', 'sneaker']).map(function(id){ const p = PMAP[id], on = !oos(id); return '<div class="it"><img src="' + imgSrc(p) + '" alt=""><div class="t"><b>' + esc(p.n) + '</b><span>' + (on ? 'متوفر' : 'نفد') + ' · ' + money(pS(p)) + '</span></div><button class="switch' + (on ? ' on' : '') + '" data-act="stock" data-id="' + id + '" role="switch" aria-checked="' + on + '" aria-label="توفر ' + esc(p.n) + '"></button></div>'; }).join('') + (EMPTY && !PRODUCTS.some(function(p){ return p.sup === MY_SUP; }) ? '<p class="pickempty">لم تُضف منتجات لهذا المورد بعد</p>' : '') + '</div>'
    + '<div class="fsec card"><h3>' + ic('shield', 20) + 'كيف نعمل معًا</h3><ul class="cond">'
    + '<li>' + ic('check', 18, 2.6) + '<span>نصوّر بضاعتك وننشرها، ولكل منتج رمز داخلي يدل عليك.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span>عند طلب أي منتج، يصلك إشعار ونمرّ لاستلامه.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span>نحاسبك على القطع التي مرّ عليها 3 أيام دون إرجاع.</span></li>'
    + '<li>' + ic('check', 18, 2.6) + '<span>إذا نفدت قطعة، أوقفها من «منتجاتي» فيتوقف طلبها فورًا.</span></li></ul></div>'
    + supCtCard()
    + '<div class="p2"><b>' + ic('store', 20) + 'في المرحلة الثانية: صفحة باسمك</b><p>ستتمكن من فتح صفحة لمتجرك على إيبلا شوب وإدارتها بنفسك، باسمك وبضاعتك.</p></div><div style="height:20px"></div>';
  return {html:h, bottom:supNav('supplier'), sup:true};
}
function szToggles(p){
  if (!p.sizes || !p.sizes.length || S.stock[p.id] === false) return '';
  return '<div class="szt" role="group" aria-label="توفر المقاسات">' + p.sizes.map(function(z){ const off = oosSz(p.id, z); return '<button type="button" class="' + (off ? 'off' : '') + '" data-act="stockSz" data-id="' + p.id + '" data-sz="' + esc(z) + '" aria-pressed="' + !off + '" aria-label="المقاس ' + esc(z) + (off ? ' نفد' : ' متوفر') + '">' + esc(z) + '</button>'; }).join('') + '</div>';
}
function stockRows(){
  const q = norm(S.stockQ.trim());
  const items = PRODUCTS.filter(function(p){ return p.sup === MY_SUP && (!q || norm(p.n + ' ' + (p.kw || '')).indexOf(q) > -1); });
  if (!items.length) return '<p class="pad muted" style="padding:16px">لا يوجد منتج بهذا الاسم</p>';
  return items.map(function(p){ const on = !oos(p.id); return '<div class="it"><img src="' + imgSrc(p) + '" alt=""><div class="t"><b>' + esc(p.n) + '</b><span><span class="sku">' + p.sku + '</span> · ' + money(pS(p)) + ' · ' + (on ? 'متوفر' : '<b style="display:inline;color:var(--red)">نفد</b>') + '</span>' + szToggles(p) + '</div><button class="switch' + (on ? ' on' : '') + '" data-act="stock" data-id="' + p.id + '" role="switch" aria-checked="' + on + '" aria-label="توفر ' + esc(p.n) + '"></button></div>'; }).join('');
}
function vStock0(){
  const mineP = PRODUCTS.filter(function(p){ return p.sup === MY_SUP; }), off = mineP.filter(function(p){ return oos(p.id); }).length;
  const h = tb('منتجاتك على إيبلا شوب', {sub:nq(mineP.length, F.prod) + ' · نفد: ' + off})
    + '<div class="pad"><label class="sr" for="stQ">ابحث بمنتجاتك</label><input id="stQ" type="search" placeholder="ابحث بمنتجاتك..." value="' + esc(S.stockQ) + '" autocomplete="off"></div>'
    + '<p class="pnote" style="justify-content:flex-start;text-align:start">' + ic('info', 16) + 'عندما تنفد قطعة أوقفها من هنا، فيتوقف طلبها فورًا. نفد مقاس واحد؟ اضغط عليه وحده ويبقى الباقي متاحًا.</p>'
    + '<div class="pick card" id="stList">' + stockRows() + '</div><div style="height:20px"></div>';
  return {html:h, bottom:supNav('supplier-stock'), sup:true};
}
function vStatement(){
  const lines = supLines(), ready = lines.filter(function(l){ return l.ready; });
  const sale = ready.reduce(function(s, l){ return s + l.sale; }, 0), comm = linesComm(ready), net = sale - comm;
  const row1 = function(l){ return '<tr><td>' + DAYS[l.d.getDay()] + ' ' + l.d.getDate() + '/' + (l.d.getMonth() + 1) + '</td><td>' + esc(l.p.n) + '</td><td class="n">' + l.q + '</td><td class="n">' + money(l.sale) + '</td></tr>'; };
  const wait = lines.filter(function(l){ return !l.ready; });
  const h = tb('الكشف', {sub:'القطع التي مرّ عليها 3 أيام دون إرجاع'})
    + '<div class="kpis"><div><b>' + money(sale) + '</b><span>المبيعات</span></div><div><b>' + money(comm) + '</b><span>عمولة إيبلا شوب</span></div><div><b style="color:var(--grn)">' + money(net) + '</b><span>الصافي لك</span></div></div>'
    + '<p class="pnote" style="margin-top:8px">«الصافي» هو المبلغ بعد العمولة، وهو نفسه في الصفحة الرئيسية للمورد.</p><div class="sec"><h3>جاهز للتسوية</h3></div><div class="tbl card"><table><thead><tr><th>التسليم</th><th>المنتج</th><th class="n">العدد</th><th class="n">المبلغ</th></tr></thead><tbody>'
    + ready.map(row1).join('') + '</tbody><tfoot><tr><td colspan="3">الصافي بعد العمولة</td><td class="n">' + money(net) + '</td></tr></tfoot></table></div>'
    + '<div class="sec"><h3>في فترة الإرجاع</h3><span class="muted" style="font-size:13px;font-weight:700">تُضاف بعد 3 أيام</span></div><div class="tbl card"><table><tbody>' + wait.map(row1).join('') + '</tbody></table></div>'
    + '<div class="pad" style="margin-top:12px"><button class="btn line" style="width:100%" data-act="copyStmt">' + ic('doc', 20) + 'انسخ الكشف كنص</button></div>'
    + (SERVER ? '' : '<p class="pnote">العمولة حسب صنف المنتج (قابلة للتفاوض)، والأرقام تجريبية.</p>') + '<div style="height:20px"></div>';
  return {html:h, bottom:supNav('statement'), sup:true};
}

/* ---------- admin ---------- */
function cnt(st){ return S.orders.filter(function(o){ return o.status === st; }).length; }
function vAdmin(){
  const way = S.orders.filter(function(o){ return o.status === 'way'; }), coll = way.reduce(function(s, o){ return s + toCollect(o); }, 0);
  const hr = new Date().getHours(), newReq = S.reqs.length + S.fb.length;
  let h = tb('لوحة الإدارة', {sub:SERVER && role() !== 'owner' ? 'حساب موظف · ' + esc((S.me && S.me.name) || '') : 'صلاحية كاملة · المالك'})
    + '<div class="adm-hd"><small>سعر الصرف اليوم: 1 دولار = ' + fmtN(RATE) + ' ل.س</small><b>' + (hr < 12 ? 'صباح الخير' : 'مساء الخير') + '، هذه مهام اليوم</b><p>يصلك إشعار على تلغرام بكل طلب جديد، وكل شيء يُسجَّل هنا.</p></div>'
    + '<div class="kpi4"><a href="#admin-orders" data-act="aoF" data-v="new"><b>' + cnt('new') + '</b><span>طلبات جديدة</span></a>'
    + '<a href="#admin-orders" data-act="aoF" data-v="dep"' + (cnt('dep') ? ' class="hot"' : '') + '><b>' + cnt('dep') + '</b><span>بانتظار التأكيد</span></a>'
    + '<a href="#admin-delivery"><b>' + way.length + '</b><span>عند شركة الشحن</span></a>'
    + '<a href="#admin-delivery"><b style="font-size:19px">' + money(coll) + '</b><span>تحصّله شركة الشحن</span></a></div>'
    + '<div class="sec"><h3>أدوات سريعة</h3></div><div class="tiles">'
    + '<a href="#ap-new">' + ic('plus', 24) + 'منتج جديد<small>صوّر القطعة، ونقص الخلفية ونساعدك في التفاصيل</small></a>'
    + '<a href="#admin-picking">' + ic('list', 24) + 'قائمة التجهيز<small>كل منتج مع رمز مورده</small></a>'
    + '<a href="#admin-delivery">' + ic('truck', 24) + 'الشحنات<small>رقم الشحنة وتسجيل الوصول</small></a>'
    + '<a href="#admin-inbox">' + ic('chat', 24) + 'الرسائل والتقييمات<small>' + nq(newReq, F.msg) + ' · الإرجاع: ' + S.returns.length + '</small></a>'
    + '<a href="#admin-cash">' + ic('wallet', 24) + 'في ذمة شركة الشحن<small>مبالغ محصّلة لم تصلنا حوالتها بعد</small></a>'
    + '<a href="#admin-reports">' + ic('chart', 24) + 'تقارير المالك<small>الربح التقديري، والمرتجعات، وما يبحث عنه الزبائن</small></a>'
    + '<a href="#admin-contracts">' + ic('doc', 24) + 'عقود الموردين<small>تعبئة وموافقة إلكترونية وملف PDF</small></a>'
    + '<a href="#admin-home">' + ic('home', 24) + 'الواجهة الرئيسية<small>العروض والمنتجات المميزة وصور الأقسام</small></a>' + admMore() + '</div>'
    + '<div class="sec"><h3>' + ic('send', 20) + 'إشعارات تلغرام</h3><span class="muted" style="font-size:12.5px;font-weight:700">' + (SERVER ? 'آخر ما أُرسل' : 'محاكاة') + '</span></div><div class="tgl card">'
    + S.tg.slice(0, 6).map(function(m){ return '<div>' + ic('send', 16) + '<span style="flex:1">' + esc(m.t) + '<small>' + ago(m.at) + '</small></span></div>'; }).join('') + '</div>'
    + '<div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin'), adm:true};
}
const AO_F = [['act', 'النشطة'], ['new', 'جديدة'], ['dep', 'بانتظار التأكيد'], ['prep', 'مجهّزة'], ['way', 'عند الشحن'], ['done', 'الأرشيف'], ['cancel', 'ملغاة']];
function vAOrders(){
  const f = S.aoF, list = S.orders.filter(function(o){ return f === 'act' ? ['dep', 'new', 'prep', 'way'].indexOf(o.status) > -1 : o.status === f; }).sort(function(a, b){ return b.placed - a.placed; });
  let h = tb('الطلبات', {sub:nq(S.orders.length, F.order)})
    + '<div class="snap chips" aria-label="فلترة الطلبات">' + AO_F.map(function(x){ const n = x[0] === 'act' ? S.orders.filter(function(o){ return ['dep', 'new', 'prep', 'way'].indexOf(o.status) > -1; }).length : cnt(x[0]); return '<button class="chip' + (f === x[0] ? ' on' : '') + '" data-act="aoF" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + ' (' + n + ')</button>'; }).join('') + '</div>';
  h += list.length ? list.map(function(o){
    return '<a class="aoc card" href="#ao-' + o.no + '"><div class="h"><b dir="ltr">' + o.no + '</b>' + statusChip(o) + '</div>'
      + '<div class="m2"><span>' + esc(o.name) + ' · ' + areaName(o.area) + '</span><span>' + ago(o.placed) + '</span></div>'
      + '<div class="m2"><span>' + nq(itemsN(o), F.piece) + ' · ' + (o.pay === 'sham' ? 'شام كاش' : 'عند الاستلام') + (o.trk ? ' · <span dir="ltr">' + esc(o.trk) + '</span>' : o.status === 'way' ? ' · <b style="color:var(--red)">بلا رقم شحنة</b>' : '') + '</span><span style="color:var(--ink)">' + money(o.total) + '</span></div></a>';
  }).join('') : '<div class="empty"><span class="big">' + ic('box', 44) + '</span><h3>لا توجد طلبات هنا</h3></div>';
  return {html:h + '<div style="height:20px"></div>', bottom:admNav('admin-orders'), adm:true};
}
function vAO0(no){
  const o = findOrder(no); if (!o) return vAOrders();
  const a = areaById(o.area), nx = nextStatus(o), closed = o.status === 'done' || o.status === 'cancel';
  let h = tb('طلب ' + ltr(o.no), {sub:statusLabel(o) + ' · ' + ago(o.placed)})
    + '<div class="kv card"><div>' + ic('user', 22) + '<div class="t"><span class="k">الزبون</span><b>' + esc(o.name) + '</b> · ' + ltr(o.phone) + '<br>' + custFlag(o.phone) + '</div><a class="ib" href="' + waLink(o.phone, 'مرحبًا ' + o.name + '، معك إيبلا شوب بخصوص طلبك ' + o.no) + '" target="_blank" rel="noopener" aria-label="واتساب الزبون" style="color:var(--wa)">' + ic('wa', 20) + '</a></div>'
    + '<div>' + ic('pin', 22) + '<div class="t"><span class="k">العنوان</span>' + esc(areaNameOf(o)) + (o.addr ? ' · ' + esc(o.addr) : '') + '</div></div>'
    + (isAbroad(o) ? '<div class="hint2" style="margin:8px 0">' + ic('wa', 18) + '<span><b>زبون خارج سوريا.</b> لا أجرة شحن في الطلب. اتفق معه على طريقة الدفع والشحن عبر واتساب، ثم اضغط «أكّد الزبون، ابدأ التجهيز».</span></div>' : '')
    + (o.note ? '<div>' + ic('chat', 22) + '<div class="t"><span class="k">ملاحظة الزبون</span>' + esc(o.note) + '</div></div>' : '')
    + '<div>' + ic('wallet', 22) + '<div class="t"><span class="k">الدفع</span>' + payName(o) + '</div></div>'
    + '<div>' + ic('cash', 22) + '<div class="t"><span class="k">سعر الصرف يوم الطلب</span>1 دولار = ' + fmtN(o.rate || RATE) + ' ل.س</div></div>'
    + (o.fails && o.fails.length ? '<div>' + ic('info', 22) + '<div class="t"><span class="k">ملاحظات شركة الشحن</span>' + o.fails.map(function(f){ return esc(f.r) + ' · ' + ago(f.at); }).join('<br>') + '</div></div>' : '') + '</div>';
  if (o.status === 'dep' && !o.dep){
    /* الطلب الكبير: بلا عربون، يكفي أن يؤكده الزبون على واتساب قبل التجهيز */
    h += '<div class="fsec card"><h3>' + ic('wa', 20) + 'بانتظار تأكيد الزبون على واتساب</h3><p class="muted" style="font-size:13.5px">الطلب يزيد على ' + moneyT(syp(bigUsd())) + '. لا نجهّزه قبل أن يؤكده الزبون على واتساب. لا يُطلب منه أي مبلغ مسبق.</p>'
      + '<div style="display:grid;gap:8px;margin-top:10px"><button class="btn" data-act="aoDepOk" data-no="' + o.no + '">' + ic('check', 20, 2.4) + 'أكّد الزبون، ابدأ التجهيز</button>'
      + '<a class="btn line" href="' + waLink(o.phone, 'مرحبًا ' + o.name + '، معك إيبلا شوب. وصلنا طلبك ' + o.no + ' بقيمة ' + moneyT(o.total) + '، والدفع عند الاستلام. هل تؤكد الطلب لنبدأ تجهيزه؟') + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'اطلب التأكيد على واتساب</a></div></div>';
  }
  if (o.status === 'dep' && o.dep){
    h += '<div class="fsec card"><h3>' + ic('wallet', 20) + 'تأكيد ' + (o.depFull ? 'التحويل' : 'الدفعة المسبقة') + ' عبر شام كاش · ' + moneyT(o.dep) + '</h3>'
      + (o.shot ? '<img src="' + esc(o.shot) + '" alt="إشعار التحويل" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;background:var(--soft)">' : o.depShot ? '<div class="hint2" style="margin:0">' + ic('doc', 18) + '<span>رفع الزبون إشعار التحويل (مثال). تحقق من حساب شام كاش قبل التأكيد.</span></div>' : '<div class="hint2" style="margin:0">' + ic('info', 18) + '<span>لم يرفع الزبون الإشعار بعد.</span></div>')
      + '<div class="hint2" style="margin:10px 0 0">' + ic('key', 18) + '<span>' + (o.txn ? 'آخر 4 أرقام من رقم العملية: <b dir="ltr">' + esc(o.txn) + '</b> · قارنها مع كشف حساب شام كاش.' : 'لم يكتب الزبون رقم العملية بعد.') + '</span></div>'
      + '<div style="display:grid;gap:8px;margin-top:10px"><button class="btn" data-act="aoDepOk" data-no="' + o.no + '">' + ic('check', 20, 2.4) + 'وصل المبلغ، أكّد وابدأ التجهيز</button>'
      + '<a class="btn line" href="' + waLink(o.phone, 'مرحبًا ' + o.name + '، طلبك ' + o.no + ' بانتظار تحويل ' + moneyT(o.dep) + ' إلى حساب إيبلا شوب عبر شام كاش. بعد التحويل أرسل لنا صورة الإشعار.') + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'ذكّر الزبون على واتساب</a></div></div>';
  }
  h += '<div class="sec"><h3>القطع (' + itemsN(o) + ')</h3><span class="muted" style="font-size:12.5px;font-weight:700">الرمز الداخلي · المورد</span></div>' + o.items.map(function(it){
    const p = PMAP[it.id];
    return '<div class="ci card"><span class="th"><img src="' + imgSrc(p, it.ci) + '" alt=""></span><div class="t"><b>' + esc(p.n) + '</b><small>' + (varText(p, it.ci, it.sz) || '&nbsp;') + '</small><small><span class="sku">' + p.sku + '</span> · ' + (SUPS[p.sup] || p.sup) + '</small><div class="ft"><span class="muted" style="font-weight:700">' + it.q + ' × ' + fmtN(it.ps) + '</span>' + money(it.ps * it.q) + '</div></div></div>';
  }).join('');
  h += '<div class="totals card">' + (o.off ? '<div><span>المجموع</span>' + money(o.sub) + '</div><div><span>الخصم (على حساب إيبلا شوب)</span><span style="color:var(--grn)">' + money(o.off) + '</span></div>' : '') + '<div class="gt"><span>الإجمالي</span>' + money(o.total) + '</div>'
    + (o.dep ? '<div><span>' + (o.depFull ? 'التحويل' : 'دفعة مسبقة') + ' عبر شام كاش' + (o.depOk ? '' : ' (بانتظار التأكيد)') + '</span>' + money(o.dep) + '</div>' : '')
    + (o.status !== 'cancel' ? '<div><span>' + (o.status === 'done' ? 'حصّلته شركة الشحن عند الاستلام' : 'تحصّله شركة الشحن عند الاستلام') + '</span><b>' + money(toCollect(o)) + '</b></div>' : '') + '</div>';
  if (o.status === 'done' && o.payRec) h += '<div class="kv card"><div>' + ic('check', 22) + '<div class="t"><span class="k">وصل ' + stamp(o.delivered) + '</span>' + payRecText(o) + '</div></div></div>';
  h += '<div class="pad" style="display:grid;gap:10px;margin-top:14px">';
  if (nx === 'prep') h += '<button class="btn" data-act="aoNext" data-no="' + o.no + '">' + ic('box', 20) + 'جهّزنا الطلب (فحص وتغليف)</button>';
  else if (nx === 'way') h += '<button class="btn" data-act="aoNext" data-no="' + o.no + '">' + ic('truck', 20) + 'سلّمناه لشركة الشحن</button><p class="muted" style="font-size:12.5px;margin:-4px 0 0;text-align:center">بعدها اكتب رقم الشحنة في بطاقة «تتبع الشحنة» ليظهر للزبون.</p>';
  else if (nx === 'done') h += '<a class="btn" href="#admin-delivery">' + ic('truck', 20) + 'سجّل وصول الشحنة</a>';
  h += '<button class="btn line" data-act="invoice" data-no="' + o.no + '">' + ic('print', 20) + 'الفاتورة ورمز QR للطباعة</button>';
  if (!closed) h += '<a class="btn line" href="' + waLink(o.phone, 'مرحبًا ' + o.name + '، معك إيبلا شوب. طلبك ' + o.no + ' يصلك ' + etaText(o.placed, o.area) + '.' + (o.trk ? ' رقم الشحنة: ' + o.trk + ' مع ' + shipCoName(o) + '.' : '') + ' الدفع عند الاستلام: ' + moneyT(toCollect(o)) + '.') + '" target="_blank" rel="noopener">' + ic('wa', 20) + (o.trk ? 'أرسل رقم الشحنة للزبون' : 'أرسل موعد الوصول للزبون') + '</a>'
    + '<button class="btn line" style="color:var(--red)" data-act="aoCancel" data-id="' + o.no + '">إلغاء من قِبلنا</button>';
  h += '</div><div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin-orders'), adm:true};
}
const PAY_M = {cash:'نقدًا', sham:'شام كاش', card:'بطاقة إيبلا شوب'};
function payRecText(o){
  const r = o.payRec || {};
  if (!toCollect(o) && !r.m) return 'مدفوع مسبقًا عبر شام كاش';
  return (PAY_M[r.m] || '') + (r.m === 'cash' && r.amt ? ' · ' + esc(r.amt) + ' ' + esc(r.cur || '') : '') + (r.by === 'ship' && r.m === 'cash' ? ' · ' + (r.handed ? 'وصلت حوالة شركة الشحن' : 'بانتظار حوالة شركة الشحن') : '') + (r.short ? ' · <b style="color:var(--red)">ناقص ' + moneyT(r.short) + '</b>' + (r.note ? ' (' + esc(r.note) + ')' : '') : '');
}
/* ---------- الشحنات: كل التوصيل مع شركة شحن. لا مندوب ولا رمز استلام ---------- */
function dlvCard(o){
  const rem = toCollect(o), a = areaById(o.area), fails = o.fails || [];
  const msg = 'مرحبًا ' + o.name + '، معك إيبلا شوب. طلبك ' + o.no + ' عند ' + shipCoName(o) + (o.trk ? '، رقم الشحنة ' + o.trk : '') + '، ويصلك ' + etaText(o.placed, o.area) + '. الدفع عند الاستلام: ' + moneyT(rem) + '.';
  return '<div class="dlv card" id="dl-' + o.no + '"><div class="h"><a href="#ao-' + o.no + '" style="color:inherit"><b dir="ltr">' + o.no + '</b></a><span class="badge bd-p">' + (a ? a.n : '') + '</span></div>'
    + '<div class="who"><b>' + esc(o.name) + '</b> · ' + ltr(o.phone) + '<br>' + esc(o.addr || '') + '<br>' + custFlag(o.phone) + '</div>'
    + (fails.length ? '<div class="flag bad" style="margin-top:6px">' + ic('info', 14, 2.4) + 'ملاحظة من شركة الشحن (' + fails.length + '): ' + esc(fails[fails.length - 1].r) + '</div>' : '')
    + '<div class="muted" style="font-size:13px;font-weight:700;margin-top:6px">' + o.items.map(function(it){ return esc(PMAP[it.id].n) + ' × ' + it.q; }).join('، ') + '</div>'
    + '<div class="fld" data-w="trk" style="margin-top:10px"><label for="k-' + o.no + '">رقم الشحنة</label><div style="display:flex;gap:8px"><input id="k-' + o.no + '" data-f="trk" type="text" dir="ltr" maxlength="40" autocomplete="off" placeholder="من وصل شركة الشحن" value="' + esc(o.trk || '') + '" style="flex:1;min-width:0"><button type="button" class="btn sm line" data-act="dlvTrk" data-no="' + o.no + '">حفظ</button></div>'
    + '<div class="hint">' + (o.trk ? 'يظهر للزبون في صفحة طلبه' + (o.trkSt ? ' · آخر حالة: ' + esc(o.trkSt) : '') : 'اكتبه ليتتبّع الزبون شحنته من صفحة طلبه') + '</div></div>'
    + '<div class="dbtns"><a class="btn sm line" href="tel:' + esc(digits(o.phone)) + '">' + ic('phone', 18) + 'اتصال</a><a class="btn sm line" style="color:var(--wa)" href="' + waLink(o.phone, msg) + '" target="_blank" rel="noopener">' + ic('wa', 18) + 'أرسل للزبون</a></div>'
    + '<div class="amt"><span>' + (rem ? 'تحصّله شركة الشحن' : 'مدفوع مسبقًا') + '</span>' + money(rem) + '</div>'
    + '<div class="dbtns" style="margin-top:10px"><button class="btn" data-act="dlvDone" data-no="' + o.no + '">' + ic('check', 20, 2.4) + 'وصلت للزبون</button><button class="btn line" style="color:var(--red)" data-act="dlvFail" data-no="' + o.no + '">لم تُسلَّم</button></div></div>';
}
function vADlv(){
  const tab = S.dlvTab, way = S.orders.filter(function(o){ return o.status === 'way'; }).sort(function(a, b){ return ((a.ts && a.ts.way) || a.placed) - ((b.ts && b.ts.way) || b.placed); });
  const arch = S.orders.filter(function(o){ return o.status === 'done'; }).sort(function(a, b){ return b.delivered - a.delivered; });
  const sum = function(arr){ return arr.reduce(function(s, o){ return s + toCollect(o); }, 0); }, noTrk = way.filter(function(o){ return !o.trk; }).length;
  let h = tb('الشحنات', {sub:'ما سلّمناه لشركة الشحن'})
    + '<div class="pad" style="display:flex;justify-content:center"><div class="seg" role="tablist"><button role="tab" aria-selected="' + (tab === 'way') + '" class="' + (tab === 'way' ? 'on' : '') + '" data-act="dlvTab" data-v="way">عند الشركة (' + way.length + ')</button><button role="tab" aria-selected="' + (tab === 'arch') + '" class="' + (tab === 'arch' ? 'on' : '') + '" data-act="dlvTab" data-v="arch">وصلت (' + arch.length + ')</button></div></div>';
  if (tab === 'way'){
    h += '<div class="kpis" style="grid-template-columns:1fr 1fr"><div><b>' + way.length + ' · ' + money(sum(way)) + '</b><span>عند شركة الشحن</span></div><div><b' + (noTrk ? ' style="color:var(--red)"' : '') + '>' + noTrk + '</b><span>بلا رقم شحنة</span></div></div>'
      + '<div class="hint2">' + ic('truck', 18) + '<span>اكتب رقم الشحنة لكل طلب ليتتبّعه الزبون. عندما تؤكد شركة الشحن التسليم اضغط «وصلت للزبون»، فيُسجَّل المبلغ في ذمة الشركة إلى أن تصل حوالتها.</span></div>';
    if (!way.length) h += '<div class="empty"><span class="big">' + ic('truck', 44) + '</span><h3>لا توجد شحنات عند الشركة</h3><p>عندما تسلّم طلبًا لشركة الشحن يظهر هنا.</p></div>';
    else {
      const areas = {}; way.forEach(function(o){ const k = areaId(o.area); (areas[k] = areas[k] || []).push(o); });
      AREAS.map(function(x){ return x.id; }).concat(Object.keys(areas)).filter(function(k, i2, arr){ return areas[k] && arr.indexOf(k) === i2; }).forEach(function(k){
        h += '<div class="dgrp"><b>' + (areaName(k) || esc(k)) + '</b><span>' + nq(areas[k].length, F.order) + ' · ' + moneyT(sum(areas[k])) + '</span></div>' + areas[k].map(dlvCard).join('');
      });
    }
  } else {
    h += arch.length ? arch.map(function(o){
      return '<a class="aoc card" href="#ao-' + o.no + '"><div class="h"><b dir="ltr">' + o.no + '</b><span class="st ok2">وصل</span></div><div class="m2"><span>' + esc(o.name) + ' · ' + areaName(o.area) + (o.trk ? ' · <span dir="ltr">' + esc(o.trk) + '</span>' : '') + '</span><span>' + ago(o.delivered) + '</span></div><div class="m2"><span>' + payRecText(o) + '</span><span style="color:var(--ink)">' + money(o.total) + '</span></div></a>';
    }).join('') : '<div class="empty"><span class="big">' + ic('archive', 44) + '</span><h3>لا توجد شحنات واصلة بعد</h3></div>';
  }
  return {html:h + '<div style="height:20px"></div>', bottom:admNav('admin-delivery'), adm:true};
}
const FAIL_R = ['الزبون لا يرد على شركة الشحن', 'طلب تأجيل التسليم', 'العنوان غير صحيح', 'رفض الاستلام'];
function sheetFail(no){
  openSheet('لم تُسلَّم · ' + no, '<p class="muted" style="font-size:14px">اختر ما أبلغتنا به شركة الشحن. تبقى الشحنة في القائمة لمحاولة ثانية، إلا عند رفض الاستلام فيُلغى الطلب ويعود إلينا مع الشركة.</p><div class="opts">'
    + FAIL_R.map(function(r){ return '<button class="optc" data-act="dlvFailDo" data-no="' + no + '" data-v="' + r + '"><span class="t"><b>' + r + '</b></span>' + ic('chev', 18, 2.2) + '</button>'; }).join('') + '</div>');
}
/* ما حصّلته شركة الشحن من الزبائن عند الاستلام ولم تحوّله لنا بعد (حوالة ضد الدفع) */
const COLL = {ship:'شركة الشحن'};
function cashOrders(){ return S.orders.filter(function(o){ return o.status === 'done' && o.payRec && o.payRec.m === 'cash' && !o.payRec.handed; }); }
function cashAmt(o){ const r = o.payRec, n = parseFloat(String(r.amt || '').replace(/,/g, '')); return {cur:r.cur || 'ل.س', n:n > 0 ? n : (r.cur && r.cur !== 'ل.س' ? 0 : toCollect(o))}; }
function vACash(){
  const list = cashOrders().sort(function(a, b){ return a.delivered - b.delivered; }), tot = {};
  list.forEach(function(o){ const x = cashAmt(o); tot[x.cur] = (tot[x.cur] || 0) + x.n; });
  let h = tb('في ذمة شركة الشحن', {sub:'مبالغ الطلبات الواصلة التي لم تصلنا حوالتها بعد'})
    + '<div class="hint2">' + ic('info', 18) + '<span>الزبون يدفع لشركة الشحن عند الاستلام، والشركة تحوّل لنا المبلغ. هنا تجد ما لم يُحوَّل بعد. عند وصول الحوالة طابق المبلغ ثم سجّل وصولها.</span></div>'
    + '<div class="fsec card"><h3>' + ic('truck', 20) + esc(shipCoName()) + '</h3>'
    + (list.length ? '<div class="cashrow">' + Object.keys(tot).map(function(cur){ return '<div><b dir="ltr">' + fmtN(Math.round(tot[cur])) + '</b><span>' + cur + '</span></div>'; }).join('') + '</div>'
      + '<div class="muted" style="font-size:13px;font-weight:700;margin-top:8px;line-height:1.9">' + list.map(function(o){ const x = cashAmt(o); return ltr(o.no) + (o.trk ? ' (' + ltr(esc(o.trk)) + ')' : '') + ': ' + fmtN(Math.round(x.n)) + ' ' + x.cur; }).join('<br>') + '</div>'
      + '<button class="btn" style="width:100%;margin-top:12px" data-act="cashHand" data-v="ship">' + ic('check', 20, 2.4) + 'وصلت الحوالة عن ' + nq(list.length, F.order) + '</button>'
      : '<p class="muted" style="font-size:14px">لا توجد مبالغ في ذمة الشركة الآن.</p>') + '</div>';
  return {html:h + '<div style="height:20px"></div>', bottom:admNav('admin'), adm:true};
}
function vAReports0(){
  const done = S.orders.filter(function(o){ return o.status === 'done'; });
  const sales = done.reduce(function(s, o){ return s + o.sub; }, 0), comm = Math.round(done.reduce(function(s, o){ return s + o.items.reduce(function(t, it){ const p = PMAP[it.id]; return t + lineComm(p, it.ps * it.q, it.q); }, 0); }, 0) / 10) * 10, coupons = done.reduce(function(s, o){ return s + (o.off || 0); }, 0);
  const sold = {}, ret = {};
  done.forEach(function(o){ o.items.forEach(function(it){ const k = PMAP[it.id].sup; sold[k] = (sold[k] || 0) + it.q; }); });
  S.returns.forEach(function(r){ const p = PMAP[r.item]; if (p) ret[p.sup] = (ret[p.sup] || 0) + (r.qty || 1); });
  const miss = Object.keys(S.miss || {}).sort(function(a, b){ return S.miss[b] - S.miss[a]; }).slice(0, 8);
  const votes = CATS.filter(function(c){ return S.votes[c.id]; });
  let h = tb('تقارير المالك', {sub:SERVER ? 'من الطلبات المُسلَّمة' : 'من الطلبات المسجّلة في هذه النسخة'})
    + '<div class="fsec card"><h3>' + ic('cash', 20) + 'الربح التقديري</h3><div class="totals" style="margin:0;box-shadow:none;padding:0">'
    + '<div><span>مبيعات مسلَّمة (' + nq(done.length, F.order) + ')</span>' + money(sales) + '</div><div><span>عمولة إيبلا شوب 15%</span>' + money(comm) + '</div><div><span>خصومات الكوبونات</span><span style="color:var(--red)">' + money(coupons) + '</span></div>'
    + '<div class="gt"><span>الربح التقديري</span>' + money(comm - coupons) + '</div></div><p class="muted" style="font-size:12.5px;margin-top:8px">قبل تكاليف التوصيل والتغليف. تُحسب بعمولة كل مورد كما حددتها في الإعدادات (الافتراضي 15%).</p></div>'
    + '<div class="fsec card"><h3>' + ic('swap', 20) + 'المرتجعات لكل مورد</h3>'
    + Object.keys(SUPS).map(function(k){ const s0 = sold[k] || 0, r0 = ret[k] || 0, pct = s0 ? Math.round(r0 * 100 / s0) : 0; return '<div class="rrow"><span>' + SUPS[k] + '</span><span>' + r0 + ' من ' + s0 + ' قطعة</span><b class="' + (pct >= 20 ? 'hi' : '') + '" dir="ltr">' + pct + '%</b></div>'; }).join('')
    + '<p class="muted" style="font-size:12.5px;margin-top:8px">نسبة مرتفعة تعني غالبًا جودة ضعيفة أو مقاسات غير دقيقة عند المورد.</p></div>'
    + '<div class="fsec card"><h3>' + ic('search', 20) + 'بحث الزبائن دون نتائج</h3>'
    + (miss.length ? miss.map(function(q){ return '<div class="rrow"><span>' + esc(q) + '</span><span></span><b dir="ltr">' + S.miss[q] + '×</b></div>'; }).join('') : '<p class="muted" style="font-size:14px">لا يوجد بعد.</p>')
    + '<p class="muted" style="font-size:12.5px;margin-top:8px">هذا ما يطلبه السوق ولم توفّره بعد.</p></div>'
    + '<div class="fsec card"><h3>' + ic('spark', 20) + 'تصويت الأقسام القادمة</h3>'
    + (votes.length ? votes.map(function(c){ return '<div class="rrow"><span>' + c.n + '</span><span></span><b dir="ltr">1</b></div>'; }).join('') : '<p class="muted" style="font-size:14px">لا توجد أصوات بعد.</p>')
    + (SERVER ? '' : '<p class="muted" style="font-size:12.5px;margin-top:8px">في النسخة الحقيقية تُجمع أصوات كل الزبائن.</p>') + '</div>';
  return {html:h + '<div style="height:20px"></div>', bottom:admNav('admin'), adm:true};
}
IC.archive = '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>';
function dlvDone(no){
  const o = findOrder(no); if (!o || o.status !== 'way') return;
  const rem = toCollect(o), box = $('#dl-' + no), ti = box ? box.querySelector('[data-f="trk"]') : null, trk = ti ? ti.value.trim().slice(0, 40) : '';
  if (SERVER){
    /* رقم الشحنة يذهب مع طلب التسجيل نفسه، حتى لا يسبق أحدهما الآخر */
    srvDeliver(o, trk, function(ok, msg){ if (!ok){ toast(msg); return; } refresh(); toast(rem ? 'سُجّل وصول الشحنة، والمبلغ في ذمة شركة الشحن' : 'سُجّل وصول الشحنة'); });
    return;
  }
  if (trk) o.trk = trk;
  o.payRec = rem ? {m:'cash', cur:'ل.س', amt:String(rem), by:'ship'} : {m:'', by:'ship'};
  setStatus(o, 'done');
  tg('وصلت الشحنة ' + o.no + (o.trk ? ' (' + o.trk + ')' : '') + ' · ' + areaName(o.area) + ' · ' + moneyT(rem));
  persist(); refresh(); toast(rem ? 'سُجّل وصول الشحنة، والمبلغ في ذمة شركة الشحن' : 'سُجّل وصول الشحنة');
}
function vAPick(){
  const act = S.orders.filter(function(o){ return o.status === 'new' || o.status === 'prep'; });
  const groups = {};
  act.forEach(function(o){ o.items.forEach(function(it, i){ const p = PMAP[it.id]; (groups[p.sup] = groups[p.sup] || []).push({o:o, it:it, p:p, k:o.no + '|' + i}); }); });
  const sups = Object.keys(groups).sort();
  let h = tb('قائمة التجهيز', {sub:'حسب المورد · للطلبات الجديدة والمجهّزة'})
    + '<div class="hint2">' + ic('info', 18) + '<span>لكل منتج رمز داخلي يدل على مورده (مثل ' + ltr('M011-0001') + '). الزبون يرى رمزًا عامًا فقط.</span></div>';
  h += sups.length ? sups.map(function(s){
    const rows = groups[s], q = rows.reduce(function(n, r){ return n + r.it.q; }, 0);
    return '<div class="sec"><h3>' + (SUPS[s] || s) + '</h3><span class="muted" style="font-size:13px;font-weight:700">' + nq(q, F.piece) + '</span></div><div class="pick card">'
      + rows.map(function(r){ const on = !!S.ready[r.k]; return '<div class="it"><img src="' + imgSrc(r.p, r.it.ci) + '" alt=""><div class="t"><b>' + esc(r.p.n) + '</b><span><span class="sku">' + r.p.sku + '</span> · ' + (varText(r.p, r.it.ci, r.it.sz) ? varText(r.p, r.it.ci, r.it.sz) + ' · ' : '') + nq(r.it.q, F.piece) + ' · ' + ltr(r.o.no) + (S.ready[r.it.id + '|' + r.it.ci + '|' + r.it.sz] ? ' · <b style="display:inline;color:var(--grn)">جاهز عند المورد</b>' : '') + '</span></div><button class="ck' + (on ? ' on' : '') + '" data-act="ready" data-k="' + esc(r.k) + '" aria-pressed="' + on + '" aria-label="استُلم من المورد"><span>' + (on ? ic('check', 16, 3) : '') + '</span></button></div>'; }).join('') + '</div>';
  }).join('') + '<div class="pad" style="margin-top:14px"><button class="btn line" style="width:100%" data-act="printList">' + ic('print', 20) + 'اطبع القائمة</button></div>'
    : '<div class="empty"><span class="big">' + ic('list', 44) + '</span><h3>لا يوجد ما يحتاج إلى تجهيز</h3></div>';
  return {html:h + '<div style="height:20px"></div>', bottom:admNav('admin-orders'), adm:true};
}
function apRows(){
  const q = norm(S.apQ.trim());
  const items = PRODUCTS.concat(HIDDEN.filter(function(p){ return !p.gone; })).filter(function(p){ return !q || norm(p.n + ' ' + (p.kw || '') + ' ' + p.sku + ' ' + p.pub).indexOf(norm(q)) > -1; }).slice().reverse();
  if (!items.length) return '<p class="pad muted" style="padding:16px">لا يوجد منتج بهذا الاسم</p>';
  return items.map(function(p){ const on = !oos(p.id); return '<div class="it"><img src="' + imgSrc(p) + '" alt=""><a class="t" href="#ap-' + p.id + '"><b>' + esc(p.n) + (p.hid ? ' <span class="badge bd-red">مخفي</span>' : p.nw ? ' <span class="badge bd-grn">جديد</span>' : '') + '</b><span><span class="sku">' + p.sku + '</span> · ' + money(pS(p)) + ' · ' + ltr('$' + (Math.round(p.p * 100) / 100)) + '</span></a><button class="switch' + (on ? ' on' : '') + '" data-act="stock" data-id="' + p.id + '" role="switch" aria-checked="' + on + '" aria-label="توفر ' + esc(p.n) + '"></button></div>'; }).join('');
}
function vAProds(){
  const h = tb('المنتجات', {sub:nq(PRODUCTS.length, F.prod) + ' · الأسعار بالدولار تتحول إلى الليرة'})
    + '<div class="pad" style="display:flex;gap:8px;align-items:center"><label class="sr" for="apQ">ابحث</label><input id="apQ" type="search" placeholder="ابحث بالاسم أو الرمز..." value="' + esc(S.apQ) + '" autocomplete="off"><a class="btn sm" href="#ap-new">' + ic('plus', 18, 2.6) + 'منتج</a></div>'
    + '<div class="pick card" id="apList" style="margin-top:12px">' + apRows() + '</div><div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin-products'), adm:true};
}
const AI_NAME = {claude:'Claude', gemini:'Gemini', open:'نموذج مفتوح المصدر'};
const AI_SAMPLES = {
  pot:['ماكينة شاي وقهوة ستانلس 1.8 لتر', 'جهاز عملي للبيت والمكتب، يغلي الماء بسرعة ويحافظ على حرارته. هيكله من الستانلس سهل التنظيف، مع قاعدة دوّارة وإطفاء تلقائي.', 'السعة: 1.8 لتر\nالقدرة: 2000 واط\nالخامة: ستانلس ستيل\nالكفالة: 6 أشهر', 'غلاية شاي قهوة ستانلس مطبخ'],
  bulb:['مدفأة كهربائية زيتية 9 ريش', 'مدفأة زيتية آمنة تدفئ الغرفة بهدوء ودون رائحة. فيها 3 درجات حرارة، وترموستات، وعجلات لنقلها بسهولة.', 'القدرة: 2000 واط\nعدد الريش: 9\nالدرجات: 3\nالأمان: إطفاء عند الانقلاب', 'دفاية مدفأة كهرباء شتوي'],
  shirt:['كنزة صوف رجالية بياقة عالية', 'كنزة شتوية ناعمة ودافئة، قصتها مريحة وتناسب البنطال والجينز. خامة صوف مخلوط لا تسبب الحكة.', 'الخامة: صوف مخلوط\nالقصة: عادية\nالألوان: رمادي، كحلي، أسود\nالعناية: غسيل بارد', 'كنزة صوف بلوزة شتوي رجالي'],
  shoe:['حذاء شتوي جلدي رجالي', 'حذاء من الجلد الطبيعي مبطّن، نعله مانع للانزلاق ومريح للمشي الطويل.', 'الخامة: جلد طبيعي\nالنعل: مطاط مانع للانزلاق\nالبطانة: فرو صناعي\nالمقاسات: 40–45', 'بوط حذاء شتوي جلد'],
  sofa:['طاولة قهوة خشب مع رف', 'طاولة وسط عصرية من الخشب، فيها رف سفلي للمجلات وجهاز التحكم. سهلة التركيب.', 'المقاس: 100 × 50 سم\nالخامة: خشب MDF\nاللون: جوزي\nالتركيب: سهل', 'طاولة وسط قهوة صالون خشب'],
  lipstick:['مجفف شعر احترافي 2400 واط', 'مجفف قوي بثلاث درجات حرارة وسرعتين، مع رأس تركيز وزر هواء بارد لتثبيت التسريحة.', 'القدرة: 2400 واط\nالسرعات: 2\nالحرارة: 3 درجات\nالملحقات: رأس تركيز', 'سشوار مجفف شعر'],
  perfume:['ساعة يد رجالي ستانلس', 'ساعة كلاسيكية بسوار من الستانلس وميناء واضحة، مقاومة للماء في الاستعمال اليومي.', 'السوار: ستانلس\nالمقاومة: رذاذ الماء\nالقطر: 42 مم\nالكفالة: سنة', 'ساعة يد رجالي'],
  gift:['نبتة زاميا بأصيص سيراميك', 'نبتة داخلية سهلة العناية وتتحمل قلة الضوء، تأتي في أصيص سيراميك أبيض جاهزة للإهداء.', 'الطول: 50–60 سم\nالأصيص: سيراميك\nالسقاية: كل أسبوعين\nالمكان: داخلي', 'نبتة زاميا هدية أصيص']
};
function apState(id){
  if (S.ap && S.ap.id === id) return S.ap;
  const p = id === 'new' ? null : PMAP[id];
  S.ap = p ? {id:id, n:p.n, ne:p.ne || '', de:p.de || '', war:p.war || '', aud:p.aud || '', ft:!!p.ft, cat:p.cat, cur:p.ps ? 'syp' : 'usd', price:p.ps ? String(p.ps) : String(p.p), old:p.o ? (p.ps ? String(oS(p)) : String(p.o)) : '', sup:p.sup, ret:retType(p), d:p.d || '', specs:(p.specs || []).map(function(s){ return s[0] + ': ' + s[1]; }).join('\n'), kw:p.kw || '', img:(p.custom && p.imgs && /^(data:|blob:|https?:|\/)/.test(p.imgs[0] || '') ? p.imgs[0] : imgSrc(p)), more:p.custom ? (p.imgs || []).slice(1) : [], sizes:p.sizes ? p.sizes.join(', ') : '', stock:!oos(id), ai:{s1:'', s2:''}}
    : {id:'new', n:'', ne:'', de:'', war:'', aud:'', ft:false, cat:'', cur:'usd', price:'', old:'', sup:SUPS.M011 ? 'M011' : Object.keys(SUPS)[0], ret:'sealed', d:'', specs:'', kw:'', img:'', more:[], sizes:'', stock:true, ai:{s1:'', s2:''}};
  return S.ap;
}
function apConv(A){
  const v = parseFloat(String(A.price).replace(/,/g, ''));
  if (!(v > 0)) return '';
  return A.cur === 'usd' ? '= ' + moneyT(Math.round(v * RATE / 10) * 10) + ' للزبون' : '≈ $' + (Math.round(v / RATE * 100) / 100) + ' بسعر الصرف';
}
function vAP(id){
  const isNew = id === 'new'; if (!isNew && !PMAP[id]) return vAProds();
  const A = apState(id), canImg = isNew || !!PMAP[id].custom;
  const opt = function(v, l, cur){ return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>'; };
  let h = tb(isNew ? 'منتج جديد' : 'تعديل منتج', {sub:isNew ? 'صوّر المنتج، ونقص الخلفية ونساعدك في التفاصيل' : PMAP[id].sku + ' · ' + PMAP[id].pub})
    + '<form id="apForm" novalidate><div class="fsec card" id="ap-img"><h3>' + ic('cam', 20) + 'صورة المنتج</h3><div class="photo"><div class="pv' + (S.aiBusy ? ' glow' : '') + '">' + (A.img ? '<img src="' + A.img + '" alt="صورة المنتج">' + (canImg && !S.aiBusy ? '<button type="button" class="pvdel" data-act="apImgDel" aria-label="حذف الصورة">' + ic('x', 16, 2.8) + '</button>' : '') + (A.ai.s1 === 'done' && A.proc ? '<span class="badge bd-grn pvb">' + ic('check', 12, 3) + 'مُعالجة</span>' : '') : ic('cam', 34, 1.6)) + '</div>'
    + (canImg ? '<label class="upl" style="flex:1">' + ic('upload', 22) + (A.img ? 'استبدل الصورة' : 'صوّر أو اختر صورة') + '<input type="file" accept="image/*" id="apImg"></label>' : '<p class="muted" style="font-size:13px;flex:1">تغيير صور المنتجات التجريبية متاح في النسخة الحقيقية.</p>') + '</div><div class="err">ارفع صورة المنتج أولًا</div>'
    + (canImg ? '<div class="morep">' + A.more.map(function(src, i){ return '<span class="mp"><i class="mpn">' + (i + 2) + '</i><img src="' + src + '" alt="صورة إضافية ' + (i + 1) + '"><button type="button" data-act="apMoreDel" data-i="' + i + '" aria-label="حذف الصورة ' + (i + 1) + '">' + ic('x', 14, 2.6) + '</button></span>'; }).join('')
      + (A.more.length < 4 ? '<label class="mp add" aria-label="أضف صورًا">' + ic('plus', 20, 2.4) + '<small>' + ['تفصيلية', 'الحجم', 'لون/علبة', 'لون/علبة'][A.more.length] + '</small><input type="file" accept="image/*" multiple id="apMore"></label>' : '') + '</div>'
      + '<div class="pguide"><b>' + ic('cam', 16) + 'ترتيب الصور</b><span><i>1</i>الرئيسية: أمامية أو بزاوية <span dir="ltr">30–45°</span></span><span><i>2</i>قريبة: الخامة أو الأزرار</span><span><i>3</i>الحجم: بيد شخص أو على طاولة</span><span><i>4+</i>كل لون ومحتويات العلبة</span><em>دون فلاش، قرب نافذة، وخلفية مطفية</em></div>' : '')
    + (SERVER ? srvAiBlock(A) : '<div class="aipipe">' + aiStep(1, A.ai.s1, 'معالجة الصورة وتحليلها', AI_NAME[S.set.aiImg], A.ai.s1 === 'done' && A.proc ? (A.cut ? 'قُصّت الخلفية ووُضع المنتج الأصلي على الخلفية الموحّدة مع ظل أرضي، دون إعادة رسمه' : 'الخلفية مزدحمة، فوُضعت الصورة كما هي على الخلفية الموحّدة · القص الدقيق في النسخة الحقيقية') : 'قص الخلفية فقط دون إعادة رسم المنتج، ووضعه على الخلفية الموحّدة، والتعرف على قسمه')
    + aiStep(2, A.ai.s2, 'كتابة التفاصيل', AI_NAME[S.set.aiTxt], 'الاسم والوصف والمواصفات وكلمات البحث') + '</div>'
    + '<button type="button" class="aibtn" data-act="apAI"' + (S.aiBusy ? ' disabled' : '') + '>' + ic('scissors', 20) + (S.aiBusy === 1 ? 'يعالج ' + AI_NAME[S.set.aiImg] + ' الصورة…' : S.aiBusy === 2 ? 'يكتب ' + AI_NAME[S.set.aiTxt] + ' التفاصيل…' : A.ai.s2 === 'done' ? 'أعد المعالجة' : 'عالج الصورة واكتب التفاصيل') + '</button>'
    + '<p class="muted" style="font-size:12.5px;margin-top:6px;text-align:center"><span class="badge bd-acc">محاكاة</span> في النسخة الحقيقية تُرسل الصورة إلى ' + AI_NAME[S.set.aiImg] + ' لقص الخلفية وتحليلها، ثم تُرسل نتيجة التحليل إلى ' + AI_NAME[S.set.aiTxt] + ' ليكتب التفاصيل. لا يُعاد رسم المنتج ولا يُغيَّر لونه.</p></div>')
    + '<div class="fsec card"><h3>' + ic('tag', 20) + 'التفاصيل</h3>'
    + '<div class="fld" id="ap-n"><label for="apN">اسم المنتج</label><input id="apN" type="text" value="' + esc(A.n) + '" placeholder="مثلاً: غلاية كهربائية ستانلس"><div class="err">اكتب اسم المنتج</div></div>'
    + '<div class="fld"><label for="apNe">الاسم بالإنجليزي <small>(اختياري، يظهر لمن يختار English)</small></label><input id="apNe" type="text" dir="ltr" value="' + esc(A.ne || '') + '" placeholder="e.g. Stainless electric kettle"></div>'
    + '<div class="fld" id="ap-cat"><label for="apCat">القسم</label><select id="apCat">' + opt('', 'اختر القسم', A.cat) + CATS.map(function(c){ return opt(c.id, c.n, A.cat); }).join('') + '</select><div class="err">اختر القسم</div></div>'
    + '<div class="fld"><label for="apAud">لمن؟ <small>(لأزرار رجال/نساء/أطفال)</small></label><select id="apAud">' + [['', 'للجميع / غير محدد'], ['m', 'رجال'], ['w', 'نساء'], ['k', 'أطفال'], ['u', 'رجال ونساء']].map(function(o){ return '<option value="' + o[0] + '"' + ((A.aud || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'
    + '<label class="chk2" style="margin:4px 0 10px"><input type="checkbox" id="apFt"' + (A.ft ? ' checked' : '') + '><span>منتج مميز (يظهر في «منتجات مميزة» على الرئيسية)</span></label>'
    + '<div class="fld"><label for="apZ">المقاسات <span class="muted" style="font-weight:600">(اختياري، مفصولة بفاصلة)</span></label><input id="apZ" type="text" dir="ltr" value="' + esc(A.sizes) + '" placeholder="S, M, L"><div class="qz"><button type="button" class="chip" data-act="apZ" data-v="S, M, L, XL, XXL">مقاسات الملابس</button><button type="button" class="chip" data-act="apZ" data-v="39, 40, 41, 42, 43, 44, 45">مقاسات الأحذية</button></div><div class="hint">يتحكم المورد بتوفر كل مقاس وحده.</div></div>'
    + '<div class="fld" id="ap-p"><label for="apP">السعر</label><div style="display:flex;gap:8px;align-items:center"><input id="apP" type="text" inputmode="decimal" dir="ltr" value="' + esc(A.price) + '" placeholder="0"><div class="seg" role="group" aria-label="العملة"><button type="button" class="' + (A.cur === 'usd' ? 'on' : '') + '" aria-pressed="' + (A.cur === 'usd') + '" data-act="apCur" data-v="usd">دولار</button><button type="button" class="' + (A.cur === 'syp' ? 'on' : '') + '" aria-pressed="' + (A.cur === 'syp') + '" data-act="apCur" data-v="syp">ل.س</button></div></div><div class="hint" id="apConv">' + apConv(A) + '</div><div class="err">اكتب السعر</div></div>'
    + '<div class="fld"><label for="apO">السعر قبل الخصم <span class="muted" style="font-weight:600">(اختياري، بالعملة نفسها)</span></label><input id="apO" type="text" inputmode="decimal" dir="ltr" value="' + esc(A.old) + '"></div>'
    + '<div class="fld" id="ap-sup"><label for="apSup">المورد <span class="muted" style="font-weight:600">(داخلي، لا يراه الزبون)</span></label><select id="apSup"' + (isNew || !A.sup || !SUPS[A.sup] ? '' : ' disabled') + '>' + Object.keys(SUPS).map(function(k){ return opt(k, SUPS[k], A.sup); }).join('') + '</select></div>'
    + '<div class="fld"><label for="apRet">الإرجاع</label><select id="apRet">' + opt('sealed', 'قابل للإرجاع (العلبة والختم سليمان)', A.ret) + opt('wear', 'ألبسة وأحذية (دون استعمال ومع بقاء البطاقة)', A.ret) + opt('no', 'لا يُرجَع بعد فتحه', A.ret) + '</select></div>'
    + '<div class="fld"><label for="apD">الوصف</label><textarea id="apD">' + esc(A.d) + '</textarea></div>'
    + '<div class="fld"><label for="apDe">الوصف بالإنجليزي <small>(اختياري)</small></label><textarea id="apDe" dir="ltr">' + esc(A.de || '') + '</textarea></div>'
    + '<div class="fld"><label for="apW">الكفالة <small>(كما يقدّمها المورد، اتركها فارغة إن لم توجد)</small></label><input id="apW" type="text" value="' + esc(A.war || '') + '" placeholder="مثلاً: سنة من الوكيل"><div class="hint">إن تُركت فارغة تظهر للزبون «بدون كفالة».</div></div>'
    + (typeof apExtraHtml === 'function' ? apExtraHtml(A) : '')
    + '<div class="fld"><label for="apS">المواصفات <span class="muted" style="font-weight:600">(سطر لكل مواصفة: الاسم: القيمة)</span></label><textarea id="apS" style="min-height:96px">' + esc(A.specs) + '</textarea></div>'
    + '<div class="fld"><label for="apK">كلمات البحث</label><input id="apK" type="text" value="' + esc(A.kw) + '" placeholder="كلمات يكتبها الزبون ليجد المنتج"></div>'
    + '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px"><b style="font-size:14.5px">متوفر للطلب</b><button type="button" class="switch' + (A.stock ? ' on' : '') + '" data-act="apStock" role="switch" aria-checked="' + A.stock + '" aria-label="متوفر"></button></div></div>'
    + '<button class="sr" type="submit">حفظ</button></form><div style="height:20px"></div>';
  return {html:h, bottom:'<div class="bar">' + (isNew ? '' : '<a class="btn line" href="#p-' + id + '" style="flex:none;padding:0 14px">' + ic('eye', 20) + '</a>') + '<button class="btn" data-act="apSave">' + ic('check', 20, 2.4) + (isNew ? 'حفظ ونشر في التطبيق' : 'حفظ التعديلات') + '</button></div>', adm:true};
}
function apDraft(){
  if (!S.ap || route.indexOf('ap-') !== 0) return;
  const g = function(id){ const el = $('#' + id); return el ? el.value : undefined; };
  [['n', 'apN'], ['ne', 'apNe'], ['de', 'apDe'], ['war', 'apW'], ['aud', 'apAud'], ['cat', 'apCat'], ['sizes', 'apZ'], ['price', 'apP'], ['old', 'apO'], ['sup', 'apSup'], ['ret', 'apRet'], ['d', 'apD'], ['specs', 'apS'], ['kw', 'apK']].forEach(function(x){ const v = g(x[1]); if (v !== undefined) S.ap[x[0]] = v; });
}
function aiStep(n, st, title, who, what){
  const icon = st === 'done' ? ic('check', 16, 3) : st === 'run' ? '<span class="spin"></span>' : String(n);
  return '<div class="aistep' + (st ? ' is-' + st : '') + '"><span class="n">' + icon + '</span><span class="t"><b>' + title + ' · <span dir="ltr">' + who + '</span></b><span>' + what + '</span></span></div>';
}
function processImage(src, cb){
  /* قص الخلفية فقط ثم وضع المنتج الأصلي على الخلفية الموحّدة — لا يُعاد رسم المنتج ولا تُغيَّر ألوانه */
  try {
    const im = new Image();
    im.onload = function(){
      try {
        const OUT = 800, k = Math.min(1, 420 / Math.max(im.width, im.height));
        const w = Math.max(8, Math.round(im.width * k)), h = Math.max(8, Math.round(im.height * k)), N = w * h;
        const wc = document.createElement('canvas'); wc.width = w; wc.height = h;
        const wx = wc.getContext('2d'); wx.drawImage(im, 0, 0, w, h);
        const d = wx.getImageData(0, 0, w, h).data;
        let r = 0, g = 0, b = 0, c = 0, i, x, y;
        const add = function(j){ r += d[j * 4]; g += d[j * 4 + 1]; b += d[j * 4 + 2]; c++; };
        for (x = 0; x < w; x++){ add(x); add((h - 1) * w + x); }
        for (y = 0; y < h; y++){ add(y * w); add(y * w + w - 1); }
        r /= c; g /= c; b /= c;
        const far = function(j){ const a = j * 4, e1 = d[a] - r, e2 = d[a + 1] - g, e3 = d[a + 2] - b; return e1 * e1 + e2 * e2 + e3 * e3; };
        const near = function(j, q){ const a = j * 4, e = q * 4, e1 = d[a] - d[e], e2 = d[a + 1] - d[e + 1], e3 = d[a + 2] - d[e + 2]; return e1 * e1 + e2 * e2 + e3 * e3 < 150; };
        const G = 3 * 45 * 45, m = new Uint8Array(N), st = [];
        const seed = function(j){ if (!m[j] && far(j) < G){ m[j] = 1; st.push(j); } };
        for (x = 0; x < w; x++){ seed(x); seed((h - 1) * w + x); }
        for (y = 0; y < h; y++){ seed(y * w); seed(y * w + w - 1); }
        while (st.length){
          i = st.pop(); x = i % w; y = (i / w) | 0;
          if (x > 0 && !m[i - 1] && near(i, i - 1) && far(i - 1) < G){ m[i - 1] = 1; st.push(i - 1); }
          if (x < w - 1 && !m[i + 1] && near(i, i + 1) && far(i + 1) < G){ m[i + 1] = 1; st.push(i + 1); }
          if (y > 0 && !m[i - w] && near(i, i - w) && far(i - w) < G){ m[i - w] = 1; st.push(i - w); }
          if (y < h - 1 && !m[i + w] && near(i, i + w) && far(i + w) < G){ m[i + w] = 1; st.push(i + w); }
        }
        let bg = 0, ed = 0, x0 = w, x1 = -1, y0 = h, y1 = -1;
        for (i = 0; i < N; i++){
          if (m[i]){ bg++; continue; }
          x = i % w; y = (i / w) | 0;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          if ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w])) ed++;
        }
        /* حافة متقطعة كثيرًا تعني أن القص تسرّب إلى داخل المنتج، فنتركه دون قص */
        const frac = bg / N, ragged = ed / Math.sqrt(Math.max(1, N - bg)), cut = frac > 0.12 && frac < 0.93 && ragged < 7 && x1 > x0 && y1 > y0;
        const o = document.createElement('canvas'); o.width = OUT; o.height = OUT;
        const ox = o.getContext('2d'); ox.fillStyle = '#F3F4F6'; ox.fillRect(0, 0, OUT, OUT);
        if (cut){
          const mc = document.createElement('canvas'); mc.width = w; mc.height = h;
          const mx = mc.getContext('2d'), md = mx.createImageData(w, h);
          for (i = 0; i < N; i++){
            x = i % w; y = (i / w) | 0;
            const edge = !m[i] && ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w]));
            md.data[i * 4 + 3] = m[i] ? 0 : edge ? 140 : 255;
          }
          mx.putImageData(md, 0, 0);
          const sc = Math.min(1, 1100 / Math.max(im.width, im.height)), hw = Math.round(im.width * sc), hh = Math.round(im.height * sc);
          const hc = document.createElement('canvas'); hc.width = hw; hc.height = hh;
          const hx = hc.getContext('2d'); hx.drawImage(im, 0, 0, hw, hh);
          hx.globalCompositeOperation = 'destination-in'; hx.drawImage(mc, 0, 0, hw, hh);
          const f = hw / w, bx = x0 * f, by = y0 * f, bw = (x1 - x0 + 1) * f, bh = (y1 - y0 + 1) * f;
          const s2 = OUT * 0.74 / Math.max(bw, bh), dw = bw * s2, dh = bh * s2, dx = (OUT - dw) / 2, dy = (OUT - dh) / 2;
          ox.save(); ox.translate(OUT / 2, dy + dh * 0.985); ox.scale(1, 0.13);
          const sg = ox.createRadialGradient(0, 0, 0, 0, 0, dw * 0.46);
          sg.addColorStop(0, 'rgba(17,24,39,.22)'); sg.addColorStop(1, 'rgba(17,24,39,0)');
          ox.fillStyle = sg; ox.beginPath(); ox.arc(0, 0, dw * 0.46, 0, Math.PI * 2); ox.fill(); ox.restore();
          try { ox.filter = 'brightness(1.04) contrast(1.05)'; } catch (e) {}
          ox.drawImage(hc, bx, by, bw, bh, dx, dy, dw, dh);
        } else {
          const s3 = Math.min(OUT / im.width, OUT / im.height) * 0.86, dw = im.width * s3, dh = im.height * s3;
          try { ox.filter = 'brightness(1.04) contrast(1.05)'; } catch (e) {}
          ox.drawImage(im, (OUT - dw) / 2, (OUT - dh) / 2, dw, dh);
        }
        cb(o.toDataURL('image/jpeg', 0.86), cut);
      } catch (e) { cb(src, false); }
    };
    im.onerror = function(){ cb(src, false); };
    im.src = src;
  } catch (e) { cb(src, false); }
}
function srvAiBlock(A){
  const own = role() === 'owner';
  return '<div class="aipipe">' + aiStep(1, A.ai.s1, 'تحسين الصورة', 'على الجهاز', A.ai.s1 === 'done' && A.proc ? (A.cut ? 'قُصّت الخلفية ووُضع المنتج الأصلي على الخلفية الموحّدة مع ظل أرضي، دون إعادة رسمه' : 'الخلفية مزدحمة، فوُضعت الصورة كما هي على الخلفية الموحّدة') : 'يقص الخلفية ويضع المنتج على الخلفية الموحّدة، دون إعادة رسمه أو تغيير لونه')
    + (own ? aiStep(2, A.ai.s2, 'كتابة التفاصيل', 'تلقائي', A.ai.s2 === 'done' ? 'كُتبت التفاصيل. راجعها وعدّلها قبل الحفظ' : 'الاسم والوصف والمواصفات وكلمات البحث والقسم، بالعربية والإنجليزية') : '') + '</div>'
    + '<button type="button" class="aibtn" data-act="apAI"' + (S.aiBusy || A.proc || !A.imgNew ? ' disabled' : '') + '>' + ic('scissors', 20) + (S.aiBusy === 1 ? 'يحسّن الصورة…' : A.proc ? 'تم تحسين الصورة' : 'حسّن الصورة') + '</button>'
    + (own ? '<button type="button" class="aibtn" style="margin-top:8px" data-act="apAIText"' + (S.aiBusy || !A.img ? ' disabled' : '') + '>' + ic('doc', 20) + (S.aiBusy === 2 ? 'تُكتب التفاصيل…' : A.ai.s2 === 'done' ? 'أعد كتابة التفاصيل' : 'اكتب التفاصيل تلقائيًا') + '</button>'
      + '<p class="muted" style="font-size:12.5px;margin-top:6px;text-align:center">كتابة التفاصيل لصاحب المتجر، وغير متاحة من داخل سوريا. راجع ما يُكتب قبل النشر.</p></div>'
      : '<p class="muted" style="font-size:12.5px;margin-top:6px;text-align:center">اكتب الاسم والوصف بنفسك.</p></div>');
}
function imgAsData(src, cb){
  if (/^data:image\//.test(src)) return cb(src);
  fetch(src).then(function(r){ if (!r.ok) throw 0; return r.blob(); }).then(function(b){ const fr = new FileReader(); fr.onload = function(){ cb(String(fr.result)); }; fr.onerror = function(){ cb(''); }; fr.readAsDataURL(b); }).catch(function(){ cb(''); });
}
function apAIText(){
  apDraft();
  const A = S.ap; if (!A || S.aiBusy || !SERVER) return;
  if (!A.img){ toast('ارفع صورة المنتج أولًا'); return; }
  A.ai.s2 = 'run'; S.aiBusy = 2; refresh();
  const fail = function(msg){ S.aiBusy = false; if (S.ap === A){ A.ai.s2 = ''; if (route.indexOf('ap-') === 0) refresh(); } toast(msg); };
  imgAsData(A.img, function(d){
    if (!d) return fail('تعذّرت قراءة الصورة');
    apiCall('POST', '/api/ai/describe', {img:d, cats:CATS.map(function(c){ return {id:c.id, n:c.n}; })}).then(function(j){
      S.aiBusy = false; if (S.ap !== A) return;
      apDraft();
      const o = j.out || {};
      if (o.n) A.n = o.n; if (o.ne) A.ne = o.ne; if (o.d) A.d = o.d; if (o.de) A.de = o.de; if (o.kw) A.kw = o.kw;
      if (o.specs && o.specs.length) A.specs = o.specs.map(function(x){ return x[0] + ': ' + x[1]; }).join('\n');
      if (o.cat && !A.cat) A.cat = o.cat; if (o.aud && !A.aud) A.aud = o.aud;
      A.ai.s2 = 'done'; if (route.indexOf('ap-') === 0) refresh();
      toast('كُتبت التفاصيل. راجعها قبل الحفظ');
    }, function(e){ fail(e.message || 'تعذّرت كتابة التفاصيل'); });
  });
}
function apAI(){
  apDraft();
  const A = S.ap; if (!A || S.aiBusy) return;
  if (!A.img){ const b = $('#ap-img'); if (b){ b.classList.add('bad'); b.scrollIntoView({block:'center', behavior:'smooth'}); } toast('ارفع صورة المنتج أولًا'); return; }
  const isNew = A.id === 'new';
  if (SERVER){
    if (!A.imgNew || A.proc){ toast(A.proc ? 'عولجت هذه الصورة' : 'ارفع صورة جديدة لمعالجتها'); return; }
    A.ai = {s1:'run', s2:''}; S.aiBusy = 1; refresh();
    setTimeout(function(){ processImage(A.img, function(d, cut){ S.aiBusy = false; if (S.ap !== A) return; A.img = d; A.cut = cut; A.proc = true; A.ai.s1 = 'done'; if (route.indexOf('ap-') === 0) refresh(); toast(cut ? 'قُصّت الخلفية ووُضع المنتج على الخلفية الموحّدة' : 'الخلفية مزدحمة، فوُضعت الصورة كما هي على الخلفية الموحّدة'); }); }, 60);
    return;
  }
  A.ai = {s1:'run', s2:''}; S.aiBusy = 1; refresh();
  setTimeout(function(){
    if (S.ap !== A){ S.aiBusy = false; return; }
    const step2 = function(){
      A.ai.s1 = 'done'; A.ai.s2 = 'run'; S.aiBusy = 2;
      if (!A.cat) A.cat = 'pot';
      if (route.indexOf('ap-') === 0) refresh();
      setTimeout(function(){
        S.aiBusy = false;
        if (S.ap !== A) return;
        const sm = AI_SAMPLES[A.cat] || AI_SAMPLES.pot;
        if (!A.n.trim()) A.n = sm[0];
        if (!A.d.trim()) A.d = sm[1];
        if (!A.specs.trim()) A.specs = sm[2];
        if (!A.kw.trim()) A.kw = sm[3];
        if (isNew) A.ret = retType({cat:A.cat, id:''});
        A.ai.s2 = 'done';
        if (route.indexOf('ap-') === 0) refresh();
        toast('عالج ' + AI_NAME[S.set.aiImg] + ' الصورة وكتب ' + AI_NAME[S.set.aiTxt] + ' التفاصيل · راجعها قبل النشر');
      }, 1300);
    };
    if (A.imgNew && !A.proc) processImage(A.img, function(d, cut){ A.img = d; A.cut = cut; A.proc = true; step2(); }); else step2();
  }, 1300);
}
function num(v){ const n = parseFloat(String(v || '').replace(/,/g, '')); return n > 0 ? n : 0; }
function apSave(){
  apDraft();
  const A = S.ap, isNew = A.id === 'new', price = num(A.price), old = num(A.old);
  const e = {img:!A.img, n:A.n.trim().length < 2, cat:!A.cat, p:!price, sup:!A.sup || !SUPS[A.sup]};
  [['img', 'ap-img'], ['n', 'ap-n'], ['cat', 'ap-cat'], ['p', 'ap-p'], ['sup', 'ap-sup']].forEach(function(x){ const el = $('#' + x[1]); if (el) el.classList.toggle('bad', e[x[0]]); });
  const bad = $('.fsec.bad, .fld.bad'); if (bad){ bad.scrollIntoView({block:'center', behavior:'smooth'}); toast('أكمل الحقول المحددة بالأحمر'); return; }
  const usd = A.cur === 'usd' ? price : Math.round(price / RATE * 100) / 100;
  const specs = A.specs.split('\n').map(function(l){ return l.trim(); }).filter(Boolean).map(function(l){ const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ['ميزة', l]; });
  const szs = String(A.sizes || '').split(/[,،]/).map(function(z){ return z.trim(); }).filter(Boolean).slice(0, 12);
  const fields = {sizes:szs.length ? szs : null, fit:szs.length ? ((!isNew && PMAP[A.id] && PMAP[A.id].fit) || (A.cat === 'shoe' ? 'shoe' : A.cat === 'shirt' ? 'top' : null)) : null, n:A.n.trim(), cat:A.cat, p:usd, ps:A.cur === 'syp' ? Math.round(price) : 0, o:old ? (A.cur === 'usd' ? old : Math.round(old / RATE * 100) / 100) : 0, os:old && A.cur === 'syp' ? Math.round(old) : 0, ret:A.ret, d:A.d.trim(), ne:(A.ne || '').trim(), de:(A.de || '').trim(), war:(A.war || '').trim(), aud:A.aud || '', ft:!!($('#apFt') ? $('#apFt').checked : A.ft), specs:specs, kw:A.kw.trim()};
  if (typeof apExtra === 'function') Object.assign(fields, apExtra());
  if (!isNew && A.sup && SUPS[A.sup] && PMAP[A.id] && !PMAP[A.id].sup) fields.sup = A.sup;
  let id = A.id;
  if (isNew){
    id = 'u' + Date.now().toString(36);
    const n = allProds().filter(function(p){ return p.sup === A.sup; }).length + 1;
    const p = Object.assign({id:id, imgs:[A.img].concat(A.more || []), sup:A.sup, sku:A.sup + '-' + String(n).padStart(4, '0'), pub:'EB' + (1 + allProds().reduce(function(m, x){ const n = parseInt(String(x.pub || '').replace(/\D/g, ''), 10); return n > m ? n : m; }, 1000 + allProds().length)), nw:true, r:5, rc:0, custom:true}, fields);
    regProduct(p); S.custom.push(p);
  } else if (PMAP[id].custom){
    Object.assign(PMAP[id], fields, {imgs:[A.img].concat(A.more || [])});
  } else {
    Object.assign(PMAP[id], fields); S.ovr[id] = fields;
  }
  if (A.stock) delete S.stock[id]; else S.stock[id] = false;
  S.ap = null; persist();
  pendingFn = function(){ toast(isNew ? 'أُضيف المنتج وأصبح ظاهرًا في التطبيق' : 'حُفظت التعديلات', 'عرضه', function(){ go('p-' + id); }); };
  go('admin-products');
}
const aiOpts = function(cur){ return [['gemini', 'Gemini (Google)'], ['claude', 'Claude (Anthropic)'], ['open', 'نموذج مفتوح المصدر']].map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === cur ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); };
function vASet0(){
  const st = S.set;
  const ex = PMAP.airfryer || PRODUCTS[0] || {n:'منتج سعره', p:10};
  let h = tb('الإعدادات', {sub:'لك فقط (صلاحية المالك)'})
    + '<div class="fsec card"><h3>' + ic('cash', 20) + 'سعر الصرف</h3><div class="fld"><label for="rateIn">1 دولار = كم ليرة جديدة؟</label><div style="display:flex;gap:8px"><input id="rateIn" type="text" inputmode="decimal" dir="ltr" value="' + RATE + '"><button class="btn sm" data-act="saveRate">حفظ</button></div><div class="hint">تُدخل الأسعار بالدولار (أو بالليرة) ويحوّلها التطبيق. الزبون يرى الليرة الجديدة فقط.</div></div>'
    + '<p class="muted" style="font-size:13px;margin-top:6px">مثال: ' + esc(ex.n) + ' ' + ltr('$' + ex.p) + ' = ' + moneyT(pS(ex)) + '</p></div>'
    + (SERVER ? '<div class="fsec card"><h3>' + ic('spark', 20) + 'الذكاء الاصطناعي</h3><p style="font-size:14px">قص خلفية صور المنتجات يعمل على خادم إيبلا شوب نفسه بنموذج مفتوح المصدر، دون أي جهة خارجية. كتابة تفاصيل المنتج بالذكاء الاصطناعي متاحة لصاحب المتجر من خارج سوريا، والإدخال اليدوي يعمل دائمًا.</p></div>' : '<div class="fsec card"><h3>' + ic('spark', 20) + 'الذكاء الاصطناعي</h3>'
    + '<div class="fld"><label for="aiImg">1. معالجة الصور وتحليلها</label><select id="aiImg" data-set="aiImg">' + aiOpts(st.aiImg) + '</select><div class="hint">قص الخلفية، تحسين الإضاءة، والتعرف على المنتج وقسمه.</div></div>'
    + '<div class="fld"><label for="aiTxt">2. كتابة التفاصيل</label><select id="aiTxt" data-set="aiTxt">' + aiOpts(st.aiTxt) + '</select><div class="hint">الاسم والوصف والمواصفات وكلمات البحث، والرد على أسئلة الزبائن.</div></div>'
    + '<p class="muted" style="font-size:12.5px;margin-top:10px">يُضاف مفتاح الربط (API) لكل مزوّد في النسخة الحقيقية، ويجب أن يكون الحساب والتشغيل من بلد مدعوم وفق شروط كل مزوّد.</p></div>')
    + '<div class="fsec card"><h3>' + ic('wa', 20) + 'أرقام الهاتف (واتساب)</h3><p class="muted" style="font-size:13px;margin-bottom:8px">تستطيع تغيير الرقمين في أي وقت، ويتحدّثان في كل التطبيق فورًا.</p><div class="fld"><label for="waO">رقم الشحن والموردين <small>(يظهر للموردين والمناديب)</small></label><input id="waO" type="tel" dir="ltr" value="' + esc(st.waO) + '" placeholder="09xx xxx xxx"></div>'
    + '<div class="fld"><label for="waS">رقم خدمة العملاء <small>(يظهر للزبائن: الطلبات والأسئلة والشكاوى)</small></label><input id="waS" type="tel" dir="ltr" value="' + esc(st.waS) + '" placeholder="09xx xxx xxx"></div><div class="err" id="waErr">يوجد رقم غير صحيح</div>'
    + '<button class="btn sm" style="margin-top:10px" data-act="saveWa">حفظ الأرقام</button><p class="muted" style="font-size:12.5px;margin-top:8px">زر «أكّد طلبك عبر واتساب» يفتح رقم خدمة العملاء. إذا كان فارغًا يُستخدم الرقم الآخر.</p></div>'
    + (SERVER ? srvSettings(st) : ('<div class="fsec card"><h3>' + ic('send', 20) + 'تلغرام</h3><p style="font-size:14.5px"><b>بوت إيبلا شوب · متصل</b> <span class="badge bd-acc">محاكاة</span></p><p class="muted" style="font-size:13px">يصلك إشعار فوري بكل طلب جديد، وتحويل شام كاش، وطلب خاص، وإرجاع، وتقييم.</p><button class="btn sm line" style="margin-top:10px" data-act="tgTest">جرّب إشعارًا</button></div>'
    + '<div class="fsec card"><h3>' + ic('users', 20) + 'الموظفون والصلاحيات</h3>'
    + st.staff.map(function(m, i){ return '<div class="permrow"><b>' + esc(m.n) + '</b>' + (m.owner ? ' <span class="badge bd-acc">' + ic('crown', 12, 2.4) + 'كل الصلاحيات</span>' : '') + '<div class="perms">' + PERMS.map(function(pp){ const on = m.owner || (m.p || []).indexOf(pp[0]) > -1; return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' + (m.owner ? ' disabled' : ' data-act="perm" data-i="' + i + '" data-k="' + pp[0] + '"') + '>' + pp[1] + '</button>'; }).join('') + '</div></div>'; }).join('')
    + '<button class="btn sm ghost" style="margin-top:6px" data-act="addStaff">' + ic('plus', 18, 2.6) + 'أضف موظفًا</button></div>'))
    + (EMPTY && !SERVER ? '<div class="fsec card" id="set-pins"><h3>' + ic('lock', 20) + 'الرموز السرية</h3>'
      + '<div class="pinrow"><span><b>لوحة المورد</b><small>' + (st.pinSup ? 'مفعّل · يُطلب عند كل فتح' : 'يُطلب اختياره عند أول فتح') + '</small></span>' + (st.pinSup ? '<button class="btn sm" data-act="pinReset" data-k="pinSup">غيّر الرمز</button>' : '') + '</div>'
      + '<div class="pinrow"><span><b>لوحة الإدارة</b><small>' + (st.pinAdmOn ? 'مفعّل · يُطلب مرة كل فتح للتطبيق' : 'غير مفعّل') + '</small></span>' + (st.pinAdmOn ? '<button class="btn sm" data-act="pinReset" data-k="pinAdm">غيّر الرمز</button><button class="btn sm" style="background:var(--soft);color:var(--red)" data-act="pinAdmOff">إيقاف</button>' : '<button class="btn sm" data-act="pinAdmOn">فعّل</button>') + '</div>'
      + '<p class="muted" style="font-size:12.5px;margin-top:8px">فعّل رمز الإدارة حتى لا يغيّر أحد رمز المورد من هنا. إن نسيته فلا يُفتح إلا بمسح كل بيانات التطبيق.</p></div>' : '')
    + '<div class="fsec card" id="set-sups"><h3>' + ic('store', 20) + 'الموردون</h3><p style="font-size:14px">أسماء داخلية لا يراها الزبون، تظهر عند إضافة منتج وفي قائمة التجهيز.' + (SERVER ? ' والرقم بجانب كل مورد هو عمولة إيبلا شوب عليه بالمئة، ويُحسب بها كشفه.' : '') + '</p>'
    + Object.keys(SUPS).map(function(k){ const used = PRODUCTS.some(function(p){ return p.sup === k; }); return '<div class="suprow"><span class="sku">' + k + '</span><input type="text" data-sup="' + k + '" value="' + esc(SUPS[k]) + '" aria-label="اسم المورد ' + k + '">' + (SERVER ? '<input type="number" class="supc" data-supcomm="' + k + '" min="0" max="90" step="0.5" inputmode="decimal" dir="ltr" value="' + commPct(k) + '" aria-label="عمولة المورد ' + k + ' بالمئة"><span class="supcp">%</span>' : '') + (!used && Object.keys(SUPS).length > 1 ? '<button class="ib" data-act="delSup" data-k="' + k + '" aria-label="حذف المورد ' + k + '">' + ic('trash', 18) + '</button>' : '') + '</div>'; }).join('')
    + '<div class="suprow"><span class="sku">جديد</span><input id="supNew" type="text" placeholder="مثال: محل الأمانة · سرمدا"><button class="btn sm" style="width:auto;padding:0 14px" data-act="addSup">أضف</button></div></div>'
    + '<div class="fsec card"><h3>' + ic('wallet', 20) + 'حساب شام كاش</h3><p style="font-size:14.5px">' + (SERVER ? 'يظهر للزبون عند الدفع.' : 'حساب باسم «إيبلا شوب».') + ' تأكيد التحويلات يدوي من صفحة كل طلب، مع آخر 4 أرقام من رقم العملية.</p>' + (SERVER ? shamQrSetting(st) : '<div class="fld" style="margin-top:10px"><label>باركود حساب شام كاش <small>(صورة الـQR من تطبيق شام كاش)</small></label><div class="shqrset">' + (st.shamQr ? '<img src="' + esc(st.shamQr) + '" alt="الباركود الحالي">' : '') + '<label class="upl">' + ic('upload', 20) + (st.shamQr ? 'استبدل الباركود' : 'ارفع صورة الباركود') + '<input type="file" accept="image/*" data-xf="shamqr"></label>' + (st.shamQr ? '<button type="button" class="btn sm ghost" data-x="shamqrdel">أزل</button>' : '') + '</div><div class="hint">يظهر للزبون عند الدفع ليمسحه من تطبيق شام كاش.</div></div>') + '</div>'
    + '<div class="fsec card"><h3>' + ic('tag', 20) + 'سياسة الخصومات والإرجاع</h3><ul class="cond"><li>' + ic('check', 18, 2.6) + '<span>خصم الكوبونات على حساب إيبلا شوب، ولا يُخصم من مستحقات المورد.</span></li><li>' + ic('check', 18, 2.6) + '<span>عند إرجاع قطعة من طلب عليه كوبون، يُعاد سعرها بعد خصم حصتها من الكوبون.</span></li><li>' + ic('check', 18, 2.6) + '<span>يُسجَّل سعر الصرف مع كل طلب، لتُحسب مستحقات المورد على أساسه.</span></li></ul><p class="muted" style="font-size:12.5px;margin-top:8px">اقتراح للنقاش مع الموردين قبل اعتماده.</p></div>'
    + (SERVER ? '' : '<div class="fsec card"><h3>' + ic('truck', 20) + 'رسوم التوصيل والشحن</h3><p style="font-size:14.5px">تُحدَّد قبل الإطلاق.</p><span class="badge bd-acc" style="margin-top:6px">لم تُحدَّد بعد</span></div>')
    + '<div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin-settings'), adm:true};
}
function vAInbox0(){
  const t = S.inbox;
  const tabs = [['req', 'اطلبه منا', S.reqs.length], ['rate', 'التقييمات', S.fb.filter(function(f){ return f.type === 'rate'; }).length], ['gen', 'ملاحظات', S.fb.filter(function(f){ return f.type === 'gen'; }).length], ['ret', 'الإرجاع', S.returns.length]];
  let h = tb('الرسائل والتقييمات') + '<div class="snap chips">' + tabs.map(function(x){ return '<button class="chip' + (t === x[0] ? ' on' : '') + '" data-act="inbox" data-v="' + x[0] + '" aria-pressed="' + (t === x[0]) + '">' + x[1] + ' (' + x[2] + ')</button>'; }).join('') + '</div>';
  let items = '';
  if (t === 'req') items = S.reqs.map(function(r){ return '<div class="rq card">' + (r.img ? '<img src="' + esc(r.img) + '" alt="صورة الطلب">' : '<span class="pv" style="width:64px;height:64px;border-radius:12px;background:var(--thumb);display:grid;place-items:center;color:var(--mu)">' + ic('cam', 26) + '</span>') + '<div class="t"><b>' + ltr(r.no) + ' · ' + esc(r.name) + '</b><small>' + ltr(r.phone) + ' · ' + ago(r.at) + '</small>' + esc(r.text || 'بدون وصف') + '<div style="margin-top:6px"><a class="btn sm line" style="min-height:40px;color:var(--wa)" href="' + waLink(r.phone, 'مرحبًا ' + r.name + '، معك إيبلا شوب بخصوص طلبك ' + r.no + ' من «اطلبه منا»:') + '" target="_blank" rel="noopener">' + ic('wa', 18) + 'رد على واتساب</a></div></div></div>'; }).join('');
  else if (t === 'rate') items = S.fb.filter(function(f){ return f.type === 'rate'; }).map(function(f){ return '<div class="rq card"><div class="t"><b>' + ltr(f.order) + ' · <span style="color:var(--pt)">' + '★'.repeat(f.stars) + '<span style="opacity:.3">' + '★'.repeat(5 - f.stars) + '</span></span></b><small>' + ago(f.at) + '</small>' + esc(f.text || 'بدون تعليق') + '</div></div>'; }).join('');
  else if (t === 'gen') items = S.fb.filter(function(f){ return f.type === 'gen'; }).map(function(f){ return '<div class="rq card"><div class="t"><small>' + ago(f.at) + '</small>' + esc(f.text) + '</div></div>'; }).join('');
  else items = S.returns.map(function(r){ const p = PMAP[r.item]; return '<div class="rq card">' + (r.photo ? '<img src="' + esc(r.photo) + '" alt="">' : (p ? '<img src="' + imgSrc(p) + '" alt="">' : '')) + '<div class="t"><b>' + ltr(r.no) + ' · ' + (r.type === 'ex' ? 'استبدال' + (r.sz ? ' بمقاس ' + r.sz : '') : 'إرجاع') + (r.qty > 1 ? ' · ' + nq(r.qty, F.piece) : '') + (r.refund ? ' · يُعاد ' + moneyT(r.refund) : '') + '</b><small>الطلب ' + ltr(r.order) + ' · ' + ago(r.at) + '</small>' + (p ? esc(p.n) + ' · ' : '') + esc(r.reason) + (SERVER ? '<div class="acctbtns" style="margin-top:8px">' + (r.st === 'ok' ? '<span class="badge bd-grn">تمت الموافقة</span><button class="btn sm line" data-f12="retSt" data-no="' + r.no + '" data-v="done">تم الاستلام والتسوية</button>' : r.st === 'rej' ? '<span class="badge bd-red">مرفوض</span>' : r.st === 'done' ? '<span class="badge bd-grn">أُنجز</span>' : '<button class="btn sm" data-f12="retSt" data-no="' + r.no + '" data-v="ok">وافق</button><button class="btn sm line" data-f12="retSt" data-no="' + r.no + '" data-v="rej">ارفض</button>') + '</div>' : '') + '</div></div>'; }).join('');
  h += items || '<div class="empty"><span class="big">' + ic('chat', 44) + '</span><h3>لا يوجد شيء هنا بعد</h3></div>';
  return {html:h + '<div style="height:20px"></div>', bottom:admNav('admin'), adm:true};
}

/*@@MAIN@@ ما فوق هذا السطر كود لوحة الإدارة والمورد: يُحمَّل عند الحاجة فقط (js/team.js). ما تحته يبقى في الصفحة */
/* ---------- router ---------- */
let route = '', stack = [], backFlag = false, pendingFn = null;
const scrollMem = {};
/* ---------- رمز سري للوحة المورد (وإن شاء المالك للوحة الإدارة) · في نسخة التطبيق فقط ---------- */
const UNLOCK = {sup:false, adm:false};
function zoneOf(h){
  if (h === 'supplier' || h === 'supplier-stock' || h === 'statement' || h === 'supplier-contract') return 'sup';
  if (h === 'admin' || h.indexOf('admin-') === 0 || h.indexOf('ao-') === 0 || h.indexOf('ap-') === 0) return 'adm';
  return '';
}
function pinHash(p){ let x = 5381; const s = 'souqna:' + p; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return 'h' + (x >>> 0).toString(36); }
function needPin(z){ return z === 'sup' ? true : !!S.set.pinAdmOn; }
function vLock(z){
  const key = z === 'sup' ? 'pinSup' : 'pinAdm', setMode = !S.set[key], nm = z === 'sup' ? 'لوحة المورد' : 'لوحة الإدارة';
  const h = tb(nm, {sub:'محمية برمز سري'})
    + '<div class="fsec card lockbox"><span class="lk">' + ic('lock', 30, 2) + '</span>'
    + '<b>' + (setMode ? 'اختر رمزًا سريًا من 4 أرقام' : 'أدخل الرمز السري') + '</b>'
    + '<p>' + (setMode ? 'ستحتاجه في كل مرة تفتح فيها ' + nm + ' على هذا الجهاز.' : 'لفتح ' + nm) + '</p>'
    + '<input id="pinIn" class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="الرمز السري"' + (setMode ? ' data-setmode="1"' : '') + '>'
    + (setMode ? '<input id="pinIn2" class="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="أعد كتابة الرمز" placeholder="أعد كتابة الرمز">' : '')
    + '<p class="pinerr" id="pinErr" role="alert"></p>'
    + '<button class="btn" data-act="pinGo" data-z="' + z + '">' + (setMode ? 'احفظ الرمز وافتح' : 'افتح') + '</button>'
    + (setMode ? '' : '<p class="muted pinhelp">' + (z === 'sup' ? 'نسيت الرمز؟ غيّره من الإعدادات في لوحة الإدارة.' : 'نسيت الرمز؟ لا يمكن فتح اللوحة إلا بمسح كل بيانات التطبيق من صفحة «حسابي».') + '</p>')
    + '</div>';
  return {html:h, bottom:'', sup:z === 'sup', after:function(){ const i = $('#pinIn'); if (i) setTimeout(function(){ try { i.focus(); } catch (e) {} }, 60); }};
}
function resolve0(h){
  if (SERVER){
    if (h === 'login' || /^login-invite/.test(h)) return vLogin(S.loginTo);
    if (zoneOf(h) && !S.me){ S.loginTo = h; return vLogin(h); }
    if (!allowedRoute(h)) return vDenied();
  }
  if (EMPTY && !SERVER){
    const z = zoneOf(h);
    if (z !== 'sup') UNLOCK.sup = false;
    if (z && needPin(z) && !UNLOCK[z]) return vLock(z);
  }
  if (h === 'home') return vHome();
  if (h === 'cats') return vCats();
  if (h.indexOf('c-') === 0) return vList('cat', h.slice(2));
  if (h === 'deals' || h === 'best' || h === 'new' || h === 'all') return vList(h);
  if (h === 'search') return vSearch();
  if (h.indexOf('p-') === 0 && PMAP[h.slice(2)]) return vProduct(PMAP[h.slice(2)]);
  if (h === 'cart') return vCart();
  if (h === 'checkout') return S.cart.length ? vCheckout() : vCart();
  if (h === 'done') return vDone();
  if (h === 'orders') return vOrders();
  if (h.indexOf('o-') === 0) return vOrder(h.slice(2));
  if (h === 'chat') return vChat();
  if (h === 'returns') return vReturns();
  if (h === 'request') return vRequest();
  if (h === 'favs') return vFavs();
  if (h === 'account') return vAccount();
  if (h === 'about') return vAbout();
  if (h === 'supplier') return vSup();
  if (h === 'supplier-stock') return vStock();
  if (h === 'statement') return vStatement();
  if (h === 'admin') return vAdmin();
  if (h === 'admin-orders') return vAOrders();
  if (h.indexOf('ao-') === 0) return vAO(h.slice(3));
  if (h === 'admin-delivery') return vADlv();
  if (h === 'admin-picking') return vAPick();
  if (h === 'admin-products') return vAProds();
  if (h.indexOf('ap-') === 0) return vAP(h.slice(3));
  if (h === 'admin-settings') return vASet();
  if (h === 'admin-inbox') return vAInbox();
  if (h === 'admin-cash') return vACash();
  if (h === 'admin-reports') return vAReports();
  if (h === 'admin-contracts') return vACts();
  if (h === 'admin-home') return vAHome();
  if (h === 'login') return vLogin(false);
  if (h === 'signup') return vLogin(true);
  if (h === 'acct-set') return vAcctSet();
  if (h === 'history') return vHistory();
  if (h === 'faq') return vFaq();
  if (h === 'psearch') return vPSearch();
  if (h.indexOf('aud-') === 0) return vAud(h.slice(4));
  if (h.indexOf('admin-ct-') === 0) return vACt(h.slice(9));
  if (h.indexOf('admin-sign-') === 0) return vCtSign(h.slice(11), 'adm');
  if (h === 'supplier-contract') return vSupCt();
  return vHome();
}
/* ---------- تحميل عند الحاجة (البند 140): كود الإدارة والمورد والقاموس الإنجليزي ملفات مستقلة، فلا يحمّلها الزبون ---------- */
const CH = {st:{}, q:{}};
function chunkReady(k){ return CH.st[k] === 2; }
function loadChunk(k, cb){
  if (CH.st[k] === 2){ if (cb) cb(true); return; }
  (CH.q[k] = CH.q[k] || []).push(cb);
  if (CH.st[k] === 1) return;
  CH.st[k] = 1;
  const done = function(ok){ CH.st[k] = ok ? 2 : 0; const l = CH.q[k] || []; CH.q[k] = []; l.forEach(function(f){ if (f) try { f(ok); } catch (e) { console.error(e); } }); };
  const s = document.createElement('script'); s.src = CHUNK[k]; s.async = true;
  s.onload = function(){ done(true); }; s.onerror = function(){ s.remove(); done(false); };
  document.head.appendChild(s);
}
function needTeam(h){ return !!zoneOf(h) || !!(SERVER && S.me && S.me.role && S.me.role !== 'cust'); }
function teamGate(h, again){
  if (chunkReady('team') || !needTeam(h)) return false;
  if (CH.st.team !== 1) paint({html:tb('إيبلا شوب') + '<div class="empty" id="chLoad"><p>جارٍ التحميل…</p></div>', bottom:''});
  loadChunk('team', function(ok){
    if (ok){ again(); return; }
    paint({html:tb('إيبلا شوب') + '<div class="empty"><h3>تعذّر التحميل</h3><p>تحقق من اتصالك بالإنترنت ثم أعد المحاولة.</p><button class="btn sm" data-v16="reload">أعد المحاولة</button></div>', bottom:''});
  });
  return true;
}
/* شبكة أمان: إن نادت شاشة دالة من كود الإدارة قبل تحميله، نحمّله ونعيد الرسم بدل الرجوع للرئيسية */
function teamMiss(e, again){
  if (!(e instanceof ReferenceError) || chunkReady('team')) return false;
  console.warn('team chunk on demand:', e.message);
  loadChunk('team', function(ok){ if (ok) again(); });
  return true;
}
function logMiss(){ const q = S.q.trim(); if (q.length < 3 || searchAll(q).length) return; if (SERVER){ srvMiss(q); return; } if (!S.miss || typeof S.miss !== 'object') S.miss = {}; S.miss[q] = (S.miss[q] || 0) + 1; persist(); }
function curHash(){ const h = decodeURIComponent((location.hash || '').replace(/^#/, '')); return /^[A-Za-z0-9-]+$/.test(h) ? h : 'home'; }
function paint(out){
  document.body.classList.toggle('sup', !!out.sup);
  document.body.classList.toggle('adm', !!out.adm);
  view.innerHTML = out.html; bottom.innerHTML = out.bottom || '';
  if (out.after) out.after();
}
function render(){
  const h = curHash();
  if (route) scrollMem[route] = view.scrollTop;
  if (route === 'checkout') saveDraft();
  if (route === 'request') rqDraft();
  if (route === 'search' && h !== 'search') logMiss();
  if (route.indexOf('ap-') === 0 && chunkReady('team')) apDraft();
  if (teamGate(h, render)) return;
  let isBack = false;
  if (backFlag){ backFlag = false; stack.pop(); if (stack[stack.length - 1] !== h) stack.push(h); isBack = true; }
  else if (stack.length > 1 && stack[stack.length - 2] === h){ stack.pop(); isBack = true; }
  else if (stack[stack.length - 1] !== h){ stack.push(h); if (stack.length > 60) stack.shift(); }
  if (h !== route && route.indexOf('o-') === 0) S.rate = {};
  route = h;
  closeSheet(true);
  clearTimeout(toastT); toastEl.innerHTML = '';
  let out;
  try { out = resolve(h); } catch (e) { if (teamMiss(e, render)) return; console.error(e); out = vHome(); }
  paint(out);
  if (h !== 'chat') view.scrollTop = isBack && scrollMem[h] ? scrollMem[h] : 0;
  try { view.focus({preventScroll:true}); } catch (e) {}
  if (pendingFn){ const f = pendingFn; pendingFn = null; f(); }
}
function refresh(toTop){
  if (teamGate(route, refresh)) return;
  const st = view.scrollTop;
  let out;
  try { out = resolve(route); } catch (e) { if (teamMiss(e, refresh)) return; console.error(e); out = vHome(); }
  paint(out);
  if (route !== 'chat') view.scrollTop = toTop ? 0 : st;
}
function go(h){ if (curHash() === h && location.hash) render(); else location.hash = h; }
function back(){
  const prev = stack.length > 1 ? stack[stack.length - 2] : 'home';
  backFlag = true;
  if (curHash() === prev){ backFlag = false; render(); } else location.hash = prev;
}
window.addEventListener('hashchange', render);
