// Joins src/*.js (in filename order) and strips comments and whitespace into delve.user.js. Names are kept:
// the Tube's workers and the hiss reduction run from the source text of named functions.
// Usage: node build.mjs          write delve.user.js (first time: npm install)
//        node build.mjs --check  fail if delve.user.js is not what src/ builds
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const HEADER_FILE = '00-header.js';   // the userscript header and the license, kept as written
const scriptFile = fileURLToPath(import.meta.url);
const root = path.dirname(scriptFile);
const srcDir = path.join(root, 'src');
const target = path.join(root, 'delve.user.js');

// Git may check files out with Windows line endings; the build always uses \n.
const readText = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

export const readBuiltScript = () => readText(target);

export function buildScript() {
  const read = name => readText(path.join(srcDir, name));
  const code = readdirSync(srcDir)
    .filter(name => name.endsWith('.js') && name !== HEADER_FILE)
    .sort()
    .map(read)
    .join('');
  const stripped = transformSync(code, { minifyWhitespace: true, legalComments: 'none', charset: 'utf8', target: 'esnext' }).code;
  return read(HEADER_FILE) + stripped;
}

function run() {
  const built = buildScript();
  if (!process.argv.includes('--check')) {
    writeFileSync(target, built);
    console.log(`built delve.user.js from src/ (${Math.round(Buffer.byteLength(built) / 1000)} KB)`);
  } else if (readBuiltScript() === built) {
    console.log('delve.user.js matches src/');
  } else {
    console.error('delve.user.js is out of date with src/. Run: node build.mjs');
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptFile) run();
