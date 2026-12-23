// Seeded Canvas 2D marks. Compile strokes once and reveal by distance. See 26-paint.md.
(function (root) {
  'use strict';
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const tau = Math.PI * 2;

  function seeded(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }

  function pointsOf(points, min) {
    if (!Array.isArray(points) || points.length < min) throw new RangeError('too few points');
    return points.map(([x, y, p = 1]) => {
      if (![x, y, p].every(Number.isFinite)) throw new TypeError('expected finite [x, y, pressure?]');
      return { x, y, p: clamp(p) };
    });
  }

  // Local tangents use unit directions. A long jump after a short step
  // cannot pull the small segment into a loop.
  function centreline(points, smooth, step) {
    const keys = [];
    for (const point of pointsOf(points, 1)) {
      const prev = keys.at(-1);
      const len = prev && Math.hypot(point.x - prev.x, point.y - prev.y);
      if (prev && len < 1e-6) { prev.p = point.p; continue; }
      if (prev) {
        prev.len = len;
        prev.dx = (point.x - prev.x) / len;
        prev.dy = (point.y - prev.y) / len;
      }
      keys.push(point);
    }
    const nodes = [{ x: keys[0].x, y: keys[0].y, p: keys[0].p, d: 0 }];
    for (let i = 0; i + 1 < keys.length; i++) {
      const a = keys[i], b = keys[i + 1];
      const prev = keys[i - 1] || a, next = keys[i + 2] ? b : a;
      const count = Math.ceil(a.len / step);
      for (let j = 1; j <= count; j++) {
        const u = j / count, v = 1 - u;
        const bend = smooth * a.len * .5 * u * v;
        const x = mix(a.x, b.x, u) + bend * (v * (prev.dx - a.dx) - u * (next.dx - a.dx));
        const y = mix(a.y, b.y, u) + bend * (v * (prev.dy - a.dy) - u * (next.dy - a.dy));
        const tail = nodes.at(-1);
        nodes.push({ x, y, p: mix(a.p, b.p, u), d: tail.d + Math.hypot(x - tail.x, y - tail.y) });
      }
    }
    return nodes;
  }

  function stroke(points, {
    tool = 'ink', width = 4, color = '#202629', opacity = 1,
    smooth = 1, step = 2, seed = 1
  } = {}) {
    if (!['ink', 'pencil', 'charcoal'].includes(tool)) throw new RangeError('unknown tool');
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(step) || step <= 0)
      throw new RangeError('width and step must be positive');
    const ink = tool === 'ink', soft = tool === 'charcoal';
    const nodes = centreline(points, clamp(smooth), step);
    const length = nodes.at(-1).d;

    // Last complete sample and a fractional tip at the requested distance.
    function at(progress) {
      const d = length * clamp(progress);
      let i = 0, hi = nodes.length;
      while (i + 1 < hi) {
        const mid = (i + hi) >> 1;
        if (nodes[mid].d <= d) i = mid;
        else hi = mid;
      }
      const a = nodes[i], b = nodes[i + 1] || a;
      const u = a === b ? 0 : (d - a.d) / (b.d - a.d);
      const p = mix(a.p, b.p, u);
      return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), pressure: p, width: width * p, index: i };
    }

    // Deposit grains on the full path once. Moving the pen back and forth
    // only changes the visible prefix, keeping earlier fibres in place.
    const grains = [];
    if (!ink) {
      const rng = seeded(seed);
      const count = Math.ceil(Math.max(length, width) * Math.max(1.5, width * (soft ? .56 : 1.25)));
      for (let k = 0; k < count; k++) {
        const q = at((k + .5) / count);
        const r = Math.sqrt(rng()) * q.width * (soft ? .69 : .56), angle = rng() * tau;
        grains.push([q.x + r * Math.cos(angle), q.y + r * Math.sin(angle),
          Math.min(q.width, (.4 + rng()) * (soft ? 1.75 : .86))]);
      }
    }

    function draw(ctx, progress = 1) {
      if (progress <= 0) return;
      const tip = at(progress);
      ctx.save();
      const alpha = ctx.globalAlpha * clamp(opacity);
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * (ink ? 1 : soft ? .23 : .45);
      // A single nonzero fill keeps overlaps at the same ink density.
      ctx.beginPath();
      const scale = ink ? .5 : soft ? .42 : .3;
      function disk(x, y, r) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, tau);
      }
      let a = nodes[0], ra = a.p * width * scale;
      disk(a.x, a.y, ra);
      for (let i = 1; i <= tip.index + 1; i++) {
        const b = i > tip.index ? tip : nodes[i];
        const rb = (b.p ?? b.pressure) * width * scale;
        const distance = Math.hypot(b.x - a.x, b.y - a.y);
        if (distance > 0) {
          const nx = (b.y - a.y) / distance, ny = (a.x - b.x) / distance;
          ctx.moveTo(a.x + nx * ra, a.y + ny * ra);
          ctx.lineTo(b.x + nx * rb, b.y + ny * rb);
          ctx.lineTo(b.x - nx * rb, b.y - ny * rb);
          ctx.lineTo(a.x - nx * ra, a.y - ny * ra);
          ctx.closePath();
          disk(b.x, b.y, rb);
        }
        a = b; ra = rb;
      }
      ctx.fill();
      if (!ink) {
        ctx.globalAlpha = alpha * .57;
        const end = Math.floor(grains.length * clamp(progress));
        for (let k = 0; k < end; k++) {
          const [x, y, size] = grains[k];
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
      ctx.restore();
    }
    return { at, draw, length };
  }

  function polygon(ctx, points) {
    ctx.beginPath();
    for (const pt of points) ctx.lineTo(pt.x, pt.y);
    ctx.closePath();
  }

  function hatch(ctx, outline, {
    color = '#183632', width = 1, opacity = .6, angle = -.8, spacing = 6, seed = 1, jitter = .18
  } = {}) {
    if (!Number.isFinite(spacing) || spacing <= 0) throw new RangeError('spacing must be positive');
    const points = pointsOf(outline, 3), rng = seeded(seed);
    const { x, y } = points[0];
    const radius = points.reduce((r, p) => Math.max(r, Math.hypot(p.x - x, p.y - y)), 0);
    ctx.save();
    polygon(ctx, points);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.globalAlpha *= clamp(opacity);
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = -radius; i <= radius; i += spacing) {
      const offset = () => i + (rng() - .5) * spacing * jitter;
      ctx.moveTo(-radius, offset());
      ctx.quadraticCurveTo(0, offset(), radius, offset());
    }
    ctx.stroke();
    ctx.restore();
  }

  // A wash is a stack of translucent, independently displaced contours.
  // Long waves pool pigment, short waves leave a torn dry edge.
  function wash(ctx, outline, {
    color = '#ce4531', opacity = .8, bleed = 5, seed = 1, layers = 9
  } = {}) {
    if (!Number.isInteger(layers) || layers < 1 || !Number.isFinite(bleed) || bleed < 0)
      throw new RangeError('invalid layers or bleed');
    const points = pointsOf(outline, 3), rng = seeded(seed);
    const base = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
      for (let j = 0; j < n; j++) base.push({ x: mix(a.x, b.x, j / n), y: mix(a.y, b.y, j / n) });
    }
    ctx.save();
    const alpha = ctx.globalAlpha * clamp(opacity);
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(.5, bleed * .26);
    for (let k = 0; k < layers; k++) {
      let dx = 0, dy = 0;
      const amplitude = bleed * (1 - k / layers);
      const edge = base.map(p => {
        dx = .88 * dx + (rng() - .5) * amplitude;
        dy = .88 * dy + (rng() - .5) * amplitude;
        return { x: p.x + dx, y: p.y + dy };
      });
      polygon(ctx, edge);
      ctx.globalAlpha = 1 - (1 - alpha) ** (1 / layers);
      ctx.fill();
      ctx.globalAlpha = alpha * .72 / layers;
      ctx.stroke();
    }
    ctx.restore();
  }

  const api = { seeded, stroke, wash, hatch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Paint = api;
})(globalThis);
