// The voxel recipe of the short factory (42-voxel.md): one block, `voxel`, draws a small world built of cubes and gives it life with a few moves
// placed in time: build, clear, paint, look, name, ride, light. The world is data (runtime/voxel.js); a picture is a pure function of local time.
// needs: light.js, voxel.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./voxel.js'), require('./light.js')); else factory(root.Blocks, root.Voxel, root.Light);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Voxel, Light) {
'use strict';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, p) => a + (b - a) * p;
const inOut = p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2, out = p => 1 - (1 - p) ** 3;
const seg = (t, a, d) => d > 0 ? clamp((t - a) / d) : t >= a ? 1 : 0;
const DO = { build: ['part', 'order', 'how'], clear: ['part', 'order', 'how'], paint: ['part', 'of', 'order'], look: ['yaw', 'pitch', 'zoom', 'on'], name: ['part', 'label', 'out', 'dim'], ride: ['part', 'by', 'path', 'loop', 'swing', 'ease'], light: ['to'] };

// a world is an object, or the name of one of the spec's own "worlds": several shots then share it
function worldOf(w) {
  if (typeof w !== 'string') return w;
  const spec = (typeof globalThis !== 'undefined' && globalThis.__short && globalThis.__short.spec) || (typeof SPEC !== 'undefined' ? SPEC : null), found = spec && spec.worlds && spec.worlds[w];
  if (!found) throw new Error(`block "voxel": the spec has no world "${w}" in "worlds" (${Object.keys((spec && spec.worlds) || {}).join(', ') || 'it has none'})`);
  return found;
}
const cache = new WeakMap();                                              // world -> { model, painters by theme and riders, fits }
function stored(world, extra) {
  let c = cache.get(world); if (!c) cache.set(world, c = new Map());
  const k = extra.join(); if (!c.has(k)) c.set(k, { model: Voxel.build(world, extra), painters: new Map(), fits: new Map() });
  return c.get(k);
}

/** Where the riding parts are at t: { part: [dx, dy, dz] }. */
function rides(moves, t) {
  const o = {};
  for (const m of moves) if (m.do === 'ride') {
    const path = m.path ? [[0, 0, 0], ...m.path] : [[0, 0, 0], m.by || [0, 0, 0]], raw = (t - (m.at || 0)) / Math.max(.01, m.dur ?? 3);
    let p = raw <= 0 ? 0 : m.loop ? raw % 1 : m.swing ? (1 - Math.cos(raw * Math.PI)) / 2 : clamp(raw); if (!m.loop && !m.swing && m.ease !== 'lin') p = inOut(p);
    const len = path.slice(1).map((q, i) => Math.hypot(...q.map((v, k) => v - path[i][k]))), sum = len.reduce((a, b) => a + b, 0) || 1;
    let d = p * sum, i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const q = path[i].map((v, k) => lerp(v, path[i + 1][k], len[i] ? clamp(d / len[i]) : 0));
    for (const id of [].concat(m.part)) o[id] = (o[id] || [0, 0, 0]).map((v, k) => v + q[k]);
  }
  return o;
}
const middle = (M, id) => { const c = M.parts[M.partOf(id)].cells, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of c) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], M.pos[i * 3 + k]); hi[k] = Math.max(hi[k], M.pos[i * 3 + k] + 1); } return lo.map((v, k) => (v + hi[k]) / 2); };

const rgba = (h, a) => { let s = h.slice(1); if (s.length === 3) s = [...s].map(c => c + c).join(''); return `rgba(${[0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)).join()},${a})`; };
/** The page around the world takes the shade of the mood and a pool of light, as strong as the text of the theme can bear (Light.bounds). */
const rooms = new Map();
function room(ctx, f, T, mood, k, x, y, r) {
  if (mood === 'day' || k <= 0) return;
  const id = [mood, T.bg, T.ink, T.accent].join(); if (!rooms.has(id)) rooms.set(id, Light.bounds(mood, T));
  const b = rooms.get(id), m = Light.MOODS[mood], A = ctx.globalAlpha; ctx.save();
  ctx.globalAlpha = A * k; const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9); for (const s of [0, .2, .4, .6, .8, 1]) g.addColorStop(s, rgba(m.wall[0], b.wall * (1 - .8 * Math.exp(-((s * 1.9) ** 2))))); ctx.fillStyle = g; ctx.fillRect(0, 0, f.W, f.H);
  const p = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9); for (const s of [0, .2, .4, .6, .8, 1]) p.addColorStop(s, rgba(m.pool[0], s === 1 ? 0 : b.pool * Math.exp(-((s * 1.9) ** 2)))); ctx.fillStyle = p; ctx.fillRect(0, 0, f.W, f.H);
  ctx.restore();
}

Blocks.register('voxel', {
  claim: 'structure, mechanism, identity, change, location, part of a whole, comparison',
  doc: 'A small world built of cubes, seen from above at an angle. It is described as parts (a box, a house, a tree, an island, layers of letters) and moves: parts are built cube by cube or change their material, the camera turns or comes closer, a part is named by a label whose line touches it, a part rides along a path. Without an area it takes the full width of the frame.',
  params: {
    world: { type: 'object', required: true, doc: '{ materials?, parts: [{ id, make, at: [x, y, z], of, ... }] } (42-voxel.md), or the name of a world in the "worlds" of the spec' },
    moves: { type: 'array', default: [], doc: "[{ do: 'build' | 'clear' | 'paint' | 'look' | 'name' | 'ride' | 'light', at: seconds, dur?: seconds, part?, ... }]: what happens and when; every at can be an anchor" },
    hide: { type: 'array', default: [], doc: 'ids of the parts that are not there in this shot (a part with a build is absent until it starts)' },
    yaw: { type: 'number', default: 40, doc: 'the camera direction in degrees: 0 looks at the z+ side, 90 at the x+ side, 45 at the corner between them' },
    pitch: { type: 'number', default: 30, doc: 'how far the camera looks down, in degrees: 20 is a street, 50 a map' },
    zoom: { type: 'number', default: 1, doc: '1: the whole world fits the picture; 2: twice as close' },
    on: { type: 'string', doc: 'the part the camera looks at (default: the whole world)' },
    light: { type: 'string', default: 'day', doc: `the light of the world: ${Object.keys(Light.MOODS).join(', ')} (44-light.md). In every mood but day the cubes of a glowing material light what is around them. The move { do: 'light', to, at, dur } changes it` },
    drift: { type: 'number', default: 1.6, doc: 'the slow turn of the camera, degrees a second, so that a held picture stays alive; 0 stops it' },
  },
  sample: {
    block: 'voxel', yaw: 38,
    world: { parts: [
      { id: 'ground', make: 'island', size: [18, 16], at: [0, 0, 0] }, { id: 'pond', make: 'box', at: [2, -1, 9], size: [5, 1, 4], of: 'water' },
      { id: 'house', make: 'house', at: [8, 0, 4], size: [7, 4, 5] }, { id: 'trees', make: 'tree', at: [[3, 0, 3], [15, 0, 13]] }, { id: 'cloud', make: 'box', at: [2, 12, 5], size: [5, 1, 3], of: 'cloud' }] },
    moves: [{ do: 'build', part: 'house', at: .3, dur: 2 }, { do: 'ride', part: 'cloud', by: [8, 0, 0], at: 0, dur: 8 }, { do: 'name', part: 'house', label: 'HOUSE', at: 3 }],
  },
  draw(ctx, s, f, p, area) {
    const T = s.T, u = f.u, t = s.t, world = worldOf(p.world), moves = (p.moves || []).map(m => ({ ...m, at: (m.at || 0) + p.at }));
    for (const m of moves) {
      if (!DO[m.do]) throw new Error(`block "voxel": no move "${m.do}" (${Object.keys(DO).join(', ')})`);
      for (const k of Object.keys(m)) if (!['do', 'at', 'dur', 'note', ...DO[m.do]].includes(k)) throw new Error(`block "voxel": the move "${m.do}" has no "${k}" (${DO[m.do].join(', ')})`);
    }
    const own = stored(world, [...new Set(moves.filter(m => m.do === 'paint').map(m => m.of))].sort()), M = own.model;
    // the picture has no text of its own but the labels: on its own in the band it may use the full width of the frame and a little more height
    const stage = !p.area && area === f.band ? { x: 0, y: area.y - 90 * u, w: f.W, h: area.h + 160 * u } : area, free = stage !== area;

    // ---- the camera: the start, then every look on top of it
    const looks = moves.filter(m => m.do === 'look').sort((a, b) => a.at - b.at), stops = [{ yaw: p.yaw, pitch: p.pitch, zoom: p.zoom, on: p.on }];
    for (const m of looks) { const q = stops[stops.length - 1]; stops.push({ yaw: m.yaw ?? q.yaw, pitch: m.pitch ?? q.pitch, zoom: m.zoom ?? q.zoom, on: m.on === 'all' ? undefined : m.on ?? q.on }); }
    const fitKey = JSON.stringify([stops, p.drift, stage.w, stage.h]);
    let fit = own.fits.get(fitKey);
    if (!fit) {
      const mid = [0, 1, 2].map(k => (M.min[k] + M.max[k] + 1) / 2); let half = 0, top = 1e9, low = -1e9;
      for (const q of stops) for (const d of [0, 4, 8]) { const c = Voxel.camera(q.yaw + p.drift * d, q.pitch), e = Voxel.extent(M, c), [cx, cy] = c.project(mid); half = Math.max(half, cx - e.x0, e.x1 - cx); top = Math.min(top, e.y0 - cy); low = Math.max(low, e.y1 - cy); }
      const c = Voxel.camera(p.yaw, p.pitch); mid[1] -= (top + low) / 2 / c.up[1];
      fit = { mid, scale: Math.min((stage.w - 56 * u) / (2 * half), stage.h / (low - top)) }; own.fits.set(fitKey, fit);
    }
    const centre = q => q.on ? middle(M, q.on) : fit.mid;
    let now = { ...stops[0], c: centre(stops[0]) };
    looks.forEach((m, i) => { const k = inOut(seg(t, m.at, m.dur ?? 1.4)), q = stops[i + 1], c = centre(q); if (k > 0) now = { yaw: lerp(now.yaw, q.yaw, k), pitch: lerp(now.pitch, q.pitch, k), zoom: Math.exp(lerp(Math.log(now.zoom), Math.log(q.zoom), k)), c: now.c.map((v, a) => lerp(v, c[a], k)) }; });
    const cam = Voxel.camera(now.yaw + p.drift * t, now.pitch), S = fit.scale * now.zoom, X = stage.x + stage.w / 2, Y = stage.y + stage.h / 2, c0 = cam.project(now.c);
    const onScreen = q => { const [a, b] = cam.project(q); return [X + (a - c0[0]) * S, Y + (b - c0[1]) * S]; };

    // ---- the state of the world, and the names on it
    const { prog, how } = Voxel.presence(M, moves, p.hide, t), ride = rides(moves, t), loose = [...new Set(moves.filter(m => m.do === 'ride').flatMap(m => m.part))];
    const names = moves.filter(m => m.do === 'name' && t >= m.at).map(m => ({ ...m, ids: [].concat(m.part), q: out(seg(t, m.at, .35)) * (m.out === undefined ? 1 : 1 - seg(t, m.out + p.at, .3)) })).filter(m => m.q > 0);
    const dims = names.filter(m => m.dim !== false), focus = dims.length ? { ids: dims.flatMap(m => m.ids), q: Math.max(...dims.map(m => m.q)) } : null;
    const key = [T.bg, T.ink, T.accent, T.card, ...loose].join('|');
    // the parts that a paint move turns into lamps; the mood now, and the one it is changing to
    const glowing = {}; for (const m of moves) if (m.do === 'paint' && M.mats[M.matOf(m.of)].kind === 'glow') for (const id of [].concat(m.part)) glowing[id] = m.of;
    const painter = mood => { const k = `${key}|${mood}|${mood === 'day' ? '' : JSON.stringify(glowing)}`; let P = own.painters.get(k); if (!P) own.painters.set(k, P = Voxel.painter(M, { colors: T, loose, light: mood, glowing })); return P; };
    let mood = p.light, next = null, turn = 0;
    for (const m of moves.filter(m => m.do === 'light').sort((a, b) => a.at - b.at)) { if (!Light.MOODS[m.to]) throw new Error(`block "voxel": no light "${m.to}" (${Object.keys(Light.MOODS).join(', ')})`); if (t < m.at) break; if (next) mood = next; next = m.to; turn = inOut(seg(t, m.at, m.dur ?? 1.5)); if (turn >= 1) { mood = next; next = null; } }
    if (!Light.MOODS[mood]) throw new Error(`block "voxel": no light "${mood}" (${Object.keys(Light.MOODS).join(', ')})`);
    if (free) { const r = Math.min(stage.w, stage.h) * .62; room(ctx, f, T, mood, next ? 1 - turn : 1, X, Y, r); if (next) room(ctx, f, T, next, turn, X, Y, r); }
    const P = { paint(x, view) {
      painter(mood).paint(x, view); if (!next) return;
      const m = x.getTransform(), w = x.canvas.width, h = x.canvas.height, L = layer(w, h, 1), y = L.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalAlpha = 1; y.clearRect(0, 0, w, h); y.setTransform(m); painter(next).paint(y, view);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha *= turn; x.drawImage(L, 0, 0, w, h, 0, 0, w, h); x.restore();
    } };
    const view = { x: X, y: Y, scale: S, centre: now.c, cam, prog, how, paint: Voxel.painted(M, moves, t), t, ride, focus };

    // ---- a close view runs past the picture: it fades under the statement (and at the bottom of an area), and runs on to the end of the frame
    const e = Voxel.extent(M, cam), over = Y + (e.y0 - c0[1]) * S < stage.y - 1 || Y + (e.y1 - c0[1]) * S > stage.y + stage.h + 1;
    if (over) {
      const m = ctx.getTransform(), k = Math.hypot(m.a, m.b), w = Math.ceil(stage.w * k), H = free ? f.H - stage.y : stage.h, h = Math.ceil(H * k), L = layer(w, h), x = L.getContext('2d'), soft = clamp(stage.y - Y - (e.y0 - c0[1]) * S, 1, 230 * u), low = 120 * u;
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, -stage.x * k, -stage.y * k);
      P.paint(x, view);
      const g = x.createLinearGradient(0, stage.y, 0, stage.y + H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(soft * .3 / H, 'rgba(0,0,0,.18)'); g.addColorStop(soft * .7 / H, 'rgba(0,0,0,.8)'); g.addColorStop(soft / H, '#000'); if (!free) { g.addColorStop(1 - low / H, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(stage.x, stage.y, stage.w, H);
      ctx.drawImage(L, 0, 0, w, h, stage.x, stage.y, w / k, h / k);
    } else P.paint(ctx, view);

    // ---- names: an outline, a line that ends on the part, a plate in the sky
    const taken = [];
    for (const m of names) {
      const lines = Voxel.outline(M, cam, m.ids, prog, ride).map(([a, b]) => [onScreen(a), onScreen(b)]);
      const trace = (w, color) => { ctx.strokeStyle = color; ctx.lineWidth = w * u; ctx.beginPath(); for (const [a, b] of lines) { ctx.moveTo(...a); ctx.lineTo(...b); } ctx.stroke(); };
      ctx.save(); ctx.beginPath(); ctx.rect(stage.x, stage.y, stage.w, stage.h); ctx.clip(); ctx.globalAlpha *= m.q; trace(11, T.bg); trace(5.5, T.accent); ctx.restore();
      if (!m.label) continue;
      const size = 38, th = size * u, pad = 18 * u, tw = Math.min(area.w - 2 * pad, Blocks.measure(ctx, f, m.label, { size })), pw = tw + 2 * pad, ph = th + 2 * pad * .8;
      // the point: the middle of the top of the part's highest cube that is there
      let best = null; for (const id of m.ids) { const o = ride[id] || [0, 0, 0]; for (const i of M.parts[M.partOf(id)].cells) { if (prog[i] < .5) continue; const [x, y] = onScreen([M.pos[i * 3] + .5 + o[0], M.pos[i * 3 + 1] + 1 + o[1], M.pos[i * 3 + 2] + .5 + o[2]]), far = Math.abs(x - lerpMid(lines)); if (!best || y < best.y - .5 || (Math.abs(y - best.y) <= .5 && far < best.far)) best = { x, y, far }; } }
      if (!best) continue;
      const ax = clamp(best.x, area.x + 14 * u, area.x + area.w - 14 * u), ay = clamp(best.y, stage.y + 14 * u, stage.y + stage.h - 14 * u);
      let x = clamp(ax - pw / 2, area.x, area.x + area.w - pw), y, beside = ay - area.y < ph + 44 * u;
      if (beside) { x = ax - area.x > area.w / 2 ? area.x : area.x + area.w - pw; y = clamp(ay - ph / 2, area.y, area.y + area.h - ph); }
      else {
        let roof = ay; for (const i of M.list) if (prog[i] > 0) { const [qx, qy] = onScreen([M.pos[i * 3] + .5, M.pos[i * 3 + 1] + 1, M.pos[i * 3 + 2] + .5]); if (qx > x - S && qx < x + pw + S && qy < roof) roof = qy; }
        y = clamp(Math.min(roof, ay) - 46 * u - ph, area.y, area.y + area.h - ph);
      }
      for (const r of taken) if (x < r.x + r.w && x + pw > r.x && y < r.y + r.h && y + ph > r.y) y = clamp(r.y + r.h + 12 * u, area.y, area.y + area.h - ph);
      taken.push({ x, y, w: pw, h: ph });
      // the line leaves the part level or upright; when the plate hangs lower than the point, it turns down into the plate
      const level = ay >= y && ay <= y + ph, lx = beside ? (level ? (x < ax ? x + pw : x) : x + pw / 2) : ax, ly = beside ? ay : y + ph, k = m.q;
      ctx.save(); ctx.globalAlpha *= m.q; ctx.lineCap = 'round';
      for (const [w, c] of [[12, T.bg], [5.5, T.accent]]) { ctx.strokeStyle = c; ctx.lineWidth = w * u; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, lx, k), lerp(ay, ly, k)); if (beside && !level && k >= 1) ctx.lineTo(lx, ay < y ? y : y + ph); ctx.stroke(); }
      ctx.fillStyle = T.bg; ctx.beginPath(); ctx.arc(ax, ay, 14 * u, 0, 7); ctx.fill(); ctx.fillStyle = T.accent; ctx.beginPath(); ctx.arc(ax, ay, 10 * u, 0, 7); ctx.fill();
      ctx.fillStyle = T.accent; ctx.fillRect(x - 5 * u, y - 5 * u, pw + 10 * u, ph + 10 * u); ctx.fillStyle = T.card; ctx.fillRect(x, y, pw, ph); ctx.restore();
      Blocks.label(ctx, f, 'label', m.label, x + pw / 2, y + ph / 2 + 2 * u, { size, wt: 600, align: 'center', color: T.ink, a: m.q, maxW: tw });
    }
  },
});
const lerpMid = lines => { let a = 1e9, b = -1e9; for (const l of lines) for (const q of l) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } return (a + b) / 2; };
const sheets = [];
function layer(w, h, n = 0) { let sheet = sheets[n]; if (!sheet || sheet.width < w || sheet.height < h) sheet = sheets[n] = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return sheet; }
return { rides };
});
