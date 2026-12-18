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
