# cinderward

A dependency-free CLI that audits password strength the way an attacker
actually thinks, not just by counting characters — then tells you how long
each of a few realistic attackers would take to crack it.

## Why it's interesting

Most "strength meters" just check length and character variety. That misses
the patterns real attackers try first: keyboard walks, dictionary words with
leetspeak swapped in, tacked-on years, repeated or sequential runs. cinderward
instead runs a small battery of real cracking heuristics against the
password itself:

- **Dictionary check** with leetspeak normalization (`p@ssw0rd` → `password`)
- **Keyboard-walk detection** — finds runs like `qwerty` or `1qaz2wsx` by
  walking an actual QWERTY adjacency graph (including shifted keys), not a
  fixed list of banned substrings
- **Sequential-run detection** — `abcd`, `4321`, etc.
- **Repeated-pattern detection** — `aaaa`, `ababab`, `121212`
- **Year/date detection** — `summer2024`-style passwords
- Each finding subtracts real bits of entropy rather than just failing a
  boolean check, so the final score reflects *effective* search space, not
  theoretical search space
- Estimated crack time under three attacker profiles (throttled online
  login, offline slow-hash, offline GPU farm)

It's a security-education toy: nothing here transmits, stores, or logs the
password anywhere — it's a pure local, in-memory calculation.

## Install / run

Requires Node.js >= 14, no dependencies to install.

```bash
git clone https://github.com/neverlone/cinderward.git
cd cinderward
node bin/cinderward.js "Tr0ub4dor&3"
```

Or run it interactively (input is masked with `*` as you type):

```bash
node bin/cinderward.js
```

## Usage example

```
$ node bin/cinderward.js "Tr0ub4dor"

Password: ********* (9 characters)
Strength: ███░░ Fair
Entropy:  53.6 bits effective (53.6 bits raw)

No common weaknesses detected.

Estimated time to crack (average case):
  online, throttled (10 guesses/sec)    ~214,482 centuries
  offline, slow hash (10k guesses/sec)  ~214 centuries
  offline, GPU farm (10B guesses/sec)   ~7.8 days
```

Notice the GPU-farm row: the same password that would survive a throttled
login form for hundreds of centuries falls in a week against fast offline
hashing, which is the whole point of showing multiple attacker profiles
instead of one single score. Compare that to `summer2024`, which trips the
dictionary and year checks directly:

```
$ node bin/cinderward.js "summer2024"

Password: ********** (10 characters)
Strength: █░░░░ Very Weak
Entropy:  12.7 bits effective (51.7 bits raw)

Weaknesses detected:
  - contains the common password fragment "summer"
  - contains a plausible year ("2024")

Estimated time to crack (average case):
  online, throttled (10 guesses/sec)    ~5.5 minutes
  offline, slow hash (10k guesses/sec)  instantly
  offline, GPU farm (10B guesses/sec)   instantly
```

Run `node examples/demo.js` for a tour across six sample passwords from
`password` to a 29-character random passphrase.

## How it works

1. `lib/keyboard.js` builds an adjacency graph of the physical QWERTY layout
   (row + column neighbors, with a shift-key map so `!@#` walks are treated
   the same as `123`) and finds the longest adjacent-key run in the input.
2. `lib/dictionary.js` holds a small curated list of extremely common
   passwords/words, matched after leetspeak normalization.
3. `lib/analyze.js` computes a raw Shannon-style entropy estimate from
   password length and character-class pool size, then subtracts a bit
   penalty for every weakness found (dictionary hit, keyboard walk,
   sequential run, repeated pattern, year pattern, short length). The
   result is "effective entropy," which drives both the strength band
   (Very Weak → Very Strong) and the crack-time table
   (`guesses = 2^entropy / 2`, divided by an attacker's guesses/second).
4. `lib/format.js` renders the report as an ASCII gauge plus a findings list.
5. `bin/cinderward.js` is the CLI: it accepts a password as an argument, or
   prompts and masks keystrokes with `*` when run interactively.

## Tests

```bash
node test/test.js
```

Covers: dictionary matching, keyboard-walk detection (true positive and
true negative), sequential-run detection, repeated-pattern detection, year
detection, leetspeak normalization, and that stronger passwords score
higher than weaker ones.

## License

MIT — see [LICENSE](LICENSE).
