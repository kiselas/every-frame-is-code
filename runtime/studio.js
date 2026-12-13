// Utilities shared by Canvas shots, the local review desk and Node tests.
(function (root) {
  'use strict';
  function exposure(t, { fps, speed, shutter = .5, spacing = 1.5, max = 12,
                         start = 0, end = Infinity }) {
    if (![t, fps, speed, shutter, spacing, start].every(Number.isFinite) ||
        fps <= 0 || speed < 0 || shutter < 0 || shutter > 1 || spacing <= 0 ||
        !Number.isInteger(max) || max < 1 || max > 64 || t < start || !(t < end))
      throw new RangeError('Check exposure interval, speed in px/s and shutter settings');
    const a = Math.max(start, t - shutter / (2 * fps));
    const b = Math.min(end, t + shutter / (2 * fps));
    const count = Math.min(max, Math.ceil((b - a) * speed / spacing));
    if (count < 2) return [t];
    return Array.from({ length: count }, (_, i) => a + (i + .5) * (b - a) / count);
  }

  // Accumulate a premultiplied transparent layer. Draw the background and type separately.
  function blur(width, height, scale = .5) {
    if (![width, height, scale].every(x => Number.isFinite(x) && x > 0) || scale > 1)
      throw new RangeError('Bad layer dimensions');
    function buffer() {
      const c = document.createElement('canvas');
      c.width = Math.ceil(width * scale);
      c.height = Math.ceil(height * scale);
      return c.getContext('2d');
    }
    const src = buffer(), sum = buffer();
    return function drawLayer(ctx, t, opts, paint) {
      const times = exposure(t, opts);
      if (times.length === 1) {
        ctx.save();
        paint(ctx, t);
        ctx.restore();
        return 1;
      }
      const { width: w, height: h } = src.canvas;
      sum.clearRect(0, 0, w, h);
      sum.globalCompositeOperation = 'lighter';
      sum.globalAlpha = 1 / times.length;
      for (const time of times) {
        src.clearRect(0, 0, w, h);
        src.save();
        src.scale(w / width, h / height);
        paint(src, time);
        src.restore();
        sum.drawImage(src.canvas, 0, 0);
      }
      ctx.drawImage(sum.canvas, 0, 0, width, height);
      return times.length;
    };
  }

  // beatmap.mjs stores beats relative to the first downbeat, even when the file is untrimmed.
  function music(map, { trimmed = true } = {}) {
    const shift = trimmed ? 0 : map.offset;
    const valid = a => Array.isArray(a) && a.every((t, i) =>
      Number.isFinite(t) && t >= 0 && (!i || t > a[i - 1]));
    if (!Number.isFinite(shift) || shift < 0 || !valid(map.beats) || !map.beats.length ||
        !valid(map.downbeats || []) || !valid(map.hits || [])) throw new TypeError('Invalid beat map');
    const beats = map.beats.map(t => t + shift);
    function nearest(t) {
      if (!Number.isFinite(t)) throw new TypeError('Expected seconds');
      let lo = 0, hi = beats.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (beats[mid] < t) lo = mid + 1;
        else hi = mid;
      }
      const i = lo && t - beats[lo - 1] <= beats[lo] - t ? lo - 1 : lo;
      return { index: i, time: beats[i], delta: t - beats[i] };
    }
    return { beats, nearest, downbeats: (map.downbeats || []).map(t => t + shift),
      hits: (map.hits || []).map(t => t + shift) };
  }

  // Compare authored facts with actual drawing coordinates. Tolerance is in plot units.
  function check(claims) {
    if (!Array.isArray(claims) || !claims.length) throw new TypeError('Provide at least one claim');
    return claims.map(({ id, type, values, marks, tolerance = .5, baseline = 0, domain, range }) => {
      const vector = v => Array.isArray(v) && v.length >= 2 && v.every(Number.isFinite);
      const bad = () => { throw new TypeError('Invalid geometry or claim: ' + id); };
      if (!id || !vector(values) || !vector(marks) || marks.length !== values.length ||
          !Number.isFinite(tolerance) || tolerance < 0 || !Number.isFinite(baseline)) bad();
      let expected;
      if (type === 'line') {
        if (!vector(domain) || !vector(range) || domain.length !== 2 || range.length !== 2 ||
            domain[0] === domain[1] || range[0] === range[1]) bad();
        expected = values.map(v => range[0] + (v - domain[0]) / (domain[1] - domain[0]) * (range[1] - range[0]));
      } else if (type === 'share') {
        const total = values.reduce((a, b) => a + b, 0);
        if (!Number.isFinite(total) || total <= 0 || values.some(v => v < 0)) bad();
        expected = values.map(v => 360 * v / total);
      } else if (type === 'bars' || type === 'circles') {
        if (values.some(v => v < 0) || (type === 'circles' && (baseline !== 0 || marks.some(x => x < 0)))) bad();
        const peak = values.indexOf(Math.max(...values));
        const extent = marks[peak] - baseline;
        if (!values[peak] || !extent) bad();
        expected = values.map(v => baseline + extent *
          (type === 'circles' ? Math.sqrt(v / values[peak]) : v / values[peak]));
      } else bad();
      const error = Math.max(...marks.map((x, i) => Math.abs(x - expected[i])));
      if (!Number.isFinite(error)) bad();
      return { id, type, expected, marks, error, tolerance, ok: error <= tolerance };
    });
  }

  root.Studio = { exposure, blur, music, check };
  if (typeof module !== 'undefined') module.exports = root.Studio;
})(globalThis);
