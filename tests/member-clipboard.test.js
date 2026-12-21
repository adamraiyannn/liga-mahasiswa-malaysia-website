import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/member-clipboard.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function fixture(command, modern, modal = false) {
  const state = { removed: false, focused: false, selected: false, host: '', calls: 0 };
  const input = { style: {}, setAttribute() {}, focus() {}, select() { state.selected = true; }, setSelectionRange() {}, remove() { state.removed = true; } };
  const context = vm.createContext({ exports: {}, navigator: { clipboard: { writeText: modern } }, window: { getSelection: () => ({ removeAllRanges() {} }) },
    document: { activeElement: { focus() { state.focused = true; } }, body: { append() { state.host = 'body'; } }, createElement: () => input,
      execCommand: command ? name => { ++state.calls; assert.equal(name, 'copy'); assert.equal(input.value, 'qa@example.com'); assert.equal(state.selected, true); return command(); } : undefined },
  });
  vm.runInContext(source, context);
  return { state, copy: () => context.exports.copyMemberEmail('qa@example.com', { closest: () => modal ? { append() { state.host = 'dialog'; } } : null }) };
}

test('user-gesture clipboard copy succeeds even when the async clipboard API is blocked', async () => {
  const f = fixture(() => true, () => { throw new Error('Async clipboard denied'); }, true);
  await f.copy();
  assert.equal(f.state.host, 'dialog');
  assert.equal(f.state.calls, 1);
  assert.equal(f.state.removed, true);
  assert.equal(f.state.focused, true);
});

test('modern clipboard remains available when the gesture path is unsupported', async () => {
  let copied = '';
  const f = fixture(() => false, async text => { copied = text; });
  await f.copy();
  assert.equal(copied, 'qa@example.com');
  assert.equal(f.state.removed, true);
});

test('failed clipboard paths reject honestly and clean up hidden selection/focus', async () => {
  const f = fixture(() => { throw new Error('Unsupported'); }, async () => { throw new Error('Denied'); });
  await assert.rejects(f.copy(), /Denied/);
  assert.equal(f.state.removed, true);
  assert.equal(f.state.focused, true);
});
