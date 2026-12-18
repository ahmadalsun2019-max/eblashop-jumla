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


/* ===== نص عقد المورد (من مستند «عقد مورد — إيبلا شوب») =====
   ['h', عنوان] ['p', فقرة] ['ol'|'ul', [بنود]] ['t', [رؤوس], [[صفوف]]]
   الحقول بين { } تُملأ من بيانات العقد. **نص** = عريض. */
const CONTRACT_TPL = [
 ['h', 'المادة 1: أطراف العقد والتعريفات'],
 ['p', 'أُبرم هذا العقد إلكترونياً بتاريخ {date} في {place} بين:'],
 ['ul', ['**الطرف الأول:** {oName}، الرقم الوطني {oNid}، مالك منصة «إيبلا شوب» (التطبيق والموقع)، العنوان {oAddr}، واتساب {oWa}، ويُسمّى «إيبلا».',
         '**الطرف الثاني:** محل {sShop}، صاحبه {sName}، الرقم الوطني {sNid}، العنوان {sAddr}، واتساب {sWa}، ويُسمّى «المورد». باقي بياناته في الملحق 1.']],
 ['p', 'يُقصد بالكلمات التالية في هذا العقد:'],
 ['ul', ['**المنتج:** كل سلعة يعرضها المورد للبيع عبر إيبلا ومثبتة في الملحق 2.', '**الطلب:** طلب شراء مؤكد من زبون عبر التطبيق أو واتساب إيبلا.', '**الزبون:** كل شخص يشتري عن طريق إيبلا.', '**لوحة المورد:** حساب المورد داخل تطبيق إيبلا، محميّ برمز سري، لمتابعة الطلبات والتوفر والكشوف.', '**ختم الفحص:** علامة تضعها إيبلا على المنتج بعد فحصه وقبل تغليفه.', '**مهلة الإرجاع:** 3 أيام من تسليم المنتج للزبون.']],
 ['h', 'المادة 2: موضوع العقد ونموذج العمل'],
 ['p', 'يعرض المورد منتجاته للبيع عبر إيبلا بنظام البيع بالعمولة، وتبقى البضاعة ملكاً للمورد وفي محلّه حتى يستلمها مندوب إيبلا عند وصول طلب.'],
 ['ol', ['**ما تتولّاه إيبلا:** تصوير المنتجات ووصفها، والتسويق، واستقبال الطلبات، والتحصيل من الزبون، والتوصيل، وخدمة العملاء وما بعد البيع.', '**ما يتولّاه المورد:** توفير المنتجات بالمواصفات المتفق عليها، وتحديث التوفر، وتجهيز الطلبات في الموعد، والالتزام بالكفالة والاستبدال.', '**البائع أمام الزبون هو «إيبلا شوب»**، ولا يظهر اسم المورد في التطبيق في هذه المرحلة. صفحة باسم المورد لاحقاً تُنظّم بملحق.', 'لا تشتري إيبلا البضاعة مسبقاً ولا تضمن حجم مبيعات.', 'العقد غير حصري: يحق للمورد البيع في محلّه، ويحق لإيبلا التعامل مع موردين آخرين للمنتجات نفسها.']],
 ['h', 'المادة 3: المنتجات والتصوير والعرض'],
 ['p', 'يقدّم المورد قائمة منتجاته في الملحق 2، ولإيبلا وحدها قرار ما يُعرض منها.'],
 ['ol', ['يضمن المورد صحة معلومات كل منتج: الماركة، بلد المنشأ، المواصفات، الألوان والمقاسات، وتاريخ الصلاحية.', 'المواد الغذائية ومستحضرات التجميل لا تقل صلاحيتها المتبقية عند التسليم عن 6 أشهر.', 'يحق لإيبلا تصوير المنتجات في محل المورد أو في مستودعها. الصور والأوصاف ملك لإيبلا، ولا يستعملها المورد خارجها إلا بإذن خطي.', '**يُمنع عرض:** المقلّد على أنه أصلي، والمهرّب، والمنتهي أو القريب من الانتهاء، والأدوية، وكل ما يخالف القانون أو الآداب العامة.', 'يحق لإيبلا رفض أي منتج أو إيقاف عرضه مؤقتاً أو نهائياً، دون أن يترتب عليها أي تعويض.']],
 ['h', 'المادة 4: الأسعار والعمولة'],
 ['p', 'يستحق المورد عن كل قطعة مسلّمة وغير مرتجعة المبلغ المحدد بالطريقة المعتمدة التالية:'],
 ['model'],
 ['ol', ['يُحدد سعر المورد بالدولار الأمريكي أو بالليرة السورية الجديدة، ويُعرض السعر للزبون بالليرة الجديدة وفق سعر صرف تعتمده إيبلا.', 'يُبلغ المورد عن أي تغيير في سعره قبل 3 أيام عبر واتساب أو لوحة المورد. الطلبات المؤكدة قبل التغيير تُحاسب بالسعر القديم.', 'الخصومات والكوبونات التي تطلقها إيبلا على حسابها، ولا تُخصم من حق المورد إلا في عرض يوافق عليه المورد كتابياً.', 'لا يتحمّل المورد أي رسوم تسويق أو تصوير أو توصيل، إلا ما نصّ عليه هذا العقد في المرتجعات المعيبة والمخالفات.']],
 ['h', 'المادة 5: المخزون وتجهيز الطلبات'],
 ['p', 'يجهّز المورد كل طلب خلال {prep} ساعة من إشعاره، ويلتزم بالكميات التي يعلنها متوفرة.'],
 ['ol', ['يُدخل المورد الكمية المتوفرة من كل منتج في لوحة المورد، ويحدّثها يومياً قبل الساعة {hour}.', 'يُبلغ المورد إيبلا مسبقاً قبل نفاد أي منتج، أي عند وصوله إلى {minq} قطع، حتى لا تُستقبل طلبات على بضاعة غير موجودة أو نافدة.', 'يُشعَر المورد بالطلب عبر لوحة المورد أو واتساب، ويجهّز المنتج بحالته وتغليفه الأصليين مع ملحقاته وبطاقة الكفالة إن وجدت.', 'يسلّم المورد المنتج لمندوب إيبلا في محلّه ضمن ساعات عمله المثبتة في الملحق 1، ويُسجّل الاستلام في التطبيق.', 'تنتقل مسؤولية المنتج إلى إيبلا من لحظة استلامه سليماً، وتتحمّل إيبلا ما يتلف منه أثناء التوصيل بسببها.', 'لا يتواصل المورد مع الزبون ولا يرسل البضاعة إليه مباشرة، إلا بطلب مكتوب من إيبلا.', 'نفاد منتج بعد تأكيد الطلب، أو التأخير عن المهلة، مخالفة تُعالج وفق المادة 10.']],
 ['h', 'المادة 6: الجودة وختم الفحص والأصالة'],
 ['p', 'تفحص إيبلا كل منتج قبل تغليفه وتضع عليه «ختم الفحص»، ولها أن ترفض أي قطعة غير مطابقة.'],
 ['ol', ['يشمل الفحص: مطابقة المنتج للصور والمواصفات، وسلامته، وتشغيل الأجهزة، والصلاحية، واكتمال الملحقات.', 'يستبدل المورد القطعة المرفوضة خلال 24 ساعة على حسابه، وإلا يُلغى بندها من الطلب دون أي حق له.', 'يضمن المورد أن منتجاته أصلية وغير مقلّدة، وأنه يملك حق بيعها.', 'يتحمّل المورد وحده أي مسؤولية أو مطالبة بسبب تقليد منتجاته أو عيب في صنعها، ويعوّض إيبلا عن أي ضرر يلحقها من ذلك.', 'اسم «إيبلا شوب» وشعارها وختم الفحص وشخصية «شيخ الكار» ملك لإيبلا، ولا يستعملها المورد إلا بإذن خطي.']],
 ['h', 'المادة 7: الضمان والإرجاع'],
 ['p', 'يحق للزبون إرجاع المنتج خلال 3 أيام من التسليم وفق شروط إيبلا، ويُعامَل المرتجع حسب سببه.'],
 ['t', ['الحالة', 'ما يحدث للمنتج', 'من يتحمّل الكلفة'], [['مرتجع سليم (غيّر الزبون رأيه)', 'يعود للمورد بحالته، ولا يُحتسب بيعاً', 'إيبلا، ولا غرامة على المورد'], ['معيب أو مخالف للمواصفات', 'يستبدله المورد، أو تُخصم قيمته من كشفه', 'المورد: قيمة المنتج + التوصيل والاسترجاع {retFee}'], ['تلف أثناء التوصيل', 'يُستبدل للزبون', 'إيبلا']]],
 ['ol', ['تُذكر كفالة كل منتج كهربائي أو إلكتروني، مدتها وشروطها، في وصفه كما يقدّمها المورد. وإذا لم يقدّم المورد كفالة يُعرض المنتج «بدون كفالة»، ولا كفالة له أبداً.', 'الكفالة التزام على المورد وحده، ولا تتحمّل إيبلا أي التزام بإصلاح أو استبدال أو تعويض.', 'يقتصر دور إيبلا على نقل القطعة بين الزبون والمورد عند طلب الكفالة، ويصلحها المورد أو يستبدلها خلال 7 أيام.', 'إذا تجاوزت المرتجعات المعيبة لمنتج 3 قطع خلال شهر، يحق لإيبلا إيقافه.']],
 ['h', 'المادة 8: التسوية المالية والدفعات'],
 ['p', 'تدفع إيبلا للمورد مستحقاته أسبوعياً، كل يوم سبت، عن القطع التي سُلّمت وانقضت مهلة إرجاعها.'],
 ['ol', ['تُصدر إيبلا كشفاً يظهر في لوحة المورد، يضم القطع المباعة، والمرتجعات، والغرامات إن وجدت، وصافي المستحق.', 'لا يُدفع ثمن أي قطعة قبل انقضاء مهلة الإرجاع (3 أيام من التسليم).', 'يُدفع المستحق خلال 3 أيام عمل من الكشف، نقداً في محل المورد أو تحويلاً إلى حسابه في شام كاش المثبت في الملحق 1.', 'تكون التسوية بالدولار الأمريكي، أو بما يعادله بالليرة الجديدة بسعر صرف يوم الدفع وفق {rateSrc}.', 'يحق للمورد الاعتراض على الكشف خلال 3 أيام من صدوره، وإلا يُعتبر موافقاً عليه.', 'يحق لإيبلا خصم الغرامات وقيمة المرتجعات المعيبة من مستحقات المورد (المقاصة).']],
 ['h', 'المادة 9: السرية وعدم التجاوز'],
 ['p', 'زبائن إيبلا وبياناتهم ملك لإيبلا، ولا يتواصل المورد مع أي منهم طوال مدة العقد ولمدة 12 شهراً بعد انتهائه.'],
 ['ol', ['لا يحتفظ المورد بأسماء الزبائن أو أرقامهم أو عناوينهم، ولا يستعملها بأي شكل.', 'لا يعرض المورد البيع المباشر على زبون عرفه عن طريق إيبلا، ولا يضع بطاقات أو أرقام هاتف أو إعلانات داخل الطرود.', 'إذا تواصل زبون من إيبلا مع المورد مباشرة بخصوص طلب أو كفالة، يحيله المورد إلى خدمة عملاء إيبلا.', 'لا يُفصح المورد عن أسعار إيبلا أو عمولاتها أو شروط هذا العقد لأي طرف.', '**يلتزم المورد** بألا يبيع المنتجات نفسها عبر الإنترنت بسعر أقل من سعر البيع المعلن في إيبلا.', 'تلتزم إيبلا بدورها بعدم إفشاء أسعار المورد أو بياناته لموردين آخرين.']],
 ['h', 'المادة 10: المخالفات والغرامات'],
 ['p', 'تُطبَّق الغرامات بالتدريج خلال 3 أشهر، وتُبلَّغ كل مخالفة للمورد عبر واتساب مع دليلها (صورة أو وقت الطلب).'],
 ['t', ['المخالفة', 'المرة الأولى', 'المرة الثانية', 'المرة الثالثة'], [['تأخير التجهيز عن المهلة', 'تنبيه', '2% من قيمة الطلب', '5% + إيقاف أسبوع'], ['نفاد منتج بعد تأكيد الطلب', 'تنبيه', '5% من قيمة المنتج', 'إيقاف المنتج'], ['منتج مختلف عن الصور أو المواصفات', 'استبدال على حسابه', '5% + استبدال', 'إيقاف المورد شهراً'], ['معيب يصل للزبون رغم تسليمه سليماً ظاهرياً', 'قيمة المنتج + التوصيل', 'السابق + 5%', 'إنهاء العقد'], ['منتج مقلّد مُعلَن أصلياً', 'إنهاء فوري + تعويض الضرر', '—', '—'], ['التواصل أو البيع المباشر لزبون إيبلا', 'غرامة مقطوعة 100$', 'إنهاء فوري', '—']]],
 ['p', 'تُخصم الغرامات من أقرب كشف، ولا تمنع إيبلا من المطالبة بتعويض أي ضرر يزيد عليها.'],
 ['h', 'المادة 11: المدة والإنهاء'],
 ['p', 'مدة العقد سنة من تاريخ اعتماده إلكترونياً، وتتجدد تلقائياً لمدة مماثلة ما لم يُبلغ أحد الطرفين الآخر بعدم التجديد قبل 30 يوماً.'],
 ['ol', ['يحق لأي طرف إنهاء العقد بإشعار كتابي قبل 30 يوماً، دون تعويض.', 'يحق لإيبلا الإنهاء الفوري عند: التقليد أو الغش، أو التواصل المباشر مع زبائنها، أو 3 مخالفات خلال 3 أشهر، أو الإضرار بسمعتها.', 'بعد الإنهاء تُنجَز الطلبات المؤكدة، وتُسوّى المستحقات خلال 7 أيام من انقضاء مهلة إرجاع آخر طلب.', 'تبقى المادة 9 (السرية وعدم التجاوز) والتزامات الكفالة سارية بعد الإنهاء.', 'تُزال منتجات المورد من التطبيق خلال 48 ساعة من الإنهاء.']],
 ['h', 'المادة 12: حل النزاعات وأحكام عامة'],
 ['p', 'يُحلّ أي خلاف ودياً خلال 7 أيام، فإن تعذّر يُحال إلى محكّم يتفق عليه الطرفان ({arb})، وقراره ملزم.'],
 ['ol', ['يخضع هذا العقد للقوانين النافذة في سوريا، وتختص بما لا يحلّه التحكيم محاكم {city}.', '**القوة القاهرة:** لا يُسأل أي طرف عن تأخير سببه ظرف خارج عن إرادته (إغلاق طرق، كارثة، ظروف أمنية)، بشرط إبلاغ الآخر فوراً.', '**الإشعارات:** الرسائل عبر واتساب إلى الأرقام المذكورة في المادة 1 إشعار كتابي صحيح، ويُبلغ كل طرف الآخر بأي تغيير في رقمه.', 'لا يتنازل المورد عن هذا العقد لغيره دون موافقة إيبلا الخطية.', 'أي تعديل على بنود العقد أو العمولة يكون بملحق جديد يوافق عليه الطرفان داخل التطبيق بالطريقة المبيّنة في «التوقيع والاعتماد الإلكتروني»، وتبقى النسخ السابقة محفوظة في صفحة المورد. أما تغيير سعر المورد فيتبع المادة 4.', 'يُبرم العقد إلكترونياً، ويُعتمد بموافقة الطرفين داخل التطبيق ورسالة الإقرار عبر واتساب (انظر «التوقيع والاعتماد الإلكتروني»)، والملاحق جزء لا يتجزأ منه.']],
 ['h', 'التوقيع والاعتماد الإلكتروني'],
 ['p', 'يُبرم هذا العقد إلكترونياً داخل تطبيق «إيبلا شوب» دون نسخة ورقية، ويوافق عليه الطرفان مع ملاحقه بعد قراءتها: تملأ إيبلا بيانات العقد في صفحة المورد، ثم يقرأ المورد العقد ويضغط «أوافق» ويوقّع بإصبعه، ثم يعتمده صاحب إيبلا فيصدر هذا الملف برقم العقد ورمز QR للتحقق، ثم يرسله المورد من رقم واتسابه المثبت في المادة 1 إلى رقم واتساب إيبلا مع عبارة «موافق على العقد رقم {no}». ويحفظ التطبيق نسخة العقد ووقت كل موافقة.'],
 ['sig'],
 ['p', '**حجية الموافقة الإلكترونية:** يتفق الطرفان على أن الموافقة داخل التطبيق (زر «أوافق» والتوقيع بالإصبع) ورسالةَ واتساب من الرقم المسجّل في المادة 1 تُعدّان توقيعاً وإقراراً ملزماً بهذا العقد وملاحقه، ولهما حجية في الإثبات بين الطرفين، فلا يحتجّ أيّ منهما بعدم وجود نسخة ورقية أو توقيع خطي. ويُعدّ سجل الموافقة المحفوظ في التطبيق دليلاً على حصولها ووقتها.'],
 ['p', '**سرية البيانات:** لا يطّلع على الرقم الوطني وبيانات العقد إلا صاحب إيبلا والمورد نفسه، ولا تُعرض للموظفين أو المندوبين أو الزبائن.'],
 ['h', 'الملحق 1: بيانات المورد'],
 ['annex1'],
 ['h', 'الملحق 2: قائمة المنتجات والأسعار'],
 ['annex2'],
 ['h', 'الملحق 3: العمولة'],
 ['annex3']
];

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

/* ===== إيبلا شوب · النسخة النهائية (لوحة الإدارة والمورد) =====
   جداول الشحن وقواعد الشحن المجاني، خصم شام كاش، النقاط وسحب يوم الميلاد، صلاحيات الموردين،
   نصوص التطبيق، الزبائن، مراجعة التقييمات والأسئلة واقتراحات الموردين، تتبع الشحنة، وحقول المنتج الجديدة. */
function shipCfg(){ const s = S.set.ship = S.set.ship || {}; s.carriers = s.carriers || [{id:'own', n:'شركة الشحن', on:true, rates:[]}]; s.tr = s.tr || {on:false, rates:[]}; s.rules = s.rules || []; return s; }
function syncDocs(changes){ return apiCall('POST', '/api/sync', {changes:changes}).then(function(r){ applyDocs(r.docs, false); save2(); refresh(); return r; }).catch(function(e){ toast(e.message); }); }
function fv(path){ return path.split('.').reduce(function(o, k){ return o == null ? undefined : o[k]; }, S.set); }
function inp(path, label, opts){
  opts = opts || {}; const v = fv(path), id = 'sf-' + path.replace(/\./g, '-');
  if (opts.chk) return '<label class="chk2" style="margin:6px 0"><input type="checkbox" id="' + id + '" data-sf="' + path + '"' + (v ? ' checked' : '') + '><span>' + label + '</span></label>';
  if (opts.sel) return '<div class="fld"><label for="' + id + '">' + label + '</label><select id="' + id + '" data-sf="' + path + '">' + opts.sel.map(function(o){ return '<option value="' + o[0] + '"' + (String(v || opts.def || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
  return '<div class="fld"' + (opts.half ? ' style="flex:1"' : '') + '><label for="' + id + '">' + label + '</label><' + (opts.area ? 'textarea' : 'input') + ' id="' + id + '" data-sf="' + path + '"' + (opts.num ? ' data-num="1" inputmode="decimal"' : '') + (opts.date ? ' type="date"' : '') + ' dir="' + (opts.ar ? 'rtl' : 'ltr') + '"' + (!opts.area && !opts.date ? ' type="text"' : '') + (opts.area ? ' style="min-height:110px">' + esc(v == null ? '' : String(v)) + '</textarea>' : ' value="' + esc(v == null ? (opts.def == null ? '' : opts.def) : String(v)) + '">') + (opts.hint ? '<div class="hint">' + opts.hint + '</div>' : '') + '</div>';
}
const RULE_T = {min:'حد الطلب (دولار)', sup:'منتجات مورد بلا شحن', cat:'قسم بلا شحن', prod:'منتج بلا شحن', carrier:'عرض شركة شحن', coupon:'رمز شحن مجاني'};
const BY_T = {ebla:'إيبلا', sup:'المورد', carrier:'شركة الشحن'};
function csvHref(text){ return 'data:text/csv;charset=utf-8,' + encodeURIComponent('﻿' + text); }
function shipSettings(){
  const s = shipCfg(), ids = AREAS.map(function(a){ return a.id; });
  let h = '<div class="fsec card" id="set-ship"><h3>' + ic('truck', 20) + 'أجور الشحن</h3>'
    + '<p class="muted" style="font-size:13px"><b>الأجرة الآن حسب حجم الطرد (القسم أعلاه).</b> جدول الأوزان والمحافظات في هذا القسم لا يُستعمل إلا إذا فعّلت الخيار التالي، وهو للاحتياط إن تغيّر الاتفاق مع شركة الشحن.</p>'
    + inp('ship.pkOff', 'استعمل جدول الأوزان والمحافظات بدل أحجام الطرود', {chk:1})
    + '<div style="display:flex;gap:8px">' + inp('shipCo', 'اسم شركة الشحن', {half:1}) + inp('trkUrl', 'رابط التتبع (اكتب {n} مكان رقم الشحنة)', {half:1}) + '</div>'
    + '<p class="muted" style="font-size:13px">لكل شركة جدول بالدولار: المحافظة، وشريحة الوزن، والسعر الأساسي، ولكل كيلو زيادة، وإضافة الحجم الكبير أو القابل للكسر، ورسوم التحصيل عند الباب، والمدة. التطبيق يختار الأرخص دائمًا.</p>'
    + '<p class="muted" style="font-size:12.5px">رموز المحافظات: ' + AREAS.map(function(a){ return '<b dir="ltr">' + a.id + '</b> ' + a.n; }).join(' · ') + '</p>'
    + '<a class="btn sm line" download="ebla-shipping-template.csv" href="' + csvHref(EblaShip.CSV_HEAD + '\n' + ids.map(function(id){ return id + ',0,5,0,0,0,0,0,' + areaDays(id).join('-'); }).join('\n')) + '">' + ic('doc', 16) + 'حمّل قالب الجدول (Excel / CSV)</a>';
  s.carriers.forEach(function(c, i){
    h += '<div class="carr"><div style="display:flex;gap:8px;align-items:center"><input type="text" value="' + esc(c.n) + '" data-act2="carName" data-i="' + i + '" aria-label="اسم الشركة" style="flex:1"><label class="chk2" style="margin:0"><input type="checkbox" data-act2="carOn" data-i="' + i + '"' + (c.on !== false ? ' checked' : '') + '><span>مفعّلة</span></label>' + (c.id !== 'own' ? '<button class="ib" data-act="carDel" data-i="' + i + '" aria-label="حذف">' + ic('trash', 18) + '</button>' : '') + '</div>'
      + rateGrid(c, i) + '<p class="muted" style="font-size:12.5px;margin:12px 0 4px">للمتقدمين: الجدول نفسه كنص CSV، للصق من إكسل أو رفع ملف.</p><textarea id="csv-' + i + '" dir="ltr" style="min-height:110px;font-family:monospace;font-size:12.5px">' + esc(EblaShip.toCsv(c.rates)) + '</textarea>'
      + '<div class="acctbtns"><label class="btn sm line upl">' + ic('upload', 16) + 'ارفع ملف CSV<input type="file" accept=".csv,text/csv,text/plain" data-csvin="' + i + '" hidden></label><button class="btn sm" data-act="carSave" data-i="' + i + '">احفظ الجدول (' + (c.rates || []).length + ' سطر)</button></div></div>';
  });
  h += '<button class="btn sm line" data-act="carAdd">' + ic('plus', 16, 2.6) + 'أضف شركة شحن</button>'
    + '<h4 class="h4" style="margin:14px 0 6px">الشحن من تركيا (شامل الجمارك، لا يظهر للزبون)</h4>' + inp('ship.tr.on', 'مفعّل', {chk:1})
    + '<textarea id="csv-tr" dir="ltr" style="min-height:80px;font-family:monospace;font-size:12.5px">' + esc(EblaShip.toCsv(s.tr.rates, true)) + '</textarea><button class="btn sm" data-act="trSave">احفظ جدول تركيا</button>'
    + '<h4 class="h4" style="margin:14px 0 6px">قواعد الشحن المجاني والعروض</h4>'
    + (s.rules.length ? s.rules.map(function(r, i){ return '<div class="teamrow"><span><b>' + RULE_T[r.t] + (r.t === 'min' ? ': ' + r.v + '$' : r.t === 'coupon' ? ': ' + esc(r.code) : ': ' + esc((r.ids || []).join('، '))) + (Number(r.pct) && Number(r.pct) < 100 ? ' · ' + r.pct + '%' : '') + '</b><small>' + (r.areas && r.areas.length ? 'المناطق: ' + r.areas.join('، ') + ' · ' : '') + (r.from || r.to ? (r.from || '…') + ' ← ' + (r.to || '…') + ' · ' : '') + 'يتحمّلها: ' + (BY_T[r.by] || 'إيبلا') + '</small></span><button class="ib" data-act="ruleDel" data-i="' + i + '" aria-label="حذف">' + ic('trash', 18) + '</button></div>'; }).join('') : '<p class="muted" style="font-size:13.5px">لا توجد قواعد.</p>')
    + '<div class="teamadd"><div class="fld"><label for="rlT">النوع</label><select id="rlT">' + Object.keys(RULE_T).map(function(k){ return '<option value="' + k + '">' + RULE_T[k] + '</option>'; }).join('') + '</select></div>'
    + '<div class="fld"><label for="rlV">القيمة</label><input id="rlV" type="text" dir="ltr"><div class="hint">حد الطلب: المبلغ بالدولار · المورد/القسم/المنتج/الشركة: الرموز مفصولة بفاصلة (مثل M001) · الرمز: نص الكوبون</div></div>'
    + '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="rlP">نسبة التخفيض %</label><input id="rlP" type="text" dir="ltr" value="100"></div><div class="fld" style="flex:1"><label for="rlBy">يتحمّلها</label><select id="rlBy"><option value="ebla">إيبلا</option><option value="sup">المورد</option><option value="carrier">شركة الشحن</option></select></div></div>'
    + '<div class="fld"><label for="rlA">المناطق <small>(اختياري، رموز مفصولة بفاصلة)</small></label><input id="rlA" type="text" dir="ltr"></div>'
    + '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="rlF">من تاريخ</label><input id="rlF" type="date" dir="ltr"></div><div class="fld" style="flex:1"><label for="rlTo">إلى تاريخ</label><input id="rlTo" type="date" dir="ltr"></div></div>'
    + '<button class="btn sm" data-act="ruleAdd">' + ic('plus', 16, 2.6) + 'أضف القاعدة</button></div>'
    + '<h4 class="h4" style="margin:14px 0 6px">مناطق إضافية</h4>' + inp('areasTxt', 'سطر لكل منطقة: الرمز,الاسم (مثل hama,حماة)', {area:1, hint:'المحافظات الأربع عشرة موجودة دائمًا. أضف هنا منطقة لها أجرة خاصة فقط.'})
    + '<h4 class="h4" style="margin:14px 0 6px">جرّب الحساب</h4><div style="display:flex;gap:8px"><select id="tsA" style="flex:1">' + AREAS.map(function(a){ return '<option value="' + a.id + '">' + a.n + '</option>'; }).join('') + '</select><input id="tsW" type="text" dir="ltr" placeholder="الوزن كغ" style="width:90px"><button class="btn sm" data-act="shipTest">احسب</button></div><div id="tsOut" class="muted" style="font-size:14px;margin-top:6px"></div></div>';
  return h;
}
function loySettings(){
  const L0 = loy(), dr = S.draws || {}, keys = Object.keys(dr).sort().reverse();
  return '<div class="fsec card" id="set-loy"><h3>' + ic('star', 20) + 'النقاط وسحب يوم الميلاد</h3>' + inp('loy.on', 'نظام النقاط مفعّل', {chk:1})
    + '<div style="display:flex;gap:8px">' + inp('loy.refPts', 'نقاط دعوة صديق', {num:1, def:L0.refPts, half:1}) + inp('loy.orderPts', 'نقاط كل عملية شراء', {num:1, def:L0.orderPts, half:1}) + '</div>'
    + '<div style="display:flex;gap:8px">' + inp('loy.minUsd', 'حد عملية الشراء ($)', {num:1, def:L0.minUsd, half:1}) + inp('loy.expDays', 'صلاحية النقاط (يوم)', {num:1, def:L0.expDays, half:1}) + '</div>'
    + '<div style="display:flex;gap:8px">' + inp('loy.blockPts', 'كل كم نقطة', {num:1, def:L0.blockPts, half:1}) + inp('loy.blockUsd', 'تساوي ($)', {num:1, def:L0.blockUsd, half:1}) + '</div>'
    + '<h4 class="h4" style="margin:12px 0 6px">سحب يوم الميلاد الشهري</h4><p class="muted" style="font-size:13px">يشارك من وُلد هذا الشهر وله طلب مكتمل واحد على الأقل.</p>'
    + '<div class="acctbtns"><button class="btn sm line" data-act="drawPrev">كم مشاركًا هذا الشهر؟</button><button class="btn sm" data-act="drawDo">' + ic('gift', 16) + 'أجرِ السحب</button></div>'
    + (keys.length ? keys.slice(0, 6).map(function(k){ return '<div class="teamrow"><span><b>' + k + ' · ' + esc(dr[k].name) + '</b><small dir="ltr">' + esc(dr[k].phone) + ' · ' + dr[k].n + ' مشاركين</small></span><a class="btn sm line" target="_blank" rel="noopener" href="' + waLink(dr[k].phone, 'مبروك ' + dr[k].name + '! ربحت هدية سحب يوم الميلاد من إيبلا شوب 🎁') + '">' + ic('wa', 16) + 'بلّغه</a></div>'; }).join('') : '') + '</div>';
}
function setSettingsMore(){
  const perm = S.supperm || {};
  return depSettings() + set17Html() + shipSettings()
    + '<div class="fsec card" id="set-sham"><h3>' + ic('wallet', 20) + 'خصم الدفع المسبق بشام كاش</h3>' + inp('shamDisc.on', 'الخصم مفعّل', {chk:1})
    + inp('shamDisc.type', 'نوع الخصم', {sel:[['pct', 'نسبة %'], ['fix', 'مبلغ ثابت بالدولار']], def:'pct'})
    + '<div style="display:flex;gap:8px">' + inp('shamDisc.val', 'القيمة', {num:1, half:1}) + inp('shamDisc.min', 'الحد الأدنى للطلب ($)', {num:1, half:1}) + '</div>' + inp('shamDisc.to', 'ينتهي في (اختياري)', {date:1}) + '</div>'
    + loySettings()
    + '<div class="fsec card" id="set-perm"><h3>' + ic('store', 20) + 'صلاحيات الموردين</h3><p class="muted" style="font-size:13px">المراقبة: يرى منتجاته وطلباته وكشفه فقط. التعديل: يغيّر التوفر، ويقترح أسعارًا ومنتجات جديدة تنتظر موافقتك.</p>'
    + Object.keys(SUPS).map(function(k){ return '<div class="teamrow"><span><b>' + esc(SUPS[k]) + '</b><small dir="ltr">' + k + '</small></span><select data-perm="' + k + '"><option value="view"' + (perm[k] !== 'edit' ? ' selected' : '') + '>مراقبة فقط</option><option value="edit"' + (perm[k] === 'edit' ? ' selected' : '') + '>تعديل</option></select></div>'; }).join('') + '</div>'
    + '<div class="fsec card" id="set-ret"><h3>' + ic('swap', 20) + 'أجرة شحن الإرجاع</h3>' + inp('retFeeUsd', 'تُخصم من الزبون عندما يكون السبب منه ($)', {num:1, def:0}) + '</div>'
    + '<div class="fsec card" id="set-txt"><h3>' + ic('doc', 20) + 'نصوص التطبيق</h3>' + inp('txt', 'سطر لكل تعديل: النص الحالي => النص الجديد', {area:1, ar:1, hint:'مثال: عروض الأسبوع => عروض إيبلا. يُطبَّق على كل الشاشات فورًا.'}) + '</div>'
    + '<div class="fsec card"><a class="btn sm line" href="#admin-custs">' + ic('users', 18) + 'الزبائن وكلمات السر</a></div>';
}
/* ---------- إعدادات 17 كانون الأول 2026: أجور الشحن حسب حجم الطرد، الشحن المجاني (مطفأ)، وعمولة الأصناف ---------- */
function set17Html(){
  const d = EblaShip.PK_DEF, lab = {s:'صغير (حتى 40×60×60 سم)', m:'وسط (ضعف الصغير)', l:'غسالة أو جلاية', xl:'براد', f:'أثاث بيت'};
  const cc = S.set.catComm || {};
  return '<div class="fsec card" id="set-pk"><h3>' + ic('truck', 20) + 'أجور الشحن حسب حجم الطرد</h3>'
    + '<p class="muted" style="font-size:13px">سعر واحد لكل سوريا بالدولار، وهو ما تأخذه شركة الشحن وما يدفعه الزبون. أجرة الطلب هي أجرة أكبر طرد في السلة. حجم كل منتج يُحدَّد عند رفعه.</p>'
    + '<div class="pkgrid">' + EblaShip.PK_ORDER.map(function(k){ const v = fv('ship.pk.' + k); return '<div class="fld"><label for="sf-ship-pk-' + k + '">' + lab[k] + '</label><input id="sf-ship-pk-' + k + '" data-sf="ship.pk.' + k + '" data-num="1" inputmode="decimal" dir="ltr" type="text" value="' + (Number(v) > 0 ? v : '') + '" placeholder="' + d[k] + '"></div>'; }).join('') + '</div>'
    + '<h3 style="margin-top:14px">' + ic('gift', 20) + 'الشحن المجاني</h3>'
    + '<p class="muted" style="font-size:13px">مطفأ إلى أن ننهي الاتفاق مع الموردين. وهو مطفأ لا يُحسب ولا يُذكر للزبون في أي مكان. عند تشغيله: الطرد الصغير مجاني إذا بلغ الشراء الحد الأول، والوسط إذا بلغ الحد الثاني. القطعة التي يزيد سعرها على «سقف القطعة» (كالموبايلات واللابتوبات) لا تدخل في الحساب.</p>'
    + inp('ship.free.on', 'شغّل الشحن المجاني وأظهره للزبون', {chk:1})
    + '<div class="pkgrid">' + [['s', 'حد الطرد الصغير $', 50], ['m', 'حد الطرد الوسط $', 100], ['cap', 'سقف القطعة $', 50]].map(function(x){ const v = fv('ship.free.' + x[0]); return '<div class="fld"><label for="sf-ship-free-' + x[0] + '">' + x[1] + '</label><input id="sf-ship-free-' + x[0] + '" data-sf="ship.free.' + x[0] + '" data-num="1" inputmode="decimal" dir="ltr" type="text" value="' + (Number(v) > 0 ? v : '') + '" placeholder="' + x[2] + '"></div>'; }).join('') + '</div></div>'
    + '<div class="fsec card" id="set-catcomm"><h3>' + ic('tag', 20) + 'عمولة الأصناف %</h3>'
    + '<p class="muted" style="font-size:13px">للمنتج الذي طريقة بيعه «عمولة من المورد». إذا حُدِّدت للمورد نسبة خاصة (قسم الموردين) فهي التي تُطبَّق عليه. المنتج الذي طريقة بيعه «زيادة على السعر» لا عمولة عليه.</p>'
    + '<div class="pkgrid cc">' + CATS.map(function(c){ return '<div class="fld"><label for="cc-' + c.id + '">' + c.n + '</label><input id="cc-' + c.id + '" data-v16cc="' + c.id + '" inputmode="decimal" dir="ltr" type="text" value="' + (cc[c.id] !== undefined ? cc[c.id] : '') + '" placeholder="' + (CAT_COMM_DEF[c.id] !== undefined ? CAT_COMM_DEF[c.id] : 15) + '"></div>'; }).join('') + '</div></div>'
    + '<div class="fsec card" id="set-api"><h3>' + ic('gear', 20) + 'الربط مع شركة الشحن والذكاء الاصطناعي</h3>'
    + '<p style="font-size:14px"><b>تتبّع الشحنات:</b> التطبيق جاهز ليقرأ حالة الشحنة من شركة الشحن ويعرضها في صفحة الطلب. يعمل حين يُضاف رابط الشركة ومفتاحها في أسرار GitHub (SHIP_API_TRACK_URL و SHIP_API_KEY).</p>'
    + '<p style="font-size:14px;margin-top:6px"><b>شيخ الكار:</b> يرد الآن بردوده الجاهزة. مكان مزوّد الذكاء الاصطناعي جاهز ومطفأ (AI_CHAT_URL و AI_CHAT_KEY و AI_CHAT_MODEL)، ويُشغَّل حين يدعم المزوّد سوريا رسميًا.</p>'
    + '<p class="muted" style="font-size:12.5px;margin-top:6px">المفاتيح لا تُكتب هنا ولا في المحادثات: مكانها أسرار GitHub فقط.</p></div>';
}
function vASet(){
  const out = vASet0();
  if (!SERVER){ const j = out.html.lastIndexOf('<div style="height:20px"></div>'); out.html = j > -1 ? out.html.slice(0, j) + set17Html() + out.html.slice(j) : out.html + set17Html(); return out; }
  S.set.areasTxt = S.set.areasTxt !== undefined ? S.set.areasTxt : (S.set.areas || []).map(function(a){ return a.id + ',' + a.n; }).join('\n');
  const i = out.html.lastIndexOf('<div style="height:20px"></div>');
  out.html = i > -1 ? out.html.slice(0, i) + setSettingsMore() + out.html.slice(i) : out.html + setSettingsMore();
  return out;
}

/* ---------- المراجعة: تقييمات، أسئلة، اقتراحات الموردين ---------- */
function modHtml(){
  const rv = Object.keys(S.rev).map(function(k){ return [k, S.rev[k]]; }).filter(function(x){ return !x[1].ok && !x[1].hidden; });
  const qa = S.qa.filter(function(x){ return !x.a && x.ok !== false; });
  const se = S.supEdits.filter(function(x){ return x.st === 'new'; });
  if (!rv.length && !qa.length && !se.length) return '';
  let h = '';
  if (rv.length) h += '<div class="fsec card"><h3>' + ic('star', 20) + 'تقييمات بانتظار موافقتك (' + rv.length + ')</h3>' + rv.map(function(x){ const r = x[1], p = PMAP[r.pid]; return '<div class="rv"><div class="rh"><b>' + r.stars + '★ · ' + esc(r.name || '') + '</b><small>' + esc(p ? p.n : r.pid) + '</small></div>' + (r.text ? '<p>' + esc(r.text) + '</p>' : '') + '<div class="acctbtns"><button class="btn sm" data-act="revOk" data-id="' + esc(x[0]) + '">انشر</button><button class="btn sm line" data-act="revHide" data-id="' + esc(x[0]) + '">أخفِ</button></div></div>'; }).join('') + '</div>';
  if (qa.length) h += '<div class="fsec card"><h3>' + ic('chat', 20) + 'أسئلة بانتظار الجواب (' + qa.length + ')</h3>' + qa.map(function(x){ const p = PMAP[x.pid]; return '<div class="rv"><small class="muted">' + esc(p ? p.n : '') + '</small><p><b>س:</b> ' + esc(x.q) + '</p><div style="display:flex;gap:6px;margin-top:6px"><input type="text" id="qa-' + x.no + '" placeholder="الجواب" style="flex:1"><button class="btn sm" data-act="qaAns" data-no="' + x.no + '">انشر</button><button class="ib" data-act="qaHide" data-no="' + x.no + '" aria-label="إخفاء">' + ic('trash', 18) + '</button></div></div>'; }).join('') + '</div>';
  if (se.length) h += '<div class="fsec card"><h3>' + ic('store', 20) + 'اقتراحات الموردين (' + se.length + ')</h3>' + se.map(function(x){ const p = x.pid ? PMAP[x.pid] : null, d = x.data || {}; return '<div class="rv">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px;float:inline-end">' : '') + '<b>' + esc(SUPS[x.sup] || x.sup) + ' · ' + (p ? 'تعديل «' + esc(p.n) + '»' : 'منتج جديد') + '</b><p style="font-size:13.5px">' + [d.n ? 'الاسم: ' + esc(d.n) : '', d.p ? 'السعر: ' + d.p + '$' + (p ? ' (كان ' + p.p + '$)' : '') : '', d.sizes ? 'المقاسات: ' + esc(d.sizes.join('، ')) : '', d.d ? 'الوصف: ' + esc(d.d.slice(0, 120)) : ''].filter(Boolean).join('<br>') + '</p>' + (p ? '' : '<div class="fld" style="margin:8px 0"><label for="secat-' + x.no + '">القسم الذي يُنشر فيه</label><select id="secat-' + x.no + '"><option value="">اختر القسم</option>' + CATS.map(function(c){ return '<option value="' + c.id + '"' + (d.cat === c.id ? ' selected' : '') + '>' + esc(c.n) + '</option>'; }).join('') + '</select></div>') + '<div class="acctbtns"><button class="btn sm" data-act="seOk" data-no="' + x.no + '">وافق' + (p ? '' : ' وانشر') + '</button><button class="btn sm line" data-act="seRej" data-no="' + x.no + '">ارفض</button></div></div>'; }).join('') + '</div>';
  return h;
}
function vAInbox(){
  const out = vAInbox0();
  if (!SERVER) return out;
  const m = modHtml();
  if (m) out.html = out.html.replace(/(<div class="tb[^]*?<\/div>\s*<\/div>|<\/header>)/, '$1' + m);
  if (m && out.html.indexOf(m) < 0) out.html = m + out.html;
  return out;
}

/* ---------- تتبع الشحنة في صفحة الطلب ---------- */
function vAO1(no){
  const out = vAO0(no), o = findOrder(no);
  if (!SERVER || !o) return out;
  const card = '<div class="fsec card" id="ao-trk"><h3>' + ic('truck', 20) + 'تتبع الشحنة</h3>'
    + '<p style="font-size:14px">أجرة الشحن من الزبون: <b>' + (o.shipTbd && !o.ship ? 'لم تُحدَّد (جدول الأجور ناقص)' : money(o.ship || 0)) + '</b> · التكلفة الفعلية: <b>' + money(o.shipCost || 0) + '</b>' + (o.shipBy ? ' · الفرق على: ' + (BY_T[o.shipBy] || o.shipBy) : '') + (o.shamOff ? ' · خصم شام كاش: ' + moneyT(o.shamOff) : '') + (o.ptsOff ? ' · نقاط: ' + moneyT(o.ptsOff) : '') + '</p>'
    + '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="trC">شركة الشحن</label><input id="trC" type="text" value="' + esc(o.carrierName || setv('shipCo') || '') + '"></div><div class="fld" style="flex:1"><label for="trN">رقم الشحنة</label><input id="trN" type="text" dir="ltr" value="' + esc(o.trk || '') + '"></div></div>'
    + '<div class="fld"><label for="trS">آخر حالة</label><input id="trS" type="text" value="' + esc(o.trkSt || '') + '" placeholder="مثلًا: وصلت إلى فرع حلب"></div><button class="btn sm" data-act="trkSave" data-no="' + esc(no) + '">احفظ · يراها الزبون في طلبه</button></div>';
  const i = out.html.lastIndexOf('<div style="height:20px"></div>');
  out.html = i > -1 ? out.html.slice(0, i) + card + out.html.slice(i) : out.html + card;
  return out;
}

/* ---------- الزبائن ---------- */
function vACusts1(){
  if (!S.custs){ S.custs = []; apiCall('GET', '/api/custs').then(function(r){ S.custs = r.custs; refresh(); }).catch(function(e){ toast(e.message); }); }
  const h = tb('الزبائن', {sub:nq(S.custs.length, ['زبون واحد', 'زبونان', 'زبائن', 'زبونًا'])})
    + '<div class="pick card">' + (S.custs.length ? S.custs.map(function(c){ return '<div class="teamrow"><span><b>' + esc(c.name) + '</b><small dir="ltr">' + esc(c.phone) + '</small><small>' + (c.dob ? 'الميلاد: ' + esc(c.dob) + ' · ' : '') + c.pts + ' نقطة' + (c.refBy ? ' · بدعوة من ' + esc(c.refBy) : '') + '</small></span>' + (role() === 'owner' ? '<button class="btn sm line" data-v11="ptsed" data-ph="' + esc(c.phone) + '" data-n="' + esc(c.name) + '">نقاط ±</button><button class="btn sm line" data-act="custReset" data-ph="' + esc(c.phone) + '">كلمة سر مؤقتة</button>' : '') + '</div>'; }).join('') : '<p class="muted" style="padding:16px">لا يوجد زبائن مسجّلون بعد.</p>') + '</div><div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin-settings'), adm:true};
}

/* ---------- حقول المنتج الجديدة ---------- */
function apExtraHtml(A){
  const p = PMAP[A.id] || {};
  if (!A.x) A.x = {brand:p.brand || '', showBrand:!!p.showBrand, w:p.w || '', big:!!p.big, frag:!!p.frag, orig:p.orig || '', video:p.video || '', pk:p.pk || 's', sm:p.sm === 'markup' ? 'markup' : 'comm', sc:p.sc || '', nofree:!!p.nofree};
  const x = A.x;
  const cat = (A.cat || p.cat || ''), usd = EblaShip.pkCfg((S.set || {}).ship || {});
  /* طريقة البيع (قرار 17 كانون الأول 2026): عمولة من المورد حسب صنف المنتج، أو زيادة نضعها نحن على سعر المورد */
  const saleBox = '<div class="fld apsale"><label>طريقة البيع <small>(داخلي، لا يراه الزبون)</small></label><div class="seg" role="radiogroup" aria-label="طريقة البيع">'
    + '<button type="button" role="radio" aria-checked="' + (x.sm !== 'markup') + '" class="' + (x.sm !== 'markup' ? 'on' : '') + '" data-v16="apSm" data-v="comm">عمولة من المورد</button>'
    + '<button type="button" role="radio" aria-checked="' + (x.sm === 'markup') + '" class="' + (x.sm === 'markup' ? 'on' : '') + '" data-v16="apSm" data-v="markup">زيادة على السعر</button></div>'
    + (x.sm === 'markup'
      ? '<div class="fld" style="margin-top:10px"><label for="apSc">سعر المورد بالدولار (ما ندفعه له عن القطعة)</label><input id="apSc" type="text" inputmode="decimal" dir="ltr" value="' + esc(String(x.sc)) + '" placeholder="0.00"><div class="hint" id="apScHint">ربحنا = سعر البيع ناقص سعر المورد. المورد يقبض سعره كاملًا.</div></div>'
      : '<div class="hint">نأخذ من المورد ' + (typeof prodCommPct === 'function' ? ltr(prodCommPct({cat:cat, sup:A.sup || p.sup}) + '%') : '') + ' من سعر البيع (نسبة صنف «' + esc((catById(cat) || {}).n || 'المنتج') + '»، أو النسبة المتفق عليها مع المورد).</div>')
    + '</div>';
  const pkBox = '<div class="fld"><label for="apPk">حجم الطرد <small>(يحدد أجرة الشحن)</small></label><select id="apPk">'
    + [['s', 'صغير: حتى 40×60×60 سم'], ['m', 'وسط: ضعف الصغير'], ['l', 'غسالة أو جلاية وما يشبههما'], ['xl', 'براد وما يشبهه'], ['f', 'أثاث بيت: طقم جلوس أو غرفة نوم']].map(function(o){ return '<option value="' + o[0] + '"' + (x.pk === o[0] ? ' selected' : '') + '>' + o[1] + ' · ' + usd[o[0]] + '$</option>'; }).join('')
    + '</select></div>'
    + '<label class="chk2" style="margin:0 0 10px"><input type="checkbox" id="apNoFree"' + (x.nofree ? ' checked' : '') + '><span>لا يدخل في الشحن المجاني <small class="muted">(القطعة فوق 50$ مستثناة تلقائيًا)</small></span></label>';
  return saleBox + pkBox
    + '<div class="fld"><label for="apBr">الشركة المنتجة أو الماركة <small>(اختياري)</small></label><input id="apBr" type="text" value="' + esc(x.brand) + '"></div>'
    + '<label class="chk2" style="margin:0 0 10px"><input type="checkbox" id="apSB"' + (x.showBrand ? ' checked' : '') + '><span>أظهر اسم الشركة المنتجة للزبون تحت اسم المنتج (بطلب المورد)</span></label>'
    + '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="apWt">الوزن مع التغليف (كغ)</label><input id="apWt" type="text" inputmode="decimal" dir="ltr" value="' + esc(String(x.w)) + '" placeholder="0.5"></div>'
    + '<div class="fld" style="flex:1"><label for="apOrig">مصدر الشحن <small>(داخلي)</small></label><select id="apOrig"><option value="">من سوريا</option><option value="tr"' + (x.orig === 'tr' ? ' selected' : '') + '>من تركيا</option></select></div></div>'
    + '<label class="chk2" style="margin:0 0 6px"><input type="checkbox" id="apBig"' + (x.big ? ' checked' : '') + '><span>حجم كبير</span></label><label class="chk2" style="margin:0 0 10px"><input type="checkbox" id="apFrag"' + (x.frag ? ' checked' : '') + '><span>قابل للكسر أو سائل</span></label>'
    + '<div class="fld"><label for="apVid">رابط فيديو المنتج <small>(اختياري)</small></label><input id="apVid" type="url" dir="ltr" value="' + esc(x.video) + '" placeholder="https://"></div>';
}
function apExtra(){
  const x = (S.ap && S.ap.x) || {};
  return {brand:String(x.brand || '').trim().slice(0, 60), showBrand:!!x.showBrand, w:Number(x.w) > 0 ? Math.round(Number(x.w) * 100) / 100 : 0, big:!!x.big, frag:!!x.frag, orig:x.orig === 'tr' ? 'tr' : '', video:/^https?:\/\//.test(x.video || '') ? String(x.video).slice(0, 300) : '',
    pk:EblaShip.PK_ORDER.indexOf(x.pk) > -1 ? x.pk : 's', sm:x.sm === 'markup' && Number(x.sc) > 0 ? 'markup' : 'comm', sc:x.sm === 'markup' && Number(x.sc) > 0 ? Math.round(Number(x.sc) * 100) / 100 : 0, nofree:!!x.nofree};
}

/* ---------- المورد ---------- */
function supPerm(){ return (S.supperm || {})[MY_SUP] === 'edit' ? 'edit' : 'view'; }
function supEditsHtml(){
  const mine = S.supEdits.filter(function(x){ return x.sup === MY_SUP; }).slice(0, 8), st = {new:'بانتظار الموافقة', ok:'تمت الموافقة', rej:'مرفوض'};
  return '<div class="fsec card"><h3>' + ic('shield', 20) + 'صلاحيتك: ' + (supPerm() === 'edit' ? 'تعديل' : 'مراقبة فقط') + '</h3>'
    + (supPerm() === 'edit' ? '<p style="font-size:14px">غيّر التوفر من «منتجاتي». الأسعار والمنتجات الجديدة تُرسل لإيبلا شوب للموافقة.</p><button class="btn sm" data-act="seNew">' + ic('plus', 16, 2.6) + 'اقترح منتجًا أو سعرًا</button>'
      + mine.map(function(x){ const p = x.pid ? PMAP[x.pid] : null; return '<div class="teamrow"><span><b>' + esc(p ? p.n : (x.data || {}).n || 'منتج جديد') + '</b><small>' + fmtDate(x.at) + '</small></span><span class="badge ' + (x.st === 'ok' ? 'bd-grn' : x.st === 'rej' ? 'bd-red' : 'bd-acc') + '">' + st[x.st] + '</span></div>'; }).join('')
      : '<p style="font-size:14px">ترى منتجاتك وطلباتك وكشف حسابك. لطلب صلاحية التعديل تواصل مع إيبلا شوب.</p>') + '</div>';
}
function vSup(){
  const out = vSup0();
  if (!SERVER) return out;
  out.html = out.html.replace('<div class="fsec card"><h3>' + ic('shield', 20) + 'كيف نعمل معًا</h3>', supEditsHtml() + '<div class="fsec card"><h3>' + ic('shield', 20) + 'كيف نعمل معًا</h3>');
  return out;
}
function vStock(){
  const out = vStock0();
  if (!SERVER) return out;
  if (supPerm() !== 'edit') out.html = out.html.replace('<div class="pick card" id="stList">', '<p class="pnote" style="color:var(--red)">' + ic('info', 16) + 'حسابك للمراقبة فقط، ولا تستطيع تغيير التوفر.</p><div class="pick card ro" id="stList">');
  else out.html = out.html.replace('<div class="pick card" id="stList">', '<div class="pad"><button class="btn sm line" data-act="seNew">' + ic('plus', 16, 2.6) + 'اقترح منتجًا أو سعرًا</button></div><div class="pick card" id="stList">');
  return out;
}
function sheetSupEdit(){
  const mine = PRODUCTS.filter(function(p){ return p.sup === MY_SUP; });
  openSheet('اقتراح لإيبلا شوب', '<div class="fld"><label for="sePid">المنتج</label><select id="sePid"><option value="">منتج جديد</option>' + mine.map(function(p){ return '<option value="' + p.id + '">' + esc(p.n) + ' · ' + p.p + '$</option>'; }).join('') + '</select></div>'
    + '<div class="fld"><label for="seN">الاسم</label><input id="seN" type="text"></div><div class="fld"><label for="seP">السعر بالدولار</label><input id="seP" type="text" inputmode="decimal" dir="ltr"></div>'
    + '<div class="fld"><label for="seZ">المقاسات <small>(اختياري)</small></label><input id="seZ" type="text" dir="ltr" placeholder="S, M, L"></div><div class="fld"><label for="seD">الوصف</label><textarea id="seD"></textarea></div>'
    + '<div class="fld"><label>صورة <small>(للمنتج الجديد)</small></label><input type="file" accept="image/*" id="seImg"></div><button class="btn" data-act="seSend">أرسل الاقتراح</button>');
  S.seImg = '';
}

/* ---------- الأحداث ---------- */
function setPath(path, v){ const ks = path.split('.'); let o = S.set; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]] = (o[ks[i]] && typeof o[ks[i]] === 'object') ? o[ks[i]] : {}; o[ks[ks.length - 1]] = v; }
screenEl.addEventListener('change', function(e){
  const t = e.target;
  if (t.dataset.sf){
    let v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.num) v = Number(String(v).replace(',', '.')) || 0;
    setPath(t.dataset.sf, v);
    if (t.dataset.sf === 'areasTxt') S.set.areas = String(v).split('\n').map(function(l){ const c = l.split(/[,،]/).map(function(x){ return x.trim(); }); return /^[a-z][a-z0-9_]{1,19}$/.test(c[0] || '') && c[1] ? {id:c[0], n:c[1], t:'hand'} : null; }).filter(Boolean);
    persist(); toast('حُفظ'); return;
  }
  if (t.dataset.act2 === 'carName'){ shipCfg().carriers[+t.dataset.i].n = t.value.trim().slice(0, 40); persist(); return; }
  if (t.dataset.act2 === 'carOn'){ shipCfg().carriers[+t.dataset.i].on = t.checked; persist(); toast('حُفظ'); return; }
  if (t.dataset.perm){ const p = Object.assign({}, S.supperm || {}); p[t.dataset.perm] = t.value; S.supperm = p; syncDocs([{coll:'kv', id:'supperm', data:p}]).then(function(){ toast('حُفظت الصلاحية'); }); return; }
  if (t.dataset.csvin !== undefined && t.files && t.files[0]){ const i = t.dataset.csvin, fr = new FileReader(); fr.onload = function(){ const ta = $('#csv-' + i); if (ta) ta.value = String(fr.result).replace(/^﻿/, ''); toast('اضغط «احفظ الجدول»'); }; fr.readAsText(t.files[0]); return; }
  if (S.ap && /^ap(Pk|NoFree)$/.test(t.id)){ const x = S.ap.x = S.ap.x || {}; if (t.id === 'apPk') x.pk = t.value; else x.nofree = t.checked; }
  if (S.ap && /^ap(Br|SB|Wt|Orig|Big|Frag|Vid)$/.test(t.id)){
    const x = S.ap.x = S.ap.x || {};
    ({apBr:function(){ x.brand = t.value; }, apSB:function(){ x.showBrand = t.checked; }, apWt:function(){ x.w = t.value; }, apOrig:function(){ x.orig = t.value; }, apBig:function(){ x.big = t.checked; }, apFrag:function(){ x.frag = t.checked; }, apVid:function(){ x.video = t.value; }})[t.id]();
  }
});
screenEl.addEventListener('input', function(e){ const t = e.target; if (S.ap && /^ap(Br|Wt|Vid|Sc)$/.test(t.id)){ const x = S.ap.x = S.ap.x || {}; x[{apBr:'brand', apWt:'w', apVid:'video', apSc:'sc'}[t.id]] = t.value; } });
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-act]'); if (!t || !screenEl.contains(t) || !SERVER) return;
  const a = t.dataset.act, s = function(){ return shipCfg(); }, val = function(id){ return (($('#' + id) || {}).value || '').trim(); };
  if (a === 'carAdd'){ s().carriers.push({id:'c' + Date.now().toString(36).slice(-5), n:'شركة شحن', on:true, rates:[]}); persist(); refresh(); return; }
  if (a === 'carDel'){ s().carriers.splice(+t.dataset.i, 1); persist(); refresh(); return; }
  if (a === 'carSave' || a === 'trSave'){
    const tr = a === 'trSave', r = EblaShip.parseCsv((($(tr ? '#csv-tr' : '#csv-' + t.dataset.i)) || {}).value, AREAS.map(function(x){ return x.id; }), tr);
    if (r.errs.length){ toast(r.errs.slice(0, 2).join(' · ')); return; }
    if (tr) s().tr.rates = r.rows; else s().carriers[+t.dataset.i].rates = r.rows;
    persist(); refresh(); toast('حُفظ الجدول: ' + r.rows.length + ' سطر'); return;
  }
  if (a === 'ruleAdd'){
    const ty = val('rlT'), v = val('rlV'), r = {id:'r' + Date.now().toString(36).slice(-5), t:ty, pct:Number(val('rlP')) || 100, by:val('rlBy'), from:val('rlF'), to:val('rlTo'), areas:val('rlA') ? val('rlA').split(/[,،]/).map(function(x){ return x.trim(); }).filter(Boolean) : []};
    if (ty === 'min'){ r.v = Number(v); if (!(r.v > 0)){ toast('اكتب المبلغ بالدولار'); return; } }
    else if (ty === 'coupon'){ r.code = v.toUpperCase(); if (!r.code){ toast('اكتب الرمز'); return; } }
    else { r.ids = v.split(/[,،]/).map(function(x){ return x.trim(); }).filter(Boolean); if (!r.ids.length){ toast('اكتب الرموز'); return; } }
    s().rules.push(r); persist(); refresh(); toast('أُضيفت القاعدة'); return;
  }
  if (a === 'ruleDel'){ s().rules.splice(+t.dataset.i, 1); persist(); refresh(); return; }
  if (a === 'shipTest'){
    const area = val('tsA'), w = Number(val('tsW')) || 0.5, o = $('#tsOut');
    const lines = s().carriers.map(function(c){ const q = EblaShip.quote([{p:{id:'x', w:w}, q:1}], {ship:{carriers:[c], rules:[]}}, {area:area, pay:'cod', rate:RATE, sub:0}); return esc(c.n) + ': ' + (q.none || !(c.rates || []).length ? 'لا تخدم' : moneyT(q.fee) + ' (' + q.days + ' أيام)'); });
    if (o) o.innerHTML = lines.join('<br>'); return;
  }
  if (a === 'drawPrev' || a === 'drawDo'){
    apiCall('POST', '/api/draw', a === 'drawPrev' ? {preview:true} : {}).then(function(r){
      if (a === 'drawPrev'){ toast('المشاركون هذا الشهر: ' + r.n + (r.winner ? ' · أُجري السحب: ' + r.winner.name : '')); return; }
      S.draws = Object.assign({}, S.draws, {[r.ym]:r.winner}); refresh(); toast('الفائز: ' + r.winner.name + ' من ' + r.n + ' مشاركين');
    }).catch(function(e2){ toast(e2.message); }); return;
  }
  if (a === 'revOk' || a === 'revHide'){ const d = Object.assign({}, S.rev[t.dataset.id], a === 'revOk' ? {ok:true} : {ok:false, hidden:true}); S.rev[t.dataset.id] = d; syncDocs([{coll:'reviews', id:t.dataset.id, data:d}]); return; }
  if (a === 'qaAns' || a === 'qaHide'){
    const x = S.qa.find(function(q){ return q.no === t.dataset.no; }); if (!x) return;
    const d = Object.assign({}, x, a === 'qaAns' ? {a:val('qa-' + x.no), ok:true} : {ok:false});
    if (a === 'qaAns' && !d.a){ toast('اكتب الجواب'); return; }
    Object.assign(x, d); syncDocs([{coll:'qa', id:x.no, data:d}]); return;
  }
  if (a === 'seOk' || a === 'seRej'){ apiCall('POST', '/api/supedit/' + t.dataset.no + '/' + (a === 'seOk' ? 'ok' : 'rej'), a === 'seOk' ? {cat:(($('#secat-' + t.dataset.no) || {}).value || '')} : undefined).then(function(r){ const i = S.supEdits.findIndex(function(x){ return x.no === r.doc.no; }); if (i > -1) S.supEdits[i] = r.doc; toast(a === 'seOk' ? 'تمت الموافقة' : 'رُفض'); pull(); refresh(); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'trkSave'){ const o = findOrder(t.dataset.no); if (!o) return; o.carrierName = val('trC'); o.trk = val('trN'); o.trkSt = val('trS'); persist(); toast('حُفظ · يظهر للزبون'); return; }
  if (a === 'custReset'){ apiCall('POST', '/api/custs/reset', {phone:t.dataset.ph}).then(function(r){ openSheet('كلمة سر مؤقتة', '<p style="font-size:15px">' + esc(r.name) + ': <b dir="ltr" style="font-size:20px">' + r.pass + '</b></p><a class="btn" style="margin-top:10px" target="_blank" rel="noopener" href="' + waLink(r.phone, 'أهلًا ' + r.name + '، كلمة السر المؤقتة لحسابك في إيبلا شوب: ' + r.pass + '\nغيّرها من «إعدادات الحساب» بعد الدخول.') + '">' + ic('wa', 20) + 'أرسلها عبر واتساب</a>'); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'seNew'){ sheetSupEdit(); return; }
});
layer.addEventListener('change', function(e){ if (e.target.id === 'seImg' && e.target.files && e.target.files[0]) readImage(e.target.files[0], 1200, 0.85, function(d){ S.seImg = d || ''; toast(d ? 'أُرفقت الصورة' : 'تعذّرت قراءة الصورة'); }); });
layer.addEventListener('click', function(e){
  const t = e.target.closest('[data-act=seSend]'); if (!t) return;
  const val = function(id){ return (($('#' + id) || {}).value || '').trim(); };
  t.disabled = true;
  apiCall('POST', '/api/supedit', {pid:val('sePid'), n:val('seN'), p:val('seP'), sizes:val('seZ') || undefined, d:val('seD') || undefined, img:S.seImg || ''}).then(function(r){ S.supEdits.unshift(r.doc); closeSheet(true); refresh(); toast('أُرسل الاقتراح · بانتظار موافقة إيبلا شوب'); }).catch(function(e2){ toast(e2.message); t.disabled = false; });
});

/* آخر ملف في js/team.js: تغليف دوال الإدارة التي كانت في fix12.js. الدوال المساعدة (apColorsHtml وغيرها) باقية في fix12.js */
if (typeof apExtraHtml === 'function') apExtraHtml = (function(prev){ return function(A){ return prev(A) + apColorsHtml(A); }; })(apExtraHtml);
if (typeof apExtra === 'function') apExtra = (function(prev){
  return function(){
    const f = prev() || {}, A = S.ap;
    if (A && Array.isArray(A.colors)){
      const imgs = apImgsNow(A);
      const list = A.colors.filter(function(c){ return String(c.n || '').trim(); }).map(function(c){ return [String(c.n).trim().slice(0, 30), c.hex || '#cccccc', imgs[Math.min(c.i, imgs.length - 1)] || imgs[0] || '']; });
      f.colors = list.length ? list : null;
    }
    return f;
  };
})(apExtra);
apDraft = (function(prev){ return function(){ prev(); if (S.ap && route.indexOf('ap-') === 0) apColorsRead(); }; })(apDraft);
vAP = (function(prev){
  return function(id){
    const out = prev(id);
    if (out && out.html && id !== 'new' && SERVER) out.html = out.html.replace('<button class="sr" type="submit">حفظ</button></form>', '<button class="sr" type="submit">حفظ</button></form>' + apVisCard(id));
    return out;
  };
})(vAP);

/* ================= إيبلا شوب جملة: لوحة الإدارة (تُحمَّل مع js/team) ================= */

/* ---------- نموذج المنتج: سعر التصدير، وحدة البيع، عدد القطع، أقل كمية ---------- */
apState = (function(prev){
  return function(id){
    const fresh = !(S.ap && S.ap.id === id), A = prev(id);
    if (fresh && A){
      const p = id === 'new' ? null : PMAP[id];
      A.cur = 'usd';
      if (p && p.ps && !p.p) A.price = String(Math.round(p.ps) / 100);
      A.pe = p && p.pe ? String(p.pe) : ''; A.unit = (p && p.unit) || ''; A.upc = p && p.upc ? String(p.upc) : ''; A.moq = p && p.moq ? String(p.moq) : '';
    }
    return A;
  };
})(apState);
apExtraHtml = (function(prev){
  return function(A){
    const units = ['سيرية', 'دزينة', 'كرتونة', 'طقم', 'قطعة', 'كيلو'];
    return '<div class="fsec card jm-ap"><h3>' + ic('box', 20) + 'الجملة</h3>'
      + '<div class="fld"><label for="apPe">سعر التصدير بالدولار <small>(لتجار خارج سوريا. إن تُرك فارغًا يرون السعر المحلي)</small></label><input id="apPe" type="text" inputmode="decimal" dir="ltr" value="' + esc(A.pe || '') + '" placeholder="0"></div>'
      + '<div class="fld"><label for="apUnit">وحدة البيع <small>(السعر فوق هو سعر الوحدة)</small></label><input id="apUnit" type="text" value="' + esc(A.unit || '') + '" placeholder="سيرية، دزينة، كرتونة…"><div class="qz">' + units.map(function(u){ return '<button type="button" class="chip" data-jma="unit" data-v="' + u + '">' + u + '</button>'; }).join('') + '</div></div>'
      + '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="apUpc">عدد القطع في الوحدة</label><input id="apUpc" type="text" inputmode="numeric" dir="ltr" value="' + esc(A.upc || '') + '" placeholder="6"></div>'
      + '<div class="fld" style="flex:1"><label for="apMoq">أقل كمية للطلب <small>(وحدات)</small></label><input id="apMoq" type="text" inputmode="numeric" dir="ltr" value="' + esc(A.moq || '') + '" placeholder="1"></div></div>'
      + '<p class="muted" style="font-size:12.5px">الأسعار لا يراها إلا التاجر المعتمد: المحلي يرى السعر المحلي، والتصدير يرى سعر التصدير.</p></div>'
      + prev(A);
  };
})(apExtraHtml);
apDraft = (function(prev){
  return function(){
    prev();
    const A = S.ap; if (!A) return;
    const v = function(id){ const e = $('#' + id); return e ? e.value.trim() : null; };
    ['pe', 'unit', 'upc', 'moq'].forEach(function(k){ const x = v('ap' + k.charAt(0).toUpperCase() + k.slice(1)); if (x !== null) A[k] = x; });
    A.cur = 'usd';
  };
})(apDraft);
apExtra = (function(prev){
  return function(){
    const o = prev() || {}, A = S.ap || {};
    o.pe = num(A.pe); o.unit = String(A.unit || '').trim().slice(0, 30); o.upc = parseInt(A.upc, 10) || 0; o.moq = Math.max(1, parseInt(A.moq, 10) || 1);
    return o;
  };
})(apExtra);
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-jma]'); if (!t) return;
  if (t.dataset.jma === 'unit'){ const i = $('#apUnit'); if (i) i.value = t.dataset.v; if (S.ap) S.ap.unit = t.dataset.v; }
});

/* ---------- التجار: موافقة، رفض، إيقاف، ونوع الحساب ---------- */
const JM_ST = {pending:['قيد المراجعة', 'bd-acc'], ok:['معتمد', 'bd-grn'], rej:['مرفوض', 'bd-p'], stop:['موقوف', 'bd-p']};
vACusts = function(){
  if (!S.custs){ S.custs = []; apiCall('GET', '/api/custs').then(function(r){ S.custs = r.custs; refresh(); }).catch(function(e){ toast(e.message); }); }
  const pend = S.custs.filter(function(c){ return c.tr && c.tr.st === 'pending'; }).length;
  const row = function(c){
    const st = JM_ST[c.tr.st] || JM_ST.pending, ex = c.tr.kind === 'export';
    const b = function(act, l, cls){ return '<button type="button" class="btn sm ' + (cls || 'line') + '" data-jmt="' + act + '" data-ph="' + esc(c.phone) + '">' + l + '</button>'; };
    return '<div class="jm-tr card"><div class="h"><b>' + esc(c.shop || c.name) + '</b><span class="badge ' + st[1] + '">' + st[0] + '</span><span class="badge">' + (ex ? 'تصدير' : 'محلي') + '</span></div>'
      + '<small>' + esc(c.name) + ' · <span dir="ltr">' + esc(c.phone) + '</span></small>'
      + '<small>' + esc([c.act, c.city, c.country || 'داخل سوريا'].filter(Boolean).join(' · ')) + '</small>'
      + '<div class="acts">' + (c.tr.st !== 'ok' ? b('ok-local', 'موافقة: محلي', ex ? 'line' : '') + b('ok-export', 'موافقة: تصدير', ex ? '' : 'line') : b(ex ? 'ok-local' : 'ok-export', ex ? 'حوّله لمحلي' : 'حوّله لتصدير'))
      + (c.tr.st === 'ok' ? b('stop', 'إيقاف') : c.tr.st === 'pending' ? b('rej', 'رفض') : '')
      + '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + waLink(c.phone, 'مرحبًا ' + c.name + '، معك إيبلا شوب جملة بخصوص حساب «' + (c.shop || '') + '».') + '">' + ic('wa', 16) + '</a>'
      + (role() === 'owner' ? b('reset', 'كلمة سر مؤقتة', 'ghost') : '') + '</div></div>';
  };
  const h = tb('التجار', {sub:nq(S.custs.length, ['تاجر واحد', 'تاجران', 'تجار', 'تاجرًا']) + (pend ? ' · ' + pend + ' بانتظار الموافقة' : '')})
    + '<div class="hint2">' + ic('info', 18) + '<span>التاجر لا يرى أي سعر قبل موافقتك. «محلي» يرى السعر المحلي، و«تصدير» يرى سعر التصدير. يصله إشعار عند الموافقة.</span></div>'
    + (S.custs.length ? S.custs.map(row).join('') : '<p class="muted" style="padding:16px">لا يوجد تجار مسجّلون بعد.</p>') + '<div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin-custs'), adm:true};
};
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-jmt]'); if (!t) return;
  const a = t.dataset.jmt, ph = t.dataset.ph;
  if (a === 'reset'){ const x = document.createElement('button'); x.dataset.act = 'custReset'; x.dataset.ph = ph; x.style.display = 'none'; t.parentNode.appendChild(x); x.click(); x.remove(); return; }
  const body = a === 'ok-local' ? {st:'ok', kind:'local'} : a === 'ok-export' ? {st:'ok', kind:'export'} : {st:a};
  body.phone = ph; t.disabled = true;
  apiCall('POST', '/api/custs/tr', body).then(function(){ toast(a.indexOf('ok') === 0 ? 'تمت الموافقة، وصارت الأسعار ظاهرة له' : a === 'stop' ? 'أُوقف الحساب' : 'رُفض الطلب'); S.custs = null; refresh(); }).catch(function(x){ toast(x.message); t.disabled = false; });
});

/* ---------- المبالغ في ذمة شركة الشحن بالدولار ---------- */
payRecText = function(o){
  const r = o.payRec || {};
  return (PAY_M[r.m] || '') + (r.m === 'cash' && r.amt ? ' · ' + moneyT(Number(r.amt)) : '') + (r.by === 'ship' && r.m === 'cash' ? ' · ' + (r.handed ? 'وصلت حوالة شركة الشحن' : 'بانتظار حوالة شركة الشحن') : '') + (r.short ? ' · <b style="color:var(--red)">ناقص ' + moneyT(r.short) + '</b>' : '');
};
vACash = (function(prev){
  return function(){
    const out = prev();
    if (out && out.html) out.html = out.html.replace(/<b dir="ltr">([\d,]+)<\/b><span>ل\.س<\/span>/g, function(_, n){ return '<b dir="ltr">' + moneyT(Number(n.replace(/,/g, ''))) + '</b><span>دولار</span>'; })
      .replace(/: ([\d,]+) ل\.س/g, function(_, n){ return ': ' + moneyT(Number(n.replace(/,/g, ''))); });
    return out;
  };
})(vACash);
