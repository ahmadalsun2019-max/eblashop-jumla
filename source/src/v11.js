/* ===== إيبلا شوب 1.1: إشعارات الزبون، تأكيد الطلب الكبير على واتساب، التنبيهات، سجل التعديلات،
   جدول أجور الشحن اليدوي، القائمة الجانبية للّابتوب، تقارير وتصدير، وإضافات الواجهة ===== */

/* ---------- مساعدات ---------- */
function custWa(){ return (S.set && (S.set.waS || S.set.waO)) || ''; }
function hasCoupons(){ return Object.keys(COUPONS).length > 0 || ((S.set && S.set.ship && S.set.ship.rules) || []).some(function(r){ return r.t === 'coupon'; }); }
function shkStrip(){
  return '<a class="shkstrip" href="#chat">' + shk('smile', 38) + '<span class="t"><b>' + L('شيخ الكار', 'Sheikh al-Kar') + '</b><span>' + L('كل غرض بيوصلك مفحوص ومختوم بإيدي', 'Every item is inspected and stamped by me') + '</span></span><span class="go2">' + L('اسألني', 'Ask me') + ic('chev', 16, 2.4) + '</span></a>';
}

/* ---------- إشعارات داخل التطبيق ---------- */
if (!S.notes) S.notes = load(K + 'notes', []);
function unreadNotes(){ const s = load(K + 'nseen', 0); return (S.notes || []).filter(function(n){ return n.at > s; }).length; }
function notesBtn(){ return (S.notes || []).length ? '<a class="ib" href="#notes" aria-label="الإشعارات">' + ic('bell', 22) + dot(unreadNotes()) + '</a>' : ''; }
function applyNotes(docs, full){
  const mine = docs.filter(function(d){ return d.coll === 'notes'; });
  if (full) S.notes = [];
  if (!mine.length){ if (full) save(K + 'notes', S.notes); return false; }
  let fresh = null;
  mine.forEach(function(d){
    const i = S.notes.findIndex(function(x){ return x.id === d.id; });
    if (d.deleted || !d.data){ if (i > -1) S.notes.splice(i, 1); return; }
    const n = Object.assign({id:d.id}, d.data);
    if (i > -1) S.notes[i] = n; else { S.notes.push(n); if (!full) fresh = n; }
  });
  S.notes.sort(function(a, b){ return b.at - a.at; }); S.notes = S.notes.slice(0, 60);
  save(K + 'notes', S.notes);
  if (fresh) toast(fresh.t);
  return true;
}
function vNotes(){
  const seen = load(K + 'nseen', 0), l = S.notes || [];
  save(K + 'nseen', Date.now());
  const link = function(n){ return n.k === 'order' && n.ref ? 'o-' + n.ref : n.k === 'pts' ? 'points' : n.ref && PMAP[n.ref] ? 'p-' + n.ref : ''; };
  const icn = {order:'box', pts:'star', stock:'bell', price:'tag', qa:'chat', rev:'star'};
  const h = tb('الإشعارات', {})
    + (l.length ? '<div class="pick card">' + l.map(function(n){
        const to = link(n), tag = to ? 'a' : 'div';
        return '<' + tag + (to ? ' href="#' + to + '"' : '') + ' class="noterow' + (n.at > seen ? ' new' : '') + '">' + ic(icn[n.k] || 'bell', 20) + '<span><b>' + esc(n.t) + '</b><small>' + ago(n.at) + '</small></span></' + tag + '>';
      }).join('') + '</div>'
      : '<div class="fsec card emptyhome">' + ic('bell', 30, 1.8) + '<b>لا إشعارات بعد</b><p>تظهر هنا حالة طلباتك، ونقاطك، وعودة المنتجات التي طلبت التنبيه عنها.</p></div>')
    + '<div style="height:90px"></div>';
  return {html:h, bottom:nav('account')};
}

/* ---------- الطلب الكبير: تأكيد على واتساب قبل التجهيز، بلا أي دفع مسبق ---------- */
function depConfirm(o){
  if (!o || o.depOk || o.status === 'cancel' || o.status === 'done' || o.status !== 'dep') return '';
  if (isAbroad(o)) return '';  /* خارج سوريا: له زر واتساب خاص في صفحة التأكيد وصفحة الطلب */
  const big = !o.dep;
  if (!big && !o.depFull) return '';
  const txt = big ? orderWaText(o) : 'مرحبًا إيبلا شوب، أؤكد طلبي ' + o.no + ' بقيمة ' + moneyT(o.total) + '، وحوّلت المبلغ عبر شام كاش.';
  return '<div class="fsec card waconf"><h3>' + ic('wa', 20) + (big ? 'أكّد طلبك على واتساب' : 'أكّد التحويل على واتساب') + '</h3><p>'
    + (big ? 'طلبك يزيد على ' + moneyT(syp(bigUsd())) + '، فلا نبدأ تجهيزه قبل أن تؤكده على واتساب. لا يوجد أي دفع مسبق: تدفع عند الاستلام.' : 'نبدأ تجهيز طلبك بعد أن تؤكد التحويل.')
    + '</p><a class="btn wa" target="_blank" rel="noopener" href="' + waLink(custWa(), txt) + '">' + ic('wa', 20) + 'أكّد على واتساب</a></div>';
}
function vDone(){
  const v = vDone0(), o = findOrder(S.lastNo) || myOrders()[0], c = depConfirm(o);
  if (c && v && v.html) v.html = v.html.replace(/(<p class="no">[\s\S]*?<\/p>)/, function(m){ return m + c; });
  return v;
}
function vOrder(no){
  const v = vOrder1(no), o = findOrder(no), c = role() === 'customer' ? depConfirm(o) : '';
  if (c && v && v.html){
    const a0 = v.after;
    v.after = function(){ if (a0) a0(); const top = view.querySelector('.top'); if (top && !view.querySelector('.waconf')) top.insertAdjacentHTML('afterend', c); };
  }
  return v;
}

/* ---------- «أعلمني عند توفره» و«نبّهني إذا نزل السعر» ---------- */
function alertReq(pid, kind){
  if (!SERVER){ toast('حسنًا، سنُعلمك'); return; }
  apiCall('POST', '/api/alert', {pid:pid, kind:kind}).then(function(){
    toast(kind === 'stock' ? 'حسنًا، يصلك إشعار داخل التطبيق عند توفره' : 'حسنًا، يصلك إشعار داخل التطبيق إذا نزل السعر');
  }).catch(function(e){ toast(e.message); });
}

/* ---------- شوهدت مؤخرًا، السلة الفارغة، عرض اليوم ---------- */
function seenAdd(id){ const l = [id].concat(load(K + 'seen', []).filter(function(x){ return x !== id; })).slice(0, 12); save(K + 'seen', l); }
function recentSec(){
  const l = load(K + 'seen', []).map(function(id){ return PMAP[id]; }).filter(function(p){ return p && visibleP(p); });
  return l.length >= 2 ? '<div class="sec"><h3>شوهدت مؤخرًا</h3></div>' + row('rSeen', l) : '';
}
function vProduct(p){
  if (p && p.id) seenAdd(p.id);
  const v = vProduct1(p);
  if (v && v.html && p && SERVER) v.html = v.html.replace('<h3 class="h4">شارك المنتج</h3>', '<button type="button" class="btn sm line" style="margin:12px 16px 0" data-v11="palert" data-id="' + esc(p.id) + '">' + ic('bell', 18) + 'نبّهني إذا نزل السعر</button><h3 class="h4">شارك المنتج</h3>');
  return v;
}
function vCart(){
  const v = vCart1();
  if (!S.cart.length && v && v.html){
    const l = bestIds().slice(0, 6).map(function(id){ return PMAP[id]; }).filter(Boolean);
    if (l.length) v.html += '<div class="sec"><h3>ممكن يعجبك</h3></div>' + grid(l) + '<div style="height:90px"></div>';
  }
  return v;
}
function dealSec(){
  const d = S.set && S.set.deal; if (!d || !d.pid || !d.until) return '';
  const code = String(d.pid).trim(), p = PMAP[code] || PRODUCTS.find(function(x){ return String(x.pub || '').toLowerCase() === code.toLowerCase(); }), end = new Date(d.until).getTime();
  if (!p || !visibleP(p) || !(end > Date.now())) return '';
  return '<a class="dealbox" href="#p-' + p.id + '"><img src="' + esc(imgSrc(p)) + '" alt=""><span class="t"><small>' + ic('fire', 16, 2.2) + 'عرض اليوم</small><b>' + esc(pN(p)) + '</b><span class="pr">' + money(p.ps ? p.ps : syp(p.p)) + (p.o ? '<s>' + moneyT(syp(p.o)) + '</s>' : '') + '</span></span><span class="cd" dir="ltr" data-cd="' + end + '"></span></a>';
}
function cdTick(){
  document.querySelectorAll('[data-cd]').forEach(function(el){
    const s = Math.max(0, Math.floor((+el.dataset.cd - Date.now()) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    el.textContent = h > 72 ? Math.floor(h / 24) + ' يوم' : String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  });
}
setInterval(cdTick, 1000);

/* ---------- حجم الخط، الإشعارات، الخروج من كل الأجهزة ---------- */
function applyFz(){ const z = load(K + 'fz', 0); document.documentElement.classList.toggle('fz1', z === 1); document.documentElement.classList.toggle('fz2', z === 2); }
applyFz();
function vAccount(){
  const v = vAccount1(); if (!v || !v.html) return v;
  const z = load(K + 'fz', 0), n = unreadNotes();
  const card = '<div class="fsec card"><h3>' + ic('gear', 20) + 'العرض والإشعارات</h3>'
    + (SERVER ? '<a class="btn sm line" href="#notes" style="margin-bottom:12px">' + ic('bell', 18) + 'الإشعارات' + (n ? ' (' + n + ')' : '') + '</a>' : '')
    + '<div class="fld"><label>حجم الخط</label><div class="fzseg">' + [[0, 'عادي'], [1, 'أكبر'], [2, 'كبير جدًا']].map(function(o){ return '<button type="button" data-v11="fz" data-v="' + o[0] + '"' + (z === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div></div>'
    + (SERVER && S.me ? '<button type="button" class="btn sm ghost" data-v11="outall" style="margin-top:8px">' + ic('lock', 18) + 'تسجيل الخروج من كل الأجهزة الأخرى</button>' : '') + '</div>';
  v.html = v.html.replace(/<div style="height:\d+px"><\/div>\s*$/, '') + card + '<div style="height:90px"></div>';
  return v;
}

/* ---------- المفضلة تتبع الحساب ---------- */
if (SERVER) setInterval(function(){
  if (!API.ready) return;
  if (!isCust()){ API.favJ = undefined; return; }
  if (API.favJ === undefined){
    const srv = (S.me && S.me.favs) || [];
    srv.forEach(function(id){ if (S.favs.indexOf(id) < 0) S.favs.push(id); });
    API.favJ = JSON.stringify(srv); save(K + 'favs', S.favs);
  }
  const j = JSON.stringify(S.favs || []);
  if (j !== API.favJ){ API.favJ = j; apiCall('POST', '/api/cust/update', {favs:S.favs}).catch(function(){}); }
}, 4000);

/* ---------- يفتح المتجر بآخر نسخة محفوظة عند انقطاع الإنترنت ---------- */
if (SERVER && 'serviceWorker' in navigator) window.addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });

/* ================= لوحة الإدارة ================= */
function admMore(){ return SERVER && role() === 'owner' ? '<a href="#admin-audit">' + ic('list', 24) + 'سجل التعديلات<small>من عدّل ماذا ومتى</small></a>' : ''; }
const ADM_PAGES = [['admin', 'chart', 'اللوحة'], ['admin-orders', 'box', 'الطلبات'], ['admin-picking', 'list', 'قائمة التجهيز'], ['admin-delivery', 'truck', 'الشحنات'], ['admin-products', 'tag', 'المنتجات'],
  ['admin-inbox', 'chat', 'الرسائل والتقييمات'], ['admin-custs', 'user', 'الزبائن'], ['admin-cash', 'wallet', 'ذمة شركة الشحن'], ['admin-reports', 'chart', 'التقارير'], ['admin-contracts', 'doc', 'عقود الموردين'],
  ['admin-home', 'home', 'الواجهة الرئيسية'], ['admin-audit', 'list', 'سجل التعديلات'], ['admin-settings', 'gear', 'الإعدادات']];
function admNav(active){
  const pages = ADM_PAGES.filter(function(x){ return !SERVER ? x[0] !== 'admin-audit' && x[0] !== 'admin-custs' : allowedRoute(x[0]) && (x[0] !== 'admin-audit' || role() === 'owner'); });
  return admNav0(active) + '<aside class="admside" aria-label="قائمة الإدارة"><b class="ttl">إيبلا شوب · الإدارة</b>'
    + pages.map(function(x){ return '<a href="#' + x[0] + '"' + (route === x[0] ? ' class="on"' : '') + '>' + ic(x[1], 20) + x[2] + '</a>'; }).join('')
    + '<a href="#home" class="out">' + ic('home', 20) + 'المتجر كما يراه الزبون</a></aside>';
}

/* ---------- سجل التعديلات ---------- */
function auditMore(){
  const A = S.audit; A.busy = true;
  const last = A.rows[A.rows.length - 1];
  apiCall('GET', '/api/audit?limit=150' + (last ? '&before=' + last.at : '')).then(function(r){
    A.rows = A.rows.concat(r.rows); A.done = r.rows.length < 150; A.busy = false; if (route === 'admin-audit') refresh();
  }).catch(function(e){ A.busy = false; toast(e.message); });
}
function vAAudit(){
  if (!S.audit){ S.audit = {rows:[], done:false, busy:true}; auditMore(); }
  const A = S.audit, q = (S.auditQ || '').trim();
  const rows = q ? A.rows.filter(function(r){ return (r.name + ' ' + r.act + ' ' + r.t + ' ' + r.d).indexOf(q) > -1; }) : A.rows;
  const RN = {owner:'المالك', staff:'موظف', supplier:'مورد', courier:'مندوب (ملغى)', agent:'وكيل (ملغى)'};
  const h = tb('سجل التعديلات', {sub:'من عدّل ماذا ومتى · يراه المالك فقط'})
    + '<div class="fsec card"><div style="display:flex;gap:8px"><input type="search" id="audQ" style="flex:1" placeholder="ابحث باسم أو رقم طلب أو كلمة…" value="' + esc(q) + '"><button type="button" class="btn sm line" data-v11="audre">تحديث</button></div></div>'
    + '<div class="pick card">' + (rows.length ? rows.map(function(r){
        return '<div class="audrow"><span class="w"><b>' + esc(r.name || r.by) + '</b><small>' + (RN[r.role] || '') + '</small></span><span class="x"><b>' + esc(r.act) + (r.t ? ' <span dir="ltr">' + esc(r.t) + '</span>' : '') + '</b>'
          + (r.d ? '<small>' + esc(r.d) + '</small>' : '') + '<small class="tm" dir="ltr">' + new Date(r.at).toLocaleString('en-GB', {day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit'}) + '</small></span></div>';
      }).join('') : '<p class="muted" style="padding:14px">' + (A.busy ? 'جارٍ التحميل…' : 'لا يوجد شيء بعد.') + '</p>') + '</div>'
    + (!A.done && !A.busy && rows.length ? '<div style="padding:10px 16px"><button type="button" class="btn sm line" data-v11="audmore">المزيد</button></div>' : '') + '<div style="height:90px"></div>';
  return {html:h, bottom:admNav('admin'), adm:true, after:function(){
    const i = document.getElementById('audQ');
    if (i) i.addEventListener('input', function(){ S.auditQ = i.value; clearTimeout(S.audT); S.audT = setTimeout(function(){ refresh(); const j = document.getElementById('audQ'); if (j){ j.focus(); try { j.setSelectionRange(j.value.length, j.value.length); } catch (e) {} } }, 400); });
  }};
}

/* ---------- جدول أجور الشحن: يُعبّأ ويُعدّل يدويًا ---------- */
const RATE_COLS = [['a', 'المنطقة'], ['w0', 'من كغ'], ['w1', 'إلى كغ'], ['b', 'السعر $'], ['k', 'كل كغ زيادة $'], ['x', 'كبير أو قابل للكسر $'], ['cod', 'تحصيل ثابت $'], ['codP', 'تحصيل %'], ['d', 'المدة (أيام)']];
function rateGrid(c, i){
  return '<div class="rgw"><table class="rg"><tr>' + RATE_COLS.map(function(x){ return '<th>' + x[1] + '</th>'; }).join('') + '<th></th></tr>'
    + (c.rates || []).map(function(r, j){
        return '<tr>' + RATE_COLS.map(function(x){
          const k = x[0], at = ' data-rt="' + i + '" data-r="' + j + '" data-k="' + k + '" aria-label="' + x[1] + '"';
          if (k === 'a') return '<td><select' + at + '>' + AREAS.map(function(a){ return '<option value="' + a.id + '"' + (a.id === r.a ? ' selected' : '') + '>' + esc(a.n) + '</option>'; }).join('') + '</select></td>';
          return '<td><input type="text" dir="ltr" inputmode="' + (k === 'd' ? 'text' : 'decimal') + '" value="' + esc(r[k] === undefined || r[k] === null ? '' : r[k]) + '"' + at + '></td>';
        }).join('') + '<td><button type="button" class="ib" data-v11="ratedel" data-i="' + i + '" data-r="' + j + '" aria-label="حذف السطر">' + ic('trash', 18) + '</button></td></tr>';
      }).join('')
    + '</table></div><div class="acctbtns"><button type="button" class="btn sm" data-v11="rateadd" data-i="' + i + '">' + ic('plus', 16, 2.6) + 'أضف سطرًا</button><button type="button" class="btn sm line" data-v11="rateall" data-i="' + i + '">أضف المناطق الناقصة</button></div>'
    + '<p class="muted" style="font-size:12.5px;margin-top:6px">كل خانة تُحفظ فور تعديلها، ويُحسب بها أي طلب جديد. الأجرة = السعر + (كل كغ زيادة × الكيلوات فوق «من كغ»). للسعر الثابت اترك «كل كغ زيادة» صفرًا. «إلى كغ» صفر تعني بلا حد. منطقة بلا سطر لا تُقبل طلباتها.</p>';
}
function depSettings(){
  if (S.set && !S.set.deal) S.set.deal = {pid:'', until:''};
  return '<div class="fsec card" id="set-dep"><h3>' + ic('wa', 20) + 'الطلب الكبير: تأكيد على واتساب</h3>'
    + '<p class="muted" style="font-size:13px">الطلب الذي يتجاوز الحد لا يُجهَّز قبل أن يؤكده الزبون على واتساب. لا عربون ولا دفع مسبق. الحد المعتمد 50 دولارًا.</p>'
    + '<div style="display:flex;gap:8px">' + inp('bigUsd', 'حد الطلب الكبير (دولار)', {num:1, half:1}) + '</div></div>'
    + '<div class="fsec card" id="set-deal"><h3>' + ic('fire', 20) + 'عرض اليوم</h3><p class="muted" style="font-size:13px">منتج واحد يظهر أعلى الواجهة مع عدّاد تنازلي. اكتب رمز المنتج (مثل SQ1005) ووقت الانتهاء، واتركه فارغًا لإخفائه.</p>'
    + '<div style="display:flex;gap:8px">' + inp('deal.pid', 'رمز المنتج', {half:1}) + '<div class="fld" style="flex:1"><label for="dealUntil">ينتهي في</label><input id="dealUntil" type="datetime-local" dir="ltr" data-v11c="dealuntil" value="' + esc((S.set.deal && S.set.deal.until) || '') + '"></div></div></div>';
}

/* ---------- صفحة الطلب في الإدارة: رسالة حالة جاهزة للزبون ---------- */
function vAO(no){
  const v = vAO1(no), o = findOrder(no); if (!v || !v.html || !o) return v;
  const T = {dep:o.dep ? 'طلبك ' + o.no + ' بانتظار تأكيدك وتحويل المبلغ ' + moneyT(o.dep) + ' عبر شام كاش لنبدأ تجهيزه.' : 'وصلنا طلبك ' + o.no + ' بقيمة ' + moneyT(o.total) + '، والدفع عند الاستلام. هل تؤكده لنبدأ تجهيزه؟', new:'تم تأكيد طلبك ' + o.no + ' وسنبدأ تجهيزه.',
    prep:'طلبك ' + o.no + ' قيد التجهيز والفحص.', way:'سلّمنا طلبك ' + o.no + ' لشركة الشحن' + (o.trk ? '، رقم الشحنة ' + o.trk : '') + '. يصلك ' + etaText(o.placed, o.area) + '، والدفع عند الاستلام: ' + moneyT(toCollect(o)) + '.', done:'وصل طلبك ' + o.no + '. شكرًا لثقتك بإيبلا شوب.', cancel:'أُلغي طلبك ' + o.no + '.'};
  const card = '<div class="fsec card"><h3>' + ic('wa', 20) + 'أخبر الزبون بحالة طلبه</h3>'
    + (o.dep && !o.depOk && o.status === 'dep' ? '<p class="hintw">لا تؤكد الدفعة قبل أن تراها في تطبيق شام كاش عندك. لقطة الشاشة وحدها لا تكفي.</p>' : '')
    + '<a class="btn wa" style="width:100%" target="_blank" rel="noopener" href="' + waLink(o.phone, 'مرحبًا ' + o.name + '، معك إيبلا شوب. ' + (T[o.status] || '')) + '">' + ic('wa', 20) + 'أرسل الحالة على واتساب</a>'
    + '<p class="muted" style="font-size:12.5px;margin-top:6px">يصل الزبون أيضًا إشعار داخل التطبيق عند كل تغيير في الحالة.</p></div>';
  v.html = v.html.replace(/<div style="height:\d+px"><\/div>\s*$/, '') + card + '<div style="height:90px"></div>';
  return v;
}

/* ---------- الزبائن: إضافة أو خصم نقاط ---------- */
function vACusts(){
  const v = vACusts1(), e = S.ptsEd;
  if (e && v && v.html) v.html = v.html.replace('<div class="pick card">', '<div class="fsec card"><h3>' + ic('star', 20) + 'نقاط ' + esc(e.n) + '</h3><div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="ptsN">عدد النقاط <small>(بالسالب للخصم)</small></label><input id="ptsN" type="text" dir="ltr" inputmode="numeric" placeholder="25 أو -10"></div>'
    + '<div class="fld" style="flex:2"><label for="ptsW">السبب</label><input id="ptsW" type="text" placeholder="مثلاً: تعويض عن تأخير"></div></div><div class="acctbtns"><button type="button" class="btn sm" data-v11="ptssave">احفظ</button><button type="button" class="btn sm ghost" data-v11="ptsno">إلغاء</button></div></div><div class="pick card">');
  return v;
}

/* ---------- تقارير إضافية وتصدير لإكسل ---------- */
const ST_N = {dep:'بانتظار التأكيد', new:'جديد', prep:'قيد التجهيز', way:'عند شركة الشحن', done:'وصل', cancel:'ملغى'};
function dlCsv(name, rows){
  const csv = rows.map(function(r){ return r.map(function(c){ c = c === undefined || c === null ? '' : String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], {type:'text/csv;charset=utf-8'})); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
function dayKey(ts){ const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function exportOrders(){
  dlCsv('ebla-orders-' + dayKey(Date.now()) + '.csv', [['رقم الطلب', 'التاريخ', 'الحالة', 'الاسم', 'الهاتف', 'المحافظة', 'العنوان', 'المنتجات', 'قيمة المنتجات', 'الشحن', 'الإجمالي', 'الدفع', 'محوَّل مسبقًا', 'مؤكَّد', 'شركة الشحن', 'رقم الشحنة', 'وصلت الحوالة']].concat(S.orders.map(function(o){
    const a = areaById(o.area);
    return [o.no, dayKey(o.placed), ST_N[o.status] || o.status, o.name, o.phone, a ? a.n : o.area, o.addr || '', o.items.map(function(it){ const p = PMAP[it.id]; return (p ? p.n : it.id) + (it.sz ? ' (' + it.sz + ')' : '') + ' × ' + it.q; }).join(' | '),
      o.sub, o.ship || 0, o.total, o.pay === 'sham' ? 'شام كاش' : 'عند الاستلام', o.dep || 0, o.depOk ? 'نعم' : '', o.carrierName || '', o.trk || '', o.payRec && o.payRec.handed ? 'نعم' : ''];
  })));
}
function exportProducts(){
  dlCsv('ebla-products-' + dayKey(Date.now()) + '.csv', [['الرمز', 'الاسم', 'القسم', 'كود المورد', 'الماركة', 'السعر بالدولار', 'السعر القديم', 'الوزن كغ', 'المقاسات', 'متوفر']].concat(PRODUCTS.map(function(p){
    const c = catById(p.cat);
    return [p.pub || p.id, p.n, c ? c.n : p.cat, p.sup || '', p.brand || '', p.p, p.o || '', p.w || '', (p.sizes || []).join(' '), S.stock[p.id] === false ? 'لا' : 'نعم'];
  })));
}
function vAReports(){
  const v = vAReports0(); if (!v || !v.html) return v;
  const done = S.orders.filter(function(o){ return o.status === 'done'; });
  const days = {}, qty = {}, ar = {}, sup = {};
  done.forEach(function(o){
    const x = days[dayKey(o.delivered || o.placed)] = days[dayKey(o.delivered || o.placed)] || [0, 0]; x[0]++; x[1] += o.total || 0;
    o.items.forEach(function(it){ qty[it.id] = (qty[it.id] || 0) + it.q; const p = PMAP[it.id], k = (p && p.sup) || '—', y = sup[k] = sup[k] || [0, 0]; y[0] += it.q; y[1] += it.ps * it.q; });
  });
  S.orders.forEach(function(o){ if (o.status !== 'done' && o.cancelBy !== 'refused') return; const x = ar[o.area] = ar[o.area] || [0, 0]; x[0]++; if (o.cancelBy === 'refused') x[1]++; });
  const dk = Object.keys(days).sort().reverse().slice(0, 14), top = Object.keys(qty).sort(function(a, b){ return qty[b] - qty[a]; }).slice(0, 10);
  const shipIn = done.reduce(function(s, o){ return s + (o.ship || 0); }, 0), shipCost = done.reduce(function(s, o){ return s + (o.shipCost || 0); }, 0);
  const rr = function(a, b, c){ return '<div class="rrow"><span>' + a + '</span><span>' + b + '</span><b>' + c + '</b></div>'; }, none = '<p class="muted" style="font-size:14px">لا يوجد بعد.</p>';
  const extra = '<div class="fsec card"><h3>' + ic('chart', 20) + 'المبيعات اليومية</h3>' + (dk.length ? dk.map(function(k){ return rr('<span dir="ltr">' + k + '</span>', nq(days[k][0], F.order), money(days[k][1])); }).join('') : none) + '</div>'
    + '<div class="fsec card"><h3>' + ic('fire', 20) + 'الأكثر مبيعًا</h3>' + (top.length ? top.map(function(id){ const p = PMAP[id]; return rr(esc(p ? p.n : id), '', qty[id] + ' قطعة'); }).join('') : none) + '</div>'
    + '<div class="fsec card"><h3>' + ic('store', 20) + 'مبيعات كل مورد</h3>' + (Object.keys(sup).length ? Object.keys(sup).map(function(k){ return rr(esc(SUPS[k] || k), sup[k][0] + ' قطعة', money(sup[k][1])); }).join('') : none) + '</div>'
    + '<div class="fsec card"><h3>' + ic('truck', 20) + 'رفض الاستلام حسب المنطقة</h3>' + (Object.keys(ar).length ? Object.keys(ar).map(function(k){ const a = areaById(k); return rr(esc(a ? a.n : k), ar[k][1] + ' من ' + ar[k][0], Math.round(ar[k][1] * 100 / ar[k][0]) + '%'); }).join('') : none) + '</div>'
    + '<div class="fsec card"><h3>' + ic('truck', 20) + 'الشحن</h3>' + rr('ما دفعه الزبائن', '', money(shipIn)) + rr('التكلفة الفعلية', '', money(shipCost)) + rr('تكلفة الشحن المجاني والعروض', '', money(Math.max(0, shipCost - shipIn))) + '</div>'
    + '<div class="fsec card"><h3>' + ic('doc', 20) + 'تصدير إلى إكسل</h3><div class="acctbtns"><button type="button" class="btn sm" data-v11="expo">الطلبات (' + S.orders.length + ')</button><button type="button" class="btn sm line" data-v11="expp">المنتجات (' + PRODUCTS.length + ')</button></div><p class="muted" style="font-size:12.5px;margin-top:6px">ملف CSV يفتح مباشرة في إكسل بالعربية.</p></div>';
  v.html = v.html.replace(/<div style="height:\d+px"><\/div>\s*$/, '') + extra + '<div style="height:90px"></div>';
  return v;
}

/* ---------- الأحداث ---------- */
document.addEventListener('click', function(e){
  const t = e.target && e.target.closest ? e.target.closest('[data-v11]') : null; if (!t) return;
  const a = t.dataset.v11;
  if (a === 'palert'){ alertReq(t.dataset.id, 'price'); return; }
  if (a === 'fz'){ save(K + 'fz', +t.dataset.v); applyFz(); refresh(); return; }
  if (a === 'outall'){ t.disabled = true; apiCall('POST', '/api/logout-all', {}).then(function(r){ API.tok = r.token; save(K + 'tok', API.tok); toast('تم تسجيل الخروج من كل الأجهزة الأخرى'); }).catch(function(x){ toast(x.message); }).then(function(){ t.disabled = false; }); return; }
  if (a === 'audmore'){ auditMore(); refresh(); return; }
  if (a === 'audre'){ S.audit = null; refresh(); return; }
  if (a === 'expo'){ exportOrders(); return; }
  if (a === 'expp'){ exportProducts(); return; }
  if (a === 'ptsed'){ S.ptsEd = {ph:t.dataset.ph, n:t.dataset.n}; refresh(); window.scrollTo(0, 0); return; }
  if (a === 'ptsno'){ S.ptsEd = null; refresh(); return; }
  if (a === 'ptssave'){
    const gv = function(id){ const el = document.getElementById(id); return el ? String(el.value).trim() : ''; };
    const n = Number(gv('ptsN').replace(/[^\d-]/g, '')), why = gv('ptsW');
    if (!n){ toast('اكتب عدد النقاط'); return; } if (why.length < 3){ toast('اكتب السبب'); return; }
    t.disabled = true;
    apiCall('POST', '/api/custs/points', {phone:S.ptsEd.ph, n:n, why:why}).then(function(r){ toast('رصيده الآن ' + r.pts + ' نقطة'); S.ptsEd = null; S.custs = null; refresh(); }).catch(function(x){ toast(x.message); t.disabled = false; });
    return;
  }
  if (a === 'rateadd' || a === 'ratedel' || a === 'rateall'){
    const c = shipCfg().carriers[+t.dataset.i]; if (!c) return; c.rates = c.rates || [];
    const blank = function(id){ return {a:id, w0:0, w1:0, b:0, k:0, x:0, cod:0, codP:0, d:'2-4'}; };
    if (a === 'rateadd') c.rates.push(blank(AREAS[0].id));
    else if (a === 'ratedel') c.rates.splice(+t.dataset.r, 1);
    else AREAS.forEach(function(ar){ if (!c.rates.some(function(r){ return r.a === ar.id; })) c.rates.push(blank(ar.id)); });
    persist(); refresh(); return;
  }
});
document.addEventListener('change', function(e){
  const t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.rt !== undefined){
    const c = shipCfg().carriers[+t.dataset.rt], r = c && c.rates && c.rates[+t.dataset.r]; if (!r) return;
    const k = t.dataset.k;
    if (k === 'a' || k === 'd') r[k] = String(t.value).trim();
    else { const n = Number(String(t.value).replace(',', '.').replace(/[^\d.]/g, '')); r[k] = n > 0 ? n : 0; t.value = r[k]; }
    persist(); toast('حُفظ السعر');
    return;
  }
  if (t.dataset.v11c === 'dealuntil'){ S.set.deal = S.set.deal || {}; S.set.deal.until = t.value; persist(); toast('حُفظ'); }
});
