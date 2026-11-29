import test from 'node:test';
import assert from 'node:assert/strict';
import { newDb } from './helpers.js';

test('all audited foreign-key columns have supporting indexes', async () => {
  const db = await newDb(true);
  try {
    const rows = (await db.query(`
      select schemaname, tablename, indexname
      from pg_indexes
      where indexname in (
        'idx_closed_dates_closed_by',
        'idx_group_chat_mutes_user',
        'idx_legacy_device_requests_member',
        'idx_legacy_device_requests_approved_by'
      )
      order by indexname
    `)).rows;
    assert.deepEqual(rows, [
      { schemaname: 'public', tablename: 'closed_dates', indexname: 'idx_closed_dates_closed_by' },
      { schemaname: 'public', tablename: 'group_chat_mutes', indexname: 'idx_group_chat_mutes_user' },
      { schemaname: 'private', tablename: 'legacy_device_requests', indexname: 'idx_legacy_device_requests_approved_by' },
      { schemaname: 'private', tablename: 'legacy_device_requests', indexname: 'idx_legacy_device_requests_member' },
    ]);
  } finally {
    await db.close();
  }
});
