/* ---------- events ---------- */
function advanceOrder(o){
  const nx = nextStatus(o); if (!nx) return;
  if (o.status === 'dep'){ o.depOk = true; tg(o.dep ? 'تأكد التحويل للطلب ' + o.no + ' · ' + moneyT(o.dep) : 'أكّد الزبون على واتساب الطلب ' + o.no); }
  setStatus(o, nx);
  if (nx === 'done' && !o.payRec) o.payRec = toCollect(o) ? {m:'cash', cur:'ل.س', amt:String(toCollect(o)), by:'ship'} : {m:'', by:'ship'};
}
function doReset(){
  try { Object.keys(localStorage).forEach(function(k){ if (k.indexOf(K) === 0 || k === 'sq_rate') localStorage.removeItem(k); }); } catch (err) {}
  S.custom.forEach(function(p){ const i = PRODUCTS.indexOf(p); if (i > -1) PRODUCTS.splice(i, 1); delete PMAP[p.id]; });
  Object.keys(ORIG).forEach(function(id){ if (PMAP[id]) Object.assign(PMAP[id], ORIG[id]); });
  setRate(115);
  S.cart = []; S.favs = []; S.coupon = ''; S.stock = {}; S.notify = {}; S.prof = {}; S.chat = []; S.returns = []; S.ready = {}; S.cardN = false;
  S.custom = []; S.ovr = {}; S.set = defaultSet(); S.votes = {}; S.sel = {}; S.ret = {}; S.co = null; S.rq = {}; S.rate = {}; S.ap = null; S.lastNo = ''; S.aoF = 'act'; S.dlvTab = 'way'; S.inbox = 'req';
  S.sups = null; Object.keys(SUPS).forEach(function(k){ delete SUPS[k]; }); Object.assign(SUPS, EMPTY ? {M001:'المورد 1'} : {M011:'مورد 011 · سرمدا', M014:'مورد 014 · الدانا', M020:'مورد 020 · سرمدا', M023:'مورد 023 · الدانا'}); MY_SUP = Object.keys(SUPS)[EMPTY ? 0 : 1];
  seedAll(); persist();
}
screenEl.addEventListener('click', function(e){
  const tgo = e.target.closest('[data-tourgo]');
  if (tgo){ tourGo(tgo.dataset.tourgo); return; }
  const t = e.target.closest('[data-act],[data-go]');
  if (!t || !screenEl.contains(t) || t.disabled) return;
  if (t.tagName === 'A' && t.getAttribute('href') === '#') e.preventDefault();
  if (t.dataset.go){ go(t.dataset.go); return; }
  const a = t.dataset.act, id = t.dataset.id;
  const p = id ? PMAP[id] : null;
  switch (a){
    case 'close': closeSheet(); break;
    case 'back': back(); break;
    case 'tour': sheetTour(); break;
    case 'lang': setLang(LANG === 'en' ? 'ar' : 'en'); break;
    case 'bell': toast('لا توجد إشعارات جديدة · سنُعلمك بكل مرحلة من طلبك'); break;
    case 'car': { const el = $('#' + t.dataset.for); if (el) carGo(el, carIdx(el) + (+t.dataset.dir), true); break; }
    case 'rowmv': { const el = $('#' + t.dataset.for); if (el) rowMove(el, +t.dataset.dir); break; }
    case 'fav': {
      const i = S.favs.indexOf(id), on = i < 0;
      if (on) S.favs.push(id); else S.favs.splice(i, 1);
      persist(); t.classList.toggle('on', on); t.setAttribute('aria-pressed', on);
      toast(on ? 'حُفظ في المفضلة' : 'أُزيل من المفضلة');
      if (route === 'favs') refresh();
      break;
    }
    case 'quick':
      if (!p) break;
      if (p.colors || p.sizes) sheetQuick(p);
      else if (addToCart(p.id, 0, '', 1)) toast('أُضيف إلى السلة', 'عرض السلة', function(){ go('cart'); });
      break;
    case 'qcolor': S.qs.ci = +t.dataset.ci; renderQuick(); break;
    case 'qsize': S.qs.sz = t.dataset.sz; renderQuick(); break;
    case 'qadd': {
      const q = S.qs, qp = PMAP[q.id];
      if (qp.sizes && !q.sz){ const z = $('#qszs'); if (z){ z.classList.remove('shake'); void z.offsetWidth; z.classList.add('shake'); } toast('اختر المقاس أولًا'); break; }
      if (addToCart(q.id, q.ci, q.sz, 1)){ closeSheet(true); toast('أُضيف إلى السلة', 'عرض السلة', function(){ go('cart'); }); }
      break;
    }
    case 'color': { const pp = PMAP[route.slice(2)]; if (!pp) break; S.sel[pp.id].ci = +t.dataset.ci; syncColor(pp); const g = $('#gal'); if (g) carGo(g, +t.dataset.ci, true); break; }
    case 'size': {
      const pp = PMAP[route.slice(2)]; if (!pp) break; S.sel[pp.id].sz = t.dataset.sz;
      $$('#szs button').forEach(function(b){ const on = b.dataset.sz === t.dataset.sz; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const l = $('#zLab'); if (l) l.textContent = t.dataset.sz; break;
    }
    case 'pq': { const pp = PMAP[route.slice(2)]; if (!pp) break; const s = S.sel[pp.id]; s.q = Math.max(jmMoq(pp), Math.min(99999, (Number(s.q) || 0) + (+t.dataset.d))); const qv = $('#pqv'); if (qv){ if (qv.tagName === 'INPUT') qv.value = s.q; else qv.textContent = s.q; } jmQtySum(pp); break; }
    case 'sizeguide': if (p) sheetSize(p); break;
    case 'pickSize': {
      const pp = PMAP[S.qsz]; if (!pp) break; S.sel[pp.id] = S.sel[pp.id] || {ci:0, sz:'', q:1}; S.sel[pp.id].sz = t.dataset.sz;
      closeSheet(true); if (route === 'p-' + pp.id) refresh(); toast('تم اختيار مقاس ' + t.dataset.sz); break;
    }
    case 'addcart': case 'buynow': {
      if (!p) break; const s = S.sel[p.id];
      if (p.sizes && !s.sz){ const z = $('#szs'); if (z){ z.classList.remove('shake'); void z.offsetWidth; z.classList.add('shake'); z.scrollIntoView({block:'center', behavior:'smooth'}); } toast('اختر المقاس أولًا'); break; }
      if (!addToCart(p.id, s.ci, s.sz, s.q)) break;
      if (a === 'buynow') go('checkout'); else toast('أُضيف إلى السلة' + (s.q > 1 ? ' (' + s.q + ')' : ''), 'عرض السلة', function(){ go('cart'); });
      break;
    }
    case 'share': if (p) sheetShare(p); break;
    case 'copyLink': if (p) copyText(SITE + '/p/' + p.pub, 'تم نسخ رابط المنتج'); break;
    case 'retPolicy': sheetRetPolicy(); break;
    case 'notifyP': alertReq(id, 'stock'); break;
    case 'notifyCat': S.notify[id] = !S.notify[id]; persist(); refresh(); if (S.notify[id]) toast('سنُعلمك عند نشر منتجات في هذا القسم'); break;
    case 'filter': S.list.f = t.dataset.v; refresh(); break;
    case 'sort': sheetSort(); break;
    case 'setSort': S.list.sort = t.dataset.v; closeSheet(true); refresh(); break;
    case 'sq': { S.q = t.dataset.q; const i = $('#sIn'); if (i) i.value = S.q; $('#sRes').innerHTML = searchBody(); break; }
    case 'cq': {
      const it = S.cart[+t.dataset.i]; if (!it) break;
      /* الجملة: لا حد أعلى صغير، ولا نزول تحت أقل كمية للمنتج */
      const mq = jmMoq(PMAP[it.id]);
      it.q = Math.min(99999, it.q + (+t.dataset.d));
      if (it.q < mq){ it.q = mq; toast('أقل كمية لهذا المنتج ' + jmQtyText(PMAP[it.id], mq)); }
      persist(); refresh(); updateBadges(); break;
    }
    case 'cdel': removeItem(+t.dataset.i); break;
    case 'rmCoupon': S.coupon = ''; persist(); refresh(); break;
    case 'toCheckout': go('checkout'); break;
    case 'coArea': saveDraft(); coState().area = id; refresh(); break;
    case 'coWhere': { saveDraft(); const c0 = coState(); if (t.dataset.v === 'out'){ c0.area = ABROAD; c0.pay = 'cod'; c0.addr = ''; } else if (c0.area === ABROAD){ c0.area = ''; c0.addr = ''; } refresh(); break; }
    case 'coPay': saveDraft(); coState().pay = t.dataset.v; coState().agree = false; refresh(); break;
    case 'placeOrder': placeOrder(); break;
    case 'invoice': { const o = findOrder(t.dataset.no); if (o) sheetInvoice(o); break; }
    case 'printInv': toast('في النسخة الحقيقية تُطبع على طابعة الملصقات'); break;
    case 'printList': toast('في النسخة الحقيقية تخرج ورقة جاهزة للطباعة'); break;
    case 'advance': {
      const o = findOrder(t.dataset.no); if (!o || advancing) break;
      advancing = o.no; t.disabled = true;
      const iv = setInterval(function(){
        advanceOrder(o); persist();
        if (route === 'o-' + o.no) refresh();
        if (o.status === 'done' || o.status === 'cancel'){ clearInterval(iv); advancing = ''; if (route === 'o-' + o.no) refresh(); toast('وصل الطلب! هكذا يرى الزبون كل مرحلة'); }
      }, 1100);
      break;
    }
    case 'askCancel': sheetConfirm('إلغاء الطلب', 'هل أنت متأكد من إلغاء الطلب ' + id + '؟', 'نعم، ألغِه', 'doCancel', id); break;
    case 'doCancel': { const o = findOrder(id); if (o && canCancel(o)){ setStatus(o, 'cancel'); o.cancelBy = 'me'; tg('ألغى الزبون الطلب ' + o.no); persist(); } closeSheet(true); refresh(); toast('أُلغي الطلب'); break; }
    case 'rateStar': S.rate.stars = +t.dataset.v; { const tx = $('#rateTxt'); if (tx) S.rate.text = tx.value; } refresh(); break;
    case 'sendRate': {
      const o = findOrder(t.dataset.no), tx = $('#rateTxt'); if (!o) break;
      if (tx) S.rate.text = tx.value;
      if (!S.rate.stars){ $('#rateBox').classList.add('bad'); toast('اختر عدد النجوم'); break; }
      o.rating = {stars:S.rate.stars, text:(S.rate.text || '').trim()};
      if (SERVER) srvCreate('fb', {type:'rate', order:o.no, stars:o.rating.stars, text:o.rating.text}).catch(function(){}); else
      S.fb.unshift({type:'rate', order:o.no, stars:o.rating.stars, text:o.rating.text, at:Date.now()});
      tg('تقييم جديد ' + o.no + ' · ' + o.rating.stars + ' من 5' + (o.rating.text ? ' · ' + o.rating.text.slice(0, 60) : ''));
      S.rate = {}; persist(); refresh(); toast('شكراً على تقييمك!'); break;
    }
    case 'startReturn': S.ret = {no:t.dataset.no}; go('returns'); break;
    case 'retOk': S.ret.ok = true; refresh(true); break;
    case 'newReturn': S.ret = {}; refresh(true); break;
    case 'rOrder': S.ret = {no:t.dataset.no, ok:true}; refresh(); break;
    case 'rItem': S.ret.idx = +t.dataset.i; S.ret.sz = ''; S.ret.qty = 1; refresh(); break;
    case 'rQty': { const o = findOrder(S.ret.no), it = o && o.items[S.ret.idx]; if (!it) break; S.ret.qty = Math.max(1, Math.min(it.q, (S.ret.qty || 1) + (+t.dataset.d))); refresh(); break; }
    case 'vote': S.votes[id] = !S.votes[id]; if (!S.votes[id]) delete S.votes[id]; persist(); refresh(); if (S.votes[id]) toast('شكرًا! سجّلنا صوتك لقسم «' + catById(id).n + '»'); break;
    case 'stockSz': {
      if (!p) break; const k = id + '|' + t.dataset.sz, wasOff = S.stock[k] === false;
      if (wasOff) delete S.stock[k]; else S.stock[k] = false;
      persist(); refresh(); toast(wasOff ? 'عاد المقاس ' + t.dataset.sz + ' متوفرًا' : 'نفد المقاس ' + t.dataset.sz + ' فقط، وبقية المقاسات متاحة'); break;
    }
    case 'copyAcct': if (S.set.shamAcct) copyText(S.set.shamAcct, 'تم نسخ رقم الحساب · الصقه في شام كاش'); else toast('يُضاف رقم الحساب من الإعدادات بعد فتحه، ثم يُنسخ بضغطة واحدة'); break;
    case 'saveQr': toast('في التطبيق الحقيقي يُحفظ الرمز في الصور لتفتحه من شام كاش'); break;
    case 'addSup': {
      const v = (($('#supNew') || {}).value || '').trim(); if (!v){ toast('اكتب اسم المورد أولًا'); break; }
      let n = 1; while (SUPS['M' + String(n).padStart(3, '0')]) n++;
      SUPS['M' + String(n).padStart(3, '0')] = v; S.sups = Object.assign({}, SUPS); persist(); refresh(); toast('أُضيف المورد');
      break;
    }
    case 'delSup': { const k = t.dataset.k; if (PRODUCTS.some(function(p){ return p.sup === k; }) || Object.keys(SUPS).length < 2) break; delete SUPS[k]; if (MY_SUP === k) MY_SUP = Object.keys(SUPS)[0]; S.sups = Object.assign({}, SUPS); persist(); refresh(); toast('حُذف المورد'); break; }
    case 'saveAcct': { const v = ($('#shamAcct') || {}).value || ''; S.set.shamAcct = v.trim(); persist(); toast(v.trim() ? 'حُفظ رقم الحساب' : 'أُزيل رقم الحساب'); break; }
    case 'dlvFail': sheetFail(t.dataset.no); break;
    case 'dlvFailDo': {
      const o = findOrder(t.dataset.no), r = t.dataset.v; if (!o) break;
      o.fails = o.fails || []; o.fails.push({r:r, at:Date.now()});
      if (r === 'رفض الاستلام'){ setStatus(o, 'cancel'); o.cancelBy = 'refused'; tg('رفض الزبون استلام ' + o.no + ' · يعود الطلب إلينا مع شركة الشحن'); }
      else tg('شحنة لم تُسلَّم ' + o.no + ' · ' + r);
      persist(); closeSheet(true); refresh(); toast(r === 'رفض الاستلام' ? 'أُلغي الطلب وسُجّل الرفض على رقم الزبون' : 'سُجّلت الملاحظة، وتبقى الشحنة في القائمة'); break;
    }
    case 'cashHand': {
      const list = cashOrders(), now = Date.now(); if (!list.length) break;
      if (SERVER){ srvRemit(list, function(ok, msg){ if (!ok){ toast(msg); return; } refresh(); toast('سُجّل وصول الحوالة'); }); break; }
      list.forEach(function(o){ o.payRec.handed = now; });
      tg('وصلت حوالة شركة الشحن · ' + nq(list.length, F.order)); persist(); refresh(); toast('سُجّل وصول الحوالة'); break;
    }
    case 'apZ': apDraft(); S.ap.sizes = t.dataset.v; refresh(); break;
    case 'pinGo': {
      const z = t.dataset.z, key = z === 'sup' ? 'pinSup' : 'pinAdm', a = (($('#pinIn') || {}).value || '').trim();
      const err = function(m){ const e = $('#pinErr'); if (e) e.textContent = m; const i = $('#pinIn'); if (i){ i.value = ''; try { i.focus(); } catch (x) {} } const j = $('#pinIn2'); if (j) j.value = ''; };
      if (!/^[0-9]{4}$/.test(a)){ err('الرمز 4 أرقام'); break; }
      if (!S.set[key]){
        const b = (($('#pinIn2') || {}).value || '').trim();
        if (a !== b){ err('الرمزان غير متطابقين، أعد المحاولة'); break; }
        S.set[key] = pinHash(a); persist(); UNLOCK[z] = true; refresh(true); toast('حُفظ الرمز السري'); break;
      }
      if (pinHash(a) !== S.set[key]){ err('الرمز غير صحيح'); break; }
      UNLOCK[z] = true; refresh(true); break;
    }
    case 'pinReset': { const k = t.dataset.k; S.set[k] = ''; persist(); if (k === 'pinAdm'){ UNLOCK.adm = false; refresh(true); } else { refresh(); toast('سيُطلب رمز جديد عند فتح لوحة المورد'); } break; }
    case 'pinAdmOn': S.set.pinAdmOn = true; S.set.pinAdm = ''; persist(); UNLOCK.adm = false; refresh(true); break;
    case 'pinAdmOff': S.set.pinAdmOn = false; S.set.pinAdm = ''; persist(); refresh(); toast('أُوقف رمز لوحة الإدارة'); break;
    case 'apImgDel': if (!S.ap || S.aiBusy) break; apDraft(); S.ap.img = ''; S.ap.imgNew = false; S.ap.proc = false; S.ap.cut = undefined; S.ap.ai = {s1:'', s2:''}; refresh(); toast('حُذفت الصورة · صوّر أو اختر صورة جديدة'); break;
    case 'apMoreDel': apDraft(); S.ap.more.splice(+t.dataset.i, 1); refresh(); break;
    case 'rReason': S.ret.reason = t.dataset.v; if (!RET_PAYER[S.ret.reason] && S.ret.type === 'rf') S.ret.type = 'ex'; refresh(); break;
    case 'rType': S.ret.type = t.dataset.v; refresh(); break;
    case 'rSize': S.ret.sz = t.dataset.sz; refresh(); break;
    case 'submitReturn': submitReturn(); break;
    case 'sendReq': sendReq(); break;
    case 'newReq': S.rq = {}; refresh(true); break;
    case 'chip': sendChat(t.dataset.q); break;
    case 'clearChat': S.chat = []; persist(); refresh(); break;
    case 'cardN': S.cardN = !S.cardN; persist(); refresh(); break;
    case 'feedback': sheetFeedback(); break;
    case 'sendFb': {
      const v = ($('#fbIn') || {}).value || '';
      if (!v.trim()){ const er = $('#fbErr'); if (er) er.style.display = 'block'; break; }
      if (SERVER){ srvCreate('fb', {type:'gen', text:v.trim().slice(0, 500)}).then(function(){ closeSheet(true); toast('وصلتنا ملاحظتك، شكرًا!'); }).catch(function(e2){ toast(e2.message); }); break; }
      S.fb.unshift({type:'gen', text:v.trim().slice(0, 500), at:Date.now()}); tg('ملاحظة جديدة من زبون: ' + v.trim().slice(0, 60));
      persist(); closeSheet(true); toast('وصلتنا ملاحظتك، شكرًا!'); break;
    }
    case 'askReset': sheetConfirm(EMPTY ? 'مسح كل البيانات' : 'إعادة ضبط', EMPTY ? 'سيُمسح كل ما أدخلته على هذا الجهاز: المنتجات والطلبات والموردون والإعدادات. لا يمكن التراجع.' : 'ستعود النسخة التجريبية كما كانت أول مرة: السلة والطلبات والمنتجات التي أضفتها والإعدادات.', 'امسح وابدأ من جديد', 'doReset'); break;
    case 'doReset': doReset(); closeSheet(true); stack = []; pendingFn = function(){ toast(EMPTY ? 'مُسحت كل البيانات' : 'عادت النسخة التجريبية كما كانت أول مرة'); }; go('home'); break;
    case 'ready': { const k = t.dataset.k; S.ready[k] = !S.ready[k]; persist(); refresh(); break; }
    case 'stock': {
      if (!p) break;
      const on = oos(id); if (on) delete S.stock[id]; else S.stock[id] = false;
      persist(); refresh(); toast(on ? 'عاد «' + p.n + '» متوفرًا في التطبيق' : 'أصبح «' + p.n + '» نافدًا، ولا يمكن لأحد طلبه'); break;
    }
    case 'copyStmt': {
      const lines = supLines().filter(function(l){ return l.ready; }), sale = lines.reduce(function(s, l){ return s + l.sale; }, 0), comm = linesComm(lines);
      copyText('كشف إيبلا شوب · مورد 014\n' + lines.map(function(l){ return DAYS[l.d.getDay()] + ' ' + l.d.getDate() + '/' + (l.d.getMonth() + 1) + ' · ' + l.p.n + ' × ' + l.q + ' = ' + moneyT(l.sale); }).join('\n') + '\nالمبيعات: ' + moneyT(sale) + '\nعمولة إيبلا شوب: ' + moneyT(comm) + '\nالصافي: ' + moneyT(sale - comm), 'تم نسخ الكشف');
      break;
    }
    /* admin */
    case 'aoF': S.aoF = t.dataset.v; if (route === 'admin-orders') refresh(true); else { e.preventDefault(); go('admin-orders'); } break;
    case 'aoDepOk': { const o = findOrder(t.dataset.no); if (o && o.status === 'dep'){ advanceOrder(o); persist(); refresh(); toast(o.dep ? 'تم تأكيد المبلغ وأصبح الطلب جاهزًا للتجهيز' : 'سُجّل تأكيد الزبون وأصبح الطلب جاهزًا للتجهيز'); } break; }
    case 'aoNext': { const o = findOrder(t.dataset.no); if (o && (o.status === 'new' || o.status === 'prep')){ advanceOrder(o); if (o.status === 'way') tg('سُلّم الطلب ' + o.no + ' لشركة الشحن'); persist(); refresh(); toast(o.status === 'prep' ? 'أصبح الطلب مجهّزًا' : 'أُضيف إلى الشحنات. اكتب رقم الشحنة ليظهر للزبون'); } break; }
    case 'aoCancel': { const o = findOrder(id); if (!o) break; sheetConfirm('إلغاء الطلب ' + o.no, 'سيُلغى الطلب من قِبلنا' + (paidAhead(o) || o.status === 'dep' ? '، وإذا حوّل الزبون أي مبلغ فسيُعاد إليه كاملًا.' : '.'), 'نعم، ألغِه', 'aoDoCancel', o.no); break; }
    case 'aoDoCancel': { const o = findOrder(id); if (o){ setStatus(o, 'cancel'); o.cancelBy = 'us'; tg('ألغينا الطلب ' + o.no + (paidAhead(o) ? ' · يجب إعادة ' + moneyT(paidAhead(o)) : '')); persist(); } closeSheet(true); refresh(); toast('أُلغي الطلب'); break; }
    case 'dlvTab': S.dlvTab = t.dataset.v; refresh(true); break;
    case 'dlvTrk': { const o = findOrder(t.dataset.no), box = $('#dl-' + t.dataset.no), ti = box && box.querySelector('[data-f="trk"]'); if (!o || !ti) break; const v = ti.value.trim().slice(0, 40); if (!v){ toast('اكتب رقم الشحنة من وصل الشركة'); try { ti.focus(); } catch (e) {} break; } o.trk = v; if (!o.carrierName && setv('shipCo')) o.carrierName = String(setv('shipCo')).slice(0, 80); persist(); refresh(); toast('حُفظ رقم الشحنة ويظهر للزبون'); break; }
    case 'dlvDone': dlvDone(t.dataset.no); break;
    case 'apCur': apDraft(); S.ap.cur = t.dataset.v; refresh(); break;
    case 'apStock': apDraft(); S.ap.stock = !S.ap.stock; refresh(); break;
    case 'apAI': apAI(); break;
    case 'apAIText': apAIText(); break;
    case 'apSave': apSave(); break;
    case 'saveRate': {
      const v = num(($('#rateIn') || {}).value);
      if (!v || v < 1 || v > 100000){ toast('اكتب سعر صرف صحيح'); break; }
      setRate(v); persist(); refresh(); toast('حُفظ سعر الصرف · تم تحديث جميع الأسعار'); break;
    }
    case 'saveWa': {
      const o1 = $('#waO').value.trim(), s1 = $('#waS').value.trim();
      const bad = (o1 && !phoneOk(o1)) || (s1 && !phoneOk(s1));
      const er = $('#waErr'); if (er) er.style.display = bad ? 'block' : 'none';
      if (bad) break;
      S.set.waO = o1; S.set.waS = s1; persist(); toast('حُفظت الأرقام'); break;
    }
    case 'tgTest': tg('إشعار تجريبي من لوحة الإدارة'); persist(); toast('وصل الإشعار على تلغرام (محاكاة)', 'عرضه', function(){ go('admin'); }); break;
    case 'perm': {
      const m = S.set.staff[+t.dataset.i]; if (!m || m.owner) break;
      m.p = m.p || []; const k = t.dataset.k, i = m.p.indexOf(k);
      if (i > -1) m.p.splice(i, 1); else m.p.push(k);
      persist(); refresh(); break;
    }
    case 'addStaff': S.set.staff.push({n:'موظف ' + S.set.staff.length, p:['orders']}); persist(); refresh(); toast('أُضيف موظف · اختر صلاحياته'); break;
    case 'inbox': S.inbox = t.dataset.v; refresh(true); break;
  }
});
function removeItem(i){
  const it = S.cart[i]; if (!it) return;
  S.cart.splice(i, 1); persist(); refresh(); updateBadges();
  toast('حُذف «' + PMAP[it.id].n + '»', 'تراجع', function(){ S.cart.splice(Math.min(i, S.cart.length), 0, it); persist(); refresh(); updateBadges(); });
}
screenEl.addEventListener('submit', function(e){
  e.preventDefault();
  const f = e.target;
  if (f.id === 'chatForm'){ const i = $('#chatIn'); const v = i.value; i.value = ''; sendChat(v); }
  else if (f.id === 'coForm') placeOrder();
  else if (f.id === 'retForm') submitReturn();
  else if (f.id === 'rqForm') sendReq();
  else if (f.id === 'apForm') apSave();
  else if (f.id === 'cpForm'){
    const v = $('#cpIn').value.trim().toUpperCase();
    if (COUPONS[v]){ S.coupon = v; persist(); refresh(); toast('تم تفعيل الكوبون · ' + COUPONS[v].n); }
    else { const er = $('#cpErr'); if (er) er.style.display = 'block'; }
  }
  else if (f.id === 'szForm'){
    const hh = +$('#szH').value, ww = +$('#szW').value, okH = hh >= 120 && hh <= 220, okW = ww >= 30 && ww <= 180;
    $('#fh').classList.toggle('bad', !okH); $('#fw').classList.toggle('bad', !okW);
    if (!okH || !okW) return;
    S.prof.h = hh; S.prof.w = ww; persist();
    const pp = PMAP[S.qsz], s = suggestSize(pp, hh, ww);
    $('#szRes').innerHTML = s ? '<div class="seller" style="margin-top:12px"><span class="av" style="font-size:18px;font-weight:900;color:#fff">' + s + '</span><div class="t"><b>مقاسك المقترح: ' + s + '</b><span>حسب طولك ' + hh + ' سم ووزنك ' + ww + ' كغ</span></div></div><button class="btn" style="width:100%;margin-top:10px" data-act="pickSize" data-sz="' + s + '">اختر مقاس ' + s + '</button>' : '';
  }
});
screenEl.addEventListener('input', function(e){
  const t = e.target;
  if (t.id === 'pinIn' || t.id === 'pinIn2'){ t.value = t.value.replace(/[^0-9]/g, '').slice(0, 4); if (t.value.length === 4){ const j = $('#pinIn2'); if (t.id === 'pinIn' && j && !j.value) j.focus(); else if (!j || (t.id === 'pinIn2') || j.value.length === 4){ const b = $('[data-act=pinGo]'); if (b) b.click(); } } return; }
  if (t.id === 'sIn'){ S.q = t.value; $('#sRes').innerHTML = searchBody(); }
  else if (t.id === 'stQ'){ S.stockQ = t.value; $('#stList').innerHTML = stockRows(); }
  else if (t.id === 'apQ'){ S.apQ = t.value; $('#apList').innerHTML = apRows(); }
  else if (t.id === 'cpIn'){ const er = $('#cpErr'); if (er) er.style.display = 'none'; }
  else if (t.id === 'fbIn'){ const er = $('#fbErr'); if (er) er.style.display = 'none'; }
  else if (t.id === 'apP'){ apDraft(); const c = $('#apConv'); if (c) c.textContent = apConv(S.ap); const f = t.closest('.fld'); if (f) f.classList.remove('bad'); }
  else if (t.id === 'oShotTxn'){ const o = findOrder(route.slice(2)); if (o){ o.txn = t.value.replace(/\D/g, '').slice(0, 4); persist(); } }
  else if (t.dataset && t.dataset.f){ const f = t.closest('.fld'); if (f) f.classList.remove('bad'); }
  else if (route === 'checkout' && t.closest('#coForm')){ saveDraft(); const f = t.closest('.fld'); if (f) f.classList.remove('bad'); }
  else { const f = t.closest('.fld'); if (f) f.classList.remove('bad'); }
});
screenEl.addEventListener('change', function(e){
  const t = e.target, file = t.files && t.files[0];
  if (t.dataset && t.dataset.set){ S.set[t.dataset.set] = t.value; persist(); toast('حُفظ: ' + AI_NAME[t.value]); return; }
  if (t.dataset && t.dataset.sup){ const v = t.value.trim(); if (!v){ t.value = SUPS[t.dataset.sup]; return; } SUPS[t.dataset.sup] = v; S.sups = Object.assign({}, SUPS); persist(); toast('حُفظ اسم المورد'); return; }
  if (t.id === 'coAgree'){ coState().agree = t.checked; const b = $('#f-agree'); if (b && t.checked) b.classList.remove('bad'); return; }
  if (t.id === 'rRcpt'){ S.ret.rcpt = t.checked; if (t.checked) $('#r-rcpt').classList.remove('bad'); return; }
  if (t.dataset && t.dataset.f === 'm'){ const box = t.closest('.dlv'), cur = box && box.querySelector('[data-f="cur"]'), amt = box && box.querySelector('[data-w="amt"]'); if (cur) cur.disabled = t.value !== 'cash'; if (amt) amt.style.display = t.value === 'cash' ? '' : 'none'; return; }
  if (!file) return;
  const fail = function(){ toast('تعذّرت قراءة الصورة، جرّب صورة أخرى'); };
  if (t.id === 'shotIn') readImage(file, 600, 0.7, function(d){ if (!d) return fail(); saveDraft(); coState().shot = d; refresh(); toast('تم رفع الإشعار'); });
  else if (t.id === 'oShot') readImage(file, 600, 0.7, function(d){ const o = findOrder(route.slice(2)); if (!d || !o) return fail(); o.shot = d; tg('إشعار تحويل مرفوع للطلب ' + o.no + ' · بانتظار تأكيدك'); persist(); refresh(); toast('تم رفع الإشعار، وسنؤكده في أقرب وقت'); });
  else if (t.id === 'rPhoto') readImage(file, 600, 0.7, function(d){ if (!d) return fail(); S.ret.photo = d; refresh(); });
  else if (t.id === 'rqImg') readImage(file, 800, 0.75, function(d){ if (!d) return fail(); rqDraft(); S.rq.img = d; refresh(); const b = $('#rq-photo'); if (b) b.classList.remove('bad'); });
  else if (t.id === 'apMore'){
    apDraft(); const files = Array.prototype.slice.call(t.files || []).slice(0, Math.max(0, 4 - S.ap.more.length));
    t.value = '';
    const next = function(){ const f = files.shift(); if (!f){ refresh(); return; } readImage(f, 900, 0.8, function(d){ if (d) S.ap.more.push(d); next(); }); };
    next();
  }
  else if (t.id === 'apImg'){ const had = !!S.ap.img; readImage(file, 900, 0.8, function(d){ t.value = ''; if (!d) return fail(); apDraft(); S.ap.img = d; S.ap.imgNew = true; S.ap.proc = false; S.ap.cut = undefined; S.ap.ai = {s1:'', s2:''}; refresh(); toast(had ? 'استُبدلت الصورة · اضغط زر الذكاء الاصطناعي لمعالجتها' : 'تم رفع الصورة · جرّب زر الذكاء الاصطناعي'); }); }
});
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape' && layer.classList.contains('open')){ closeSheet(); return; }
  const el = document.activeElement;
  if (el && el.classList && el.classList.contains('snap') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){
    e.preventDefault();
    const dir = e.key === 'ArrowLeft' ? 1 : -1;
    if (el.id === 'bn' || el.id === 'gal') carGo(el, carIdx(el) + dir, true); else rowMove(el, dir);
  }
});

/* ---------- tour ---------- */
const TOUR = [
  ['home', 'الواجهة الرئيسية', 'توصيل خلال 2–4 أيام، والأسعار بالليرة الجديدة'],
  ['p-airfryer', 'صفحة منتج', 'مشاركة على واتساب وفيسبوك، وشروط الإرجاع'],
  ['cart', 'السلة والطلب بالاسم والرقم', 'الدفع عند الاستلام، وطلب يزيد على ' + moneyT(syp(bigUsd())) + ' نؤكده على واتساب'],
  ['o-SQ-1027', 'طلب تم تسليمه', 'الفاتورة مع رمز QR، والتقييم، والاستبدال'],
  ['request', 'اطلبه منا', 'يرسل الزبون صورة المنتج الذي يريده'],
  ['admin', 'لوحة الإدارة', 'الطلبات، وتأكيد شام كاش، والتسليم بالرمز'],
  ['ap-new', 'منتج جديد بالذكاء الاصطناعي', 'يحلل Gemini الصورة ويكتب Claude التفاصيل'],
  ['supplier', 'لوحة المورد', 'ما يراه المورد: التجهيز والكشف']
];
if (EMPTY) for (let i = TOUR.length - 1; i >= 0; i--) if (['p-airfryer', 'cart', 'o-SQ-1027'].indexOf(TOUR[i][0]) > -1) TOUR.splice(i, 1);
function tourGo(r){
  closeSheet(true);
  if (r === 'cart' && !S.cart.length){ S.cart = [{id:'airfryer', ci:0, sz:'', q:1}, {id:'hoodie', ci:0, sz:'L', q:1}, {id:'kettle', ci:0, sz:'', q:2}, {id:'sneaker', ci:0, sz:'42', q:1}]; persist(); }
  if (r === 'cart') pendingFn = null;
  else if (r === 'admin') pendingFn = function(){ toast('هذه اللوحة لك وللموظفين، وليست للزبون'); };
  else if (r === 'supplier') pendingFn = function(){ toast('هذه اللوحة يراها المورد فقط'); };
  else if (r === 'ap-new') S.ap = null;
  go(r);
}
if (!SERVER) $('#tourBrand').innerHTML = logo(52) + '<div style="line-height:1.2"><b style="font-size:24px;font-weight:900;color:var(--pt)">إيبلا شوب</b><div style="color:var(--accd);font-weight:800;font-size:14px">فحصها شيخ الكار… ووصلت لباب الدار</div></div>';
if (!SERVER) $('#tourList').innerHTML = TOUR.map(function(x, i){ return '<li><button data-tour="' + x[0] + '"><span class="n">' + (i + 1) + '</span><span><span>' + x[1] + '</span><small>' + x[2] + '</small></span></button></li>'; }).join('');
if (!SERVER) $('#tourNote').innerHTML = ic('info', 18) + '<span>نسخة تجريبية: المنتجات والأسعار للعرض، ولا يُرسل أي طلب أو رسالة حقيقية. كل شيء يُحفظ على جهازك فقط.</span>';
$('#tourList').addEventListener('click', function(e){ const b = e.target.closest('[data-tour]'); if (b) tourGo(b.dataset.tour); });

/* ---------- clock ---------- */
$('#sbInd').innerHTML = '<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg><svg width="26" height="13" viewBox="0 0 26 13" aria-hidden="true"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" stroke-opacity=".45"/><rect x="2.2" y="2.2" width="16" height="8.6" rx="2" fill="currentColor"/><rect x="23.5" y="4.5" width="2" height="4" rx="1" fill="currentColor" fill-opacity=".45"/></svg>';
/* ---------- skeleton: stop shimmer when an image loads ---------- */
(function(){
  const done = function(e){ const t = e.target; if (t && t.tagName === 'IMG' && t.closest){ const th = t.closest('.th'); if (th) th.classList.add('ld'); } };
  document.addEventListener('load', done, true);
  document.addEventListener('error', done, true);
})();

/* ---------- bottom sheet: swipe down to close ---------- */
(function(){
  let sh = null, sy = 0, dy = 0, pid = null;
  layer.addEventListener('pointerdown', function(e){
    const s = e.target.closest('.sheet');
    if (!s || !e.target.closest('.grab, .sh') || e.target.closest('button, a, input')) return;
    sh = s; sy = e.clientY; dy = 0; pid = e.pointerId;
    try { s.setPointerCapture(pid); } catch (er) {}
    s.style.transition = 'none';
  });
  layer.addEventListener('pointermove', function(e){
    if (!sh || e.pointerId !== pid) return;
    dy = Math.max(0, e.clientY - sy);
    sh.style.transform = 'translateY(' + dy + 'px)';
    const dm = layer.querySelector('.dim'); if (dm) dm.style.opacity = String(Math.max(0.15, 1 - dy / 360));
  });
  const end = function(e){
    if (!sh || e.pointerId !== pid) return;
    const s = sh; sh = null;
    if (dy > 90){ closeSheet(); return; }
    s.style.transition = 'transform .22s cubic-bezier(.32,.72,0,1)'; s.style.transform = '';
    const dm = layer.querySelector('.dim'); if (dm) dm.style.opacity = '';
  };
  layer.addEventListener('pointerup', end);
  layer.addEventListener('pointercancel', end);
})();

setInterval(clock, 15000);
clock();
/* أجهزة اللمس (الهاتف والآيباد) وتطبيق أندرويد: واجهة كاملة دون إطار الهاتف التجريبي */
try { if ((window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) || matchMedia('(pointer:coarse)').matches) document.documentElement.classList.add('tab'); } catch (e) {}
applyLang();
if (!EMPTY && !SERVER) window.__dbg = function(c){ return eval(c); };
render();
if (SERVER) boot();
