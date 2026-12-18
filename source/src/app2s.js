/* ===== نسخة الخادم: مزامنة البيانات مع الخادم، ودخول الفريق، والإعدادات الحقيقية ===== */
document.documentElement.classList.add('srv');
var API = {tok:load(K + 'tok', ''), dev:load(K + 'dev', ''), since:0, ready:false, snap:{}, pushing:false, again:false, timer:null, poll:null, offline:false};
if (!API.dev){ /* معرّف الجهاز هو مفتاح طلبات الزائر، فيُولَّد عشوائيًا بأمان */ let rnd = ''; try { const a = new Uint8Array(16); crypto.getRandomValues(a); rnd = Array.prototype.map.call(a, function(b){ return ('0' + b.toString(16)).slice(-2); }).join(''); } catch (e) { rnd = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); } API.dev = 'd' + rnd; save(K + 'dev', API.dev); }
S.me = load(K + 'me', null);
const ROLE_N = {owner:'صاحب المتجر', staff:'موظف', supplier:'مورد', courier:'مندوب (دور ملغى)', agent:'وكيل (دور ملغى)'};
function role(){ return S.me ? S.me.role : 'customer'; }
function isStaff(){ return role() === 'owner' || role() === 'staff'; }

function apiCall(method, path, body){
  const h = {'content-type':'application/json', 'x-dev':API.dev};
  if (API.tok) h.authorization = 'Bearer ' + API.tok;
  return fetch(path, {method:method, headers:h, body:body ? JSON.stringify(body) : undefined}).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(j){
      API.offline = false;
      if (!r.ok){ const e = new Error(j.error || 'تعذّر الاتصال بالخادم'); e.status = r.status; throw e; }
      return j;
    });
  }, function(){ API.offline = true; throw new Error('لا يوجد اتصال بالإنترنت أو الخادم لا يستجيب، أعد المحاولة'); });
}

/* ---------- applying server documents ---------- */
const SYNC_COLLS = {orders:'no', products:'id', reqs:'no', fb:'no', returns:'no'};
function collArr(c){ return c === 'products' ? S.custom : S[c]; }
function snapKey(c, id){ return c + '|' + id; }
function setProducts(list){
  for (let i = PRODUCTS.length - 1; i >= 0; i--) if (PRODUCTS[i].custom){ delete PMAP[PRODUCTS[i].id]; PRODUCTS.splice(i, 1); }
  S.custom = list;
  list.forEach(function(p){ p.custom = true; regProduct(p); });
}
function upsert(arr, key, d){ const i = arr.findIndex(function(x){ return x[key] === d[key]; }); if (i > -1) arr[i] = d; else arr.unshift(d); }
function dirty(c, id, rec){ const k = snapKey(c, id); return API.snap[k] !== undefined && JSON.stringify(rec) !== API.snap[k]; }
function applyDocs0(docs, full){
  let changed = false;
  const groups = {};
  docs.forEach(function(d){ (groups[d.coll] = groups[d.coll] || []).push(d); });
  if (groups.products){
    if (full) setProducts(groups.products.filter(function(d){ return !d.deleted; }).map(function(d){ return d.data; }));
    else groups.products.forEach(function(d){
      const cur = PMAP[d.id];
      if (cur && dirty('products', d.id, cur)) return;
      if (d.deleted){ const i = S.custom.findIndex(function(p){ return p.id === d.id; }); if (i > -1) S.custom.splice(i, 1); const j = PRODUCTS.findIndex(function(p){ return p.id === d.id; }); if (j > -1) PRODUCTS.splice(j, 1); delete PMAP[d.id]; }
      else if (cur){ Object.keys(cur).forEach(function(k){ delete cur[k]; }); Object.assign(cur, d.data, {custom:true}); }
      else { const p = Object.assign({}, d.data, {custom:true}); S.custom.push(p); regProduct(p); }
    });
    groups.products.forEach(function(d){ const p = PMAP[d.id]; if (p) API.snap[snapKey('products', d.id)] = JSON.stringify(p); else delete API.snap[snapKey('products', d.id)]; });
    changed = true;
  }
  ['orders', 'reqs', 'fb', 'returns'].forEach(function(c){
    if (!groups[c]) return;
    const key = SYNC_COLLS[c];
    if (full){ S[c] = groups[c].filter(function(d){ return !d.deleted; }).map(function(d){ return d.data; }); }
    else groups[c].forEach(function(d){
      const cur = S[c].find(function(x){ return x[key] === d.id; });
      if (cur && dirty(c, d.id, cur)) return;
      if (d.deleted){ const i = S[c].indexOf(cur); if (i > -1) S[c].splice(i, 1); } else upsert(S[c], key, d.data);
    });
    if (c === 'orders'){ S.orders.forEach(fixOrder); S.orders.sort(function(a, b){ return (b.placed || 0) - (a.placed || 0); }); }
    S[c].forEach(function(x){ if (groups[c].some(function(d){ return d.id === x[key]; })) API.snap[snapKey(c, x[key])] = JSON.stringify(x); });
    changed = true;
  });
  (groups.kv || []).forEach(function(d){
    const v = d.data || {};
    if (d.id === 'set'){ S.set = Object.assign(defaultSet(), v); if (Number(v.rate) > 0) setRate(Number(v.rate)); API.snap['kv|set'] = JSON.stringify(S.set); }
    else if (d.id === 'sups'){ if (Object.keys(v).length){ Object.keys(SUPS).forEach(function(k){ delete SUPS[k]; }); Object.assign(SUPS, v); S.sups = Object.assign({}, SUPS); API.snap['kv|sups'] = JSON.stringify(S.sups); } }
    else if (d.id === 'stock'){ if (!dirty('kv', 'stock', S.stock)){ S.stock = v; API.snap['kv|stock'] = JSON.stringify(v); } }
    else if (d.id === 'ready'){ if (!dirty('kv', 'ready', S.ready)){ S.ready = v; API.snap['kv|ready'] = JSON.stringify(v); } }
    else if (d.id === 'votecounts') S.voteCounts = v;
    else if (d.id === 'miss') S.miss = v;
    else if (d.id === 'tgstate') S.tgState = v;
    changed = true;
  });
  if (groups.tg){
    const add = groups.tg.map(function(d){ return d.data; });
    S.tg = (full ? add : add.concat(S.tg.filter(function(m){ return !add.some(function(a){ return a.at === m.at && a.t === m.t; }); }))).sort(function(a, b){ return b.at - a.at; }).slice(0, 60);
    changed = true;
  }
  if (groups.users){
    S.users = S.users || {};
    if (full) S.users = {};
    groups.users.forEach(function(d){ if (d.deleted || !d.data) delete S.users[d.id]; else S.users[d.id] = d.data; });
    changed = true;
  }
  if (S.me && S.me.role === 'supplier' && S.me.sup) MY_SUP = S.me.sup;
  return changed;
}
function snapAll(){
  API.snap = {};
  Object.keys(SYNC_COLLS).forEach(function(c){ (collArr(c) || []).forEach(function(x){ API.snap[snapKey(c, x[SYNC_COLLS[c]])] = JSON.stringify(x); }); });
  API.snap['kv|stock'] = JSON.stringify(S.stock); API.snap['kv|ready'] = JSON.stringify(S.ready);
  API.snap['kv|set'] = JSON.stringify(S.set); API.snap['kv|sups'] = JSON.stringify(S.sups || SUPS);
  API.snap.votes = JSON.stringify(S.votes || {});
  if (API.ctSrv !== undefined) API.snap['kv|contracts'] = API.ctSrv;
}

/* ---------- boot, pull, push ---------- */
function setMe0(me){
  S.me = me || null; save(K + 'me', S.me);
  if (me && me.role === 'supplier' && me.sup) MY_SUP = me.sup;
}
function boot(){
  return apiCall('GET', '/api/boot').then(function(r){
    if (API.tok && !r.me){ API.tok = ''; save(K + 'tok', ''); }
    setMe(r.me);
    if (!isStaff() && role() !== 'courier' && role() !== 'agent'){ /* customer: keep only own orders */ }
    applyDocs(r.docs, true);
    API.since = r.now; API.ready = true;
    snapAll(); save2(); safeRefresh(true);
    startPoll();
  }).catch(function(e){ API.ready = true; if (API.offline) toast('تعذّر الاتصال بالخادم · تعمل الآن بآخر بيانات محفوظة'); else console.error(e); safeRefresh(true); setTimeout(boot, 15000); });
}
function save2(){ /* local cache without triggering a push */ API.mute = true; persist(); API.mute = false; }
function startPoll(){
  clearInterval(API.poll);
  const ms = role() === 'customer' ? (S.orders.some(function(o){ return o.status !== 'done' && o.status !== 'cancel'; }) ? 30000 : 90000) : 15000;
  API.poll = setInterval(pull, ms);
}
function pull(){
  if (document.hidden || API.pushing) return;
  apiCall('GET', '/api/pull?since=' + API.since).then(function(r){
    if (API.tok && !r.me){ toast('انتهت جلسة الدخول، سجّل الدخول مرة أخرى'); logoutLocal(); return; }
    if (r.docs.length){ applyDocs(r.docs, false); save2(); safeRefresh(false); }
    API.since = r.now;
  }).catch(function(){});
}
document.addEventListener('visibilitychange', function(){ if (!document.hidden && API.ready) pull(); });
function safeRefresh(force){
  const a = document.activeElement;
  if (!force && (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  if (!force && layer.classList.contains('open')) return;
  if (!force && /^(checkout|request|login|returns|ap-)/.test(route)) return;
  refresh();
}
function scheduleSync(){ if (!API || API.mute || !API.ready) return; clearTimeout(API.timer); API.timer = setTimeout(pushNow, 350); }
function pushNow(){
  if (API.pushing){ API.again = true; return; }
  const ch = [], r = role();
  const canOrders = r !== 'supplier', canProd = isStaff(), canMeta = isStaff() || r === 'supplier';
  if (canOrders) S.orders.forEach(function(o){ const k = snapKey('orders', o.no); if (API.snap[k] !== undefined && API.snap[k] !== JSON.stringify(o)) ch.push({coll:'orders', id:o.no, data:o}); });
  if (canProd){
    S.custom.forEach(function(p){ const k = snapKey('products', p.id); if (API.snap[k] !== JSON.stringify(p)) ch.push({coll:'products', id:p.id, data:p}); });
    ['reqs', 'fb', 'returns'].forEach(function(c){ S[c].forEach(function(x){ const k = snapKey(c, x.no); if (API.snap[k] !== undefined && API.snap[k] !== JSON.stringify(x)) ch.push({coll:c, id:x.no, data:x}); }); });
  }
  if (canMeta){
    if (API.snap['kv|stock'] !== JSON.stringify(S.stock)) ch.push({coll:'kv', id:'stock', data:S.stock});
    if (API.snap['kv|ready'] !== JSON.stringify(S.ready)) ch.push({coll:'kv', id:'ready', data:S.ready});
  }
  if (r === 'owner'){
    if (API.snap['kv|set'] !== JSON.stringify(S.set)) ch.push({coll:'kv', id:'set', data:S.set});
    const sups = S.sups || Object.assign({}, SUPS);
    if (API.snap['kv|sups'] !== JSON.stringify(sups)) ch.push({coll:'kv', id:'sups', data:sups});
    const cts = S.contracts || [];
    if (API.snap['kv|contracts'] !== JSON.stringify({list:cts}) && (cts.length || API.snap['kv|contracts'] !== undefined)){ ch.push({coll:'kv', id:'contracts', data:{list:cts}}); API.ctSent = {}; cts.forEach(function(c){ API.ctSent[c.no] = JSON.stringify(c); }); }
  }
  const votes = JSON.stringify(S.votes || {});
  if (API.snap.votes !== votes){ API.snap.votes = votes; apiCall('POST', '/api/vote', {cats:S.votes || {}}).catch(function(){}); }
  if (!ch.length) return;
  API.pushing = true;
  apiCall('POST', '/api/sync', {changes:ch}).then(function(res){
    ch.forEach(function(c){ delete API.snap[snapKey(c.coll, c.id)]; });
    applyDocs(res.docs, false);
    if (res.docs.some(function(d){ return d.rejected; })) toast('بعض التعديلات غير مسموحة لحسابك، وأُعيدت كما كانت');
    save2(); safeRefresh(false);
  }).catch(function(e){ toast(e.message); }).then(function(){ API.pushing = false; API.ctSent = null; if (API.again){ API.again = false; pushNow(); } });
}

/* ---------- actions that the server performs ---------- */
function srvCreate(coll, body){ return apiCall('POST', '/api/create/' + coll, body); }
function srvPlaceOrder0(draft, done){
  const btn = $('[data-act=placeOrder]'); if (btn){ btn.disabled = true; btn.dataset.lbl = btn.innerHTML; btn.innerHTML = 'جارٍ إرسال الطلب…'; }
  apiCall('POST', '/api/orders', draft).then(function(r){
    const o = fixOrder(r.order); o.mine = true;
    S.orders.unshift(o); API.snap[snapKey('orders', o.no)] = JSON.stringify(o);
    done(o); startPoll();
  }).catch(function(e){ toast(e.message); if (btn){ btn.disabled = false; btn.innerHTML = btn.dataset.lbl; } });
}
function srvDeliver(o, trk, ok){
  apiCall('POST', '/api/orders/' + encodeURIComponent(o.no) + '/deliver', {trk:trk || ''}).then(function(r){
    applyDocs([{coll:'orders', id:o.no, data:r.order}], false); save2(); ok(true);
  }).catch(function(e){ ok(false, e.message); });
}
/* وصلت حوالة شركة الشحن: يُقفل الخادم ذمة الطلبات الواصلة */
function srvRemit(list, ok){
  apiCall('POST', '/api/orders-remit', {nos:list.map(function(o){ return o.no; })}).then(function(r){
    (r.nos || []).forEach(function(no){ const o = findOrder(no); if (o && o.payRec){ o.payRec.handed = r.at; API.snap['orders|' + no] = JSON.stringify(o); } });
    save2(); ok(true);
  }).catch(function(e){ ok(false, e.message); });
}
function srvMiss(q){ apiCall('POST', '/api/miss', {q:q}).catch(function(){}); }
function logoutLocal(){
  API.tok = ''; save(K + 'tok', ''); setMe(null);
  S.orders = S.orders.filter(function(o){ return o.mine; }); S.reqs = []; S.fb = []; S.tg = []; S.users = {};
  save2(); boot(); go('account');
}

/* ---------- login view ---------- */
function vTeamLogin(target){
  const inv = /^login-invite/.test(route) || S.loginInv;
  const h = tb(inv ? 'تفعيل حسابك' : 'دخول فريق إيبلا شوب', {sub:inv ? 'بالرمز الذي وصلك عبر واتساب' : 'لصاحب المتجر والموظفين والموردين'})
    + '<div class="fsec card" id="loginBox" data-to="' + esc(target || '') + '">'
    + '<div class="fld"><label for="lgPhone">رقم الهاتف</label><input id="lgPhone" type="tel" dir="ltr" inputmode="tel" autocomplete="username" placeholder="09xx xxx xxx" value="' + esc(S.loginPhone || '') + '"></div>'
    + (inv ? '<div class="fld"><label for="lgCode">رمز الدعوة (6 أرقام)</label><input id="lgCode" type="text" dir="ltr" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div>' : '')
    + '<div class="fld"><label for="lgPass">' + (inv ? 'اختر كلمة سر (8 أحرف على الأقل)' : 'كلمة السر') + '</label><input id="lgPass" type="password" dir="ltr" autocomplete="' + (inv ? 'new-password' : 'current-password') + '"></div>'
    + '<p class="pinerr" id="lgErr" role="alert"></p>'
    + '<button class="btn" data-act="srvLogin" data-inv="' + (inv ? 1 : '') + '">' + (inv ? 'فعّل الحساب وادخل' : 'دخول') + '</button>'
    + '<button class="btn ghost" style="margin-top:8px" data-act="srvInvToggle">' + (inv ? 'لديّ كلمة سر · دخول عادي' : 'وصلتني دعوة · تفعيل حساب جديد') + '</button>'
    + '</div><p class="muted" style="text-align:center;font-size:12.5px;margin:10px 16px">هذه الصفحة لفريق إيبلا شوب. الزبون يدخل من «حسابي».</p>';
  return {html:h, bottom:nav('account')};
}
function homeFor(me){ if (!me) return 'account'; if (me.role === 'supplier') return 'supplier'; return 'admin'; }
function allowedRoute(h){
  const r = role(), z = zoneOf(h);
  if (!z) return true;
  if (z === 'sup') return r === 'supplier' || r === 'owner';
  if (r === 'owner') return true;
  if (r === 'staff') return !/^admin-(settings|reports|cash|contracts|audit|ct-.*|sign-.*)$/.test(h);
  if (r === 'courier' || r === 'agent') return h === 'admin-delivery';
  return false;
}
function vDenied(){
  return {html:tb('غير متاح لحسابك') + '<div class="empty"><span class="big">' + ic('lock', 46) + '</span><h3>هذه الصفحة ليست ضمن صلاحيات حسابك</h3><p>اطلب من صاحب المتجر تعديل دورك إن كنت تحتاجها.</p><a class="btn sm" href="#' + homeFor(S.me) + '">العودة</a></div>', bottom:nav('account')};
}

/* ---------- owner settings ---------- */
function intlWa(ph){ const d = String(ph || '').replace(/\D/g, ''); return d.indexOf('09') === 0 ? '963' + d.slice(1) : d.indexOf('00') === 0 ? d.slice(2) : d; }
function srvSettings(st){
  const users = Object.keys(S.users || {}).map(function(k){ return S.users[k]; }).sort(function(a, b){ return a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : 0; });
  const tgs = S.tgState || {};
  let h = '<div class="fsec card" id="set-team"><h3>' + ic('users', 20) + 'الفريق والصلاحيات</h3>'
    + users.map(function(u){
        return '<div class="teamrow"><span><b>' + esc(u.name) + '</b><small>' + ROLE_N[u.role] + (u.role === 'supplier' && u.sup ? ' · ' + esc(SUPS[u.sup] || u.sup) : '') + ' · ' + ltr(u.phone) + ' · ' + (u.active ? 'مفعّل' : u.invited ? 'بانتظار التفعيل' : 'غير مفعّل') + '</small></span>'
          + (u.role === 'owner' ? '<span class="badge bd-acc">' + ic('crown', 12, 2.4) + 'أنت</span>' : '<button class="btn sm line" data-act="srvReinvite" data-ph="' + esc(u.phone) + '">' + (u.active ? 'رمز جديد' : 'أعد الدعوة') + '</button><button class="ib" data-act="srvDelUser" data-ph="' + esc(u.phone) + '" aria-label="حذف ' + esc(u.name) + '">' + ic('trash', 18) + '</button>') + '</div>';
      }).join('')
    + '<div class="teamadd"><b>أضف عضوًا</b>'
    + '<div class="fld"><label for="tmName">الاسم</label><input id="tmName" type="text" maxlength="60"></div>'
    + '<div class="fld"><label for="tmPhone">رقم الهاتف (عليه واتساب)</label><input id="tmPhone" type="tel" dir="ltr" placeholder="09xx xxx xxx"></div>'
    + '<div class="fld"><label for="tmRole">الدور</label><select id="tmRole">' + ['staff', 'supplier'].map(function(r){ return '<option value="' + r + '">' + ROLE_N[r] + '</option>'; }).join('') + '</select></div>'
    + '<div class="fld" id="tmSupF" style="display:none"><label for="tmSup">المورد</label><select id="tmSup">' + Object.keys(SUPS).map(function(k){ return '<option value="' + k + '">' + esc(SUPS[k]) + '</option>'; }).join('') + '</select></div>'
    + '<button class="btn sm" data-act="srvAddUser">' + ic('plus', 18, 2.6) + 'أضف وأرسل الدعوة عبر واتساب</button>'
    + '<p class="muted" style="font-size:12.5px;margin-top:8px">الموظف: الطلبات والمنتجات والشحنات · المورد: منتجاته وكشف حسابه فقط. الإعدادات والتقارير لك وحدك.</p></div></div>';
  h += '<div class="fsec card" id="set-tg"><h3>' + ic('send', 20) + 'إشعارات تلغرام</h3>'
    + (tgs.token ? '<p style="font-size:14.5px"><b>البوت: @' + esc(tgs.bot || '') + '</b> · ' + (tgs.chat ? '<span style="color:var(--grn)">مربوط ويصلك الإشعار</span>' : '<span style="color:var(--red)">لم يُربط بعد</span>') + '</p>' : '<p style="font-size:14px">لم يُضف بوت بعد.</p>')
    + '<div class="fld"><label for="tgTok">رمز البوت من BotFather</label><input id="tgTok" type="text" dir="ltr" autocomplete="off" placeholder="123456789:AA…"></div>'
    + '<div class="acctbtns"><button class="btn sm" data-act="srvTgToken">احفظ الرمز</button>' + (tgs.token ? '<button class="btn sm line" data-act="srvTgLink">اربط حسابي</button>' : '') + (tgs.chat ? '<button class="btn sm line" data-act="srvTgTest">جرّب إشعارًا</button>' : '') + '</div>'
    + '<p class="muted" style="font-size:12.5px;margin-top:8px">بعد حفظ الرمز: افتح البوت في تلغرام واضغط Start، ثم اضغط «اربط حسابي». يصلك إشعار بكل طلب جديد، وتحويل شام كاش، وطلب خاص، وإرجاع، وتقييم، وإلغاء.</p></div>';
  h += '<div class="fsec card" id="set-pass"><h3>' + ic('lock', 20) + 'كلمة السر</h3>'
    + '<div class="fld"><label for="pwOld">الحالية</label><input id="pwOld" type="password" dir="ltr" autocomplete="current-password"></div>'
    + '<div class="fld"><label for="pwNew">الجديدة (8 أحرف على الأقل)</label><input id="pwNew" type="password" dir="ltr" autocomplete="new-password"></div>'
    + '<button class="btn sm" data-act="srvPass">غيّر كلمة السر</button></div>';
  return h;
}
function shamQrSetting(st){
  return '<div class="fld" style="margin-top:10px"><label>رمز QR لحساب شام كاش</label><div class="shqrset">' + (st.shamQr ? '<img src="' + esc(st.shamQr) + '" alt="رمز QR الحالي">' : '') + '<label class="upl">' + ic('upload', 20) + (st.shamQr ? 'استبدل الرمز' : 'ارفع صورة الرمز') + '<input type="file" accept="image/*" id="shamQrIn"></label></div>'
    + '<div class="fld"><label for="shamName">اسم صاحب الحساب كما يظهر في شام كاش</label><input id="shamName" type="text" value="' + esc(st.shamName || '') + '"></div></div>';
}
function inviteWa(u, code){
  const link = location.origin + '/#login-invite';
  const t = 'أهلًا ' + u.name + '، أضفتك في إيبلا شوب بدور «' + ROLE_N[u.role] + '».\nافتح الرابط: ' + link + '\nرقمك: ' + u.phone + '\nرمز التفعيل: ' + code + '\n(صالح 7 أيام، لا تشاركه مع أحد)';
  return 'https://wa.me/' + intlWa(u.phone) + '?text=' + encodeURIComponent(t);
}
function showInvite(u, code){
  openSheet('دعوة ' + esc(u.name), '<p style="font-size:14.5px">رمز التفعيل: <b dir="ltr" style="font-size:20px;letter-spacing:3px">' + code + '</b></p><p class="muted" style="font-size:13px;margin-top:6px">اضغط الزر ليفتح واتساب برسالة جاهزة إلى ' + ltr(u.phone) + '، ثم اضغط إرسال.</p><a class="btn" style="margin-top:12px" target="_blank" rel="noopener" href="' + inviteWa(u, code) + '">' + ic('wa', 20) + 'أرسل الدعوة عبر واتساب</a>');
}

/* ---------- events of this edition ---------- */
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-act]'); if (!t || !screenEl.contains(t)) return;
  const a = t.dataset.act;
  if (a === 'srvInvToggle'){ S.loginInv = !(/^login-invite/.test(route) || S.loginInv); if (!S.loginInv && /^login-invite/.test(route)){ go('login'); return; } refresh(); return; }
  if (a === 'srvLogin'){
    const ph = (($('#lgPhone') || {}).value || '').trim(), pw = ($('#lgPass') || {}).value || '', inv = !!t.dataset.inv, err = $('#lgErr');
    S.loginPhone = ph; t.disabled = true;
    const p = inv ? apiCall('POST', '/api/accept', {phone:ph, code:(($('#lgCode') || {}).value || '').trim(), pass:pw}) : apiCall('POST', '/api/login', {phone:ph, pass:pw});
    p.then(function(r){
      API.tok = r.token; save(K + 'tok', r.token); setMe(r.me); S.loginInv = false;
      const to = ($('#loginBox') || {dataset:{}}).dataset.to;
      toast('أهلًا ' + r.me.name);
      return boot().then(function(){ go(to && allowedRoute(to) ? to : homeFor(r.me)); });
    }).catch(function(e2){ if (err) err.textContent = e2.message; t.disabled = false; });
    return;
  }
  if (a === 'srvLogout'){ apiCall('POST', '/api/logout').catch(function(){}).then(logoutLocal); return; }
  if (a === 'srvAddUser'){
    const body = {name:(($('#tmName') || {}).value || '').trim(), phone:(($('#tmPhone') || {}).value || '').trim(), role:($('#tmRole') || {}).value, sup:($('#tmSup') || {}).value};
    t.disabled = true;
    apiCall('POST', '/api/users', body).then(function(r){ S.users = S.users || {}; S.users[r.user.phone] = r.user; save2(); refresh(); showInvite(r.user, r.code); })
      .catch(function(e2){ toast(e2.message); t.disabled = false; });
    return;
  }
  if (a === 'srvReinvite'){
    const u = (S.users || {})[t.dataset.ph]; if (!u) return;
    apiCall('POST', '/api/users', {name:u.name, phone:u.phone, role:u.role, sup:u.sup}).then(function(r){ S.users[r.user.phone] = r.user; save2(); refresh(); showInvite(r.user, r.code); }).catch(function(e2){ toast(e2.message); });
    return;
  }
  if (a === 'srvDelUser'){
    const u = (S.users || {})[t.dataset.ph]; if (!u) return;
    sheetConfirm('حذف ' + esc(u.name), 'سيُسجَّل خروجه فورًا ولن يستطيع الدخول. يمكنك إضافته لاحقًا من جديد.', 'احذف', 'srvDelUserDo'); S.delPh = u.phone; return;
  }
  if (a === 'srvDelUserDo'){ apiCall('POST', '/api/users/delete', {phone:S.delPh}).then(function(){ delete S.users[S.delPh]; save2(); closeSheet(true); refresh(); toast('حُذف'); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'srvTgToken'){ const v = (($('#tgTok') || {}).value || '').trim(); apiCall('POST', '/api/tg/token', {token:v}).then(function(r){ S.tgState = {token:true, bot:r.bot, chat:false}; refresh(); toast('حُفظ البوت @' + r.bot + ' · افتحه واضغط Start ثم «اربط حسابي»'); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'srvTgLink'){ apiCall('POST', '/api/tg/link').then(function(){ S.tgState = Object.assign({}, S.tgState, {chat:true}); refresh(); toast('تم الربط · وصلتك رسالة في تلغرام'); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'srvTgTest'){ apiCall('POST', '/api/tg/test').then(function(){ toast('أُرسل إشعار تجريبي إلى تلغرام'); }).catch(function(e2){ toast(e2.message); }); return; }
  if (a === 'srvPass'){
    apiCall('POST', '/api/password', {old:($('#pwOld') || {}).value || '', pass:($('#pwNew') || {}).value || ''}).then(function(r){ API.tok = r.token; save(K + 'tok', r.token); refresh(); toast('تغيّرت كلمة السر'); }).catch(function(e2){ toast(e2.message); });
    return;
  }
});
screenEl.addEventListener('change', function(e){
  const t = e.target;
  if (t.id === 'tmRole'){ const f = $('#tmSupF'); if (f) f.style.display = t.value === 'supplier' ? '' : 'none'; }
  if (t.id === 'shamQrIn' && t.files && t.files[0]){ readImage(t.files[0], 900, 0.9, function(d){ t.value = ''; if (!d) return; S.set.shamQr = d; persist(); refresh(); toast('رُفع رمز QR · يُحفظ على الخادم'); }); }
  if (t.id === 'shamName'){ S.set.shamName = t.value.trim().slice(0, 60); persist(); toast('حُفظ الاسم'); }
});
screenEl.addEventListener('keydown', function(e){ if (e.key === 'Enter' && (e.target.id === 'lgPass' || e.target.id === 'lgCode')){ const b = $('[data-act=srvLogin]'); if (b) b.click(); } });
