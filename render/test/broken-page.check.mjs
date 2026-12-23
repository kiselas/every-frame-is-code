// A page that throws while loading must fail quickly and say why. Run from the repository root; needs Chrome.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'broken-page-'));
try {
  const page = join(dir, 'film.html');
  writeFileSync(page, '<canvas></canvas><script>throw new Error("no such shot")</script>');
  for (const args of [['render/render.mjs', page, join(dir, 'out.mp4'), '--no-audio'], ['render/still.mjs', page, dir, '0']]) {
    const run = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 40000 });
    assert.equal(run.status, 1, `${args[0]} should exit with 1, got ${run.status ?? run.signal}`);
    assert.match(run.stderr, /the page failed to load: no such shot/);
  }
  console.log('Broken page reported OK');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
