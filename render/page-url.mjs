import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';

// Keep '#' and spaces in local filenames. A literal '?' in an existing path wins.
export function pageURL(input) {
  const i = input.indexOf('?');
  if (i < 0 || existsSync(input)) return pathToFileURL(input).href + '?render';
  const url = pathToFileURL(input.slice(0, i));
  const params = new URLSearchParams(input.slice(i + 1));
  params.delete('render');
  url.search = 'render&' + params;
  return url.href;
}

// Wait for window.__ready. A page that threw while loading will most likely never set it: give it a few seconds, then
// fail with the page's own error instead of sitting out the whole timeout. Call it before page.goto(), await it after.
export function pageReady(page, { grace = 5000, timeout = 120000 } = {}) {
  const broken = new Promise((_, reject) => page.once('pageerror', e =>
    setTimeout(() => reject(new Error(`the page failed to load: ${e.message}`)), grace).unref()));
  broken.catch(() => {});
  return () => Promise.race([page.waitForFunction(() => window.__ready === true, null, { timeout }), broken]);
}
