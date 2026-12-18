/* ===== v16 (الإصدار 1.6.0، 17 كانون الأول 2026) =====
   القرارات والبنود: أجور الشحن حسب حجم الطرد (109)، الشحن المجاني مطفأ (110)، طريقتا البيع (111)،
   تتبّع الشحنة من API شركة الشحن (112)، مكان مزوّد الذكاء الاصطناعي لشيخ الكار (113)،
   زبائن خارج سوريا، وباقي بنود الشكل (44، 51، 52، 53، 65، 100 إلى 103، 108).
   أغلب التعديل في الملفات الأصلية. هنا أزرار هذه الدفعة والربط مع الخادم والترجمة. */

/* ---- زر المساعدة العائم: عند الضغط يختفي الزر ويظهر مكانه زران (واتساب، شيخ الكار). الضغط خارجهما يعيده ---- */
function helpFabSet(open){
  const m = document.getElementById('fabMenu'), f = document.getElementById('helpFab'); if (!m || !f) return;
  m.hidden = !open; f.hidden = open; f.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', function(e){
  const m = document.getElementById('fabMenu'); if (!m) return;
  if (e.target.closest('[data-v16="fab"]')){ helpFabSet(true); return; }
  if (!m.hidden) helpFabSet(false);
});
/* ---- طريقة البيع في شاشة المنتج ---- */
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-v16]'); if (!t || !screenEl.contains(t)) return;
  const a = t.dataset.v16;
  if (a === 'fab') return;  /* يعالجه مستمع المستند أعلاه */
  if (a === 'reload'){ location.reload(); return; }
  /* حساب اختياري بعد الطلب (البند 58): كلمة سر وتاريخ ميلاد، ويُربط الطلب بالحساب */
  if (a === 'claim'){
    const pw = ($('#clPw') || {}).value || '', dob = ($('#clDob') || {}).value || '', fp = $('#f-clpw'), fd = $('#f-cldob');
    const badPw = pw.length < 6, badDob = SERVER && !/^\d{4}-\d{2}-\d{2}$/.test(dob);
    if (fp) fp.classList.toggle('bad', badPw); if (fd) fd.classList.toggle('bad', badDob);
    if (badPw || badDob) return;
    if (!SERVER){ S.prof.pw = pwHash(S.prof.phone, pw); S.prof.acct = true; S.auth = true; persist(); toast('أُنشئ حسابك'); refresh(); return; }
    t.disabled = true;
    apiCall('POST', '/api/orders/' + encodeURIComponent(t.dataset.no) + '/claim', {pw:pw, dob:dob, ref:(($('#clRef') || {}).value || '').trim()}).then(function(r){
      if (r.token){ API.tok = r.token; save(K + 'tok', r.token); }
      if (r.me) setMe(r.me);
      toast('أُنشئ حسابك'); refresh();
    }).catch(function(err){ t.disabled = false; toast(err.message); });
    return;
  }
  if (a === 'apSm' && S.ap){ apDraft(); const x = S.ap.x = S.ap.x || {}; x.sm = t.dataset.v === 'markup' ? 'markup' : 'comm'; refresh(); return; }
});
/* سعر المورد: يظهر الربح فورًا تحت الخانة */
screenEl.addEventListener('input', function(e){
  const t = e.target; if (!t || t.id !== 'apSc' || !S.ap) return;
  const hint = $('#apScHint'), price = num((($('#apP') || {}).value) || S.ap.price), cost = num(t.value);
  if (!hint) return;
  if (!price || !cost){ hint.textContent = 'ربحنا = سعر البيع ناقص سعر المورد. المورد يقبض سعره كاملًا.'; return; }
  const usd = S.ap.cur === 'syp' ? price / RATE : price, m = usd - cost;
  hint.textContent = m > 0 ? 'ربحنا من القطعة: ' + (Math.round(m * 100) / 100) + '$ (' + Math.round(m / usd * 100) + '% من سعر البيع)' : 'انتبه: سعر المورد أعلى من سعر البيع أو يساويه.';
});
/* عمولة الأصناف من الإعدادات */
screenEl.addEventListener('change', function(e){
  const t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.v16cc !== undefined){
    const k = t.dataset.v16cc, raw = String(t.value).replace(',', '.').trim(), v = parseFloat(raw);
    const m = Object.assign({}, S.set.catComm || {});
    if (raw === '') delete m[k];
    else if (v >= 0 && v <= 90) m[k] = Math.round(v * 10) / 10;
    else { toast('العمولة بين 0 و90 بالمئة'); t.value = m[k] !== undefined ? m[k] : ''; return; }
    S.set.catComm = m; persist(); toast('حُفظ');
    return;
  }
  /* إتمام الطلب: المحافظة من قائمة منسدلة */
  if (t.id === 'coAreaSel'){ saveDraft(); coState().area = t.value; refresh(); return; }
  /* إنشاء حساب: خانة البلد تظهر لمن يقيم خارج سوريا */
  if (t.id === 'cuWhere'){
    const f = $('#cuCountryF'), ph = $('#cuPhone'), out = t.value === 'out';
    if (f) f.hidden = !out;
    if (ph) ph.placeholder = out ? '+49 151 234 5678' : '09xx xxx xxx';
  }
});

/* ---- تتبّع الشحنة: نسأل الخادم عن آخر حالة عند فتح صفحة الطلب (يعمل حين يُضبط API شركة الشحن) ---- */
const TRK16 = {};
vOrder = (function(prev){
  return function(no){
    const out = prev(no), o = findOrder(no);
    if (SERVER && o && o.trk && o.status === 'way' && typeof apiCall === 'function' && Date.now() - (TRK16[no] || 0) > 10 * 60000){
      TRK16[no] = Date.now();
      apiCall('POST', '/api/track/' + encodeURIComponent(no), {}).then(function(r){
        if (r && r.trkSt && r.trkSt !== o.trkSt){ o.trkSt = r.trkSt; if (route === 'o-' + no) refresh(); }
      }).catch(function(){});
    }
    return out;
  };
})(vOrder);

/* ---- شيخ الكار: إن كان مزوّد الذكاء الاصطناعي مضبوطًا على الخادم نسأله، وإلا تبقى الردود الجاهزة ---- */
const AI16 = {on:null};
sendChat = (function(prev){
  return function(text){
    text = (text || '').trim();
    if (!SERVER || AI16.on === false || !text || botBusy || typeof apiCall !== 'function') return prev(text);
    const ask = function(){
      S.chat.push({who:'me', text:text.slice(0, 300)}); botBusy = true;
      const m = $('#msgs'); if (m){ m.innerHTML = chatHtml() + '<div class="bmsg"><span class="shkm">' + shk('stern', 40) + '</span><div class="msg bot typing" aria-label="يكتب الآن"><i></i><i></i><i></i></div></div>'; view.scrollTop = view.scrollHeight; }
      const fallback = function(){
        const lastO = myOrders().find(function(o){ return o.status !== 'cancel'; }) || null, r = botReply(text, {lastOrder:lastO});
        S.chat.push({who:'bot', text:r.text, chips:r.chips, products:r.products.map(function(p){ return p.id; }), link:r.link, pose:r.pose});
      };
      apiCall('POST', '/api/chat', {text:text, hist:S.chat.slice(-7, -1).map(function(x){ return {who:x.who, text:x.text}; })}).then(function(r){
        if (r && r.text) S.chat.push({who:'bot', text:r.text, chips:[], products:[], pose:'smile'}); else { if (r && r.off) AI16.on = false; fallback(); }
      }).catch(fallback).then(function(){
        botBusy = false; persist();
        const m2 = $('#msgs'); if (m2){ m2.innerHTML = chatHtml(); view.scrollTop = view.scrollHeight; }
      });
    };
    if (AI16.on === true) return ask();
    apiCall('GET', '/api/chat').then(function(r){ AI16.on = !!(r && r.on); }).catch(function(){ AI16.on = false; }).then(function(){ if (AI16.on) ask(); else prev(text); });
  };
})(sendChat);

/* ---- الترجمة الإنجليزية لنصوص هذه الدفعة ---- */
/* ترجمة نصوص هذه الدفعة في i18n_en16.js (تُحمَّل مع القاموس الإنجليزي) */
