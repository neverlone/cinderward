'use strict';

// US QWERTY physical rows, unshifted characters, left-to-right.
const ROWS = [
  '`1234567890-=',
  'qwertyuiop[]\\',
  "asdfghjkl;'",
  'zxcvbnm,./',
];

// Shifted -> unshifted, so "!@#" walks are recognized as "123" walks.
const SHIFT_MAP = {
  '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5',
  '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=',
  '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'",
  '<': ',', '>': '.', '?': '/',
};

function buildAdjacency() {
  const adj = new Map();
  const at = (r, c) => (ROWS[r] && ROWS[r][c]) || null;

  for (let r = 0; r < ROWS.length; r++) {
    const row = ROWS[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const neighbors = new Set();
      const left = at(r, c - 1);
      const right = at(r, c + 1);
      if (left) neighbors.add(left);
      if (right) neighbors.add(right);
      // Rows are of unequal length; approximate vertical neighbors by
      // scaling the column index proportionally to the shorter row.
      for (const dr of [-1, 1]) {
        const otherRow = ROWS[r + dr];
        if (!otherRow) continue;
        const scaled = Math.round((c / (row.length - 1 || 1)) * (otherRow.length - 1));
        const vNeighbor = otherRow[scaled];
        if (vNeighbor) neighbors.add(vNeighbor);
        if (otherRow[scaled - 1]) neighbors.add(otherRow[scaled - 1]);
        if (otherRow[scaled + 1]) neighbors.add(otherRow[scaled + 1]);
      }
      adj.set(ch, neighbors);
    }
  }
  return adj;
}

const ADJACENCY = buildAdjacency();

function normalizeForWalk(ch) {
  const lower = ch.toLowerCase();
  return SHIFT_MAP[lower] || SHIFT_MAP[ch] || lower;
}

function areAdjacent(a, b) {
  const na = normalizeForWalk(a);
  const nb = normalizeForWalk(b);
  const neighbors = ADJACENCY.get(na);
  return Boolean(neighbors && neighbors.has(nb));
}

// Returns the longest run length (>= minLen counts) of consecutive
// keyboard-adjacent characters found anywhere in the string, in either
// typing direction.
function longestKeyboardWalk(str, minLen = 4) {
  let best = 0;
  let bestSpan = '';
  let runStart = 0;

  for (let i = 1; i <= str.length; i++) {
    const brokeRun = i === str.length || !areAdjacent(str[i - 1], str[i]);
    if (brokeRun) {
      const runLen = i - runStart;
      if (runLen > best) {
        best = runLen;
        bestSpan = str.slice(runStart, i);
      }
      runStart = i;
    }
  }
  return best >= minLen ? { length: best, span: bestSpan } : null;
}

module.exports = { longestKeyboardWalk, areAdjacent };
