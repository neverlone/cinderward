'use strict';

// A compact, hand-curated set of extremely common passwords, names, and
// filler words. This is not meant to be exhaustive (real crackers use
// lists with hundreds of millions of entries) -- it's here to catch the
// obviously-bad cases so the demo has real teeth without shipping a
// multi-megabyte wordlist.
const COMMON_PASSWORDS = [
  'password', 'passw0rd', 'p@ssword', 'p@ssw0rd', '123456', '1234567',
  '12345678', '123456789', '1234567890', 'qwerty', 'qwertyuiop', 'letmein',
  'welcome', 'monkey', 'dragon', 'master', 'login', 'admin', 'administrator',
  'root', 'iloveyou', 'sunshine', 'princess', 'football', 'baseball',
  'basketball', 'soccer', 'shadow', 'superman', 'batman', 'trustno1',
  'starwars', 'freedom', 'whatever', 'ninja', 'mustang', 'access',
  'flower', 'hunter', 'buster', 'jordan', 'harley', 'ranger', 'tigger',
  'charlie', 'michael', 'jennifer', 'jessica', 'michelle', 'daniel',
  'thomas', 'robert', 'matthew', 'joshua', 'andrew', 'george', 'summer',
  'winter', 'autumn', 'spring', 'orange', 'purple', 'yellow', 'silver',
  'golden', 'diamond', 'chocolate', 'cookie', 'donuts', 'coffee',
  'internet', 'computer', 'keyboard', 'network', 'server', 'system',
  'changeme', 'letmeinnow', 'passphrase', 'secret', 'security', 'default',
  'guest', 'welcome1', 'abc123', 'iloveyou1', 'zaq1zaq1', '1q2w3e4r',
  '1qaz2wsx', 'qazwsx', 'asdfghjkl', 'zxcvbnm', 'password1', 'password123',
];

// Small fragment list to catch "date + word" style passwords (e.g. summer2024).
const COMMON_WORDS = new Set(COMMON_PASSWORDS);

function bestDictionaryMatch(normalized) {
  if (COMMON_WORDS.has(normalized)) {
    return { word: normalized, kind: 'exact' };
  }
  // Substring containment catches things like "myp@ssword99" or "iloveyou2024".
  for (const word of COMMON_PASSWORDS) {
    if (word.length >= 5 && normalized.includes(word)) {
      return { word, kind: 'substring' };
    }
  }
  return null;
}

module.exports = { COMMON_PASSWORDS, bestDictionaryMatch };
