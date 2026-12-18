/* ===== إيبلا شوب · إضافات الواجهة =====
   الرئيسية (اختصارات الأقسام، رجال/نساء/أطفال، المميزة، العروض من لوحة الإدارة، صور الأقسام)،
   حساب الزبون (كلمة سر، دخول، مشترياتي، إعدادات، أسئلة شائعة)، البحث بالصورة، وباركود شام كاش. */

/* ---------- عام ---------- */
function pwHash(phone, pw){ return pinHash('acct:' + String(phone || '').replace(/\D/g, '').slice(-9) + ':' + pw); }
function custAuthed0(){ return !!(S.prof && S.prof.pw && S.auth); }
function hasAcct0(){ return !!(S.prof && S.prof.pw); }
function samePhone(a, b){ return String(a || '').replace(/\D/g, '').slice(-9) === String(b || '').replace(/\D/g, '').slice(-9) && String(a || '').replace(/\D/g, '').length >= 9; }
function shareImage(dataUrl, name){
  const P = window.Capacitor && window.Capacitor.Plugins, FS = P && P.Filesystem, SH = P && P.Share;
  if (FS && SH && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()){
    FS.writeFile({path:name, data:dataUrl.split(',')[1], directory:'CACHE'}).then(function(r){ return SH.share({title:name, files:[r.uri], dialogTitle:'احفظ الرمز أو افتحه في شام كاش'}); }).catch(function(){});
    return;
  }
  const a = document.createElement('a'); a.href = dataUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast('حُفظ الرمز · افتحه من تطبيق شام كاش');
}

/* ---------- الرئيسية ---------- */
const AUD = {m:['رجال', 'shirt', 'Men'], w:['نساء', 'bag', 'Women'], k:['أطفال', 'teddy', 'Kids']};
function audIc(k, s){ return '<svg class="ic" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" style="stroke-width:1.8" aria-hidden="true">' + (CI[AUD[k][1]] || '') + '</svg>'; }
function audOf(p){
  if (p.aud) return p.aud;
  const n = p.n || '';
  if (/أطفال|ولادي|بناتي|طفل|أولاد|بيبي/.test(n)) return 'k';
  if (/نسائي|نسائية|حريمي|للنساء|ستاتي/.test(n)) return 'w';
  if (/رجالي|رجالية|للرجال/.test(n)) return 'm';
  return '';
}
function audItems(a){ return PRODUCTS.filter(function(p){ return visibleP(p) && (audOf(p) === a || (a !== 'k' && audOf(p) === 'u')); }); }
function visibleP(p){ return !!p; }
function audCards(){
  return '<div class="audrow" role="group" aria-label="تسوّق حسب">' + Object.keys(AUD).map(function(k){ return '<a class="aud aud-' + k + '" href="#aud-' + k + '">' + audIc(k, 28) + '<b>' + AUD[k][0] + '</b><small>لباس وإكسسوارات</small></a>'; }).join('') + '</div>';
}
function catImgSrc(cid){
  const set = (S.set && S.set.catImg) || {};
  if (set[cid]) return set[cid];
  const p = PRODUCTS.find(function(x){ return x.cat === cid && visibleP(x); });
  return p ? imgSrc(p) : '';
}
function catThumb(c, i, sz){
  const src = catImgSrc(c.id), pl = PAL[i % PAL.length];
  return src ? '<span class="cc ph" style="background:' + pl[0] + '"><img src="' + esc(src) + '" alt="" loading="lazy"></span>' : '<span class="cc" style="background:' + pl[0] + ';color:' + pl[1] + '">' + catIcon(c.id, sz) + '</span>';
}
function shortBar(cats){
  if (!cats.length) return '';
  return '<nav class="qbar snap" aria-label="اختصارات الأقسام"><a href="#cats" class="q all">' + ic('grid', 16, 2.2) + 'الكل</a>'
    + '<a href="#deals" class="q hot">' + ic('fire', 16, 2.2) + 'العروض</a>'
    + cats.map(function(c){ return '<a href="#c-' + c.id + '" class="q">' + catIcon(c.id, 16) + c.n + '</a>'; }).join('') + '</nav>';
}
function featuredSec(){
  const f = PRODUCTS.filter(function(p){ return p.ft && visibleP(p); });
  if (!f.length) return '';
  return '<div class="sec"><h3>' + ic('star', 20, 2.2) + 'منتجات مميزة</h3><span class="end">' + rowBtns('rFt') + '</span></div>' + row('rFt', f);
}
/* اليوم بصيغة 2026-12-31 بتوقيت الجهاز، لمقارنة تواريخ ظهور العروض */
function todayKey(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
/* حالة العرض حسب تاريخيه: now ظاهر الآن، soon يبدأ لاحقًا، past انتهى */
function slideWhen(s){ const t = todayKey(); return s.from && t < s.from ? 'soon' : s.to && t > s.to ? 'past' : 'now'; }
function homeSlides(defs){
  const L2 = S.set && S.set.slides;
  if (!L2 || !L2.length) return defs;
  const out = L2.filter(function(s){ return s.on !== false && (s.lay === 'full' ? !!s.img : (s.t || s.img)) && slideWhen(s) === 'now'; }).map(function(s, i){
    return {k:'s' + ((i % 4) + 1), tag:esc(s.tag || ''), t:esc(s.t || ''), d:esc(s.d || ''), go:s.go || 'deals', cta:esc(s.cta || 'تسوّق الآن'), img:s.img || '', icon:s.img ? '' : 'tag', full:s.lay === 'full' && !!s.img};
  });
  return out;
}
function vAud(a){
  if (!AUD[a]) return vHome();
  const items = audItems(a), cats = {};
  items.forEach(function(p){ cats[p.cat] = (cats[p.cat] || 0) + 1; });
  const f = S.audCat && cats[S.audCat] ? S.audCat : '';
  const shown = items.filter(function(p){ return !f || p.cat === f; });
  const h = tb(AUD[a][0], {sub:'لباس وإكسسوارات · ' + nq(items.length, F.prod)})
    + '<div class="audtabs">' + Object.keys(AUD).map(function(k){ return '<a href="#aud-' + k + '" class="' + (k === a ? 'on' : '') + '">' + audIc(k, 18) + AUD[k][0] + '</a>'; }).join('') + '</div>'
    + (Object.keys(cats).length > 1 ? '<div class="chips snap" style="padding:8px 16px 4px"><button type="button" class="chip' + (f ? '' : ' on') + '" data-x="audcat" data-v="">الكل</button>' + Object.keys(cats).map(function(cid){ const c = CATS.find(function(x){ return x.id === cid; }); return c ? '<button type="button" class="chip' + (f === cid ? ' on' : '') + '" data-x="audcat" data-v="' + cid + '">' + c.n + ' · ' + cats[cid] + '</button>' : ''; }).join('') + '</div>' : '')
    + (shown.length ? '<div style="height:8px"></div>' + grid(shown) : shkSay('present', L('لسا ما في منتجات ' + AUD[a][0] + ' هون. عم نصوّر بضاعة جديدة كل أسبوع، ولو بدك شي معيّن صوّرلي ياه.', 'No ' + AUD[a][2] + ' products here yet. We add new items every week; if you want something specific, send me a photo.'), '<div class="bubact"><a class="btn sm" href="#request">' + ic('cam', 16) + L('صوّرها', 'Send a photo') + '</a></div>', 'noresult'))
    + '<div style="height:24px"></div>';
  return {html:h, bottom:nav('cats')};
}

/* ---------- لوحة الإدارة: الواجهة الرئيسية ---------- */
const SL_GO = [['deals', 'العروض'], ['new', 'وصل حديثًا'], ['best', 'الأكثر مبيعًا'], ['request', 'اطلبه منا'], ['aud-m', 'رجال'], ['aud-w', 'نساء'], ['aud-k', 'أطفال']];
function slideDefaults(){ return [
  {on:true, tag:'الأكثر طلبًا', t:'مطبخك أسهل', d:'أدوات منزلية بأسعار الخير', go:'deals', cta:'تسوّق الآن', img:''},
  {on:true, tag:'تخفيضات', t:'عروض الأسبوع', d:'أسعار مخفّضة لفترة محدودة', go:'deals', cta:'اكتشف العروض', img:''},
  {on:true, tag:'شيخ الكار', t:'صوّرها وأنا بلاقيها', d:'صوّر ما تريد ونحضره لك', go:'request', cta:'أرسل صورة', img:''}
]; }
function vAHome(){
  const st = S.set, sl = st.slides || null;
  let h = tb('الواجهة الرئيسية', {sub:'العروض والمنتجات المميزة وصور الأقسام'});
  h += '<div class="fsec card"><h3>' + ic('fire', 20) + 'العروض المتحركة</h3>';
  if (!sl) h += '<p style="font-size:14px">تظهر الآن العروض التلقائية. خصّصها لتكتب عروضك وتضع صورها بنفسك.</p><button type="button" class="btn sm" style="margin-top:8px" data-x="slcustom">' + ic('pencil', 16) + 'خصّص العروض</button>';
  else {
    h += sl.map(function(s, i){
      const w = slideWhen(s), full = s.lay === 'full';
      const st = s.on === false ? '<span class="badge bd-p">مخفي</span>' : w === 'soon' ? '<span class="badge bd-acc">يبدأ ' + ltr(s.from) + '</span>' : w === 'past' ? '<span class="badge bd-red">انتهى</span>' : '<span class="badge bd-grn">ظاهر الآن</span>';
      return '<div class="slbox"><div class="slhd"><b>عرض ' + (i + 1) + '</b>' + st + '<label class="sw"><input type="checkbox" data-x="slon" data-i="' + i + '"' + (s.on !== false ? ' checked' : '') + '><span>ظاهر</span></label>'
        + '<button type="button" class="ib" data-x="slup" data-i="' + i + '" aria-label="انقل للأعلى"' + (i ? '' : ' disabled') + '>' + ic('back', 16, 2.2, 'rot90') + '</button><button type="button" class="ib" data-x="sldown" data-i="' + i + '" aria-label="انقل للأسفل"' + (i < sl.length - 1 ? '' : ' disabled') + '>' + ic('back', 16, 2.2, 'rotd90') + '</button><button type="button" class="ib" data-x="sldel" data-i="' + i + '" aria-label="حذف">' + ic('trash', 18) + '</button></div>'
        + '<div class="g2"><label>الشكل<select data-sl="' + i + '" data-k="lay" data-re="1"><option value="mix"' + (full ? '' : ' selected') + '>نص وصورة</option><option value="full"' + (full ? ' selected' : '') + '>صورة كاملة</option></select></label><label>يفتح<select data-sl="' + i + '" data-k="go">'
        + SL_GO.concat(CATS.filter(function(c){ return catCount(c.id); }).map(function(c){ return ['c-' + c.id, 'قسم: ' + c.n]; })).map(function(o){ return '<option value="' + o[0] + '"' + (s.go === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>'
        + (full ? '<label class="l1">اسم العرض (لا يظهر على الصورة)<input data-sl="' + i + '" data-k="t" value="' + esc(s.t || '') + '"></label>'
          : '<div class="g2"><label>الشارة<input data-sl="' + i + '" data-k="tag" value="' + esc(s.tag || '') + '" placeholder="مثلاً: خصم 20%"></label><label>العنوان<input data-sl="' + i + '" data-k="t" value="' + esc(s.t || '') + '"></label></div>'
          + '<label class="l1">الوصف<input data-sl="' + i + '" data-k="d" value="' + esc(s.d || '') + '"></label>'
          + '<label class="l1">نص الزر<input data-sl="' + i + '" data-k="cta" value="' + esc(s.cta || '') + '"></label>')
        + '<div class="g2"><label>يظهر من<input type="date" dir="ltr" data-sl="' + i + '" data-k="from" data-re="1" value="' + esc(s.from || '') + '"></label><label>حتى<input type="date" dir="ltr" data-sl="' + i + '" data-k="to" data-re="1" value="' + esc(s.to || '') + '"></label></div>'
        + '<div class="slimg' + (full ? ' wide' : '') + '">' + (s.img ? '<img src="' + esc(s.img) + '" alt="">' : '') + '<label class="upl">' + ic('cam', 18) + (s.img ? 'غيّر الصورة' : 'أضف صورة') + '<input type="file" accept="image/*" data-xf="slimg" data-i="' + i + '"></label>' + (s.img ? '<button type="button" class="btn sm ghost" data-x="slimgdel" data-i="' + i + '">أزل الصورة</button>' : '') + '</div>'
        + (full ? '<p class="muted slhint">تغطي الصورة البانر كله، والضغط عليها يفتح الصفحة التي اخترتها. أنسب مقاس: عرضها ضعف ارتفاعها، مثل 1200×580. اجعل الكتابة في وسط الصورة لأن أطرافها قد تُقصّ قليلًا على بعض الشاشات.' + (s.img ? '' : ' <b>لا يظهر هذا العرض من دون صورة.</b>') + '</p>'
          : '<p class="muted slhint">التاريخان اختياريان: إن تركتهما فارغين يبقى العرض ظاهرًا.</p>') + '</div>';
    }).join('')
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm" data-x="sladd"' + (sl.length >= 6 ? ' disabled' : '') + '>' + ic('plus', 16) + 'أضف عرضًا</button><button type="button" class="btn sm ghost" data-x="slauto">ارجع للعروض التلقائية</button></div>';
  }
  h += '</div>';
  const live = PRODUCTS.slice();
  h += '<div class="fsec card"><h3>' + ic('star', 20) + 'المنتجات المميزة (' + live.filter(function(p){ return p.ft; }).length + ')</h3><p class="muted" style="font-size:13px;margin:-4px 0 8px">تظهر في قسم «منتجات مميزة» على الرئيسية. «الأكثر مبيعًا» يُحسب تلقائيًا من الطلبات.</p>'
    + (live.length ? '<div class="ftlist">' + live.map(function(p){ return '<label class="ftit"><img src="' + imgSrc(p) + '" alt=""><span>' + esc(p.n) + '</span><input type="checkbox" data-x="ft" data-id="' + p.id + '"' + (p.ft ? ' checked' : '') + '></label>'; }).join('') + '</div>' : '<p class="muted">أضف منتجات أولًا.</p>') + '</div>';
  const cats = CATS.filter(function(c){ return catCount(c.id); });
  h += '<div class="fsec card"><h3>' + ic('grid', 20) + 'صور الأقسام</h3><p class="muted" style="font-size:13px;margin:-4px 0 8px">إن لم تضع صورة، تظهر صورة أول منتج في القسم.</p>'
    + (cats.length ? '<div class="catimgs">' + cats.map(function(c, i){ return '<div class="ci">' + catThumb(c, i, 24) + '<b>' + c.n + '</b><label class="upl sm">' + ic('cam', 16) + 'صورة<input type="file" accept="image/*" data-xf="catimg" data-id="' + c.id + '"></label>' + (st.catImg && st.catImg[c.id] ? '<button type="button" class="ib" data-x="catimgdel" data-id="' + c.id + '" aria-label="أزل الصورة">' + ic('trash', 16) + '</button>' : '') + '</div>'; }).join('') + '</div>' : '<p class="muted">تظهر الأقسام هنا بعد إضافة منتجاتها.</p>') + '</div><div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin'), adm:true, after:function(){
    view.querySelectorAll('[data-sl]').forEach(function(el){ el.addEventListener('input', function(){ const s = (S.set.slides || [])[+el.dataset.sl]; if (s){ s[el.dataset.k] = el.value; xSave(); } }); el.addEventListener('change', function(){ const s = (S.set.slides || [])[+el.dataset.sl]; if (!s) return; s[el.dataset.k] = el.value; if (el.dataset.re){ clearTimeout(xSaveT); persist(); refresh(); } else xSave(); }); });
  }};
}
let xSaveT = 0;
function xSave(){ clearTimeout(xSaveT); xSaveT = setTimeout(persist, 400); }
function setFt(id, v){
  const p = PMAP[id]; if (!p) return;
  p.ft = v;
  if (!p.custom) S.ovr[id] = Object.assign({}, S.ovr[id] || {}, {ft:v});
  persist();
}

/* ---------- حساب الزبون ---------- */
function vLoginLocal(sign){
  const pr = S.prof || {};
  const h = tb(sign ? 'إنشاء حساب' : 'تسجيل الدخول', {sub:'حسابك محمي بكلمة سر'})
    + '<div class="lockbox" style="padding-top:8px">' + logo(64)
    + '<form class="fsec card" id="custForm" style="width:100%;text-align:start" novalidate>'
    + (sign ? '<div class="fld"><label for="cuName">الاسم</label><input id="cuName" type="text" autocomplete="name" value="' + esc(pr.name || '') + '"></div>' : '')
    + '<div class="fld"><label for="cuPhone">رقم الهاتف (واتساب)</label><input id="cuPhone" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="09xx xxx xxx" value="' + esc(pr.phone || '') + '"></div>'
    + '<div class="fld"><label for="cuPw">كلمة السر' + (sign ? ' (6 أحرف على الأقل)' : '') + '</label><input id="cuPw" type="password" autocomplete="' + (sign ? 'new-password' : 'current-password') + '" dir="ltr"></div>'
    + '<button type="button" class="btn" style="width:100%;margin-top:6px" data-x="' + (sign ? 'signup' : 'login') + '">' + (sign ? 'أنشئ حسابي' : 'دخول') + '</button>'
    + (sign ? '' : '<button type="button" class="btn ghost" style="width:100%;margin-top:6px" data-x="forgot">نسيت كلمة السر؟</button>')
    + '</form><p class="muted" style="font-size:13.5px;margin-top:6px">' + (sign ? 'عندك حساب؟ <a href="#login" style="color:var(--pt);font-weight:800">سجّل الدخول</a>' : 'ليس لديك حساب؟ <a href="#signup" style="color:var(--pt);font-weight:800">أنشئ حسابًا</a> · أو يُنشأ مع أول طلب') + '</p>'
    + (!SERVER ? '<p class="muted" style="font-size:12px;margin-top:4px">في هذه النسخة يُحفظ الحساب على هذا الجهاز.</p>' : '') + '</div>';
  return {html:h, bottom:nav('account')};
}
function vAcctSetLocal(){
  if (hasAcct() && !S.auth) return vLogin();
  const pr = S.prof || {}, nt = pr.notif || 'wa';
  const h = tb('إعدادات الحساب', {})
    + '<div class="fsec card"><h3>' + ic('user', 20) + 'معلوماتي</h3>'
    + '<div class="fld"><label for="asNick">الاسم المستعار <small>(يظهر في التطبيق بدل اسمك)</small></label><input id="asNick" type="text" value="' + esc(pr.nick || '') + '" placeholder="مثلاً: أبو خالد"></div>'
    + '<div class="fld"><label for="asName">الاسم</label><input id="asName" type="text" value="' + esc(pr.name || '') + '"></div>'
    + '<div class="fld"><label for="asPhone">رقم الهاتف</label><input id="asPhone" type="tel" dir="ltr" value="' + esc(pr.phone || '') + '"' + (hasAcct() ? ' readonly' : '') + '><div class="hint">' + (hasAcct() ? 'رقم الحساب لا يتغير. لتغييره تواصل مع خدمة العملاء.' : '') + '</div></div>'
    + '<div class="fld"><label for="asEmail">البريد الإلكتروني <small>(اختياري)</small></label><input id="asEmail" type="email" dir="ltr" value="' + esc(pr.email || '') + '" placeholder="name@example.com"></div>'
    + '<div class="fld"><label for="asArea">المحافظة</label><select id="asArea"><option value="">—</option>' + AREAS.map(function(a){ return '<option value="' + a.id + '"' + (areaId(pr.area) === a.id ? ' selected' : '') + '>' + a.n + '</option>'; }).join('') + '</select></div>'
    + '<div class="fld"><label for="asAddr">العنوان بالتفصيل (المدينة أو البلدة، الحي، أقرب معلم)</label><input id="asAddr" type="text" value="' + esc(pr.addr || '') + '"></div></div>'
    + '<div class="fsec card"><h3>' + ic('bell', 20) + 'الإشعارات</h3><p class="muted" style="font-size:13px;margin:-4px 0 8px">كيف تحب أن تصلك أخبار طلباتك والعروض؟</p><div class="seg" role="radiogroup">'
    + [['wa', 'واتساب'], ['tg', 'تلغرام'], ['em', 'إيميل']].map(function(o){ return '<button type="button" role="radio" aria-checked="' + (nt === o[0]) + '" class="' + (nt === o[0] ? 'on' : '') + '" data-x="notif" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'
    + (nt === 'em' && !pr.email ? '<p class="hint" style="color:var(--red)">أضف بريدك الإلكتروني أعلاه.</p>' : '') + (nt === 'tg' ? '<div class="fld" style="margin-top:8px"><label for="asTg">معرّف تلغرام</label><input id="asTg" type="text" dir="ltr" value="' + esc(pr.tg || '') + '" placeholder="@username"></div>' : '') + '</div>'
    + '<div class="pad"><button type="button" class="btn" style="width:100%" data-x="saveacct">' + ic('check', 20, 2.4) + 'حفظ</button></div>'
    + '<div class="fsec card"><h3>' + ic('lock', 20) + (hasAcct() ? 'تغيير كلمة السر' : 'اختر كلمة سر لحسابك') + '</h3>'
    + (hasAcct() ? '<div class="fld"><label for="asOld">كلمة السر الحالية</label><input id="asOld" type="password" dir="ltr" autocomplete="current-password"></div>' : '')
    + '<div class="fld"><label for="asNew">كلمة السر الجديدة (6 أحرف على الأقل)</label><input id="asNew" type="password" dir="ltr" autocomplete="new-password"></div>'
    + '<button type="button" class="btn sm" data-x="setpw">' + (hasAcct() ? 'غيّر كلمة السر' : 'احفظ كلمة السر') + '</button>'
    + (hasAcct() ? '<button type="button" class="btn sm ghost" style="margin-inline-start:6px" data-x="forgot">نسيت كلمة السر؟</button>' : '') + '</div>'
    + (hasAcct() ? '<div class="pad"><button type="button" class="btn line" style="width:100%" data-x="logout">' + ic('logout', 20) + 'تسجيل الخروج</button></div>' : '') + '<div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}
function vHistory(){
  if (hasAcct() && !S.auth) return vLogin();
  const rows = [];
  myOrders().forEach(function(o){ if (o.status === 'cancel') return; (o.items || []).forEach(function(it){ rows.push({o:o, it:it}); }); });
  const h = tb('مشترياتي السابقة', {sub:nq(rows.length, F.piece)})
    + (rows.length ? '<div class="hist">' + rows.map(function(r){
      const p = PMAP[r.it.id];
      return '<div class="hrow card">' + (p ? '<a href="#p-' + p.id + '"><img src="' + imgSrc(p) + '" alt=""></a>' : '<span class="ph0">' + ic('box', 24) + '</span>') + '<div class="t"><b>' + esc(p ? pN(p) : (r.it.n || 'منتج')) + '</b><small>' + fmtDate(r.o.placed) + ' · ' + esc(r.o.no) + ' · ' + statusLabel(r.o) + '</small><small>' + (varText(p || {}, r.it.ci, r.it.sz) || '') + (r.it.q > 1 ? ' · ×' + r.it.q : '') + ' · ' + moneyT(r.it.ps * r.it.q) + '</small></div>'
        + (p ? '<button type="button" class="btn sm line" data-x="reorder" data-id="' + p.id + '" data-ci="' + (r.it.ci || 0) + '" data-sz="' + esc(r.it.sz || '') + '">' + ic('refresh', 16) + 'اطلبه مجددًا</button>' : '') + '</div>';
    }).join('') + '</div>' : '<div class="empty"><span class="big">' + ic('box', 44) + '</span><h3>لا توجد مشتريات بعد</h3><p>بعد أول طلب تظهر هنا كل القطع التي اشتريتها، لتطلبها مرة أخرى بضغطة.</p><a class="btn sm" href="#home">تسوّق الآن</a></div>')
    + '<div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}
const FAQ = [
  ['إلى أين توصلون؟', COVER_TEXT + ' تختار محافظتك وتكتب عنوانك عند إتمام الطلب.', 'Where do you deliver?', COVER_EN + ' Choose your governorate and write your address at checkout.'],
  ['متى يصل طلبي؟', 'خلال 2 إلى 4 أيام من الطلب، ومن 4 إلى 6 أيام للمنطقة الشرقية (دير الزور والرقة والحسكة). تتابع كل مرحلة من «طلباتي».', 'When will my order arrive?', 'Within 2 to 4 days, or 4 to 6 days for the eastern region (Deir ez-Zor, Raqqa and Hasakah). Track every step in «My orders».'],
  ['كيف أدفع؟', 'تدفع عند الاستلام في كل سوريا، بلا عربون ولا دفع مسبق. ويمكنك إن أحببت التحويل إلى حساب «إيبلا شوب» عبر شام كاش بمسح الباركود. الطلبات التي تزيد على ' + moneyT(syp(BIG_USD)) + ' نؤكدها معك على واتساب قبل التجهيز.', 'How do I pay?', 'You pay on delivery anywhere in Syria, with no deposit and no prepayment. If you prefer, you can transfer to the «Ebla Shop» account via Sham Cash by scanning the barcode. For orders over ' + moneyT(syp(BIG_USD)) + ' we confirm with you on WhatsApp before preparing.'],
  ['لماذا قد يتغير السعر؟', FX_NOTE + ' أما طلبك فسعره يثبت لحظة تأكيده: تدفع المبلغ المكتوب في الطلب حتى لو تغيّر سعر الصرف قبل الاستلام.', 'Why can a price change?', 'Prices follow the US dollar exchange rate and may change with it. Your order price is fixed the moment you confirm it: you pay the amount written on the order even if the rate changes before delivery.'],
  ['أنا خارج سوريا، هل أستطيع الطلب؟', 'نعم. عند إتمام الطلب اختر «خارج سوريا» واكتب بلدك وعنوانك. لا تُحسب أجرة شحن في التطبيق، وبعد الطلب تتواصل معنا على واتساب لنتفق على طريقة الدفع والشحن، لأن كل بلد يختلف عن الآخر.', 'I am outside Syria. Can I order?', 'Yes. At checkout choose «Outside Syria» and enter your country and address. No shipping fee is charged in the app; after ordering, contact us on WhatsApp to agree on payment and shipping, since every country differs.'],
  ['ما هو «ختم الفحص»؟', 'يفحص شيخ الكار كل قطعة قبل التغليف: مطابقتها للصور، وسلامتها، وتشغيل الأجهزة، واكتمال الملحقات، ثم يضع عليها الختم.', 'What is the inspection seal?', 'Sheikh al-Kar checks every item before packing: it matches the photos, is intact, devices work and accessories are complete, then stamps it.'],
  ['هل يمكنني الإرجاع أو الاستبدال؟', 'الاستبدال خلال 3 أيام من التسليم إذا كانت القطعة سليمة وفي تغليفها مع الفاتورة، وأجرة شحن التبديل عليك. إرجاع المبلغ للقطعة المعيبة أو التي وصلتك بالخطأ فقط، وتكاليفها علينا.', 'Can I return or exchange?', 'You can exchange within 3 days of delivery if the item is intact, in its packaging, with the invoice; you pay the exchange shipping. Refunds are only for items that are faulty or sent by mistake, and we cover those costs.'],
  ['هل المنتجات عليها كفالة؟', 'الكفالة حسب المورد ومذكورة في صفحة كل منتج. إن لم يقدّم المورد كفالة يُكتب «بدون كفالة».', 'Do products have a warranty?', 'Warranty is provided by the supplier and shown on each product page. If there is none, it says «No warranty».'],
  ['كيف أتتبّع شحنتي؟', 'بعد أن نفحص طلبك ونغلّفه نسلّمه لشركة الشحن، فيظهر رقم الشحنة في صفحة طلبك داخل «طلباتي» لتتبّعه.', 'How do I track my shipment?', 'After we inspect and pack your order we hand it to the shipping company, and the shipment number appears on your order page in «My orders» so you can track it.'],
  ['لم أجد المنتج الذي أريده', 'صوّره أو أرسل لقطة شاشة من «اطلبه منا»، أو جرّب البحث بالصورة، ونرد عليك بالسعر والتوفر.', 'I can\'t find what I want', 'Send a photo or screenshot via «Request it», or try photo search, and we\'ll reply with price and availability.'],
  ['هل أحتاج إلى حساب؟', 'لا. تطلب بالاسم ورقم الهاتف والعنوان فقط. وبعد تأكيد الطلب تستطيع، إن أردت، أن تختار كلمة سر لتتابع طلباتك من أي جهاز وتجمع النقاط.', 'Do I need an account?', 'No. You order with just your name, phone number and address. After the order is confirmed you can, if you like, choose a password to follow your orders from any device and collect points.'],
  ['نسيت كلمة السر', 'اضغط «نسيت كلمة السر؟» في صفحة الدخول وراسل خدمة العملاء عبر واتساب من رقمك نفسه، ونساعدك في استعادتها.', 'I forgot my password', 'Tap «Forgot password?» on the login page and message customer service on WhatsApp from the same number; we\'ll help you recover it.']
];
function vFaq(){
  const h = tb('الأسئلة الشائعة', {}) + '<div class="faq" data-noi18n>' + FAQ.map(function(q){ return '<details class="card"><summary>' + esc(L(q[0], q[2])) + ic('chev', 16, 2.2) + '</summary><p>' + esc(L(q[1], q[3])) + '</p></details>'; }).join('') + '</div>'
    + shkSay('smile', L('ما لقيت جواب سؤالك؟ اسألني أنا، أو احكي مع خدمة العملاء عَ واتساب.', 'Didn\'t find your answer? Ask me, or chat with customer service on WhatsApp.'), '<div class="bubact"><a class="btn sm" href="#chat">' + L('اسأل شيخ الكار', 'Ask Sheikh al-Kar') + '</a><a class="btn sm line" href="' + waLink(S.set.waS, 'مرحبًا خدمة عملاء إيبلا شوب، لدي سؤال:') + '" target="_blank" rel="noopener">' + ic('wa', 16) + 'واتساب</a></div>', 'noresult') + '<div style="height:24px"></div>';
  return {html:h, bottom:nav('account')};
}

/* ---------- البحث بالصورة (على الجهاز: ألوان الصورة وشكلها العام) ---------- */
const PFEAT = {};
function imgFeat(im){
  const c = document.createElement('canvas'), N = 32; c.width = N; c.height = N;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data, hist = new Float32Array(8 * 3 * 3 + 4), g = [];
  let cnt = 0;
  for (let i = 0; i < d.length; i += 4){
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), v = mx, s = mx ? (mx - mn) / mx : 0;
    g.push((r + gg + b) / 3);
    if (v > 0.93 && s < 0.08) continue; /* تجاهل الخلفية البيضاء */
    let hh = 0; if (mx !== mn){ hh = mx === r ? (gg - b) / (mx - mn) : mx === gg ? 2 + (b - r) / (mx - mn) : 4 + (r - gg) / (mx - mn); hh = ((hh * 60) + 360) % 360; }
    if (s < 0.15) hist[72 + Math.min(3, Math.floor(v * 4))] += 1;
    else hist[Math.floor(hh / 45) * 9 + Math.min(2, Math.floor(s * 3)) * 3 + Math.min(2, Math.floor(v * 3))] += 1;
    cnt++;
  }
  if (cnt) for (let i = 0; i < hist.length; i++) hist[i] /= cnt;
  /* بصمة الشكل: 8×8 متوسط الإضاءة */
  const sh = []; for (let by = 0; by < 8; by++) for (let bx = 0; bx < 8; bx++){ let s = 0; for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) s += g[(by * 4 + yy) * N + bx * 4 + xx]; sh.push(s / 16); }
  const avg = sh.reduce(function(a, b){ return a + b; }, 0) / 64;
  return {h:hist, s:sh.map(function(v){ return v > avg ? 1 : 0; })};
}
function featSim(a, b){
  let hi = 0; for (let i = 0; i < a.h.length; i++) hi += Math.min(a.h[i], b.h[i]);
  let ham = 0; for (let i = 0; i < 64; i++) if (a.s[i] !== b.s[i]) ham++;
  return hi * 0.75 + (1 - ham / 64) * 0.25;
}
function loadFeat(p){
  if (PFEAT[p.id]) return Promise.resolve(PFEAT[p.id]);
  return new Promise(function(res){
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function(){ try { PFEAT[p.id] = imgFeat(im); } catch (e) { PFEAT[p.id] = null; } res(PFEAT[p.id]); };
    im.onerror = function(){ res(null); };
    im.src = imgSrc(p);
  });
}
function vPSearch(){
  const ps = S.ps || {};
  let h = tb('البحث بالصورة', {sub:'تجريبي · صوّر قطعة ونبحث عن شبيهها'})
    + '<div class="fsec card"><label class="upl big">' + (ps.img ? '<img src="' + ps.img + '" alt="صورتك">' + 'صوّر قطعة أخرى' : ic('cam', 30, 1.8) + 'صوّر القطعة أو اختر صورة') + '<input type="file" accept="image/*" data-xf="psimg"></label>'
    + '<p class="muted" style="font-size:12.5px;margin-top:8px"><span class="badge bd-acc">تجريبي</span> النتائج تقريبية حسب ألوان القطعة وشكلها العام، وقد لا تكون دقيقة. صوّرها على خلفية فاتحة وبإضاءة جيدة. للنتيجة الأكيدة أرسل الصورة من «اطلبه منا».</p></div>';
  if (ps.busy) h += '<div class="fsec card emptyhome"><span class="spin"></span><b>يقارن صورتك بالمنتجات…</b></div>';
  else if (ps.res){
    const items = ps.res.map(function(id){ return PMAP[id]; }).filter(Boolean);
    h += items.length ? '<div class="sec"><h3>' + ic('search', 20, 2.2) + 'الأقرب لصورتك</h3></div>' + grid(items) : '';
    h += shkSay(items.length ? 'inspect' : 'surprised', items.length ? L('هدول أقرب شي لقيته. إذا مو هو بالضبط، ابعتلي الصورة وأنا بلاقيلك ياه.', 'These are the closest I found. If it\'s not exactly it, send me the photo and I\'ll find it.') : L('ما لقيت شي يشبهها عنا. ابعتلي الصورة وأنا بلاقيلك ياه.', 'Nothing similar here yet. Send me the photo and I\'ll find it.'), '<div class="bubact"><a class="btn sm" href="#request">' + ic('cam', 16) + L('ابعتلي ياها', 'Send it to me') + '</a></div>', 'noresult');
  }
  return {html:h + '<div style="height:24px"></div>', bottom:nav('home')};
}
function runPSearch(dataUrl){
  S.ps = {img:dataUrl, busy:true}; refresh();
  const im = new Image();
  im.onload = function(){
    let q; try { q = imgFeat(im); } catch (e) { S.ps.busy = false; S.ps.res = []; refresh(); return; }
    const list = PRODUCTS.filter(visibleP);
    Promise.all(list.map(loadFeat)).then(function(fs){
      const sc = list.map(function(p, i){ return [p.id, fs[i] ? featSim(q, fs[i]) : 0]; }).filter(function(x){ return x[1] > 0.32; }).sort(function(a, b){ return b[1] - a[1]; });
      S.ps.busy = false; S.ps.res = sc.slice(0, 12).map(function(x){ return x[0]; });
      if (!S.ps.res.length) S.miss = (S.miss || []).concat(['[بحث بالصورة]']).slice(-50);
      if (route === 'psearch') refresh();
    });
  };
  im.src = dataUrl;
}

/* ---------- الأوامر ---------- */
document.addEventListener('click', function(e){
  const t = e.target.closest('[data-x]'); if (!t || t.disabled) return;
  const k = t.dataset.x, i = +t.dataset.i, sl = S.set.slides;
  const val = function(id){ const el = $('#' + id); return el ? el.value.trim() : ''; };
  switch (k){
    case 'audcat': S.audCat = t.dataset.v; refresh(); break;
    case 'slcustom': S.set.slides = slideDefaults(); persist(); refresh(); break;
    case 'sladd': if (sl && sl.length < 6){ sl.push({on:true, tag:'', t:'عرض جديد', d:'', go:'deals', cta:'تسوّق الآن', img:''}); persist(); refresh(); } break;
    case 'sldel': if (sl){ sl.splice(i, 1); if (!sl.length) delete S.set.slides; persist(); refresh(); } break;
    case 'slup': if (sl && i > 0){ const x = sl[i]; sl[i] = sl[i - 1]; sl[i - 1] = x; persist(); refresh(); } break;
    case 'sldown': if (sl && i < sl.length - 1){ const x = sl[i]; sl[i] = sl[i + 1]; sl[i + 1] = x; persist(); refresh(); } break;
    case 'slon': if (sl && sl[i]){ sl[i].on = t.checked; persist(); } break;
    case 'slimgdel': if (sl && sl[i]){ sl[i].img = ''; persist(); refresh(); } break;
    case 'slauto': delete S.set.slides; persist(); refresh(); toast('عادت العروض التلقائية'); break;
    case 'ft': setFt(t.dataset.id, t.checked); toast(t.checked ? 'أُضيف إلى المميزة' : 'أُزيل من المميزة'); break;
    case 'catimgdel': if (S.set.catImg){ delete S.set.catImg[t.dataset.id]; persist(); refresh(); } break;
    case 'login': {
      const ph = val('cuPhone'), pw = ($('#cuPw') || {}).value || '';
      if (!hasAcct()){ toast('لا يوجد حساب بهذا الرقم على هذا الجهاز · أنشئ حسابًا'); go('signup'); return; }
      if (!samePhone(ph, S.prof.phone) || pwHash(S.prof.phone, pw) !== S.prof.pw){ toast('الرقم أو كلمة السر غير صحيحة'); return; }
      S.auth = true; persist(); toast('أهلًا ' + (S.prof.nick || S.prof.name || '')); go('account'); break;
    }
    case 'signup': {
      const nm = val('cuName'), ph = val('cuPhone'), pw = ($('#cuPw') || {}).value || '';
      if (nm.length < 2){ toast('اكتب اسمك'); return; }
      if (!phoneOk(ph)){ toast('الرقم غير صحيح'); return; }
      if (pw.length < 6){ toast('كلمة السر 6 أحرف على الأقل'); return; }
      if (hasAcct() && !samePhone(ph, S.prof.phone)){ toast('يوجد حساب آخر على هذا الجهاز · سجّل الخروج منه أولًا'); return; }
      S.prof.name = nm; S.prof.phone = ph; S.prof.pw = pwHash(ph, pw); S.prof.acct = true; S.auth = true; persist(); toast('أُنشئ حسابك'); go('account'); break;
    }
    case 'forgot': { const ph = val('cuPhone') || (S.prof && S.prof.phone) || ''; window.open(waLink(S.set.waS, 'مرحبًا خدمة عملاء إيبلا شوب، نسيت كلمة سر حسابي المرتبط بالرقم ' + ph + '. أرجو مساعدتي في استعادتها.'), '_blank'); break; }
    case 'logout': S.auth = false; persist(); toast('سُجّل الخروج'); go('home'); break;
    case 'notif': S.prof.notif = t.dataset.v; persist(); refresh(); break;
    case 'saveacct': {
      const em = val('asEmail');
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ toast('البريد الإلكتروني غير صحيح'); return; }
      S.prof.nick = val('asNick'); if (val('asName')) S.prof.name = val('asName'); if (!hasAcct() && val('asPhone')) S.prof.phone = val('asPhone');
      S.prof.email = em; S.prof.area = val('asArea') || S.prof.area; S.prof.addr = val('asAddr'); if ($('#asTg')) S.prof.tg = val('asTg');
      persist(); toast('حُفظت إعدادات حسابك'); break;
    }
    case 'setpw': {
      const nw = ($('#asNew') || {}).value || '';
      if (hasAcct() && pwHash(S.prof.phone, ($('#asOld') || {}).value || '') !== S.prof.pw){ toast('كلمة السر الحالية غير صحيحة'); return; }
      if (nw.length < 6){ toast('كلمة السر 6 أحرف على الأقل'); return; }
      if (!phoneOk(S.prof.phone || '')){ toast('أضف رقم هاتفك أولًا'); return; }
      S.prof.pw = pwHash(S.prof.phone, nw); S.prof.acct = true; S.auth = true; persist(); toast('حُفظت كلمة السر'); refresh(); break;
    }
    case 'reorder': addToCart(t.dataset.id, +t.dataset.ci || 0, t.dataset.sz || '', 1); toast('أُضيف إلى السلة', 'عرض السلة', function(){ go('cart'); }); break;
    case 'saveqr': if (S.set.shamQr) shareImage(S.set.shamQr, 'EblaShop-ShamCash.jpg'); break;
    case 'shamqrdel': delete S.set.shamQr; persist(); refresh(); break;
    case 'ctqrdel': { const c = ctCur(); if (c){ c.f.sCashQr = ''; persist(); refresh(); } break; }
  }
});
document.addEventListener('change', function(e){
  const t = e.target; if (!t.dataset || !t.dataset.xf) return;
  const f = t.files && t.files[0]; if (!f) return;
  const kind = t.dataset.xf;
  readImage(f, kind === 'psimg' ? 640 : kind === 'catimg' ? 420 : kind === 'slimg' ? 1200 : 900, kind === 'shamqr' || kind === 'ctqr' ? 0.95 : 0.84, function(d){
    if (!d){ toast('تعذّرت قراءة الصورة، جرّب صورة أخرى'); return; }
    if (kind === 'psimg'){ runPSearch(d); return; }
    if (kind === 'catimg'){ S.set.catImg = S.set.catImg || {}; S.set.catImg[t.dataset.id] = d; }
    else if (kind === 'slimg'){ const s = (S.set.slides || [])[+t.dataset.i]; if (s) s.img = d; }
    else if (kind === 'shamqr'){ S.set.shamQr = d; }
    else if (kind === 'ctqr'){ const c = ctCur(); if (c) c.f.sCashQr = d; }
    persist(); refresh(); toast('حُفظت الصورة');
  });
});
