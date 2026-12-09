const { test } = require('node:test');
const assert = require('node:assert');

process.env.ENCRYPT_SECRET = 'test-secret-0123456789abcdef';
const { encrypt, decrypt } = require('../src/crypto');

test('encrypt/decrypt round trip', () => {
  const plain = '_m_h5_tk=abc_123; xman_us_f=x_user=42';
  const enc = encrypt(plain);
  assert.notEqual(enc, plain);
  assert.match(enc, /^[0-9a-f]{32}:[0-9a-f]+$/);
  assert.equal(decrypt(enc), plain);
});

test('tampered ciphertext is rejected', () => {
  const enc = encrypt('hello');
  const [iv, cipher] = enc.split(':');
  const last = cipher.slice(-2) === '00' ? '01' : '00';
  assert.throws(() => decrypt(`${iv}:${cipher.slice(0, -2)}${last}`));
});

test('invalid format is rejected', () => {
  assert.throws(() => decrypt('nope'));
});