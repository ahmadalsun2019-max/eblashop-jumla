/* إيبلا شوب جملة · النسخة التجريبية للعرض
   تعمل بدون خادم: تجيب على طلبات /api داخل المتصفح نفسه ببيانات وهمية، وبنفس قواعد الخادم الحقيقي
   (الأسعار تظهر فقط للتاجر المعتمد وبحسب نوعه، التأكيد مرتين، لا شحن قبل التأكيدين).
   لا تُستعمل في النسخة الحقيقية: تُضاف فقط عند بناء النسخة التجريبية (demo/build.sh). */
'use strict';
(function(){
  /* التخزين قد يكون ممنوعًا داخل بعض العارضات: نستعمل الذاكرة بدلًا منه */
  const mem = {};
  let store;
  try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); store = localStorage; } catch (e){ store = null; }
  if (!store){
    const fake = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear: () => { for (const k in mem) delete mem[k]; } };
    try { Object.defineProperty(window, 'localStorage', { value: fake, configurable: true }); } catch (e){}
  }
  const LS = window.localStorage;
  window.confirm = () => true;          // العارضات تمنع نوافذ التأكيد
  window.JUMLA_DEMO = true;

  const now = Date.now(), ago = d => new Date(now - d * 864e5).toISOString();
  const CLOTH = [{ key: 'sizes', label: 'المقاسات' }, { key: 'colors', label: 'الألوان' }, { key: 'fabric', label: 'الخامة' }];
  const P = (id, cat, name, en, fr, brand, unit, ppu, min, dom, exp, img, attrs) => ({ id, category_id: cat, name, description: 'صناعة سورية. خياطة متينة وتشطيب جيد. التسليم خلال 3 إلى 7 أيام بعد تأكيد الطلب.',
    sku: '', brand, i18n: { en: { name: en, description: 'Made in Syria. Solid stitching and a clean finish. Ready 3 to 7 days after the order is confirmed.' }, fr: { name: fr, description: 'Fabriqué en Syrie. Coutures solides, belle finition. Prêt 3 à 7 jours après confirmation de la commande.' } },
    unit_label: unit, pieces_per_unit: ppu, min_units: min, price_domestic: dom, price_export: exp, attrs, images: ['img/' + img + '.webp'], supplier_name: 'مورد تجريبي', supplier_phone: '', active: true });
  function seed(){
    return {
      v: 2, seq: 100,
      cfg: { store_name: 'إيبلا شوب جملة', whatsapp: '', currency: 'USD' },
      cats: [
        { id: 1, name: 'ألبسة رجالية', i18n: { en: 'Menswear', fr: 'Homme' }, fields: CLOTH, sort: 1, active: true },
        { id: 2, name: 'ألبسة نسائية', i18n: { en: 'Womenswear', fr: 'Femme' }, fields: CLOTH, sort: 2, active: true },
        { id: 3, name: 'ألبسة أطفال', i18n: { en: 'Kidswear', fr: 'Enfant' }, fields: CLOTH, sort: 3, active: true }
      ],
      products: [
        P(1, 1, 'قميص رجالي جينز كم طويل', 'Men’s long-sleeve denim shirt', 'Chemise homme en jean manches longues', 'معامل الشهباء - حلب', 'سيرية', 6, 3, 27, 33, 'd01', { sizes: 'M – L – XL – XXL – 3XL', colors: 'أزرق', fabric: 'قطن جينز' }),
        P(2, 1, 'قميص رجالي مقلّم رسمي', 'Men’s striped formal shirt', 'Chemise homme rayée habillée', 'نسيج الشام', 'سيرية', 6, 2, 30, 36, 'd02', { sizes: 'M – XXL', colors: 'أبيض مقلّم', fabric: 'قطن ممزوج' }),
        P(3, 1, 'قميص رجالي ساتان', 'Men’s satin shirt', 'Chemise homme satinée', 'نسيج الشام', 'سيرية', 5, 2, 34, 40, 'd03', { sizes: 'M – XL', colors: 'زيتي، كحلي', fabric: 'ساتان' }),
        P(4, 2, 'بنطال جينز نسائي', 'Women’s skinny jeans', 'Jean femme slim', 'جينز حلب', 'سيرية', 5, 4, 38, 45, 'd04', { sizes: '26 – 34', colors: 'أزرق غامق', fabric: 'جينز مطّاط' }),
        P(5, 1, 'بنطال جينز رجالي', 'Men’s jeans', 'Jean homme', 'جينز حلب', 'سيرية', 5, 4, 40, 47, 'd05', { sizes: '30 – 38', colors: 'أزرق فاتح', fabric: 'جينز' }),
        P(6, 2, 'قفطان نسائي مطرّز', 'Women’s embroidered kaftan', 'Caftan femme brodé', 'ورشة الياسمين - دمشق', 'سيرية', 4, 2, 72, 85, 'd06', { sizes: '52 – 58', colors: 'أخضر، خمري', fabric: 'كريب مع تطريز' }),
        P(7, 3, 'فستان بناتي صيفي', 'Girls’ summer dress', 'Robe d’été fille', '', 'دزينة', 12, 1, 66, 78, 'd07', { sizes: '4 – 10 سنوات', colors: 'زهري', fabric: 'قطن' }),
        P(8, 2, 'كنزة صوف نسائية', 'Women’s wool sweater', 'Pull femme en laine', 'تريكو حماة', 'سيرية', 4, 3, 36, 43, 'd08', { sizes: 'S – XL', colors: 'بني، بيج، رمادي', fabric: 'صوف ممزوج' }),
        P(9, 2, 'فستان نسائي منقّط', 'Women’s polka-dot dress', 'Robe femme à pois', 'ورشة الياسمين - دمشق', 'سيرية', 4, 2, 44, 52, 'd09', { sizes: 'S – XL', colors: 'خمري منقّط', fabric: 'فيسكوز' }),
        P(10, 2, 'فستان سهرة دانتيل', 'Lace evening dress', 'Robe de soirée en dentelle', 'دار الحرير', 'سيرية', 4, 2, 70, 82, 'd10', { sizes: 'S – XL', colors: 'زيتي', fabric: 'دانتيل وساتان' }),
        P(11, 2, 'فستان طويل مشجّر', 'Long floral dress', 'Robe longue fleurie', 'دار الحرير', 'سيرية', 4, 2, 58, 68, 'd11', { sizes: 'S – XL', colors: 'أسود مشجّر', fabric: 'شيفون' }),
        P(12, 2, 'فستان قميص زهري', 'Pink shirt dress', 'Robe chemise rose', '', 'سيرية', 4, 2, 46, 54, 'd12', { sizes: 'S – XL', colors: 'زهري', fabric: 'قطن' }),
        P(13, 2, 'بلوزة نسائية مشجّرة', 'Women’s floral blouse', 'Blouse femme fleurie', 'نسيج الشام', 'سيرية', 4, 3, 28, 33, 'd13', { sizes: 'S – XL', colors: 'أسود ووردي', fabric: 'شيفون' }),
        P(14, 3, 'فستان بناتي مخمل', 'Girls’ velvet dress', 'Robe fille en velours', '', 'دزينة', 12, 1, 84, 98, 'd14', { sizes: '4 – 10 سنوات', colors: 'كحلي', fabric: 'مخمل' })
      ],
      users: [
        { id: 1, phone: '963900000000', pass: '123456', name: 'إدارة إيبلا شوب جملة', business: '', country: '', city: '', email: '', activity: '', role: 'admin', status: 'approved', tier: null, admin_note: '', created_at: ago(30) },
        { id: 2, phone: '9647701234567', pass: '123456', name: 'أبو علي', business: 'محلات النور للألبسة', country: 'العراق', city: 'بغداد', email: '', activity: 'محل ألبسة', role: 'trader', status: 'approved', tier: 'export', admin_note: '', created_at: ago(9) },
        { id: 3, phone: '963944111222', pass: '123456', name: 'محمد', business: 'بالة الشام', country: 'سوريا', city: 'إدلب', email: '', activity: 'موزّع', role: 'trader', status: 'approved', tier: 'domestic', admin_note: '', created_at: ago(6) },
        { id: 4, phone: '962791112233', pass: '123456', name: 'خالد', business: 'متجر الأناقة', country: 'الأردن', city: 'عمّان', email: '', activity: 'مستورد', role: 'trader', status: 'pending', tier: null, admin_note: '', created_at: ago(1) }
      ],
      orders: [
        { id: 1, user_id: 2, kind: 'quote', tier: 'export', status: 'quoted', items: [
            { product_id: 6, name: 'قفطان نسائي مطرّز', unit_label: 'سيرية', pieces_per_unit: 4, qty: 4, price: 85, line: 340, options: 'ألوان مشكلة', image: 'img/d06.webp' },
            { product_id: 2, name: 'قميص رجالي مقلّم رسمي', unit_label: 'سيرية', pieces_per_unit: 6, qty: 5, price: 36, line: 180, options: '', image: 'img/d02.webp' }],
          total: 520, final_total: 575, note: 'الشحن إلى بغداد عن طريق الأردن', admin_note: 'المبلغ يشمل الشحن إلى بغداد', terms_accepted_at: ago(2), buyer_confirmed_at: null, whatsapp_confirmed_at: null, created_at: ago(2) },
        { id: 2, user_id: 3, kind: 'order', tier: 'domestic', status: 'new', items: [
            { product_id: 5, name: 'بنطال جينز رجالي', unit_label: 'سيرية', pieces_per_unit: 5, qty: 6, price: 40, line: 240, options: '', image: 'img/d05.webp' }],
          total: 240, final_total: null, note: 'التسليم في إدلب', admin_note: '', terms_accepted_at: ago(0.2), buyer_confirmed_at: null, whatsapp_confirmed_at: null, created_at: ago(0.2) },
        { id: 3, user_id: 2, kind: 'quote', tier: 'export', status: 'shipped', items: [
            { product_id: 1, name: 'قميص رجالي جينز كم طويل', unit_label: 'سيرية', pieces_per_unit: 6, qty: 10, price: 33, line: 330, options: '', image: 'img/d01.webp' }],
          total: 330, final_total: 372, note: '', admin_note: 'سُلّم الطرد لشركة الشحن', terms_accepted_at: ago(8), buyer_confirmed_at: ago(7), whatsapp_confirmed_at: ago(7), created_at: ago(8) }
      ],
      sessions: {}
    };
  }
  let db;
  try { db = JSON.parse(LS.getItem('jdemo') || 'null'); } catch (e){ db = null; }
  if (!db || db.v !== 2) db = seed();
  const save = () => { try { LS.setItem('jdemo', JSON.stringify(db)); } catch (e){} };
  save();

  class E extends Error { constructor(status, msg){ super(msg); this.status = status; } }
  const bad = m => new E(400, m);
  const normPhone = s => { let p = String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d+]/g, ''); if (p.startsWith('+')) p = p.slice(1); else if (p.startsWith('00')) p = p.slice(2); else if (/^09\d{8}$/.test(p)) p = '963' + p.slice(1); return /^\d{8,15}$/.test(p) ? p : ''; };
  const canSee = u => !!u && (u.role === 'admin' || (u.status === 'approved' && (u.tier === 'domestic' || u.tier === 'export')));
  const userOut = u => { const o = Object.assign({}, u); delete o.pass; return o; };
  function productOut(p, u){
    const o = { id: p.id, category_id: p.category_id, name: p.name, description: p.description, sku: p.sku, brand: p.brand, i18n: p.i18n, unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit, min_units: p.min_units, attrs: p.attrs, images: p.images, active: p.active };
    if (u && u.role === 'admin') Object.assign(o, { price_domestic: p.price_domestic, price_export: p.price_export, supplier_name: p.supplier_name, supplier_phone: p.supplier_phone });
    else if (canSee(u)){ const v = u.tier === 'export' ? p.price_export : p.price_domestic; o.price = v == null ? null : Number(v); }
    return o;
  }
  const orderOut = (o, withUser) => { const x = JSON.parse(JSON.stringify(o)); if (withUser){ const u = db.users.find(z => z.id === o.user_id) || {}; x.trader = { id: u.id, name: u.name, business: u.business, phone: u.phone, country: u.country, city: u.city }; } return x; };
  const newSession = uid => { const t = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join(''); db.sessions[t] = uid; save(); return t; };
  const needUser = u => { if (!u) throw new E(401, 'سجّل الدخول أولًا'); };
  const needAdmin = u => { if (!u || u.role !== 'admin') throw new E(403, 'هذه الصفحة للإدارة فقط'); };
  const num = v => Number(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const money = v => { const n = num(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
  const nowIso = () => new Date().toISOString();

  function handle(method, path, query, b, u){
    let m;
    if (method === 'GET' && path === '/api/me') return { user: u ? userOut(u) : null };
    if (method === 'GET' && path === '/api/config') return db.cfg;
    if (method === 'GET' && path === '/api/categories') return db.cats.filter(c => c.active || (u && u.role === 'admin'));
    if (method === 'POST' && path === '/api/register'){
      const phone = normPhone(b.phone), pass = String(b.password || '');
      if (!phone) throw bad('رقم الهاتف غير صحيح. اكتبه مع رمز البلد، مثل +963 9xx xxx xxx');
      if (pass.length < 8 || pass.length > 64) throw bad('كلمة السر من 8 إلى 64 حرفًا');
      if (!b.name || !b.business || !b.country) throw bad('الاسم واسم المحل أو الشركة والبلد مطلوبة');
      if (db.users.some(x => x.phone === phone)) throw bad('هذا الرقم مسجّل من قبل، سجّل الدخول');
      const nu = { id: ++db.seq, phone, pass, name: String(b.name).slice(0, 80), business: String(b.business).slice(0, 120), country: b.country, city: b.city || '', email: b.email || '', activity: b.activity || '', role: 'trader', status: 'pending', tier: null, admin_note: '', created_at: nowIso() };
      db.users.push(nu); save(); return { token: newSession(nu.id), user: userOut(nu) };
    }
    if (method === 'POST' && path === '/api/login'){
      const x = db.users.find(z => z.phone === normPhone(b.phone));
      if (!x || x.pass !== String(b.password || '')) throw bad('الرقم أو كلمة السر غير صحيحة');
      return { token: newSession(x.id), user: userOut(x) };
    }
    if (method === 'POST' && path === '/api/logout') return { ok: true };
    if (method === 'POST' && path === '/api/me/password'){
      needUser(u); if (String(b.current || '') !== u.pass) throw bad('كلمة السر الحالية غير صحيحة');
      if (String(b.password || '').length < 8) throw bad('كلمة السر من 8 إلى 64 حرفًا');
      u.pass = String(b.password); save(); return { token: newSession(u.id) };
    }
    if (method === 'GET' && path === '/api/products'){
      const all = query.get('all') && u && u.role === 'admin', cat = +query.get('cat') || 0, q = (query.get('q') || '').trim().toLowerCase();
      const list = db.products.filter(p => (all || p.active) && (!cat || p.category_id === cat) && (!q || [p.name, p.sku, p.brand, p.i18n.en.name, p.i18n.fr.name, 'eb-' + String(p.id).padStart(4, '0')].join(' ').toLowerCase().includes(q))).sort((a, c) => c.id - a.id);
      return { prices: canSee(u), products: list.map(p => productOut(p, u)) };
    }
    if (method === 'GET' && (m = /^\/api\/products\/(\d+)$/.exec(path))){
      const p = db.products.find(z => z.id === +m[1] && (z.active || (u && u.role === 'admin'))); if (!p) throw new E(404, 'المنتج غير موجود');
      return { prices: canSee(u), product: productOut(p, u) };
    }
    if (method === 'POST' && path === '/api/orders'){
      needUser(u); if (u.role === 'admin') throw bad('حساب الإدارة لا يطلب');
      if (!canSee(u)) throw new E(403, 'حسابك لم يُعتمد بعد. ستصلك موافقة الإدارة قريبًا');
      const items = []; let total = 0;
      for (const l of (b.items || [])){
        const p = db.products.find(z => z.id === +l.product_id && z.active); if (!p) throw bad('منتج في السلة لم يعد متوفرًا، احذفه وأعد المحاولة');
        const qty = Math.floor(num(l.qty)) || 0; if (qty < p.min_units) throw bad(`أقل كمية من «${p.name}» هي ${p.min_units} ${p.unit_label}`);
        const price = u.tier === 'export' ? p.price_export : p.price_domestic, line = Math.round(price * qty * 100) / 100; total += line;
        items.push({ product_id: p.id, name: p.name, unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit, qty, price, line, options: String(l.options || '').slice(0, 200), image: p.images[0] || '' });
      }
      if (!items.length) throw bad('السلة فارغة');
      if (b.accept_terms !== true) throw bad('يجب الموافقة على شروط الإرجاع قبل إرسال الطلب');
      const o = { id: ++db.seq, user_id: u.id, kind: u.tier === 'export' ? 'quote' : 'order', tier: u.tier, status: 'new', items, total: Math.round(total * 100) / 100, final_total: null, note: String(b.note || '').slice(0, 1000), admin_note: '', terms_accepted_at: nowIso(), buyer_confirmed_at: null, whatsapp_confirmed_at: null, created_at: nowIso() };
      db.orders.push(o); save(); return { id: o.id, kind: o.kind, total: o.total };
    }
    if (method === 'POST' && (m = /^\/api\/orders\/(\d+)\/(confirm|decline)$/.exec(path))){
      needUser(u); const o = db.orders.find(z => z.id === +m[1] && z.user_id === u.id); if (!o) throw new E(404, 'الطلب غير موجود');
      if (o.status !== 'quoted' || o.final_total == null) throw bad('لا يوجد مبلغ نهائي بانتظار موافقتك على هذا الطلب');
      if (m[2] === 'confirm'){ if (b.accept_terms !== true) throw bad('يجب الموافقة على شروط الإرجاع'); o.status = 'confirmed'; o.buyer_confirmed_at = nowIso(); }
      else o.status = 'cancelled';
      save(); return { ok: true };
    }
    if (method === 'GET' && path === '/api/orders'){ needUser(u); return db.orders.filter(o => o.user_id === u.id).sort((a, c) => c.id - a.id).map(o => orderOut(o)); }
    if (method === 'GET' && path === '/api/admin/stats'){ needAdmin(u); return { pending: db.users.filter(x => x.role === 'trader' && x.status === 'pending').length, traders: db.users.filter(x => x.role === 'trader' && x.status === 'approved').length, open_orders: db.orders.filter(o => o.status === 'new' || o.status === 'quoted').length, products: db.products.filter(p => p.active).length }; }
    if (method === 'GET' && path === '/api/admin/users'){ needAdmin(u); return db.users.filter(x => x.role === 'trader').sort((a, c) => ((c.status === 'pending') - (a.status === 'pending')) || c.id - a.id).map(userOut); }
    if (method === 'PATCH' && (m = /^\/api\/admin\/users\/(\d+)$/.exec(path))){
      needAdmin(u); const x = db.users.find(z => z.id === +m[1] && z.role === 'trader'); if (!x) throw new E(404, 'التاجر غير موجود');
      const status = b.status !== undefined ? b.status : x.status, tier = b.tier !== undefined ? b.tier : x.tier;
      if (status === 'approved' && !tier) throw bad('اختر نوع الحساب (محلي أو تصدير) قبل الموافقة');
      Object.assign(x, { status, tier, admin_note: b.admin_note !== undefined ? String(b.admin_note).slice(0, 500) : x.admin_note });
      if (status === 'suspended') for (const k in db.sessions) if (db.sessions[k] === x.id) delete db.sessions[k];
      save(); return { ok: true };
    }
    if (method === 'POST' && (m = /^\/api\/admin\/users\/(\d+)\/reset-password$/.exec(path))){
      needAdmin(u); const x = db.users.find(z => z.id === +m[1] && z.role === 'trader'); if (!x) throw new E(404, 'التاجر غير موجود');
      x.pass = Math.random().toString(36).slice(2, 12); save(); return { password: x.pass };
    }
    if (method === 'GET' && path === '/api/admin/orders'){ needAdmin(u); return db.orders.slice().sort((a, c) => c.id - a.id).map(o => orderOut(o, true)); }
    if (method === 'PATCH' && (m = /^\/api\/admin\/orders\/(\d+)$/.exec(path))){
      needAdmin(u); const o = db.orders.find(z => z.id === +m[1]); if (!o) throw new E(404, 'الطلب غير موجود');
      const status = b.status !== undefined ? b.status : o.status;
      const wa = b.whatsapp_confirmed !== undefined ? (b.whatsapp_confirmed ? (o.whatsapp_confirmed_at || nowIso()) : null) : o.whatsapp_confirmed_at;
      if (status !== o.status && ['confirmed', 'shipped', 'delivered'].includes(status) && !o.buyer_confirmed_at) throw bad('لا يُؤكَّد الطلب ولا يُشحن قبل موافقة التاجر على المبلغ النهائي في التطبيق');
      if (status !== o.status && ['shipped', 'delivered'].includes(status) && !wa) throw bad('لا يُشحن الطلب قبل وصول تأكيد التاجر على واتساب');
      const fin = b.final_total !== undefined ? (b.final_total === '' || b.final_total === null ? null : money(b.final_total)) : o.final_total;
      if (status === 'quoted' && fin == null) throw bad('اكتب المبلغ النهائي قبل إرسال العرض للتاجر');
      if (o.buyer_confirmed_at && fin !== null && Number(fin) !== Number(o.final_total)) throw bad('التاجر وافق على هذا المبلغ، لا يمكن تغييره');
      Object.assign(o, { status, final_total: fin, whatsapp_confirmed_at: wa, admin_note: b.admin_note !== undefined ? String(b.admin_note).slice(0, 1000) : o.admin_note });
      save(); return { ok: true };
    }
    if (method === 'POST' && path === '/api/admin/images') throw bad('رفع الصور متاح في النسخة الحقيقية فقط');
    if ((method === 'POST' && path === '/api/admin/products') || (method === 'PUT' && (m = /^\/api\/admin\/products\/(\d+)$/.exec(path)))){
      needAdmin(u); if (!String(b.name || '').trim()) throw bad('اسم المنتج مطلوب');
      const p = m ? db.products.find(z => z.id === +m[1]) : { id: ++db.seq, sku: '', images: [], i18n: { en: {}, fr: {} } };
      if (!p) throw new E(404, 'المنتج غير موجود');
      Object.assign(p, { name: String(b.name).slice(0, 120), category_id: +b.category_id || 1, sku: String(b.sku || ''), brand: String(b.brand || ''), unit_label: b.unit_label || 'سيرية', pieces_per_unit: Math.max(1, +b.pieces_per_unit || 1), min_units: Math.max(1, +b.min_units || 1),
        price_domestic: b.price_domestic === '' ? null : money(b.price_domestic), price_export: b.price_export === '' ? null : money(b.price_export), description: String(b.description || ''), attrs: b.attrs || {}, images: (b.images || []).filter(x => /^img\//.test(x)),
        i18n: { en: Object.assign({}, b.i18n && b.i18n.en), fr: Object.assign({}, b.i18n && b.i18n.fr) }, supplier_name: String(b.supplier_name || ''), supplier_phone: String(b.supplier_phone || ''), active: !!b.active });
      if (!m) db.products.push(p);
      save(); return m ? { ok: true } : { id: p.id };
    }
    if (method === 'POST' && path === '/api/admin/categories'){ needAdmin(u); const c = { id: ++db.seq, name: String(b.name || '').slice(0, 60), fields: b.fields || [], sort: b.sort || 9, active: true, i18n: {} }; if (!c.name) throw bad('اسم القسم مطلوب'); db.cats.push(c); save(); return { id: c.id }; }
    if (method === 'PUT' && (m = /^\/api\/admin\/categories\/(\d+)$/.exec(path))){ needAdmin(u); const c = db.cats.find(z => z.id === +m[1]); if (!c) throw new E(404, 'غير موجود'); Object.assign(c, { name: b.name, fields: b.fields, active: !!b.active, i18n: b.i18n || {} }); save(); return { ok: true }; }
    if (method === 'PUT' && path === '/api/admin/settings'){ needAdmin(u); db.cfg = Object.assign({}, db.cfg, { store_name: b.store_name || 'إيبلا شوب جملة', whatsapp: normPhone(b.whatsapp), about: b.about || '' }); save(); return { ok: true }; }
    throw new E(404, 'غير موجود');
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async function(input, init){
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const path = url.pathname.replace(/^.*?(\/api\/)/, '/api/');
    if (!/\/api\//.test(url.pathname)) return realFetch(input, init);
    init = init || {};
    const method = (init.method || 'GET').toUpperCase();
    const h = init.headers || {}, auth = h.Authorization || h.authorization || '';
    const tok = (/^Bearer (\w+)$/.exec(auth) || [])[1];
    const u = tok && db.sessions[tok] ? db.users.find(x => x.id === db.sessions[tok]) : null;
    let body = {}; try { body = init.body ? JSON.parse(init.body) : {}; } catch (e){}
    await new Promise(r => setTimeout(r, 120));      // إحساس بالشبكة
    let status = 200, out;
    try { out = handle(method, path, url.searchParams, body || {}, u); }
    catch (e){ status = e.status || 500; out = { error: e.status ? e.message : 'خطأ في الخادم، حاول مرة أخرى' }; }
    return new Response(JSON.stringify(out), { status, headers: { 'Content-Type': 'application/json' } });
  };

  /* شريط النسخة التجريبية: يبدّل بين الزائر والتاجر والإدارة بضغطة */
  Object.assign(window.I18N || {}, {
    'نسخة تجريبية': ['Demo version', 'Version de démonstration'],
    'بيانات وصور توضيحية': ['sample data and photos', 'données et photos d’exemple'],
    'اعرض كـ': ['View as', 'Voir en tant que'],
    'زائر': ['Visitor', 'Visiteur'],
    'تاجر تصدير (العراق)': ['Export trader (Iraq)', 'Commerçant export (Irak)'],
    'تاجر محلي (سوريا)': ['Local trader (Syria)', 'Commerçant local (Syrie)'],
    'حساب قيد المراجعة': ['Account under review', 'Compte en vérification'],
    'حساب جديد': ['New account', 'Nouveau compte'],
    'إعادة ضبط': ['Reset', 'Réinitialiser'],
    'رفع الصور متاح في النسخة الحقيقية فقط': ['Photo upload works in the real version only', 'L’envoi de photos fonctionne seulement dans la vraie version'],
    'اسم المنتج مطلوب': ['Product name is required', 'Le nom du produit est obligatoire']
  });
  const ROLES = [['', 'زائر'], ['2', 'تاجر تصدير (العراق)'], ['3', 'تاجر محلي (سوريا)'], ['4', 'حساب قيد المراجعة'], ['1', 'الإدارة']];
  /* نستعمل دوال التطبيق نفسه (setToken، go…) حتى لا نعيد تحميل الصفحة: بعض العارضات تمسح التخزين عند إعادة التحميل */
  async function asUser(uid){
    setToken(uid ? newSession(+uid) : ''); LS.setItem('jseen', '1');
    S.user = uid ? userOut(db.users.find(x => x.id === +uid)) : null; S.cart = []; saveCart();
    go(uid === '1' ? '#/admin' : uid === '4' ? '#/account' : '#/'); bar();
  }
  function bar(){
    const tt = window.t || (s => s);
    let el = document.getElementById('demobar');
    if (!el){ el = document.createElement('div'); el.id = 'demobar'; document.body.insertBefore(el, document.body.firstChild); }
    const tok = LS.getItem('jt'), cur = tok && db.sessions[tok] ? String(db.sessions[tok]) : '';
    el.innerHTML = `<b>${tt('نسخة تجريبية')}</b><span>${tt('بيانات وصور توضيحية')}</span><label><span>${tt('اعرض كـ')}</span><select>${ROLES.map(r => `<option value="${r[0]}" ${r[0] === cur ? 'selected' : ''}>${tt(r[1])}</option>`).join('')}${ROLES.some(r => r[0] === cur) ? '' : `<option selected>${tt('حساب جديد')}</option>`}</select></label><button type="button">${tt('إعادة ضبط')}</button>`;
    el.querySelector('select').onchange = e => asUser(e.target.value);
    el.querySelector('button').onclick = () => { db = seed(); save(); setToken(''); S.user = null; S.cart = []; saveCart(); go('#/'); bar(); };
  }
  window.addEventListener('DOMContentLoaded', () => { bar(); window.addEventListener('hashchange', () => setTimeout(bar, 50)); document.addEventListener('change', e => { if (e.target.id === 'lang') setTimeout(bar, 50); }); document.addEventListener('click', e => { if (e.target.closest('[data-l]')) setTimeout(bar, 50); }); });
})();
