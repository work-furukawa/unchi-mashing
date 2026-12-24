const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DURATIONS, BACKGROUNDS, POOPS, tierOf, perSecond, createBestStore, createChoiceStore,
} = require('../js/logic.js');

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
}

test('選べる秒数', () => {
  assert.deepEqual(DURATIONS, [10, 20, 30, 45, 60]);
});

test('10の倍数は1、100の倍数は2、それ以外は0', () => {
  for (const n of [1, 9, 11, 99, 101]) assert.equal(tierOf(n), 0, String(n));
  for (const n of [10, 20, 90, 110]) assert.equal(tierOf(n), 1, String(n));
  for (const n of [100, 200, 1000]) assert.equal(tierOf(n), 2, String(n));
  assert.equal(tierOf(0), 0);
});

test('1秒あたりの回数は小数1桁', () => {
  assert.equal(perSecond(72, 10), '7.2');
  assert.equal(perSecond(100, 30), '3.3');
  assert.equal(perSecond(0, 10), '0.0');
});

test('ベストは秒数ごとに保存され、上回ったときだけ更新される', () => {
  const storage = fakeStorage();
  const best = createBestStore(storage);
  assert.equal(best.get(10), 0);
  assert.equal(best.submit(10, 50), true);
  assert.equal(best.submit(10, 50), false);
  assert.equal(best.submit(10, 49), false);
  assert.equal(best.get(10), 50);
  assert.equal(best.get(20), 0);
  assert.equal(createBestStore(storage).get(10), 50);
});

test('0回はベスト更新にならない', () => {
  assert.equal(createBestStore(fakeStorage()).submit(10, 0), false);
});

test('壊れた保存値は0として扱う', () => {
  for (const bad of ['abc', '-5', '1.5', '', 'Infinity']) {
    const best = createBestStore(fakeStorage({ 'unchi-mashing.best.10': bad }));
    assert.equal(best.get(10), 0, bad);
  }
});

test('保存できない環境でも、開いている間はベストを覚えている', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
  };
  for (const storage of [broken, null]) {
    const best = createBestStore(storage);
    assert.equal(best.get(10), 0);
    assert.equal(best.submit(10, 30), true);
    assert.equal(best.get(10), 30);
    assert.equal(best.submit(10, 20), false);
  }
});

test('背景とうんちは4種類ずつで、先頭が初期値', () => {
  assert.deepEqual(BACKGROUNDS.map((b) => b.id), ['toilet', 'battlefield', 'ring', 'dojo']);
  assert.deepEqual(POOPS.map((p) => p.id), ['normal', 'otaku', 'gal', 'elder']);
  assert.equal(createChoiceStore(fakeStorage(), 'background', BACKGROUNDS).get(), 'toilet');
});

test('選んだデザインは項目ごとに保存される', () => {
  const storage = fakeStorage();
  createChoiceStore(storage, 'background', BACKGROUNDS).set('dojo');
  assert.equal(createChoiceStore(storage, 'background', BACKGROUNDS).get(), 'dojo');
  assert.equal(createChoiceStore(storage, 'poop', POOPS).get(), 'normal');
});

test('存在しないデザインは初期値として扱い、選択もできない', () => {
  const storage = fakeStorage({ 'unchi-mashing.poop': 'unknown' });
  const poop = createChoiceStore(storage, 'poop', POOPS);
  assert.equal(poop.get(), 'normal');
  poop.set('gal');
  poop.set('unknown');
  assert.equal(poop.get(), 'gal');
});

test('保存できない環境でも、開いている間は選択を覚えている', () => {
  const poop = createChoiceStore(null, 'poop', POOPS);
  assert.equal(poop.get(), 'normal');
  poop.set('elder');
  assert.equal(poop.get(), 'elder');
});
