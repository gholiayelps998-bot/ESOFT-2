import test from 'node:test';
import assert from 'node:assert/strict';
import { deepClone } from './deep-clone.mjs';

test('nested data is independent in both directions', () => {
  const source = { rows: [{ value: 1 }, { value: 2 }], empty: null, id: 8n };
  const copy = deepClone(source);
  assert.deepEqual(copy, source);
  copy.rows[0].value = 7;
  source.rows[1].value = 9;
  assert.equal(source.rows[0].value, 1);
  assert.equal(copy.rows[1].value, 2);
});

test('cycles and aliases across arrays, Map keys and Set members', () => {
  const key = { id: 1 };
  const source = { key, map: new Map(), set: new Set(), array: [] };
  source.array.push(source, key);
  source.map.set(key, source.set);
  source.set.add(source.map).add(source);
  const copy = deepClone(source);
  assert.notEqual(copy.key, key);
  assert.equal(copy.array[0], copy);
  assert.equal(copy.array[1], copy.key);
  assert.equal(copy.map.get(copy.key), copy.set);
  assert.ok(copy.set.has(copy.map) && copy.set.has(copy));
  assert.ok(!copy.map.has(key));
});

test('prototype, symbol keys, methods and descriptors survive', () => {
  const token = Symbol('token');
  class Counter { read() { return this.value; } }
  const source = Object.assign(new Counter(), { value: 3, token, fn() { return this.read(); } });
  Object.defineProperty(source, token, { value: { count: 2 } });
  Object.defineProperty(source, 'computed', { get() { throw Error('getter accessed'); } });
  const copy = deepClone(source);
  assert.ok(copy instanceof Counter);
  assert.equal(copy.fn(), 3);
  assert.equal(copy.token, token);
  assert.notEqual(copy[token], source[token]);
  assert.equal(Object.getOwnPropertyDescriptor(copy, token).enumerable, false);
  assert.equal(Object.getOwnPropertyDescriptor(copy, 'computed').get,
    Object.getOwnPropertyDescriptor(source, 'computed').get);
});

test('dates, regular expressions, sparse arrays and null prototypes', () => {
  const source = Object.create(null);
  source.date = new Date('2024-01-01T00:00:00Z');
  source.pattern = /house/gi;
  source.pattern.lastIndex = 3;
  source.rows = Object.freeze([, source.date, ,]);
  const copy = deepClone(source);
  assert.equal(Object.getPrototypeOf(copy), null);
  assert.equal(copy.date.getTime(), source.date.getTime());
  copy.date.setUTCFullYear(2030);
  assert.equal(source.date.getUTCFullYear(), 2024);
  assert.notEqual(copy.pattern, source.pattern);
  assert.equal(copy.pattern.flags, 'gi');
  assert.equal(copy.pattern.source, 'house');
  assert.equal(copy.pattern.lastIndex, 3);
  assert.equal(copy.rows.length, 3);
  assert.ok(!(0 in copy.rows) && !(2 in copy.rows));
  assert.equal(copy.rows[1], copy.date);
  assert.ok(Object.isFrozen(copy.rows));
});

test('primitives retain their values', () => {
  for (const value of [undefined, null, false, 0, -0, NaN, 1n, 'abc', Symbol('s')]) {
    assert.ok(Object.is(deepClone(value), value));
  }
});
