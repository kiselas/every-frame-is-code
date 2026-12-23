// Fails when a Markdown file links to, or shows, a tracked-tree path that is not there.
// Usage: node scripts/check-links.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Compare with what git tracks: an ignored file exists locally but is missing on GitHub.
const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const known = new Set(tracked);
for (const file of tracked) for (let d = path.posix.dirname(file); d !== '.'; d = path.posix.dirname(d)) known.add(d);
known.add('.');

const missing = [];
for (const file of tracked.filter(f => f.endsWith('.md'))) {
  const text = readFileSync(file, 'utf8').replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
  for (const m of text.matchAll(/\]\(([^)\s]+)[^)]*\)|(?:src|href)="([^"]+)"/g)) {
    const link = m[1] || m[2];
    if (/^([a-z][a-z+.-]*:|\/\/|#)/i.test(link)) continue;
    const target = path.posix.join(path.posix.dirname(file), decodeURI(link.split(/[?#]/)[0])).replace(/\/$/, '');
    if (!known.has(target)) missing.push(`${file}: ${link}`);
  }
}
if (missing.length) {
  console.error(`Missing files:\n${missing.join('\n')}`);
  process.exit(1);
}
console.log('links OK');
