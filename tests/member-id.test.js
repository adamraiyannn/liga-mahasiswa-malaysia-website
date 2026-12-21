import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({});
vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
function allocate(ids) {
  return context.nextMemberId({
    getLastRow: () => ids.length + 1,
    getRange: (row, column, count, width) => {
      assert.deepEqual([row, column, count, width], [2, 2, ids.length, 1]);
      return { getValues: () => ids.map(id => [id]) };
    },
  });
}
test('new member ID follows the maximum, not row order or gaps', () => {
  assert.equal(allocate([1, 2, 3, 6, 100, 101]), 102);
  assert.equal(allocate([101, 3, 1, 100, 6, 2]), 102);
  assert.equal(allocate([1, 1, ' 100 ']), 101);
  assert.equal(allocate([102, 1, 101]), 103);
  assert.equal(allocate([1, 2, 3, 100, 123, 89]), 124);
});
test('empty IDs start at one and non-positive/non-integer values are ignored', () => {
  assert.equal(allocate([]), 1);
  assert.equal(allocate(['', null, 'bad', -2, 0, 9.5, 6]), 7);
  assert.throws(() => allocate([Number.MAX_SAFE_INTEGER]), /ID limit/);
});
