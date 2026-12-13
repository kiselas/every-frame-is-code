// node render/test/dialogue.check.mjs [file.html]   (default: the Russian example)
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {pageURL} from '../page-url.mjs';
import Dialogue from '../../runtime/dialogue.js';

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
const file=process.argv[2]||'examples/dialogue/film.html';
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Unexpected request')});
  await page.goto(pageURL(file));
  await page.waitForFunction(()=>window.__ready);
  const proof=await page.evaluate(()=>{
    function at(t){window.__draw(t);return document.querySelector('canvas').toDataURL()}
    const a=at(3.41), b=at(6.7), c=at(3.41);
    const {takes}=VoiceBank;
    const cast=Dialogue.cast(takes);
    const vowels=takes.map(({start,end,who})=>{
      const seen=new Set();
      for(let t=start;t<end;t+=1/30) seen.add(cast.at(t).actor(who).mouth.value);
      return seen.size;
    });
    return {match:a===c,changed:a!==b,vowels,renderControls:document.querySelector('nav').hidden};
  });
  assert.ok(proof.match && proof.changed && proof.renderControls && proof.vowels.every(n=>n>=3),JSON.stringify(proof));
  await page.goto(pathToFileURL(file).href);
  await page.click('#play');
  await page.waitForFunction(()=>+document.querySelector('#time').value>5.85);
  await page.click('#dub');
  await page.selectOption('#line',{index:0});
  const pcm=Float32Array.from({length:24000},(_,i)=>.3*Math.sin(i*.22));
  const wav=Dialogue.compile([{who:'test',text:'Hi',gap:0,samples:pcm}],{tail:0}).audio;
  await page.setInputFiles('#file',{name:'sample.wav',mimeType:'audio/wav',buffer:Buffer.from(wav,'base64')});
  await page.fill('#words','Дубль два');
  await page.click('#apply');
  await page.waitForFunction(()=>!document.querySelector('dialog').open);
  const t=await page.evaluate(()=>window.__shots[0].end);
  assert.ok(Math.abs(t-1.45)<.001);
  await page.click('#dub');
  const save=page.waitForEvent('download');
  await page.click('#save');
  const dl=await save;
  assert.equal(dl.suggestedFilename(),'voice.js');
  const data=await dl.createReadStream();
  let src='';for await(const chunk of data)src+=chunk.toString();
  const updated=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1));
  assert.equal(updated.takes[0].text,'Дубль два');
  assert.equal(updated.drops[0],updated.takes[1].end+.84);
  assert.equal(updated.takes.length,4);
  assert.deepEqual(errors,[]);
  console.log('Offline play, seeking, speaker changes, local dub, retiming and save OK',proof);
} finally { await browser.close(); }
