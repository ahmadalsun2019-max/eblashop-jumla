/* ===== إيبلا شوب · دفعة تصليحات كانون الأول 2026 =====
   روابط المنتج والطلب، المنتج غير المتوفر، إخفاء وحذف المنتج، ألوان المنتج، الكاميرا لكل أزرار الصور،
   قص الخلفية بنموذج الخادم مع تعديل يدوي للصورة، قرار طلبات الإرجاع، وعمولة كل مورد. */

/* ---------- 1) رابط المنتج ‎/p/<رمز>‎ ورابط الطلب ‎/o/<رقم>‎ يفتحان الصفحة نفسها داخل التطبيق ---------- */
(function(){
  try {
    const m = /^\/(p|o)\/([A-Za-z0-9-]{1,40})\/?$/.exec(location.pathname);
    if (m) history.replaceState(null, '', '/#' + (m[1] === 'p' ? 'pp-' : 'o-') + m[2]);
  } catch (e) {}
})();
function srvLoading(){ return SERVER && typeof API !== 'undefined' && !API.ready; }
function vWait(){
  return {html:tb('إيبلا شوب') + '<div class="empty"><span class="big"><span class="spin"></span></span><h3>لحظة واحدة…</h3></div>', bottom:nav('home')};
}
function vGone(){
  const h = tb('المنتج غير متوفر')
    + '<div class="empty"><span class="big">' + ic('box', 46) + '</span><h3>هذا المنتج غير متوفر حاليًا</h3><p>ربما نفدت كميته أو أُزيل من المتجر. تصفّح باقي المنتجات، أو صوّر ما تريد ونحضره لك.</p>'
    + '<a class="btn sm" href="#' + (PRODUCTS.length ? 'all' : 'home') + '">' + ic('grid', 20) + 'كل المنتجات</a>'
    + '<a class="btn sm line" href="#request" style="margin-top:4px">' + ic('cam', 20) + 'اطلبه منا بصورة</a></div>';
  return {html:h, bottom:nav('home')};
}
function teamUser(){ return SERVER && typeof isStaff === 'function' && isStaff(); }
resolve = (function(prev){
  return function(h){
    if (h.indexOf('pp-') === 0){
      const code = h.slice(3), lc = code.toLowerCase();
      const p = PRODUCTS.find(function(x){ return String(x.pub || '').toLowerCase() === lc || x.id === code; });
      if (p) return vProduct(p);
      return srvLoading() ? vWait() : vGone();
    }
    if (h.indexOf('p-') === 0){
      const p = PMAP[h.slice(2)];
      if (!p) return srvLoading() ? vWait() : vGone();
      if ((p.hid || p.gone) && !teamUser()) return vGone();
    }
    if (SERVER && h.indexOf('o-') === 0){
      const no = h.slice(2), o = findOrder(no);
      if (!o && srvLoading()) return vWait();
      /* الفريق يمسح رمز QR على الفاتورة فيفتح الطلب في لوحة الإدارة */
      if (o && !o.mine && teamUser()){ setTimeout(function(){ location.replace('#ao-' + no); }, 0); return vWait(); }
    }
    return prev(h);
  };
})(resolve);

/* ---------- 2) المنتج المخفي والمحذوف ---------- */
function fixHidden(){
  Object.keys(PMAP).forEach(function(id){
    const p = PMAP[id]; if (!p.custom) return;
    const i = PRODUCTS.indexOf(p), h = HIDDEN.indexOf(p), hide = !!(p.hid || p.gone);
    if (hide){ if (i > -1) PRODUCTS.splice(i, 1); if (h < 0) HIDDEN.push(p); }
    else { if (h > -1) HIDDEN.splice(h, 1); if (i < 0) PRODUCTS.push(p); }
  });
  for (let h = HIDDEN.length - 1; h >= 0; h--) if (PMAP[HIDDEN[h].id] !== HIDDEN[h]) HIDDEN.splice(h, 1);
  /* ما أُخفي أو حُذف يخرج من السلة حتى لا يُرفض الطلب عند التأكيد */
  if (Array.isArray(S.cart) && !teamUser()){
    const n = S.cart.length;
    S.cart = S.cart.filter(function(x){ const p = PMAP[x.id]; return !p || !(p.hid || p.gone); });
    if (S.cart.length !== n) try { save(K + 'cart', S.cart); } catch (e) {}
  }
}
if (typeof applyDocs === 'function') applyDocs = (function(prev){ return function(docs, full){ const r = prev(docs, full); try { fixHidden(); } catch (e) { console.error(e); } return r; }; })(applyDocs);

function apVisCard(id){
  const p = PMAP[id]; if (!p || !p.custom) return '';
  return '<div class="fsec card" id="ap-vis"><h3>' + ic('eye', 20) + 'الظهور في المتجر</h3>'
    + '<p style="font-size:14px;margin-bottom:10px">' + (p.hid ? 'هذا المنتج <b>مخفي</b> الآن: لا يراه الزبائن ولا يُطلب.' : 'المنتج ظاهر للزبائن. «نفد» يُبقيه ظاهرًا بلا طلب، و«إخفاء» يزيله من المتجر مؤقتًا.') + '</p>'
    + '<div class="acctbtns"><button type="button" class="btn sm line" data-f12="apHide" data-id="' + id + '">' + ic('eye', 18) + (p.hid ? 'أظهره للزبائن' : 'أخفِه عن الزبائن') + '</button>'
    + '<button type="button" class="btn sm line" style="color:var(--red)" data-f12="apDelAsk" data-id="' + id + '">' + ic('trash', 18) + 'احذف المنتج</button></div></div>';
}

/* ---------- 3) ألوان المنتج: لكل لون اسم ودرجة وصورة من صور المنتج ---------- */
function apImgsNow(A){ return [A.img].concat(A.more || []).filter(Boolean); }
function apColorsInit(A){
  if (A.colors !== undefined) return;
  const p = A.id === 'new' ? null : PMAP[A.id], imgs = apImgsNow(A);
  A.colors = p && p.custom && Array.isArray(p.colors) ? p.colors.map(function(c){ return {n:c[0] || '', hex:c[1] || '#cccccc', i:Math.max(0, imgs.indexOf(c[2]))}; }) : [];
}
function apColorsHtml(A){
  if (A.id !== 'new' && !(PMAP[A.id] && PMAP[A.id].custom)) return '';
  apColorsInit(A);
  const imgs = apImgsNow(A);
  return '<div class="fld" id="ap-colors"><label>الألوان <span class="muted" style="font-weight:600">(اختياري)</span></label>'
    + A.colors.map(function(c, i){
      return '<div class="colrow"><input type="color" data-colhex="' + i + '" value="' + esc(/^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : '#cccccc') + '" aria-label="درجة اللون ' + (i + 1) + '">'
        + '<input type="text" data-coln="' + i + '" value="' + esc(c.n) + '" placeholder="اسم اللون" maxlength="30" aria-label="اسم اللون ' + (i + 1) + '">'
        + '<select data-coli="' + i + '" aria-label="صورة اللون ' + (i + 1) + '">' + (imgs.length ? imgs : ['']).map(function(s, j){ return '<option value="' + j + '"' + (j === Math.min(c.i, imgs.length - 1) ? ' selected' : '') + '>صورة ' + (j + 1) + '</option>'; }).join('') + '</select>'
        + '<button type="button" class="ib" data-f12="colDel" data-i="' + i + '" aria-label="حذف اللون ' + (i + 1) + '">' + ic('trash', 18) + '</button></div>';
    }).join('')
    + (A.colors.length < 12 ? '<button type="button" class="btn sm line" data-f12="colAdd" style="margin-top:6px">' + ic('plus', 18, 2.4) + 'أضف لونًا</button>' : '')
    + '<div class="hint">ارفع صورة لكل لون ضمن صور المنتج، ثم اختر لكل لون صورته. الزبون يختار اللون فتظهر له صورته.</div></div>';
}
function apColorsRead(){
  const A = S.ap; if (!A || !Array.isArray(A.colors)) return;
  A.colors.forEach(function(c, i){
    const n = document.querySelector('[data-coln="' + i + '"]'), x = document.querySelector('[data-colhex="' + i + '"]'), s = document.querySelector('[data-coli="' + i + '"]');
    if (n) c.n = n.value; if (x) c.hex = x.value; if (s) c.i = parseInt(s.value, 10) || 0;
  });
}
/* تغليف دوال شاشة المنتج في الإدارة (ألوان المنتج وبطاقة الظهور) انتقل إلى team_tail.js، لأنه يُحمَّل مع كود الإدارة */

/* ---------- 4) الصور: «صوّر بالكاميرا» أو «اختر من المعرض» لكل أزرار الصور على الهاتف ---------- */
(function(){
  let pass = false;
  const touch = function(){ try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) || matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } };
  function chooser(inp){
    const old = document.getElementById('camPick'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'camPick'; d.className = 'campick';
    d.innerHTML = '<div class="campick-dim" data-cam="x"></div><div class="campick-box" role="dialog" aria-label="إضافة صورة">'
      + '<button type="button" class="btn" data-cam="cam">' + ic('cam', 22) + 'صوّر بالكاميرا</button>'
      + '<button type="button" class="btn line" data-cam="gal">' + ic('upload', 22) + 'اختر من المعرض</button>'
      + '<button type="button" class="btn ghost" data-cam="x">إلغاء</button></div>';
    d.addEventListener('click', function(e){
      const b = e.target.closest('[data-cam]'); if (!b) return;
      const v = b.dataset.cam; d.remove(); if (v === 'x') return;
      if (v === 'cam') inp.setAttribute('capture', 'environment'); else inp.removeAttribute('capture');
      pass = true; try { inp.click(); } finally { pass = false; }
    });
    document.body.appendChild(d);
    if (typeof trTree === 'function') trTree(d);
  }
  document.addEventListener('click', function(e){
    const t = e.target;
    if (!t || t.tagName !== 'INPUT' || t.type !== 'file' || pass) return;
    if (!/^image\//.test(t.getAttribute('accept') || '') || !touch()) return;
    e.preventDefault(); e.stopPropagation(); chooser(t);
  }, true);
})();

/* ---------- 5) قص الخلفية بنموذج الخادم، مع بقاء القص البسيط على الجهاز احتياطًا ---------- */
const CUT_N = 320;
function loadImg(src, cb){ const im = new Image(); im.onload = function(){ cb(im); }; im.onerror = function(){ cb(null); }; im.src = src; }
/* يضع المنتج المقصوص على الخلفية الموحّدة مع ظل أرضي. القناع رمادي بحجم CUT_N، و lvl يشدّ الحافة أو يرخيها */
function composeCut(im, mask, lvl){
  const OUT = 800, N = CUT_N, lo = lvl === 1 ? 0.22 : lvl === 2 ? 0.62 : 0.4, hi = lo + 0.22;
  const mc = document.createElement('canvas'); mc.width = N; mc.height = N;
  const mx = mc.getContext('2d'), md = mx.createImageData(N, N);
  let x0 = N, x1 = -1, y0 = N, y1 = -1, on = 0;
  for (let i = 0; i < N * N; i++){
    const v = mask[i] / 255, a = v <= lo ? 0 : v >= hi ? 1 : (v - lo) / (hi - lo);
    md.data[i * 4 + 3] = Math.round(a * 255);
    if (a > 0.5){ const x = i % N, y = (i / N) | 0; on++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const frac = on / (N * N);
  if (x1 <= x0 || y1 <= y0 || frac < 0.02 || frac > 0.97) return null;
  mx.putImageData(md, 0, 0);
  const sc = Math.min(1, 1200 / Math.max(im.width, im.height)), hw = Math.round(im.width * sc), hh = Math.round(im.height * sc);
  const hc = document.createElement('canvas'); hc.width = hw; hc.height = hh;
  const hx = hc.getContext('2d'); hx.drawImage(im, 0, 0, hw, hh);
  hx.globalCompositeOperation = 'destination-in'; hx.imageSmoothingEnabled = true; try { hx.imageSmoothingQuality = 'high'; } catch (e) {}
  hx.drawImage(mc, 0, 0, hw, hh);
  const fx = hw / N, fy = hh / N, pad = 2, bx = Math.max(0, (x0 - pad) * fx), by = Math.max(0, (y0 - pad) * fy), bw = Math.min(hw - bx, (x1 - x0 + 1 + pad * 2) * fx), bh = Math.min(hh - by, (y1 - y0 + 1 + pad * 2) * fy);
  const o = document.createElement('canvas'); o.width = OUT; o.height = OUT;
  const ox = o.getContext('2d'); ox.fillStyle = '#F3F4F6'; ox.fillRect(0, 0, OUT, OUT);
  const s2 = OUT * 0.76 / Math.max(bw, bh), dw = bw * s2, dh = bh * s2, dx = (OUT - dw) / 2, dy = (OUT - dh) / 2;
  ox.save(); ox.translate(OUT / 2, dy + dh * 0.985); ox.scale(1, 0.13);
  const sg = ox.createRadialGradient(0, 0, 0, 0, 0, dw * 0.46);
  sg.addColorStop(0, 'rgba(17,24,39,.22)'); sg.addColorStop(1, 'rgba(17,24,39,0)');
  ox.fillStyle = sg; ox.beginPath(); ox.arc(0, 0, dw * 0.46, 0, Math.PI * 2); ox.fill(); ox.restore();
  try { ox.filter = 'brightness(1.03) contrast(1.04)'; } catch (e) {}
  ox.drawImage(hc, bx, by, bw, bh, dx, dy, dw, dh);
  return o.toDataURL('image/jpeg', 0.88);
}
function b64Bytes(u8){ let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
/* cb(dataUrl, ok, how): how = 'srv' نموذج الخادم، 'dev' القص البسيط على الجهاز */
function smartCut(src, lvl, cb){
  const local = function(){ processImage(src, function(d, cut){ cb(d, cut, 'dev'); }); };
  if (!SERVER) return local();
  loadImg(src, function(im){
    if (!im) return local();
    try {
      const N = CUT_N, c = document.createElement('canvas'); c.width = N; c.height = N;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); x.drawImage(im, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N).data, rgb = new Uint8Array(N * N * 3);
      for (let i = 0, j = 0; i < d.length; i += 4){ rgb[j++] = d[i]; rgb[j++] = d[i + 1]; rgb[j++] = d[i + 2]; }
      apiCall('POST', '/api/img/cutout', {rgb:b64Bytes(rgb)}).then(function(r){
        const bin = atob(r.mask || ''), m = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) m[i] = bin.charCodeAt(i);
        const out = m.length === N * N ? composeCut(im, m, lvl || 0) : null;
        if (out) cb(out, true, 'srv'); else local();
      }, local);
    } catch (e) { local(); }
  });
}
if (SERVER){
  apAI = function(){
    apDraft();
    const A = S.ap; if (!A || S.aiBusy) return;
    if (!A.img){ const b = $('#ap-img'); if (b){ b.classList.add('bad'); b.scrollIntoView({block:'center', behavior:'smooth'}); } toast('ارفع صورة المنتج أولًا'); return; }
    /* نحتفظ بالصورة قبل المعالجة: كل محاولة جديدة تبدأ من الأصل لا من الناتج السابق */
    if (!A.proc || !A.orig) A.orig = A.img;
    A.cutTry = A.proc ? ((A.cutTry || 0) + 1) % 3 : 0;
    A.ai = {s1:'run', s2:A.ai ? A.ai.s2 : ''}; S.aiBusy = 1; refresh();
    imgAsData(A.orig, function(src){
      if (!src){ S.aiBusy = false; A.ai.s1 = ''; refresh(); toast('تعذّرت قراءة الصورة'); return; }
      smartCut(src, A.cutTry, function(d, cut, how){
        S.aiBusy = false; if (S.ap !== A) return;
        A.img = d; A.cut = cut; A.proc = true; A.imgNew = true; A.cutHow = how; A.ai.s1 = 'done';
        if (route.indexOf('ap-') === 0) refresh();
        toast(cut ? 'قُصّت الخلفية ووُضع المنتج على الخلفية الموحّدة' : 'تعذّر عزل المنتج عن الخلفية، فوُضعت الصورة كما هي. جرّب مرة أخرى أو عدّلها يدويًا');
      });
    });
  };
  srvAiBlock = function(A){
    const own = role() === 'owner', done = A.ai.s1 === 'done' && A.proc;
    return '<div class="aipipe">' + aiStep(1, A.ai.s1, 'تحسين الصورة', 'خادم إيبلا شوب', done ? (A.cut ? 'قُصّت الخلفية ووُضع المنتج الأصلي على الخلفية الموحّدة مع ظل أرضي، دون إعادة رسمه' : 'تعذّر عزل المنتج عن الخلفية، فوُضعت الصورة كما هي على الخلفية الموحّدة') : 'يقص الخلفية ويضع المنتج على الخلفية الموحّدة، دون إعادة رسمه أو تغيير لونه')
      + (own ? aiStep(2, A.ai.s2, 'كتابة التفاصيل', 'تلقائي', A.ai.s2 === 'done' ? 'كُتبت التفاصيل. راجعها وعدّلها قبل الحفظ' : 'الاسم والوصف والمواصفات وكلمات البحث والقسم، بالعربية والإنجليزية') : '') + '</div>'
      + '<button type="button" class="aibtn" data-act="apAI"' + (S.aiBusy || !A.img ? ' disabled' : '') + '>' + ic('scissors', 20) + (S.aiBusy === 1 ? 'يحسّن الصورة…' : done ? 'جرّب قص الخلفية مرة أخرى' : 'حسّن الصورة (قص الخلفية)') + '</button>'
      + '<div class="acctbtns" style="margin-top:8px"><button type="button" class="btn sm line" data-f12="imgEdit"' + (S.aiBusy || !A.img ? ' disabled' : '') + '>' + ic('scissors', 18) + 'قص وتدوير وإضاءة</button>'
      + (done && A.orig ? '<button type="button" class="btn sm line" data-f12="imgOrig">' + ic('refresh', 18) + 'ارجع للصورة الأصلية</button>' : '') + '</div>'
      + (own ? '<button type="button" class="aibtn" style="margin-top:8px" data-act="apAIText"' + (S.aiBusy || !A.img ? ' disabled' : '') + '>' + ic('doc', 20) + (S.aiBusy === 2 ? 'تُكتب التفاصيل…' : A.ai.s2 === 'done' ? 'أعد كتابة التفاصيل' : 'اكتب التفاصيل تلقائيًا') + '</button>'
        + '<p class="muted" style="font-size:12.5px;margin-top:6px;text-align:center">كتابة التفاصيل لصاحب المتجر، وغير متاحة من داخل سوريا. راجع ما يُكتب قبل النشر.</p></div>'
        : '<p class="muted" style="font-size:12.5px;margin-top:6px;text-align:center">اكتب الاسم والوصف بنفسك.</p></div>');
  };
}

/* ---------- 6) تعديل الصورة يدويًا: تدوير، تقريب وقص مربّع بالسحب، إضاءة ---------- */
const IMGED = {im:null, rot:0, zoom:1, px:0, py:0, bri:1, drag:null};
function imgEdDraw(cv, size){
  const E = IMGED, im = E.im; if (!im || !cv) return;
  const S2 = size || cv.width, x = cv.getContext('2d');
  cv.width = S2; cv.height = S2;
  x.fillStyle = '#F3F4F6'; x.fillRect(0, 0, S2, S2);
  const turned = E.rot % 180 !== 0, iw = turned ? im.height : im.width, ih = turned ? im.width : im.height;
  const s = Math.min(S2 / iw, S2 / ih) * E.zoom, dw = iw * s, dh = ih * s;
  const maxX = Math.max(0, (dw - S2) / 2), maxY = Math.max(0, (dh - S2) / 2);
  E.px = Math.max(-1, Math.min(1, E.px)); E.py = Math.max(-1, Math.min(1, E.py));
  x.save(); x.translate(S2 / 2 + E.px * maxX, S2 / 2 + E.py * maxY); x.rotate(E.rot * Math.PI / 180);
  try { x.filter = 'brightness(' + E.bri + ')'; } catch (e) {}
  x.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s);
  x.restore();
}
function imgEdOpen(){
  const A = S.ap; if (!A || !A.img) return;
  apDraft();
  imgAsData(A.img, function(src){
    if (!src){ toast('تعذّرت قراءة الصورة'); return; }
    loadImg(src, function(im){
      if (!im){ toast('تعذّرت قراءة الصورة'); return; }
      Object.assign(IMGED, {im:im, rot:0, zoom:1, px:0, py:0, bri:1, drag:null});
      const old = document.getElementById('imgEd'); if (old) old.remove();
      const d = document.createElement('div'); d.id = 'imgEd'; d.className = 'imged';
      d.innerHTML = '<div class="imged-box" role="dialog" aria-label="تعديل الصورة"><h3>تعديل الصورة</h3>'
        + '<canvas id="imgEdCv" width="640" height="640" aria-label="معاينة الصورة"></canvas>'
        + '<p class="muted" style="font-size:12.5px;text-align:center;margin:6px 0">اسحب الصورة لتحريكها داخل الإطار المربّع</p>'
        + '<div class="imged-row"><label for="imgEdZ">' + ic('scissors', 18) + 'تقريب وقص</label><input id="imgEdZ" type="range" min="1" max="3" step="0.02" value="1"></div>'
        + '<div class="imged-row"><label for="imgEdB">' + ic('bulb', 18) + 'الإضاءة</label><input id="imgEdB" type="range" min="0.6" max="1.5" step="0.02" value="1"></div>'
        + '<div class="acctbtns" style="margin-top:8px"><button type="button" class="btn sm line" data-ed="rot">' + ic('refresh', 18) + 'تدوير</button><button type="button" class="btn sm line" data-ed="reset">إعادة ضبط</button></div>'
        + '<div class="acctbtns" style="margin-top:12px"><button type="button" class="btn" data-ed="save">' + ic('check', 20, 2.4) + 'استعمل هذه الصورة</button><button type="button" class="btn ghost" data-ed="x">إلغاء</button></div></div>';
      document.body.appendChild(d);
      if (typeof trTree === 'function') trTree(d);
      const cv = d.querySelector('#imgEdCv'), draw = function(){ imgEdDraw(cv, 640); };
      draw();
      d.querySelector('#imgEdZ').addEventListener('input', function(e){ IMGED.zoom = parseFloat(e.target.value) || 1; draw(); });
      d.querySelector('#imgEdB').addEventListener('input', function(e){ IMGED.bri = parseFloat(e.target.value) || 1; draw(); });
      cv.addEventListener('pointerdown', function(e){ IMGED.drag = {x:e.clientX, y:e.clientY, px:IMGED.px, py:IMGED.py}; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
      cv.addEventListener('pointermove', function(e){
        const g = IMGED.drag; if (!g) return;
        const r = cv.getBoundingClientRect(), k = 2.2 / Math.max(0.2, IMGED.zoom - 0.8);
        IMGED.px = g.px + (e.clientX - g.x) / r.width * k; IMGED.py = g.py + (e.clientY - g.y) / r.height * k; draw();
      });
      const up = function(){ IMGED.drag = null; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      d.addEventListener('click', function(e){
        const b = e.target.closest('[data-ed]'); if (!b) return;
        const v = b.dataset.ed;
        if (v === 'rot'){ IMGED.rot = (IMGED.rot + 90) % 360; draw(); return; }
        if (v === 'reset'){ Object.assign(IMGED, {rot:0, zoom:1, px:0, py:0, bri:1}); d.querySelector('#imgEdZ').value = 1; d.querySelector('#imgEdB').value = 1; draw(); return; }
        if (v === 'save'){
          const o = document.createElement('canvas'); imgEdDraw(o, 1000);
          const A2 = S.ap; if (A2){ if (!A2.orig) A2.orig = A2.img; A2.img = o.toDataURL('image/jpeg', 0.88); A2.imgNew = true; A2.edited = true; }
          d.remove(); refresh(); toast('حُفظ تعديل الصورة'); return;
        }
        d.remove();
      });
    });
  });
}

/* ---------- 7) أزرار هذه الدفعة ---------- */
document.addEventListener('click', function(e){
  const t = e.target.closest ? e.target.closest('[data-f12]') : null; if (!t) return;
  const a = t.dataset.f12;
  if (a === 'retSt'){
    const r = (S.returns || []).find(function(x){ return x.no === t.dataset.no; }); if (!r) return;
    const d = Object.assign({}, r, {st:t.dataset.v}); Object.assign(r, d);
    if (typeof syncDocs === 'function') syncDocs([{coll:'returns', id:r.no, data:d}]);
    refresh(); toast(t.dataset.v === 'ok' ? 'تمت الموافقة، ووصل الزبون إشعار' : t.dataset.v === 'rej' ? 'رُفض الطلب، ووصل الزبون إشعار' : 'سُجّل إنجاز الإرجاع'); return;
  }
  if (a === 'apHide'){
    const p = PMAP[t.dataset.id]; if (!p) return;
    apDraft(); p.hid = !p.hid; if (!p.hid) p.gone = false;
    fixHidden(); persist(); refresh(); toast(p.hid ? 'أُخفي المنتج عن الزبائن' : 'عاد المنتج ظاهرًا للزبائن'); return;
  }
  if (a === 'apDelAsk'){
    const p = PMAP[t.dataset.id]; if (!p) return;
    openSheet('حذف المنتج', '<p style="font-size:15px;margin-bottom:14px">سيُحذف «' + esc(p.n) + '» من المتجر ومن قائمة منتجاتك. الطلبات القديمة التي تحتويه تبقى سليمة. لا يمكن التراجع من التطبيق.</p>'
      + '<div class="acctbtns"><button type="button" class="btn" style="background:var(--red);color:#fff" data-f12="apDel" data-id="' + esc(p.id) + '">' + ic('trash', 18) + 'نعم، احذفه</button><button type="button" class="btn ghost" data-act="closeSheet">تراجع</button></div>');
    return;
  }
  if (a === 'apDel'){
    const p = PMAP[t.dataset.id]; if (!p) return;
    p.hid = true; p.gone = true; S.ap = null;
    fixHidden(); persist(); closeSheet(true);
    pendingFn = function(){ toast('حُذف المنتج'); }; go('admin-products'); return;
  }
  if (a === 'colAdd' || a === 'colDel'){
    const A = S.ap; if (!A) return;
    apDraft(); if (!Array.isArray(A.colors)) A.colors = [];
    if (a === 'colAdd') A.colors.push({n:'', hex:'#cccccc', i:Math.min(A.colors.length, Math.max(0, apImgsNow(A).length - 1))});
    else A.colors.splice(parseInt(t.dataset.i, 10) || 0, 1);
    refresh(); return;
  }
  if (a === 'imgEdit'){ imgEdOpen(); return; }
  if (a === 'imgOrig'){
    const A = S.ap; if (!A || !A.orig) return;
    apDraft(); A.img = A.orig; A.proc = false; A.cut = false; A.edited = false; A.ai.s1 = ''; A.imgNew = true; refresh(); toast('عادت الصورة الأصلية'); return;
  }
});
/* عمولة المورد من الإعدادات */
document.addEventListener('change', function(e){
  const t = e.target; if (!t || !t.dataset || t.dataset.supcomm === undefined) return;
  const k = t.dataset.supcomm, v = parseFloat(t.value);
  if (!(v >= 0 && v <= 90)){ toast('العمولة بين 0 و90 بالمئة'); t.value = commPct(k); return; }
  S.set.supComm = Object.assign({}, S.set.supComm || {});
  S.set.supComm[k] = Math.round(v * 10) / 10;
  persist(); toast('حُفظت عمولة ' + (SUPS[k] || k) + ': ' + S.set.supComm[k] + '%');
});

/* ---------- 8) ترجمة نصوص هذه الدفعة ---------- */
Object.assign(EN, {
  "المنتج غير متوفر": "Product unavailable",
  "هذا المنتج غير متوفر حاليًا": "This product is currently unavailable",
  "ربما نفدت كميته أو أُزيل من المتجر. تصفّح باقي المنتجات، أو صوّر ما تريد ونحضره لك.": "It may be sold out or removed from the store. Browse the other products, or send us a photo of what you want and we will get it for you.",
  "كل المنتجات": "All products",
  "اطلبه منا بصورة": "Request it with a photo",
  "لحظة واحدة…": "One moment…",
  "صوّر بالكاميرا": "Take a photo",
  "اختر من المعرض": "Choose from gallery",
  "إلغاء": "Cancel",
  "تدفع للمندوب عند استلام طلبك": "You pay the courier when you receive your order",
  "تعطي المندوب رمز الاستلام الذي يظهر في صفحة طلبك.": "Give the courier the pickup code shown on your order page.",
  "تستلم من المركز برمز الاستلام الذي يظهر في صفحة طلبك.": "Collect from the pickup point with the code shown on your order page.",
  "جديد المتجر": "New in store",
  "منتجات أضفناها حديثًا": "Recently added products",
  "اطبع الفاتورة": "Print the invoice",
  "رمز الاستلام السري": "Secret pickup code",
  "يظهر في صفحة طلبك": "Shown on your order page",
  "بحساب بسيط: رقمك وكلمة سر": "With a simple account: your number and a password",
  "تواصلنا معك": "How we reach you",
  "طلباتك تصل إلى فريقنا مباشرة، ونتواصل معك عبر واتساب.": "Your orders reach our team directly, and we contact you on WhatsApp.",
  "فحصها شيخ الكار… ووصلت لباب الدار": "Checked by Sheikh al-Kar… delivered to your door"
});
_enRe = null;

/* ---------- 9) صفحة المنتج على الشاشة العريضة: الصورة في عمود والتفاصيل في عمود ---------- */
function pCols(){
  const g = view.querySelector('.gal'), i = view.querySelector('.pinfo');
  if (!g || !i || g.parentNode !== view || i.parentNode !== view) return;
  const c = document.createElement('div'), a = document.createElement('div'), b = document.createElement('div');
  c.className = 'pcols'; a.className = 'pcol-a'; b.className = 'pcol-b';
  view.insertBefore(c, g); a.appendChild(g); b.appendChild(i); c.appendChild(a); c.appendChild(b);
}
vProduct = (function(prev){
  return function(p){
    const out = prev(p);
    if (out && out.html){ const a0 = out.after; out.after = function(){ try { pCols(); } catch (e) {} if (a0) a0(); }; }
    return out;
  };
})(vProduct);

Object.assign(EN, {
  "الشحن يُحسب حسب منطقتك عند إتمام الطلب": "Shipping is calculated for your area at checkout",
  "نبّهني إذا نزل السعر": "Notify me if the price drops",
  "تقييمات الزبائن": "Customer reviews",
  "لا توجد تقييمات بعد.": "No reviews yet.",
  "أسئلة وأجوبة": "Questions & answers",
  "سؤالك": "Your question",
  "اسأل": "Ask",
  "مقترح لك": "Suggested for you",
  "ممكن يعجبك": "You may also like",
  "الماركة": "Brand",
  "فلترة": "Filter",
  "الخصوصية والشروط": "Privacy & terms",
  "العرض والإشعارات": "Display & notifications",
  "حجم الخط": "Font size",
  "عادي": "Normal",
  "أكبر": "Larger",
  "كبير جدًا": "Very large",
  "الإصدار": "Version",
  "شوهدت مؤخرًا": "Recently viewed",
  "راسلنا عبر": "Message us on",
  "واتساب": "WhatsApp",
  "الشحن": "Shipping",
  "نقاطي": "My points",
  "تجريبي": "Beta",
  "البحث بالصورة": "Search by photo",
  "الإشعارات تصلك داخل التطبيق في صفحة «الإشعارات»، ونتواصل معك عبر واتساب عند الحاجة.": "Notifications reach you inside the app on the Notifications page, and we contact you on WhatsApp when needed.",
  "عمليات بحث شائعة": "Popular searches"
});
_enRe = null;

Object.assign(EN, {
  "الشحن إلى": "Shipping to",
  "مجاني": "Free",
  "اكتب تقييمك": "Write your review",
  "عناويني المحفوظة": "My saved addresses",
  "البيت": "Home",
  "نقاطي ودعوة الأصدقاء": "My points & invite friends",
  "تسجيل الخروج من كل الأجهزة الأخرى": "Log out of all other devices",
  "تخصمها من طلبك": "off your order",
  "كل عملية شراء فوق": "For every purchase over",
  "دولار اكسب": "USD you earn",
  "نقطة عن كل صديق يسجّل برمزك ويستلم أول طلب.": "points for each friend who signs up with your code and receives a first order.",
  "نقطة تنتهي خلال أسبوع": "points expire within a week",
  "اكسب": "Earn",
  "نقطة": "points",
  "نقاط": "points",
  "كل": "Every",
  "ادعُ أصدقاءك": "Invite your friends",
  "رمزك": "Your code",
  "شارك الدعوة عبر واتساب": "Share the invite on WhatsApp",
  "آخر الحركات": "Recent activity",
  "لا توجد حركات بعد.": "No activity yet.",
  "النتائج تقريبية حسب ألوان القطعة وشكلها العام، وقد لا تكون دقيقة. صوّرها على خلفية فاتحة وبإضاءة جيدة. للنتيجة الأكيدة أرسل الصورة من «اطلبه منا».": "Results are approximate, based on the item's colours and overall shape, and may not be accurate. Shoot it on a light background in good light. For a sure answer, send the photo through \"Request it\".",
  "تجريبي · صوّر قطعة ونبحث عن شبيهها": "Beta · snap an item and we look for a similar one",
  "لكل طلب رمز استلام يظهر للزبون في صفحة طلبه. يكتب المندوب أو الوكيل الرمز لتأكيد التسليم، ويسجّل طريقة تحصيل المبلغ.": "Each order has a pickup code shown to the customer on the order page. The courier or agent enters the code to confirm delivery and records how the amount was collected."
});
_enRe = null;

/* ---------- 10) المنتج المخفي أو المحذوف لا يظهر في قوائم الزبون (المفضلة، شوهدت مؤخرًا…) ---------- */
function shownOnly(items){ return teamUser() ? items : (items || []).filter(function(p){ return p && !(p.hid || p.gone); }); }
grid = (function(prev){ return function(items){ return prev(shownOnly(items)); }; })(grid);
row = (function(prev){ return function(id, items){ return prev(id, shownOnly(items)); }; })(row);

