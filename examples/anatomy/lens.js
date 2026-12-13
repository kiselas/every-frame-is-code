// The same section drawing drives the browser and the clearance tests.
(function (root) {
  'use strict';
  const groups = [
    // Each gap is behind this assembly. Dimensions are illustration units.
    // Section fields are depth, outside radius, inside radius, finish, detail.
    ['mount', null, [
      [5, 85, 67, 'silver'], [9, 81, 67, 'black'], [6, 105, 66, 'silver', 'screws'],
      [2, 102, 66, 'black'], [3, 104, 66, 'silver', 'screws'],
    ]],
    ['rear', [136, 0, .66], [
      [5, 85, 65, 'black'], [15, 88, 0, 'silver', 'glass'], [3, 84, 66, 'black'],
    ]],
    ['barrel', [116, .14, .82], [
      [7, 111, 72, 'black'], [4, 117, 72, 'silver'], [27, 119, 72, 'black', 'stops'],
      [2, 116, 72, 'silver'], [19, 122, 72, 'black', 'ribs'], [5, 118, 72, 'black', 'screws'],
    ]],
    ['iris', [153, .33, 1], [
      [3, 108, 80, 'black'], [13, 111, 0, 'orange', 'blades'], [3, 107, 81, 'black', 'screws'],
    ]],
    ['focus', [172, .3, 1], [
      [5, 119, 91, 'black'], [3, 123, 91, 'silver'], [5, 124, 91, 'black'],
      [47, 126, 91, 'black', 'ribs'], [4, 124, 91, 'black', 'screws'],
    ]],
    ['collar', [107, .18, .87], [
      [3, 122, 98, 'silver'], [10, 124, 98, 'orange', 'ribs'], [3, 123, 98, 'orange'],
    ]],
    ['front', [120, .09, .78], [
      [3, 109, 91, 'black'], [21, 112, 0, 'silver', 'glass'], [3, 108, 92, 'black'],
    ]],
    ['bezel', [139, 0, .62], [
      [10, 121, 93, 'black', 'ribs'], [4, 119, 93, 'silver'], [6, 117, 93, 'black', 'name'],
    ]],
  ];
  const sections = groups.flatMap(([group, release, rings]) =>
    rings.map(([depth, outer, inner, finish, detail], i) => ({
      id: group + i, group, depth, outer, inner, finish, detail,
      gap: i === 0 && release ? { distance: release[0], start: release[1], end: release[2] } : {},
    })));
  const cues = { leave: 2, open: 4, close: 7, seat: 9, stops: [.85, 1.65, 5.2, 6.2] };
  // The straight edges of the blades are tangent to a circle of radius r.
  // The far end of each edge stays at the same pin on the carrier.
  function iris(stop) {
    const pin = 82, radius = 52-36*stop;
    const step = Math.PI/4;
    return { pin, radius, step, angle: Math.acos(radius/pin),
      halfEdge: radius*Math.tan(step/2), tip: Math.sqrt(pin*pin-radius*radius) };
  }
  function pose(t) {
    const { leave, open, close, seat, stops } = cues;
    const ease = (a, b) => {
      const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
      return u*u*(3-2*u);
    };
    const [a,b,c,d] = stops.map(stop => ease(stop-.4, stop));
    const spread = Math.max(0, Math.min(1, (t-leave)/(open-leave), (seat-t)/(seat-close)));
    const macro = ease(0, .85) - ease(1.6, 3.8);
    const wide = ease(1.75, 4) - ease(7, 10);
    return {
      spread, stop: a-b+c-d,
      yaw: .65 - .53*macro + .35*wide - .09*(ease(4,5.5)-ease(5.5,7)),
      roll: .32 - .19*macro - .035*wide,
      labels: ease(3.75,4.2) - ease(6.75,7.15),
      macro,
    };
  }
  const api = { sections, cues, pose, iris };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lens = api;
})(globalThis);
