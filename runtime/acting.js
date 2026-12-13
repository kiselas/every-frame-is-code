// A reaction describes a performance on a normalized clock. All channels are
// offsets from a resting pose, in local space facing screen right. No mouth keys.
(function(root) {
'use strict';

// Each accent is [start, peak, end, changes]. Negative changes can counter
// the main pose, for example when a presenting hand folds back to the chest.
function act(peak,release,target,blinks=[],...accents) {
  return {peak,release,target,blinks,accents};
}

const roles = {
  // Conversation. The leading hand is the one towards the partner.
  listen: act(.34,.79,
    {look:.48, yaw:.105, roll:-.055, raise:.22, lean:.25, up:.08}, [.68],
    [.32,.45,.58,{pitch:.07,lift:-.03}]),
  ask: act(.58,.78,
    {look:.63, up:.15, raise:.68, tilt:.65, roll:-.14, pitch:-.095, lean:.34, right:.52, rightReach:.55}, [.22],
    [.07,.23,.38,{pitch:.085, rightIn:.42}]),
  explain: act(.38,.73,
    {look:.46, yaw:.13, raise:.34, smile:.24, right:.72, rightReach:.68, left:.31, lean:.28}, [.11],
    [.3,.51,.73,{right:-.31,rightIn:.58, left:.34,leftReach:.56, yaw:-.15,look:-.68}],
    [.55,.69,.83,{pitch:.126,rightReach:.18}]),
  agree: act(.36,.60,
    {look:.33, pitch:.09, lift:-.035, smile:.55, lean:.17, rightIn:.22}, [.345],
    [.03,.15,.28,{pitch:-.11,lift:.061}],
    [.18,.36,.48,{pitch:.155,lift:-.08,breath:-.35}],
    [.48,.6,.74,{pitch:.106,lift:-.048}]),
  disagree: act(.29,.72,
    {look:.42, raise:-.24, brow:.46, smile:-.44, lean:-.17, left:.31, leftIn:.38}, [.50],
    [.06,.24,.375,{yaw:-.32,roll:.056}],
    [.375,.49,.61,{yaw:.19,roll:-.045}],
    [.61,.72,.84,{yaw:-.15,roll:.031}]),
  request: act(.54,.77,
    {look:.75, up:.36, pitch:-.098, brow:-.76, raise:.47, lean:.43, smile:.18,
     left:.49,right:.49,leftIn:.94,rightIn:.94,leftReach:.49,rightReach:.49}, [.27],
    [.08,.23,.38,{pitch:.088,breath:.6}]),
  offer: act(.55,.77,
    {look:.31, smile:.58, raise:.24, lean:.46, right:.66,left:.48,rightReach:.96,leftReach:.78,
     rightIn:.28,leftIn:.44, pitch:.055}, [.16],
    [.02,.22,.46,{up:-.82,pitch:.16,rightIn:.39,leftIn:.42,lean:-.22}],
    [.24,.43,.57,{right:.16,rightReach:.21}]),
  order: act(.46,.69,
    {look:.59,yaw:.11,roll:-.046,smile:.58,raise:.32,right:.69,rightReach:.84,lean:.33}, [.78],
    [.06,.19,.33,{up:-.63,pitch:.115,rightIn:.43}],
    [.32,.46,.59,{pitch:.095,breath:-.4}]),
  whisper: act(.45,.82,
    {look:.64, raise:-.25, tilt:.4, blink:.21, yaw:.23, pitch:.08, roll:-.19, lean:.81,
     left:.91,leftIn:.97,leftReach:.9}, [.22],
    [.05,.14,.32,{look:-.92,yaw:-.21}]),
  interrupt: act(.23,.49,
    {look:.85,raise:.78,brow:.34,pitch:-.116,lean:.68, right:1,rightReach:.5, left:.24, lift:.065}, [.71],
    [.02,.09,.16,{pitch:.078,lift:-.08}],
    [.2,.31,.48,{rightIn:.37, pitch:.13, lift:-.062}]),
  reassure: act(.38,.67,
    {look:.43, brow:-.46, raise:.32, smile:.57, roll:-.087, lean:.28, right:.47,rightReach:.85}, [.47],
    [.23,.37,.53,{right:.16,pitch:-.043}],
    [.44,.56,.67,{pitch:.087,right:-.14, rightIn:.22}]),
  insist: act(.42,.70,
    {look:.64,brow:.82,raise:-.41,pitch:.079,lean:.49,right:.45,rightReach:.75, leftIn:.64}, [.76],
    [.04,.21,.36,{right:.64,rightIn:.48,lean:-.44}],
    [.31,.42,.55,{pitch:.12,rightReach:.25,breath:-.5}],
    [.54,.66,.79,{pitch:.075,rightReach:.23}]),

  // Observation. Eye movements can precede the head or briefly oppose it.
  curious: act(.57,.78,
    {look:.76, up:.17, yaw:.18, roll:-.23, tilt:.74, raise:.56, lean:.64, right:.27,rightIn:.49}, [.25],
    [.02,.19,.4,{yaw:-.09,lean:-.28,tilt:-.45}]),
  think: act(.54,.80,
    {look:-.58, up:.8, yaw:-.19, pitch:-.145, tilt:-.66, brow:.22, right:.83,rightIn:.98,
     rightReach:.66, left:.22,leftIn:.84}, [.28],
    [.07,.21,.38,{pitch:.11,up:-.57}]),
  doubt: act(.43,.73,
    {look:.84,blink:.24,yaw:-.17, roll:.095, tilt:.94, smile:-.47, lean:-.49, rightIn:.65,leftIn:.68}, [.77],
    [.33,.53,.74,{pitch:.092,left:.26}]),
  puzzled: act(.53,.71,
    {look:.36, up:.13, roll:.2, smile:-.28, tilt:-.76, left:.83,leftIn:.48, leftReach:.13, right:.29}, [.31,.72],
    [.04,.23,.38,{look:-.84,roll:-.24,tilt:.82}],
    [.51,.63,.77,{leftIn:.23,raise:.58}]),
  realize: act(.42,.67,
    {look:.7, up:.28, raise:.88, pitch:-.21, lift:.165, right:.94, rightIn:.34, smile:.59}, [.265],
    [.05,.23,.37,{look:-.62,up:-.87,pitch:.26,breath:-.72,rightIn:.81}],
    [.43,.56,.68,{pitch:.15,lift:-.11}]),
  surprised: act(.26,.64,
    {look:.38, raise:1, up:.15, pitch:-.18, lift:.14, lean:-.5, breath:.67,
     left:.6,leftIn:.49, right:.66,rightIn:.58}, [.76],
    [.09,.26,.38,{pitch:-.11,lift:.09,right:.23,left:.19}]),
  amazed: act(.51,.81,
    {look:.41, up:.85, raise:.96, pitch:-.29, roll:.087, lean:.19, smile:.84, breath:.52,
     left:.7,right:.74,leftIn:.84,rightIn:.89}, [.21],
    [.42,.59,.78,{lift:.133}]),
  admire: act(.55,.74,
    {look:.69, up:.33, raise:.45, pitch:-.1, roll:-.139, brow:-.35, smile:.91,
     left:.46,leftIn:1,leftReach:.55,lean:.19}, [.7],
    [.07,.29,.51,{breath:.45,lift:.06}]),
  trackUp: act(.68,.84,
    {look:.49, up:1, raise:.73, yaw:.125, pitch:-.37, roll:-.074, lift:.096, lean:-.13, right:.41}, [],
    [.015,.14,.32,{up:-.57,pitch:.079}],
    [.11,.43,.68,{up:.31,pitch:.12,right:-.14}]),
  search: act(.4,.74,
    {raise:.42, tilt:.24, right:.87,rightIn:.41, rightReach:.27, lean:.24}, [.485],
    [.01,.22,.42,{look:-1,yaw:-.37,lean:-.42,up:.27}],
    [.33,.54,.73,{look:.91,yaw:.31,roll:-.087}],
    [.65,.79,.91,{look:-.31,up:-.85,pitch:.14}]),
  inspect: act(.53,.76,
    {look:.27,up:-.62, blink:.31, pitch:.225,yaw:.09,brow:.62,lean:.83,lift:-.12,
     right:.28,rightReach:.69, left:.36,leftReach:.31}, [.15],
    [.27,.43,.62,{roll:.1,look:-.64}],
    [.61,.73,.87,{roll:-.084,look:.27}]),
  suspicious: act(.41,.81,
    {look:.86,up:.06,yaw:-.23,pitch:.11,blink:.4,raise:-.41,brow:.8,tilt:.38, lean:-.23, smile:-.5}, [],
    [.01,.13,.27,{look:-.55,yaw:-.13}],
    [.5,.69,.83,{lean:.2,pitch:.05}]),
  // Enjoyment and relaxation. Lift follows the breath and the laugh beats.
  happy: act(.39,.75,
    {look:.39,raise:.4,smile:1,blink:.14,roll:-.091,pitch:-.064,lift:.065,right:.39,left:.23}, [.61],
    [.09,.3,.44,{lift:.084,breath:.66}]),
  laugh: act(.32,.68,
    {smile:1,blink:.63,raise:.21,pitch:-.23,lean:-.3,left:.43,leftIn:.95,right:.55,rightIn:.85}, [],
    [.03,.16,.29,{pitch:.17,lift:-.07}],
    [.19,.32,.46,{lift:.18,breath:.79}],
    [.43,.52,.62,{lift:.124,breath:.57,pitch:.1}],
    [.59,.67,.79,{lift:.081,breath:.45,pitch:.155}]),
  proud: act(.52,.81,
    {look:.28,up:-.27,yaw:-.107, pitch:-.24,smile:.78,breath:.83,lift:.134,left:.24,right:.24,
     leftIn:.45,rightIn:.45}, [.39],
    [.03,.19,.38,{pitch:.094,breath:-.38}]),
  grateful: act(.57,.68,
    {look:.33,smile:.75,brow:-.46,pitch:.259,lift:-.098,left:.55,right:.51,leftIn:.93,rightIn:.94,
     leftReach:.31,rightReach:.31}, [.56],
    [.01,.23,.36,{raise:.54,up:.42}]),
  shy: act(.5,.71,
    {look:-.56,up:-.61,yaw:-.25,pitch:.19,roll:.18,lean:-.39,smile:.54,brow:-.44,leftIn:.82,rightIn:.62}, [.33],
    [.52,.68,.9,{look:1.26,up:.74,raise:.24}]),
  relieved: act(.57,.73,
    {smile:.71, blink:.24, raise:-.19, breath:-.85, lift:-.088, pitch:.096, lean:-.15, droop:.26}, [.43],
    [.01,.22,.46,{pitch:-.19,raise:.61,breath:1.16,lift:.128,left:.37,right:.41}]),
  excited: act(.41,.70,
    {look:.82,smile:1,raise:.66,lean:.53, right:.85,left:.8,leftIn:.86,rightIn:.79}, [.77],
    [.01,.18,.3,{lift:-.091,pitch:.13}],
    [.23,.41,.54,{lift:.17,breath:.94,pitch:-.116}],
    [.52,.64,.78,{lift:.14,breath:.57,pitch:-.064}]),
  celebrate: act(.47,.67,
    {look:.24,up:.46,smile:1,raise:.73,pitch:-.175,lift:.192,breath:.83,left:1,right:1}, [.63],
    [.03,.22,.34,{lift:-.23,breath:-1,pitch:.25,leftIn:.64,rightIn:.72}],
    [.28,.43,.59,{roll:.147,left:.14}]),
  playful: act(.49,.72,
    {look:.65, tilt:.78, smile:.95, roll:-.23, lean:.43, right:.62, rightReach:.71, leftIn:.74}, [.48],
    [.07,.24,.42,{roll:.24,yaw:-.19}],
    [.46,.62,.75,{rightIn:.5,tilt:-.58}]),
  smug: act(.37,.84,
    {look:.72,yaw:-.28,up:-.15,blink:.35,tilt:.65,smile:.93,pitch:-.158,lean:-.31,left:.32,leftIn:.85}, [.68],
    [.3,.46,.59,{lift:.066,breath:.37}]),
  bored: act(.62,.85,
    {look:-.62, blink:.48, raise:-.42, pitch:.175, roll:.18, lift:-.125, lean:-.44,
     droop:.54,left:.78,leftIn:1,leftReach:.69}, [.5],
    [.1,.32,.55,{up:.97,look:-.45,pitch:-.17}]),

  // Conflict and recovery. The slower changes of attitude end without rebound.
  alarm: act(.21,.57,
    {look:.83,up:.36,raise:.96,brow:-.84,smile:-.8,lean:-.63,breath:.78,pitch:-.16,
     right:.94,left:.67,rightReach:.89,leftReach:.61}, [.61],
    [.22,.42,.7,{yaw:-.29,look:-1.55,roll:.155}]),
  recoil: act(.29,.42,
    {look:.54,blink:.67,brow:.81,smile:-.68,lean:-.95,yaw:-.28,pitch:-.18,roll:.19,
     right:.98,rightReach:.89,left:.84,leftIn:.81,breath:.81}, [.235],
    [.38,.59,.78,{lean:.35,pitch:.21,raise:.74}]),
  panic: act(.23,.72,
    {up:.38,raise:.94,brow:-.93,smile:-.97,lift:.064,breath:.48,left:.94,right:.98}, [.46],
    [.045,.22,.4,{yaw:-.31,look:-.92,roll:.21,lean:-.6,leftIn:.72,right:-.37}],
    [.31,.49,.63,{yaw:.31,look:.92,roll:-.2,lean:.59,rightIn:.72,left:-.44}],
    [.57,.72,.92,{yaw:-.21,look:-.76,roll:.13,leftIn:.74,pitch:-.17}]),
  catch: act(.44,.55,
    {look:.61,up:.97,pitch:-.28,raise:.78,lean:.94,breath:.66,lift:.167,
     left:.78,right:1,leftReach:.84,rightReach:1}, [.66],
    [.01,.2,.34,{lean:-.84,lift:-.16,leftIn:.45,rightIn:.6}],
    [.43,.62,.79,{leftIn:1,rightIn:1,pitch:.18,lift:-.127,up:-.81,smile:-.54}]),
  embarrassed: act(.56,.76,
    {look:-.69,up:-.61,yaw:-.19,pitch:.237,tilt:.69,brow:-.84,smile:.32,lean:-.32,
     right:.91,rightIn:.98,rightReach:.74,leftIn:.69}, [.32,.61],
    [.08,.22,.39,{look:.91,raise:.72,pitch:-.11}]),
  sorry: act(.58,.8,
    {look:.3,up:-.66,raise:.19,brow:-.87,smile:-.74,pitch:.29,lift:-.125,breath:-.73,
     left:.33,right:.38,leftIn:.95,rightIn:.92,droop:.5}, [.53],
    [.63,.79,.96,{up:1.13,look:.33,pitch:-.08}]),
  sad: act(.62,.84,
    {look:-.2,up:-.74,brow:-.94,smile:-.92,blink:.32,pitch:.19,roll:.116,lift:-.13,
     breath:-.83,droop:.65,leftIn:.26,rightIn:.21}, [.4],
    [.02,.24,.42,{breath:.49,raise:.38}]),
  angry: act(.34,.75,
    {look:.72,up:.23,raise:-.55,brow:1,smile:-.91,pitch:.181,yaw:.14,lean:.66,
     breath:.63,right:.58,rightReach:.74,left:.23,leftIn:.54}, [],
    [.03,.16,.3,{lean:-.39,pitch:-.14}],
    [.32,.42,.57,{right:.28,pitch:.085}]),
  shrug: act(.5,.65,
    {look:.41,raise:.77,tilt:.63,roll:.175,lean:-.14,breath:.96,lift:-.035,smile:-.35,
     right:.8,left:.81,leftReach:.41,rightReach:.41}, [.72],
    [.04,.21,.36,{pitch:.09,breath:-.39}],
    [.26,.37,.53,{right:.17}]),
};

const names = Object.freeze(Object.keys(roles));
const channels = {
  look:1, up:1, raise:1, tilt:1, brow:1, smile:1, blink:1, yaw:.95, pitch:.5, roll:.4,
  lift:.3, lean:1, breath:1, droop:.9, left:1, right:1, leftIn:1, rightIn:1, leftReach:1, rightReach:1,
};
const positive = new Set(['blink','left','leftIn','leftReach','right','rightIn','rightReach']);
const mirror = ['look','yaw','roll','lean','tilt'];
const clamp = (x,lo=0,hi=1) => Math.min(hi, Math.max(lo,x));
function limit(k,value) {
  return clamp(value,positive.has(k) ? 0 : -channels[k],channels[k]) || 0;
}
function rise(t,a,b) {
  const x = clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
function get(name) {
  if (!Object.hasOwn(roles,name)) throw new RangeError('Unknown acting cue: '+String(name));
  return roles[name];
}
const peak = name => get(name).peak;

// Eyes arrive first, then brows and head, then the weight shift and hands.
// A timing override warps the entrance and exit independently around the accent.
const arrival = {look:.55,up:.61,raise:.72,brow:.72,tilt:.78,smile:.85,blink:.81,yaw:.89,pitch:.94,roll:.95};
function pose(name,u,{side=1,intensity=1,duration=2.4,peak:accent}={}) {
  const role = get(name);
  if (!Number.isFinite(u) || !Number.isFinite(duration) || duration<=0 ||
      !Number.isFinite(intensity) || intensity<0 || (side!==1 && side!==-1)) {
    throw new RangeError('Check acting time, duration, intensity or side');
  }
  const at = accent ?? role.peak;
  if (!Number.isFinite(at) || at<=0 || at>=1) throw new RangeError('Peak must lie inside the cue');
  const p = role.peak;
  const t = u<at ? p*u/at : p+(1-p)*(u-at)/(1-at);
  const state = {};
  for (const k in channels) state[k]=0;
  if (u<=0 || u>=1 || intensity===0) return state;

  for (const k in role.target) {
    const end = p*(arrival[k] ?? 1);
    const start = k==='look' || k==='up' ? 0 : end*.17;
    state[k]=role.target[k]*rise(t,start,end)*(1-rise(t,role.release,1));
  }
  for(const [a,b,c,delta] of role.accents) {
    const weight = rise(t,a,b)*(1-rise(t,b,c));
    for (const k in delta) state[k]+=weight*delta[k];
  }

  // Breathe in seconds, taper at the cue boundaries. Keep blinks short
  // even on long lines, compressed only if there is no room at either end.
  state.breath+=.106*Math.sin(2*Math.PI*duration*u/3.6)*rise(t,0,.2)*(1-rise(t,.8,1));
  for (const b of role.blinks) {
    const centre = b<p ? at*b/p : at+(1-at)*(b-p)/(1-p);
    const start = Math.max(0,centre-.058/duration);
    const end = Math.min(1,centre+.109/duration);
    state.blink=Math.max(state.blink,rise(u,start,centre)*(1-rise(u,centre,end)));
  }
  if (side<0) {
    for (const key of mirror) state[key]*=-1;
    for (const suffix of ['','In','Reach']) {
      const l='left'+suffix,r='right'+suffix;
      [state[l],state[r]]=[state[r],state[l]];
    }
  }
  for (const k in state) state[k]=limit(k,state[k]*intensity);
  return state;
}

function apply(base,name,u,options) {
  const delta = pose(name,u,options), result = {...base};
  for (const k in delta) {
    if (delta[k]===0) continue;
    const value = base[k] ?? 0;
    result[k]=limit(k,k==='blink' ? Math.max(delta[k],value) : value+delta[k]);
  }
  return result;
}
const api = Object.freeze({names,peak,pose,apply});
if (typeof module!=='undefined' && module.exports) module.exports=api;
else root.Acting=api;
})(globalThis);
