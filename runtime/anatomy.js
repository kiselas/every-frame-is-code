// Exploded views on an optical axis or spindle. Model units are arbitrary.
// The pose and camera work without a DOM. Drawing is optional. See 24-anatomy.md.
(function (root) {
  'use strict';
  const pi = Math.PI;
  const smooth = t => t * t * (3 - 2 * t);

  // Open the gaps rather than keyframing each part independently. A later
  // release carries all the already-separated parts on its side of the pin.
  function stack(parts, fixed = parts[0]?.id) {
    const ids = new Set();
    const sections = parts.map(({ gap = {}, inner = 0, ...part }, i) => {
      const { id, depth, outer } = part;
      if (!id || ids.has(id)) throw new Error('Missing or duplicate section id: ' + id);
      ids.add(id);
      const { distance = 0, start = 0, end = 1 } = gap;
      if (![depth, outer, inner, distance, start, end].every(Number.isFinite)
        || depth <= 0 || outer <= inner || inner < 0 || distance < 0 || (i === 0 && distance)
        || start < 0 || end > 1 || start >= end) throw new RangeError('Invalid section: ' + id);
      return { ...part, inner, gap: { distance, start, end } };
    });
    const pin = sections.findIndex(s => s.id === fixed);
    if (pin < 0) throw new Error('Unknown fixed section: ' + fixed);
    return progress => {
      if (!Number.isFinite(progress)) throw new TypeError('Expected finite progress');
      let endZ = 0;
      const posed = sections.map(part => {
        const { start, end, distance } = part.gap;
        const u = Math.max(0, Math.min(1, (progress - start) / (end - start)));
        const clearance = distance * smooth(u);
        const z = endZ + clearance + part.depth / 2;
        endZ = z + part.depth / 2;
        return { ...part, z, clearance };
      });
      const origin = posed[pin].z;
      for (const part of posed) part.z -= origin;
      return posed;
    };
  }

  // Exact for concentric cylindrical shells. A shaft inside a bore clears
  // even when the axial intervals overlap. Touching is allowed.
  function intersections(parts, tolerance = 1e-8) {
    const hits = [];
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (let j = 0; j < i; j++) {
        const b = parts[j];
        const axial = (a.depth + b.depth) / 2 - Math.abs(a.z - b.z);
        const radial = Math.min(a.outer, b.outer) - Math.max(a.inner ?? 0, b.inner ?? 0);
        if (axial > tolerance && radial > tolerance) hits.push([b.id, a.id]);
      }
    }
    return hits;
  }

  // Analytical orthographic projection. The +z end is in front at yaw 0.
  // Turning through pi/2 exposes the opposite face and reverses paint order.
  function camera({ x = 0, y = 0, scale = 1, yaw = .7, roll = 0 } = {}) {
    if (![x, y, scale, yaw, roll].every(Number.isFinite) || scale <= 0 || yaw < 0 || yaw > pi)
      throw new RangeError('Invalid camera. Use yaw in [0, pi] and a positive scale.');
    const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(roll), b = Math.sin(roll);
    const side = c < 0 ? -1 : 1;
    function project(X, Y, Z) {
      const u = c * X + s * Z;
      return [x + scale * (a * u - b * Y), y + scale * (b * u + a * Y), c * Z - s * X];
    }
    function draw(g, sections, paint) {
      g.save();
      g.translate(x, y);
      g.rotate(roll);
      g.scale(scale, scale);
      // In axial order, each disjoint slab occludes only earlier slabs.
      for (let i = 0; i < sections.length; ++i) {
        const part = sections[side > 0 ? i : sections.length - 1 - i];
        g.save();
        g.translate(s * part.z, 0);
        g.scale(side, 1);
        paint(g, part, { side, squash: Math.abs(c), span: s * part.depth });
        g.restore();
      }
      g.restore();
    }
    return { project, draw };
  }

  // One annular section in the camera's local drawing coordinates.
  // The bore exposes its far wall. Paint it before the outside wall.
  function cylinder(g, part, view, { wall = '#56606b', bore = '#161a22',
    face = '#353a40', rim = '#161820', onWall, onFace } = {}) {
    const { inner = 0, outer } = part;
    const { span, squash } = view;
    const h = span / 2;
    function strip(r, inside, fill, decorate) {
      if (span < 1e-8 || !r) return;
      g.save();
      g.beginPath();
      g.ellipse(-h, 0, r * squash, r, 0, -pi/2, pi/2, !inside);
      g.ellipse(h, 0, r * squash, r, 0, pi/2, -pi/2, inside);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      if (rim) {
        g.strokeStyle = rim;
        g.lineWidth = .55;
        g.stroke();
      }
      if (decorate) {
        g.clip();
        decorate(g, part, view);
      }
      g.restore();
    }
    strip(inner, true, bore);
    strip(outer, false, wall, onWall);
    if (squash < 1e-8) return;
    g.save();
    g.translate(h, 0);
    g.scale(squash, 1);
    g.beginPath();
    g.arc(0, 0, outer, 0, 2 * pi);
    if (inner) {
      g.moveTo(inner, 0);
      g.arc(0, 0, inner, 0, 2 * pi, true);
    }
    g.fillStyle = face;
    g.fill();
    if (rim) {
      g.strokeStyle = rim;
      g.lineWidth = .7;
      g.stroke();
    }
    if (onFace) {
      g.clip();
      onFace(g, part, view);
    }
    g.restore();
  }

  // Arbitrary translation axes. Rest centres are absolute. Child parts inherit
  // their parent's displacement, then apply their own stroke in world units.
  function assembly(parts) {
    const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
    if (!Array.isArray(parts) || !parts.length) throw new TypeError('Expected parts');
    const byId = new Map(), order = [];
    for (const part of parts) {
      const {id, center, size, travel = [0,0,0], start = 0, end = 1} = part;
      if (!id || byId.has(id) || !vector(center) || !vector(travel) ||
          !vector(size) || size.some(v => v <= 0) || ![start,end].every(Number.isFinite) ||
          start < 0 || end > 1 || start >= end) throw new RangeError('Invalid part: ' + id);
      byId.set(id, {...part, center: [...center], size: [...size], travel: [...travel], start, end});
    }
    const visiting = new Set(), done = new Set();
    function visit(id) {
      if (done.has(id)) return;
      const part = byId.get(id);
      if (!part || visiting.has(id)) throw new Error('Missing or cyclic parent: ' + id);
      visiting.add(id);
      if (part.parent != null) visit(part.parent);
      visiting.delete(id);
      done.add(id);
      order.push(part);
    }
    for (const id of byId.keys()) visit(id);
    return progress => {
      if (!Number.isFinite(progress)) throw new TypeError('Expected finite progress');
      const offsets = new Map();
      return order.map(part => {
        const {id, parent, start, end} = part;
        const p = smooth(Math.max(0, Math.min(1, (progress - start) / (end - start))));
        const base = offsets.get(parent);
        const delta = part.travel.map((v, i) => v * p + (base?.[i] ?? 0));
        offsets.set(id, delta);
        return {...part, center: part.center.map((v,i) => v + delta[i])};
      });
    };
  }

  // Exact for translated boxes. For irregular objects check flagged pairs visually.
  function boxIntersections(parts, tolerance = 1e-8) {
    const pairs = [];
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i], b = parts[j];
      if (a.center.every((v,k) => (a.size[k] + b.size[k]) / 2 - Math.abs(v - b.center[k]) > tolerance))
        pairs.push([a.id, b.id]);
    }
    return pairs;
  }
  const api = { stack, intersections, camera, cylinder, assembly, boxIntersections };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Anatomy = api;
})(globalThis);
