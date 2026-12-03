import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const imageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const imageFolders = ['web/public/', 'docs/'];

const binaryExtensions = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.mp3', '.ogg', '.wav',
  '.wasm', '.tflite', '.woff', '.woff2', '.ttf', '.otf', '.zip', '.pdf',
]);

const contentRules = [
  { reason: 'AWS access key id', pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/ },
  { reason: 'private key header', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { reason: 'AWS secret key name', pattern: new RegExp('aws_secret' + '_access_key', 'i') },
  { reason: 'VAPID private key value', pattern: new RegExp('VAPID_PRIVATE' + '_KEY=\\S') },
  { reason: 'AWS ARN with an account id', pattern: /arn:aws[a-z-]*:[a-z0-9-]+:[a-z0-9-]*:\d{12}\b/ },
  { reason: 'em dash', pattern: /\u2014/ },
  { reason: 'en dash', pattern: /\u2013/ },
  { reason: 'emoji', pattern: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u },
];

function listFiles() {
  const output = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  return output.split('\0').filter((entry) => entry.length > 0);
}

function loadPrivateTerms() {
  const path = join(root, 'scripts', 'terms.local.json');
  if (!existsSync(path)) return { terms: [], restricted: [] };
  const parsed = JSON.parse(readFileSync(path, 'utf8'));
  return {
    terms: (parsed.terms ?? []).map((term) => String(term).toLowerCase()),
    restricted: (parsed.restricted ?? []).map((entry) => ({
      term: String(entry.term).toLowerCase(),
      allowedIn: entry.allowedIn ?? [],
    })),
  };
}

function forbiddenFileReason(file) {
  const name = basename(file);
  if (name === '.env' || (name.startsWith('.env.') && name !== '.env.example')) return 'forbidden env file';
  if (name.endsWith('.local.json')) return 'forbidden local file';
  if (name.endsWith('.pem') || name.endsWith('.key')) return 'forbidden key file';
  if (name === 'samconfig.toml') return 'forbidden deployment config';
  if (file.startsWith('private/')) return 'private notes must not be tracked';
  if (imageExtensions.has(extname(file).toLowerCase()) && !imageFolders.some((folder) => file.startsWith(folder))) {
    return 'image outside web/public and docs';
  }
  return null;
}

function isSkipped(file) {
  const parts = file.split('/');
  if (parts.includes('node_modules') || parts.includes('dist')) return true;
  if (basename(file) === 'package-lock.json') return true;
  return binaryExtensions.has(extname(file).toLowerCase());
}

function isBinary(buffer) {
  return buffer.subarray(0, 8192).includes(0);
}

const privateTerms = loadPrivateTerms();
const findings = [];

for (const file of listFiles()) {
  const fileReason = forbiddenFileReason(file);
  if (fileReason) findings.push(`${file}:1: ${fileReason}`);

  const absolute = join(root, file);
  if (isSkipped(file) || !existsSync(absolute)) continue;
  const buffer = readFileSync(absolute);
  if (isBinary(buffer)) continue;

  const lines = buffer.toString('utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    const where = `${file}:${index + 1}`;
    for (const rule of contentRules) {
      if (rule.pattern.test(line)) findings.push(`${where}: ${rule.reason}`);
    }
    const lower = line.toLowerCase();
    if (privateTerms.terms.some((term) => lower.includes(term))) {
      findings.push(`${where}: private term`);
    }
    for (const entry of privateTerms.restricted) {
      if (lower.includes(entry.term) && !entry.allowedIn.includes(file)) {
        findings.push(`${where}: restricted term outside its allowed files`);
      }
    }
  });
}

if (findings.length === 0) {
  console.log('clean');
} else {
  console.log(findings.join('\n'));
  process.exitCode = 1;
}
