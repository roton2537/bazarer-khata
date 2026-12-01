import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newDb, Ctx, uuid, T, fourMembers } from './helpers.js';

test('অ্যাডমিন অন্য সদস্যের কেনা পণ্যের নাম পুরো মাসে বদলাতে পারেন; হিসাব অপরিবর্তিত থাকে', async () => {
  const ctx = new Ctx(await newDb(true));
  const { gid, mem } = await fourMembers(ctx);
  await ctx.setToday('2026-11-10');

  await ctx.rpc('rahim', 'add_products', gid, '2026-11-10', JSON.stringify([
    { token: uuid(), name: 'চাল', amount: T(300) },
    { token: uuid(), name: 'ডাল', amount: T(100) },
  ]));
  await ctx.rpc('karim', 'add_products', gid, '2026-11-11', JSON.stringify([
    { token: uuid(), name: 'চাল', amount: T(500) },
  ]));

  const before = await ctx.rpc('karim', 'month_report', gid, '2026-11-01');
  const oldItems = (await ctx.admin(`
    select i.name, i.amount from purchase_items i
    join purchases p on p.id=i.purchase_id
    where p.group_id=$1 and p.month='2026-11-01' order by i.name, i.amount
  `, [gid])).rows;

  const changed = await ctx.rpc('rahim', 'rename_month_product', gid, '2026-11-01', 'চাল', 'আতপ চাল');
  assert.equal(changed, 2, 'রহিম ও করিম—দুজনের আইটেমই বদলাবে');

  const newItems = (await ctx.admin(`
    select i.name, i.amount from purchase_items i
    join purchases p on p.id=i.purchase_id
    where p.group_id=$1 and p.month='2026-11-01' order by i.name, i.amount
  `, [gid])).rows;
  assert.deepEqual(newItems, oldItems.map(i => ({ ...i, name: i.name === 'চাল' ? 'আতপ চাল' : i.name })));
  const after = await ctx.rpc('karim', 'month_report', gid, '2026-11-01');
  assert.equal(after.total, before.total);
  assert.deepEqual(after.members, before.members, 'সদস্যের ব্যালেন্স/ভাগ বদলাবে না');
  assert.equal((await ctx.as('abdul', `select count(*)::int c from events where group_id=$1 and kind='product_renamed'`, [gid])).rows[0].c, 1);

  await ctx.fails(
    ctx.rpc('karim', 'rename_month_product', gid, '2026-11-01', 'ডাল', 'মসুর ডাল'),
    /শুধু অ্যাডমিন/
  );
  await ctx.user('outsider');
  await ctx.fails(
    ctx.rpc('outsider', 'rename_month_product', gid, '2026-11-01', 'ডাল', 'মসুর ডাল'),
    /শুধু অ্যাডমিন/
  );
});

test('পণ্যের নাম পরিবর্তন শুধু নির্বাচিত মাসে হয় এবং চূড়ান্ত মাস অপরিবর্তিত থাকে', async () => {
  const ctx = new Ctx(await newDb(true));
  const { gid } = await fourMembers(ctx);
  await ctx.setToday('2026-11-10');
  await ctx.rpc('rahim', 'add_products', gid, '2026-11-10', JSON.stringify([
    { token: uuid(), name: 'চাল', amount: T(300) },
  ]));
  await ctx.setToday('2026-12-05');
  await ctx.rpc('rahim', 'add_products', gid, '2026-12-05', JSON.stringify([
    { token: uuid(), name: 'চাল', amount: T(400) },
  ]));

  await ctx.rpc('rahim', 'rename_month_product', gid, '2026-11-01', 'চাল', 'আতপ চাল');
  assert.equal((await ctx.admin(`
    select count(*)::int c from purchase_items i join purchases p on p.id=i.purchase_id
    where p.group_id=$1 and p.month='2026-12-01' and i.name='চাল'
  `, [gid])).rows[0].c, 1, 'ডিসেম্বরের নাম অপরিবর্তিত থাকবে');

  await ctx.setToday('2027-01-03');
  await ctx.rpc('rahim', 'finalize_month', gid, '2026-11-01', false);
  await ctx.fails(
    ctx.rpc('rahim', 'rename_month_product', gid, '2026-11-01', 'আতপ চাল', 'বাসমতি চাল'),
    /চূড়ান্ত মাস/
  );
  assert.equal((await ctx.admin(`
    select count(*)::int c from purchase_items i join purchases p on p.id=i.purchase_id
    where p.group_id=$1 and p.month='2026-11-01' and i.name='আতপ চাল'
  `, [gid])).rows[0].c, 1, 'চূড়ান্ত মাসের পণ্যের নাম অপরিবর্তিত থাকবে');
});
