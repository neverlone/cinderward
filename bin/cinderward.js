#!/usr/bin/env node
'use strict';

const { analyze } = require('../lib/analyze');
const { renderReport } = require('../lib/format');

const CTRL_C = '';
const BACKSPACE_DEL = '';
const BACKSPACE_BS = '';

function printUsage() {
  console.log('Usage: cinderward [password]');
  console.log('  If no password is given as an argument, you will be prompted');
  console.log('  and your input will be masked with * as you type.');
}

// Reads a line from stdin with each keystroke echoed as "*" instead of
// the real character. Falls back to a plain readline prompt when stdin
// is not an interactive TTY (e.g. piped input in a test/CI context).
function readMaskedPassword(promptText) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      const readline = require('readline');
      const rl = readline.createInterface({ input: process.stdin });
      rl.question(promptText, (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    process.stdout.write(promptText);
    const stdin = process.stdin;
    let input = '';

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
    };

    const onData = (char) => {
      if (char === CTRL_C) {
        cleanup();
        process.stdout.write('\n');
        process.exit(130);
      } else if (char === '\r' || char === '\n') {
        cleanup();
        process.stdout.write('\n');
        resolve(input);
      } else if (char === BACKSPACE_DEL || char === BACKSPACE_BS) {
        if (input.length > 0) {
          input = input.slice(0, -1);
          process.stdout.write('\b \b');
        }
      } else {
        input += char;
        process.stdout.write('*');
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('-h') || args.includes('--help')) {
    printUsage();
    return;
  }

  let password = args[0];
  if (!password) {
    password = await readMaskedPassword('Enter password to audit: ');
  }

  if (!password) {
    console.error('No password provided.');
    process.exitCode = 1;
    return;
  }

  const report = analyze(password);
  console.log('');
  console.log(renderReport(report));
  console.log('');
}

main().catch((err) => {
  console.error('cinderward: ' + err.message);
  process.exitCode = 1;
});
