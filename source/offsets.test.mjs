import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { seconds, partitions, cases } = JSON.parse(
  readFileSync(new URL('./observations.json', import.meta.url), 'utf8'),
);

function intervals({ logEnd, committed }) {
  assert.deepEqual(seconds, [0, 60, 120, 180]);
  assert.deepEqual(partitions, [0, 1, 2]);
  assert.equal(logEnd.length, seconds.length);
  assert.equal(committed.length, seconds.length);
  for (const samples of [logEnd, committed]) {
    for (const row of samples) {
      assert.equal(row.length, partitions.length);
      assert.ok(row.every(value => Number.isSafeInteger(value) && value >= 0));
    }
  }

  const lag = logEnd.map((row, i) => row.map((end, p) => end - committed[i][p]));
  assert.ok(lag.flat().every(value => value >= 0));
  const windows = seconds.slice(1).map((_, index) => {
    const end = index + 1;
    const logEndDelta = logEnd[end].map((value, p) => value - logEnd[index][p]);
    const commitDelta = committed[end].map((value, p) => value - committed[index][p]);
    const lagDelta = lag[end].map((value, p) => value - lag[index][p]);
    assert.ok([...logEndDelta, ...commitDelta].every(value => value >= 0));
    assert.deepEqual(lagDelta, logEndDelta.map((value, p) => value - commitDelta[p]));
    return { logEndDelta, commitDelta, lagDelta };
  });
  return { windows, totals: lag.map(row => row.reduce((sum, value) => sum + value, 0)) };
}

const baseline = [120, 120, 120];
const expected = {
  surge: { logEndDelta: [180, 180, 180], commitDelta: baseline, lagDelta: [60, 60, 60] },
  slowdown: { logEndDelta: baseline, commitDelta: [60, 60, 60], lagDelta: [60, 60, 60] },
  skew: { logEndDelta: [120, 300, 120], commitDelta: baseline, lagDelta: [0, 180, 0] },
};

for (const [name, incident] of Object.entries(expected)) {
  test(name + ' partition trend', () => {
    const { windows, totals } = intervals(cases[name]);
    assert.deepEqual(windows, [
      { logEndDelta: baseline, commitDelta: baseline, lagDelta: [0, 0, 0] },
      incident,
      incident,
    ]);
    assert.deepEqual(totals, [90, 90, 270, 450]);
  });
}
