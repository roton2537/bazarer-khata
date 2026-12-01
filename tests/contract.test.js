// চুক্তি-পরীক্ষা: অ্যাপ যে RPC/টেবিল/কলাম ডাকে, ডেটাবেসে সেগুলো সত্যিই আছে।
// (ডেমো-মক ভুল পথ দেখাতে পারে; এটি আসল স্কিমার সঙ্গে কোড মেলায়।)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newDb } from './helpers.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const src = walk(join(root, 'src')).filter((f) => /\.jsx?$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');

test('অ্যাপের প্রতিটি rpc(...) ফাংশন ডেটাবেসে আছে', async () => {
  const names = [...new Set([...src.matchAll(/\brpc(?:Queued)?\(\s*'([a-z_]+)'/g)].map((m) => m[1]))];
  assert.ok(names.length > 20, 'RPC নাম খুঁজে পাওয়া যায়নি');
  const db = await newDb(true);
  const have = new Set((await db.query(`select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'`)).rows.map((r) => r.proname));
  const missing = names.filter((n) => !have.has(n));
  assert.deepEqual(missing, [], 'ডেটাবেসে নেই: ' + missing.join(', '));
});

test('অ্যাপ যে টেবিল সরাসরি পড়ে সেগুলো আছে এবং authenticated পড়তে পারে', async () => {
  const tables = [...new Set([...src.matchAll(/supabase\.from\('([a-z_]+)'\)/g)].map((m) => m[1]))];
  const db = await newDb(true);
  for (const t of tables) {
    const r = await db.query(`select has_table_privilege('authenticated', 'public.${t}', 'select') ok`);
    assert.equal(r.rows[0].ok, true, `${t}: authenticated পড়তে পারে না`);
  }
});

test('anon শুধু অনুমোদিত দুটি ফাংশন চালাতে পারে', async () => {
  const db = await newDb(true);
  const rows = (await db.query(`select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
     where n.nspname='public' and has_function_privilege('anon', p.oid, 'execute') order by 1`)).rows.map((r) => r.proname);
  assert.deepEqual(rows, ['group_name_by_code', 'preview_access_link']);
});

test('গোপন private টেবিল authenticated/anon পড়তে পারে না', async () => {
  const db = await newDb(true);
  const rows = (await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
     where n.nspname='private' and c.relkind='r' and (has_table_privilege('authenticated', c.oid, 'select') or has_table_privilege('anon', c.oid, 'select'))`)).rows;
  assert.deepEqual(rows, []);
});

test('public SECURITY DEFINER functions pin their search_path', async () => {
  const db = await newDb(true);
  const rows = (await db.query(`
    select p.proname, coalesce(array_to_string(p.proconfig, ','), '') config
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
  `)).rows;
  assert.ok(rows.length > 0, 'SECURITY DEFINER functions were not found');
  const missing = rows.filter((row) => !row.config.split(',').some((item) => item.startsWith('search_path=')));
  assert.deepEqual(missing.map((row) => row.proname), [], 'SECURITY DEFINER functions without pinned search_path');
});


test('settlement and payment workflows live in a dedicated navigation tab', () => {
  const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  const settlement = readFileSync(join(root, 'src/screens/Settlement.jsx'), 'utf8');
  const report = readFileSync(join(root, 'src/screens/Report.jsx'), 'utf8');
  assert.match(app, /import Settlement from '\.\/screens\/Settlement\.jsx'/);
  assert.match(app, /'\/settlement', 'wallet'/);
  assert.match(app, /r === '\/settlement'\) body = <Settlement \/>/);
  assert.match(settlement, /const myOwe = .*settlements/);
  assert.match(settlement, /const pendingIncoming = .*status === 'pending'/);
  assert.match(settlement, /const pendingOutgoing = .*status === 'pending'/);
  assert.match(settlement, /p_note|PaySheet/);
  assert.match(settlement, /setFilter/);
  assert.doesNotMatch(report, /পেমেন্ট হিস্ট্রি|পরিশোধের তালিকা/);
});

test('payment notes and pending confirmation remain visible in settlement history', () => {
  const settlement = readFileSync(join(root, 'src/screens/Settlement.jsx'), 'utf8');
  const report = readFileSync(join(root, 'src/screens/Report.jsx'), 'utf8');
  assert.match(report, /p_note: note\.trim\(\) \|\| null/);
  assert.match(settlement, /meta\(p\.id\)\.note/);
  assert.match(settlement, /confirm_payment/);
  assert.match(settlement, /reject_payment/);
  assert.match(settlement, /remind_payment/);
});


test('report date closure refreshes the ledger and respects the selected month', () => {
  const report = readFileSync(join(root, 'src/screens/Report.jsx'), 'utf8');
  assert.match(report, /await s\.reloadGroup\(\)/);
  assert.doesNotMatch(report, /await reload\(\)/);
  assert.match(report, /min=\{monthStart\}/);
  assert.match(report, /setSelectedDate\(s\.month === monthOf\(today\) \? today : monthStart\)/);
});

test('CSV export uses a real BOM and CRLF rows', () => {
  const report = readFileSync(join(root, 'src/screens/ReportInsights.jsx'), 'utf8');
  assert.match(report, /const csv = '\\uFEFF'.*join\('\\r\\n'\);/);
  assert.match(report, /CSV ডাউনলোড/);
  assert.doesNotMatch(report, /CSV \/ Excel ডাউনলোড/);
});

test('payment actions have one home and payment history lives only in settlement', () => {
  const home = readFileSync(join(root, 'src/screens/Home.jsx'), 'utf8');
  const settlement = readFileSync(join(root, 'src/screens/Settlement.jsx'), 'utf8');
  const insights = readFileSync(join(root, 'src/screens/ReportInsights.jsx'), 'utf8');
  assert.doesNotMatch(home, /confirm_payment|remind_payment/);
  assert.match(home, /href="#\/settlement"/);
  assert.doesNotMatch(settlement, /p\.status === 'pending' && p\.to === meId && !finalized && <div/);
  assert.doesNotMatch(settlement, /\+ অন্য পরিশোধ লিখুন/);
  assert.match(settlement, /cancelled/);
  assert.match(settlement, /expired/);
  assert.doesNotMatch(insights, /\{paymentRows\.length/);
});

test('mobile navigation and reconciliation use compact layouts', () => {
  const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  const home = readFileSync(join(root, 'src/screens/Home.jsx'), 'utf8');
  const css = readFileSync(join(root, 'src/khai-khai.css'), 'utf8');
  const insights = readFileSync(join(root, 'src/screens/ReportInsights.jsx'), 'utf8');
  assert.match(app, /secondaryTabs/);
  assert.match(app, /mobile-more-menu/);
  assert.match(home, /todayDhaka/);
  assert.match(css, /grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(css, /\.app\.chat-tab-page/);
  assert.match(insights, /report-member-mobile/);
});

test('monthly budget follows the selected ledger month', () => {
  const members = readFileSync(join(root, 'src/screens/Members.jsx'), 'utf8');
  assert.match(members, /const month = s\.month/);
});


test('settlement share summary uses real line breaks', () => {
  const settlement = readFileSync(join(root, 'src/screens/Settlement.jsx'), 'utf8');
  assert.match(settlement, /lines\.join\('\\\\n'\)/);
  assert.doesNotMatch(settlement, /lines\.join\('\\\\\\\\n'\)/);
});

test('narrow mobile navigation keeps five targets in one row and menu can dismiss', () => {
  const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  const css = readFileSync(join(root, 'src/khai-khai.css'), 'utf8');
  assert.match(app, /aria-haspopup="menu"/);
  assert.match(app, /mobile-more-backdrop/);
  assert.match(app, /event\.key === "Escape"/);
  assert.match(css, /@media screen and \(max-width:759px\)[\s\S]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
});

test('home budget card never divides by a zero budget', () => {
  const home = readFileSync(join(root, 'src/screens/Home.jsx'), 'utf8');
  assert.match(home, /monthlyBudget && Number\(monthlyBudget\.amount\) > 0/);
});
