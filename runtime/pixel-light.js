// Indexed lighting for Pixel.screen. The source holds material ids, the output holds colours.
(function (root) {
  'use strict';
  function create(w, h, ramps) {
    if (![w, h].every(v => Number.isInteger(v) && v > 0) || !Array.isArray(ramps) ||
        !ramps.length || ramps.length > 256 || ramps.some(r => !Array.isArray(r) || !r.length ||
          r.some(c => !Number.isInteger(c) || c < 0 || c > 255))) throw new RangeError('Bad light field');
    const light = new Float32Array(w * h), pixels = new Uint8Array(w * h);
    function reset(ambient = .25) { light.fill(ambient); }
    // A soft ellipse. A visibility function can supply a shadow or shape a cone.
    function lamp(x, y, rx, ry, strength = 1, visibility) {
      if (![x, y, rx, ry, strength].every(Number.isFinite) || rx <= 0 || ry <= 0)
        throw new RangeError('Invalid lamp');
      for (let j = Math.max(0, Math.ceil(y - ry)); j <= Math.min(h - 1, y + ry); j++)
        for (let i = Math.max(0, Math.ceil(x - rx)); i <= Math.min(w - 1, x + rx); i++) {
          const a = 1 - ((i - x) / rx) ** 2 - ((j - y) / ry) ** 2;
          if (a > 0) light[j * w + i] += strength * a * a * (visibility ? visibility(i, j) : 1);
        }
    }
    function shade(ids, dither) {
      if (ids.length !== w * h) throw new RangeError('Material dimensions differ');
      for (let i = 0; i < pixels.length; i++) {
        const ramp = ramps[ids[i]];
        if (!ramp) throw new RangeError('No ramp for material ' + ids[i]);
        const v = Math.max(0, Math.min(1, light[i])) * (ramp.length - 1);
        pixels[i] = ramp[Math.min(ramp.length - 1, Math.floor(v + (dither ? dither(i % w, Math.floor(i / w)) : .5)))];
      }
      return pixels;
    }
    return { light, reset, lamp, shade };
  }

  // Group source pixels according to the shape of the glyph cell. No canvas reads.
  function ascii({ w, h, pixels, palette, dx = 2, dy = 4, chars = ' .:-=+*#%@' }) {
    if (![w,h,dx,dy].every(v => Number.isInteger(v) && v > 0) || w % dx || h % dy ||
        w * h !== pixels.length || !chars.length) throw new RangeError('Check character grid');
    const luma = palette.map(([r,g,b]) => (.2126*r + .7152*g + .0722*b) / 255);
    const rows = [];
    for (let y = 0; y < h; y += dy) {
      let text = '';
      for (let x = 0; x < w; x += dx) {
        let v = 0;
        for (let j = y; j < y + dy; j++) for (let i = x; i < x + dx; i++)
          v += luma[pixels[j * w + i]];
        if (!Number.isFinite(v)) throw new RangeError('Invalid palette index');
        text += chars[Math.round(v * (chars.length - 1) / (dx * dy))];
      }
      rows.push(text);
    }
    return rows;
  }
  root.PixelLight = { create, ascii };
  if (typeof module !== 'undefined') module.exports = root.PixelLight;
})(globalThis);
