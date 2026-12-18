/* ===== إيبلا شوب · حساب أجور الشحن (نفس الملف يعمل في التطبيق وعلى الخادم) =====
   الإعدادات: set.ship = {carriers:[{id, n, on, rates:[{a, w0, w1, b, k, x, cod, codP, d}]}], tr:{on, rates:[…]}, rules:[…]}
   كل سطر سعر: منطقة a، ووزن من w0 إلى w1 (0 = بلا حد)، وسعر أساسي b بالدولار، وk لكل كيلو فوق w0،
   وx إضافة للحجم الكبير أو القابل للكسر، وcod مبلغ ثابت وcodP نسبة % للتحصيل عند الباب، وd مدة التوصيل.
   القواعد: min (حد الطلب بالدولار)، sup/cat/prod (منتجات بلا شحن)، carrier (عرض شركة)، coupon (رمز شحن مجاني). */
(function(root){
  'use strict';
  function sypOf(usd, rate){ return Math.round((Number(usd) || 0) * rate / 10) * 10; }
  function today(now){ const d = new Date(now || Date.now()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function ruleOn(r, area, now){
    if (!r || r.off) return false;
    const t = today(now);
    if (r.from && t < r.from) return false;
    if (r.to && t > r.to) return false;
    if (r.areas && r.areas.length && area && r.areas.indexOf(area) < 0) return false;
    return true;
  }
  /* أجور الشحن حسب حجم الطرد، سعر واحد لكل سوريا (قرار 17 كانون الأول 2026، مع شركة EQM):
     s صغير (حتى 40×60×60 سم) · m وسط (ضعف الحجم) · l غسالة وجلاية وما يشبهها · xl براد وما يشبهه · f أثاث بيت.
     أجرة الطلب = أجرة أكبر طرد في السلة. الأسعار بالدولار وتُعدَّل من الإعدادات (set.ship.pk).
     الشحن المجاني (set.ship.free) مبني ومطفأ: صغير فوق 50$ ووسط فوق 100$، والقطعة التي يزيد سعرها على cap لا تُحسب. */
  const PK_ORDER = ['s', 'm', 'l', 'xl', 'f'];
  const PK_DEF = {s:2.5, m:4.5, l:10, xl:15, f:125};
  const FREE_DEF = {on:false, s:50, m:100, cap:50};
  function pkOf(p){ return p && PK_ORDER.indexOf(p.pk) > -1 ? p.pk : 's'; }
  function pkCfg(cfg){ const o = {}; PK_ORDER.forEach(function(k){ const v = Number(cfg && cfg.pk && cfg.pk[k]); o[k] = v > 0 ? v : PK_DEF[k]; }); return o; }
  function freeCfg(cfg){ const f = (cfg && cfg.free) || {}; return {on:f.on === true, s:Number(f.s) > 0 ? Number(f.s) : FREE_DEF.s, m:Number(f.m) > 0 ? Number(f.m) : FREE_DEF.m, cap:Number(f.cap) > 0 ? Number(f.cap) : FREE_DEF.cap}; }
  function biggest(list){ let b = 0; list.forEach(function(it){ b = Math.max(b, PK_ORDER.indexOf(pkOf(it.p))); }); return PK_ORDER[b]; }
  function weightOf(p){ const w = Number(p && p.w); return w > 0 ? w : 0.5; }
  function pickRow(rows, W, area){
    let best = null;
    (rows || []).forEach(function(r){
      if (area !== undefined && r.a !== area) return;
      const w0 = Number(r.w0) || 0, w1 = Number(r.w1) || 0;
      if (W + 1e-9 < w0) return;
      if (w1 > 0 && W > w1 + 1e-9) return;
      if (!best || w0 > (Number(best.w0) || 0)) best = r;
    });
    return best;
  }
  function rowUsd(r, W, flag){
    const extra = Math.max(0, W - (Number(r.w0) || 0));
    return (Number(r.b) || 0) + (Number(r.k) || 0) * Math.ceil(extra - 1e-9) + (flag ? Number(r.x) || 0 : 0);
  }
  /* items: [{p, q}] · ctx: {area, pay, rate, sub, now, coupon} */
  function quote(items, set, ctx){
    const cfg = (set && set.ship) || {}, rate = Number(ctx.rate) > 0 ? Number(ctx.rate) : 115, now = ctx.now || Date.now();
    const rules = (cfg.rules || []).filter(function(r){ return ruleOn(r, ctx.area, now); });
    const freeRule = function(p){ return rules.find(function(r){ return (r.t === 'sup' || r.t === 'cat' || r.t === 'prod') && (Number(r.pct) || 100) >= 100 && (r.ids || []).indexOf(r.t === 'sup' ? p.sup : r.t === 'cat' ? p.cat : p.id) > -1; }); };
    let freeBy = null;
    const loc = [], tr = [];
    items.forEach(function(it){
      if (!it.p) return;
      const fr = freeRule(it.p);
      if (fr){ freeBy = freeBy || fr; return; }
      /* تسعير خاص للشحن من تركيا فقط إذا فُعِّل جدوله. وإلا فالقطعة تُسعَّر بحجم طردها كغيرها */
      (it.p.orig === 'tr' && (cfg.pkOff === true || (cfg.tr && cfg.tr.on)) ? tr : loc).push(it);
    });
    const W = function(list){ return Math.round(list.reduce(function(s, it){ return s + weightOf(it.p) * (it.q || 1); }, 0) * 100) / 100; };
    const flag = function(list){ return list.some(function(it){ return it.p.big || it.p.frag; }); };
    const res = {fee:0, cost:0, carrier:'', cn:'', days:ctx.days || '2-4', by:'', none:false, free:false, tbd:false, rule:null, w:W(loc) + W(tr)};
    /* الزبون خارج سوريا: لا أجرة شحن هنا. نتفق معه على الشحن والدفع عبر واتساب بعد الطلب (قرار 17 كانون الأول 2026) */
    if (ctx.area === 'abroad'){ res.abroad = true; res.days = ''; return res; }
    const carriers = (cfg.carriers || []).filter(function(c){ return c.on !== false; });
    const bySize = cfg.pkOff !== true;
    if (loc.length && bySize){
      const pk = biggest(loc), usd = pkCfg(cfg)[pk];
      const s = sypOf(usd, rate);
      res.fee += s; res.cost += s; res.pk = pk;
      const c0 = carriers[0]; if (c0){ res.carrier = c0.id; res.cn = c0.n || ''; }
      const fc = freeCfg(cfg);
      if (fc.on && s > 0 && (pk === 's' || pk === 'm')){
        const cap = sypOf(fc.cap, rate);
        const elig = loc.reduce(function(t, it){ const u = Number(it.p.ps) > 0 ? Number(it.p.ps) : sypOf(it.p.p, rate); return t + (it.p.nofree || u > cap ? 0 : u * (it.q || 1)); }, 0);
        if (elig >= sypOf(fc[pk], rate)){ res.fee -= s; res.by = 'ebla'; res.rule = {t:'size', v:fc[pk]}; res.sizeFree = true; }
      }
    }
    if (loc.length && !bySize){
      const w = W(loc), fl = flag(loc);
      let best = null;
      carriers.forEach(function(c){
        const r = pickRow(c.rates, w, ctx.area);
        if (!r) return;
        let usd = rowUsd(r, w, fl);
        let s = sypOf(usd, rate);
        if (ctx.pay === 'cod') s += sypOf(Number(r.cod) || 0, rate) + Math.round((ctx.sub || 0) * (Number(r.codP) || 0) / 100 / 10) * 10;
        const full = s;
        const promo = rules.find(function(x){ return x.t === 'carrier' && (x.ids || []).indexOf(c.id) > -1; });
        if (promo) s = Math.round(s * (1 - Math.min(100, Number(promo.pct) || 100) / 100) / 10) * 10;
        if (!best || s < best.s) best = {s:s, full:full, c:c, r:r, promo:promo};
      });
      /* نوصل إلى كل سوريا: محافظة بلا سعر في الجدول لا تُرفض، وتبقى أجرتها «تُؤكَّد» إلى أن يُدخل السعر */
      if (best){
        res.fee += best.s; res.cost += best.full; res.carrier = best.c.id; res.cn = best.c.n || ''; res.days = best.r.d || res.days;
        if (best.promo){ res.by = 'carrier'; res.rule = best.promo; }
      }
    }
    if (tr.length){
      const t = cfg.tr || {};
      const r = pickRow(t.rates, W(tr));
      if (r){ const s = sypOf(rowUsd(r, W(tr), flag(tr)), rate); res.fee += s; res.cost += s; res.days = r.d || '7-12'; res.tr = true; }
    }
    if (freeBy && !res.by){ res.by = freeBy.by || 'sup'; res.rule = freeBy; }
    const min = rules.find(function(x){ return x.t === 'min' && (ctx.sub || 0) >= sypOf(x.v, rate); });
    const cp = ctx.coupon ? rules.find(function(x){ return x.t === 'coupon' && x.code && String(x.code).toUpperCase() === String(ctx.coupon).toUpperCase(); }) : null;
    const zero = min || cp;
    if (zero && res.fee > 0){ res.fee = 0; res.by = 'ebla'; res.rule = zero; }
    if (!loc.length && !tr.length && freeBy) res.fee = 0;
    res.free = res.fee === 0 && (res.cost > 0 || !!freeBy || !!zero);
    if (res.sizeFree && res.fee > 0) res.sizeFree = false;
    /* أجرة صفر بلا عرض شحن مجاني = لم تُحدَّد بعد (جدول الأجور لم يُدخل لهذه المحافظة) */
    res.tbd = res.fee === 0 && !res.free && (loc.length + tr.length) > 0;
    return res;
  }
  /* سطر CSV: المنطقة,من,إلى,الأساسي,لكل كغ,إضافة كبير,تحصيل ثابت,تحصيل %,المدة */
  const CSV_HEAD = 'area,w_from,w_to,base_usd,per_kg_usd,big_fragile_usd,cod_fixed_usd,cod_percent,days';
  function parseCsv(text, areaIds, noArea){
    const rows = [], errs = [];
    String(text || '').split(/\r?\n/).forEach(function(line, i){
      const l = line.trim(); if (!l || /^area|^w_from|^#/.test(l)) return;
      const c = l.split(/[,;\t]/).map(function(x){ return x.trim(); });
      const off = noArea ? 0 : 1;
      const r = noArea ? {} : {a:c[0]};
      if (!noArea && areaIds && areaIds.indexOf(r.a) < 0){ errs.push('سطر ' + (i + 1) + ': منطقة غير معروفة «' + r.a + '»'); return; }
      r.w0 = Number(c[off]) || 0; r.w1 = Number(c[off + 1]) || 0; r.b = Number(c[off + 2]); r.k = Number(c[off + 3]) || 0; r.x = Number(c[off + 4]) || 0;
      r.cod = Number(c[off + 5]) || 0; r.codP = Number(c[off + 6]) || 0; r.d = (c[off + 7] || '').replace(/[^\d\-–]/g, '').slice(0, 7);
      if (!(r.b >= 0) || c[off + 2] === undefined || c[off + 2] === ''){ errs.push('سطر ' + (i + 1) + ': السعر الأساسي ناقص'); return; }
      rows.push(r);
    });
    return {rows:rows, errs:errs};
  }
  function toCsv(rows, noArea){
    return (noArea ? CSV_HEAD.replace('area,', '') : CSV_HEAD) + '\n' + (rows || []).map(function(r){ return (noArea ? [] : [r.a]).concat([r.w0 || 0, r.w1 || 0, r.b, r.k || 0, r.x || 0, r.cod || 0, r.codP || 0, r.d || '']).join(','); }).join('\n');
  }
  const API = {PK_ORDER:PK_ORDER, PK_DEF:PK_DEF, pkOf:pkOf, pkCfg:pkCfg, freeCfg:freeCfg, quote:quote, parseCsv:parseCsv, toCsv:toCsv, ruleOn:ruleOn, CSV_HEAD:CSV_HEAD, weightOf:weightOf};
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.EblaShip = API;
})(this);
