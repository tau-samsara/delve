// Joins src/*.js (in filename order) and strips comments and whitespace into delve.user.js. Names are kept:
// the Tube's workers and the hiss reduction run from the source text of named functions.
// Also writes version.txt, the @version alone, which the update check reads from GitHub.
// Usage: node build.mjs          write both files (first time: npm install)
//        node build.mjs --check  fail if they are not what src/ builds
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const HEADER_FILE = '00-header.js';   // the userscript header and the license, kept as written
const scriptFile = fileURLToPath(import.meta.url);
const root = path.dirname(scriptFile);
const srcDir = path.join(root, 'src');
const target = path.join(root, 'delve.user.js');
const versionTarget = path.join(root, 'version.txt');

// Git may check files out with Windows line endings; the build always uses \n.
const readText = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

export const readBuiltScript = () => readText(target);
export const readBuiltVersion = () => (existsSync(versionTarget) ? readText(versionTarget) : '');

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

export function buildVersion() {
  const [, version] = /^\/\/ @version\s+(\S+)/m.exec(readText(path.join(srcDir, HEADER_FILE)));
  return version + '\n';
}

function run() {
  const built = buildScript(), version = buildVersion();
  if (!process.argv.includes('--check')) {
    writeFileSync(target, built);
    writeFileSync(versionTarget, version);
    console.log(`built delve.user.js and version.txt from src/ (${Math.round(Buffer.byteLength(built) / 1000)} KB)`);
  } else if (readBuiltScript() === built && readBuiltVersion() === version) {
    console.log('delve.user.js and version.txt match src/');
  } else {
    console.error('delve.user.js or version.txt is out of date with src/. Run: node build.mjs');
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptFile) run();
