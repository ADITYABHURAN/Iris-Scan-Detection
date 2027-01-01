const test = require('node:test');
const assert = require('node:assert');
const User = require('../models/User');
const { register, login } = require('../controllers/authController');
const { EMBEDDING_VERSION } = require('../utils/vectorMath');

const mine = Array.from({ length: 128 }, (_, i) => Math.sin(i));
const theirs = mine.map((v) => v + 0.05);

// In-memory stand-in for MongoDB.
const users = new Map();
User.findByUsername = async (name) => users.get(name.toLowerCase().trim()) || null;
User.prototype.save = async function () {
  await this.validate();
  users.set(this.username, this);
  return this;
};

const call = async (handler, body) => {
  const res = { status(code) { this.code = code; return this; }, json(data) { this.body = data; return this; } };
  await handler({ body: { embeddingVersion: EMBEDDING_VERSION, ...body } }, res);
  return res;
};

test.beforeEach(() => users.clear());

test('register, then log in with the same eyes', async () => {
  assert.strictEqual((await call(register, { username: 'Sam', irisEmbedding: mine })).code, 201);
  const ok = await call(login, { username: 'sam ', irisEmbedding: mine });
  assert.strictEqual(ok.code, 200);
  assert.strictEqual(ok.body.similarity, '100.00');
});

test('other eyes are rejected', async () => {
  await call(register, { username: 'sam', irisEmbedding: mine });
  assert.strictEqual((await call(login, { username: 'sam', irisEmbedding: theirs })).code, 401);
});

test('a taken username cannot be overwritten', async () => {
  await call(register, { username: 'sam', irisEmbedding: mine });
  assert.strictEqual((await call(register, { username: 'sam', irisEmbedding: theirs })).code, 409);
  assert.strictEqual((await call(login, { username: 'sam', irisEmbedding: mine })).code, 200);
});

test('an account in the old format must register again', async () => {
  await new User({ username: 'old', irisEmbedding: mine }).save();
  assert.strictEqual((await call(login, { username: 'old', irisEmbedding: mine })).code, 409);
  assert.strictEqual((await call(register, { username: 'old', irisEmbedding: mine })).code, 201);
  assert.strictEqual((await call(login, { username: 'old', irisEmbedding: mine })).code, 200);
});

test('bad input gets a clear 400, not a server error', async () => {
  for (const body of [
    { username: { $gt: '' }, irisEmbedding: mine },
    { username: '   ', irisEmbedding: mine },
    { username: 'ab', irisEmbedding: mine },
    { username: 'sam', irisEmbedding: [1, 2] },
    { username: 'sam', irisEmbedding: mine, embeddingVersion: 1 },
  ]) {
    assert.strictEqual((await call(register, body)).code, 400, JSON.stringify(body).slice(0, 60));
  }
});
