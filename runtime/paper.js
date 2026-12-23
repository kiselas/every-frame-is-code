// Orthographic pop-up paper for Canvas 2D. See 23-papercraft.md.
(function (root) {
  'use strict';
  const halfPi = Math.PI / 2;

  // Finite response. The damping envelope and its derivative vanish at the latch.
  function hinge(t, open, duration = .8, close = Infinity) {
    if (!(duration > 0) || close < open + duration) throw new RangeError('overlapping or invalid fold');
    if (t <= open) return 0;
    if (t >= close) {
      const u = Math.min(1, (t - close) / (.8 * duration));
      return 1 - u * u * (3 - 2 * u);
    }
    const u = (t - open) / duration;
    if (u >= 1) return 1;
    const w = 12 * u;
    return 1 - Math.exp(-8 * u) * (1 - u * u) ** 2 * (Math.cos(w) + 8 / 12 * Math.sin(w));
  }

  // At zero the top points away along -z. At one it points straight up.
  // Local print coordinates are x right, y down, pivot at (0,0).
  function projection(p, yaw = 0, pitch = .6, lightX = .72, lightZ = .45) {
    const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.sin(pitch);
    const back = Math.cos(p * halfPi), up = Math.sin(p * halfPi);
    const castZ = back - lightZ * up;
    return {
      ground: [c, s * d, -s, c * d],
      face: [c, s * d, -s * back, c * d * back + Math.cos(pitch) * up],
      shadow: [c, s * d, -s * castZ - c * lightX * up, (c * castZ - s * lightX * up) * d],
    };
  }

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w);
    canvas.height = Math.ceil(h);
    return canvas.getContext('2d');
  }

  function fibres(seed) {
    const g = surface(256, 256);
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand() < .5 ? 255 : 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = rand() * 33;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 1800; ++i) {
      g.fillStyle = i % 2 ? '#fff2' : '#431c1617';
      g.fillRect(rand() * 256, rand() * 256, rand() * 6, .75);
    }
    return g.canvas;
  }

  function create({ seed = 41, edge = '#693f33', shadow = '#35213a', stock = '#fff5db', resolution = 2 } = {}) {
    const grain = fibres(seed);
    const contact = surface(160, 32);
    contact.scale(5, 1);
    const falloff = contact.createRadialGradient(16, 16, 0, 16, 16, 16);
    falloff.addColorStop(0, shadow);
    falloff.addColorStop(1, 'transparent');
    contact.fillStyle = falloff;
    contact.fillRect(0, 0, 32, 32);
    function texture(g) {
      g.save();
      g.resetTransform();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = g.createPattern(grain, 'repeat');
      g.fillRect(0, 0, g.canvas.width, g.canvas.height);
      g.restore();
    }

    // Bake paint, paper, cut rim, thickness and a soft silhouette once per design.
    function cut(w, h, paint, { blur = 0, pivot = [w / 2, h], thickness = 2, softness = 7, foot = w } = {}) {
      const pad = Math.ceil(Math.max(blur, softness) * 3 + thickness + 2);
      const width = w + pad * 2, height = h + pad * 2;
      const r = resolution;
      const ink = surface(width * r, height * r);
      ink.scale(r, r);
      ink.translate(pad, pad);
      ink.save();
      paint(ink, w, h);
      ink.restore();
      texture(ink);
      function mask(color) {
        const g = surface(ink.canvas.width, ink.canvas.height);
        g.drawImage(ink.canvas, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = color;
        g.fillRect(0, 0, g.canvas.width, g.canvas.height);
        return g.canvas;
      }
      function soften(image, amount, scale) {
        if (!amount && scale === r) return image;
        const g = surface(width * scale, height * scale);
        if (amount) g.filter = 'blur(' + amount * scale + 'px)';
        g.drawImage(image, 0, 0, g.canvas.width, g.canvas.height);
        return g.canvas;
      }
      const card = surface(ink.canvas.width, ink.canvas.height);
      const side = mask(edge);
      for (let i = Math.ceil(thickness * r); i > 0; i--) card.drawImage(side, i * .55, i);
      card.drawImage(mask(stock), -.7 * r, -.9 * r);
      card.drawImage(ink.canvas, 0, 0);
      return {
        foot,
        face: soften(card.canvas, blur, r),
        shadow: soften(mask(shadow), softness, 1),
        box: [-pivot[0] - pad, -pivot[1] - pad, width, height],
      };
    }

    // Test a transformed sprite, including its baked blur padding. The face, cast
    // and foot can each enter the frame while the other two are still outside.
    function viewport(ctx) {
      if (ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none' ||
          ctx.shadowBlur || ctx.shadowOffsetX || ctx.shadowOffsetY) return null;
      const m = ctx.getTransform();
      if (m.b || m.c || m.a <= 0 || m.d <= 0) return null;
      return { left: (-2 - m.e) / m.a, right: (ctx.canvas.width + 2 - m.e) / m.a,
        top: (-2 - m.f) / m.d, bottom: (ctx.canvas.height + 2 - m.f) / m.d };
    }

    function outside(view, m, x, y, scale, l, t, w, h) {
      const u = (l + w / 2) * scale, v = (t + h / 2) * scale;
      const cx = x + m[0] * u + m[2] * v, cy = y + m[1] * u + m[3] * v;
      const rx = (Math.abs(m[0]) * w + Math.abs(m[2]) * h) * Math.abs(scale) / 2;
      const ry = (Math.abs(m[1]) * w + Math.abs(m[3]) * h) * Math.abs(scale) / 2;
      return cx + rx < view.left || cx - rx > view.right || cy + ry < view.top || cy - ry > view.bottom;
    }

    const poses = [];
    function draw(ctx, pieces, { yaw = 0, pitch = .6, lightX, lightZ, cull = true, sheet } = {}) {
      const flat = projection(0, yaw, pitch, lightX, lightZ);
      const upright = projection(1, yaw, pitch, lightX, lightZ);
      const { ground } = flat;
      const view = cull && viewport(ctx);
      if (sheet) {
        ctx.save();
        ctx.transform(...ground, 0, 0);
        ctx.drawImage(sheet.image, sheet.x, sheet.z);
        ctx.restore();
      }
      for (let i = 0; i < pieces.length; i++) {
        const { x, z, p = 1 } = pieces[i];
        const pose = poses[i] ??= {};
        pose.matrix = p === 1 ? upright : p === 0 ? flat : projection(p, yaw, pitch, lightX, lightZ);
        pose.x = ground[0] * x + ground[2] * z;
        pose.y = ground[1] * x + ground[3] * z;
      }
      // Fixed hinge order avoids depth swaps during a fold. The caller layers far to near.
      for (const pass of ['shadow', 'face']) {
        for (let i = 0; i < pieces.length; i++) {
          const { matrix, x, y } = poses[i];
          const { card, scale = 1, pins } = pieces[i];
          const { foot, box } = card;
          if (pass === 'shadow' && foot &&
              !(view && outside(view, ground, x, y, scale, -foot * .75, -15, foot * 1.5, 34))) {
            ctx.save();
            ctx.transform(ground[0], ground[1], ground[2], ground[3], x, y);
            ctx.scale(scale, scale);
            ctx.globalAlpha *= .48;
            ctx.drawImage(contact.canvas, -foot * .75, -15, foot * 1.5, 34);
            ctx.restore();
          }
          const m = matrix[pass];
          // Pins can extend arbitrarily far beyond their parent cut.
          if (view && !pins?.length && outside(view, m, x, y, scale, box[0], box[1], box[2], box[3])) continue;
          ctx.save();
          ctx.transform(m[0], m[1], m[2], m[3], x, y);
          ctx.scale(scale, scale);
          if (pass === 'shadow') ctx.globalAlpha *= .29;
          ctx.drawImage(card[pass], box[0], box[1], box[2], box[3]);
          if (pins) for (const pin of pins) {
            if (pass === 'face' && pin.receiver) {
              ctx.save();
              ctx.clip(pin.receiver);
              ctx.translate(pin.x + 8, pin.y + 6);
              ctx.rotate(pin.angle || 0);
              ctx.globalAlpha *= .36;
              ctx.drawImage(pin.card.shadow, ...pin.card.box);
              ctx.restore();
            }
            ctx.save();
            ctx.translate(pin.x, pin.y);
            ctx.rotate(pin.angle || 0);
            ctx.drawImage(pin.card[pass], ...pin.card.box);
            ctx.restore();
          }
          ctx.restore();
        }
      }
    }
    // Compile the placement and timing once. Only animated parts need an update.
    function scene({ sheet } = {}) {
      const pieces = [], tracks = [];
      let dirty = false;
      function place(card, x, z, { scale = 1, fold, delay = 0, pins = [] } = {}) {
        const piece = { card, x, z, scale };
        if (fold) {
          const { open, duration = .8, close = Infinity } = fold;
          const start = open + delay, end = close - delay;
          if (!Number.isFinite(start) || !Number.isFinite(duration) || !(end >= start + duration) || !(duration > 0)) {
            throw new RangeError('invalid fold or delay');
          }
          tracks.push(t => { piece.p = hinge(t, start, duration, end); });
        }
        if (pins.length) piece.pins = pins.map(pin => {
          const copy = { ...pin };
          const angle = pin.angle;
          if (typeof angle === 'function') tracks.push(t => { copy.angle = angle(t); });
          return copy;
        });
        pieces.push(piece);
        dirty = true;
      }
      function paint(ctx, t, camera) {
        if (dirty) {
          pieces.sort((a, b) => a.z - b.z);
          dirty = false;
        }
        for (const update of tracks) update(t);
        draw(ctx, pieces, { sheet, ...camera });
      }
      return { place, draw: paint };
    }
    return { cut, draw, texture, scene };
  }

  // Two short, overlapping bands of friction followed by the crease catching.
  function rustle(ac, t, out, { duration = .28, gain = .14, seed = 41 } = {}) {
    if (t < 0) return;
    const n = Math.ceil(ac.sampleRate * duration);
    const sound = ac.createBuffer(1, n, ac.sampleRate);
    const data = sound.getChannelData(0);
    let low = 0, high = 0;
    for (let i = 0; i < n; ++i) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      const u = i / n;
      low += .12 * (noise - low);
      high += .47 * (noise - high);
      const rub = Math.sin(Math.PI * u) ** 2 * (.66 + .24 * Math.sin(31*u) + .1 * Math.sin(117*u));
      const catchFold = Math.exp(-(((u - .81) / .046) ** 2));
      data[i] = gain * ((high - low) * rub + low * catchFold);
    }
    const source = ac.createBufferSource();
    source.buffer = sound;
    source.connect(out);
    source.start(t);
  }

  const api = { create, projection, hinge, rustle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Paper = api;
})(globalThis);
