const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coin-db-'));
process.env.DB_PATH = path.join(tmpDir, 'bot.db');
const db = require('../src/db');

before(async () => {
  await db.init();
});

after(() => {
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  const raw = db.getDb();
  raw.run('DELETE FROM collection_logs');
  raw.run('DELETE FROM accounts');
  raw.run('DELETE FROM marketing_state');
  raw.run('DELETE FROM settings');
});

test('account CRUD and status updates', () => {
  db.addAccount('chat1', 'enc', 'Main');
  const [a] = db.getAccountsByChat('chat1');
  assert.ok(a.id > 0);
  assert.equal(a.last_status, 'new');

  db.updateAccountStatus(a.id, 'collected', 12);
  const updated = db.getAccount(a.id);
  assert.equal(updated.last_status, 'collected');
  assert.equal(updated.last_coins, 12);
  assert.ok(updated.last_run);

  const res = db.removeAccount(a.id, 'chat1');
  assert.equal(res.changes, 1);
  assert.equal(db.getAccount(a.id), null);
});

test('wasClaimedToday only counts positive coin logs', () => {
  db.addAccount('chat1', 'enc', 'A');
  const [a] = db.getAccountsByChat('chat1');
  db.addLog(a.id, 0, ['Daily Sign-in']);
  assert.equal(db.wasClaimedToday(a.id), false);
  db.addLog(a.id, 10, ['Daily Sign-in']);
  assert.equal(db.wasClaimedToday(a.id), true);
});

test('anchor is the first log of the latest day', () => {
  db.addAccount('chat1', 'enc', 'A');
  const [a] = db.getAccountsByChat('chat1');
  const raw = db.getDb();
  const insert = (ts, coins) =>
    raw.run(
      "INSERT INTO collection_logs (account_id, timestamp, coins_earned, tasks_completed) VALUES (?, ?, ?, '[]')",
      [a.id, ts, coins]
    );

  insert('2026-12-01 01:00:00', 0);
  insert('2026-12-01 09:00:00', 5);
  insert('2026-12-02 03:00:00', 7);
  assert.equal(db.getLastRunTime(), Date.parse('2026-12-02T03:00:00Z'));
  assert.equal(db.getAnchorTime(), Date.parse('2026-12-02T03:00:00Z'));

  insert('2026-12-02 11:00:00', 9);
  assert.equal(db.getAnchorTime(), Date.parse('2026-12-02T03:00:00Z'));
});

test('cookie refresh resets status but keeps the row', () => {
  db.addAccount('chat1', 'old', 'A');
  const [a] = db.getAccountsByChat('chat1');
  db.updateAccountStatus(a.id, 'expired', 0);
  db.updateAccountCookies(a.id, 'chat1', 'new');
  const refreshed = db.getAccount(a.id);
  assert.equal(refreshed.cookies_enc, 'new');
  assert.equal(refreshed.last_status, 'new');
  assert.equal(refreshed.last_run, null);
  assert.equal(db.getAccountsByChat('chat1').length, 1);
});

test('state and marketing state round trip', () => {
  db.setState('k', 'v1');
  assert.equal(db.getState('k'), 'v1');
  db.setMarketingState('k', 123);
  assert.equal(db.getMarketingState('k'), '123');
});