/* ================= إيبلا شوب جملة: لوحة الإدارة (تُحمَّل مع js/team) ================= */

/* ---------- نموذج المنتج: سعر التصدير، وحدة البيع، عدد القطع، أقل كمية ---------- */
apState = (function(prev){
  return function(id){
    const fresh = !(S.ap && S.ap.id === id), A = prev(id);
    if (fresh && A){
      const p = id === 'new' ? null : PMAP[id];
      A.cur = 'usd';
      if (p && p.ps && !p.p) A.price = String(Math.round(p.ps) / 100);
      A.pe = p && p.pe ? String(p.pe) : ''; A.unit = (p && p.unit) || ''; A.upc = p && p.upc ? String(p.upc) : ''; A.moq = p && p.moq ? String(p.moq) : '';
    }
    return A;
  };
})(apState);
apExtraHtml = (function(prev){
  return function(A){
    const units = ['سيرية', 'دزينة', 'كرتونة', 'طقم', 'قطعة', 'كيلو'];
    return '<div class="fsec card jm-ap"><h3>' + ic('box', 20) + 'الجملة</h3>'
      + '<div class="fld"><label for="apPe">سعر التصدير بالدولار <small>(لتجار خارج سوريا. إن تُرك فارغًا يرون السعر المحلي)</small></label><input id="apPe" type="text" inputmode="decimal" dir="ltr" value="' + esc(A.pe || '') + '" placeholder="0"></div>'
      + '<div class="fld"><label for="apUnit">وحدة البيع <small>(السعر فوق هو سعر الوحدة)</small></label><input id="apUnit" type="text" value="' + esc(A.unit || '') + '" placeholder="سيرية، دزينة، كرتونة…"><div class="qz">' + units.map(function(u){ return '<button type="button" class="chip" data-jma="unit" data-v="' + u + '">' + u + '</button>'; }).join('') + '</div></div>'
      + '<div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label for="apUpc">عدد القطع في الوحدة</label><input id="apUpc" type="text" inputmode="numeric" dir="ltr" value="' + esc(A.upc || '') + '" placeholder="6"></div>'
      + '<div class="fld" style="flex:1"><label for="apMoq">أقل كمية للطلب <small>(وحدات)</small></label><input id="apMoq" type="text" inputmode="numeric" dir="ltr" value="' + esc(A.moq || '') + '" placeholder="1"></div></div>'
      + '<p class="muted" style="font-size:12.5px">الأسعار لا يراها إلا التاجر المعتمد: المحلي يرى السعر المحلي، والتصدير يرى سعر التصدير.</p></div>'
      + prev(A);
  };
})(apExtraHtml);
apDraft = (function(prev){
  return function(){
    prev();
    const A = S.ap; if (!A) return;
    const v = function(id){ const e = $('#' + id); return e ? e.value.trim() : null; };
    ['pe', 'unit', 'upc', 'moq'].forEach(function(k){ const x = v('ap' + k.charAt(0).toUpperCase() + k.slice(1)); if (x !== null) A[k] = x; });
    A.cur = 'usd';
  };
})(apDraft);
apExtra = (function(prev){
  return function(){
    const o = prev() || {}, A = S.ap || {};
    o.pe = num(A.pe); o.unit = String(A.unit || '').trim().slice(0, 30); o.upc = parseInt(A.upc, 10) || 0; o.moq = Math.max(1, parseInt(A.moq, 10) || 1);
    return o;
  };
})(apExtra);
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-jma]'); if (!t) return;
  if (t.dataset.jma === 'unit'){ const i = $('#apUnit'); if (i) i.value = t.dataset.v; if (S.ap) S.ap.unit = t.dataset.v; }
});

/* ---------- التجار: موافقة، رفض، إيقاف، ونوع الحساب ---------- */
const JM_ST = {pending:['قيد المراجعة', 'bd-acc'], ok:['معتمد', 'bd-grn'], rej:['مرفوض', 'bd-p'], stop:['موقوف', 'bd-p']};
vACusts = function(){
  if (!S.custs){ S.custs = []; apiCall('GET', '/api/custs').then(function(r){ S.custs = r.custs; refresh(); }).catch(function(e){ toast(e.message); }); }
  const pend = S.custs.filter(function(c){ return c.tr && c.tr.st === 'pending'; }).length;
  const row = function(c){
    const st = JM_ST[c.tr.st] || JM_ST.pending, ex = c.tr.kind === 'export';
    const b = function(act, l, cls){ return '<button type="button" class="btn sm ' + (cls || 'line') + '" data-jmt="' + act + '" data-ph="' + esc(c.phone) + '">' + l + '</button>'; };
    return '<div class="jm-tr card"><div class="h"><b>' + esc(c.shop || c.name) + '</b><span class="badge ' + st[1] + '">' + st[0] + '</span><span class="badge">' + (ex ? 'تصدير' : 'محلي') + '</span></div>'
      + '<small>' + esc(c.name) + ' · <span dir="ltr">' + esc(c.phone) + '</span></small>'
      + '<small>' + esc([c.act, c.city, c.country || 'داخل سوريا'].filter(Boolean).join(' · ')) + '</small>'
      + '<div class="acts">' + (c.tr.st !== 'ok' ? b('ok-local', 'موافقة: محلي', ex ? 'line' : '') + b('ok-export', 'موافقة: تصدير', ex ? '' : 'line') : b(ex ? 'ok-local' : 'ok-export', ex ? 'حوّله لمحلي' : 'حوّله لتصدير'))
      + (c.tr.st === 'ok' ? b('stop', 'إيقاف') : c.tr.st === 'pending' ? b('rej', 'رفض') : '')
      + '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + waLink(c.phone, 'مرحبًا ' + c.name + '، معك إيبلا شوب جملة بخصوص حساب «' + (c.shop || '') + '».') + '">' + ic('wa', 16) + '</a>'
      + (role() === 'owner' ? b('reset', 'كلمة سر مؤقتة', 'ghost') : '') + '</div></div>';
  };
  const h = tb('التجار', {sub:nq(S.custs.length, ['تاجر واحد', 'تاجران', 'تجار', 'تاجرًا']) + (pend ? ' · ' + pend + ' بانتظار الموافقة' : '')})
    + '<div class="hint2">' + ic('info', 18) + '<span>التاجر لا يرى أي سعر قبل موافقتك. «محلي» يرى السعر المحلي، و«تصدير» يرى سعر التصدير. يصله إشعار عند الموافقة.</span></div>'
    + (S.custs.length ? S.custs.map(row).join('') : '<p class="muted" style="padding:16px">لا يوجد تجار مسجّلون بعد.</p>') + '<div style="height:20px"></div>';
  return {html:h, bottom:admNav('admin-custs'), adm:true};
};
screenEl.addEventListener('click', function(e){
  const t = e.target.closest('[data-jmt]'); if (!t) return;
  const a = t.dataset.jmt, ph = t.dataset.ph;
  if (a === 'reset'){ const x = document.createElement('button'); x.dataset.act = 'custReset'; x.dataset.ph = ph; x.style.display = 'none'; t.parentNode.appendChild(x); x.click(); x.remove(); return; }
  const body = a === 'ok-local' ? {st:'ok', kind:'local'} : a === 'ok-export' ? {st:'ok', kind:'export'} : {st:a};
  body.phone = ph; t.disabled = true;
  apiCall('POST', '/api/custs/tr', body).then(function(){ toast(a.indexOf('ok') === 0 ? 'تمت الموافقة، وصارت الأسعار ظاهرة له' : a === 'stop' ? 'أُوقف الحساب' : 'رُفض الطلب'); S.custs = null; refresh(); }).catch(function(x){ toast(x.message); t.disabled = false; });
});

/* ---------- المبالغ في ذمة شركة الشحن بالدولار ---------- */
payRecText = function(o){
  const r = o.payRec || {};
  return (PAY_M[r.m] || '') + (r.m === 'cash' && r.amt ? ' · ' + moneyT(Number(r.amt)) : '') + (r.by === 'ship' && r.m === 'cash' ? ' · ' + (r.handed ? 'وصلت حوالة شركة الشحن' : 'بانتظار حوالة شركة الشحن') : '') + (r.short ? ' · <b style="color:var(--red)">ناقص ' + moneyT(r.short) + '</b>' : '');
};
vACash = (function(prev){
  return function(){
    const out = prev();
    if (out && out.html) out.html = out.html.replace(/<b dir="ltr">([\d,]+)<\/b><span>ل\.س<\/span>/g, function(_, n){ return '<b dir="ltr">' + moneyT(Number(n.replace(/,/g, ''))) + '</b><span>دولار</span>'; })
      .replace(/: ([\d,]+) ل\.س/g, function(_, n){ return ': ' + moneyT(Number(n.replace(/,/g, ''))); });
    return out;
  };
})(vACash);
