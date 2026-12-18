/* إيبلا شوب · الخادم التجريبي
   Node + PostgreSQL. يخدم واجهة التطبيق، ويحفظ كل البيانات في قاعدة واحدة يشترك فيها كل الأجهزة،
   ويطبّق الصلاحيات حسب الدور: مالك، موظف، مندوب، وكيل، مورد، زبون. */
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const { Pool } = require('pg');
const L = require('./logic');

const PORT = process.env.PORT || 10100;
const DB_URL = process.env.DATABASE_URL || 'postgres://postgres@127.0.0.1:5432/eblashop_jumla';
const OWNER_PHONE = L.normPhone(process.env.OWNER_PHONE || '0983413525');
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';
const WWW = path.join(__dirname, '..', 'www-server');
let F = null;
const SITE_URL = String(process.env.SITE_URL || 'https://jumla.eblashop.com').replace(/\/+$/, '');
const SESSION_DAYS = 180;

const pool = new Pool({
  connectionString: DB_URL,
  ssl: /render\.com|sslmode=require/.test(DB_URL) ? { rejectUnauthorized: false } : false,
  max: 5
});
const q = (text, params) => pool.query(text, params);

/* ---------- storage ---------- */
let lastTs = 0;
function stamp(){ const t = Date.now(); lastTs = t > lastTs ? t : lastTs + 1; return lastTs; }

async function migrate(){
  await q(`create table if not exists docs (
    coll text not null, id text not null, data jsonb not null, dev text, updated bigint not null,
    deleted boolean not null default false, primary key (coll, id))`);
  await q('create index if not exists docs_updated on docs (updated)');
  await q('create index if not exists docs_dev on docs (coll, dev)');
  await q("create index if not exists docs_uid on docs ((data->>'uid')) where coll in ('orders', 'returns')");
  await q('create table if not exists images (id text primary key, mime text not null, data bytea not null, created bigint not null)');
  await q('create table if not exists sessions (token text primary key, uid text not null, created bigint not null)');
  await q('create table if not exists counters (name text primary key, n bigint not null)');
  await q("create index if not exists docs_uid2 on docs ((data->>'uid')) where coll in ('orders', 'returns', 'notes')");
  const r = await q('select coalesce(max(updated), 0) as m from docs'); lastTs = Math.max(lastTs, Number(r.rows[0].m));
}
async function getDoc(coll, id){ const r = await q('select data, dev, deleted from docs where coll=$1 and id=$2', [coll, id]); return r.rows[0] ? Object.assign({ _dev: r.rows[0].dev, _deleted: r.rows[0].deleted }, r.rows[0].data) : null; }
async function putDoc(coll, id, data, dev, deleted){
  const clean = Object.assign({}, data); delete clean._dev; delete clean._deleted;
  const ts = stamp();
  await q(`insert into docs (coll, id, data, dev, updated, deleted) values ($1,$2,$3,$4,$5,$6)
           on conflict (coll, id) do update set data=excluded.data, updated=excluded.updated, deleted=excluded.deleted,
           dev=coalesce(docs.dev, excluded.dev)`, [coll, id, clean, dev || null, ts, !!deleted]);
  return ts;
}
async function listDocs(coll, since){
  const r = since ? await q('select id, data, dev, deleted, updated from docs where coll=$1 and updated>$2', [coll, since])
                  : await q('select id, data, dev, deleted, updated from docs where coll=$1 and not deleted', [coll]);
  return r.rows;
}
/* طلبات الزبون وحده: لا نقرأ كل الطلبات مع كل فتح للتطبيق */
async function listMine(coll, dev, uid, since){
  if (!dev && !uid) return [];
  const r = await q(`select id, data, dev, deleted, updated from docs where coll=$1 and ((dev = $2 and $2 <> '') or (data->>'uid' = $3 and $3 <> '')) and ` + (since ? 'updated > $4' : 'not deleted and $4 = 0'), [coll, dev || '', uid || '', since || 0]);
  return r.rows;
}
async function nextNum(name, start){
  const r = await q(`insert into counters (name, n) values ($1, $2) on conflict (name) do update set n = counters.n + 1 returning n`, [name, start]);
  return Number(r.rows[0].n);
}
async function kv(id){ const d = await getDoc('kv', id); if (d){ delete d._dev; delete d._deleted; } return d || {}; }

/* ---------- images: data URLs inside documents become /img/<id> ---------- */
function realImage(buf, kind){
  if (kind === 'png') return buf.length > 8 && buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
  if (kind === 'webp') return buf.length > 12 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP';
  return buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8;
}
async function saveImage(dataUrl, max){
  const m = /^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/.exec(dataUrl || '');
  if (!m) return '';
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > (max || 3 * 1024 * 1024)) return '';
  if (!realImage(buf, m[2])) return '';
  /* المعرّف من محتوى الصورة: الصورة نفسها تُخزَّن مرة واحدة مهما تكرر رفعها، ولا يُخمَّن دون الصورة */
  const id = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24);
  await q('insert into images (id, mime, data, created) values ($1,$2,$3,$4) on conflict (id) do update set created = excluded.created', [id, m[2] === 'jpg' ? 'image/jpeg' : m[1], buf, Date.now()]);
  return '/img/' + id;
}
/* حقول الصور التي يرسلها الزبائن: نقبل فقط صورة مرفوعة عندنا (/img/…) */
function safeImg(v){ return typeof v === 'string' && /^\/img\/[\w-]{4,40}$/.test(v) ? v : ''; }
async function liftImages(v, depth, max){
  depth = depth || 0;
  if (depth > 4 || v === null || v === undefined) return v;
  if (typeof v === 'string') return v.indexOf('data:image/') === 0 ? await saveImage(v, max) : v;
  if (Array.isArray(v)){ const out = []; for (const x of v) out.push(await liftImages(x, depth + 1, max)); return out; }
  if (typeof v === 'object'){ const out = {}; for (const k of Object.keys(v)) out[k] = await liftImages(v[k], depth + 1, max); return out; }
  return v;
}
const hasImage = v => JSON.stringify(v === undefined ? null : v).indexOf('data:image/') > -1;
const GUEST_IMG = 2 * 1024 * 1024;
/* صور الزوار والزبائن: حد لكل جهاز، ولكل عنوان إنترنت، وسقف يومي للموقع كله */
let imgDay = '', imgN = 0, imgWarned = '';
function guestImgBlocked(req, who){
  const day = new Date().toISOString().slice(0, 10);
  if (day !== imgDay){ imgDay = day; imgN = 0; }
  if (throttled('img:' + who, 6) || ipFlood(req, 'img', 12)) return true;
  if (++imgN > 400){ if (imgWarned !== day){ imgWarned = day; notify('تنبيه: رُفعت اليوم أكثر من 400 صورة من الزوار، فأُوقف رفع صور الزوار حتى الغد. قد تكون محاولة إغراق.').catch(() => {}); } return true; }
  return false;
}

/* ---------- users & sessions ---------- */
function hashPass(pass, salt){ salt = salt || crypto.randomBytes(12).toString('hex'); return salt + ':' + crypto.scryptSync(String(pass), salt, 32).toString('hex'); }
function checkPass(pass, stored){ if (!stored) return false; const [salt, h] = stored.split(':'); const x = crypto.scryptSync(String(pass), salt, 32).toString('hex'); return crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h)); }
function publicUser(u){ if (u && u.role === 'cust') return F ? F.custPublic(u) : null; return u ? { phone: u.phone, name: u.name, role: u.role, sup: u.sup || '', active: !!u.pass, invited: !!(u.invite && u.invite.exp > Date.now()) } : null; }
async function ensureOwner(){
  const u = await getDoc('users', OWNER_PHONE);
  if (!u) await putDoc('users', OWNER_PHONE, { phone: OWNER_PHONE, name: 'صاحب إيبلا شوب', role: 'owner', pass: OWNER_PASSWORD ? hashPass(OWNER_PASSWORD) : '' });
  else if (!u.pass && OWNER_PASSWORD){ u.pass = hashPass(OWNER_PASSWORD); await putDoc('users', OWNER_PHONE, u); }
}
async function auth(req){
  const h = req.get('authorization') || '';
  const tok = /^Bearer (\w{20,})$/.exec(h);
  req.dev = String(req.get('x-dev') || '').replace(/[^\w-]/g, '').slice(0, 64);
  if (!tok) return null;
  const r = await q('select uid, created from sessions where token=$1', [tok[1]]);
  if (!r.rows[0]) return null;
  if (Number(r.rows[0].created) < Date.now() - SESSION_DAYS * 86400000){ await q('delete from sessions where token=$1', [tok[1]]); return null; }
  const u = await getDoc('users', r.rows[0].uid);
  if (!u || u._deleted || !u.pass) return null;
  return u;
}

/* ---------- seed ---------- */
async function seed(){
  const set = await getDoc('kv', 'set');
  if (!set){
    const png = fs.readFileSync(path.join(__dirname, 'seed', 'sham-qr.png'));
    await q('insert into images (id, mime, data, created) values ($1,$2,$3,$4) on conflict do nothing', ['shamqr', 'image/png', png, Date.now()]);
    await putDoc('kv', 'set', L.defaultSettings(OWNER_PHONE));
  }
  if (!await getDoc('kv', 'sups')) await putDoc('kv', 'sups', { M001: 'المورد 1' });
  for (const id of ['stock', 'ready']) if (!await getDoc('kv', id)) await putDoc('kv', id, {});
}

/* ---------- سجل التعديلات: من فعل ماذا ومتى (يراه المالك فقط) ---------- */
async function audit(me, act, t, d){
  try {
    const at = Date.now();
    await putDoc('audit', at.toString(36) + crypto.randomBytes(3).toString('hex'), { at, by: me ? me.phone : '', name: me ? me.name : '', role: me ? me.role : '', act, t: String(t || '').slice(0, 60), d: String(d || '').slice(0, 400) });
  } catch (e) { console.error('audit', e.message); }
}
const ST_AR = { dep: 'بانتظار التأكيد', new: 'جديد', prep: 'قيد التجهيز', way: 'عند شركة الشحن', done: 'وصل', cancel: 'ملغى' };
const shortV = (k, v) => /pin|pass|token/i.test(k) ? '***' : v === undefined || v === null || v === '' ? '—' : typeof v === 'object' ? '…' : String(v).slice(0, 40);
function changedKeys(a, b){ const ks = new Set(Object.keys(a || {}).concat(Object.keys(b || {}))); return Array.from(ks).filter(k => k[0] !== '_' && k !== 'mine' && JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k])); }
const diffTxt = (ks, cur, data) => ks.slice(0, 8).map(k => k + ': ' + shortV(k, (cur || {})[k]) + ' ← ' + shortV(k, (data || {})[k])).join(' · ');
async function auditEdit(me, coll, id, cur, data, del){
  const ks = changedKeys(cur, data); if (!ks.length && !del) return;
  if (coll === 'orders'){
    if (data.status !== cur.status) await audit(me, 'غيّر حالة طلب', id, (ST_AR[cur.status] || cur.status) + ' ← ' + (ST_AR[data.status] || data.status));
    if (data.depOk && !cur.depOk) await audit(me, cur.dep ? 'أكّد تحويل طلب' : 'سجّل تأكيد الزبون على واتساب', id, '');
    const rest = ks.filter(k => k !== 'status' && k !== 'depOk' && k !== 'ts');
    if (rest.length) await audit(me, 'عدّل طلبًا', id, diffTxt(rest, cur, data));
    return;
  }
  if (coll === 'products') return audit(me, del ? 'حذف منتجًا' : cur && !cur._deleted ? 'عدّل منتجًا' : 'أضاف منتجًا', id, String(data.n || (cur && cur.n) || '').slice(0, 60) + (cur && !del ? ' · ' + diffTxt(ks.filter(k => ['n', 'p', 'ps', 'o', 'sup', 'cat', 'w', 'brand'].includes(k)), cur, data) : ''));
  if (coll === 'kv'){
    const names = { set: 'الإعدادات', sups: 'الموردين', supperm: 'صلاحيات الموردين', stock: 'المخزون', ready: 'تجهيز الطلبات', contracts: 'عقود الموردين' };
    return audit(me, 'عدّل ' + (names[id] || id), id, id === 'set' ? diffTxt(ks, cur, data) : ks.length + ' تغيير');
  }
  const cn = { reqs: 'طلب «اطلبه منا»', fb: 'ملاحظة زبون', returns: 'طلب إرجاع', reviews: 'تقييمًا', qa: 'سؤالًا' };
  return audit(me, 'عدّل ' + (cn[coll] || coll), id, diffTxt(ks, cur, data));
}

/* ---------- إشعارات داخل التطبيق للزبون (حالة الطلب، النقاط، عودة منتج للتوفر) ---------- */
async function note(dev, uid, text, kind, ref){
  if (dev && String(dev).indexOf('staff:') === 0) dev = '';
  if (!dev && !uid) return;
  try {
    const at = Date.now();
    await putDoc('notes', 'n' + at.toString(36) + crypto.randomBytes(3).toString('hex'), { t: String(text).slice(0, 240), k: kind || '', ref: ref || '', at, uid: uid || '' }, dev || null);
  } catch (e) { console.error('note', e.message); }
}
const ST_TXT = { prep: 'قيد التجهيز والفحص', way: 'سلّمناه لشركة الشحن وهو في الطريق إليك', done: 'وصل إليك، شكرًا لك', cancel: 'أُلغي' };
async function orderNotes(cur, o){
  if (o.depOk && !cur.depOk) await note(cur._dev, o.uid || '', cur.dep ? 'وصلنا تحويل طلبك ' + o.no + ' وتم تأكيده' : 'تم تأكيد طلبك ' + o.no + ' وسنبدأ تجهيزه', 'order', o.no);
  if (o.trk && o.trk !== cur.trk) await note(cur._dev, o.uid || '', 'رقم شحنة طلبك ' + o.no + ': ' + o.trk + (o.carrierName ? ' · ' + o.carrierName : ''), 'order', o.no);
  if (o.status !== cur.status && ST_TXT[o.status]) await note(cur._dev, o.uid || '', 'طلبك ' + o.no + ' ' + ST_TXT[o.status], 'order', o.no);
}

/* ---------- telegram ---------- */
async function tgCall(token, method, body){
  const r = await fetch('https://api.telegram.org/bot' + token + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(10000) });
  return r.json();
}
async function notify(text){
  const at = Date.now();
  await putDoc('tg', String(at) + crypto.randomBytes(2).toString('hex'), { t: text, at });
  /* الإشعار يُحفظ أولًا، وإرساله إلى تلغرام لا يُنتظر: تأخر تلغرام لا يؤخر رد الزبون (البند 37) */
  kv('tgcfg').then(c => c.token && c.chat ? tgCall(c.token, 'sendMessage', { chat_id: c.chat, text }) : null).catch(e => console.error('telegram', e.message));
}

/* ---------- visibility ---------- */
/* حالة التاجر (الجملة): تحدد هل تصله الأسعار، وأي سعر (محلي أو تصدير) */
const trOf = me => me && me.role === 'cust' && F ? F.trOf(me) : null;
async function visible(me, dev, since){
  const role = me ? (me.role === 'cust' ? 'customer' : me.role) : 'customer';
  const staffy = role === 'owner' || role === 'staff';
  const out = [];
  const add = (coll, rows, map) => rows.forEach(r => {
    const d = map ? map(r) : r.data;
    if (d === null) return;
    out.push({ coll, id: r.id, data: d, deleted: r.deleted || false });
  });
  const products = await listDocs('products', since);
  const sups = await kv('sups');
  if (role === 'supplier') add('products', products, r => r.data.sup === me.sup ? r.data : null);
  else { const trOn = !!((((await kv('set')).ship || {}).tr || {}).on), tr = trOf(me); add('products', products, r => L.productFor(role, r.data, { orig: trOn, tr })); }
  const kvRows = await listDocs('kv', since);
  let setRow = null;
  kvRows.forEach(r => {
    if (r.id === 'tgcfg') return;
    if (r.id === 'contracts'){
      const list = Array.isArray(r.data.list) ? r.data.list : [];
      if (role === 'owner') out.push({ coll: 'kv', id: 'contracts', data: { list } });
      else if (role === 'supplier') out.push({ coll: 'kv', id: 'contracts', data: { list: list.filter(c => c && c.sup === me.sup) } });
      return;
    }
    if (!staffy && (r.id === 'draws' || r.id === 'supperm' && role !== 'supplier')) return;
    if (r.id === 'supperm' && role === 'supplier'){ out.push({ coll: 'kv', id: 'supperm', data: { [me.sup]: r.data[me.sup] || 'view' } }); return; }
    if (r.id === 'set') setRow = r.data;
    else if (r.id === 'sups') out.push({ coll: 'kv', id: 'sups', data: staffy ? r.data : role === 'supplier' ? { [me.sup]: r.data[me.sup] || me.sup } : {} });
    else if (r.id === 'ready' && role === 'customer') return;
    else out.push({ coll: 'kv', id: r.id, data: r.data });
  });
  if (setRow) out.push({ coll: 'kv', id: 'set', data: await publicSet(role, me, setRow, since ? null : products) });
  const myUid = me && me.role === 'cust' ? me.phone : '';
  const orders = role === 'customer' ? await listMine('orders', dev, myUid, since) : await listDocs('orders', since);
  const allProds = role === 'supplier' && since ? await listDocs('products') : products;
  /* المورد يرى ما أُعيد من قطعه، ليُخصم من كشفه */
  let backQty = null;
  if (role === 'supplier'){
    backQty = {};
    (await listDocs('returns')).forEach(r => { const d = r.data; if (d.type === 'rf' && d.st !== 'rej') backQty[d.order + '|' + d.item] = (backQty[d.order + '|' + d.item] || 0) + (Number(d.qty) || 1); });
  }
  add('orders', orders, r => {
    const o = L.orderFor(role, me, dev, r, allProds);
    if (o && backQty) o.items = o.items.map(it => backQty[o.no + '|' + it.id] ? Object.assign({}, it, { rq: Math.min(it.q, backQty[o.no + '|' + it.id]) }) : it);
    return o;
  });
  if (role === 'owner' || role === 'staff'){
    for (const c of ['reqs', 'fb', 'returns', 'reviews', 'qa', 'supedits']) add(c, await listDocs(c, since));
  } else {
    if (role === 'customer') add('returns', await listMine('returns', dev, myUid, since), r => (r.dev === dev && dev) || (myUid && r.data.uid === myUid) ? r.data : null);
    if (role === 'customer') add('notes', await listMine('notes', dev, myUid, since));
    /* التقييم المنشور: بلا رقم صاحبه، وبمعرّف لا يدل عليه (حتى للتقييمات القديمة التي كان معرّفها يحوي الرقم) */
    (await listDocs('reviews', since)).forEach(r => {
      const id = r.id.indexOf(':') > -1 ? 'rv' + crypto.createHash('sha256').update('ebla-review:' + r.id).digest('hex').slice(0, 16) : r.id;
      if (!r.data.ok || r.deleted) return;
      out.push({ coll: 'reviews', id, data: Object.assign({}, r.data, { uid: undefined }), deleted: false });
    });
    add('qa', await listDocs('qa', since), r => r.data.a && r.data.ok !== false ? r.data : null);
    if (role === 'supplier') add('supedits', await listDocs('supedits', since), r => r.data.sup === me.sup ? r.data : null);
  }
  if (role === 'owner'){
    add('tg', (await listDocs('tg', since)).sort((a, b) => Number(a.updated) - Number(b.updated)).slice(-60));
    /* قائمة الفريق للفريق فقط. الزبائن لهم صفحتهم (‎/api/custs) */
    add('users', await listDocs('users', since), r => r.data.role === 'cust' ? null : publicUser(r.data));
    if (!since || (await listDocs('votes', since)).length) out.push({ coll: 'kv', id: 'votecounts', data: L.countVotes((await listDocs('votes')).map(r => r.data)) });
    if (!since || (await listDocs('miss', since)).length) out.push({ coll: 'kv', id: 'miss', data: Object.fromEntries((await listDocs('miss')).map(r => [r.data.q, r.data.n])) });
    const c = await kv('tgcfg');
    if (!since || kvRows.some(r => r.id === 'tgcfg')) out.push({ coll: 'kv', id: 'tgstate', data: { token: !!c.token, bot: c.bot || '', chat: !!c.chat } });
  }
  return out;
}

/* إعدادات المتجر كما تصل لغير الفريق: بلا رموز الموردين في قواعد الشحن، وللمورد عمولته وحده */
async function publicSet(role, me, set, products){
  const o = L.settingsFor(role, set);
  if (role === 'owner' || role === 'staff') return o;
  const rules = o.ship && Array.isArray(o.ship.rules) ? o.ship.rules : [];
  if (rules.some(r => r && r.t === 'sup')){
    const rows = products || await listDocs('products');
    o.ship = Object.assign({}, o.ship, { rules: rules.map(r => r && r.t === 'sup' ? Object.assign({}, r, { t: 'prod', ids: rows.filter(x => (r.ids || []).indexOf(x.data.sup) > -1).map(x => x.id) }) : r) });
  }
  if (role === 'supplier' && me && L.supHasComm(set, me.sup)) o.myComm = L.commOf(set, me.sup);
  return o;
}

/* ---------- app ---------- */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set('x-content-type-options', 'nosniff').set('referrer-policy', 'same-origin').set('x-frame-options', 'SAMEORIGIN');
  if (req.secure) res.set('strict-transport-security', 'max-age=15552000');
  next();
});
/* سياسة المحتوى: لا يعمل في الصفحة إلا كود التطبيق نفسه (بصمة كل سكربت)، فأي نص يُحقن في الصفحة لا يُنفَّذ */
let CSP = '', CSP_AT = 0;
/* البند 140: ملفات ‎/js/‎ (كود الإدارة والقاموس الإنجليزي) تُحمَّل عند الحاجة من موقعنا نفسه ومن هذا المجلد وحده، لا من مجلد الصور المرفوعة */
function cspHeader(req){
  const base = cspBase(); if (!base) return '';
  const host = String(req && req.get('host') || '').toLowerCase();
  return base.replace('/*JS*/', /^[a-z0-9.-]+(:\d+)?$/.test(host) ? ' ' + (req.secure ? 'https' : 'http') + '://' + host + '/js/' : '');
}
function cspBase(){
  let st; try { st = fs.statSync(path.join(WWW, 'index.html')); } catch (e) { return ''; }
  if (st.mtimeMs !== CSP_AT){
    const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
    const hashes = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g)).map(m => "'sha256-" + crypto.createHash('sha256').update(m[1], 'utf8').digest('base64') + "'");
    CSP = "default-src 'self'; script-src " + (hashes.join(' ') || "'none'") + "/*JS*/; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
    CSP_AT = st.mtimeMs;
  }
  return CSP;
}
app.use(express.json({ limit: '12mb' }));
const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'خطأ في الخادم' }); });
const bad = (res, msg, code) => res.status(code || 400).json({ error: msg });

app.get('/healthz', (req, res) => res.json({ ok: true }));

app.get('/api/boot', wrap(async (req, res) => {
  const me = await auth(req);
  res.json({ now: lastTs, me: publicUser(me), docs: await visible(me, req.dev, 0) });
}));
app.get('/api/pull', wrap(async (req, res) => {
  const me = await auth(req); let since = Number(req.query.since) || 0;
  const now = lastTs;
  /* تغيّرت حالة التاجر (موافقة أو إيقاف) بعد آخر سحب: نرسل كل المنتجات من جديد بالأسعار الصحيحة له */
  const tr = trOf(me); if (tr && tr.at && tr.at >= since) since = 0;
  res.json({ now, me: publicUser(me), docs: await visible(me, req.dev, since), full: !since || undefined });
}));

/* login / invites */
const tries = new Map();
function throttled(key, max){ const t = tries.get(key) || { n: 0, at: Date.now() }; if (Date.now() - t.at > 15 * 60000){ t.n = 0; t.at = Date.now(); } t.n++; tries.set(key, t); return t.n > (max || 8); }
setInterval(() => { const now = Date.now(); for (const [k, t] of tries) if (now - t.at > 15 * 60000) tries.delete(k); }, 10 * 60000).unref();
const ipOf = req => String(req.ip || '').slice(0, 60);
/* حد لكل عنوان إنترنت على الطلبات المفتوحة للجميع (معرّف الجهاز يرسله الزبون فلا يكفي وحده) */
const ipFlood = (req, what, max) => throttled('ip:' + what + ':' + ipOf(req), max);
/* تنفيذ بالدور: كل ما يغيّر رصيد الزبون (طلب، نقاط، تعديل الحساب) يمر واحدًا بعد الآخر */
let chain = Promise.resolve();
function serial(fn){ const run = chain.then(fn, fn); chain = run.catch(() => {}); return run; }
async function newSession(u){ const token = crypto.randomBytes(24).toString('hex'); await q('insert into sessions (token, uid, created) values ($1,$2,$3)', [token, u.phone, Date.now()]); return token; }
const devKey = req => { const d = String(req.get('x-dev') || '').replace(/[^\w-]/g, '').slice(0, 64); return d ? crypto.createHash('sha256').update('ebla-dev:' + d).digest('hex').slice(0, 20) : ''; };
const lockTold = new Map();
async function rememberDev(u, dk){
  if (!dk) return false;
  const devs = Array.isArray(u.devs) ? u.devs : [];
  if (devs.indexOf(dk) > -1) return false;
  u.devs = devs.concat([dk]).slice(-8);
  return true;
}
app.post('/api/login', wrap(async (req, res) => {
  const phone = L.normPhone(req.body.phone), pass = String(req.body.pass || '');
  if (throttled('login:' + phone + ':' + ipOf(req), 5) || ipFlood(req, 'login', 80)) return bad(res, 'محاولات كثيرة، انتظر ربع ساعة', 429);
  const u = await getDoc('users', phone);
  const dk = devKey(req), known = !!(u && !u._deleted && dk && Array.isArray(u.devs) && u.devs.indexOf(dk) > -1);
  /* سقف المحاولات على الرقم كله يحمي من التخمين من عناوين كثيرة، لكنه لا يقفل جهازًا دخل به صاحب الحساب من قبل */
  if (!known && throttled('loginp:' + phone, 40)){
    if (u && !u._deleted && u.role !== 'cust' && (lockTold.get(phone) || 0) < Date.now() - 15 * 60000){ lockTold.set(phone, Date.now()); notify('تنبيه أمان: محاولات دخول خاطئة كثيرة على حساب ' + (u.name || phone) + ' (' + (L.ROLES[u.role] || u.role) + '). الدخول من أجهزته المعروفة ما زال يعمل.').catch(() => {}); }
    return bad(res, 'محاولات كثيرة، انتظر ربع ساعة', 429);
  }
  if (!u || u._deleted || !checkPass(pass, u.pass)) return bad(res, 'رقم الهاتف أو كلمة السر غير صحيحة', 401);
  if (u.role !== 'cust' && !L.ROLES[u.role]) return bad(res, 'أُلغي هذا الدور بعد اعتماد شركة الشحن. راجع صاحب المتجر', 403);
  const fresh = await rememberDev(u, dk);
  if (fresh) await putDoc('users', phone, u);
  if (u.role !== 'cust'){
    await audit(u, fresh ? 'دخل إلى اللوحة من جهاز جديد' : 'دخل إلى اللوحة', '', '');
    if (fresh) notify('دخول إلى لوحة الإدارة من جهاز جديد: ' + (u.name || phone) + ' · ' + (L.ROLES[u.role] || u.role) + ' · ' + ipOf(req)).catch(() => {});
  }
  res.json({ token: await newSession(u), me: publicUser(u) });
}));
app.post('/api/logout-all', wrap(async (req, res) => {
  const me = await auth(req); if (!me) return bad(res, 'سجّل الدخول أولًا', 401);
  await q('delete from sessions where uid=$1', [me.phone]);
  res.json({ token: await newSession(me), me: publicUser(me) });
}));
app.get('/api/audit', wrap(async (req, res) => {
  const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
  const before = Number(req.query.before) || Date.now() + 1000, lim = Math.min(300, Number(req.query.limit) || 150);
  const r = await q("select data from docs where coll='audit' and (data->>'at')::bigint < $1 order by (data->>'at')::bigint desc limit $2", [before, lim]);
  res.json({ rows: r.rows.map(x => x.data) });
}));
app.post('/api/accept', wrap(async (req, res) => {
  const phone = L.normPhone(req.body.phone), code = String(req.body.code || '').trim(), pass = String(req.body.pass || '');
  if (throttled('accept:' + phone) || ipFlood(req, 'accept', 40)) return bad(res, 'محاولات كثيرة، انتظر ربع ساعة', 429);
  if (pass.length < 8) return bad(res, 'كلمة سر الفريق 8 أحرف على الأقل');
  const u = await getDoc('users', phone);
  if (!u || u._deleted || !u.invite || u.invite.exp < Date.now() || u.invite.code !== code) return bad(res, 'رمز الدعوة غير صحيح أو انتهت صلاحيته', 401);
  u.pass = hashPass(pass); delete u.invite; await rememberDev(u, devKey(req));
  await putDoc('users', phone, u);
  res.json({ token: await newSession(u), me: publicUser(u) });
}));
app.post('/api/logout', wrap(async (req, res) => {
  const tok = /^Bearer (\w+)$/.exec(req.get('authorization') || '');
  if (tok) await q('delete from sessions where token=$1', [tok[1]]);
  res.json({ ok: true });
}));
app.post('/api/password', wrap(async (req, res) => {
  const me = await auth(req); if (!me) return bad(res, 'سجّل الدخول أولًا', 401);
  if (!checkPass(String(req.body.old || ''), me.pass)) return bad(res, 'كلمة السر الحالية غير صحيحة', 401);
  const minLen = me.role === 'cust' ? 6 : 8;
  if (String(req.body.pass || '').length < minLen) return bad(res, 'كلمة السر ' + minLen + ' أحرف على الأقل');
  me.pass = hashPass(req.body.pass); await putDoc('users', me.phone, me);
  await q('delete from sessions where uid=$1', [me.phone]);
  res.json({ token: await newSession(me), me: publicUser(me) });
}));

/* team (owner only) */
app.post('/api/users', wrap(async (req, res) => {
  const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
  const phone = L.normPhone(req.body.phone), role = String(req.body.role || ''), name = String(req.body.name || '').trim().slice(0, 60);
  if (!/^09\d{8}$/.test(phone)) return bad(res, 'رقم الهاتف غير صحيح');
  if (!L.ROLES[role] || role === 'owner') return bad(res, 'الدور غير صحيح');
  if (name.length < 2) return bad(res, 'اكتب الاسم');
  const sups = await kv('sups');
  if (role === 'supplier' && !sups[req.body.sup]) return bad(res, 'اختر المورد');
  const old = await getDoc('users', phone);
  if (old && !old._deleted && old.role === 'owner') return bad(res, 'هذا رقم صاحب المتجر');
  const code = String(crypto.randomInt(100000, 1000000));
  const u = { phone, name, role, sup: role === 'supplier' ? req.body.sup : '', pass: old && !old._deleted ? old.pass : '', invite: { code, exp: Date.now() + 7 * 86400000 } };
  await putDoc('users', phone, u);
  await audit(me, 'أضاف أو دعا عضوًا للفريق', phone, name + ' · ' + (L.ROLES[role] || role));
  res.json({ user: publicUser(u), code });
}));
app.post('/api/users/delete', wrap(async (req, res) => {
  const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
  const phone = L.normPhone(req.body.phone);
  const u = await getDoc('users', phone); if (!u || u.role === 'owner') return bad(res, 'لا يمكن حذفه');
  if (u.role === 'cust') return bad(res, 'هذا حساب زبون وليس من الفريق');
  await putDoc('users', phone, u, null, true);
  await q('delete from sessions where uid=$1', [phone]);
  await audit(me, 'حذف عضوًا من الفريق', phone, u.name || '');
  res.json({ ok: true });
}));

/* telegram setup (owner only) */
app.post('/api/tg/token', wrap(async (req, res) => {
  const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
  const token = String(req.body.token || '').trim();
  if (!/^\d{5,}:[\w-]{20,}$/.test(token)) return bad(res, 'الرمز لا يشبه رمز بوت تلغرام');
  const r = await tgCall(token, 'getMe');
  if (!r.ok) return bad(res, 'تلغرام رفض الرمز، انسخه كاملًا من BotFather');
  await putDoc('kv', 'tgcfg', { token, bot: r.result.username, chat: '' });
  await audit(me, 'غيّر بوت إشعارات تلغرام', r.result.username, '');
  res.json({ bot: r.result.username });
}));
app.post('/api/tg/link', wrap(async (req, res) => {
  const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
  const c = await kv('tgcfg'); if (!c.token) return bad(res, 'أضف رمز البوت أولًا');
  const r = await tgCall(c.token, 'getUpdates', { limit: 50 });
  const msgs = (r.result || []).map(u => u.message || u.my_chat_member).filter(m => m && m.chat);
  const last = msgs[msgs.length - 1];
  if (!last) return bad(res, 'افتح البوت في تلغرام واضغط Start ثم أعد المحاولة');
  c.chat = String(last.chat.id); await putDoc('kv', 'tgcfg', c);
  await tgCall(c.token, 'sendMessage', { chat_id: c.chat, text: 'تم ربط إشعارات إيبلا شوب ✅' });
  res.json({ ok: true, name: last.chat.first_name || last.chat.title || '' });
}));
app.post('/api/tg/test', wrap(async (req, res) => {
  const me = await auth(req); if (!me || me.role !== 'owner') return bad(res, 'لصاحب المتجر فقط', 403);
  const c = await kv('tgcfg'); if (!c.token || !c.chat) return bad(res, 'اربط البوت أولًا');
  const r = await tgCall(c.token, 'sendMessage', { chat_id: c.chat, text: 'إشعار تجريبي من لوحة إيبلا شوب' });
  if (!r.ok) return bad(res, 'لم يصل الإشعار: ' + (r.description || ''));
  res.json({ ok: true });
}));

/* orders */
app.post('/api/orders', wrap(async (req, res) => {
  const done = await serial(async () => {
    const me = await auth(req);
    if (!req.dev && !me) return { err: 'جهاز غير معروف' };
    /* البند 34: كل محاولة شراء تحمل رمزًا فريدًا. إذا وصل الرمز نفسه مرة ثانية (ضاع الرد مع نت ضعيف فأعاد الزبون المحاولة)
       يرجع الطلب الأول نفسه ولا يُنشأ طلب جديد */
    const key = /^[A-Za-z0-9-]{16,64}$/.test(String((req.body || {}).key || '')) ? String(req.body.key) : '';
    if (key){
      const seen = await getDoc('idem', key);
      if (seen && seen.no && seen.dev === (req.dev || '')){
        const old = await getDoc('orders', seen.no);
        if (old){ const o0 = Object.assign({}, old); delete o0._dev; delete o0._deleted; return { o: o0, fin: !me && o0.uid ? await F.replayAuth(o0.uid) : {}, prods: null, replay: true }; }
      }
    }
    if (throttled('order:' + (req.dev || me.phone)) || ipFlood(req, 'order', 60)) return { err: 'طلبات كثيرة في وقت قصير، انتظر قليلًا', code: 429 };
    /* الجملة: الطلب للتجار المعتمدين فقط */
    const tr = trOf(me);
    if (!me || me.role !== 'cust') return { err: 'سجّل الدخول بحساب تاجر لتطلب', code: 401 };
    if (tr.st !== 'ok') return { err: tr.st === 'pending' ? 'حسابك بانتظار موافقة الإدارة. تصلك رسالة حين تتم الموافقة' : 'حسابك متوقف عن الطلب. راسلنا عبر واتساب', code: 403 };
    req.body = Object.assign({}, req.body || {}, { _kind: tr.kind, pay: 'cod', coupon: '', usePts: 0, pw: '' });
    const set = await kv('set'), stock = await kv('stock');
    const prods = Object.fromEntries((await listDocs('products')).map(r => [r.id, r.data]));
    const made = L.buildOrder(req.body || {}, prods, stock, set);
    if (made.error) return { err: made.error };
    const o = made.order;
    o.shot = safeImg(await liftImages(o.shot));
    const fin = await F.finalizeOrder(o, req.body || {}, me, set, prods);
    if (fin.error) return { err: fin.error };
    o.kind = tr.kind; o.shop = me.shop || ''; o.conf = true; o.status = 'dep'; o.ts = { dep: o.placed };
    o.no = 'JM-' + await nextNum('order', 1001);
    await putDoc('orders', o.no, o, req.dev || ('staff:' + me.phone));
    if (key) await putDoc('idem', key, { no: o.no, dev: req.dev || '', at: Date.now() });
    return { o, fin, prods };
  });
  if (done.err) return bad(res, done.err, done.code);
  const { o, fin, prods } = done;
  res.json({ order: Object.assign({ mine: true }, o), token: fin.token || '', me: fin.user || undefined });
  if (done.replay) return;
  /* الإشعار بعد الرد: تأخر تلغرام لا يؤخر الزبون ولا الطلبات التالية */
  notify(L.orderText(o, prods)).then(() => o.shot ? notify('إشعار تحويل مرفوع للطلب ' + o.no + ' · بانتظار تأكيدك') : null).catch(e => console.error('notify', e.message));
}));
/* وصول الشحنة: يسجّله الفريق بعد تأكيد شركة الشحن. لا رمز استلام. ما يُدفع عند الاستلام تحصّله الشركة وتحوّله لنا (by: ship) */
app.post('/api/orders/:no/deliver', wrap(async (req, res) => {
  const me = await auth(req); if (!me || !['owner', 'staff'].includes(me.role)) return bad(res, 'غير مسموح', 403);
  const o = await getDoc('orders', req.params.no); if (!o) return bad(res, 'الطلب غير موجود', 404);
  if (o.status === 'done' || o.status === 'cancel') return bad(res, 'الطلب مغلق');
  if (o.status !== 'way') return bad(res, 'سلّم الطلب لشركة الشحن أولًا', 422);
  if (throttled('deliver:' + o.no)) return bad(res, 'محاولات كثيرة لهذا الطلب', 429);
  const dev = o._dev;
  const due = Math.max(0, o.total - (o.dep || 0)), trk = String(req.body.trk || '').replace(/[<>&"']/g, '').trim().slice(0, 80);
  if (trk) o.trk = trk;
  /* المبلغ بالسنت (عملة التطبيق الداخلية)، والواجهة تعرضه بالدولار */
  o.payRec = due ? { m: 'cash', cur: 'ل.س', amt: String(Math.round(due)), by: 'ship', who: me.name } : { m: '', by: 'ship', who: me.name };
  o.status = 'done'; o.ts = o.ts || {}; o.ts.done = Date.now(); o.delivered = o.ts.done;
  await putDoc('orders', o.no, o, dev);
  await audit(me, 'سجّل وصول شحنة', o.no, L.payRecText(o));
  await note(dev, o.uid || '', 'طلبك ' + o.no + ' ' + ST_TXT.done, 'order', o.no);
  await notify('وصلت الشحنة ' + o.no + (o.trk ? ' (' + o.trk + ')' : '') + ' · ' + L.payRecText(o));
  res.json({ order: L.orderFor(me.role, me, req.dev, { id: o.no, data: o, dev }, null) });
}));
/* حوالة شركة الشحن وصلت: تُقفل ذمة الطلبات المسلَّمة التي كانت بانتظارها */
app.post('/api/orders-remit', wrap(async (req, res) => {
  const me = await auth(req); if (!me || !['owner', 'staff'].includes(me.role)) return bad(res, 'غير مسموح', 403);
  const nos = (Array.isArray(req.body.nos) ? req.body.nos : []).slice(0, 300).map(String);
  const now = Date.now(), done = []; let sum = 0;
  for (const no of nos){
    const o = await getDoc('orders', no);
    if (!o || o.status !== 'done' || !o.payRec || o.payRec.m !== 'cash' || o.payRec.handed) continue;
    const dev = o._dev; o.payRec.handed = now;
    await putDoc('orders', o.no, o, dev); done.push(o.no); sum += Math.max(0, o.total - (o.dep || 0));
  }
  if (done.length){
    await audit(me, 'سجّل وصول حوالة شركة الشحن', '', done.length + ' طلب · ' + L.usdT(sum));
    await notify('وصلت حوالة شركة الشحن: ' + done.length + ' طلب · ' + L.usdT(sum));
  }
  res.json({ nos: done, at: now });
}));

/* requests, feedback, returns: created by anyone, numbered here */
app.post('/api/create/:coll', wrap(async (req, res) => {
  const me = await auth(req), coll = req.params.coll;
  if (!['reqs', 'fb', 'returns'].includes(coll)) return bad(res, 'غير معروف', 404);
  if (!req.dev && !me) return bad(res, 'جهاز غير معروف');
  if (throttled(coll + ':' + (req.dev || me.phone)) || ipFlood(req, 'create', 60)) return bad(res, 'رسائل كثيرة في وقت قصير، انتظر قليلًا', 429);
  const made = L.buildCreate(coll, req.body || {});
  if (made.error) return bad(res, made.error);
  const teamUser = !!(me && ['owner', 'staff'].includes(me.role));
  if (coll === 'returns'){
    /* الخادم هو من يتحقق من الطلب والمهلة والقطعة والكمية، ويحسب المبلغ المُعاد */
    const o = await getDoc('orders', made.doc.order);
    if (!o || (o._dev !== req.dev && !(teamUser || (me && o.uid === me.phone)))) return bad(res, 'الطلب غير موجود');
    const chk = F.checkReturn(made.doc, o, (await listDocs('returns')).map(r => r.data), (await getDoc('products', made.doc.item)) || null, teamUser);
    if (chk.error) return bad(res, chk.error);
    made.doc.qty = chk.qty; made.doc.refund = chk.refund; made.doc.share = chk.share;
    made.doc.payer = F.retPayer(made.doc.reason); if (o.uid) made.doc.uid = o.uid;
  }
  if (!teamUser && hasImage(made.doc) && guestImgBlocked(req, req.dev || (me && me.phone) || ipOf(req))) return bad(res, 'صور كثيرة في وقت قصير، حاول بعد قليل أو راسلنا عبر واتساب', 429);
  const d = await liftImages(made.doc, 0, teamUser ? 0 : GUEST_IMG);
  if ('img' in d) d.img = safeImg(d.img);
  if ('photo' in d) d.photo = safeImg(d.photo);
  d.no = coll === 'reqs' ? 'RQ-' + await nextNum('req', 301) : coll === 'returns' ? 'R-' + await nextNum('ret', 2041) : 'F-' + await nextNum('fb', 1);
  await putDoc(coll, d.no, d, req.dev || ('staff:' + (me && me.phone)));
  await notify(L.createText(coll, d));
  res.json({ doc: d });
}));

/* small counters */
app.post('/api/vote', wrap(async (req, res) => {
  if (!req.dev) return bad(res, 'جهاز غير معروف');
  if (ipFlood(req, 'vote', 60)) return res.json({ ok: true });
  const cats = {}; Object.keys(req.body.cats || {}).slice(0, 40).forEach(k => { if (/^[a-z]{2,20}$/.test(k) && req.body.cats[k]) cats[k] = true; });
  await putDoc('votes', req.dev, { cats }, req.dev);
  res.json({ ok: true });
}));
app.post('/api/miss', wrap(async (req, res) => {
  const qq = String(req.body.q || '').trim().slice(0, 60); if (qq.length < 3) return res.json({ ok: true });
  if ((req.dev && throttled('miss:' + req.dev)) || ipFlood(req, 'miss', 60)) return res.json({ ok: true });
  const id = crypto.createHash('sha1').update(qq).digest('hex').slice(0, 16);
  const d = (await getDoc('miss', id)) || { q: qq, n: 0 }; d.n++;
  await putDoc('miss', id, { q: d.q, n: d.n });
  res.json({ ok: true });
}));

require('./ai').mount(app, { wrap, bad, auth, audit, throttled });
require('./cutout').mount(app, { wrap, bad, auth, throttled });

/* generic sync for edits: the server decides what each role may change */
app.post('/api/sync', wrap(async (req, res) => {
  const me = await auth(req), role = me ? (me.role === 'cust' ? 'customer' : me.role) : 'customer';
  const sups = await kv('sups'), perm = await kv('supperm');
  const changes = Array.isArray(req.body.changes) ? req.body.changes.slice(0, 200) : [];
  const out = [];
  const prods = Object.fromEntries((await listDocs('products')).map(r => [r.id, r.data]));
  for (const ch of changes){
    const coll = String(ch.coll || ''), id = String(ch.id || '').slice(0, 64);
    const cur = await getDoc(coll === 'kv' ? 'kv' : coll, id);
    const teamEdit = role === 'owner' || role === 'staff';
    if (!teamEdit && hasImage(ch.data) && guestImgBlocked(req, req.dev || (me && me.phone) || ipOf(req))) continue;
    const result = L.applyEdit({ role, me, dev: req.dev, coll, id, cur, next: ch.data, del: !!ch.deleted, prods, sups, perm });
    if (result.write){
      const data = await liftImages(result.write, 0, teamEdit ? 0 : GUEST_IMG);
      if (coll === 'orders' && role === 'customer') data.shot = safeImg(data.shot);
      await putDoc(coll, id, data, cur ? cur._dev : null, !!result.deleted);
      if (result.notify) await notify(result.notify);
      if (role !== 'customer'){
        await auditEdit(me, coll, id, cur, data, !!result.deleted);
        if (coll === 'orders' && cur) await orderNotes(cur, data);
        if (coll === 'reviews' && data.ok && !(cur && cur.ok) && data.uid) await note('', data.uid, 'نُشر تقييمك، شكرًا لك', 'rev', data.pid || '');
        if (coll === 'returns' && cur && data.st !== cur.st && (data.st === 'ok' || data.st === 'rej')) await note(cur._dev, cur.uid || '', data.st === 'ok' ? 'تمت الموافقة على طلب الإرجاع ' + cur.no : 'لم يُقبل طلب الإرجاع ' + cur.no + ' · راسلنا عبر واتساب للتفاصيل', 'ret', cur.order || '');
        if (coll === 'qa' && data.a && !(cur && cur.a) && cur) await note(cur._dev, '', 'أجبنا على سؤالك: ' + String(data.a).slice(0, 140), 'qa', data.pid || '');
      }
      if (coll === 'products') prods[id] = data;
    }
    const now = await getDoc(coll, id);
    if (now){
      const dev = now._dev, del = now._deleted; delete now._dev; delete now._deleted;
      let data = now;
      if (coll === 'orders') data = L.orderFor(role, me, req.dev, { id, data: now, dev }, null);
      else if (coll === 'kv' && id === 'set') data = await publicSet(role, me, now, null);
      else if (coll === 'products') data = L.productFor(role, now, { orig: !!((((await kv('set')).ship || {}).tr || {}).on), tr: trOf(me) });
      if (data !== null) out.push({ coll, id, data, deleted: del, rejected: !result.write });
    }
  }
  res.json({ now: lastTs, docs: out });
}));

F = require('./final')({ app, q, getDoc, putDoc, listDocs, kv, auth, bad, wrap, notify, hashPass, checkPass, newSession, throttled, liftImages, nextNum, L, safeImg, ipFlood, serial, audit, note });
require('./ops17')({ app, q, getDoc, putDoc, listDocs, kv, auth, bad, wrap, notify, throttled, serial });
app.get(['/privacy', '/terms'], (req, res) => res.redirect('/#' + req.path.slice(1)));

/* images and the app itself */
app.get('/img/:id', wrap(async (req, res) => {
  const r = await q('select mime, data from images where id=$1', [String(req.params.id).slice(0, 40)]);
  if (!r.rows[0]) return res.status(404).end();
  res.set('content-type', r.rows[0].mime).set('cache-control', 'public, max-age=31536000, immutable').send(r.rows[0].data);
}));
const SW_JS = `const C = 'jumla-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const keep = (req, res) => { if (res && res.ok){ const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (u.pathname === '/'){ e.respondWith(fetch(r).then(res => keep('/', res)).catch(() => caches.match('/').then(m => m || Response.error()))); return; }
  if (u.pathname.indexOf('/img/') === 0){ e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => keep(r, res)))); return; }
  if (/^\\/(fonts|sheikh|pwa|js)\\//.test(u.pathname)){ e.respondWith(caches.match(r).then(m => { const net = fetch(r).then(res => keep(r, res)).catch(() => m); return m || net; })); }
});`;
app.get('/sw.js', (req, res) => res.set('content-type', 'application/javascript; charset=utf-8').set('cache-control', 'no-cache').send(SW_JS));
app.use('/fonts', express.static(path.join(WWW, 'fonts'), { maxAge: '30d', immutable: true }));
/* اسم كل ملف فيه بصمة محتواه، فيُخزَّن في المتصفح سنة ويتغير اسمه مع كل تعديل */
app.use('/js', express.static(path.join(WWW, 'js'), { maxAge: '365d', immutable: true }));
app.use('/sheikh', express.static(path.join(WWW, 'sheikh'), { maxAge: '7d' }));
app.use('/pwa', express.static(path.join(WWW, 'pwa'), { maxAge: '1d' }));
app.get('/app.apk', (req, res) => { const f = path.join(__dirname, '..', 'downloads', 'eblashop-jumla.apk'); if (fs.existsSync(f)) res.download(f, 'eblashop-jumla.apk'); else res.status(404).send('قريبًا'); });
app.get('/', (req, res) => { const c = cspHeader(req); if (c) res.set('content-security-policy', c); res.set('cache-control', 'no-cache').sendFile(path.join(WWW, 'index.html')); });
app.get('/index.html', (req, res) => res.redirect('/'));

/* رابط المنتج ‎/p/<رمز>‎ ورابط الطلب ‎/o/<رقم>‎: يفتحان التطبيق نفسه، ومعاينة الرابط (واتساب، فيسبوك، جوجل) تأخذ اسم المنتج وصورته وسعره */
let PAGE = '', PAGE_AT = 0;
function pageHtml(){
  const f = path.join(WWW, 'index.html'); let st;
  try { st = fs.statSync(f); } catch (e) { return ''; }
  if (st.mtimeMs !== PAGE_AT){ PAGE = fs.readFileSync(f, 'utf8'); PAGE_AT = st.mtimeMs; }
  return PAGE;
}
const escA = s => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function sendPage(res, m){
  const html = pageHtml(); if (!html) return res.status(503).send('قريبًا');
  /* الصفحة تُفتح من ‎/p/…‎ أو ‎/o/…‎: المسارات النسبية (الخطوط والصور) تُحسب من جذر الموقع */
  const tags = '<base href="/"><meta name="description" content="' + escA(m.d) + '">' + (m.noindex ? '<meta name="robots" content="noindex">' : '')
    + '<meta property="og:type" content="' + (m.product ? 'product' : 'website') + '"><meta property="og:site_name" content="إيبلا شوب"><meta property="og:title" content="' + escA(m.t) + '">'
    + '<meta property="og:description" content="' + escA(m.d) + '"><meta property="og:image" content="' + escA(m.img) + '"><meta property="og:url" content="' + escA(m.url) + '">'
    + '<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="' + escA(m.url) + '">';
  const c = cspHeader(res.req); if (c) res.set('content-security-policy', c);
  res.status(m.status || 200).set('cache-control', 'no-cache').type('html').send(html.replace(/<!--META-->[\s\S]*?<!--\/META-->/, tags).replace(/<title>[^<]*<\/title>/, '<title>' + escA(m.t) + '</title>'));
}
const absUrl = u => /^https?:/.test(u || '') ? u : SITE_URL + (String(u || '').charAt(0) === '/' ? u : '/pwa/og.jpg');
app.get('/p/:code', wrap(async (req, res) => {
  const code = String(req.params.code || '').replace(/[^\w-]/g, '').slice(0, 40);
  const r = await q("select id, data from docs where coll='products' and not deleted and (upper(data->>'pub') = upper($1) or id = $1) limit 1", [code]);
  const p = r.rows[0] && !r.rows[0].data.hid && !r.rows[0].data.gone ? r.rows[0].data : null;
  if (!p) return sendPage(res, { t: 'إيبلا شوب · Ebla Shop', d: 'هذا المنتج غير متوفر حاليًا. تصفّح باقي منتجات إيبلا شوب.', img: SITE_URL + '/pwa/og.jpg', url: SITE_URL + '/', noindex: true, status: 404 });
  /* الجملة: لا سعر في معاينة الرابط، فالأسعار للتجار المعتمدين فقط */
  const desc = ('بالجملة للتجار · ' + String(p.d || '').replace(/\s+/g, ' ').trim()).slice(0, 180);
  sendPage(res, { t: String(p.n).slice(0, 90) + ' · إيبلا شوب جملة', d: desc, img: absUrl((p.imgs || [])[0]), url: SITE_URL + '/p/' + encodeURIComponent(p.pub || r.rows[0].id), product: true });
}));
app.get('/o/:no', (req, res) => sendPage(res, { t: 'طلبك في إيبلا شوب', d: 'افتح الرابط على الجهاز الذي طلبت منه، أو سجّل الدخول لترى طلبك.', img: SITE_URL + '/pwa/og.jpg', url: SITE_URL + '/', noindex: true }));
app.get('/robots.txt', (req, res) => res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /o/\nSitemap: ' + SITE_URL + '/sitemap.xml\n'));
app.get('/sitemap.xml', wrap(async (req, res) => {
  const rows = (await listDocs('products')).filter(r => !r.data.hid && !r.data.gone && r.data.pub);
  const urls = [SITE_URL + '/'].concat(rows.slice(0, 5000).map(r => SITE_URL + '/p/' + encodeURIComponent(r.data.pub)));
  res.type('application/xml').set('cache-control', 'public, max-age=3600').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => '<url><loc>' + escA(u) + '</loc></url>').join('\n') + '\n</urlset>\n');
}));
app.get('/favicon.ico', (req, res) => res.redirect(302, '/pwa/icon-192.png'));

(async () => {
  await migrate(); await ensureOwner(); await seed();
  app.listen(PORT, () => console.log('eblashop server on', PORT));
})().catch(e => { console.error(e); process.exit(1); });
