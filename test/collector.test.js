const { test } = require('node:test');
const assert = require('node:assert');

process.env.RETRY_DELAY_MS = '0';

const playwrightPath = require.resolve('playwright');
let launches = 0;
require.cache[playwrightPath] = {
  id: playwrightPath,
  filename: playwrightPath,
  loaded: true,
  children: [],
  paths: [],
  exports: {
    chromium: {
      launch: async () => {
        launches++;
        throw new Error('boom');
      },
    },
  },
};

const { collectWithRetry, isCollecting } = require('../src/collector');

test('collectWithRetry actually retries a failed collection', async () => {
  const res = await collectWithRetry('a=b', {});
  assert.equal(launches, 2, 'collectAll should have been attempted twice');
  assert.equal(res.expired, false);
  assert.equal(res.results[0].success, false);
  assert.match(res.results[0].message, /boom/);
  assert.equal(isCollecting(), false, 'lock must be released after the last attempt');
});