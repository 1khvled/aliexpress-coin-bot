const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coin-bot-'));
process.env.DB_PATH = path.join(tmpDir, 'bot.db');
process.env.ENCRYPT_SECRET = 'test-secret-0123456789abcdef';
process.env.BOT_TOKEN = 'test:token';
process.env.ADMIN_CHAT_ID = '123';
process.env.MULTI_USER = 'false';
process.env.TZ = 'Africa/Algiers';

const db = require('../src/db');
const { encrypt } = require('../src/crypto');
const COOKIES_ENC = encrypt('_m_h5_tk=test_1; _m_h5_tk_enc=test; xman_us_f=x_user=1');

// Fake TelegramBot: capture handlers + sent messages, never touches network.
class FakeBot {
  constructor() {
    this.sent = [];
    this.textHandlers = [];
    this.handlers = {};
  }
  onText(re, fn) { this.textHandlers.push({ re, fn }); }
  on(ev, fn) { this.handlers[ev] = fn; }
  async sendMessage(chatId, text, opts) {
    const m = { chatId: String(chatId), text, opts, message_id: 100 + this.sent.length };
    this.sent.push(m);
    return m;
  }
  async editMessageText() { return {}; }
  async sendPhoto() { return {}; }
  async answerCallbackQuery() { return {}; }
  async getChatMember() { return { status: 'member' }; }
  stopPolling() {}
}
const telegramPath = require.resolve('node-telegram-bot-api');
require.cache[telegramPath] = {
  id: telegramPath, filename: telegramPath, loaded: true, children: [], paths: [],
  exports: FakeBot,
};

// Fake collector: no Chromium in tests; controllable busy flag.
const collectorState = { collecting: false };
const collectorPath = require.resolve('../src/collector');
require.cache[collectorPath] = {
  id: collectorPath, filename: collectorPath, loaded: true, children: [], paths: [],
  exports: {
    collectWithRetry: async () => ({ totalCoins: 0, results: [], expired: false }),
    debugInspect: async () => ({}),
    isCollecting: () => collectorState.collecting,
    clearDebugFiles: () => {},
  },
};

const { createBot } = require('../src/bot');
let bot;

before(async () => {
  await db.init();
  bot = createBot();
});

after(() => {
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  bot.sent = [];
  collectorState.collecting = false;
  const raw = db.getDb();
  raw.run('DELETE FROM collection_logs');
  raw.run('DELETE FROM accounts');
});

function addAccount(alias, status, chatId = '123') {
  db.addAccount(chatId, COOKIES_ENC, alias);
  const a = db.getAccountsByChat(chatId).find((x) => x.alias === alias);
  if (status && status !== 'new') db.updateAccountStatus(a.id, status, 0);
  return db.getAccount(a.id);
}

async function triggerCommand(text, chatId = 123) {
  const h = bot.textHandlers.find((t) => t.re.test(text));
  assert.ok(h, `no handler for ${text}`);
  await h.fn({ chat: { id: chatId }, text }, text.match(h.re));
}

async function triggerCallback(data, chatId = 123) {
  await bot.handlers['callback_query']({
    id: 'q1',
    data,
    message: { chat: { id: chatId } },
  });
}

function flatButtons(msg) {
  const kb = msg && msg.opts && msg.opts.reply_markup && msg.opts.reply_markup.inline_keyboard;
  return kb ? kb.flat() : [];
}

test('/accounts shows the remove-dead button only when dead accounts exist', async () => {
  addAccount('good', 'collected');
  await triggerCommand('/accounts');
  let buttons = flatButtons(bot.sent.find((m) => /Your Accounts/.test(m.text)));
  assert.equal(buttons.some((b) => b.callback_data === 'remove_expired'), false);

  addAccount('dead1', 'expired');
  addAccount('dead2', 'decrypt_error');
  bot.sent = [];
  await triggerCommand('/accounts');
  buttons = flatButtons(bot.sent.find((m) => /Your Accounts/.test(m.text)));
  const btn = buttons.find((b) => b.callback_data === 'remove_expired');
  assert.ok(btn, 'remove_expired button missing');
  assert.match(btn.text, /Remove dead accounts \(2\)/);
});

test('/status also shows the remove-dead button', async () => {
  addAccount('dead', 'expired');
  await triggerCommand('/status');
  const buttons = flatButtons(bot.sent.find((m) => /Today's Status/.test(m.text)));
  assert.ok(buttons.some((b) => b.callback_data === 'remove_expired'));
});

test('remove_expired deletes only dead accounts of that chat', async () => {
  addAccount('keep-good', 'collected');
  addAccount('drop-expired', 'expired');
  addAccount('drop-broken', 'decrypt_error');
  addAccount('keep-new', 'new');
  addAccount('other-chat-dead', 'expired', '999');

  await triggerCallback('remove_expired');

  const mine = db.getAccountsByChat('123').map((a) => a.alias).sort();
  assert.deepEqual(mine, ['keep-good', 'keep-new']);
  assert.equal(db.getAccountsByChat('999').length, 1, 'other chats must be untouched');
  assert.ok(bot.sent.some((m) => /Removed 2 dead account\(s\)/.test(m.text)));
});

test('remove_expired with nothing dead is a no-op', async () => {
  addAccount('good', 'collected');
  await triggerCallback('remove_expired');
  assert.equal(db.getAccountsByChat('123').length, 1);
  assert.ok(bot.sent.some((m) => /No dead accounts to remove/.test(m.text)));
});

test('remove_expired refuses while a collection is running', async () => {
  addAccount('dead', 'expired');
  collectorState.collecting = true;
  await triggerCallback('remove_expired');
  assert.equal(db.getAccountsByChat('123').length, 1);
  assert.ok(bot.sent.some((m) => /Collection is running/.test(m.text)));
});

test('remove_expired is blocked for unauthorized chats', async () => {
  addAccount('dead', 'expired');
  await triggerCallback('remove_expired', 999999);
  assert.equal(db.getAccountsByChat('123').length, 1);
});