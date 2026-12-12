const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
class Control {
  constructor(){this.events={};this.attrs={};this.dataset={};this.textContent='';this.value='auto';}
  addEventListener(key,callback){this.events[key]=callback;}
  setAttribute(key,value){this.attrs[key]=value;}
  fire(key){return this.events[key]?.();}
}
class Player extends Control {
  constructor(){super();this.paused=true;this._volume=0;this.calls=0;}
  get volume(){return this._volume;}
  set volume(value){assert.ok(value>=0&&value<=1,`volume ${value} out of range`);this._volume=value;}
  load(){}
  play(){this.calls++;this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
}
const toggle=new Control(),select=new Control(),status=new Control();
const players=[new Player(),new Player()],video=new Player(),documentEvents={};
const elements={'#audio-toggle':toggle,'#score-mode':select,'#score-status':status,'#scene-audio-a':players[0],'#scene-audio-b':players[1]};
const document={body:{dataset:{audioScene:'dreamy'}},querySelector:key=>elements[key],querySelectorAll:()=>[video],addEventListener:(key,fn)=>documentEvents[key]=fn};
let id=0;
const frames=new Map();
const ctx=vm.createContext({document,performance:{now:()=>1000},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:key=>frames.delete(key),addEventListener:()=>{}});
vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function frame(time){const callbacks=[...frames.values()];frames.clear();callbacks.forEach(callback=>callback(time));}
const changeScene=key=>documentEvents['terra:scene']({detail:key});

(async()=>{
  await tick();frame(2000);
  for (const [key,pattern] of [['dreamy',/Dreamy/],['underearth',/Underearth/],['song',/stay-where/]]) {
    changeScene(key);await tick();frame(2000);
    assert.match(players.find(p=>!p.paused).src,pattern);
  }
  console.log('PASS: Dreamy, Underearth and Stay Where the Light Is');
  toggle.fire('click');
  const beforeMute=players.reduce((n,p)=>n+p.calls,0);
  changeScene('temple');select.value='altar';select.fire('change');
  assert.ok(players.every(p=>p.paused));assert.equal(players.reduce((n,p)=>n+p.calls,0),beforeMute);
  console.log('PASS: manual mute survives scene changes and track selection');

  toggle.fire('click');await tick();frame(980);frame(2000);
  assert.equal(players.filter(p=>!p.paused).length,1);assert.match(status.textContent,/手动选曲.*石坛/);
  console.log('PASS: early RAF timestamp cannot produce a negative volume');

  select.value='auto';select.fire('change');await tick();frame(2000);
  changeScene('altar');changeScene('temple');await tick();frame(980);frame(2000);
  assert.equal(players.filter(p=>!p.paused).length,1);assert.match(players.find(p=>!p.paused).src,/temple/);
  console.log('PASS: returning to the current scene cancels a pending different scene');

  select.value='song';select.fire('change');await tick();frame(2000);
  const calls=players.reduce((n,p)=>n+p.calls,0);changeScene('lake');
  assert.equal(players.reduce((n,p)=>n+p.calls,0),calls);assert.match(status.textContent,/Stay Where/);
  video.muted=true;video.fire('play');assert.ok(players.some(p=>!p.paused));
  console.log('PASS: silent portrait video preserves the visitor-selected soundtrack');
  video.muted=false;video.fire('play');assert.ok(players.every(p=>p.paused));assert.equal(toggle.attrs['aria-pressed'],'false');
  console.log('PASS: manual selection overrides scenes; audible video stops both audio layers');

  select.value='auto';select.fire('change');toggle.fire('click');
  select.value='wardrobe';select.fire('change');toggle.fire('click');await tick();frame(2000);
  assert.ok(players.every(p=>p.paused));assert.equal(toggle.attrs['aria-pressed'],'false');
  console.log('PASS: muting during a loading transition prevents late playback');
})().catch(error=>{console.error(error);process.exitCode=1;});
