// node render/voice-track.mjs dialogue.wav cues.json [--rhubarb aligned.json] [--edits edits.json]
// node render/voice-track.mjs aligned.json cues.json
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodePCM } from './audio-analysis.mjs';
import SpeechTrack from '../runtime/speech.js';

const json = async file => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));

export async function voiceTrack(input, { rhubarb, edits } = {}) {
  const alignment = rhubarb || (path.extname(input).toLowerCase() === '.json' && input);
  const track = alignment
    ? SpeechTrack.fromRhubarb(await json(alignment))
    : SpeechTrack.analyze(await decodePCM(input, 16000), 16000);
  return edits ? SpeechTrack.override(track, await json(edits)) : track;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [input, output, ...args] = process.argv.slice(2);
    const usage = 'usage: node render/voice-track.mjs <audio|rhubarb.json> <out.json> [--rhubarb aligned.json] [--edits edits.json]';
    const opts = {};
    for (let i=0; i<args.length; i+=2) {
      if (!['--rhubarb','--edits'].includes(args[i]) || !args[i+1]) throw new Error(usage);
      opts[args[i].slice(2)] = args[i+1];
    }
    if (!input || !output) throw new Error(usage);
    if ([input, ...Object.values(opts)].some(f => path.relative(f,output) === ''))
      throw new Error('Use an output path distinct from the source files');
    const track = await voiceTrack(input, opts);
    await writeFile(output, JSON.stringify(track) + '\n');
    console.log(`${output}  (${track.duration.toFixed(3)}s, ${track.cues.length} cues)`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
