const test = require('node:test');
const assert = require('node:assert');
const { compareEmbeddings, validateEmbedding, EMBEDDING_VERSION } = require('../utils/vectorMath');
const { person, frame } = require('./faces');

const load = () => import('../../frontend/src/utils/irisProcessing.js');

test('frontend and backend agree on the format', async () => {
  const front = await load();
  assert.strictEqual(front.EMBEDDING_VERSION, EMBEDDING_VERSION);
  assert.ok(validateEmbedding(front.extractIrisEmbedding(frame(person()))).valid);
});

test('the same face matches after moving, leaning and changing distance', async () => {
  const { extractIrisEmbedding } = await load();
  let accepted = 0;
  for (let i = 0; i < 1000; i++) {
    const p = person();
    accepted += compareEmbeddings(extractIrisEmbedding(frame(p)), extractIrisEmbedding(frame(p))).isMatch;
  }
  assert.ok(accepted >= 980, `accepted ${accepted} of 1000`);
});

test('different faces are rejected', async () => {
  const { extractIrisEmbedding } = await load();
  let accepted = 0;
  for (let i = 0; i < 1000; i++) {
    accepted += compareEmbeddings(extractIrisEmbedding(frame(person())), extractIrisEmbedding(frame(person()))).isMatch;
  }
  assert.ok(accepted <= 20, `accepted ${accepted} of 1000`);
});

test('hidden eyes give no embedding', async () => {
  const { extractIrisEmbedding } = await load();
  const points = frame(person());
  points[470] = undefined;
  assert.strictEqual(extractIrisEmbedding(points), null);
});

test('bad embeddings are refused', () => {
  for (const bad of [null, 'x', [], Array(127).fill(1), Array(128).fill(0), Array(128).fill(NaN), Array(128).fill('1')]) {
    assert.strictEqual(validateEmbedding(bad).valid, false);
  }
});
