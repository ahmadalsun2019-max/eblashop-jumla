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
