/* فحص سريع: الأسعار لا تخرج إلا للتاجر المعتمد وبحسب نوعه.
   التشغيل: DATABASE_URL=postgres://...قاعدة-تجريبية-فارغة ADMIN_PHONE=+963900000000 ADMIN_PASSWORD=admin123 node test.js */
'use strict';
const assert = require('assert');
process.env.PORT = process.env.PORT || '10199';
const { app, migrate, pool } = require('./index');

(async () => {
  await migrate();
  const srv = app.listen(Number(process.env.PORT));
  const base = 'http://127.0.0.1:' + process.env.PORT;
  const call = async (path, opt = {}) => {
    const r = await fetch(base + path, { method: opt.method || 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, opt.token ? { Authorization: 'Bearer ' + opt.token } : {}), body: opt.body ? JSON.stringify(opt.body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const hasPrice = o => JSON.stringify(o).match(/price/g) || [];
  try {
    const adm = (await call('/api/login', { method: 'POST', body: { phone: process.env.ADMIN_PHONE, password: process.env.ADMIN_PASSWORD } })).body.token;
    assert(adm, 'admin login');
    const cat = (await call('/api/categories')).body[0];
    const pid = (await call('/api/admin/products', { method: 'POST', token: adm, body: { name: 'قميص اختبار', category_id: cat.id, unit_label: 'سيرية', pieces_per_unit: 6, min_units: 2, price_domestic: 30, price_export: 36, supplier_name: 'مورد سري' } })).body.id;

    // زائر بلا حساب
    let r = await call('/api/products');
    assert.strictEqual(r.body.prices, false);
    assert.deepStrictEqual(hasPrice(r.body.products), [], 'guest must not receive any price field');
    assert(!JSON.stringify(r.body).includes('مورد سري'), 'supplier hidden');
    r = await call('/api/products/' + pid);
    assert.strictEqual(r.body.product.price, undefined);

    // تاجر سجّل ولم يُعتمد
    const phone = '+9647' + String(Date.now()).slice(-9);
    const reg = await call('/api/register', { method: 'POST', body: { phone, password: 'secret1', name: 'تاجر', business: 'محل بغداد', country: 'العراق' } });
    assert.strictEqual(reg.status, 200, JSON.stringify(reg.body));
    const t = reg.body.token, uid = reg.body.user.id;
    r = await call('/api/products', { token: t });
    assert.deepStrictEqual(hasPrice(r.body.products), [], 'pending trader must not receive prices');
    r = await call('/api/orders', { method: 'POST', token: t, body: { items: [{ product_id: pid, qty: 2 }] } });
    assert.strictEqual(r.status, 403);

    // التاجر لا يستطيع اعتماد نفسه
    r = await call('/api/admin/users/' + uid, { method: 'PATCH', token: t, body: { status: 'approved', tier: 'domestic' } });
    assert.strictEqual(r.status, 403);

    // الإدارة تعتمده كتاجر تصدير: يرى سعر التصدير فقط
    r = await call('/api/admin/users/' + uid, { method: 'PATCH', token: adm, body: { status: 'approved', tier: 'export' } });
    assert.strictEqual(r.status, 200);
    r = await call('/api/products/' + pid, { token: t });
    assert.strictEqual(r.body.product.price, 36);
    assert.strictEqual(r.body.product.price_domestic, undefined);
    assert.strictEqual(r.body.product.price_export, undefined);

    // أقل كمية، والسعر يحسبه الخادم لا المتصفح
    r = await call('/api/orders', { method: 'POST', token: t, body: { items: [{ product_id: pid, qty: 1 }] } });
    assert.strictEqual(r.status, 400);
    r = await call('/api/orders', { method: 'POST', token: t, body: { items: [{ product_id: pid, qty: 3 }] } });
    assert.strictEqual(r.status, 400, 'export order needs accepted return terms');
    r = await call('/api/orders', { method: 'POST', token: t, body: { items: [{ product_id: pid, qty: 3, price: 0.01 }], accept_terms: true } });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.kind, 'quote');
    assert.strictEqual(r.body.total, 108);
    const oid = r.body.id;
    // لا شحن قبل موافقة التاجر على المبلغ النهائي
    r = await call('/api/admin/orders/' + oid, { method: 'PATCH', token: adm, body: { status: 'shipped' } });
    assert.strictEqual(r.status, 400);
    r = await call('/api/admin/orders/' + oid, { method: 'PATCH', token: adm, body: { status: 'quoted', final_total: 130 } });
    assert.strictEqual(r.status, 200);
    r = await call('/api/orders/' + oid + '/confirm', { method: 'POST', token: t, body: {} });
    assert.strictEqual(r.status, 400, 'confirm needs terms');
    r = await call('/api/orders/' + oid + '/confirm', { method: 'POST', token: t, body: { accept_terms: true } });
    assert.strictEqual(r.status, 200);
    r = await call('/api/admin/orders/' + oid, { method: 'PATCH', token: adm, body: { final_total: 99 } });
    assert.strictEqual(r.status, 400, 'agreed amount is locked');
    r = await call('/api/admin/orders/' + oid, { method: 'PATCH', token: adm, body: { status: 'shipped' } });
    assert.strictEqual(r.status, 400, 'needs WhatsApp confirmation too');
    r = await call('/api/admin/orders/' + oid, { method: 'PATCH', token: adm, body: { status: 'shipped', whatsapp_confirmed: true } });
    assert.strictEqual(r.status, 200);

    // نقله إلى محلي: يرى السعر المحلي، ونفس الشروط والتأكيد على طلبات الداخل
    await call('/api/admin/users/' + uid, { method: 'PATCH', token: adm, body: { status: 'approved', tier: 'domestic' } });
    r = await call('/api/products/' + pid, { token: t });
    assert.strictEqual(r.body.product.price, 30);
    r = await call('/api/orders', { method: 'POST', token: t, body: { items: [{ product_id: pid, qty: 2 }] } });
    assert.strictEqual(r.status, 400, 'domestic order needs terms too');
    r = await call('/api/orders', { method: 'POST', token: t, body: { items: [{ product_id: pid, qty: 2 }], accept_terms: true } });
    assert.strictEqual(r.body.kind, 'order');
    r = await call('/api/admin/orders/' + r.body.id, { method: 'PATCH', token: adm, body: { status: 'confirmed' } });
    assert.strictEqual(r.status, 400, 'domestic order cannot be confirmed without the trader');

    // إيقافه: يخرج من حسابه
    await call('/api/admin/users/' + uid, { method: 'PATCH', token: adm, body: { status: 'suspended' } });
    r = await call('/api/products', { token: t });
    assert.deepStrictEqual(hasPrice(r.body.products), []);

    console.log('all checks passed');
  } finally { srv.close(); await pool.end(); }
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
