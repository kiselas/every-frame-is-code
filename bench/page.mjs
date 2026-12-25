// The comparison page of a benchmark run: a summary table and, for every task, the films side by side with their names hidden until you vote.
// Usage: node bench/page.mjs bench/results/<run>       writes <run>/index.html (run.mjs does it at the end of a run)
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { summarize, blindOrder, slug } from './lib.mjs';
import { listCells } from './measure.mjs';

const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

export function collect(runDir) {
  const meta = read(path.join(runDir, 'run.json'));
  if (!meta) throw new Error(`no run.json in ${runDir}`);
  const cells = listCells(runDir).map(c => {
    const metrics = read(path.join(c.dir, 'metrics.json')), agent = read(path.join(c.dir, 'agent.json'));
    const prompt = meta.prompts.find(p => p.id === c.prompt), model = meta.models.find(m => slug(m) === c.model) || c.model;
    const rel = f => fs.existsSync(path.join(c.dir, f)) ? [c.prompt, c.model, c.arm, f].join('/') : null;
    return { prompt: c.prompt, model, arm: c.arm, wantsAudio: !!(prompt && prompt.audio), agent, metrics,
      files: { video: rel('film.mp4'), sheet: rel('sheet.png'), page: rel('film/film.inline.html') || rel('film/film.html'), task: rel('task.md') } };
  }).filter(c => c.metrics || c.agent);
  return { meta, cells, summary: summarize(cells) };
}

export function buildPage(runDir) {
  const { meta, cells, summary } = collect(runDir);
  const data = {
    meta: { run: meta.run, started: meta.started, kit: meta.kit, kitDirty: meta.kitDirty, models: meta.models, arms: meta.arms, final: meta.final,
      prompts: meta.prompts.map(p => ({ id: p.id, text: p.text, W: p.W, H: p.H, duration: p.duration, audio: p.audio, areas: p.areas })) },
    summary,
    cells: cells.map(c => ({ ...c, metrics: c.metrics && { ...c.metrics, palette: undefined } })),
    order: Object.fromEntries(meta.prompts.flatMap(p => meta.models.map(m => [`${p.id}|${m}`, blindOrder(Object.keys(meta.arms), `${meta.run}|${p.id}|${m}`)]))),
  };
  const out = path.join(runDir, 'index.html');
  fs.writeFileSync(out, PAGE.replace('__TITLE__', `motion-kit benchmark · ${meta.run}`).replace('__DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c')));
  return out;
}

const PAGE = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
<style>
  :root { --bg: #f6f4ee; --card: #fffdf8; --ink: #1b1c1d; --muted: #6b6860; --line: #dcd7ca; --accent: #c8432b; --good: #2f6f4f; color-scheme: light dark; }
  @media (prefers-color-scheme: dark) { :root { --bg: #161615; --card: #1f1f1d; --ink: #ece9e1; --muted: #9a968b; --line: #34332f; --accent: #e8694f; --good: #7fc79f; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 1280px; margin: 0 auto; padding: 32px 24px 96px; }
  h1 { font-size: 26px; margin: 0 0 4px; letter-spacing: -.01em; }
  h2 { font-size: 19px; margin: 48px 0 6px; }
  h3 { font-size: 13px; margin: 20px 0 8px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .06em; }
  p { margin: 6px 0; max-width: 78ch; }
  .muted { color: var(--muted); }
  code { font: 13px ui-monospace, Consolas, monospace; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; margin-top: 12px; font-variant-numeric: tabular-nums; }
  th, td { padding: 6px 14px 6px 0; text-align: right; border-bottom: 1px solid var(--line); white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; white-space: normal; min-width: 260px; }
  thead th { font-weight: 600; vertical-align: bottom; }
  td small { display: block; color: var(--muted); font-size: 12px; }
  .bar { position: sticky; top: 0; z-index: 2; background: var(--bg); border-bottom: 1px solid var(--line); padding: 10px 0; margin-top: 28px; display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
  button { font: inherit; color: var(--ink); background: var(--card); border: 1px solid var(--line); border-radius: 6px; padding: 6px 12px; cursor: pointer; }
  button:hover { border-color: var(--muted); }
  button.pick { width: 100%; margin-top: 8px; }
  button.picked { background: var(--good); border-color: var(--good); color: var(--bg); }
  .row { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); align-items: start; }
  .row.tall { grid-template-columns: repeat(auto-fit, minmax(220px, 320px)); }
  .cell { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px; }
  .cell video, .cell .none { width: 100%; display: block; border-radius: 6px; background: #000; }
  .cell .none { aspect-ratio: 16 / 9; display: grid; place-items: center; color: #bbb; padding: 16px; text-align: center; font-size: 13px; }
  .name { display: flex; justify-content: space-between; gap: 8px; font-weight: 600; margin-bottom: 8px; }
  .name span:last-child { color: var(--muted); font-weight: 400; }
  dl { display: grid; grid-template-columns: auto auto; gap: 2px 12px; margin: 10px 0 0; font-size: 13px; font-variant-numeric: tabular-nums; }
  dt { color: var(--muted); } dd { margin: 0; text-align: right; }
  .links { margin-top: 8px; font-size: 13px; display: flex; gap: 12px; }
  a { color: var(--accent); }
</style>
<main>
  <h1>With the kit and without it</h1>
  <p class="muted" id="lede"></p>
  <p>The same task, the same agent, the same renderer. One arm gets the kit, the other gets only the renderer and the page contract. The numbers are measured from the rendered video; which film is better is for you to say, so the names stay hidden until you pick.</p>
  <h2>Summary</h2>
  <div class="scroll"><table id="summary"></table></div>
  <div class="bar"><strong id="tally"></strong><button id="reveal"></button><button id="copy">Copy my votes</button><button id="clear">Clear votes</button></div>
  <div id="tasks"></div>
</main>
<script id="data" type="application/json">__DATA__</script>
<script>
const D = JSON.parse(document.getElementById('data').textContent), M = D.meta;
const KEY = 'motion-kit-bench:' + M.run;
const state = Object.assign({ votes: {}, reveal: false }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v != null) k === 'text' ? e.textContent = v : e.setAttribute(k, v); e.append(...kids.filter(k => k != null)); return e; };
const pct = x => x == null ? '–' : Math.round(x * 100) + '%';
const num = (x, d = 1) => x == null ? '–' : (+x).toFixed(d);
const armTitle = a => (M.arms[a] && M.arms[a].title) || a;

document.getElementById('lede').textContent = 'Run ' + M.run + ' · kit ' + M.kit + (M.kitDirty ? ' (plus uncommitted changes that were not packed)' : '') + ' · ' + new Date(M.started).toISOString().slice(0, 10) + ' · ' + (M.final ? 'full-size renders' : 'draft renders, half size');

function summary() {
  const t = document.getElementById('summary'), cols = D.summary, votes = {};
  for (const [k, arm] of Object.entries(state.votes)) { const key = k.split('|')[1] + '|' + arm; votes[key] = (votes[key] || 0) + 1; }
  const rows = [
    ['Films that rendered', c => c.rendered + ' / ' + c.films, 'of the films asked for'],
    ['Right size and length', c => c.onSpec + ' / ' + c.rendered, ''],
    ['Has sound where the task asked for it', c => c.sound || '–', ''],
    ['Opens in motion', c => c.frame0Moves + ' / ' + c.rendered, 'the picture changes within the first 0.3 s'],
    ['Time with nothing moving', c => pct(c.still), 'mean share of a film, lower is livelier'],
    ['Dead stretches', c => c.dead, 'over 2 s with nothing moving, all films'],
    ['Hard cuts per film', c => num(c.cuts), ''],
    ['Dark picture', c => pct(c.dark), 'mean share of the frame under 22% luminance'],
    ['Dark blue picture', c => pct(c.darkBlue), 'the default look: navy and midnight fields'],
    ['Hue families per film', c => num(c.hues), 'of 12'],
    ['Colour change inside a film', c => num(c.variety, 2), '0 one palette throughout, 1 nothing in common'],
    ['Films look alike across tasks', c => c.sameness == null ? '–' : num(c.sameness, 2), '1 the same palette for every task, lower is more varied'],
    ['Cost per film', c => c.costUsd == null ? '–' : '$' + num(c.costUsd, 2), 'median'],
    ['Minutes per film', c => num(c.minutes), 'median'],
    ['Agent turns per film', c => c.turns == null ? '–' : c.turns, 'median'],
    ['Your votes', c => votes[c.model + '|' + c.arm] || 0, state.reveal || done() ? '' : 'shown when you have voted on every task'],
  ];
  const hide = !state.reveal && !done();
  t.replaceChildren(
    el('thead', {}, el('tr', {}, el('th'), ...cols.map(c => el('th', {}, el('span', { text: armTitle(c.arm) }), el('small', { text: c.model, class: 'muted', style: 'display:block;font-weight:400' }))))),
    el('tbody', {}, ...rows.map(([name, f, hint]) => el('tr', {}, el('td', {}, name, hint ? el('small', { text: hint }) : null),
      ...cols.map(c => el('td', { text: name === 'Your votes' && hide ? '?' : String(f(c)) }))))));
}

const pairs = () => M.prompts.flatMap(p => M.models.map(m => p.id + '|' + m)).filter(k => D.cells.filter(c => c.prompt + '|' + c.model === k && c.metrics && c.metrics.rendered).length > 1);
const done = () => pairs().every(k => state.votes[k]);

function tasks() {
  const root = document.getElementById('tasks'); root.replaceChildren();
  for (const p of M.prompts) {
    const sec = el('section', {}, el('h2', { text: p.id }), el('p', { text: p.text }),
      el('p', { class: 'muted', text: p.W + '×' + p.H + ', ' + p.duration + ' s, ' + (p.audio ? 'with sound' : 'silent') + (p.areas ? ' · exercises ' + p.areas.join(', ') : '') }));
    for (const m of M.models) {
      const key = p.id + '|' + m, cells = (D.order[key] || []).map(a => D.cells.find(c => c.prompt === p.id && c.model === m && c.arm === a)).filter(Boolean);
      if (!cells.length) continue;
      const open = state.reveal || !!state.votes[key] || cells.filter(c => c.metrics && c.metrics.rendered).length < 2;
      if (M.models.length > 1) sec.append(el('h3', { text: m }));
      const row = el('div', { class: 'row' + (p.H > p.W ? ' tall' : '') });
      cells.forEach((c, i) => {
        const x = c.metrics || {}, a = c.agent || {};
        const card = el('div', { class: 'cell' }, el('div', { class: 'name' }, el('span', { text: open ? armTitle(c.arm) : 'Film ' + 'ABCDEFGH'[i] }), el('span', { text: open && a.model ? a.model : '' })));
        if (x.rendered && c.files.video) card.append(el('video', { src: c.files.video, controls: '', loop: '', preload: 'metadata', playsinline: '' }));
        else card.append(el('div', { class: 'none', style: 'aspect-ratio:' + p.W + '/' + p.H, text: x.error || a.stop || 'no film' }));
        if (x.rendered) {
          const pick = el('button', { class: 'pick' + (state.votes[key] === c.arm ? ' picked' : ''), text: state.votes[key] === c.arm ? 'Your pick' : 'This one is better' });
          pick.onclick = () => { state.votes[key] = c.arm; save(); render(); };
          card.append(pick);
        }
        if (open) {
          const dl = el('dl');
          const add = (k, v) => dl.append(el('dt', { text: k }), el('dd', { text: v }));
          if (a.costUsd != null) add('Cost', '$' + num(a.costUsd, 2));
          if (a.minutes != null) add('Agent time', num(a.minutes) + ' min' + (a.turns != null ? ', ' + a.turns + ' turns' : ''));
          if (x.rendered) {
            add('Size and length', x.width + '×' + x.height + ', ' + num(x.duration) + ' s' + (x.sizeOk && x.lengthOk ? '' : ' (off spec)'));
            add('Nothing moving', pct(x.motion.still) + (x.motion.dead ? ', ' + x.motion.dead + ' dead stretch' + (x.motion.dead > 1 ? 'es' : '') : ''));
            add('Hard cuts', String(x.motion.cuts));
            add('Dark / dark blue', pct(x.look.dark) + ' / ' + pct(x.look.darkBlue));
            add('Hue families', String(x.look.hues));
            add('Sound', x.hasAudio ? (x.audio && x.audio.lufs != null ? num(x.audio.lufs) + ' LUFS' : 'silent track') : 'none');
          }
          if (a.denials) add('Refused commands', String(a.denials));
          card.append(dl);
          const links = el('div', { class: 'links' });
          if (c.files.sheet) links.append(el('a', { href: c.files.sheet, target: '_blank', text: 'contact sheet' }));
          if (c.files.page) links.append(el('a', { href: c.files.page, target: '_blank', text: 'live page' }));
          if (c.files.task) links.append(el('a', { href: c.files.task, target: '_blank', text: 'task' }));
          card.append(links);
          if (a.reply) card.append(el('p', { class: 'muted', style: 'font-size:13px', text: a.reply }));
        }
        row.append(card);
      });
      sec.append(row);
    }
    root.append(sec);
  }
}

function render() {
  const all = pairs(), n = all.filter(k => state.votes[k]).length;
  document.getElementById('tally').textContent = all.length ? 'Voted on ' + n + ' of ' + all.length + ' comparisons' : 'Nothing to compare yet';
  document.getElementById('reveal').textContent = state.reveal ? 'Hide the names again' : 'Show the names';
  summary(); tasks();
}
document.getElementById('reveal').onclick = () => { state.reveal = !state.reveal; save(); render(); };
document.getElementById('clear').onclick = () => { if (confirm('Clear your votes for this run?')) { state.votes = {}; save(); render(); } };
document.getElementById('copy').onclick = () => navigator.clipboard.writeText(JSON.stringify({ run: M.run, votes: state.votes }, null, 1)).then(() => { document.getElementById('copy').textContent = 'Copied'; });
render();
</script>
</html>
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir) { console.error('usage: node bench/page.mjs bench/results/<run>'); process.exit(2); }
  try { console.log(buildPage(dir)); } catch (e) { console.error(e.message); process.exit(2); }
}
