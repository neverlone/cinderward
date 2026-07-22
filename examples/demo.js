'use strict';

// Runs cinderward's analysis on a handful of representative passwords,
// from terrible to excellent, and prints the full report for each.
// Run with: node examples/demo.js

const { analyze } = require('../lib/analyze');
const { renderReport } = require('../lib/format');

const SAMPLES = [
  'password',
  'qwertyuiop',
  'summer2024',
  'Tr0ub4dor',
  'Xk#9mQ2!vLp7Rt5&',
  'correcthorsebatterystaple9!Zq',
];

for (const sample of SAMPLES) {
  console.log('='.repeat(60));
  console.log(renderReport(analyze(sample), { color: false }));
}
console.log('='.repeat(60));
