import test from 'node:test';
import assert from 'node:assert/strict';
import { newDb } from './helpers.js';

test('the remaining foreign-key columns have supporting indexes', async () => {
  const db = await newDb(true);
  try {
    const rows = (await db.query(`
      select tablename, indexname
      from pg_indexes
      where schemaname = 'public'
        and indexname in ('idx_closed_dates_closed_by', 'idx_group_chat_mutes_user')
      order by indexname
    `)).rows;
    assert.deepEqual(rows, [
      { tablename: 'closed_dates', indexname: 'idx_closed_dates_closed_by' },
      { tablename: 'group_chat_mutes', indexname: 'idx_group_chat_mutes_user' },
    ]);
  } finally {
    await db.close();
  }
});
