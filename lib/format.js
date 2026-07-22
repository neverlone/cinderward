'use strict';

const BAND_COLORS = {
  'Very Weak': '\x1b[31m', // red
  Weak: '\x1b[33m', // yellow
  Fair: '\x1b[33m', // yellow
  Strong: '\x1b[32m', // green
  'Very Strong': '\x1b[32m', // green
};
const RESET = '\x1b[0m';

function gauge(blocks, total = 5) {
  const filled = '█'.repeat(blocks);
  const empty = '░'.repeat(total - blocks);
  return filled + empty;
}

function renderReport(report, { color = true } = {}) {
  const c = color ? BAND_COLORS[report.band] || '' : '';
  const r = color ? RESET : '';
  const lines = [];

  lines.push(`Password: ${'*'.repeat(report.length)} (${report.length} characters)`);
  lines.push(`Strength: ${c}${gauge(report.blocks)} ${report.band}${r}`);
  lines.push(
    `Entropy:  ${report.effectiveEntropyBits} bits effective (${report.rawEntropyBits} bits raw)`,
  );
  lines.push('');

  if (report.findings.length === 0) {
    lines.push('No common weaknesses detected.');
  } else {
    lines.push('Weaknesses detected:');
    for (const finding of report.findings) {
      lines.push(`  - ${finding}`);
    }
  }

  lines.push('');
  lines.push('Estimated time to crack (average case):');
  const nameWidth = Math.max(...report.crackTimes.map((c) => c.scenario.length));
  for (const { scenario, estimate } of report.crackTimes) {
    lines.push(`  ${scenario.padEnd(nameWidth)}  ${estimate}`);
  }

  return lines.join('\n');
}

module.exports = { renderReport, gauge };
