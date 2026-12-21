import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

test('copy feedback is a transient accessible toast in the correct native dialog layer', () => {
  const nodes = [];
  const timers = new Map();
  const body = { append: node => { node.host = 'body'; } };
  const dialog = { append: node => { node.host = 'dialog'; } };
  let sequence = 0;
  const context = vm.createContext({
    exports: {}, requestAnimationFrame: callback => callback(),
    window: { setTimeout: callback => { const id = ++sequence; timers.set(id, callback); return id; }, clearTimeout: id => timers.delete(id) },
    document: { body, createElement: () => {
      const node = { attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, remove() { this.removed = true; } };
      nodes.push(node);
      return node;
    } },
  });
  vm.runInContext(ts.transpileModule(readFileSync('src/member-toast.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
  context.exports.showMemberToast('Email address copied.', { closest: () => null });
  assert.equal(nodes[0].host, 'body');
  assert.equal(nodes[0].attributes.role, 'status');
  assert.equal(nodes[0].textContent, 'Email address copied.');
  context.exports.showMemberToast('Alamat emel disalin.', { closest: () => dialog });
  assert.equal(nodes[0].removed, true);
  assert.equal(nodes[1].host, 'dialog');
  assert.equal(timers.size, 1);
  [...timers.values()][0]();
  assert.equal(nodes[1].removed, true);
});
