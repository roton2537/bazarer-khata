import test from 'node:test';
import assert from 'node:assert/strict';
import { newDb, Ctx, fourMembers, uuid } from './helpers.js';

test('buyers own their purchases and only email admins can issue one-use member invitations', async () => {
  const db = await newDb(true);
  try {
    const ctx = new Ctx(db);
    const { gid, mem } = await fourMembers(ctx);
    await ctx.admin('reset role');
    const date = '2026-11-01';
    const add = (user, buyer) => ctx.rpc(user, 'add_purchase', gid, uuid(), date, buyer, 'Rice', 500, '[]');
    await assert.rejects(add('rahim', mem.karim));
    const purchase = await add('karim', mem.karim);
    await assert.rejects(ctx.rpc('rahim','update_purchase', purchase, date, mem.karim, 'Rice', 900, '[]'));
    await ctx.rpc('rahim','update_purchase', purchase, date, mem.karim, 'Rice renamed by admin', 500, '[]');
    const adminEdit = (await ctx.admin('select buyer_id, description, amount from purchases where id=$1', [purchase])).rows[0];
    assert.equal(adminEdit.buyer_id, mem.karim, 'অ্যাডমিন সম্পাদনা করলেও আসল ক্রেতা অপরিবর্তিত থাকবে');
    assert.equal(adminEdit.description, 'Rice renamed by admin');
    assert.equal(adminEdit.amount, 500);
    const ownPurchase = await add('rahim', mem.rahim);
    await ctx.rpc('rahim','update_purchase', ownPurchase, date, mem.rahim, 'Rice own edit', 900, '[]');
    const ownEdit = (await ctx.admin('select amount from purchases where id=$1', [ownPurchase])).rows[0];
    assert.equal(ownEdit.amount, 900, 'অ্যাডমিন নিজের বাজারের দাম পরিবর্তন করতে পারবেন');
    await assert.rejects(ctx.rpc('abdul','update_purchase', purchase, date, mem.karim, 'Unauthorized', 500, '[]'));
    await assert.rejects(ctx.rpc('rahim','update_purchase', purchase, '2026-11-02', mem.karim, 'Changed date', 500, '[]'));
    await assert.rejects(ctx.rpc('rahim','delete_purchase', purchase));
    await ctx.rpc('karim','update_purchase', purchase, date, mem.karim, 'Rice', 900, '[]');
    await ctx.rpc('karim','delete_purchase', purchase);
    await assert.rejects(ctx.rpc('karim','issue_access_link',gid,'New',null));
    await assert.rejects(ctx.rpc('rahim','issue_access_link',gid,'Restore',mem.karim));
    const token = await ctx.rpc('rahim','issue_access_link',gid,'New',null);
    await ctx.user('first'); await ctx.user('second');
    assert.equal(await ctx.rpc('first','accept_access_link',token,'First'),gid);
    await assert.rejects(ctx.rpc('second','accept_access_link',token,'Second'));
    const locked = await add('karim',mem.karim);
    await assert.rejects(ctx.rpc('karim','close_ledger_date',gid,date));
    await ctx.rpc('rahim','close_ledger_date',gid,date);
    await assert.rejects(ctx.rpc('karim','delete_purchase',locked));
    await assert.rejects(add('karim',mem.karim));
    await ctx.setToday('2026-11-02');
    await ctx.rpc('karim','add_purchase',gid,uuid(),'2026-11-02',mem.karim,'Milk',200,'[]');
    const reports = await ctx.as('karim','select report from public.closed_dates');
    assert.equal(reports.rows[0].report.total,1400, 'নিজের ৯০০ টাকার বাজার ও বন্ধ দিনের ৫০০ টাকার বাজার রিপোর্টে থাকবে');
    await ctx.rpc('rahim','finalize_month',gid,date,false);
    assert.equal((await ctx.rpc('rahim','month_report',gid,date)).status,'finalized');
  } finally { await db.close(); }
});
