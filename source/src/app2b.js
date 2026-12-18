/* ---------- customer views ---------- */
function bestIds(){ return EMPTY ? PRODUCTS.slice().sort(function(a, b){ return (b.rc || 0) - (a.rc || 0); }).slice(0, 8).map(function(p){ return p.id; }) : BEST; }
/* العروض المتحركة أعلى الرئيسية. العرض بشكل «صورة كاملة» يكون كله رابطًا */
/* البند 44: كلمة واحدة مميّزة في عنوان البانر بخط عريض تحتها. تُحدَّد بنجمتين *هكذا*، وإلا فآخر كلمة في العنوان */
function bnTitle(t){
  t = String(t || '');
  if (/\*[^*<>]+\*/.test(t)) return t.replace(/\*([^*<>]+)\*/, '<span class="hl">$1</span>').replace(/\*/g, '');
  if (/[<&]/.test(t)) return t;
  const i = t.trim().lastIndexOf(' ');
  return i < 1 ? '<span class="hl">' + t + '</span>' : t.slice(0, i + 1) + '<span class="hl">' + t.trim().slice(i + 1) + '</span>';
}
/* البند 100: وعد المتجر أول ما يراه الزبون: شيخ الكار وختمه، وسطر يشرح من نحن. أرضية حجرية فاتحة لا بلوك ملوّن */
function promiseHero(){
  /* 17 كانون الأول (طلب صاحب المشروع): الرئيسية بلا حشو. الوعد سطر واحد نحيف، لا بلوك كبير */
  return '<section class="phero" aria-label="وعد إيبلا شوب">' + shk('smile', 36, 'pshk') + '<b>مفحوص ومضمون بختم <span class="hl">شيخ الكار</span></b><span>الدفع عند الاستلام</span></section>';
}
/* رجال / نساء / أطفال في أعلى الرئيسية: ثلاثة أزرار كتابة فقط (طلب صاحب المشروع 17 كانون الأول 2026) */
function audTop(){
  /* بحجم أزرار سطر الأقسام تحتها تمامًا (نفس الصنف q) */
  return '<nav class="qbar audtop" aria-label="تسوّق حسب">' + Object.keys(AUD).map(function(k){ return '<a class="q" href="#aud-' + k + '">' + AUD[k][0] + '</a>'; }).join('') + '</nav>';
}
/* البند 65: معلومات الثقة مربعات بأحجام مختلفة، الأكبر «الدفع عند الاستلام» */
function trustBento(){
  return '<div class="sec"><h3>لماذا إيبلا شوب؟</h3></div><div class="bento">'
    + '<div class="b1">' + ic('cash', 28, 1.75) + '<b>الدفع عند الاستلام</b><span>في كل سوريا، بلا أي دفع مسبق. تدفع حين يصلك طلبك.</span></div>'
    + '<div class="b2">' + sealBadge(30) + '<b>ختم الفحص</b><span>نفحص كل قطعة قبل التغليف</span></div>'
    + '<div class="b3">' + ic('truck', 24, 1.75) + '<b>2 إلى 4 أيام</b><span>إلى كل المحافظات</span></div>'
    + '<div class="b4">' + ic('swap', 24, 1.75) + '<b>استبدال خلال 3 أيام</b><span>والمعيبة تكلفتها علينا</span></div>'
    + '<div class="b5">' + ic('wa', 24, 1.75) + '<b>خدمة العملاء على واتساب</b></div></div>';
}
function bannerSec(SL){
  if (!SL.length) return '';
  const one = SL.length < 2;
  return '<section class="banner" aria-label="عروض مميزة"><div class="snap" id="bn" tabindex="0">'
    + SL.map(function(s, i){
      const lab = (i + 1) + ' من ' + SL.length;
      if (s.full) return '<a class="slide full" href="#' + s.go + '" role="group" aria-label="' + lab + (s.t ? ' · ' + s.t : '') + '"><img src="' + esc(s.img) + '" alt="' + (s.t || '') + '"></a>';
      return '<div class="slide ' + s.k + '" role="group" aria-label="' + lab + '"><div class="stx">' + (s.tag ? '<span class="stag">' + s.tag + '</span>' : '') + '<h4>' + bnTitle(s.t) + '</h4><p>' + s.d + '</p><a class="go" href="#' + s.go + '">' + s.cta + ic('chev', 16, 2.4) + '</a></div><div class="sim">' + (s.icon ? '<span class="sic">' + ic(s.icon, 44, 1.6) + '</span>' : '<img src="' + esc(s.img) + '" alt="">') + '</div></div>';
    }).join('')
    + '</div>' + (one ? '' : '<div class="dots"><button class="cbtn" data-act="car" data-for="bn" data-dir="-1" aria-label="العرض السابق">' + ic('back', 18, 2.4) + '</button><span class="dots" id="bnd" aria-hidden="true" style="margin:0">' + SL.map(function(_, i){ return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</span><button class="cbtn" data-act="car" data-for="bn" data-dir="1" aria-label="العرض التالي">' + ic('chev', 18, 2.4) + '</button></div>') + '</section>';
}
/* زر المساعدة العائم: عند الضغط يظهر خياران، واتساب وشيخ الكار (طلب صاحب المشروع 17 كانون الأول 2026) */
function helpFab(){
  return '<div class="fabmenu" id="fabMenu" hidden><a class="fm wa" href="' + waLink(custWa(), 'مرحبًا إيبلا شوب، عندي سؤال.') + '" target="_blank" rel="noopener">' + ic('wa', 22) + '<span>واتساب</span></a>'
    + '<a class="fm sk" href="#chat"><span class="fav2">' + shk('smile', 34) + '</span><span>شيخ الكار</span></a></div>'
    + '<button type="button" class="fab shkfab" id="helpFab" data-v16="fab" aria-expanded="false" aria-controls="fabMenu"><span class="fav2">' + shk('smile', 40) + '</span>اسأل شيخ الكار</button>';
}
function vHome0(){
  const deals = PRODUCTS.filter(function(p){ return p.o; }).sort(function(x, y){ return disc(y) - disc(x); });
  const fresh = PRODUCTS.filter(function(p){ return p.nw; }).slice().reverse();
  const main = CATS.filter(function(c){ return catCount(c.id); });
  const topD = deals[0], maxD = topD ? disc(topD) : 0;
  /* العروض التلقائية في المتجر الحقيقي تُبنى من المنتجات الموجودة فعلًا، بلا أرقام ولا أسماء ثابتة */
  const slides = EMPTY ? [].concat(
    topD ? [{k:'s2', tag:'خصم حتى <span dir="ltr">' + maxD + '%</span>', t:'عروض *الأسبوع*', d:deals.length + ' منتجًا بسعر مخفّض', go:'deals', cta:'شاهد العروض', img:imgSrc(topD)}] : [],
    fresh.length ? [{k:'s3', tag:'وصل حديثًا', t:'جديد المتجر', d:'منتجات أضفناها حديثًا', go:'new', cta:'شاهد الجديد', img:imgSrc(fresh[0])}] : [],
    [{k:'s4', tag:'شيخ الكار', t:'صوّرها وأنا بلاقيها', d:'صوّر ما تريد ونحضره لك', go:'request', cta:'أرسل صورة', icon:'cam'}]
  ) : [
    {k:'s1', tag:'الأكثر طلبًا', t:'مقالٍ هوائية *4 لتر*', d:'تبدأ من <span class="nw">' + moneyT(syp(45)) + '</span>', go:'c-pot', cta:'شاهد المقالي', img:'img/airfryer.jpg'},
    {k:'s2', tag:maxD ? 'خصم حتى <span dir="ltr">' + maxD + '%</span>' : 'تخفيضات', t:'عروض *الأسبوع*', d:deals.length + ' منتجًا بسعر مخفّض', go:'deals', cta:'شاهد العروض', img:topD ? imgSrc(topD) : 'img/kettle.jpg'},
    {k:'s3', tag:'وصل حديثًا', t:'كسوة الشتاء', d:'تبدأ من <span class="nw">' + moneyT(syp(18)) + '</span>', go:'c-shirt', cta:'شاهد الجديد', img:'img/leather.jpg'},
    {k:'s4', tag:'شيخ الكار', t:'صوّرها وأنا بلاقيها', d:'صوّر ما تريد ونحضره لك', go:'request', cta:'أرسل صورة', icon:'cam'}
  ];
  const SL = homeSlides(slides);
  /* شريط «نسخة تجريبية» أُزيل من أعلى الرئيسية (17 كانون الأول): الشاشة تظهر كما سيراها الزبون. يبقى السطر الصغير آخر الصفحة */
  let h = ''
    + '<header class="hd">' + logo(48) + '<div class="bn big"><b>إيبلا شوب</b></div>'
    + '<a class="ib" href="#search" aria-label="ابحث عن منتج">' + ic('search', 22) + '</a>'
    + '<button class="ib lang" data-act="lang" aria-label="Language">' + (LANG === 'en' ? 'ع' : 'EN') + '</button><a class="ib" href="#' + (hasAcct() && !S.auth ? 'login' : 'account') + '" aria-label="حسابي">' + ic('user', 22) + '</a>' + notesBtn() + cartBtn() + '</header>'
    + promiseHero()
    + audTop()
    + shortBar(main)
    + bannerSec(SL)
    + (!PRODUCTS.length ? (SERVER && !(API && API.ready) ? '<div class="fsec card emptyhome"><span class="spin"></span><b>جارٍ تحميل المتجر…</b></div>' : SERVER && !isStaff() ? '<div class="fsec card emptyhome">' + ic('box', 30, 1.8) + '<b>نجهّز المنتجات الآن</b><p>تابعنا قريبًا، أو أرسل لنا صورة ما تبحث عنه عبر «اطلبه منا».</p><a class="btn sm" href="#request">' + ic('cam', 18) + 'اطلبه منا</a></div>' : '<div class="fsec card emptyhome">' + ic('box', 30, 1.8) + '<b>لم تُضف منتجات بعد</b><p>أضف أول منتج من لوحة الإدارة، وسيظهر هنا وفي قسمه تلقائيًا.</p><a class="btn sm" href="#ap-new">' + ic('plus', 18, 2.4) + 'أضف أول منتج</a></div>') : '')
    + dealSec()
    + featuredSec()
    + (deals.length ? '<div class="sec hot"><h3><span class="flame">' + ic('fire', 20, 2.2) + '</span>عروض الأسبوع</h3><span class="end">' + rowBtns('rDeals') + '<a href="#deals">عرض الكل' + ic('chev', 16, 2.4) + '</a></span></div>' + row('rDeals', deals) : '')
    + (bestIds().length ? '<div class="sec"><h3>' + (EMPTY ? 'كل المنتجات' : 'الأكثر مبيعاً') + '</h3><a href="#' + (EMPTY ? 'all' : 'best') + '">عرض الكل' + ic('chev', 16, 2.4) + '</a></div>' + '<div class="nobest">' + grid(bestIds().slice(0, 6).map(function(id){ return PMAP[id]; })) + '</div>' : '')
    + recentSec()
    + (main.length ? '<div class="sec"><h3>تسوّق حسب القسم</h3><a href="#cats">كل الأقسام' + ic('chev', 16, 2.4) + '</a></div>'
    + '<div class="snap cats" tabindex="0" aria-label="الأقسام">' + main.map(function(c, i){ return '<a class="cat" href="#c-' + c.id + '">' + catThumb(c, i, 28) + '<span class="cl">' + c.n + '</span></a>'; }).join('') + '</div>' : '')
    + '<a class="reqcard" href="#request">' + ic('cam', 30, 1.8) + '<span class="t"><b>اطلبه منا</b><span>لم تجد ما تريد؟ أرسل لنا صورته ونحضره لك</span></span><span class="go2">أرسل صورة' + ic('chev', 16, 2.4) + '</span></a>'
    + (fresh.length ? '<div class="sec hot"><h3>وصل حديثاً</h3><span class="end">' + rowBtns('rNew') + '<a href="#new">عرض الكل' + ic('chev', 16, 2.4) + '</a></span></div>' + row('rNew', fresh) : '')
    + trustBento()
    + '<p class="demo-note">' + (SERVER ? 'فحصها شيخ الكار… ووصلت لباب الدار' : EMPTY ? 'نسخة تجريبية · البيانات على هذا الجهاز فقط' : 'نسخة تجريبية · المنتجات والأسعار للعرض فقط') + '<br>eblashop.com</p><div style="height:84px"></div>';
  return {html:h, bottom:helpFab() + nav('home'),
    after:function(){ watchCar($('#bn'), $('#bnd')); autoCar($('#bn')); }};
}
function vCats(){
  /* البند 137: تظهر الأقسام التي فيها منتجات فقط، بلا عدّاد وبلا قائمة «قادمة قريبًا» */
  const live = CATS.filter(function(c){ return catCount(c.id); });
  const h = tb('الأقسام', {end:'<button class="ib" data-go="search" aria-label="بحث">' + ic('search', 22) + '</button>'})
    + '<div class="cgrid">' + live.map(function(c, i){
      return '<a href="#c-' + c.id + '">' + catThumb(c, i, 26) + '<span class="cn">' + c.n + '</span></a>';
    }).join('') + '</div>'
    + '<div class="pad" style="margin-top:16px"><a class="btn line" style="width:100%" href="#request">' + ic('cam', 20) + 'لم تجد ما تريد؟ اطلبه منا بصورة</a></div><div style="height:20px"></div>';
  return {html:h, bottom:nav('cats')};
}
function sortItems0(items, s){
  const a = items.slice();
  if (s === 'low') a.sort(function(x, y){ return pS(x) - pS(y); });
  else if (s === 'high') a.sort(function(x, y){ return pS(y) - pS(x); });
  else if (s === 'new') a.sort(function(x, y){ return (y.nw ? 1 : 0) - (x.nw ? 1 : 0) || y.rc - x.rc; });
  else a.sort(function(x, y){ return y.rc - x.rc; });
  return a;
}
/* البند 52: الفلترة بلا نتيجة لا تترك الزبون أمام صفحة فارغة: رف «قد يعجبك» من القسم نفسه */
function mayLike(kind, cid){
  const pool = PRODUCTS.filter(function(p){ return !p.hid && !p.gone && !oos(p.id) && (kind !== 'cat' || p.cat === cid); });
  const list = (pool.length ? pool : PRODUCTS.filter(function(p){ return !p.hid && !p.gone && !oos(p.id); })).slice(0, 6);
  return list.length ? '<div class="sec"><h3>قد يعجبك</h3></div>' + grid(list) : '';
}
function vList0(kind, cid){
  let title, items, c = null;
  if (kind === 'cat'){ c = catById(cid); if (!c) return vCats(); title = c.n; items = PRODUCTS.filter(function(p){ return p.cat === cid; }); }
  else if (kind === 'deals'){ title = 'عروض الأسبوع'; items = PRODUCTS.filter(function(p){ return p.o; }); }
  else if (kind === 'best'){ title = 'الأكثر مبيعاً'; items = bestIds().map(function(id){ return PMAP[id]; }).filter(Boolean); }
  else if (kind === 'all'){ title = 'كل المنتجات'; items = PRODUCTS.slice().reverse(); }
  else { title = 'وصل حديثاً'; items = PRODUCTS.filter(function(p){ return p.nw; }); }
  const key = kind + (cid || '');
  if (S.list.key !== key){ S.list.key = key; S.list.f = 'all'; }
  const total = items.length, f = S.list.f;
  let h = tb(title, {sub:total ? nq(total, F.prod) : 'قريبًا على إيبلا شوب', end:cartBtn()});
  if (!total){
    const on = !!S.notify[cid];
    h += '<div class="empty"><span class="big">' + catIcon(cid, 46) + '</span><h3>نعمل على تصوير منتجات هذا القسم</h3><p>سننشر أول منتجات «' + title + '» قريبًا. هل تريد أن نُعلمك عند نشرها؟</p>'
      + '<button class="btn sm ' + (on ? 'ghost' : '') + '" data-act="notifyCat" data-id="' + cid + '" aria-pressed="' + on + '">' + (on ? ic('check', 20, 2.4) + 'سنُعلمك' : ic('bell', 20) + 'أعلمني عند النشر') + '</button>'
      + '<a class="btn sm line" href="#request" style="margin-top:4px">' + ic('cam', 20) + 'اطلبه منا بصورة</a></div>';
    return {html:h, bottom:nav('cats')};
  }
  const lim = syp(20);
  if (f === 'deal') items = items.filter(function(p){ return p.o; });
  else if (f === 'cheap') items = items.filter(function(p){ return pS(p) < lim; });
  else if (f === 'stock') items = items.filter(function(p){ return !oos(p.id); });
  items = sortItems(items, S.list.sort);
  const chips = [['all', 'الكل'], ['deal', 'عليها عرض'], ['cheap', 'أقل من ' + moneyT(lim)], ['stock', 'متوفر']];
  h += '<div class="snap chips" aria-label="فلترة"><button class="chip" data-act="sort">' + ic('sort', 18) + 'ترتيب</button>'
    + chips.map(function(x){ return '<button class="chip' + (f === x[0] ? ' on' : '') + '" data-act="filter" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  h += items.length ? (kind === 'best' ? '<div class="nobest">' + grid(items) + '</div>' : grid(items)) : '<div class="empty"><span class="big">' + ic('filter', 44) + '</span><h3>لا توجد منتجات مطابقة</h3><button class="btn sm ghost" data-act="filter" data-v="all">عرض الكل</button></div>' + mayLike(kind, cid);
  h += '<div style="height:24px"></div>';
  return {html:h, bottom:nav(kind === 'cat' ? 'cats' : 'home')};
}
function searchBody(){
  const q = S.q.trim();
  if (!q){
    const pop = EMPTY ? popWords() : ['مقلاة', 'سترة', 'غلاية', 'أريكة', 'ورد', 'ساعة', 'مكواة', 'جينز'];
    /* نافذة البحث (طلب صاحب المشروع 17 كانون الأول): مستطيل الكتابة وبجانبه الكاميرا للبحث بالتقاط صورة، وتحته اقتراحات من الأقسام */
    const sug = CATS.filter(function(c){ return catCount(c.id); }).slice(0, 10);
    return (sug.length ? '<div class="sec"><h3>أقسام مقترحة</h3></div><div class="chips sugc">' + sug.map(function(c){ return '<a class="chip" href="#c-' + c.id + '">' + catIcon(c.id, 16) + c.n + '</a>'; }).join('') + '</div>' : '')
      + (pop.length ? '<div class="sec"><h3>عمليات بحث شائعة</h3></div><div class="chips sugc">' + pop.map(function(w){ return '<button class="chip" data-act="sq" data-q="' + esc(w) + '">' + ic('search', 16) + esc(w) + '</button>'; }).join('') + '</div>' : '');
  }
  const r = searchAll(q);
  if (!r.length) return shkSay('surprised', L('ما لقيت «' + esc(q) + '» عنا لهلق. صوّرلي ياه أو ابعتلي لقطة شاشة، وأنا بلاقيلك ياه وبرد عليك بالسعر.', 'I couldn\'t find «' + esc(q) + '» yet. Send me a photo or a screenshot and I\'ll find it and reply with the price.'), '<div class="bubact"><a class="btn sm" href="#request">' + ic('cam', 16) + L('صوّرها وابعتلي', 'Send a photo') + '</a><a class="btn sm line" href="#chat">' + L('اسأل شيخ الكار', 'Ask Sheikh al-Kar') + '</a></div>', 'noresult');
  return '<p class="pad muted" style="font-size:14px;margin:4px 0 10px">' + nq(r.length, F.res) + ' لـ «' + esc(q) + '»</p>' + grid(r);
}
function vSearch(){
  const h = '<div class="top">' + backBtn() + '<label class="sr" for="sIn">ابحث</label><input id="sIn" type="search" placeholder="ابحث عن أي منتج..." value="' + esc(S.q) + '" autocomplete="off" enterkeyhint="search"><a class="ib scam" href="#psearch" aria-label="ابحث بالتقاط صورة">' + ic('cam', 22) + '</a></div><div id="sRes">' + searchBody() + '</div><div style="height:24px"></div>';
  return {html:h, bottom:nav('home'), after:function(){ const i = $('#sIn'); if (i && !S.q) try { i.focus({preventScroll:true}); } catch (e) {} }};
}
function vProduct0(p){
  const sel = S.sel[p.id] || (S.sel[p.id] = {ci:0, sz:'', q:1});
  const imgPath = function(k){ return /^data:|^\/|^https?:|^img\//.test(k) ? k : 'img/' + k + '.jpg'; };
  const imgs = p.colors ? p.colors.map(function(c, i){ return imgSrc(p, i); }).concat((p.custom ? p.imgs || [] : []).filter(function(k){ return !p.colors.some(function(c){ return c[2] === k; }); }).map(imgPath)) : (p.imgs || [p.id]).map(imgPath);
  const fav = S.favs.indexOf(p.id) >= 0, out = oos(p.id), rt = retType(p);
  const b = [];
  if (p.o) b.push('<span class="badge bd-red" dir="ltr">-' + disc(p) + '%</span>');
  if (BEST.indexOf(p.id) > -1 && BEST.indexOf(p.id) < 4) b.push('<span class="badge bd-acc">الأكثر مبيعاً هذا الأسبوع</span>');
  if (p.nw) b.push('<span class="badge bd-grn">وصل حديثاً</span>');
  if (out) b.push('<span class="badge bd-p">نفدت الكمية</span>');
  let h = '<div class="gal"><div class="tb"><div>' + backBtn(true) + homeBtn(true) + '</div><div>'
    + '<button class="ib glass" data-act="share" data-id="' + p.id + '" aria-label="مشاركة">' + ic('share', 20) + '</button>'
    + '<button class="ib glass' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + p.id + '" aria-pressed="' + fav + '" aria-label="المفضلة">' + ic('heart', 20) + '</button></div></div>'
    + '<div class="snap" id="gal" tabindex="0" aria-label="صور المنتج">' + imgs.map(function(src, i){ return '<div><img src="' + esc(src) + '" alt="' + esc(pN(p)) + (imgs.length > 1 ? ' – صورة ' + (i + 1) : '') + '"></div>'; }).join('') + '</div>'
    + (imgs.length > 1 ? '<div class="dots" id="gald" aria-hidden="true">' + imgs.map(function(_, i){ return '<i class="' + (i === (p.colors ? sel.ci : 0) ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') + '</div>'
    + '<div class="pinfo">' + (b.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + b.join('') + '</div>' : '') + '<h1>' + esc(pN(p)) + '</h1>'
    + (p.pub ? '<div class="muted" style="font-size:13px;font-weight:700;margin-top:2px">رمز المنتج: ' + ltr(p.pub) + '</div>' : '')
    + '<div class="prow">' + money(pS(p)) + (p.o ? '<s class="old">' + moneyT(oS(p)) + '</s><span class="save">وفّر ' + moneyT(oS(p) - pS(p)) + '</span>' : '') + '</div>'
    + '<div class="sealrow">' + sealBadge(30) + '<div class="t"><b>فحصها شيخ الكار</b><span>مفحوصة ومختومة قبل التغليف</span></div>' + shk('inspect', 58) + '</div>';
  if (p.colors) h += '<div class="opt"><div class="lab"><div>اللون: <span id="cLab">' + p.colors[sel.ci][0] + '</span></div></div><div class="sw" id="sw">' + p.colors.map(function(c, i){ return '<button data-act="color" data-ci="' + i + '" class="' + (i === sel.ci ? 'on' : '') + '" aria-label="' + c[0] + '" aria-pressed="' + (i === sel.ci) + '"><i style="background:' + c[1] + '"></i></button>'; }).join('') + '</div></div>';
  if (p.sizes) h += '<div class="opt"><div class="lab"><div>المقاس: <span id="zLab">' + (sel.sz || 'اختر مقاسك') + '</span></div>' + (p.fit ? '<button data-act="sizeguide" data-id="' + p.id + '">' + ic('ruler', 18) + 'دليل المقاسات</button>' : '') + '</div><div class="szs" id="szs">' + p.sizes.map(function(z){ const off = oosSz(p.id, z); return '<button data-act="size" data-sz="' + z + '" class="' + (z === sel.sz ? 'on' : '') + (off ? ' off' : '') + '" aria-pressed="' + (z === sel.sz) + '"' + (off ? ' disabled aria-label="' + z + ' نفد"' : '') + '>' + z + '</button>'; }).join('') + '</div>' + (p.sizes.some(function(z){ return oosSz(p.id, z); }) ? '<p class="muted" style="font-size:12.5px;margin-top:6px">المقاسات المشطوبة نفدت حاليًا.</p>' : '') + '</div>';
  h += '<div class="opt" style="display:flex;align-items:center;justify-content:space-between"><div class="lab">الكمية</div><div class="stp"><button data-act="pq" data-d="-1" aria-label="أنقص">' + ic('minus', 18, 2.4) + '</button><b id="pqv">' + sel.q + '</b><button data-act="pq" data-d="1" aria-label="زِد">' + ic('plus', 18, 2.4) + '</button></div></div>'
    + '<div class="seller">' + logo(42) + '<div class="t"><b>يُباع ويُوصَّل من إيبلا شوب</b><span>منتج مفحوص قبل التغليف</span></div><span class="badge bd-acc">' + ic('shield', 14, 2.4) + 'مفحوص ومختوم</span></div>'
    + '<div class="facts"><div>' + ic('truck', 22) + '<div class="t"><b>يصلك خلال 2 إلى 4 أيام</b>' + etaText() + '</div></div>'
    + '<div>' + ic('cash', 22) + '<div class="t"><b>الدفع عند الاستلام</b>أو بالتحويل إلى حساب إيبلا شوب عبر شام كاش</div></div>'
    + '<div>' + ic('swap', 22) + '<div class="t"><b>' + RET_LABEL[rt][0] + '</b>' + RET_LABEL[rt][1] + '</div><button data-act="retPolicy">الشروط</button></div>'
    + '<div>' + ic('shield', 22) + '<div class="t"><b>الكفالة: ' + esc(warText(p)) + '</b>' + (warText(p) === 'بدون كفالة' ? 'لا يقدّم المورد كفالة لهذا المنتج' : 'كفالة المورد، وإيبلا شوب تنقل القطعة فقط') + '</div></div></div>'
    + '<h3 class="h4">شارك المنتج</h3>' + shareRow(p)
    + (p.specs && p.specs.length ? '<h3 class="h4">المواصفات</h3><div class="specs">' + p.specs.map(function(s){ return '<div><span>' + esc(s[0]) + '</span><b>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>' : '')
    + (pD(p) ? '<h3 class="h4">الوصف</h3><p class="desc" data-noi18n>' + esc(pD(p)) + '</p>' : '') + '</div>';
  const sim = PRODUCTS.filter(function(x){ return x.cat === p.cat && x.id !== p.id; }).slice(0, 8);
  if (sim.length) h += '<div class="sec"><h3>منتجات مشابهة</h3>' + rowBtns('rSim') + '</div>' + row('rSim', sim);
  h += '<div style="height:20px"></div>';
  const bar = out ? '<div class="bar"><button class="btn" disabled>نفدت الكمية</button><button class="btn ghost" data-act="notifyP" data-id="' + p.id + '">' + ic('bell', 20) + 'أعلمني عند توفره</button></div>'
    : '<div class="bar"><button class="btn acc" data-act="addcart" data-id="' + p.id + '">' + ic('cart', 20) + 'أضف إلى السلة</button><button class="btn accl" data-act="buynow" data-id="' + p.id + '">اشترِ الآن</button></div>';
  return {html:h, bottom:bar, after:function(){
    const g = $('#gal'); if (!g) return;
    if (p.colors && sel.ci) carGo(g, sel.ci, false);
    watchCar(g, $('#gald'), function(i){ if (p.colors && i !== sel.ci){ sel.ci = i; syncColor(p); } });
  }};
}
function syncColor(p){
  const sel = S.sel[p.id];
  $$('#sw button').forEach(function(b, i){ b.classList.toggle('on', i === sel.ci); b.setAttribute('aria-pressed', i === sel.ci); });
  const l = $('#cLab'); if (l) l.textContent = p.colors[sel.ci][0];
  const d = $('#gald'); if (d) Array.prototype.forEach.call(d.children, function(x, k){ x.classList.toggle('on', k === sel.ci); });
}
function depNote(t){
  return needsConf(t.total - (t.ship || 0)) ? '<div class="hint2">' + ic('wa', 18) + '<span>طلبك يزيد على ' + moneyT(syp(bigUsd())) + '، لذلك نؤكده معك على واتساب قبل التجهيز. لا يوجد أي دفع مسبق.</span></div>' : '';
}
function vCart0(){
  const n = cartCount();
  if (!S.cart.length) return {html:tb('سلتي', {}) + shkSay('present', L('السلة لسا فاضية! ضيف أغراض من الأقسام أو العروض، وأنا بفحصها وبختمها قبل ما توصلك.', 'Your cart is empty! Add items from categories or deals, and I\'ll inspect and stamp them before they reach you.'), '<div class="bubact"><a class="btn sm" href="#home">' + L('تسوّق هلق', 'Shop now') + '</a></div>', 'noresult'), bottom:nav('cart')};
  const t = totals();
  let h = tb('سلتي <span class="muted" style="font-size:15px">(' + nq(n, F.piece) + ')</span>', {});
  h += S.cart.map(function(it, i){
    const p = PMAP[it.id], out = itemOut(it);
    return '<div class="ci card"><a class="th" href="#p-' + p.id + '"><img src="' + imgSrc(p, it.ci) + '" alt="' + esc(pN(p)) + '"></a><div class="t"><b>' + esc(pN(p)) + '</b><small>' + (varText(p, it.ci, it.sz) || '&nbsp;') + '</small>'
      + (out ? '<small style="color:var(--red)">نفدت الكمية · احذفها للمتابعة</small>' : '')
      + '<div class="ft">' + money(pS(p) * it.q) + '<div class="stp"><button data-act="cq" data-i="' + i + '" data-d="-1" aria-label="أنقص">' + ic('minus', 18, 2.4) + '</button><b>' + it.q + '</b><button data-act="cq" data-i="' + i + '" data-d="1" aria-label="زِد">' + ic('plus', 18, 2.4) + '</button></div></div></div>'
      + '<button class="del" data-act="cdel" data-i="' + i + '" aria-label="احذف ' + esc(pN(p)) + '">' + ic('trash', 20) + '</button></div>';
  }).join('');
  h += S.coupon ? '<div class="cok">' + ic('tag', 20, 2.2) + '<span>كوبون <span dir="ltr">' + S.coupon + '</span> مفعّل · وفّرت ' + money(t.off) + '</span><button data-act="rmCoupon" aria-label="إلغاء الكوبون">' + ic('x', 18, 2.4) + '</button></div>'
    : !hasCoupons() ? '' : '<form class="coupon" id="cpForm" novalidate><label class="sr" for="cpIn">رمز الخصم</label><input id="cpIn" type="text" placeholder="لديك رمز خصم؟" autocomplete="off" autocapitalize="characters"><button class="btn sm ghost">تطبيق</button></form><div class="err pad" id="cpErr" style="margin:6px 16px 0">الرمز غير صحيح</div>';
  h += '<div class="totals card"><div><span>المجموع</span>' + money(t.sub) + '</div>' + (t.off ? '<div><span>الخصم</span><span style="color:var(--grn)">' + money(t.off) + '</span></div>' : '')
    + '<div class="gt"><span>الإجمالي</span>' + money(t.total) + '</div></div>'
    + depNote(t)
    + '<p class="pnote">' + ic('truck', 16) + 'يصلك ' + daysText(curArea()) + ' · ' + etaText(0, curArea()) + '</p>'
    + '<p class="pnote" style="margin-top:0">' + ic('cash', 16) + 'الدفع عند الاستلام، أو بالتحويل عبر شام كاش</p><div style="height:20px"></div>';
  const anyOut = S.cart.some(itemOut);
  return {html:h, bottom:'<div class="bar"><div class="sum"><small>الإجمالي</small>' + money(t.total) + '</div><button class="btn acc" data-act="toCheckout"' + (anyOut ? ' disabled' : '') + '>متابعة الطلب' + ic('chev', 18, 2.4) + '</button></div>'};
}
/* البند 136: الزبون يرى ما يشتريه في صفحة إتمام الطلب (صورة واسم وكمية وسعر)، لا أرقامًا فقط */
function coItems(){
  return '<div class="fsec card coitems"><h3>' + ic('box', 20) + 'طلبك <span class="muted" style="font-weight:600;font-size:13px">(' + nq(cartCount(), F.piece) + ')</span><a href="#cart">تعديل</a></h3>'
    + S.cart.map(function(it){
      const p = PMAP[it.id]; if (!p) return '';
      const v = varText(p, it.ci, it.sz);
      return '<div class="coit"><img src="' + imgSrc(p, it.ci) + '" alt=""><span class="t"><b>' + esc(pN(p)) + '</b><small>' + (v ? v + ' · ' : '') + 'الكمية ' + it.q + '</small></span>' + money(pS(p) * it.q) + '</div>';
    }).join('') + '</div>';
}
function coState0(){
  if (!S.co){ const pr = S.prof; S.co = {area:pr.area || '', name:pr.name || '', phone:pr.phone || '', addr:pr.addr || '', note:'', pay:'cod', agree:false, shot:''}; }
  return S.co;
}
function vCheckout0(){
  const co = coState(); co.area = co.area === ABROAD ? ABROAD : areaById(co.area) ? areaId(co.area) : '';
  const out = co.area === ABROAD;
  const t = totals(), a = out ? {id:ABROAD, n:'خارج سوريا'} : areaById(co.area);
  /* بلا عربون: الدفع المسبق الوحيد هو التحويل الكامل عبر شام كاش إذا اختاره الزبون */
  const ahead = co.pay === 'sham' ? t.total : 0, big = co.pay !== 'sham' && needsConf(t.total - (t.ship || 0));
  let h = tb('إتمام الطلب') + coItems()
    + '<form id="coForm" novalidate>'
    + '<div class="fsec card"><h3>' + ic('user', 20) + 'معلوماتك</h3>'
    + '<div class="fld" id="f-name"><label for="coName">الاسم</label><input id="coName" type="text" autocomplete="name" placeholder="الاسم" value="' + esc(co.name) + '"><div class="err">اكتب اسمك لنعرف من نسأل عنه</div></div>'
    + '<div class="fld" id="f-phone"><label for="coPhone">رقم الهاتف (واتساب)</label><input id="coPhone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="' + (out ? '+49 151 234 5678' : '09xx xxx xxx') + '" value="' + esc(co.phone) + '"><div class="err">' + (out ? 'اكتب رقمك مع رمز البلد، مثال: ' + ltr('+49 151 234 5678') : 'الرقم غير صحيح، مثال: ' + ltr('0933 123 456')) + '</div><div class="hint">' + (hasAcct() ? 'حسابك محمي بكلمة السر.' : 'نتواصل معك على هذا الرقم عبر واتساب. لا تحتاج حسابًا لتطلب.') + '</div></div></div>'
    + '<div class="fsec card" id="f-area"><h3>' + ic('pin', 20) + 'إلى أين نوصل طلبك؟</h3>'
    + '<div class="seg where" role="radiogroup" aria-label="مكان التوصيل"><button type="button" role="radio" aria-checked="' + !out + '" class="' + (out ? '' : 'on') + '" data-act="coWhere" data-v="in">داخل سوريا</button><button type="button" role="radio" aria-checked="' + out + '" class="' + (out ? 'on' : '') + '" data-act="coWhere" data-v="out">خارج سوريا</button></div>'
    + (out
      ? '<div class="fld" id="f-country" style="margin-top:12px"><label for="coCountry">البلد</label><input id="coCountry" type="text" autocomplete="country-name" placeholder="مثلًا: ألمانيا" value="' + esc(co.country || '') + '"><div class="err">اكتب اسم البلد</div></div>'
      /* قائمة منسدلة للمحافظات وتحتها صندوق العنوان (طلب صاحب المشروع 17 كانون الأول 2026) */
      : '<div class="fld" style="margin-top:12px"><label for="coAreaSel">المحافظة</label><select id="coAreaSel"><option value="">اختر المحافظة</option>'
        + AREAS.map(function(x){ return '<option value="' + x.id + '"' + (x.id === co.area ? ' selected' : '') + '>' + x.n + '</option>'; }).join('')
        + '</select><div class="hint">نوصل إلى كل سوريا مع أريافها عبر شركة شحن.</div></div><div class="err">اختر محافظتك</div>');
  if (out) h += '<div class="fld" id="f-addr" style="margin-top:12px"><label for="coAddr">العنوان بالتفصيل (المدينة، الشارع، الرمز البريدي)</label><textarea id="coAddr" placeholder="مثلًا: Berlin, Sonnenallee 12, 12045">' + esc(co.addr) + '</textarea><div class="err">اكتب العنوان مع المدينة والرمز البريدي</div></div>';
  else h += '<div class="fld" id="f-addr" style="margin-top:12px"><label for="coAddr">العنوان بالتفصيل (المدينة أو البلدة، الحي، أقرب معلم)</label><textarea id="coAddr" placeholder="مثلًا: سرمدا، شارع السوق، بجانب جامع الرحمن، بناء الفيصل، الطابق الثاني">' + esc(co.addr) + '</textarea><div class="err">اكتب العنوان مع اسم المدينة أو البلدة وأقرب معلم</div></div>';


  h += '</div>';
  if (out){
    /* خارج سوريا: لا أجرة شحن ولا طريقة دفع هنا. بعد الطلب يتواصل الزبون معنا على واتساب ونتفق، لأن كل بلد يختلف */
    h += '<div class="fsec card"><h3>' + ic('wa', 20) + 'الشحن والدفع خارج سوريا</h3><p style="font-size:15px;font-weight:700">نتفق معك عليهما عبر واتساب بعد إتمام الطلب.</p><p class="muted" style="font-size:13px">أجرة الشحن وطريقة الدفع تختلفان من بلد إلى آخر، لذلك لا تُحسب أجرة شحن هنا. بعد تأكيد الطلب يظهر لك زر يفتح واتساب برسالة جاهزة.</p></div>'
      + '<div class="fsec card"><h3>' + ic('chat', 20) + 'ملاحظات <span class="muted" style="font-weight:600;font-size:13px">(اختياري)</span></h3><label class="sr" for="coNote">ملاحظات</label><textarea id="coNote" style="min-height:64px">' + esc(co.note || '') + '</textarea></div>';
  } else {
    h += '<div class="fsec card"><h3>' + ic('truck', 20) + 'موعد الوصول</h3><p style="font-size:15px;font-weight:700">' + (a ? daysText(co.area) + ': ' + etaText(0, co.area) : 'خلال 2 إلى 4 أيام، والمنطقة الشرقية من 4 إلى 6 أيام') + '</p><p class="muted" style="font-size:13px">نفحص طلبك ونغلّفه ثم نسلّمه لشركة الشحن. يظهر رقم الشحنة في صفحة طلبك لتتبّعه.</p></div>'
      + '<div class="fsec card"><h3>' + ic('wallet', 20) + 'الدفع</h3><div class="opts" role="radiogroup" aria-label="طريقة الدفع">'
      + '<button type="button" class="optc' + (co.pay === 'cod' ? ' on' : '') + '" role="radio" aria-checked="' + (co.pay === 'cod') + '" data-act="coPay" data-v="cod"><span class="rd"></span><span class="t"><b>الدفع عند الاستلام</b><span>تدفع عند استلام طلبك من شركة الشحن، في كل سوريا</span></span>' + ic('cash', 24) + '</button>'
      + '<button type="button" class="optc' + (co.pay === 'sham' ? ' on' : '') + '" role="radio" aria-checked="' + (co.pay === 'sham') + '" data-act="coPay" data-v="sham"><span class="rd"></span><span class="t"><b>تحويل عبر شام كاش</b><span>إلى حساب «إيبلا شوب» · نؤكد التحويل ثم نبدأ التجهيز</span></span>' + ic('wallet', 24) + '</button></div>';
    if (ahead){
      h += '<div class="depbox" id="f-agree"><b>حوّل المبلغ كاملًا: ' + moneyT(t.total) + '</b>'
        + '<span style="font-size:13.5px">نبدأ تجهيز طلبك بعد تأكيد التحويل.</span>'
        + shamBox(ahead, 'shotIn', co.shot, co.txn)
        + '<p class="muted" style="font-size:12.5px;margin-top:6px">يمكنك رفع الإشعار الآن أو لاحقًا من صفحة الطلب.</p>'
        + '<label class="chk2"><input type="checkbox" id="coAgree"' + (co.agree ? ' checked' : '') + '><span>أفهم أنه لا يمكنني إلغاء الطلب بعد التحويل، وألتزم باستلامه. وإذا ألغت إيبلا شوب الطلب (مثلًا لنفاد الكمية) يُعاد إليّ المبلغ كاملًا.</span></label><div class="err">يجب الموافقة للمتابعة</div></div>';
    }
    if (big) h += '<div class="hint2 bigconf" style="margin:12px 0 0">' + ic('wa', 18) + '<span><b>طلبك يزيد على ' + moneyT(syp(bigUsd())) + '</b>، لذلك نؤكده معك على واتساب قبل التجهيز. لا يوجد أي دفع مسبق: تدفع المبلغ كاملًا عند الاستلام.</span></div>';
    h += '</div>'
      + '<div class="fsec card"><h3>' + ic('chat', 20) + 'ملاحظات <span class="muted" style="font-weight:600;font-size:13px">(اختياري)</span></h3><label class="sr" for="coNote">ملاحظات</label><textarea id="coNote" placeholder="مثلًا: اتصل قبل الوصول بربع ساعة" style="min-height:64px">' + esc(co.note || '') + '</textarea></div>';
  }
  h += '<div class="totals card"><div><span>المجموع (' + nq(cartCount(), F.piece) + ')</span>' + money(t.sub) + '</div>' + (t.off ? '<div><span>الخصم</span><span style="color:var(--grn)">' + money(t.off) + '</span></div>' : '')
    + '<div class="gt"><span>الإجمالي</span>' + money(t.total) + '</div>'
    + (ahead ? '<div><span>تحويل عبر شام كاش</span>' + money(ahead) + '</div><div><span>عند الاستلام</span>' + money(t.total - ahead) + '</div>' : '') + '</div>'
    + '<button class="sr" type="submit">تأكيد</button></form><p class="pnote">' + ic('shield', 16) + 'معلوماتك تبقى لدينا ولا نشاركها مع أحد</p><div style="height:20px"></div>';
  const bar = '<div class="bar"><div class="sum"><small>' + (out ? 'قيمة المنتجات' : co.pay === 'sham' ? 'تحويل عبر شام كاش' : 'الدفع عند الاستلام') + '</small>' + money(t.total) + '</div><button class="btn acc" data-act="placeOrder">تأكيد الطلب</button></div>';
  return {html:h, bottom:bar, after:function(){ if (ahead && !S.set.shamQr) mkQR($('#shQr'), 'SHAMCASH|SOUQNA|DEMO', 76); }};
}
/* البند 34: رمز فريد لكل محاولة شراء. يبقى نفسه إذا أعاد الزبون الضغط بعد انقطاع النت، فلا يتكرر الطلب على الخادم */
function orderKey(){
  if (!S.okey){ let k = ''; try { k = (crypto.randomUUID ? crypto.randomUUID() : ''); } catch (e) {} S.okey = k || ('k' + Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 40); }
  return S.okey;
}
function saveDraft(){
  if (route !== 'checkout' || !S.co) return;
  const g = function(id){ const el = $('#' + id); return el ? el.value : undefined; };
  [['name', 'coName'], ['phone', 'coPhone'], ['addr', 'coAddr'], ['note', 'coNote'], ['country', 'coCountry']].forEach(function(x){ const v = g(x[1]); if (v !== undefined) S.co[x[0]] = v; });
  const ag = $('#coAgree'); if (ag) S.co.agree = ag.checked;
  const tx = $('#shotInTxn'); if (tx) S.co.txn = tx.value;
}
function placeOrder(){
  saveDraft();
  const co = coState(), out = co.area === ABROAD, a = out ? {id:ABROAD} : areaById(co.area), t = totals();
  if (out) co.pay = 'cod';
  const ahead = co.pay === 'sham' ? t.total : 0, big = out || (co.pay !== 'sham' && needsConf(t.total - (t.ship || 0)));
  const errs = {name:co.name.trim().length < 2, phone:out ? !phoneOkAbroad(co.phone) : !phoneOk(co.phone), area:!a, country:out && String(co.country || '').trim().length < 2, addr:!!(a && co.addr.trim().length < 6), agree:!!(ahead && !co.agree)};
  [['name', 'f-name'], ['phone', 'f-phone'], ['area', 'f-area'], ['country', 'f-country'], ['addr', 'f-addr'], ['agree', 'f-agree']].forEach(function(x){ const el = $('#' + x[1]); if (el) el.classList.toggle('bad', errs[x[0]]); });
  const firstKey = ['name', 'phone', 'area', 'country', 'addr', 'agree'].find(function(k){ return errs[k]; });
  if (firstKey){
    const el = $({name:'#coName', phone:'#coPhone', area:'#f-area', country:'#coCountry', addr:'#coAddr', agree:'#f-agree'}[firstKey]);
    if (el){ el.scrollIntoView({block:'center', behavior:'smooth'}); if (el.focus && /INPUT|TEXTAREA/.test(el.tagName)) try { el.focus({preventScroll:true}); } catch (e) {} }
    toast(firstKey === 'agree' ? 'وافق على شرط التحويل للمتابعة' : 'هناك معلومات ناقصة، راجع الحقول المحددة بالأحمر'); return;
  }
  if (S.cart.some(itemOut)){ toast('يوجد منتج نفد في السلة، احذفه ثم تابع'); return; }
  if (SERVER){
    srvPlaceOrder({key:orderKey(), country:out ? String(co.country || '').trim() : '', area:out ? ABROAD : areaId(co.area), name:co.name.trim(), phone:co.phone.trim(), addr:co.addr.trim(), note:(co.note || '').trim(), items:S.cart.map(function(c){ return {id:c.id, ci:c.ci, sz:c.sz, q:c.q}; }), coupon:S.coupon, pay:co.pay, shot:co.shot || '', txn:(co.txn || '').replace(/\D/g, '').slice(0, 4)}, function(o){
      S.prof.name = o.name; S.prof.phone = o.phone; S.prof.area = o.area; if (o.addr) S.prof.addr = o.addr; S.prof.acct = true;
      S.cart = []; S.coupon = ''; S.co = null; S.okey = ''; S.lastNo = o.no; persist(); go('done');
    });
    return;
  }
  let num = 1035; while (findOrder('SQ-' + num)) num++;
  const o = {no:'SQ-' + num, mine:true, abroad:out || undefined, country:out ? String(co.country || '').trim() : undefined, area:out ? ABROAD : areaId(co.area), ship:t.ship || 0, name:co.name.trim(), phone:co.phone.trim(), addr:co.addr.trim(), note:(co.note || '').trim(),
    items:cartItems(), coupon:S.coupon, sub:t.sub, off:t.off, total:t.total, pay:co.pay, dep:ahead, depFull:co.pay === 'sham', depOk:false, conf:big, shot:co.shot || '', txn:(co.txn || '').replace(/\D/g, '').slice(0, 4), rate:RATE,
    placed:Date.now(), status:ahead || big ? 'dep' : 'new', ts:{}};
  o.ts[o.status] = o.placed;
  S.orders.unshift(o);
  tg(tgOrderText(o));
  if (o.shot) tg('إشعار تحويل مرفوع للطلب ' + o.no + ' · بانتظار تأكيدك');
  S.prof.name = o.name; S.prof.phone = o.phone; S.prof.area = o.area; if (o.addr) S.prof.addr = o.addr; S.prof.acct = true;
  S.cart = []; S.coupon = ''; S.co = null; S.lastNo = o.no;
  persist(); go('done');
}
function orderWaText(o){
  const a = areaById(o.area);
  return 'مرحبًا إيبلا شوب، أريد تأكيد طلبي:\nرقم الطلب: ' + o.no + '\n' + o.items.map(function(it){ const p = PMAP[it.id], v = varText(p, it.ci, it.sz); return '- ' + p.n + (v ? ' (' + v + ')' : '') + ' × ' + it.q; }).join('\n')
    + '\nالإجمالي: ' + moneyT(o.total) + '\nالدفع: ' + payName(o)
    + '\nالتوصيل إلى: ' + areaNameOf(o) + (o.addr ? ' - ' + o.addr : '') + '\nالاسم: ' + o.name;
}
/* رابط تتبّع الشحنة عند شركة الشحن: من الإعدادات، ومكان رقم الشحنة فيه {n}. فارغ إلى أن يصلنا رابط الشركة */
function trkLink(o){
  const u = String(setv('trkUrl') || '').trim();
  if (!o.trk || !/^https:\/\//i.test(u)) return '';
  return u.indexOf('{n}') > -1 ? u.replace('{n}', encodeURIComponent(o.trk)) : u;
}
function shipCoName(o){ return (o && o.carrierName) || String(setv('shipCo') || '').trim() || 'شركة الشحن'; }
/* بطاقة الشحنة في صفحة الطلب: رقم الشحنة وزر «تتبّع شحنتك» (حلّت محل رمز الاستلام) */
function shipBox(o){
  if (!o.trk) return '<div class="shipbox wait">' + ic('truck', 22) + '<span class="t"><b>رقم الشحنة</b>يظهر هنا بعد أن نسلّم طلبك لشركة الشحن، وتتبّعه من هذه الصفحة.</span></div>';
  const u = trkLink(o);
  return '<div class="shipbox"><span class="t"><b>رقم الشحنة · ' + esc(shipCoName(o)) + '</b><span class="num" dir="ltr">' + esc(o.trk) + '</span>' + (o.trkSt ? '<small>آخر حالة: ' + esc(o.trkSt) + '</small>' : '') + '</span>'
    + (u ? '<a class="btn sm" href="' + esc(u) + '" target="_blank" rel="noopener">' + ic('truck', 18) + 'تتبّع شحنتك</a>' : '<button type="button" class="btn sm line" data-s14="copytrk" data-v="' + esc(o.trk) + '">' + ic('doc', 18) + 'انسخ الرقم</button>') + '</div>';
}
/* البند 58 (قرار 17 كانون الأول 2026): الطلب بلا كلمة سر. بعد تأكيد الطلب نعرض على الزبون حسابًا اختياريًا
   بكلمة سر وتاريخ الميلاد، فيُربط طلبه بالحساب. من لا يريد حسابًا يتابع طلبه من هذا الجهاز. */
function acctOffer(o){
  if (hasAcct() || (SERVER && S.me)) return '';
  return '<div class="fsec card acctoffer" id="f-claim"><h3>' + ic('lock', 20) + 'احفظ طلباتك بكلمة سر <span class="muted" style="font-weight:600;font-size:13px">(اختياري)</span></h3>'
    + '<p class="muted" style="font-size:13.5px;margin:-4px 0 10px">لتتابع طلبك من أي جهاز، وتجمع نقاطًا مع كل شراء. رقمك ' + ltr(o.phone) + ' هو اسم الدخول.</p>'
    + '<div class="fld" id="f-clpw"><label for="clPw">كلمة السر (6 أحرف على الأقل)</label><input id="clPw" type="password" dir="ltr" autocomplete="new-password"><div class="err">اختر كلمة سر من 6 أحرف على الأقل</div></div>'
    + '<div class="fld" id="f-cldob"><label for="clDob">تاريخ ميلادك</label><input id="clDob" type="date" dir="ltr" max="' + new Date().toISOString().slice(0, 10) + '"><div class="err">اكتب تاريخ ميلادك الحقيقي</div><div class="hint">كل شهر نجري سحبًا على هدية لمن يوافق يوم ميلادهم هذا الشهر.</div></div>'
    + (SERVER ? '<div class="fld"><label for="clRef">رمز دعوة من صديق <small>(اختياري)</small></label><input id="clRef" type="text" dir="ltr" maxlength="8" value="' + esc(S.refIn || '') + '"></div>' : '')
    + '<button type="button" class="btn" style="width:100%" data-v16="claim" data-no="' + o.no + '">أنشئ حسابي</button></div>';
}
function vDone0(){
  const o = findOrder(S.lastNo) || myOrders()[0];
  if (!o) return vHome();
  const a = areaById(o.area), ab = isAbroad(o);
  let h = tb('تأكيد الطلب', {noBack:true}) + '<div class="done" style="padding-top:6px"><div class="stampbox">' + shk('stamp', 180) + '<span class="bigseal">' + sealBadge(96) + '<small>مختوم ✓</small></span></div><h2>استلمنا طلبك، شكرًا لك!</h2><p class="no">رقم الطلب ' + ltr(o.no) + '</p><p class="muted" data-noi18n style="font-size:14px;margin-top:4px">' + L('شيخ الكار رح يفحص كل قطعة ويختمها قبل ما تطلع من عنا.', 'Sheikh al-Kar will inspect and stamp every item before it leaves us.') + '</p></div>'
    + (ab ? '<div class="pad" style="margin-top:12px"><a class="btn wa" style="width:100%" href="' + waLink(custWa(), abroadWaText(o)) + '" target="_blank" rel="noopener">' + ic('wa', 22) + 'تواصل معنا على واتساب</a><p style="font-size:14px;text-align:center;margin-top:8px;font-weight:700">طلبك من خارج سوريا: راسلنا الآن لنتفق على طريقة الدفع والشحن، ثم نبدأ التجهيز.</p></div>' : o.conf && !o.depOk ? '' : '<div class="pad" style="margin-top:12px"><a class="btn wa" style="width:100%" href="' + waLink(custWa(), orderWaText(o)) + '" target="_blank" rel="noopener">' + ic('wa', 22) + 'أكّد طلبك عبر واتساب</a><p class="muted" style="font-size:12.5px;text-align:center;margin-top:6px">اختياري: يفتح واتساب والرسالة جاهزة، فنتأكد أن الرقم رقمك ونبدأ التجهيز أسرع.</p></div>');
  if (o.status === 'dep' && o.dep) h += '<div class="hint2" style="margin-top:12px">' + ic('wallet', 18) + '<span>' + (o.shot ? 'وصلنا إشعار التحويل، وسنؤكده في أقرب وقت.' : 'حوّل ' + moneyT(o.dep) + ' عبر شام كاش وارفع الإشعار من <a href="#o-' + o.no + '">صفحة الطلب</a>.') + '</span></div>';
  h += '<div class="kv card">' + (ab ? '<div>' + ic('truck', 22) + '<div class="t"><span class="k">الشحن والدفع</span><b>نتفق عليهما عبر واتساب</b></div></div>' : '<div>' + ic('cal', 22) + '<div class="t"><span class="k">يصلك ' + daysText(o.area) + '</span><b>' + etaText(o.placed, o.area) + '</b></div></div>')
    + '<div>' + ic('pin', 22) + '<div class="t"><span class="k">العنوان</span>' + esc(areaNameOf(o)) + (o.addr ? ' · ' + esc(o.addr) : '') + '</div></div>'
    + '<div>' + ic('cash', 22) + '<div class="t"><span class="k">' + (ab ? 'قيمة المنتجات' : o.depFull ? 'الدفع' : 'تدفع عند الاستلام') + '</span><b>' + (o.depFull ? 'تحويل عبر شام كاش ' + moneyT(o.total) : moneyT(o.total - (o.dep || 0))) + '</b></div></div></div>'
    + '<div class="pad" style="margin-top:12px"><button class="btn line" style="width:100%" data-act="invoice" data-no="' + o.no + '">' + ic('qr', 20) + 'عرض الفاتورة ورمز QR</button></div>'
    + acctOffer(o)
    + (SERVER ? '' : '<p class="pnote">نسخة تجريبية: الطلب محفوظ على جهازك ويظهر في لوحة الإدارة.</p>') + '<div style="height:16px"></div>';
  return {html:h, bottom:'<div class="bar"><a class="btn" href="#o-' + o.no + '">' + ic('truck', 20) + 'تتبّع الطلب</a><a class="btn line" href="#home">متابعة التسوق</a></div>'};
}
function statusChip(o){ return '<span class="st ' + stClass(o) + '">' + statusLabel(o) + '</span>'; }
function vOrders(){
  const list = myOrders();
  let h = tb('طلباتي', {sub:nq(list.length, F.order)});
  h += list.length ? list.map(function(o){
    return '<a class="oc card" href="#o-' + o.no + '"><div class="h"><b dir="ltr">' + o.no + '</b>' + statusChip(o) + '</div>'
      + '<div class="muted" style="font-size:13px;font-weight:700;margin-top:2px">' + (o.status === 'done' ? 'وصل ' + fmtDate(o.delivered) : o.status === 'cancel' ? 'طُلب ' + fmtDate(o.placed) : 'يصلك ' + etaText(o.placed, o.area)) + '</div>'
      + '<div class="thumbs">' + o.items.slice(0, 4).map(function(it){ return '<img src="' + imgSrc(PMAP[it.id], it.ci) + '" alt="' + esc(pN(PMAP[it.id])) + '">'; }).join('') + '</div>'
      + '<div class="f"><span>' + nq(itemsN(o), F.piece) + '</span><span style="display:flex;align-items:center;gap:4px;color:var(--ink)">' + money(o.total) + ic('chev', 16, 2.2) + '</span></div></a>';
  }).join('') : '<div class="empty"><span class="big">' + ic('box', 44) + '</span><h3>لا توجد طلبات بعد</h3><a class="btn sm" href="#home">تسوّق الآن</a></div>';
  return {html:h + '<div style="height:20px"></div>', bottom:nav('account')};
}
let advancing = '';
function vOrder0(no){
  const o = findOrder(no); if (!o || !o.mine) return vOrders();
  const a = areaById(o.area), st = steps(o), cur = stepIdx(o), cancel = o.status === 'cancel';
  let h = tb('طلب ' + ltr(o.no), {sub:o.sample ? 'طلب سابق للعرض' : 'طُلب ' + fmtDate(o.placed)});
  if (cancel) h += '<div class="hero2 cancel"><small>حالة الطلب</small><b>أُلغي الطلب</b><div class="r">' + (o.cancelBy === 'us' ? (paidAhead(o) ? 'من قِبلنا، وسنعيد إليك المبلغ كاملًا' : 'من قِبلنا، نعتذر منك') : 'لن يتم توصيله') + '</div></div>';
  else h += '<div class="hero2"><small>حالة الطلب</small><b>' + statusLabel(o) + '</b><div class="r">' + ic('cal', 18) + (o.status === 'done' ? 'وصل ' + fmtDate(o.delivered) : isAbroad(o) ? 'الشحن والدفع بالاتفاق عبر واتساب' : 'يصلك ' + etaText(o.placed, o.area)) + '</div></div>'
    + (isAbroad(o) && o.status === 'dep' ? '<div class="pad" style="margin-top:10px"><a class="btn wa" style="width:100%" href="' + waLink(custWa(), abroadWaText(o)) + '" target="_blank" rel="noopener">' + ic('wa', 22) + 'تواصل معنا على واتساب</a><p class="muted" style="font-size:13px;text-align:center;margin-top:6px">طلبك من خارج سوريا: نتفق معك على طريقة الدفع والشحن ثم نبدأ التجهيز.</p></div>' : '');
  if (!cancel) h += '<div class="tl2 card" id="tl">' + st.map(function(s, i){
    const done = i < cur || o.status === 'done', isCur = i === cur && o.status !== 'done';
    const tm = o.ts && o.ts[s[0]] && (done || isCur) ? stamp(o.ts[s[0]]) : (s[0] === 'done' && !isAbroad(o) ? 'متوقع ' + etaText(o.placed, o.area) : '');
    const desc = isCur && s[0] === 'dep' ? (isAbroad(o) ? 'راسلنا على واتساب لنتفق على الدفع والشحن' : !o.dep ? 'أكّد طلبك على واتساب لنبدأ التجهيز' : o.shot ? 'وصلنا الإشعار، ونعمل على تأكيده' : 'حوّل وارفع صورة الإشعار') : s[2];
    return '<div class="s ' + (done ? 'dn' : isCur ? 'cur' : '') + '"><span class="b">' + (done ? ic('check', 14, 3) : '') + '</span><div class="t"><b>' + s[1] + '</b><span>' + desc + (tm ? ' · ' + tm : '') + '</span></div></div>';
  }).join('') + '</div>';
  if (!cancel && (o.trk || o.status !== 'done')) h += shipBox(o);
  if (o.status === 'dep' && o.dep){
    h += '<div class="fsec card"><h3>' + ic('wallet', 20) + 'التحويل عبر شام كاش</h3>'
      + (o.shot ? '<p style="font-size:14.5px">وصلنا إشعار التحويل، وسنؤكده في أقرب وقت.</p>' + shamBox(o.dep, 'oShot', o.shot, o.txn) : '<p style="font-size:14.5px">حوّل ' + money(o.dep) + ' وارفع صورة الإشعار.</p>' + shamBox(o.dep, 'oShot', '', o.txn))
      + '</div>';
  }
  if (!SERVER && !o.sample && !cancel && o.status !== 'done') h += '<div class="pad" style="margin-top:10px"><button class="btn line" style="width:100%" data-act="advance" data-no="' + o.no + '"' + (advancing ? ' disabled' : '') + '>' + ic('eye', 20) + 'عرض المراحل التالية (تجريبي)</button></div>';
  if (o.status === 'done'){
    if (o.rating) h += '<div class="fsec card"><h3>' + ic('star', 20) + 'تقييمك</h3><div class="stars5" aria-label="' + o.rating.stars + ' من 5">' + [1, 2, 3, 4, 5].map(function(n){ return '<button type="button" class="' + (n <= o.rating.stars ? 'on' : '') + '" tabindex="-1" aria-hidden="true">' + ic('star', 26, 1.6) + '</button>'; }).join('') + '</div>' + (o.rating.text ? '<p style="font-size:14.5px">' + esc(o.rating.text) + '</p>' : '') + '<p class="muted" style="font-size:13px">شكرًا، يصل رأيك إلى الإدارة مباشرة.</p></div>';
    else {
      const sv = S.rate.stars || 0;
      h += '<div class="fsec card" id="rateBox"><h3>' + ic('star', 20) + 'قيّم طلبك</h3><p class="muted" style="font-size:13.5px">كيف كانت تجربتك مع المنتجات والتوصيل؟</p><div class="stars5" role="radiogroup" aria-label="التقييم">' + [1, 2, 3, 4, 5].map(function(n){ return '<button type="button" role="radio" aria-checked="' + (n === sv) + '" aria-label="' + n + ' من 5" class="' + (n <= sv ? 'on' : '') + '" data-act="rateStar" data-v="' + n + '">' + ic('star', 26, 1.6) + '</button>'; }).join('') + '</div>'
        + '<label class="sr" for="rateTxt">ملاحظتك</label><textarea id="rateTxt" placeholder="اكتب ملاحظتك (اختياري)" style="min-height:64px">' + esc(S.rate.text || '') + '</textarea><div class="err">اختر عدد النجوم</div>'
        + '<button class="btn" style="width:100%;margin-top:10px" data-act="sendRate" data-no="' + o.no + '">' + ic('send', 20) + 'أرسل التقييم</button></div>';
    }
  }
  h += '<div class="sec"><h3>القطع (' + itemsN(o) + ')</h3></div>' + o.items.map(function(it){
    const p = PMAP[it.id];
    return '<div class="ci card"><a class="th" href="#p-' + p.id + '"><img src="' + imgSrc(p, it.ci) + '" alt="' + esc(pN(p)) + '"></a><div class="t"><b>' + esc(pN(p)) + '</b><small>' + (varText(p, it.ci, it.sz) || '') + '</small><div class="ft"><span class="muted" style="font-weight:700">الكمية: ' + it.q + '</span>' + money(it.ps * it.q) + '</div></div></div>';
  }).join('');
  h += '<div class="totals card"><div><span>المجموع</span>' + money(o.sub) + '</div>' + (o.off ? '<div><span>الخصم</span><span style="color:var(--grn)">' + money(o.off) + '</span></div>' : '') + '<div class="gt"><span>الإجمالي</span>' + money(o.total) + '</div>'
    + (paidAhead(o) ? '<div><span>مدفوع عبر شام كاش</span>' + money(paidAhead(o)) + '</div>' : '') + (!cancel && o.status !== 'done' ? '<div><span>تدفع عند الاستلام</span>' + money(o.total - (o.dep || 0)) + '</div>' : '') + '</div>'
    + '<div class="kv card"><div>' + ic('pin', 22) + '<div class="t"><span class="k">العنوان</span>' + (a ? a.n : '') + (o.addr ? ' · ' + esc(o.addr) : '') + '</div></div><div>' + ic('wallet', 22) + '<div class="t"><span class="k">الدفع</span>' + payName(o) + '</div></div></div>'
    + '<div class="pad" style="display:grid;gap:10px;margin-top:14px"><button class="btn line" data-act="invoice" data-no="' + o.no + '">' + ic('qr', 20) + 'الفاتورة ورمز QR</button>'
    + (canReturn(o) ? '<button class="btn line" data-act="startReturn" data-no="' + o.no + '">' + ic('swap', 20) + 'استبدال أو إرجاع قطعة · حتى ' + fmtDate(retDeadline(o)) + '</button>' : '')
    + '<a class="btn ghost" href="' + waLink(S.set.waS, 'مرحبًا خدمة عملاء إيبلا شوب، بخصوص الطلب ' + o.no + ':') + '" target="_blank" rel="noopener">' + ic('wa', 20) + 'خدمة العملاء والشكاوى</a>'
    + (canCancel(o) ? '<button class="btn line" style="color:var(--red)" data-act="askCancel" data-id="' + o.no + '">إلغاء الطلب</button>' + (o.dep ? '<p class="muted" style="font-size:12.5px;text-align:center;margin:-2px 0 0">يمكن الإلغاء قبل تحويل المبلغ فقط.</p>' : '') : '') + '</div><div style="height:20px"></div>';
  return {html:h, bottom:nav('account'), after:function(){ if (o.status === 'dep' && !S.set.shamQr) mkQR($('#shQr'), 'SHAMCASH|SOUQNA|DEMO', 76); }};
}
function vChat(){
  if (!S.chat.length) S.chat.push({who:'bot', pose:'wave', text:L('أهلين وسهلين! أنا شيخ الكار، بفحص كل غرض وبختمه قبل ما يوصلك. اسألني عن أي منتج، أو عن التوصيل والدفع والتبديل.', 'Welcome! I\'m Sheikh al-Kar. I inspect and stamp every item before it reaches you. Ask me about any product, delivery, payment or exchanges.'), chips:[L('إيمتى بيوصل طلبي؟', 'When will my order arrive?'), L('كيف بدفع؟', 'How do I pay?'), L('عندكن مقلاة هوائية؟', 'Do you have an air fryer?'), L('بدي غرض مو موجود', 'I want something not listed')]});
  const h = '<div class="top">' + backBtn() + '<span class="av shkav">' + shk(shkFace(S.chat.length && S.chat[S.chat.length - 1].pose), 46) + '</span><h2>شيخ الكار<small style="color:var(--grn)">مساعد إيبلا شوب · يرد فورًا</small></h2>'
    + '<button class="ib" data-act="clearChat" aria-label="محادثة جديدة">' + ic('refresh', 20) + '</button>' + homeBtn() + '</div><div class="msgs" id="msgs" aria-live="polite">' + chatHtml() + '</div><div id="chatEnd"></div>';
  return {html:h, bottom:'<form class="cbar" id="chatForm"><label class="sr" for="chatIn">رسالتك</label><input id="chatIn" type="text" placeholder="اكتب سؤالك..." autocomplete="off" enterkeyhint="send"><button class="send" aria-label="إرسال">' + ic('send', 20, 2.2) + '</button></form>',
    after:function(){ view.scrollTop = view.scrollHeight; }};
}
function chatHtml(){
  let out = '';
  S.chat.forEach(function(m, i){
    let body = esc(m.text);
    if (m.products && m.products.length) body += m.products.filter(function(id){ return PMAP[id]; }).map(function(id){ const p = PMAP[id]; return '<div class="minirow"><a class="mini" href="#p-' + id + '"><img src="' + imgSrc(p) + '" alt=""><span>' + esc(pN(p)) + '<br>' + money(pS(p)) + '</span>' + ic('chev', 18, 2.2) + '</a><button type="button" class="miniadd" data-act="quick" data-id="' + id + '" aria-label="أضف ' + esc(pN(p)) + ' إلى السلة"' + (oos(id) ? ' disabled' : '') + '>' + ic('plus', 20, 2.6) + '</button></div>'; }).join('');
    if (m.link) body += '<br><a class="lnk" href="#' + m.link[1] + '">' + esc(m.link[0]) + ic('chev', 16, 2.4) + '</a>';
    out += m.who === 'me' ? '<div class="msg me" data-noi18n>' + body + '</div>' : '<div class="bmsg"><span class="shkm">' + shk(shkFace(m.pose), 40) + '</span><div class="msg bot" data-noi18n>' + body + '</div></div>';
    if (i === S.chat.length - 1 && m.who === 'bot' && m.chips && m.chips.length) out += '<div class="qr">' + m.chips.map(function(c){ return '<button data-act="chip" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
  });
  return out;
}
let botBusy = false;
function sendChat(text){
  text = (text || '').trim(); if (!text || botBusy) return;
  S.chat.push({who:'me', text:text.slice(0, 300)});
  botBusy = true;
  const m = $('#msgs'); if (m){ m.innerHTML = chatHtml() + '<div class="bmsg"><span class="shkm">' + shk('stern', 40) + '</span><div class="msg bot typing" aria-label="يكتب الآن"><i></i><i></i><i></i></div></div>'; view.scrollTop = view.scrollHeight; }
  setTimeout(function(){
    const lastO = myOrders().find(function(o){ return o.status !== 'cancel'; }) || null;
    const r = botReply(text, {lastOrder:lastO});
    S.chat.push({who:'bot', text:r.text, chips:r.chips, products:r.products.map(function(p){ return p.id; }), link:r.link, pose:r.pose});
    botBusy = false; persist();
    const m2 = $('#msgs'); if (m2){ m2.innerHTML = chatHtml(); view.scrollTop = view.scrollHeight; }
    const av = $('.top .shkav'); if (av) av.innerHTML = shk(shkFace(r.pose), 46);
  }, 700);
}
function vReturns0(){
  const R = S.ret;
  let h = tb('الإرجاع والاستبدال', {sub:'خلال 3 أيام من التسليم'});
  if (R.done){
    const r = S.returns.find(function(x){ return x.no === R.done; }), o = r ? findOrder(r.order) : null;
    h += '<div class="done"><svg class="ok" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><path d="M38 62l15 15 30-33"/></svg><h2>تم تسجيل طلبك</h2><p class="no">رقم الطلب ' + ltr(R.done) + '</p></div>'
      + (r ? '<div class="kv card"><div>' + ic('swap', 22) + '<div class="t"><span class="k">النوع</span><b>' + (r.type === 'ex' ? 'استبدال' + (r.sz ? ' بمقاس ' + r.sz : '') : 'إرجاع المبلغ' + (r.qty > 1 ? ' · ' + nq(r.qty, F.piece) : '')) + '</b></div></div>' + (r.type === 'rf' ? '<div>' + ic('cash', 22) + '<div class="t"><span class="k">المبلغ المُعاد</span><b>' + moneyT(r.refund) + '</b>' + (r.share ? '<br><span class="muted" style="font-size:12.5px">بعد خصم حصة القطعة من الكوبون (' + moneyT(r.share) + ')</span>' : '') + '</div></div>' : '') + '<div>' + ic('truck', 22) + '<div class="t"><span class="k">استلام القطعة منك</span><b>نرتّبه معك على واتساب عبر شركة الشحن</b></div></div></div>' : '')
      + '<p class="pnote">أبقِ القطعة في تغليفها ومعها الفاتورة. سنتواصل معك عبر واتساب.</p><div class="pad" style="margin-top:14px;display:grid;gap:10px"><button class="btn line" data-act="newReturn">طلب آخر</button><a class="btn ghost" href="#account">العودة إلى حسابي</a></div>';
    return {html:h, bottom:nav('account')};
  }
  const elig = myOrders().filter(canReturn);
  if (!elig.length){ h += '<div class="empty"><span class="big">' + ic('swap', 44) + '</span><h3>لا توجد طلبات مؤهلة حاليًا</h3><p>الاستبدال والإرجاع متاحان خلال 3 أيام من يوم التسليم.</p><button class="btn sm ghost" data-act="retPolicy">شروط الإرجاع</button></div>'; return {html:h, bottom:nav('account')}; }
  if (!R.ok){
    h += '<div class="fsec card"><h3>' + ic('info', 20) + 'قبل المتابعة، تأكد من الشروط</h3>' + retPolicyBody() + '</div><div style="height:20px"></div>';
    return {html:h, bottom:'<div class="bar"><button class="btn" data-act="retOk">' + ic('check', 20, 2.4) + 'حسنًا، الشروط منطبقة</button></div>'};
  }
  if (!R.no || !elig.some(function(o){ return o.no === R.no; })) R.no = elig[0].no;
  const o = findOrder(R.no), it = R.idx !== undefined ? o.items[R.idx] : null, p = it ? PMAP[it.id] : null;
  const fault = R.reason === 'فيها عيب أو كسر' || R.reason === 'وصلني بالخطأ';
  const blocked = p && retType(p) === 'no' && R.reason && !fault;
  const reasons = ['المقاس غير مناسب', 'اللون غير المتوقع', 'فيها عيب أو كسر', 'وصلني بالخطأ', 'غيّرت رأيي'];
  h += '<form id="retForm" novalidate>'
    + '<div class="rsec card"><h3><i>1</i>اختر الطلب</h3><div class="opts">' + elig.map(function(x){ const on = x.no === R.no; return '<button type="button" class="optc' + (on ? ' on' : '') + '" data-act="rOrder" data-no="' + x.no + '" aria-pressed="' + on + '"><span class="rd"></span><span class="t"><b dir="ltr" style="text-align:right">' + x.no + '</b><span>وصل ' + fmtDate(x.delivered) + ' · متاح حتى ' + fmtDate(retDeadline(x)) + '</span></span></button>'; }).join('') + '</div></div>'
    + '<div class="rsec card" id="r-item"><h3><i>2</i>أي قطعة؟</h3><div class="opts">' + o.items.map(function(x, i){ const q = PMAP[x.id], on = i === R.idx; return '<button type="button" class="optc' + (on ? ' on' : '') + '" data-act="rItem" data-i="' + i + '" aria-pressed="' + on + '"><img src="' + imgSrc(q, x.ci) + '" alt="" style="width:48px;height:48px;border-radius:10px;object-fit:cover"><span class="t"><b>' + esc(q.n) + '</b><span>' + (varText(q, x.ci, x.sz) || ('الكمية ' + x.q)) + ' · ' + RET_LABEL[retType(q)][0] + '</span></span><span class="rd"></span></button>'; }).join('') + '</div>' + (it && it.q > 1 ? '<div class="opt" style="display:flex;align-items:center;justify-content:space-between"><div class="lab">الكمية المراد إرجاعها</div><div class="stp"><button type="button" data-act="rQty" data-d="-1" aria-label="أنقص">' + ic('minus', 18, 2.4) + '</button><b>' + (R.qty || 1) + '</b><button type="button" data-act="rQty" data-d="1" aria-label="زِد">' + ic('plus', 18, 2.4) + '</button></div></div>' : '') + '<div class="err">اختر القطعة</div></div>'
    + '<div class="rsec card" id="r-reason"><h3><i>3</i>ما السبب؟</h3><div style="display:flex;flex-wrap:wrap;gap:8px">' + reasons.map(function(r){ const on = R.reason === r; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="rReason" data-v="' + r + '" aria-pressed="' + on + '">' + r + '</button>'; }).join('') + '</div><div class="err">اختر السبب</div>'
    + (blocked ? '<div class="hint2" style="margin:10px 0 0;background:var(--redl);color:var(--red)">' + ic('info', 18) + '<span>هذا المنتج لا يُرجَع بعد فتحه، إلا إذا كان فيه عيب أو وصلك بالخطأ.</span></div>' : '') + '</div>'
    + '<div class="rsec card" id="r-type"><h3><i>4</i>ماذا تفضّل؟</h3><div class="opts">'
    + '<button type="button" class="optc' + (R.type === 'ex' ? ' on' : '') + '" data-act="rType" data-v="ex" aria-pressed="' + (R.type === 'ex') + '"><span class="rd"></span><span class="t"><b>استبدال</b><span>' + (p && p.sizes ? 'بمقاس أو لون آخر' : 'بقطعة جديدة مماثلة') + '</span></span></button>'
    + (fault ? '<button type="button" class="optc' + (R.type === 'rf' ? ' on' : '') + '" data-act="rType" data-v="rf" aria-pressed="' + (R.type === 'rf') + '"><span class="rd"></span><span class="t"><b>إرجاع المبلغ</b><span>بطريقة الدفع نفسها</span></span></button>' : '') + '</div>'
    + (fault ? '' : '<p class="muted" style="font-size:13px;margin-top:8px">إرجاع المبلغ للقطعة المعيبة أو التي وصلت بالخطأ فقط.</p>')
    + (R.type === 'ex' && p && p.sizes ? '<div class="opt" id="r-sz"><div class="lab">المقاس الجديد</div><div class="szs">' + p.sizes.map(function(z){ return '<button type="button" data-act="rSize" data-sz="' + z + '" class="' + (R.sz === z ? 'on' : '') + '" aria-pressed="' + (R.sz === z) + '">' + z + '</button>'; }).join('') + '</div><div class="err">اختر المقاس الجديد</div></div>' : '')
    + '<div class="err">اختر نوع الطلب</div></div>'
    + '<div class="rsec card"><h3><i>5</i>صورة <span class="muted" style="font-weight:600;font-size:13px">(اختياري، تسرّع الطلب)</span></h3><label class="upl">' + (R.photo ? '<img src="' + R.photo + '" alt="الصورة المرفقة">تم إرفاق الصورة · تغييرها' : ic('cam', 24) + 'صوّر القطعة أو اختر صورة') + '<input type="file" accept="image/*" id="rPhoto"></label></div>'
    + '<div class="rsec card" id="r-rcpt"><label class="chk2" style="margin:0"><input type="checkbox" id="rRcpt"' + (R.rcpt ? ' checked' : '') + '><span>القطعة سليمة وفي تغليفها، ومعها الفاتورة (أو رمز QR).</span></label><div class="err">يجب تأكيد وجود الفاتورة مع القطعة</div></div>'
    + '<div class="kv card"><div>' + ic('truck', 22) + '<div class="t"><span class="k">استلام القطعة منك</span><b>نرتّبه معك على واتساب عبر شركة الشحن</b></div></div>'
    + '<div>' + ic('info', 22) + '<div class="t">' + (fault ? 'بما أن الخطأ منّا، فجميع التكاليف علينا.' : 'أبقِ القطعة نظيفة وفي تغليفها. أجرة شحن التبديل عليك.') + '</div></div></div>'
    + '<button class="sr" type="submit">إرسال</button></form><div style="height:20px"></div>';
  return {html:h, bottom:'<div class="bar"><button class="btn" data-act="submitReturn">' + ic('send', 20) + 'قدّم الطلب</button></div>'};
}
function submitReturn(){
  const R = S.ret, o = findOrder(R.no); if (!o) return;
  const rc = $('#rRcpt'); if (rc) R.rcpt = rc.checked;
  const it = o.items[R.idx], p = it ? PMAP[it.id] : null;
  const fault = R.reason === 'فيها عيب أو كسر' || R.reason === 'وصلني بالخطأ';
  if (!fault && R.type === 'rf') R.type = 'ex';
  const e = {item:!it, reason:!R.reason || (p && retType(p) === 'no' && !fault), type:!R.type, sz:R.type === 'ex' && p && p.sizes && !R.sz, rcpt:!R.rcpt};
  $('#r-item').classList.toggle('bad', e.item); $('#r-reason').classList.toggle('bad', !!e.reason);
  $('#r-type').classList.toggle('bad', e.type); const rs = $('#r-sz'); if (rs) rs.classList.toggle('bad', !!e.sz);
  $('#r-rcpt').classList.toggle('bad', e.rcpt);
  const firstBad = $('.rsec.bad, .opt.bad');
  if (firstBad){ firstBad.scrollIntoView({block:'center', behavior:'smooth'}); toast(R.reason && e.reason ? 'هذه القطعة لا تُرجَع إلا إذا كان فيها عيب أو وصلت بالخطأ' : 'أكمل الخطوات المحددة بالأحمر'); return; }
  const qty = Math.min(it.q, R.qty || 1), rf = refundFor(o, it, qty);
  if (SERVER){
    srvCreate('returns', {order:o.no, item:it.id, qty:qty, reason:R.reason, type:R.type, sz:R.sz || '', photo:R.photo || '', refund:R.type === 'rf' ? rf.net : 0, share:rf.share}).then(function(r){
      S.returns.unshift(r.doc); S.ret = {done:r.doc.no}; persist(); clearTimeout(toastT); toastEl.innerHTML = ''; refresh(true);
    }).catch(function(e){ toast(e.message); });
    return;
  }
  const no = 'R-' + (2041 + S.returns.length);
  S.returns.unshift({no:no, order:o.no, item:it.id, qty:qty, reason:R.reason, type:R.type, sz:R.sz || '', photo:R.photo || '', refund:R.type === 'rf' ? rf.net : 0, share:rf.share, at:Date.now()});
  tg('طلب ' + (R.type === 'ex' ? 'استبدال' : 'إرجاع') + ' ' + no + ' للطلب ' + o.no + ' · ' + p.n + ' · ' + R.reason);
  S.ret = {done:no}; persist(); clearTimeout(toastT); toastEl.innerHTML = ''; refresh(true);
}
function vRequest(){
  const R = S.rq;
  let h = tb('اطلبه منا', {sub:'أرسل لنا صورة المنتج ونحضره لك'});
  if (R.done){
    h += '<div class="done"><svg class="ok" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><path d="M38 62l15 15 30-33"/></svg><h2>استلمنا طلبك!</h2><p class="no">رقم الطلب ' + ltr(R.done) + '</p></div>'
      + '<p class="pnote" style="font-size:14.5px">سنرد عليك عبر واتساب بالسعر ومدى التوفر، عادةً في اليوم نفسه.</p><div class="pad" style="margin-top:14px;display:grid;gap:10px"><button class="btn line" data-act="newReq">اطلب منتجًا آخر</button><a class="btn ghost" href="#home">العودة إلى التسوق</a></div>';
    return {html:h, bottom:nav('home')};
  }
  const pr = S.prof;
  h += '<div class="reqcard" style="margin-top:4px">' + ic('cam', 30, 1.8) + '<span class="t"><b>رأيت شيئًا أعجبك؟</b><span>صوّره، أو التقط صورة شاشة من فيسبوك أو أي موقع، وأرسلها إلينا.</span></span></div>'
    + '<form id="rqForm" novalidate><div class="fsec card" id="rq-photo"><h3>' + ic('upload', 20) + 'صورة المنتج</h3><label class="upl">' + (R.img ? '<img src="' + R.img + '" alt="الصورة المرفقة">تم إرفاق الصورة · تغييرها' : ic('cam', 24) + 'اختر صورة أو لقطة شاشة') + '<input type="file" accept="image/*" id="rqImg"></label>'
    + '<div class="fld" style="margin-top:12px"><label for="rqTxt">اكتب وصفًا قصيرًا</label><textarea id="rqTxt" placeholder="مثلًا: أريد هذه المدفأة لكن بحجم أصغر" style="min-height:70px">' + esc(R.text || '') + '</textarea></div><div class="err">ارفع صورة أو اكتب وصفًا للمنتج</div></div>'
    + '<div class="fsec card"><h3>' + ic('user', 20) + 'لنرد عليك</h3><div class="fld" id="rq-name"><label for="rqName">الاسم</label><input id="rqName" type="text" autocomplete="name" value="' + esc(R.name !== undefined ? R.name : (pr.name || '')) + '"><div class="err">اكتب اسمك</div></div>'
    + '<div class="fld" id="rq-phone"><label for="rqPhone">رقم الهاتف (واتساب)</label><input id="rqPhone" type="tel" inputmode="tel" dir="ltr" placeholder="09xx xxx xxx" value="' + esc(R.phone !== undefined ? R.phone : (pr.phone || '')) + '"><div class="err">الرقم غير صحيح</div></div></div>'
    + '<button class="sr" type="submit">إرسال</button></form><div style="height:20px"></div>';
  return {html:h, bottom:'<div class="bar"><button class="btn" data-act="sendReq">' + ic('send', 20) + 'أرسل الطلب</button></div>'};
}
function rqDraft(){
  const g = function(id){ const el = $('#' + id); return el ? el.value : undefined; };
  const t = g('rqTxt'), n = g('rqName'), p = g('rqPhone');
  if (t !== undefined) S.rq.text = t; if (n !== undefined) S.rq.name = n; if (p !== undefined) S.rq.phone = p;
}
function sendReq(){
  rqDraft();
  const R = S.rq, e = {photo:!R.img && !(R.text || '').trim(), name:(R.name || '').trim().length < 2, phone:!phoneOk(R.phone || '')};
  $('#rq-photo').classList.toggle('bad', e.photo); $('#rq-name').classList.toggle('bad', e.name); $('#rq-phone').classList.toggle('bad', e.phone);
  if (e.photo || e.name || e.phone){ toast('أكمل المعلومات المحددة بالأحمر'); const b = $('.fsec.bad, .fld.bad'); if (b) b.scrollIntoView({block:'center', behavior:'smooth'}); return; }
  if (SERVER){
    const b = $('[data-act=sendReq]'); if (b) b.disabled = true;
    srvCreate('reqs', {name:R.name.trim(), phone:R.phone.trim(), text:(R.text || '').trim(), img:R.img || ''}).then(function(r){
      if (!S.prof.name) S.prof.name = R.name.trim(); if (!S.prof.phone) S.prof.phone = R.phone.trim();
      S.rq = {done:r.doc.no}; persist(); refresh(true);
    }).catch(function(e){ toast(e.message); if (b) b.disabled = false; });
    return;
  }
  const no = 'RQ-' + (302 + S.reqs.filter(function(r){ return !r.seed; }).length);
  S.reqs.unshift({no:no, name:R.name.trim(), phone:R.phone.trim(), text:(R.text || '').trim(), img:R.img || '', at:Date.now()});
  tg('طلب خاص ' + no + ' من «اطلبه منا»' + (R.img ? ' · مع صورة' : ''));
  if (!S.prof.name) S.prof.name = R.name.trim(); if (!S.prof.phone) S.prof.phone = R.phone.trim();
  S.rq = {done:no}; persist(); refresh(true);
}
function vFavs(){
  const items = S.favs.map(function(id){ return PMAP[id]; });
  let h = tb('المفضلة', {sub:items.length ? nq(items.length, F.prod) : ''});
  h += items.length ? grid(items) : '<div class="empty"><span class="big">' + ic('heart', 46) + '</span><h3>لا يوجد شيء في المفضلة</h3><p>اضغط على القلب في أي منتج لحفظه هنا والعودة إليه لاحقًا.</p><a class="btn sm" href="#home">تصفّح المنتجات</a></div>';
  return {html:h + '<div style="height:20px"></div>', bottom:nav('favs')};
}
function vAccount0(){
  if (hasAcct() && !S.auth) return vLogin();
  const pr = S.prof, name = pr.nick || pr.name || '', live = myOrders().filter(function(o){ return ['dep', 'new', 'prep', 'way'].indexOf(o.status) > -1; }).length;
  const h = tb('حسابي', {})
    + '<div class="prof card"><span class="a">' + (name ? esc(name.charAt(0)) : ic('user', 24)) + '</span><div class="t"><b>' + (name ? 'أهلًا ' + esc(name) : 'أهلًا بك') + '</b><span class="muted" style="font-size:13px;font-weight:700">' + (pr.phone ? 'حسابك مرتبط بالرقم ' + ltr(pr.phone) : 'يُنشأ لك حساب تلقائيًا عند أول طلب') + '</span></div></div>'
    + '<div class="menu card"><a href="#orders">' + ic('box', 22) + 'طلباتي<span class="v">' + (live ? 'نشطة: ' + live : myOrders().length) + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#history">' + ic('archive', 22) + 'مشترياتي السابقة<span class="v">' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#acct-set">' + ic('gear', 22) + 'إعدادات الحساب<span class="v">' + (hasAcct() ? ic('lock', 14) : '<span class="badge bd-acc">أضف كلمة سر</span>') + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#favs">' + ic('heart', 22) + 'المفضلة<span class="v">' + S.favs.length + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#returns">' + ic('swap', 22) + 'الإرجاع والاستبدال<span class="v">' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#request">' + ic('cam', 22) + 'اطلبه منا بصورة<span class="v">' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#chat"><span class="mshk">' + shk('smile', 24) + '</span>اسأل شيخ الكار<span class="v">' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#" data-act="lang">' + ic('globe', 22) + '<span data-noi18n style="flex:1">' + L('اللغة · Language', 'Language · اللغة') + '</span><span class="v" data-noi18n>' + (LANG === 'en' ? 'English' : 'العربية') + '</span></a>'
    + '<button data-act="feedback">' + ic('chat', 22) + 'رأيك وملاحظاتك<span class="v">' + ic('chev', 16, 2.2) + '</span></button>'
    + '<a href="' + waLink(S.set.waS, 'مرحبًا خدمة عملاء إيبلا شوب، لدي شكوى/استفسار:') + '" target="_blank" rel="noopener">' + ic('wa', 22) + 'خدمة العملاء والشكاوى<span class="v">واتساب' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#faq">' + ic('info', 22) + 'الأسئلة الشائعة<span class="v">' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a href="#about">' + ic('store', 22) + 'عن إيبلا شوب<span class="v">' + ic('chev', 16, 2.2) + '</span></a></div>'
    + (SERVER ? '<div class="menu card">' + (S.me && S.me.role !== 'cust' ? '<a class="hl" href="#' + homeFor(S.me) + '">' + ic(S.me.role === 'supplier' ? 'store' : 'key', 22) + (S.me.role === 'supplier' ? 'لوحة المورد' : 'لوحة الإدارة') + '<span class="v">' + esc(S.me.name) + ' · ' + ROLE_N[S.me.role] + ic('chev', 16, 2.2) + '</span></a><button data-act="srvLogout" style="color:var(--red)">' + ic('back', 22) + 'تسجيل الخروج</button>' : '<a class="hl" href="#login">' + ic('key', 22) + 'دخول فريق إيبلا شوب<span class="v">للمالك والموظفين والموردين' + ic('chev', 16, 2.2) + '</span></a>') + '</div>'
    : '<div class="menu card"><a class="hl" href="#admin">' + ic('key', 22) + 'لوحة الإدارة<span class="v">لك وللموظفين' + ic('chev', 16, 2.2) + '</span></a>'
    + '<a class="hl" href="#supplier">' + ic('store', 22) + 'لوحة المورد<span class="v">للعرض على الموردين' + ic('chev', 16, 2.2) + '</span></a>'
    + '<button data-act="askReset" style="color:var(--red)">' + ic('refresh', 22) + (EMPTY ? 'مسح كل البيانات' : 'إعادة ضبط النسخة التجريبية') + '</button></div>')
    + (hasAcct() ? '<div class="pad"><button type="button" class="btn line" style="width:100%" data-x="logout">' + ic('logout', 20) + 'تسجيل الخروج</button></div>' : '<div class="pad"><a class="btn line" style="width:100%" href="#login">' + ic('user', 20) + 'تسجيل الدخول</a></div>')
    /* «بطاقة إيبلا شوب · قريباً»: نزلت إلى آخر الصفحة (طلب صاحب المشروع 17 كانون الأول 2026) حتى لا تأخذ مكان الطلبات والإعدادات */
    + '<div class="scard atend"><div class="r1">' + logo(36) + '<b>بطاقة إيبلا شوب</b><span class="badge bd-acc">قريباً</span></div><p>اشحن رصيدك واشترِ دون نقود… وأهدِها لأهلك.</p><div class="num">•••• •••• •••• 2027</div></div>'
    + '<div class="pad" style="margin-top:10px"><button class="btn ' + (S.cardN ? 'ghost' : 'line') + '" style="width:100%" data-act="cardN" aria-pressed="' + S.cardN + '">' + (S.cardN ? ic('check', 20, 2.4) + 'سنُعلمك عند إطلاق البطاقة' : ic('bell', 20) + 'أعلمني عند إطلاق البطاقة') + '</button></div>'
    + '<p class="demo-note">إيبلا شوب · فحصها شيخ الكار… ووصلت لباب الدار · jumla.eblashop.com</p><div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}
function vAbout0(){
  const h = tb('عن إيبلا شوب')
    + '<div class="card" style="margin:4px 16px 0;padding:18px;display:flex;gap:14px;align-items:center">' + logo(56) + '<div style="line-height:1.3"><b style="font-size:22px;color:var(--pt)">إيبلا شوب</b><div style="color:var(--accd);font-weight:800">فحصها شيخ الكار… ووصلت لباب الدار</div></div></div>'
    + '<div class="fsec card"><h3>' + ic('info', 20) + 'ما هو إيبلا شوب؟</h3><p style="font-size:15px">سوق إلكتروني سوري: نختار المنتجات ونصوّرها، ويفحص شيخ الكار كل قطعة ويختمها قبل التغليف، ثم نوصلها لباب دارك. ' + COVER_TEXT + '</p></div>'
    + '<div class="fsec card"><h3>' + ic('truck', 20) + 'كيف يصلك طلبك</h3><div class="tl2" style="margin:0;padding:4px 0 0;box-shadow:none">'
    + [['اطلب في أي وقت', SERVER ? 'بحساب بسيط: رقمك وكلمة سر' : 'بالاسم ورقم الهاتف فقط'], ['يفحصها شيخ الكار ويختمها', 'مع كل طلب فاتورة ورمز QR'], ['نسلّمها لشركة الشحن', 'ورقم الشحنة يظهر في صفحة طلبك لتتبّعه'], ['تصلك خلال 2 إلى 4 أيام', 'المنطقة الشرقية من 4 إلى 6 أيام، وتدفع عند الاستلام']].map(function(s){ return '<div class="s dn"><span class="b">' + ic('check', 14, 3) + '</span><div class="t"><b>' + s[0] + '</b><span>' + s[1] + '</span></div></div>'; }).join('') + '</div></div>'
    + '<div class="fsec card"><h3>' + ic('wallet', 20) + 'الدفع</h3><p style="font-size:15px">الدفع عند الاستلام في كل سوريا، بلا عربون ولا دفع مسبق. ويمكنك إن أحببت التحويل إلى حساب «إيبلا شوب» عبر شام كاش. الطلبات التي تزيد على ' + moneyT(syp(bigUsd())) + ' نؤكدها معك على واتساب قبل التجهيز.</p></div>'
    + '<div class="fsec card"><h3>' + ic('swap', 20) + 'الإرجاع والاستبدال</h3><p style="font-size:15px">خلال 3 أيام من يوم التسليم، حسب الشروط.</p><button class="btn sm ghost" style="margin-top:8px" data-act="retPolicy">عرض الشروط</button></div>'
    + '<div class="fsec card"><h3>' + ic('doc', 20) + (SERVER ? 'تواصلنا معك' : 'عن هذه النسخة') + '</h3><p style="font-size:14.5px">' + (SERVER ? 'طلباتك تصل إلى فريقنا مباشرة، ونتواصل معك عبر واتساب.' : 'نسخة تجريبية للعرض قبل الإطلاق. المنتجات والصور والأسعار أمثلة، ولا يُرسل أي طلب أو رسالة فعليًا. كل شيء يُحفظ على هذا الجهاز فقط.') + '</p></div><div style="height:20px"></div>';
  return {html:h, bottom:nav('account')};
}
