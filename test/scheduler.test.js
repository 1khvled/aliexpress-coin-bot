const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coin-sched-'));
process.env.DB_PATH = path.join(tmpDir, 'bot.db');
process.env.ENCRYPT_SECRET = 'test-secret-0123456789abcdef';

const db = require('../src/db');
const { encrypt } = require('../src/crypto');
const COOKIES_ENC = encrypt('_m_h5_tk=test_1; _m_h5_tk_enc=test; xman_us_f=x_user=1');

// Capture/override delivery so tests never touch Telegram.
const utilsPath = require.resolve('../src/utils');
const realUtils = require(utilsPath);
let delivered = [];
let deliverOk = true;
require.cache[utilsPath].exports = {
  ...realUtils,
  sendResilient: async (bot, chatId, text) => {
    delivered.push({ chatId, text });
    return deliverOk;
  },
};

// Swap the collector for a controllable fake.
let fakeResult = null;
const collectorPath = require.resolve('../src/collector');
require.cache[collectorPath] = {
  id: collectorPath,
  filename: collectorPath,
  loaded: true,
  children: [],
  paths: [],
  exports: {
    collectWithRetry: async () => fakeResult,
    isCollecting: () => false,
    debugInspect: async () => ({}),
    clearDebugFiles: () => {},
  },
};

const scheduler = require('../src/scheduler');
scheduler.setBotInstance({ sendMessage: async () => ({ message_id: 1 }) });

before(async () => {
  await db.init();
});

after(() => {
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  delivered = [];
  deliverOk = true;
  fakeResult = null;
  const raw = db.getDb();
  raw.run('DELETE FROM collection_logs');
  raw.run('DELETE FROM accounts');
  raw.run('DELETE FROM marketing_state');
});

test('a skipped (busy) run is not logged and does not move the account', async () => {
  db.addAccount('chat1', COOKIES_ENC, 'A');
  const [a] = db.getAccountsByChat('chat1');
  fakeResult = {
    skipped: true,
    totalCoins: 0,
    results: [{ task: 'Collection', success: false, coins: 0, message: 'busy' }],
    expired: false,
  };

  await scheduler.runCollectionForChat('chat1');

  assert.equal(db.getRecentLogs(a.id).length, 0);
  assert.equal(db.getAccount(a.id).last_status, 'new');
  assert.equal(delivered.length, 0);
});

test('a successful run is logged once and reported', async () => {
  db.addAccount('chat1', COOKIES_ENC, 'A');
  const [a] = db.getAccountsByChat('chat1');
  fakeResult = {
    totalCoins: 5,
    results: [{ task: 'Daily Sign-in', success: true, coins: 5, message: 'Collected 5' }],
    expired: false,
    balance: 25,
  };

  await scheduler.runCollectionForChat('chat1');

  const logs = db.getRecentLogs(a.id);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].coins_earned, 5);
  assert.equal(db.getAccount(a.id).last_status, 'collected');
  assert.ok(delivered.some((d) => /Total: 🪙 5 coins/.test(d.text)));
});

test('expiry alert is only remembered after delivery', async () => {
  db.addAccount('chat1', COOKIES_ENC, 'A');
  const [a] = db.getAccountsByChat('chat1');
  db.updateAccountStatus(a.id, 'expired', 0);

  deliverOk = false;
  await scheduler.runCollectionForChat('chat1');
  assert.equal(db.getState('expired_alert_chat1'), null);
  assert.equal(delivered.length, 1);

  deliverOk = true;
  delivered = [];
  await scheduler.runCollectionForChat('chat1');
  assert.ok(db.getState('expired_alert_chat1'));
  assert.equal(delivered.length, 1);
  assert.match(delivered[0].text, /Collection is DOWN/);

  delivered = [];
  await scheduler.runCollectionForChat('chat1');
  assert.equal(delivered.length, 0, 'repeat alert must be throttled for 24h');
});

test('next sweep is 24h after the anchor', () => {
  db.addAccount('chat1', COOKIES_ENC, 'A');
  const [a] = db.getAccountsByChat('chat1');
  const raw = db.getDb();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
  raw.run(
    "INSERT INTO collection_logs (account_id, timestamp, coins_earned, tasks_completed) VALUES (?, ?, 1, '[]')",
    [a.id, hourAgo]
  );

  const info = scheduler.getNextSweep();
  assert.ok(info.nextInMs > 22 * 60 * 60 * 1000);
  assert.ok(info.nextInMs <= 23 * 60 * 60 * 1000 + 5000);
});