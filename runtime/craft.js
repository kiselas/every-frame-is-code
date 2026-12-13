// Relief shapes for a toy theatre. Draw into an actor or a scenery layer at setup.
(function (root) {
  'use strict';
  // Edge depth, rim, highlight, decay, pitch.
  const materials = {
    paper: [3, '#674240', '#ffedca', .09, 760],
    felt: [6, '#533a45', '#ffebce', .055, 280],
    wood: [10, '#894e31', '#ffda94', .12, 470],
    gingerbread: [9, '#8a4428', '#fff8dd', .075, 610],
    clay: [7, '#684044', '#fff5db', .16, 220],
  };
  function create(name, seed = 43) {
    if (!Object.hasOwn(materials, name)) throw new RangeError('Unknown craft material');
    const [depth, edge, rim, decay, pitch] = materials[name];
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const tile = document.createElement('canvas');
    tile.width = tile.height = 256;
    const c = tile.getContext('2d');
    for (let i = 0; i < (name === 'felt' ? 10000 : 4000); i++) {
      const x = rnd() * 256, y = rnd() * 256;
      c.strokeStyle = c.fillStyle = rnd() < .5 ? '#fffbe326' : '#3a191a21';
      if (name === 'felt') {
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd() * 9 - 4.5, y + rnd() * 9 - 4.5); c.stroke();
      } else {
        const d = name === 'gingerbread' ? 1 + rnd() * 2 : 1;
        c.fillRect(x, y, d, d);
      }
    }
    if (name === 'wood') {
      for (let i = 0; i < 50; i++) {
        const y = rnd() * 256;
        c.beginPath();
        for (let x = 0; x <= 256; x += 2)
          c.lineTo(x, y + 3 * Math.sin(x * Math.PI / 64 + y) +
            13 * Math.tanh((y - 130) / 6) * Math.exp(-(((x - 122) / 38) ** 2 + ((y - 130) / 20) ** 2)));
        c.lineWidth = rnd() * 2 + .4;
        c.strokeStyle = i % 2 ? '#52240640' : '#fff3bb42'; c.stroke();
      }
    }
    const pattern = c.createPattern(tile, 'repeat');
    function relief(g, path, color, size = 1) {
      const d = depth * size;
      g.save();
      g.lineJoin = g.lineCap = 'round';
      g.save();
      g.translate(d * .8, d * 1.65);
      g.fillStyle = '#28172742'; g.fill(path);
      g.restore();
      g.fillStyle = edge;
      for (let j = Math.ceil(d); j > 0; j--) {
        g.save(); g.translate(j * .45, j); g.fill(path); g.restore();
      }
      g.fillStyle = color; g.fill(path);
      g.clip(path);
      if (name === 'gingerbread' || name === 'wood') {
        g.fillStyle = name === 'wood' ? '#e4a95738' : '#c0612c65'; g.fill(path);
      }
      if (name === 'clay') {
        for (let i = 5; i > 0; i--) {
          g.save(); g.translate(-i * size, -i * 1.4 * size);
          g.lineWidth = i * 4 * size; g.strokeStyle = '#45183217'; g.stroke(path); g.restore();
          g.save(); g.translate(i * size, i * size);
          g.lineWidth = i * 3 * size; g.strokeStyle = '#fff6db25'; g.stroke(path); g.restore();
        }
      } else {
        g.fillStyle = pattern; g.fill(path);
        g.strokeStyle = rim;
        if (name === 'felt' || name === 'gingerbread') {
          g.lineWidth = 12 * size; g.strokeStyle = '#38122036'; g.stroke(path);
          g.lineWidth = 8 * size; g.strokeStyle = rim;
          if (name === 'felt') { g.setLineDash([6 * size, 8 * size]); g.lineWidth = 4 * size; }
        } else g.lineWidth = (name === 'wood' ? 5 : 2) * size;
        g.stroke(path);
      }
      g.restore();
    }
    function tap(ac, at, out, gain = .045) {
      if (at < 0) return;
      const tone = ac.createOscillator(), env = ac.createGain();
      tone.type = name === 'wood' ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(pitch, at);
      tone.frequency.exponentialRampToValueAtTime(pitch * .43, at + decay);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(gain, at + .005);
      env.gain.exponentialRampToValueAtTime(.0001, at + decay);
      tone.connect(env).connect(out); tone.start(at); tone.stop(at + decay);
    }
    return { relief, tap };
  }
  root.Craft = { create, names: Object.keys(materials) };
  if (typeof module !== 'undefined') module.exports = root.Craft;
})(globalThis);
