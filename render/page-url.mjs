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
