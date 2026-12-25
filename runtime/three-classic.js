// Loads before vendor/three-0.160.1/three.min.js in a page of the short factory. The classic build of Three.js greets every page with one console
// warning about its own packaging, and render/textcheck.mjs and render/qa.mjs fail a film on any warning. This drops that one message, once,
// and gives console.warn back. Every other warning passes.
(function (root) {
  if (typeof module === 'object' && module.exports) return;
  const c = root.console, warn = c.warn;
  c.warn = function (...a) {
    if (!/^Scripts "build\/three/.test(String(a[0]))) return warn.apply(c, a);
    c.warn = warn;
  };
})(typeof self !== 'undefined' ? self : globalThis);
