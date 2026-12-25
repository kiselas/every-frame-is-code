// The pure half of the benchmark: which files an arm gets, the task text, the numbers read off a film and their summary.
// No browser, no ffmpeg, no agent here: bench/test/bench.test.mjs runs it with `node --test`.
import { LIMITS, findStill } from '../render/qa-lib.mjs';

// ------------------------------------------------------------------ arms

// A glob over a path with forward slashes: * (not across /), ?, [0-9]. Enough for chapter names and folders.
export function globToRe(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else if (c === '[') { const j = glob.indexOf(']', i); if (j < 0) { re += '\\['; continue; } re += glob.slice(i, j + 1); i = j; }
    else re += c.replace(/[.+^${}()|\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

// Patterns are read in order, a leading ! takes a file back: ["[0-9][0-9]-*.md", "!00-agent-brief.md"].
export function isExcluded(file, patterns = []) {
  let out = false;
  for (const p of patterns) {
    const neg = p.startsWith('!');
    if (globToRe(neg ? p.slice(1) : p).test(file)) out = !neg;
  }
  return out;
}

// SKILL.md without the files an ablation removed: the reference goes, and a list line that pointed only at removed files goes with it.
export function stripSkill(text, removed) {
  const gone = new Set(removed);
  if (!gone.size) return text;
  const isFile = tok => /\.[a-z0-9]+$/i.test(tok) || tok.endsWith('/');
  return text.split(/\r?\n/).flatMap(line => {
    const toks = [...line.matchAll(/`([^`]+)`/g)].map(m => m[1]), links = [...line.matchAll(/\]\(([^)#\s]+)/g)].map(m => m[1]);
    if (![...toks, ...links].some(t => gone.has(t))) return [line];
    // prose that leans on a removed chapter goes whole; a list item keeps the files that are still there
    if (!/^\s*(-|\d+\.)\s/.test(line) || links.some(t => gone.has(t))) return [];
    if (!toks.some(t => isFile(t) && !gone.has(t))) return [];
    const [, indent, body] = /^(\s*)(.*)$/.exec(line);
    let s = body;
    for (const t of toks.filter(t => gone.has(t))) {
      const q = '`' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '`';
      s = s.replace(new RegExp(`(,| and)? ?${q}(?=,| and|[.;:)]|$)|${q}(, | and )?`), '');
    }
    return [indent + s.replace(/: *(,|and) +/, ': ').replace(/ {2,}/g, ' ')];
  }).join('\n');
}

// ------------------------------------------------------------------ the task

// The same words for every arm: what a person would type, then how the result is rendered. An arm with the kit gets one more line.
export function buildTask(prompt, arm, tools) {
  const sound = prompt.audio ? 'with sound' : 'silent';
  return [
    prompt.text,
    '',
    `Deliverable: one page at ./film/film.html that draws the whole film in code (no image, video or AI-generated assets), ${prompt.W}x${prompt.H}, ${prompt.FPS} fps, ${prompt.duration} seconds, ${sound}. Put every file the page needs inside ./film/.`,
    '',
    'How the page is rendered (Node, Chrome and ffmpeg are installed):',
    `- it sets window.__meta = { W, H, FPS, DURATION }, window.__draw = t => { /* draw the frame for the time t in seconds: any t, in any order */ }, window.__ready = true once it can draw${prompt.audio ? ', and window.__renderAudio = async () => a base64 WAV of the whole soundtrack' : ''};`,
    '- it is opened as film.html?render and must not run its own animation loop in that mode;',
    `- \`node ${tools.render} film/film.html film/film.mp4\` renders it (add --draft for a fast half-size preview, --from S --to S for a fragment);`,
    `- \`bash ${tools.sheet} film/film.mp4 film/sheet.png\` makes a contact sheet, \`node ${tools.still} film/film.html film/stills/ 3.5 7\` saves full-size frames at those seconds. Use them to look at your work.`,
    '',
    ...(arm.kit ? ['The motion-kit skill is installed in ./motion-kit. Use it: read motion-kit/SKILL.md first and follow it.', ''] : []),
    'Work on your own until the film is finished: nobody will answer questions, so do not ask for confirmation. When you are done, reply with one line that describes the film.',
  ].join('\n');
}

export const toolPaths = arm => arm.kit
  ? { render: 'motion-kit/render/render.mjs', sheet: 'motion-kit/render/contact-sheet.sh', still: 'motion-kit/render/still.mjs' }
  : { render: 'tools/render.mjs', sheet: 'tools/contact-sheet.sh', still: 'tools/still.mjs' };

// What an arm without the kit gets: the renderer and the two tools to look at a result.
export const BARE_TOOLS = ['render.mjs', 'page-url.mjs', 'raw-capture.mjs', 'still.mjs', 'contact-sheet.sh', 'package.json'];

export const slug = s => String(s).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');

// ------------------------------------------------------------------ the look of a film

// render/compare.mjs measure() splats every pixel into 8x8x8 colour bins; bin i is the colour (r, g, b) * 255 / 7.
const BINS = Array.from({ length: 512 }, (_, i) => {
  const r = (i >> 6) / 7, g = ((i >> 3) & 7) / 7, b = (i & 7) / 7;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
  let hue = 0;
  if (c > 0) hue = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return { r, g, b, lum: .2126 * r + .7152 * g + .0722 * b, val: max, sat: max ? c / max : 0, hue: hue * 60 };
});

// Half the L1 distance between two palettes: 0 the same colours in the same amounts, 1 no colour in common.
export function paletteDistance(p, q) { let s = 0; for (let i = 0; i < 512; i++) s += Math.abs(p[i] - q[i]); return s / 2; }

export function meanPalette(list) {
  const out = new Float64Array(512);
  for (const p of list) for (let i = 0; i < 512; i++) out[i] += p[i] / list.length;
  return out;
}

export function meanPairwise(list, dist) {
  let s = 0, n = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { s += dist(list[i], list[j]); n++; }
  return n ? s / n : null;
}

// What a palette says about the default look the README names: a dark navy field with a neon accent.
//   dark       share of the picture darker than 22% luminance
//   darkBlue   share that is dark and bluer than it is red or green (navy, midnight, deep violet-blue)
//   colourful  mean saturation, weighted by area
//   hues       how many of 12 hue sectors hold at least 4% of the saturated area
export function describeLook(palette) {
  let dark = 0, darkBlue = 0, lum = 0, sat = 0, chroma = 0;
  const hue = new Float64Array(12);
  for (let i = 0; i < 512; i++) {
    const w = palette[i], c = BINS[i];
    if (!w) continue;
    lum += w * c.lum; sat += w * c.sat;
    if (c.lum < .22) { dark += w; if (c.b > c.r && c.b >= c.g) darkBlue += w; }
    // brightness, not luminance: a pure blue is saturated and only 7% luminous
    if (c.sat > .25 && c.val > .2) { hue[Math.floor(c.hue / 30) % 12] += w * c.sat; chroma += w * c.sat; }
  }
  const hues = chroma ? [...hue].filter(h => h / chroma >= .04).length : 0;
  const r4 = x => +x.toFixed(4);
  return { lum: r4(lum), dark: r4(dark), darkBlue: r4(darkBlue), colourful: r4(sat), hues };
}

// ------------------------------------------------------------------ the motion of a film

// series: what render/qa-lib.mjs analyzeFrames returns for the rendered video (grayscale, 10 frames a second).
//   frame0       how much the picture changes in the first 0.3 s (under 1: the film opens on a held frame)
//   still        share of the film with almost nothing moving (the last 1.5 s are a hold on purpose and do not count)
//   longestStill seconds
//   black        share of the film that is black, the last 0.6 s excluded
//   cuts         jumps of the whole picture from one frame to the next that its neighbours do not share: hard cuts
export function motionStats(series, L = LIMITS) {
  const end = Math.max(0, series.duration - L.tailExempt);
  const runs = findStill(series.moved, series.fps, L.motionMin, series.lag).map(r => ({ t0: r.t0, t1: Math.min(r.t1, end) })).filter(r => r.t1 > r.t0);
  const still = runs.reduce((s, r) => s + r.t1 - r.t0, 0);
  let black = 0, cuts = 0;
  for (let i = 0; i < series.n; i++) if (series.lum[i] < L.blackLum && i / series.fps < series.duration - L.blackTail) black++;
  for (let i = 1; i < series.n - 1; i++) {
    const d = series.diff[i];
    if (d > 10 && d > 3 * Math.max(series.diff[i - 1], series.diff[i + 1], .5)) cuts++;
  }
  const k = Math.min(series.n - 1, Math.round(L.frame0Lag * series.fps));
  const r3 = x => +x.toFixed(3);
  return {
    frame0: r3(series.d0[k] || 0),
    still: r3(end ? still / end : 0),
    longestStill: r3(runs.reduce((m, r) => Math.max(m, r.t1 - r.t0), 0)),
    dead: runs.filter(r => r.t1 - r.t0 > L.deadMax).length,
    black: r3(series.n ? black / series.n : 0),
    cuts,
  };
}

// ------------------------------------------------------------------ the summary

const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : null; };
const mean = a => { const s = a.filter(Number.isFinite); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : null; };
const rnd = (x, d = 3) => x == null ? null : +x.toFixed(d);

// cells: [{ prompt, model, arm, wantsAudio, agent: { costUsd, minutes, turns, denials } | null, metrics: { delivered, rendered, sizeOk, lengthOk,
//          hasAudio, motion, look, palette } | null }]. One row per model and arm. `sameness` is the one number no single film has: how alike the
//          films of DIFFERENT prompts look (1 minus the mean distance between their palettes), which is the kit's oldest claim.
export function summarize(cells) {
  const groups = new Map();
  for (const c of cells) { const k = `${c.model}\u0000${c.arm}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
  return [...groups.values()].map(g => {
    const ok = g.filter(c => c.metrics && c.metrics.rendered);
    const m = f => ok.map(f);
    const palettes = ok.filter(c => c.metrics.palette).map(c => c.metrics.palette);
    const far = meanPairwise(palettes, paletteDistance);
    const wants = ok.filter(c => c.wantsAudio);
    return {
      model: g[0].model, arm: g[0].arm, films: g.length,
      delivered: g.filter(c => c.metrics && c.metrics.delivered).length,
      rendered: ok.length,
      onSpec: ok.filter(c => c.metrics.sizeOk && c.metrics.lengthOk).length,
      sound: wants.length ? `${wants.filter(c => c.metrics.hasAudio).length}/${wants.length}` : null,
      costUsd: rnd(median(g.map(c => c.agent ? c.agent.costUsd : NaN)), 2),
      minutes: rnd(median(g.map(c => c.agent ? c.agent.minutes : NaN)), 1),
      turns: rnd(median(g.map(c => c.agent ? c.agent.turns : NaN)), 0),
      frame0Moves: ok.filter(c => c.metrics.motion.frame0 >= LIMITS.frame0Min).length,
      still: rnd(mean(m(c => c.metrics.motion.still))),
      dead: ok.reduce((s, c) => s + c.metrics.motion.dead, 0),
      black: rnd(mean(m(c => c.metrics.motion.black))),
      cuts: rnd(mean(m(c => c.metrics.motion.cuts)), 1),
      dark: rnd(mean(m(c => c.metrics.look.dark))),
      darkBlue: rnd(mean(m(c => c.metrics.look.darkBlue))),
      hues: rnd(mean(m(c => c.metrics.look.hues)), 1),
      variety: rnd(mean(m(c => c.metrics.look.variety))),
      sameness: far == null ? null : rnd(1 - far),
    };
  });
}

// The order of the arms on the page for one prompt and model: fixed by a hash, so a reload does not reshuffle a blind comparison.
export function blindOrder(ids, seed) {
  const h = s => { let x = 2166136261; for (const ch of s) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
  return [...ids].sort((a, b) => h(seed + '|' + a) - h(seed + '|' + b) || (a < b ? -1 : 1));
}
