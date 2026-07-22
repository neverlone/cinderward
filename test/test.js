'use strict';

const assert = require('assert');
const { analyze } = require('../lib/analyze');
const { longestKeyboardWalk } = require('../lib/keyboard');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test('flags an exact common password', () => {
  const report = analyze('password');
  assert.strictEqual(report.band, 'Very Weak');
  assert.ok(report.findings.some((f) => f.includes('common password')));
});

test('flags a qwerty keyboard walk', () => {
  const walk = longestKeyboardWalk('qwertyuiop');
  assert.ok(walk);
  assert.strictEqual(walk.length, 10);
});

test('does not falsely flag a walk in random strong text', () => {
  const walk = longestKeyboardWalk('Xk#9mQ2vLp7');
  assert.strictEqual(walk, null);
});

test('flags a sequential run', () => {
  const report = analyze('abcd1234');
  assert.ok(report.findings.some((f) => f.includes('sequential run')));
});

test('flags a repeated character run', () => {
  const report = analyze('aaaaaaaa');
  assert.ok(report.findings.some((f) => f.includes('repeats')));
});

test('flags a year pattern', () => {
  const report = analyze('summer2024');
  assert.ok(report.findings.some((f) => f.includes('plausible year')));
});

test('leetspeak substitution is still caught by the dictionary check', () => {
  const report = analyze('p@ssw0rd');
  assert.ok(report.findings.some((f) => f.toLowerCase().includes('password')));
});

test('a long random passphrase scores Very Strong with no findings', () => {
  const report = analyze('correcthorsebatterystaple9!Zq');
  assert.strictEqual(report.findings.length, 0);
  assert.strictEqual(report.band, 'Very Strong');
});

test('strength bands are monotonic with effective entropy', () => {
  const weak = analyze('password');
  const strong = analyze('Xk#9mQ2!vLp7Rt5&');
  assert.ok(strong.effectiveEntropyBits > weak.effectiveEntropyBits);
});

test('throws on empty input', () => {
  assert.throws(() => analyze(''), TypeError);
});

console.log(`\n${passed} passing`);
