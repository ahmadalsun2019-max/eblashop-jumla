/* ===== look13: صفحة المنتج بالشكل المعتمد =====
   قرارات صاحب المشروع (11 و12 كانون الأول 2026): زر ذهبي واحد في الشريط السفلي ويُزال «اشترِ الآن»،
   الكمية في السلة فقط، بلا ورقة الفحص، صف «فحصها شيخ الكار» سطر واحد، وزر «اطلبها على واتساب».
   من ملف «ملاحظات تجربة التطبيق»: البنود 46 و47 و49 و54 و69 إلى 84.
   التوصيل وإتمام الطلب (البند 33) في ship14 والملفات الأصلية. */
const L13 = {added:'', err:'', y:0};
/* صار true مع تعديل التوصيل (البند 33، 12 كانون الأول): إتمام الطلب يقبل كل المحافظات. */
const L13_ALL_SYRIA = true;

function l13Imgs(p){
  const path = function(k){ return /^data:|^\/|^https?:|^img\//.test(k) ? k : 'img/' + k + '.jpg'; };
  if (!p.colors) return (p.imgs || [p.id]).map(path);
  return p.colors.map(function(c, i){ return imgSrc(p, i); })
    .concat((p.custom ? p.imgs || [] : []).filter(function(k){ return !p.colors.some(function(c){ return c[2] === k; }); }).map(path));
}
/* أول جملة في الوصف هي فائدة المنتج: تظهر تحت الاسم، والباقي في قسم «الوصف» حتى لا يتكرر النص */
function l13Split(d){
  d = String(d || '').trim(); if (!d) return ['', ''];
  const m = d.match(/^((?:[^\n.!؟]|\.(?=\S)){12,110}[.!؟])\s+([^]+)$/);
  if (m) return [m[1], m[2].trim()];
  if (d.length <= 110 && d.indexOf('\n') < 0) return [d, ''];
  return ['', d];
}
/* البند 51: سؤال المقاس في التقييم (صغير / مضبوط / واسع) وخلاصته بجانب أزرار المقاس */
const FIT_LABEL = {small:'صغير', ok:'مضبوط', big:'واسع'};
function fitLine(rv){
  const c = {small:0, ok:0, big:0}; let n = 0;
  (rv || []).forEach(function(r){ if (c[r.fit] !== undefined){ c[r.fit]++; n++; } });
  if (n < 2) return '';
  const top = ['ok', 'small', 'big'].sort(function(a, b){ return c[b] - c[a]; })[0];
  return '<p class="pp-fit">' + ic('ruler', 16) + '<span>' + c[top] + ' من ' + n + ' مشترين قالوا: المقاس ' + FIT_LABEL[top] + (top === 'small' ? '، خذ مقاسًا أكبر' : top === 'big' ? '، خذ مقاسًا أصغر' : '') + '</span></p>';
}
function l13Pieces(q){ return q === 1 ? 'قطعة واحدة' : q === 2 ? 'قطعتان' : q + (q <= 10 ? ' قطع' : ' قطعة'); }
function l13Bar(p){
  const s = S.sel[p.id] || {ci:0, sz:''};
  if (oos(p.id)) return '<div class="bar pp-bar"><div class="sum"><b>نفدت الكمية</b><span class="s">نخبرك حين تعود</span></div><button class="btn ghost" data-act="notifyP" data-id="' + p.id + '">' + ic('bell', 20) + 'أعلمني عند توفرها</button></div>';
  if (L13.added === p.id){
    const it = S.cart.find(function(x){ return x.id === p.id && x.ci === s.ci && x.sz === s.sz; }), q = it ? it.q : 1;
    return '<div class="bar pp-bar"><div class="sum" role="status"><b>أُضيفت إلى السلة</b><span class="s">' + l13Pieces(q) + '، ' + moneyT(pS(p) * q) + '</span></div><button class="btn acc" data-l13="tocart">أكمل الطلب</button></div>';
  }
  const col = p.colors && p.colors[s.ci] ? p.colors[s.ci][0] : '', noSz = !!(p.sizes && !s.sz), a = [];
  if (col) a.push(col);
  if (p.sizes) a.push(noSz ? (L13.err === p.id ? 'بلا مقاس' : 'اختر المقاس') : 'مقاس ' + s.sz);
  return '<div class="bar pp-bar"><div class="sum">' + money(pS(p)) + '<span class="s' + (noSz && L13.err === p.id ? ' warn' : '') + '">' + (a.length ? a.join('، ') : 'الدفع عند الاستلام') + '</span></div>'
    + '<button class="btn acc" data-l13="add" data-id="' + p.id + '">' + ic('cart', 20, 1.8) + 'أضف إلى السلة</button></div>';
}
function l13Paint(p){ if (route === 'p-' + p.id) bottom.innerHTML = l13Bar(p); }
function l13Idx(i){
  const c = $('#galc'), t = $('#galt'), d = $('#ppDots');
  if (c) c.firstChild.nodeValue = String(i + 1);
  if (d) Array.prototype.forEach.call(d.children, function(x, k){ x.classList.toggle('on', k === i); });
  if (t) Array.prototype.forEach.call(t.children, function(b, k){ b.classList.toggle('on', k === i); if (k === i && b.scrollIntoView && t.scrollWidth > t.clientWidth) t.scrollLeft += b.getBoundingClientRect().left - t.getBoundingClientRect().left - (t.clientWidth - b.offsetWidth) / 2; });
}

vProduct = function(p){
  if (p && p.id && typeof seenAdd === 'function') seenAdd(p.id);
  const sel = S.sel[p.id] || (S.sel[p.id] = {ci:0, sz:'', q:1}); sel.q = 1;
  if (L13.added !== p.id) L13.added = '';
  if (L13.err !== p.id) L13.err = '';
  const imgs = l13Imgs(p), fav = S.favs.indexOf(p.id) >= 0, out = oos(p.id), rt = retType(p);
  const rv = revOf(p.id), sold = (S.sold || {})[p.id] || [0, 0];
  const avg = rv.length ? rv.reduce(function(a, r){ return a + r.stars; }, 0) / rv.length : 0;
  const cur = p.colors ? sel.ci : 0, sp = l13Split(pD(p)), war = warText(p), hasWar = war !== 'بدون كفالة';
  const best = BEST.indexOf(p.id) > -1 && BEST.indexOf(p.id) < 4, wa = typeof custWa === 'function' ? custWa() : '';
  const ok = ic('check', 15, 2.4), nm = esc(pN(p));

  let h = '<div class="pp-mini" id="ppMini"><div>' + backBtn(false) + '<b data-noi18n>' + nm + '</b></div></div>';
  /* الصور: بعرض الشاشة وبلا ترويسة، والأزرار دوائر فوقها */
  h += '<div class="pp"><div class="pp-a"><div class="gal"><div class="tb"><div>' + backBtn(true) + '</div><div>'
    + '<button class="ib" data-l13="share" data-id="' + p.id + '" aria-label="مشاركة">' + ic('share', 22, 1.8) + '</button>'
    + '<button class="ib' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + p.id + '" aria-pressed="' + fav + '" aria-label="المفضلة">' + ic('heart', 22, 1.8) + '</button></div></div>'
    + '<div class="snap" id="gal" tabindex="0" aria-label="صور المنتج">' + imgs.map(function(src, i){ return '<div><img src="' + esc(src) + '"' + (i !== cur ? ' loading="lazy"' : '') + ' data-l13="zoom" data-i="' + i + '" alt="' + nm + (imgs.length > 1 ? ' – صورة ' + (i + 1) : '') + '"></div>'; }).join('') + '</div>'
    + (imgs.length > 1 ? '<span class="pp-count" aria-hidden="true" data-noi18n><span id="galc">' + (cur + 1) + '</span> ' + L('من', 'of') + ' ' + imgs.length + '</span>' : '')
    + (imgs.length > 1 ? '<div class="pp-dots" id="ppDots" aria-hidden="true">' + imgs.map(function(_, i){ return '<i class="' + (i === cur ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '')
    + (out ? '<span class="pp-oos">نفدت الكمية</span>' : '') + '</div>'
    /* على طريقة ترينديول (طلب صاحب المشروع 17 كانون الأول 2026): الصورة الكبيرة تُسحب لرؤية كل الزوايا ولها نقاط،
       وتحتها سطر واحد للألوان: صورة صغيرة لكل لون واسمه تحتها، والضغط عليها يختار اللون ويبدّل الصورة.
       المنتج بلا ألوان يبقى له سطر الصور المصغّرة. */
    + (p.colors && p.colors.length > 1
      ? '<div class="pp-th pp-col" id="sw" role="radiogroup" aria-label="اللون">' + p.colors.map(function(c, i){ return '<button type="button" role="radio" data-act="color" data-ci="' + i + '" class="' + (i === sel.ci ? 'on' : '') + '" aria-pressed="' + (i === sel.ci) + '" aria-label="اللون ' + esc(c[0]) + '">' + (c[2] ? '<span class="im"><img src="' + esc(imgSrc(p, i)) + '" alt="" loading="lazy"></span>' : '<span class="im"><i style="background:' + esc(c[1]) + '"></i></span>') + '<small>' + esc(c[0]) + '</small></button>'; }).join('') + '</div>'
      : imgs.length > 1 ? '<div class="pp-th" id="galt">' + imgs.map(function(src, i){ return '<button type="button" data-l13="thumb" data-i="' + i + '" class="' + (i === cur ? 'on' : '') + '" aria-label="الصورة ' + (i + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>' : '')
    + '</div>';

  /* الاسم والفائدة والسعر وسطر الثقة */
  /* ختم الفحص خارج الصورة (اختيار صاحب المشروع 17 كانون الأول 2026، الخيار 3): حبّة صغيرة فوق اسم المنتج، والصورة تبقى نظيفة */
  h += '<div class="pp-b"><div class="pp-info"><span class="pp-stamp">' + sealBadge(16) + 'مفحوص بختم شيخ الكار</span>'
    + (p.brand && p.showBrand ? '<span class="pp-shop">الشركة المنتجة: <b data-noi18n>' + esc(p.brand) + '</b></span>' : '')
    + '<h1>' + nm + '</h1>'
    + (sp[0] ? '<p class="pp-ben" data-noi18n>' + esc(sp[0]) + '</p>' : '')
    + (rv.length || best || p.nw || sold[0] >= 3 ? '<div class="pp-meta">'
      + (rv.length ? '<button type="button" data-act="goRev">' + stars(avg) + '<b>' + avg.toFixed(1) + '</b><span>(' + rv.length + ' تقييم)</span></button>' : '')
      + (best ? '<span class="pp-pill">الأكثر مبيعاً هذا الأسبوع</span>' : '')
      + (p.nw ? '<span class="pp-pill">وصل حديثاً</span>' : '')
      + (sold[0] >= 3 ? '<span>انباع ' + sold[0] + ' قطعة خلال آخر 3 أيام</span>' : '') + '</div>' : '')
    + '<div class="pp-price">' + money(pS(p)) + (p.o ? '<s>' + fmtN(oS(p)) + '</s><span class="pp-pill">خصم <span dir="ltr">' + disc(p) + '%</span></span>' : '') + '</div>'
    /* سطر واحد بلا تكرار: الختم على الصورة يقول «مفحوص»، وهنا التوصيل والدفع. وتحته ملاحظة سعر الصرف (البند 108) */
    /* 17 كانون الأول (طلب صاحب المشروع): تحت السعر مباشرة وفوق الخط الفاصل سطر صغير واحد عن سعر الصرف، وبلا سطر «نوصل إلى كل سوريا» */
    + '<p class="pp-fx">' + FX_SHORT + '</p></div>';

  /* اللون والمقاس */
  if (p.sizes){
    h += '<div class="pp-sec">';
    /* اختيار اللون صار تحت الصورة (سطر الألوان المصوّر) */
    if (p.sizes){
      const anyOff = p.sizes.some(function(z){ return oosSz(p.id, z); });
      h += '<div class="pp-opt"><div class="pp-lab"><div><b>المقاس</b> <span id="zLab">' + (sel.sz || 'لم تختر بعد') + '</span></div>'
        + (p.fit ? '<button type="button" data-act="sizeguide" data-id="' + p.id + '">' + ic('ruler', 18) + 'دليل المقاسات</button>' : '') + '</div>'
        + '<div class="szs' + (L13.err === p.id && !sel.sz ? ' err' : '') + '" id="szs">' + p.sizes.map(function(z){ const off = oosSz(p.id, z); return '<button type="button" data-act="size" data-sz="' + z + '" class="' + (z === sel.sz ? 'on' : '') + (off ? ' off' : '') + '" aria-pressed="' + (z === sel.sz) + '"' + (off ? ' disabled aria-label="' + z + ' نفد"' : '') + '>' + z + '</button>'; }).join('') + '</div>'
        + '<p class="pp-szerr" role="alert">اختر المقاس أولاً، ثم أضف القطعة إلى السلة</p>'
        + fitLine(rv)
        + (anyOff || rt !== 'no' ? '<p class="pp-sznote">' + (anyOff ? 'المقاس المشطوب نفد. ' : '') + (rt !== 'no' ? 'المقاس غير مناسب؟ نبدّله خلال 3 أيام، وأجرة شحن التبديل عليك.' : '') + '</p>' : '') + '</div>';
    }
    h += '</div>';
  }

  /* التوصيل والدفع والإرجاع في بلوك واحد. سطر الكفالة يظهر فقط إذا وُجدت كفالة */
  h += '<div class="pp-sec pp-facts">'
    + '<div>' + ic('truck', 22, 1.8) + '<div class="t"><b>' + (curArea() === ABROAD ? 'الشحن خارج سوريا' : 'يصلك ' + daysText(curArea())) + '</b>' + (curArea() === ABROAD ? shipLineP(p) : '') + '</div></div>'
    + '<div>' + ic('cash', 22, 1.8) + '<div class="t"><b>الدفع عند الاستلام</b><span>أو بالتحويل إلى حساب إيبلا شوب عبر شام كاش</span></div></div>'
    + '<div>' + ic('swap', 22, 1.8) + '<div class="t"><b>' + RET_LABEL[rt][0] + '</b><span>' + RET_LABEL[rt][1] + '</span></div><button type="button" data-act="retPolicy">الشروط</button></div>'
    + (hasWar ? '<div>' + ic('shield', 22, 1.8) + '<div class="t"><b>الكفالة: ' + esc(war) + '</b><span>كفالة المورد، وإيبلا شوب تنقل القطعة فقط</span></div></div>' : '')
    + (wa ? '<div>' + ic('chat', 22, 1.8) + '<div class="t"><b>تفضّل الطلب على واتساب؟</b><span>أرسل لنا القطعة برسالة، ونسجّل الطلب عنك</span></div><button type="button" data-l13="wa" data-id="' + p.id + '">اطلب</button></div>' : '')
    + '</div>';

  /* وعد الفحص: سطر واحد، ومعه الضمان (قرار 11/12: المعيبة ترجع والتكلفة علينا) */
  h += '<div class="pp-sec pp-seal"><div><div class="t"><b>فحصها شيخ الكار</b><span>مفحوصة ومختومة قبل التغليف. وإذا وصلت معيبة، نبدّلها أو نرجّع مالك والتكلفة علينا.</span></div>' + shk('inspect', 50) + '</div></div>';

  /* المواصفات (ورمز المنتج آخرها) ثم الوصف */
  const specs = p.specs || [];
  if (specs.length || p.pub || sp[1]){
    h += '<div class="pp-sec">';
    if (specs.length || p.pub) h += '<h2 class="pp-h2">المواصفات</h2><table class="pp-specs"><tbody>' + specs.map(function(s){ return '<tr><th scope="row">' + esc(s[0]) + '</th><td>' + esc(s[1]) + '</td></tr>'; }).join('')
      + (p.pub ? '<tr><th scope="row">رمز المنتج</th><td>' + ltr(p.pub) + '</td></tr>' : '') + '</tbody></table>';
    if (sp[1]) h += '<h2 class="pp-h2">الوصف</h2><p class="pp-desc" data-noi18n>' + esc(sp[1]) + '</p>';
    h += '</div>';
  }
  const links = (p.video ? '<a class="pp-btn" href="' + esc(p.video) + '" target="_blank" rel="noopener">' + ic('eye', 18) + 'شاهد فيديو المنتج</a>' : '')
    + (SERVER ? '<button type="button" class="pp-btn" data-v11="palert" data-id="' + esc(p.id) + '">' + ic('bell', 18) + 'نبّهني إذا نزل السعر</button>' : '');
  if (links) h += '<div class="pp-sec pp-links">' + links + '</div>';

  /* التقييمات والأسئلة: سطر واحد وزر حتى توجد تقييمات */
  const qa = (S.qa || []).filter(function(x){ return x.pid === p.id && x.a; });
  h += '<div class="pp-sec" id="revSec"><h2 class="pp-h2">التقييمات' + (rv.length ? ' (' + rv.length + ')' : '') + '</h2>'
    + (rv.length ? '<div class="revs">' + rv.slice(0, 6).map(function(r){ return '<div class="rv card"><div class="rh">' + stars(r.stars, 13) + '<b>' + esc(r.name || 'زبون') + '</b><small>' + fmtDate(r.at) + '</small></div>' + (r.text ? '<p data-noi18n>' + esc(r.text) + '</p>' : '') + (r.sz || r.h || r.wt || r.fit ? '<small class="muted">' + [r.fit && FIT_LABEL[r.fit] ? 'المقاس ' + FIT_LABEL[r.fit] : '', r.sz ? 'المقاس: ' + esc(r.sz) : '', r.h ? r.h + ' سم' : '', r.wt ? r.wt + ' كغ' : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</div>'; }).join('') + '</div>'
      : '<p class="pp-line">لا تقييمات بعد. يظهر هنا رأي أول من يستلم هذه القطعة.</p>')
    + (canReview(p) ? '<button type="button" class="pp-btn" data-act="writeRev" data-id="' + p.id + '">' + ic('star', 18) + 'اكتب تقييمك</button>' : '')
    + (qa.length ? '<h2 class="pp-h2" style="margin-top:20px">أسئلة وأجوبة (' + qa.length + ')</h2><div class="revs">' + qa.slice(0, 8).map(function(x){ return '<div class="rv card"><p><b>س:</b> <span data-noi18n>' + esc(x.q) + '</span></p><p style="margin-top:4px"><b style="color:var(--pt)">ج:</b> <span data-noi18n>' + esc(x.a) + '</span></p></div>'; }).join('') + '</div>' : '')
    + '<button type="button" class="pp-btn" data-l13="ask" aria-expanded="false" aria-controls="qaForm">' + ic('chat', 18, 1.8) + 'اسأل عن هذا المنتج</button>'
    + '<form class="qaf" id="qaForm" data-id="' + p.id + '" hidden><label class="sr" for="qaIn">سؤالك</label><input id="qaIn" type="text" maxlength="400" placeholder="اكتب سؤالك هنا"><button class="btn sm">أرسل</button></form></div>';
  h += '</div></div>';

  /* ما يظهر في رف «منتجات مشابهة» لا يتكرر في «مقترح لك» */
  const sim = PRODUCTS.filter(function(x){ return x.cat === p.cat && x.id !== p.id; }).slice(0, 8);
  if (sim.length) h += '<div class="sec"><h3>منتجات مشابهة</h3>' + rowBtns('rSim') + '</div>' + row('rSim', sim);
  h += feedHtml(feedList([p.id].concat(sim.map(function(x){ return x.id; })), p.cat)) + '<div style="height:20px"></div>';

  return {html:h, bottom:l13Bar(p), after:function(){
    L13.y = 0;
    const g = $('#gal');
    if (g){
      if (p.colors && sel.ci) carGo(g, sel.ci, false);
      watchCar(g, null, function(i){ l13Idx(i); if (p.colors && i < p.colors.length && i !== sel.ci){ sel.ci = i; syncColor(p); } });
    }
    feedWatch();
  }};
};

/* تغيير اللون يحدّث العدّاد والمصغّرات والشريط السفلي */
syncColor = (function(prev){
  return function(p){ prev(p); const s = S.sel[p.id]; if (s) l13Idx(s.ci); L13.added = ''; l13Paint(p); };
})(syncColor);

/* شروط الإرجاع: يُضاف قرار 12/12 (المقاس غير المناسب نبدّله والشحن علينا) */
retPolicyBody = (function(prev){
  return function(){ return prev().replace('</ul>', '<li>' + ic('swap', 18, 2.2) + '<span><b>المقاس غير مناسب أو لم تعجبك القطعة:</b> نبدّلها خلال 3 أيام من يوم التسليم، وأجرة شحن التبديل عليك.</span></li><li>' + ic('info', 18, 2.2) + '<span><b>إرجاع المبلغ:</b> للقطعة المعيبة أو التي وصلتك بالخطأ فقط.</span></li></ul>'); };
})(retPolicyBody);

/* نموذج التقييم يفتح بلا نجوم مختارة، ولا يُرسَل قبل اختيارها (البند 47) */
sheetReview = (function(prev){
  return function(p){ prev(p); S.rvStars = 0; $$('#rvStars button').forEach(function(b){ b.classList.remove('on'); }); };
})(sheetReview);
layer.addEventListener('click', function(e){
  const t = e.target && e.target.closest ? e.target.closest('[data-act=sendRev]') : null;
  if (!t || S.rvStars) return;
  e.stopPropagation(); e.preventDefault(); toast('اختر عدد النجوم أولاً');
  const r = $('#rvStars'); if (r){ r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); }
}, true);

function l13ZoomClose(){ const z = document.getElementById('ppZoom'); if (z) z.remove(); }
function l13Zoom(src, alt){
  l13ZoomClose();
  const z = document.createElement('div');
  z.className = 'pp-zoom'; z.id = 'ppZoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', L('تكبير الصورة', 'Zoomed image'));
  z.innerHTML = '<div class="zs"><img src="' + esc(src) + '" alt="' + esc(alt || '') + '" data-l13="zin"></div><button type="button" class="zx" data-l13="zclose" aria-label="إغلاق">' + ic('x', 22, 2) + '</button><div class="zc">اضغط على الصورة للتكبير</div>';
  screenEl.appendChild(z);
  const b = z.querySelector('.zx'); try { b.focus({preventScroll:true}); } catch (e) {}
}
window.addEventListener('hashchange', l13ZoomClose);
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') l13ZoomClose(); });

document.addEventListener('click', function(e){
  const el = e.target && e.target.closest ? e.target : null; if (!el) return;
  /* بعد اختيار المقاس (يعالجه الكود الأصلي): نزيل الخطأ ونحدّث الشريط */
  const sz = el.closest('.pp [data-act=size]');
  if (sz){ const pp = PMAP[route.slice(2)]; if (pp){ L13.err = ''; L13.added = ''; const z = $('#szs'); if (z) z.classList.remove('err'); l13Paint(pp); } return; }
  const t = el.closest('[data-l13]'); if (!t) return;
  const a = t.dataset.l13, p = PMAP[t.dataset.id] || PMAP[route.slice(2)];
  if (a === 'thumb'){ const g = $('#gal'); if (g) carGo(g, +t.dataset.i, true); l13Idx(+t.dataset.i); return; }
  if (a === 'zoom'){ l13Zoom(t.currentSrc || t.src, t.alt); return; }
  if (a === 'zin'){
    const z = document.getElementById('ppZoom'), s = z && z.querySelector('.zs'); if (!z) return;
    const r = t.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, on = z.classList.toggle('z2');
    const c = z.querySelector('.zc'); if (c) c.style.display = on ? 'none' : '';
    if (on && s) requestAnimationFrame(function(){ s.scrollLeft = (document.documentElement.dir === 'rtl' ? -(1 - fx) : fx) * (s.scrollWidth - s.clientWidth); s.scrollTop = fy * (s.scrollHeight - s.clientHeight); });
    return;
  }
  if (a === 'zclose'){ l13ZoomClose(); return; }
  if (a === 'tocart'){ go('cart'); return; }
  if (!p) return;
  if (a === 'add'){
    const s = S.sel[p.id] || (S.sel[p.id] = {ci:0, sz:'', q:1});
    if (p.sizes && !s.sz){
      L13.err = p.id;
      const z = $('#szs'); if (z){ z.classList.add('err'); z.classList.remove('shake'); void z.offsetWidth; z.classList.add('shake'); z.scrollIntoView({block:'center', behavior:'smooth'}); }
      l13Paint(p); return;
    }
    if (!addToCart(p.id, s.ci, s.sz, 1)) return;
    L13.added = p.id; L13.err = ''; l13Paint(p); return;
  }
  if (a === 'share'){
    const url = SITE + '/p/' + (p.pub || p.id);
    if (navigator.share) navigator.share({title:pN(p), text:pN(p), url:url}).catch(function(){});
    else sheetShare(p);
    return;
  }
  if (a === 'wa'){
    const s = S.sel[p.id] || {ci:0, sz:''}, v = varText(p, s.ci, s.sz), num = custWa(); if (!num) return;
    const msg = L('مرحباً، أريد أن أطلب هذه القطعة:', 'Hello, I would like to order this item:') + '\n' + pN(p) + (v ? '\n' + v : '') + (p.pub ? '\n' + L('رمز المنتج', 'Product code') + ': ' + p.pub : '') + '\n' + SITE + '/p/' + (p.pub || p.id);
    window.open(waLink(num, msg), '_blank', 'noopener'); return;
  }
  if (a === 'ask'){
    const f = $('#qaForm'); if (!f) return;
    f.hidden = false; t.setAttribute('aria-expanded', 'true'); t.hidden = true;
    const i = $('#qaIn'); if (i) try { i.focus(); } catch (x) {}
    return;
  }
});

/* الترويسة الصغيرة تعود عند الصعود بعد تجاوز الصورة (البندان 48 و70)، والصورة تتحرك أبطأ من المحتوى (البند 71) */
let l13Raf = 0;
const l13Still = (function(){ try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
view.addEventListener('scroll', function(){
  if (l13Raf) return;
  l13Raf = requestAnimationFrame(function(){
    l13Raf = 0;
    const y = view.scrollTop, up = y < L13.y - 4, down = y > L13.y + 4;
    /* زر «اسأل شيخ الكار» يصغر إلى أيقونة بعد أول نزول حتى لا يغطي الكروت (البند 56) */
    const fab = bottom.querySelector('.shkfab'); if (fab) fab.classList.toggle('mini', y > 60);
    /* ترويسة الصفحات الداخلية: تختفي مع النزول وتعود مع أول صعود (البند 48) */
    const tp = view.querySelector(':scope > .top'); if (tp){ if (y < 70 || up) tp.classList.remove('l13hid'); else if (down) tp.classList.add('l13hid'); }
    const m = document.getElementById('ppMini');
    if (!m){ if (up || down) L13.y = y; return; }
    const g = view.querySelector('.pp .gal'), gh = g ? g.offsetHeight : 0;
    if (y < gh - 56) m.classList.remove('on'); else if (up) m.classList.add('on'); else if (down) m.classList.remove('on');
    if (up || down) L13.y = y;
    const s = g && g.querySelector('.snap');
    if (s && !l13Still && window.innerWidth < 1000) s.style.transform = y > 0 && y < gh ? 'translate3d(0,' + (y * 0.3).toFixed(1) + 'px,0) scale(' + (1 - Math.min(1, y / gh) * 0.1).toFixed(3) + ')' : '';
  });
}, {passive:true});

Object.assign(EN, {
  'مفحوص':'Inspected', 'توصيل لباب البيت':'Delivered to your door', 'نوصل لكل سوريا':'We deliver all over Syria',
  'لم تختر بعد':'not chosen yet', 'اختر المقاس':'choose a size', 'بلا مقاس':'no size chosen',
  'اختر المقاس أولاً، ثم أضف القطعة إلى السلة':'Choose a size first, then add the item to your cart',
  'المقاس المشطوب نفد.':'A crossed-out size is sold out.',
  'المقاس غير مناسب؟ نبدّله خلال 3 أيام، وأجرة شحن التبديل عليك.':'Wrong size? We exchange it within 3 days; you pay the exchange shipping.',
  'المقاس غير مناسب أو لم تعجبك القطعة:':'Wrong size or you do not like it:', 'نبدّلها خلال 3 أيام من يوم التسليم، وأجرة شحن التبديل عليك.':'we exchange it within 3 days of delivery; you pay the exchange shipping.',
  'إرجاع المبلغ:':'Refund:', 'للقطعة المعيبة أو التي وصلتك بالخطأ فقط.':'only for items that are faulty or sent by mistake.', 'إرجاع المبلغ للقطعة المعيبة أو التي وصلت بالخطأ فقط.':'Refunds are only for items that are faulty or sent by mistake.',
  'القطعة السليمة تُستبدل ولا يُعاد مبلغها، وأجرة شحن التبديل عليك.':'An intact item is exchanged, not refunded, and you pay the exchange shipping.', 'أجرة الشحن على إيبلا شوب، ولك أن تختار الاستبدال أو إرجاع المبلغ.':'Ebla Shop pays the shipping, and you can choose an exchange or a refund.', 'أبقِ القطعة نظيفة وفي تغليفها. أجرة شحن التبديل عليك.':'Keep the item clean and in its packaging. You pay the exchange shipping.',
  'تفضّل الطلب على واتساب؟':'Prefer to order on WhatsApp?', 'أرسل لنا القطعة برسالة، ونسجّل الطلب عنك':'Send us the item in a message and we place the order for you', 'اطلب':'Order',
  'مفحوصة ومختومة قبل التغليف. وإذا وصلت معيبة، نبدّلها أو نرجّع مالك والتكلفة علينا.':'Inspected and stamped before packing. If it arrives faulty, we replace it or refund you at our cost.',
  'التقييمات':'Reviews', 'لا تقييمات بعد. يظهر هنا رأي أول من يستلم هذه القطعة.':'No reviews yet. The first buyer\'s opinion will appear here.',
  'اسأل عن هذا المنتج':'Ask about this product', 'اكتب سؤالك هنا':'Type your question here', 'أرسل':'Send',
  'أُضيفت إلى السلة':'Added to cart', 'أكمل الطلب':'Continue to cart', 'قطعة واحدة':'1 item', 'قطعتان':'2 items',
  'نخبرك حين تعود':'We will tell you when it is back', 'أعلمني عند توفرها':'Notify me when available',
  'اختر عدد النجوم أولاً':'Choose a star rating first', 'اضغط على الصورة للتكبير':'Tap the image to zoom', 'خصم':'Save', 'مقاس':'Size', 'الصورة':'Image', 'رمز المنتج':'Product code', 'المواصفات':'Specifications', 'الوصف':'Description'
});
