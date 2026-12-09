const { test } = require('node:test');
const assert = require('node:assert');
const {
  formatCoins,
  escapeMarkdown,
  formatResultLine,
  parseDbTime,
  formatTime,
  sendResilient,
} = require('../src/utils');

test('formatCoins pluralizes', () => {
  assert.equal(formatCoins(0), '0 coins');
  assert.equal(formatCoins(1), '🪙 1 coin');
  assert.equal(formatCoins(3), '🪙 3 coins');
});

test('escapeMarkdown escapes V2 specials', () => {
  assert.equal(escapeMarkdown('a_b*c'), 'a\\_b\\*c');
});

test('parseDbTime treats SQLite timestamps as UTC', () => {
  assert.equal(
    parseDbTime('2026-10-23 17:28:21').toISOString(),
    '2026-10-23T17:28:21.000Z'
  );
});

test('formatTime renders in the requested timezone', () => {
  const out = formatTime('2026-10-23 17:28:21', 'Africa/Algiers');
  assert.match(out, /18:28/);
  assert.match(out, /23 Oct/);
});

test('sendResilient retries the edit then sends', async () => {
  let edits = 0;
  let sends = 0;
  const bot = {
    async editMessageText() {
      edits++;
      throw Object.assign(new Error('flood'), {
        response: { body: { parameters: { retry_after: 0 } } },
      });
    },
    async sendMessage() {
      sends++;
      return { ok: true };
    },
  };
  const ok = await sendResilient(bot, '1', 'hello', { editMessageId: 7, retries: 2 });
  assert.equal(ok, true);
  assert.equal(edits, 1);
  assert.equal(sends, 1);
});

test('sendResilient falls back to plain text when Markdown fails', async () => {
  const calls = [];
  const bot = {
    async sendMessage(chatId, text, opts) {
      calls.push(opts);
      if (opts && opts.parse_mode) throw new Error('bad entity');
      return { ok: true };
    },
  };
  const ok = await sendResilient(bot, '1', 'hello *world*', { retries: 1 });
  assert.equal(ok, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[1], undefined);
});

test('formatResultLine shows the credit or the failure', () => {
  assert.equal(formatResultLine('Daily Sign-in', 5, true, ''), '✅ Daily Sign-in: +5 coins');
  assert.equal(formatResultLine('Daily Sign-in', 0, false, 'Session expired'), '❌ Daily Sign-in: failed — Session expired');
});