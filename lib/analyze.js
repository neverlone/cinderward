'use strict';

const { longestKeyboardWalk } = require('./keyboard');
const { bestDictionaryMatch } = require('./dictionary');

const LEET_MAP = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a',
  '$': 's', '!': 'i', '+': 't',
};

function leetNormalize(password) {
  return password
    .toLowerCase()
    .split('')
    .map((ch) => LEET_MAP[ch] || ch)
    .join('');
}

function characterPoolSize(password) {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 33; // common printable symbols
  return pool || 1;
}

// Longest run of strictly ascending or descending character codes,
// e.g. "abcd", "4321", "ponm".
function longestSequentialRun(password, minLen = 3) {
  let best = 0;
  let bestSpan = '';
  let i = 0;
  while (i < password.length - 1) {
    let j = i;
    const dir = password.charCodeAt(i + 1) - password.charCodeAt(i);
    if (dir === 1 || dir === -1) {
      while (
        j + 1 < password.length &&
        password.charCodeAt(j + 1) - password.charCodeAt(j) === dir
      ) {
        j++;
      }
      const runLen = j - i + 1;
      if (runLen > best) {
        best = runLen;
        bestSpan = password.slice(i, j + 1);
      }
      i = j;
    } else {
      i++;
    }
  }
  return best >= minLen ? { length: best, span: bestSpan } : null;
}

// Detects a character (or short block) repeated back-to-back at least
// `minRepeats` times, e.g. "aaaa" or "abab" or "123123123".
function repeatedPattern(password) {
  const n = password.length;
  for (let unitLen = 1; unitLen <= Math.floor(n / 3); unitLen++) {
    const unit = password.slice(0, unitLen);
    let repeats = 1;
    let idx = unitLen;
    while (password.slice(idx, idx + unitLen) === unit) {
      repeats++;
      idx += unitLen;
    }
    if (repeats >= 3 && idx === n) {
      return { unit, repeats };
    }
  }
  // Simple single-char run anywhere, e.g. "helllllo".
  let bestRun = 1;
  let bestChar = '';
  let runLen = 1;
  for (let i = 1; i < n; i++) {
    if (password[i] === password[i - 1]) {
      runLen++;
      if (runLen > bestRun) {
        bestRun = runLen;
        bestChar = password[i];
      }
    } else {
      runLen = 1;
    }
  }
  if (bestRun >= 4) {
    return { unit: bestChar, repeats: bestRun };
  }
  return null;
}

// Catches obvious years (1950-2029) and mmdd/ddmm-ish 4 digit groups.
function datePattern(password) {
  const match = password.match(/(19[5-9]\d|20[0-2]\d)/);
  return match ? match[0] : null;
}

const ATTACK_SCENARIOS = [
  { name: 'online, throttled (10 guesses/sec)', guessesPerSecond: 10 },
  { name: 'offline, slow hash (10k guesses/sec)', guessesPerSecond: 1e4 },
  { name: 'offline, GPU farm (10B guesses/sec)', guessesPerSecond: 1e10 },
];

function humanizeSeconds(seconds) {
  if (!Number.isFinite(seconds)) return 'effectively forever';
  const units = [
    ['century', 60 * 60 * 24 * 365.25 * 100],
    ['year', 60 * 60 * 24 * 365.25],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ];
  if (seconds < 1) return 'instantly';
  const [, centurySize] = units[0];
  if (seconds / centurySize > 1e6) {
    return 'over 1,000,000 centuries (effectively uncrackable)';
  }
  for (const [name, size] of units) {
    if (seconds >= size) {
      const value = seconds / size;
      const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
      const plural = name === 'century' ? 'centuries' : `${name}s`;
      return `~${rounded.toLocaleString('en-US')} ${rounded === 1 ? name : plural}`;
    }
  }
  return 'instantly';
}

const STRENGTH_BANDS = [
  { max: 28, label: 'Very Weak', blocks: 1 },
  { max: 36, label: 'Weak', blocks: 2 },
  { max: 60, label: 'Fair', blocks: 3 },
  { max: 80, label: 'Strong', blocks: 4 },
  { max: Infinity, label: 'Very Strong', blocks: 5 },
];

function bandFor(entropyBits) {
  return STRENGTH_BANDS.find((b) => entropyBits < b.max);
}

/**
 * Analyze a password and return a full report: theoretical vs effective
 * entropy, the specific weaknesses detected, a strength band, and
 * crack-time estimates under a few attack scenarios.
 */
function analyze(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('analyze() requires a non-empty string');
  }

  const findings = [];
  const normalized = leetNormalize(password);

  const rawEntropy = password.length * Math.log2(characterPoolSize(password));

  // Each finding both explains itself and contributes a bit-penalty,
  // representing how much guessing search space it actually removes.
  let penalty = 0;

  const dict = bestDictionaryMatch(normalized);
  if (dict) {
    findings.push(
      dict.kind === 'exact'
        ? `matches a very common password ("${dict.word}")`
        : `contains the common password fragment "${dict.word}"`,
    );
    penalty += dict.kind === 'exact' ? rawEntropy - 6 : rawEntropy * 0.6;
  }

  const walk = longestKeyboardWalk(password);
  if (walk) {
    findings.push(`contains a ${walk.length}-character keyboard walk ("${walk.span}")`);
    penalty += walk.length * 3.5;
  }

  const seq = longestSequentialRun(password);
  if (seq) {
    findings.push(`contains a ${seq.length}-character sequential run ("${seq.span}")`);
    penalty += seq.length * 3;
  }

  const repeat = repeatedPattern(password);
  if (repeat) {
    findings.push(`repeats "${repeat.unit}" ${repeat.repeats} times in a row`);
    penalty += repeat.repeats * 2;
  }

  const date = datePattern(password);
  if (date) {
    findings.push(`contains a plausible year ("${date}")`);
    penalty += 8;
  }

  if (password.length < 8) {
    findings.push(`shorter than 8 characters (${password.length})`);
    penalty += (8 - password.length) * 4;
  }

  const effectiveEntropy = Math.max(0, rawEntropy - penalty);
  const band = bandFor(effectiveEntropy);

  const crackTimes = ATTACK_SCENARIOS.map((scenario) => {
    // Average case: attacker finds it after searching half the space.
    const guesses = Math.pow(2, effectiveEntropy) / 2;
    const seconds = guesses / scenario.guessesPerSecond;
    return { scenario: scenario.name, estimate: humanizeSeconds(seconds) };
  });

  return {
    password,
    length: password.length,
    rawEntropyBits: Math.round(rawEntropy * 10) / 10,
    effectiveEntropyBits: Math.round(effectiveEntropy * 10) / 10,
    band: band.label,
    blocks: band.blocks,
    findings,
    crackTimes,
  };
}

module.exports = { analyze, humanizeSeconds };
