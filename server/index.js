/* إيبلا شوب جملة · الخادم
   برنامج مستقل تمامًا عن متجر التجزئة: قاعدة بيانات خاصة، حسابات خاصة، منفذ خاص.
   الأسعار لا تخرج من الخادم إلا لتاجر وافقت عليه الإدارة، وبحسب نوع حسابه فقط (محلي أو تصدير). */
'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { Pool } = require('pg');

const PORT = Number(process.env.PORT || 10100);
const DB_URL = process.env.DATABASE_URL || 'postgres://postgres@127.0.0.1:5432/eblashop_jumla';
const ADMIN_PHONE = normPhone(process.env.ADMIN_PHONE || '');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const PUBLIC = path.join(__dirname, '..', 'public');
const SESSION_DAYS = 120;

const pool = new Pool({ connectionString: DB_URL, max: 5 });
const q = (text, params) => pool.query(text, params);

/* ---------- helpers ---------- */
function normDigits(s){ return String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); }
/* أرقام دولية: نحفظ الرقم بأرقام فقط مع رمز البلد، مثل 963933123456 */
function normPhone(s){
  let p = normDigits(s).replace(/[^\d+]/g, '');
  if (p.startsWith('+')) p = p.slice(1); else if (p.startsWith('00')) p = p.slice(2);
  else if (/^09\d{8}$/.test(p)) p = '963' + p.slice(1);           // رقم سوري محلي
  return /^\d{8,15}$/.test(p) ? p : '';
}
function str(v, max){ return String(v == null ? '' : v).trim().slice(0, max || 200); }
function num(v){ const n = Number(normDigits(v)); return Number.isFinite(n) ? n : NaN; }
function money(v){ const n = num(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; }
function int(v, min, max){ const n = Math.floor(num(v)); return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min; }
function hashPass(pass, salt){ salt = salt || crypto.randomBytes(12).toString('hex'); return salt + ':' + crypto.scryptSync(String(pass), salt, 32).toString('hex'); }
function checkPass(pass, stored){
  if (!stored || !stored.includes(':')) return false;
  const [salt, h] = stored.split(':');
  const x = crypto.scryptSync(String(pass), salt, 32).toString('hex');
  return x.length === h.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h));
}
class HttpError extends Error { constructor(status, msg){ super(msg); this.status = status; } }
const bad = msg => new HttpError(400, msg);

/* ---------- schema ---------- */
async function migrate(){
  await q(`create table if not exists users (
    id serial primary key, phone text unique not null, pass text not null default '',
    name text not null default '', business text not null default '', country text not null default '',
    city text not null default '', email text not null default '', activity text not null default '',
    role text not null default 'trader', status text not null default 'pending', tier text,
    admin_note text not null default '', created_at timestamptz not null default now(), approved_at timestamptz)`);
  await q(`create table if not exists sessions (token text primary key, user_id int not null references users(id) on delete cascade, created_at timestamptz not null default now())`);
  await q(`create table if not exists categories (
    id serial primary key, name text not null, fields jsonb not null default '[]', sort int not null default 0, active boolean not null default true)`);
  await q(`create table if not exists products (
    id serial primary key, category_id int references categories(id) on delete set null,
    name text not null, description text not null default '', sku text not null default '',
    unit_label text not null default 'سيرية', pieces_per_unit int not null default 1, min_units int not null default 1,
    price_domestic numeric(12,2), price_export numeric(12,2), attrs jsonb not null default '{}',
    images jsonb not null default '[]', supplier_name text not null default '', supplier_phone text not null default '',
    active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
  await q(`create table if not exists images (id text primary key, mime text not null, data bytea not null, created_at timestamptz not null default now())`);
  await q(`create table if not exists orders (
    id serial primary key, user_id int not null references users(id), kind text not null, tier text not null,
    status text not null default 'new', items jsonb not null, total numeric(12,2) not null, currency text not null default 'USD',
    note text not null default '', admin_note text not null default '', final_total numeric(12,2),
    created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
  await q(`create table if not exists settings (key text primary key, value jsonb not null)`);
  await q(`create index if not exists orders_user on orders (user_id)`);
  await q(`alter table orders add column if not exists terms_accepted_at timestamptz`);
  await q(`alter table orders add column if not exists buyer_confirmed_at timestamptz`);
  await q(`alter table orders add column if not exists whatsapp_confirmed_at timestamptz`);
  await q(`alter table products add column if not exists brand text not null default ''`);
  await q(`alter table products add column if not exists i18n jsonb not null default '{}'`);
  await q(`alter table categories add column if not exists i18n jsonb not null default '{}'`);
  const c = await q('select count(*)::int as n from categories');
  if (!c.rows[0].n){
    await q(`insert into categories (name, fields, sort) values ($1, $2, 1)`, ['ألبسة', JSON.stringify([
      { key: 'sizes', label: 'المقاسات' }, { key: 'colors', label: 'الألوان' },
      { key: 'fabric', label: 'الخامة' }, { key: 'gender', label: 'الفئة (رجالي / نسائي / أطفال)' }])]);
  }
  if (ADMIN_PHONE && ADMIN_PASSWORD){
    const u = await q('select id from users where phone=$1', [ADMIN_PHONE]);
    if (!u.rows[0]) await q(`insert into users (phone, pass, name, role, status) values ($1,$2,'إدارة إيبلا شوب جملة','admin','approved')`, [ADMIN_PHONE, hashPass(ADMIN_PASSWORD)]);
    else await q(`update users set role='admin', status='approved' where id=$1`, [u.rows[0].id]);
  }
}

/* ---------- prices: the only place that decides who sees which price ---------- */
function canSeePrices(u){ return !!u && (u.role === 'admin' || (u.status === 'approved' && (u.tier === 'domestic' || u.tier === 'export'))); }
function productOut(p, u){
  const out = {
    id: p.id, category_id: p.category_id, name: p.name, description: p.description, sku: p.sku, brand: p.brand || '', i18n: p.i18n || {},
    unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit, min_units: p.min_units,
    attrs: p.attrs || {}, images: p.images || [], active: p.active
  };
  if (u && u.role === 'admin'){
    Object.assign(out, { price_domestic: p.price_domestic == null ? null : Number(p.price_domestic), price_export: p.price_export == null ? null : Number(p.price_export),
      supplier_name: p.supplier_name, supplier_phone: p.supplier_phone });
  } else if (canSeePrices(u)){
    const v = u.tier === 'export' ? p.price_export : p.price_domestic;
    out.price = v == null ? null : Number(v);           // سعر الوحدة (السيرية / الكرتونة) بالدولار
  }
  return out;
}
function userOut(u){
  return { id: u.id, phone: u.phone, name: u.name, business: u.business, country: u.country, city: u.city, email: u.email,
    activity: u.activity, role: u.role, status: u.status, tier: u.tier, created_at: u.created_at };
}

/* ---------- auth ---------- */
async function loadUser(req){
  const m = /^Bearer ([a-f0-9]{48})$/.exec(req.get('authorization') || '');
  if (!m) return null;
  const r = await q(`select u.* from sessions s join users u on u.id = s.user_id
                     where s.token=$1 and s.created_at > now() - ($2 || ' days')::interval`, [m[1], String(SESSION_DAYS)]);
  return r.rows[0] || null;
}
async function newSession(userId){ const t = crypto.randomBytes(24).toString('hex'); await q('insert into sessions (token, user_id) values ($1,$2)', [t, userId]); return t; }
function checkNewPass(pass){ if (pass.length < 8 || pass.length > 64) throw bad('كلمة السر من 8 إلى 64 حرفًا'); }
/* حد المحاولات: 10 لكل عنوان و20 لكل رقم خلال ربع ساعة. الجدول يُنظَّف كل 10 دقائق حتى لا يكبر */
const tries = new Map();
function throttle(key, max){
  const now = Date.now(), t = tries.get(key) || { n: 0, at: now };
  if (now - t.at > 15 * 60000){ t.n = 0; t.at = now; }
  t.n++; tries.set(key, t);
  if (t.n > (max || 10)) throw new HttpError(429, 'محاولات كثيرة، حاول بعد ربع ساعة');
}
function housekeeping(){
  const now = Date.now();
  for (const [k, t] of tries) if (now - t.at > 15 * 60000) tries.delete(k);
  q(`delete from sessions where created_at < now() - ($1 || ' days')::interval`, [String(SESSION_DAYS)]).catch(() => {});
}

/* ---------- app ---------- */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback');
app.use(express.json({ limit: '8mb' }));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'Cross-Origin-Opener-Policy': 'same-origin' });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
});
const h = fn => async (req, res, next) => {
  try { res.set('Cache-Control', 'no-store'); req.user = await loadUser(req); await fn(req, res); }
  catch (e){ next(e); }
};
const needUser = req => { if (!req.user) throw new HttpError(401, 'سجّل الدخول أولًا'); };
const needAdmin = req => { if (!req.user || req.user.role !== 'admin') throw new HttpError(403, 'هذه الصفحة للإدارة فقط'); };

app.get('/healthz', async (req, res) => { await q('select 1'); res.type('text').send('ok'); });

/* --- accounts --- */
app.post('/api/register', h(async (req, res) => {
  throttle('reg:' + req.ip);
  const b = req.body || {};
  const phone = normPhone(b.phone), pass = String(b.password || '');
  const name = str(b.name, 80), business = str(b.business, 120), country = str(b.country, 60), city = str(b.city, 60);
  if (!phone) throw bad('رقم الهاتف غير صحيح. اكتبه مع رمز البلد، مثل +963 9xx xxx xxx');
  checkNewPass(pass);
  if (!name || !business || !country) throw bad('الاسم واسم المحل أو الشركة والبلد مطلوبة');
  const ex = await q('select id from users where phone=$1', [phone]);
  if (ex.rows[0]) throw bad('هذا الرقم مسجّل من قبل، سجّل الدخول');
  const r = await q(`insert into users (phone, pass, name, business, country, city, email, activity) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`,
    [phone, hashPass(pass), name, business, country, city, str(b.email, 120), str(b.activity, 300)]);
  res.json({ token: await newSession(r.rows[0].id), user: userOut(r.rows[0]) });
}));
app.post('/api/login', h(async (req, res) => {
  const phone = normPhone((req.body || {}).phone);
  throttle('login:' + req.ip); if (phone) throttle('login:' + phone, 20);
  const r = await q('select * from users where phone=$1', [phone]);
  const u = r.rows[0];
  if (!u || !checkPass(String(req.body.password || ''), u.pass)) throw bad('الرقم أو كلمة السر غير صحيحة');
  res.json({ token: await newSession(u.id), user: userOut(u) });
}));
/* تغيير كلمة السر: تُلغى كل الجلسات الأخرى ويُعطى رمز دخول جديد */
app.post('/api/me/password', h(async (req, res) => {
  needUser(req); throttle('pw:' + req.user.id);
  const b = req.body || {}, pass = String(b.password || '');
  if (!checkPass(String(b.current || ''), req.user.pass)) throw bad('كلمة السر الحالية غير صحيحة');
  checkNewPass(pass);
  await q('update users set pass=$2 where id=$1', [req.user.id, hashPass(pass)]);
  await q('delete from sessions where user_id=$1', [req.user.id]);
  res.json({ token: await newSession(req.user.id) });
}));
app.post('/api/logout', h(async (req, res) => {
  const m = /^Bearer ([a-f0-9]{48})$/.exec(req.get('authorization') || '');
  if (m) await q('delete from sessions where token=$1', [m[1]]);
  res.json({ ok: true });
}));
app.get('/api/me', h(async (req, res) => { res.json({ user: req.user ? userOut(req.user) : null }); }));

/* --- catalog (open to all, prices only for approved traders) --- */
app.get('/api/config', h(async (req, res) => {
  const r = await q(`select value from settings where key='public'`);
  res.json(Object.assign({ store_name: 'إيبلا شوب جملة', whatsapp: '', currency: 'USD' }, r.rows[0] ? r.rows[0].value : {}));
}));
app.get('/api/categories', h(async (req, res) => {
  const r = await q('select id, name, fields, sort, active, i18n from categories ' + (req.user && req.user.role === 'admin' ? '' : 'where active ') + 'order by sort, id');
  res.json(r.rows);
}));
app.get('/api/products', h(async (req, res) => {
  const admin = req.user && req.user.role === 'admin';
  const where = [], args = [];
  if (!admin || req.query.all !== '1') where.push('active');
  if (req.query.cat){ args.push(int(req.query.cat, 0, 1e9)); where.push('category_id=$' + args.length); }
  if (req.query.q){ args.push('%' + str(req.query.q, 60).replace(/[%_\\]/g, '') + '%'); where.push(`(name ilike $${args.length} or sku ilike $${args.length} or brand ilike $${args.length} or description ilike $${args.length} or i18n::text ilike $${args.length})`); }
  const r = await q('select * from products ' + (where.length ? 'where ' + where.join(' and ') : '') + ' order by id desc limit 500', args);
  res.json({ prices: canSeePrices(req.user), products: r.rows.map(p => productOut(p, req.user)) });
}));
app.get('/api/products/:id', h(async (req, res) => {
  const r = await q('select * from products where id=$1', [int(req.params.id, 0, 1e9)]);
  const p = r.rows[0];
  if (!p || (!p.active && !(req.user && req.user.role === 'admin'))) throw new HttpError(404, 'المنتج غير موجود');
  res.json({ prices: canSeePrices(req.user), product: productOut(p, req.user) });
}));
app.get('/img/:id', async (req, res, next) => {
  try {
    if (!/^[a-f0-9]{20}$/.test(req.params.id)) return next();   // صور الهوية (الشعار، شيخ الكار) ملفات ثابتة
    const r = await q('select mime, data from images where id=$1', [req.params.id]);
    if (!r.rows[0]) return res.status(404).end();
    res.set('Cache-Control', 'public, max-age=31536000, immutable').type(r.rows[0].mime).send(r.rows[0].data);
  } catch (e){ next(e); }
});

/* --- orders --- */
app.post('/api/orders', h(async (req, res) => {
  needUser(req);
  const u = req.user;
  if (u.role === 'admin') throw bad('حساب الإدارة لا يطلب');
  if (!canSeePrices(u)) throw new HttpError(403, 'حسابك لم يُعتمد بعد. ستصلك موافقة الإدارة قريبًا');
  const lines = Array.isArray(req.body.items) ? req.body.items.slice(0, 100) : [];
  if (!lines.length) throw bad('السلة فارغة');
  const items = []; let total = 0;
  for (const l of lines){
    const r = await q('select * from products where id=$1 and active', [int(l.product_id, 0, 1e9)]);
    const p = r.rows[0];
    if (!p) throw bad('منتج في السلة لم يعد متوفرًا، احذفه وأعد المحاولة');
    const qty = int(l.qty, 0, 100000);
    if (qty < p.min_units) throw bad(`أقل كمية من «${p.name}» هي ${p.min_units} ${p.unit_label}`);
    const raw = u.tier === 'export' ? p.price_export : p.price_domestic;
    if (raw == null) throw bad(`«${p.name}» بلا سعر حاليًا، تواصل مع الإدارة`);
    const price = Number(raw), line = Math.round(price * qty * 100) / 100;
    total += line;
    items.push({ product_id: p.id, name: p.name, sku: p.sku, unit_label: p.unit_label, pieces_per_unit: p.pieces_per_unit,
      qty, price, line, options: str(l.options, 200), image: (p.images || [])[0] || '' });
  }
  total = Math.round(total * 100) / 100;
  /* تاجر التصدير يرسل «طلب عرض سعر»: الإدارة تضيف الشحن وتؤكد السعر النهائي يدويًا */
  const kind = u.tier === 'export' ? 'quote' : 'order';
  /* شرط كل طلبات الجملة (داخل سوريا وتصدير): لا تبديل ولا إرجاع إلا لبضاعة مخالفة للمواصفات المتفق عليها أو معيوبة، وعندها يتحمل المتجر الكلفة */
  if (req.body.accept_terms !== true) throw bad('يجب الموافقة على شروط الإرجاع قبل إرسال الطلب');
  const r = await q(`insert into orders (user_id, kind, tier, items, total, note, terms_accepted_at) values ($1,$2,$3,$4,$5,$6, now()) returning id`,
    [u.id, kind, u.tier, JSON.stringify(items), total, str(req.body.note, 1000)]);
  res.json({ id: r.rows[0].id, kind, total });
}));
function orderOut(o, withUser){
  const out = { id: o.id, kind: o.kind, tier: o.tier, status: o.status, items: o.items, total: Number(o.total), currency: o.currency,
    final_total: o.final_total == null ? null : Number(o.final_total), terms_accepted_at: o.terms_accepted_at, buyer_confirmed_at: o.buyer_confirmed_at, whatsapp_confirmed_at: o.whatsapp_confirmed_at, note: o.note, admin_note: o.admin_note, created_at: o.created_at, updated_at: o.updated_at };
  if (withUser) out.trader = { id: o.user_id, name: o.u_name, business: o.u_business, phone: o.u_phone, country: o.u_country, city: o.u_city };
  return out;
}
/* موافقة التاجر على عرض السعر النهائي: بعدها فقط يُسلَّم الطلب لشركة الشحن، ولا إرجاع إلا لمخالفة المواصفات أو عيب */
app.post('/api/orders/:id/:act', h(async (req, res) => {
  needUser(req);
  const act = req.params.act; if (act !== 'confirm' && act !== 'decline') throw new HttpError(404, 'غير موجود');
  const r0 = await q('select * from orders where id=$1 and user_id=$2', [int(req.params.id, 0, 1e9), req.user.id]); const o = r0.rows[0];
  if (!o) throw new HttpError(404, 'الطلب غير موجود');
  if (o.status !== 'quoted' || o.final_total == null) throw bad('لا يوجد مبلغ نهائي بانتظار موافقتك على هذا الطلب');
  if (act === 'confirm'){
    if (req.body.accept_terms !== true) throw bad('يجب الموافقة على شروط الإرجاع');
    await q(`update orders set status='confirmed', buyer_confirmed_at=now(), updated_at=now() where id=$1`, [o.id]);
  } else await q(`update orders set status='cancelled', updated_at=now() where id=$1`, [o.id]);
  res.json({ ok: true });
}));
app.get('/api/orders', h(async (req, res) => {
  needUser(req);
  const r = await q('select * from orders where user_id=$1 order by id desc limit 200', [req.user.id]);
  res.json(r.rows.map(o => orderOut(o)));
}));

/* --- admin --- */
app.get('/api/admin/stats', h(async (req, res) => {
  needAdmin(req);
  const r = await q(`select
    (select count(*) from users where role='trader' and status='pending')::int as pending,
    (select count(*) from users where role='trader' and status='approved')::int as traders,
    (select count(*) from orders where status in ('new','quoted'))::int as open_orders,
    (select count(*) from products where active)::int as products`);
  res.json(r.rows[0]);
}));
app.get('/api/admin/users', h(async (req, res) => {
  needAdmin(req);
  const st = ['pending', 'approved', 'rejected', 'suspended'].includes(req.query.status) ? req.query.status : null;
  const r = await q(`select * from users where role='trader' ${st ? 'and status=$1' : ''} order by (status='pending') desc, id desc limit 1000`, st ? [st] : []);
  res.json(r.rows.map(u => Object.assign(userOut(u), { admin_note: u.admin_note })));
}));
app.patch('/api/admin/users/:id', h(async (req, res) => {
  needAdmin(req);
  const id = int(req.params.id, 0, 1e9), b = req.body || {};
  const r0 = await q(`select * from users where id=$1 and role='trader'`, [id]);
  const u = r0.rows[0]; if (!u) throw new HttpError(404, 'التاجر غير موجود');
  const status = b.status !== undefined ? b.status : u.status;
  const tier = b.tier !== undefined ? b.tier : u.tier;
  if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) throw bad('حالة غير معروفة');
  if (tier !== null && !['domestic', 'export'].includes(tier)) throw bad('نوع الحساب: محلي أو تصدير');
  if (status === 'approved' && !tier) throw bad('اختر نوع الحساب (محلي أو تصدير) قبل الموافقة');
  await q(`update users set status=$2, tier=$3, admin_note=$4, approved_at = case when $2='approved' and status<>'approved' then now() else approved_at end where id=$1`,
    [id, status, tier, b.admin_note !== undefined ? str(b.admin_note, 500) : u.admin_note]);
  if (status !== 'approved') await q('delete from sessions where user_id=$1 and $2', [id, status === 'suspended']);
  res.json({ ok: true });
}));

/* نسي التاجر كلمة السر: الإدارة تنشئ كلمة سر مؤقتة وترسلها له على واتساب بعد التحقق من رقمه */
app.post('/api/admin/users/:id/reset-password', h(async (req, res) => {
  needAdmin(req);
  const id = int(req.params.id, 0, 1e9);
  const r0 = await q(`select id from users where id=$1 and role='trader'`, [id]);
  if (!r0.rows[0]) throw new HttpError(404, 'التاجر غير موجود');
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789', bytes = crypto.randomBytes(10);
  const password = Array.from(bytes, x => abc[x % abc.length]).join('');
  await q('update users set pass=$2 where id=$1', [id, hashPass(password)]);
  await q('delete from sessions where user_id=$1', [id]);
  res.json({ password });
}));

async function saveImage(dataUrl){
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) throw bad('صيغة الصورة غير مدعومة (PNG أو JPG أو WEBP)');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) throw bad('الصورة أكبر من 4 ميغابايت');
  const id = crypto.randomBytes(10).toString('hex');
  await q('insert into images (id, mime, data) values ($1,$2,$3)', [id, m[1], buf]);
  return '/img/' + id;
}
app.post('/api/admin/images', h(async (req, res) => { needAdmin(req); res.json({ url: await saveImage(req.body.data) }); }));

function productIn(b){
  const name = str(b.name, 150); if (!name) throw bad('اسم المنتج مطلوب');
  const attrs = {};
  if (b.attrs && typeof b.attrs === 'object') for (const k of Object.keys(b.attrs).slice(0, 30)) { const v = str(b.attrs[k], 300); if (v) attrs[str(k, 40)] = v; }
  const tr = {};
  for (const l of ['en', 'fr']){ const x = (b.i18n || {})[l] || {}; const n = str(x.name, 150), d = str(x.description, 3000); if (n || d) tr[l] = { name: n, description: d }; }
  const images = (Array.isArray(b.images) ? b.images : []).filter(x => /^\/img\/\w{6,40}$/.test(x)).slice(0, 10);
  return [b.category_id ? int(b.category_id, 0, 1e9) : null, name, str(b.description, 3000), str(b.sku, 60),
    str(b.unit_label, 30) || 'سيرية', int(b.pieces_per_unit, 1, 100000), int(b.min_units, 1, 100000),
    b.price_domestic === '' || b.price_domestic == null ? null : money(b.price_domestic),
    b.price_export === '' || b.price_export == null ? null : money(b.price_export),
    JSON.stringify(attrs), JSON.stringify(images), str(b.supplier_name, 120), str(b.supplier_phone, 40), b.active !== false, str(b.brand, 80), JSON.stringify(tr)];
}
app.post('/api/admin/products', h(async (req, res) => {
  needAdmin(req);
  const r = await q(`insert into products (category_id, name, description, sku, unit_label, pieces_per_unit, min_units, price_domestic, price_export, attrs, images, supplier_name, supplier_phone, active, brand, i18n)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`, productIn(req.body || {}));
  res.json({ id: r.rows[0].id });
}));
app.put('/api/admin/products/:id', h(async (req, res) => {
  needAdmin(req);
  const r = await q(`update products set category_id=$2, name=$3, description=$4, sku=$5, unit_label=$6, pieces_per_unit=$7, min_units=$8,
    price_domestic=$9, price_export=$10, attrs=$11, images=$12, supplier_name=$13, supplier_phone=$14, active=$15, brand=$16, i18n=$17, updated_at=now() where id=$1`,
    [int(req.params.id, 0, 1e9)].concat(productIn(req.body || {})));
  if (!r.rowCount) throw new HttpError(404, 'المنتج غير موجود');
  res.json({ ok: true });
}));
app.delete('/api/admin/products/:id', h(async (req, res) => {
  needAdmin(req);
  await q('update products set active=false, updated_at=now() where id=$1', [int(req.params.id, 0, 1e9)]);   // إخفاء لا حذف: الطلبات القديمة تبقى سليمة
  res.json({ ok: true });
}));

function catI18n(b){ const x = b.i18n || {}, o = {}; for (const l of ['en', 'fr']) if (str(x[l], 60)) o[l] = str(x[l], 60); return JSON.stringify(o); }
app.post('/api/admin/categories', h(async (req, res) => {
  needAdmin(req);
  const b = req.body || {}, name = str(b.name, 60); if (!name) throw bad('اسم القسم مطلوب');
  const fields = (Array.isArray(b.fields) ? b.fields : []).map(f => ({ key: str(f.key || f.label, 40).replace(/\s+/g, '_'), label: str(f.label, 60) })).filter(f => f.key && f.label).slice(0, 20);
  const r = await q('insert into categories (name, fields, sort, i18n) values ($1,$2,$3,$4) returning id', [name, JSON.stringify(fields), int(b.sort, 0, 1000), catI18n(b)]);
  res.json({ id: r.rows[0].id });
}));
app.put('/api/admin/categories/:id', h(async (req, res) => {
  needAdmin(req);
  const b = req.body || {}, name = str(b.name, 60); if (!name) throw bad('اسم القسم مطلوب');
  const fields = (Array.isArray(b.fields) ? b.fields : []).map(f => ({ key: str(f.key || f.label, 40).replace(/\s+/g, '_'), label: str(f.label, 60) })).filter(f => f.key && f.label).slice(0, 20);
  await q('update categories set name=$2, fields=$3, sort=$4, active=$5, i18n=$6 where id=$1', [int(req.params.id, 0, 1e9), name, JSON.stringify(fields), int(b.sort, 0, 1000), b.active !== false, catI18n(b)]);
  res.json({ ok: true });
}));

const STATUSES = ['new', 'quoted', 'confirmed', 'shipped', 'delivered', 'cancelled'];
app.get('/api/admin/orders', h(async (req, res) => {
  needAdmin(req);
  const st = STATUSES.includes(req.query.status) ? req.query.status : null;
  const r = await q(`select o.*, u.name u_name, u.business u_business, u.phone u_phone, u.country u_country, u.city u_city
    from orders o join users u on u.id=o.user_id ${st ? 'where o.status=$1' : ''} order by o.id desc limit 500`, st ? [st] : []);
  res.json(r.rows.map(o => orderOut(o, true)));
}));
app.patch('/api/admin/orders/:id', h(async (req, res) => {
  needAdmin(req);
  const b = req.body || {}, id = int(req.params.id, 0, 1e9);
  const r0 = await q('select * from orders where id=$1', [id]); const o = r0.rows[0];
  if (!o) throw new HttpError(404, 'الطلب غير موجود');
  const status = b.status !== undefined ? b.status : o.status;
  if (!STATUSES.includes(status)) throw bad('حالة غير معروفة');
  /* البضاعة لا تخرج من عند المنتج إلا بعد تأكيدين من التاجر: في التطبيق، ثم على واتساب */
  const wa = b.whatsapp_confirmed !== undefined ? (b.whatsapp_confirmed ? (o.whatsapp_confirmed_at || new Date()) : null) : o.whatsapp_confirmed_at;
  if (status !== o.status && ['confirmed', 'shipped', 'delivered'].includes(status) && !o.buyer_confirmed_at)
    throw bad('لا يُؤكَّد الطلب ولا يُشحن قبل موافقة التاجر على المبلغ النهائي في التطبيق');
  if (status !== o.status && ['shipped', 'delivered'].includes(status) && !wa)
    throw bad('لا يُشحن الطلب قبل وصول تأكيد التاجر على واتساب');
  const fin = b.final_total !== undefined ? (b.final_total === '' || b.final_total === null ? null : money(b.final_total)) : o.final_total;
  if (status === 'quoted' && fin == null) throw bad('اكتب المبلغ النهائي قبل إرسال العرض للتاجر');
  if (o.buyer_confirmed_at && fin !== null && Number(fin) !== Number(o.final_total)) throw bad('التاجر وافق على هذا المبلغ، لا يمكن تغييره');
  await q('update orders set status=$2, admin_note=$3, final_total=$4, whatsapp_confirmed_at=$5, updated_at=now() where id=$1',
    [id, status, b.admin_note !== undefined ? str(b.admin_note, 1000) : o.admin_note, fin, wa]);
  res.json({ ok: true });
}));
app.put('/api/admin/settings', h(async (req, res) => {
  needAdmin(req);
  const b = req.body || {};
  const v = { store_name: str(b.store_name, 60) || 'إيبلا شوب جملة', whatsapp: normPhone(b.whatsapp) || '', about: str(b.about, 600) };
  await q(`insert into settings (key, value) values ('public', $1) on conflict (key) do update set value=excluded.value`, [JSON.stringify(v)]);
  res.json({ ok: true });
}));

/* --- static front-end --- */
app.use(express.static(PUBLIC, { index: 'index.html', maxAge: '1h' }));
app.use('/api', (req, res) => res.status(404).json({ error: 'غير موجود' }));
app.use((req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));
app.use((err, req, res, next) => {
  if (!(err instanceof HttpError)){ console.error(err); if (err.type === 'entity.too.large') err = new HttpError(413, 'الملف كبير جدًا'); }
  res.status(err.status || 500).json({ error: err.status ? err.message : 'خطأ في الخادم، حاول مرة أخرى' });
});

if (require.main === module){
  migrate().then(() => { setInterval(housekeeping, 10 * 60000).unref(); app.listen(PORT, '127.0.0.1', () => console.log('eblashop-jumla on :' + PORT)); })
    .catch(e => { console.error(e); process.exit(1); });
}
module.exports = { app, migrate, pool, normPhone, productOut, canSeePrices };
