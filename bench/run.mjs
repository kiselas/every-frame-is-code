// The benchmark: the same film tasks given to the same agent with the kit and without it, rendered and measured the same way.
// Usage: node bench/run.mjs --models sonnet [--prompts explainer,chart] [--arms bare,kit] [--run NAME] [--jobs 2]
//                           [--budget 5] [--timeout 45] [--work DIR] [--final] [--force] [--dry]
//   --models   names the agent CLI understands, comma-separated: one column of the comparison each. Required.
//   --prompts  ids from bench/prompts.json (default: all ten)
//   --arms     ids from bench/arms.json (default: those without "default": false, that is bare and kit)
//   --run      a name for bench/results/<run>/ (default: the date and the models). The same name resumes: a finished cell is not run again
//   --jobs     agents working at once (default 2)
//   --budget   the most one agent may spend, in USD (default 5); --timeout: minutes before it is stopped (default 45)
//   --work     where the agents work (default: the system temp directory). Never inside this repository: an agent without the kit must not find it
//   --final    render the result at full size and frame rate (default: a draft, half size)
//   --force    run finished cells again;  --dry: prepare the folders and print the tasks, start no agent
// Writes bench/results/<run>/: run.json, <prompt>/<model>/<arm>/{task.md, agent.json, film/, film.mp4, sheet.png, metrics.json}, index.html.
// Exit code: 0 every cell rendered, 1 some did not, 2 the tool failed.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildTask, toolPaths, isExcluded, stripSkill, slug, BARE_TOOLS } from './lib.mjs';
import { measureFilm, run, killTree, findBash } from './measure.mjs';
import { buildPage } from './page.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const HELP = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 14).map(l => l.replace(/^\/\/ ?/, '')).join('\n');
function fail(msg) { console.error(msg); process.exit(2); }

const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args.splice(i, 2)[1]; if (v === undefined || v.startsWith('--')) fail(`${n} needs a value\n\n${HELP}`); return v; };
if (flag('--help') || flag('-h')) { console.log(HELP); process.exit(0); }
const final = flag('--final'), force = flag('--force'), dry = flag('--dry');
const list = s => s.split(',').map(x => x.trim()).filter(Boolean);
const models = list(opt('--models', ''));
const allPrompts = JSON.parse(fs.readFileSync(path.join(HERE, 'prompts.json'), 'utf8'));
const allArms = JSON.parse(fs.readFileSync(path.join(HERE, 'arms.json'), 'utf8'));
const promptIds = list(opt('--prompts', allPrompts.map(p => p.id).join(',')));
const armIds = list(opt('--arms', Object.keys(allArms).filter(a => allArms[a].default !== false).join(',')));
const jobs = Math.max(1, parseInt(opt('--jobs', '2'), 10) || 1);
const budget = parseFloat(opt('--budget', '5')), timeoutMin = parseFloat(opt('--timeout', '45'));
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
const runName = slug(opt('--run', `${stamp}-${models.join('-')}`));
// The real path, not a Windows short name (C:\\Users\\ALEKKI~1\\...): the agent's permission check refuses to write under a path with a ~1 in it.
const workBase = path.resolve(opt('--work', path.join(os.tmpdir(), 'motion-kit-bench')));
fs.mkdirSync(workBase, { recursive: true });
const workRoot = path.join(fs.realpathSync.native(workBase), runName);
if (args.length) fail(`unexpected: ${args.join(' ')}\n\n${HELP}`);
if (!models.length) fail(`--models is required\n\n${HELP}`);
for (const id of promptIds) if (!allPrompts.some(p => p.id === id)) fail(`no prompt "${id}" in bench/prompts.json`);
for (const id of armIds) if (!allArms[id]) fail(`no arm "${id}" in bench/arms.json`);
if (!path.relative(ROOT, workRoot).startsWith('..')) fail('--work must be outside the repository: an agent without the kit must not be able to find it');
const prompts = allPrompts.filter(p => promptIds.includes(p.id));
const runDir = path.join(HERE, 'results', runName);

// ------------------------------------------------------------------ the agent
// One adapter so far: Claude Code, headless. --safe-mode keeps the user's own skills, instructions, plugins and MCP servers out of both arms,
// so the kit is the only difference. The agent may edit files in its folder and run the commands below without asking; anything else is refused.
const ALLOW = ['node', 'bash', 'ffmpeg', 'ffprobe', 'ls', 'mkdir', 'cp', 'mv', 'cat', 'head', 'tail', 'wc', 'grep', 'find', 'pwd', 'echo', 'cd', 'python', 'python3'];
function agentCommand(model, settingsFile) {
  return ['claude', ['-p', '--safe-mode', '--model', model, '--output-format', 'json', '--permission-mode', 'acceptEdits', '--permission-prompts', 'none',
    '--settings', settingsFile, '--max-budget-usd', String(budget), '--no-session-persistence']];
}
function parseAgent(stdout) {
  const line = stdout.trim().split('\n').reverse().find(l => l.startsWith('{'));
  try {
    const j = JSON.parse(line);
    return { ok: !j.is_error, costUsd: j.total_cost_usd ?? null, minutes: j.duration_ms ? +(j.duration_ms / 60e3).toFixed(1) : null, turns: j.num_turns ?? null,
      denials: (j.permission_denials || []).length, model: Object.keys(j.modelUsage || {})[0] || null, stop: j.subtype || j.terminal_reason || null,
      outputTokens: j.usage ? j.usage.output_tokens : null, reply: String(j.result ?? '').slice(0, 600) };
  } catch { return { ok: false, stop: 'no result', reply: stdout.slice(-600) }; }
}

function runAgent(model, cwd, task, settingsFile) {
  return new Promise(res => {
    const [cmd, argv] = agentCommand(model, settingsFile), t0 = Date.now();
    const p = spawn(cmd, argv, { cwd, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const so = [], se = []; p.stdout.on('data', d => so.push(d)); p.stderr.on('data', d => se.push(d));
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; killTree(p); }, timeoutMin * 60e3);
    p.on('error', e => { clearTimeout(timer); res({ ok: false, stop: e.code === 'ENOENT' ? `${cmd} not found on PATH` : e.message }); });
    p.on('close', code => {
      clearTimeout(timer);
      const a = parseAgent(Buffer.concat(so).toString());
      if (timedOut) Object.assign(a, { ok: false, stop: `stopped after ${timeoutMin} min` });
      if (a.minutes == null) a.minutes = +((Date.now() - t0) / 60e3).toFixed(1);
      if (code && !a.ok && a.stop === 'no result') a.reply = (Buffer.concat(se).toString() || a.reply).slice(-600);
      res(a);
    });
    p.stdin.end(task);
  });
}

// ------------------------------------------------------------------ the folder an agent works in
let kitTar = null;   // a promise: the jobs run side by side and must all wait for the one archive
function packKit() {
  return kitTar ??= (async () => {
    fs.mkdirSync(workRoot, { recursive: true });
    const tar = path.join(workRoot, 'kit.tar');
    await run(findBash(), ['scripts/pack-skill.sh', tar.replace(/\\/g, '/')], { cwd: ROOT });
    return tar;
  })();
}

const walk = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).replace(/\\/g, '/')]);

async function prepare(dir, arm) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'film'), { recursive: true });
  const modules = path.join(ROOT, 'render', 'node_modules');
  if (!fs.existsSync(path.join(modules, 'playwright-core'))) fail('run `npm ci` in render/ first');
  if (arm.kit) {
    fs.copyFileSync(await packKit(), path.join(dir, 'kit.tar'));
    await run('tar', ['-xf', 'kit.tar'], { cwd: dir });
    fs.rmSync(path.join(dir, 'kit.tar'));
    const kit = path.join(dir, 'motion-kit'), removed = walk(kit).filter(f => isExcluded(f, arm.exclude));
    for (const f of removed) fs.rmSync(path.join(kit, f));
    if (removed.length) fs.writeFileSync(path.join(kit, 'SKILL.md'), stripSkill(fs.readFileSync(path.join(kit, 'SKILL.md'), 'utf8'), removed));
    fs.cpSync(modules, path.join(kit, 'render', 'node_modules'), { recursive: true });
    return removed;
  }
  fs.mkdirSync(path.join(dir, 'tools'));
  for (const f of BARE_TOOLS) fs.copyFileSync(path.join(ROOT, 'render', f), path.join(dir, 'tools', f));
  fs.cpSync(modules, path.join(dir, 'tools', 'node_modules'), { recursive: true });
  return [];
}

// The film as the agent left it (sources only), and a one-file copy that plays from the results folder.
async function keepFilm(work, cell) {
  const src = path.join(work, 'film'), dst = path.join(cell, 'film');
  fs.rmSync(dst, { recursive: true, force: true });
  if (!fs.existsSync(src)) return;
  // no renders, no dependencies, nothing huge: the agent's own mp4 is not the one that is measured
  fs.cpSync(src, dst, { recursive: true, filter: f => { const s = fs.statSync(f); return s.isDirectory() ? path.basename(f) !== 'node_modules' : !/\.(mp4|mov|webm)$/i.test(f) && s.size < 5e6; } });
  const page = path.join(src, 'film.html');
  if (fs.existsSync(page)) await run(process.execPath, [path.join(ROOT, 'runtime', 'inline.mjs'), page, path.join(dst, 'film.inline.html')]).catch(() => {});
}

// ------------------------------------------------------------------ main
const git = a => run('git', a, { cwd: ROOT }).then(r => r.out.toString().trim()).catch(() => '');
const cells = prompts.flatMap(p => models.flatMap(m => armIds.map(a => ({ prompt: p, model: m, armId: a, arm: allArms[a] }))));

async function one(c) {
  const name = `${c.prompt.id} / ${c.model} / ${c.armId}`;
  const cell = path.join(runDir, c.prompt.id, slug(c.model), c.armId), work = path.join(workRoot, `${c.prompt.id}--${slug(c.model)}--${c.armId}`);
  const done = fs.existsSync(path.join(cell, 'metrics.json')) && fs.existsSync(path.join(cell, 'agent.json'));
  if (done && !force) { console.log(`${name}: already done`); return JSON.parse(fs.readFileSync(path.join(cell, 'metrics.json'), 'utf8')).rendered; }
  fs.mkdirSync(cell, { recursive: true });
  const task = buildTask(c.prompt, c.arm, toolPaths(c.arm));
  fs.writeFileSync(path.join(cell, 'task.md'), task);
  const removed = await prepare(work, c.arm);
  const settings = path.join(workRoot, `${path.basename(work)}.settings.json`);
  // on Windows the agent has a PowerShell tool next to Bash and reaches for it first
  const shells = process.platform === 'win32' ? ['Bash', 'PowerShell'] : ['Bash'];
  fs.writeFileSync(settings, JSON.stringify({ permissions: { allow: shells.flatMap(sh => ALLOW.map(c => `${sh}(${c} *)`)).concat('Bash(ls)', 'Bash(pwd)') } }));
  if (dry) { console.log(`${name}: prepared ${work}${removed.length ? ` (without ${removed.length} files)` : ''}`); return true; }
  console.log(`${name}: the agent is working`);
  const agent = await runAgent(c.model, work, task, settings);
  fs.writeFileSync(path.join(cell, 'agent.json'), JSON.stringify({ ...agent, removed }, null, 1));
  console.log(`${name}: agent ${agent.ok ? 'finished' : `failed (${agent.stop})`} in ${agent.minutes} min${agent.costUsd != null ? `, $${agent.costUsd.toFixed(2)}` : ''}`);
  await keepFilm(work, cell);
  const m = await measureFilm({ page: path.join(work, 'film', 'film.html'), out: cell, prompt: c.prompt, final, log: s => console.log(`${name}: ${s}`) });
  fs.writeFileSync(path.join(cell, 'metrics.json'), JSON.stringify(m, null, 1));
  console.log(`${name}: ${m.rendered ? `rendered, ${m.duration} s` : m.error}`);
  return m.rendered;
}

try {
  fs.mkdirSync(runDir, { recursive: true });
  const meta = { run: runName, started: new Date().toISOString(), kit: await git(['rev-parse', '--short', 'HEAD']), kitDirty: !!(await git(['status', '--porcelain', '--untracked-files=no'])),
    models, arms: Object.fromEntries(armIds.map(a => [a, allArms[a]])), prompts, final, budget, timeoutMin };
  const metaFile = path.join(runDir, 'run.json');
  if (!fs.existsSync(metaFile) || force) fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
  else {   // a resumed run keeps its start and gains what is new
    const old = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    const merged = { ...old, models: [...new Set([...old.models, ...models])], arms: { ...old.arms, ...meta.arms }, prompts: [...old.prompts, ...prompts.filter(p => !old.prompts.some(o => o.id === p.id))] };
    fs.writeFileSync(metaFile, JSON.stringify(merged, null, 1));
  }
  console.log(`run ${runName}: ${cells.length} film(s) = ${prompts.length} prompt(s) x ${models.length} model(s) x ${armIds.length} arm(s), ${jobs} at a time, kit ${meta.kit}${meta.kitDirty ? ' (uncommitted changes are NOT in the packed kit)' : ''}`);
  const queue = [...cells], results = [];
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    for (let c; (c = queue.shift());) results.push(await one(c).catch(e => { console.error(`${c.prompt.id} / ${c.model} / ${c.armId}: ${e.message}`); return false; }));
  }));
  if (!dry) console.log(`page: ${buildPage(runDir)}`);
  process.exit(results.every(Boolean) ? 0 : 1);
} catch (e) { fail(e.stack || e.message); }
