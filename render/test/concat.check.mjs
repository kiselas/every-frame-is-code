// Run from the repository root with Chrome, ffmpeg and ffprobe available.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), "editor's temp-"));
try {
  const output = join(dir, 'clip.mp4');
  // Two one-second chunks exercise the final concat step.
  execFileSync(process.execPath, [
    'render/render.mjs', 'examples/paper/film.html', output,
    '--to', '2', '--fps', '2', '--workers', '1', '--scale', '0.25', '--no-audio',
  ], { env: { ...process.env, TMPDIR: dir, TMP: dir, TEMP: dir }, stdio: 'inherit' });
  const frames = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-count_frames',
    '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', output,
  ], { encoding: 'utf8' });
  assert.equal(frames.trim(), '4');
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); // Windows may hold the folder for a moment after ffmpeg has gone
}
