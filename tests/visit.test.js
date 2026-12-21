import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasSeenIntro, markIntroSeen } from '../src/visit.ts';

test('The intro is only pending once per site session', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const data = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) },
  });
  try {
    assert.equal(hasSeenIntro(), false);
    markIntroSeen();
    assert.equal(hasSeenIntro(), true);
    markIntroSeen();
    assert.equal(hasSeenIntro(), true);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous);
    else Reflect.deleteProperty(globalThis, 'sessionStorage');
  }
});
