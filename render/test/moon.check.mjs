// Run from the kit root after installing render dependencies.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import Dialogue from '../../runtime/dialogue.js';
const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
const dir=await mkdtemp(join(tmpdir(),'moon-check-'));
try{
  const path=join(dir,'film.html'),saved=join(dir,'saved.html');
  execFileSync(process.execPath,['runtime/inline.mjs','examples/moon/film.html',path]);
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  async function open(path,suffix=''){
    await page.goto(pathToFileURL(path).href+suffix);
    await page.waitForFunction(()=>window.__ready);
  }
  await open(path,'?render');
  assert.ok(await page.evaluate(async()=>{
    function frame(t){window.__draw(t);return document.querySelector('canvas').toDataURL()}
    const launch=VoiceBank.takes[3].end;
    const a=frame(launch+.75),b=frame(1);
    return a!==b&&frame(launch+.75)===a&&document.querySelector('nav').hidden&&
      (await window.__renderAudio())!==VoiceBank.audio;
  }));
  await open(path);
  const old=await page.evaluate(()=>window.__meta.DURATION);
  await page.click('#play');
  await page.waitForFunction(()=>document.querySelector('#time').valueAsNumber>.23);
  await page.click('#edit');
  await page.selectOption('#preset','sora');
  await page.selectOption('#intensity','1.3');
  await page.fill('#name','Луна');
  await page.click('#lines');
  await page.selectOption('#take','0');
  await page.selectOption('#acting','laugh');
  await page.selectOption('#react','agree');
  await page.selectOption('#shot','listener');
  await page.fill('#text','Проба </script>');await page.press('#text','Tab');
  const samples=Float32Array.from({length:24000},(_,i)=>.3*Math.sin(i*.22));
  const wav=Dialogue.compile([{who:'test',text:'Hi',gap:0,samples}],{tail:0}).audio;
  await page.setInputFiles('#file',{name:'sample.wav',mimeType:'audio/wav',buffer:Buffer.from(wav,'base64')});
  await page.waitForFunction(d=>window.__meta.DURATION<d,old);
  await page.click('#duplicate');await page.click('#remove');
  if(process.env.MOON_CHECK_IMAGE)await page.screenshot({path:process.env.MOON_CHECK_IMAGE});
  const save=page.waitForEvent('download');await page.click('#save');await (await save).saveAs(saved);
  await open(saved);
  const result=await page.evaluate(()=>{
    const {profiles,takes}=VoiceBank;
    const {text,acting,react,track}=takes[0];
    return [profiles.lika.name,profiles.lika.preset,profiles.lika.intensity,text,acting,react,track.duration,
      takes.length,takes[1].start,window.__shots[0].target];
  });
  assert.deepEqual(result,['Луна','sora',1.3,'Проба </script>','laugh','agree',1,6,1.78,'tiko']);
  assert.deepEqual(errors,[]);
  console.log('Offline seek, audio effects, playback, casting, acting, retiming and HTML round trip OK');
}finally{
  await browser.close();await rm(dir,{recursive:true,force:true});
}
