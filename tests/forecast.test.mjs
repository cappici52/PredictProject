import test from 'node:test';
import assert from 'node:assert/strict';
import { forecast } from '../src/forecast.mjs';

const draws = Array.from({length: 96}, (_, i) => ({
  date: new Date(Date.UTC(2020, i >> 1, i % 2 ? 16 : 1)).toISOString().slice(0, 10),
  last2: '04',
  first: '012345'
}));

test('adaptive comparison requires at least 60 draws', () => {
  assert.equal(forecast(draws.slice(0,59), draws[58], 3), null);
});

test('forecast preserves leading zeroes, distinct rankings and chronological evaluation', () => {
  const report = forecast(draws, draws.at(-1), 4);
  for (const [key, expected] of [['two','04'], ['six','012345']]) {
    const result = report[key];
    assert.deepEqual(result.windows.map(w=>w.years), [1,3,4]);
    assert.equal(result.from, draws[76].date);
    assert.equal(result.total, 20);
    for (const list of [result.numbers, result.blend]) {
      assert.equal(list[0], expected);
      assert.equal(new Set(list).size, 10);
    }
    const baseline = result.stats.find(row=>row.id==='uniform');
    assert.equal(baseline.issued, 0);
    assert.ok(Math.abs(baseline.loss-Math.log(key==='two'?100:10))<1e-10);
    assert.equal(result.stats.find(row=>row.id==='adaptive').hits, 20);
  }
});

test('manual next-draw context cannot alter historical comparisons', () => {
  const original = forecast(draws, draws.at(-1), 4);
  const manual = forecast(draws, {...draws.at(-1), first:'987654', last2:'99'}, 4);
  for (const key of ['two','six']) {
    assert.deepEqual(manual[key].stats, original[key].stats);
    assert.equal(manual[key].chosen, original[key].chosen);
  }
});
