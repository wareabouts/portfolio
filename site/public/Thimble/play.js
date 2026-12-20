'use strict';
const $=id=>document.getElementById(id);
const play=$('play'), stage=$('stage'), sheet=$('games');
const apps=[
  ['Flow','Tilt to pour or shake to scatter. Press to tune the particles. Double-press to switch sand and water.'],
  ['Labyrinth','Roll into the checkered hole. Press for finer control. Double-press to retry.'],
  ['Ink','Tilt to draw. Press to lift or lower the pen. Double-press to erase.'],
  ['Jelly','Tilt or shake to squish the blob. Press to bounce. Double-press to reset.'],
  ['Hunter','Tilt to aim and press to fire. Hit the center for more points.'],
  ['Orbit','Tilt to steer your ship. Press to shoot the incoming fleet.'],
  ['Racing','Tilt sideways and press to pick a track. Tilt left for Road or right for 4×4. Press to start. Lean forward for gas, back to brake.'],
  ['Swarm','Tilt to dodge the horde. Press for a pulse. Double-press to pause.'],
  ['Dogfight','Tilt left for SKY or right for SPACE. Press to launch. Follow the arrows and press to fire.'],
  ['Gino','Tilt to run. Press to jump. Double-press for a Spark shockwave.'],
  ['Screen','Tilt and press to choose an effect. Press to cycle or double-press for the gallery.'],
  ['Atoll','Tilt sideways to turn and forward to walk. Press for the map, vehicles, police and weapons. Double-press by a car to drive or elsewhere to aim. Press to honk or fire. Double-press again to leave aim, step out or bail at speed.','Grand Tilt Atoll']
];
// Start the flakes partway through their fall so they arrive at different times.
for(let i=0;i<54;i++){
  const flake=document.createElement('b');
  const duration=14+Math.random()*18;
  flake.style.left=Math.random()*100+'%';
  flake.style.width=2+Math.random()*2+'px';
  flake.style.animationDuration=duration+'s';
  flake.style.animationDelay=-Math.random()*duration+'s';
  flake.style.opacity=.48+Math.random()*.45;
  $('snow').append(flake);
}
const buttons=apps.map(([name,,title],i)=>{
  const button=document.createElement('button');
  button.innerHTML=pixelIcon(i)+'<span>'+name+'</span>';
  if(title)button.title=title;
  button.setAttribute('aria-pressed','false');
  button.onclick=()=>launch(i);
  sheet.append(button);
  return button;
});

const oled=document.createElement('canvas');
oled.width=oled.height=128;
const ctx=oled.getContext('2d',{alpha:false});
const screenImage=ctx.createImageData(128,128), rgba=new Uint32Array(screenImage.data.buffer);
let sim,device,frameId,revision,elapsed=0,last=0,playing=false,down=false,pressedUntil=0,plunger=0;
let x=0,y=0,tx=0,ty=0,drag=null,downAt=0,opening=false,shown='',volume=-1,lastVolume=2;
let paused=false,firstPour=0,owner=null,offstage=false;
const held=new Set(), keyMap={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyW:[0,-1],KeyA:[-1,0],KeyS:[0,1],KeyD:[1,0]};
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const storageKey='thimble.v1.records';
let audio,osc,gain;
function audioUnavailable(){
  $('silent').hidden=false;
  $('sound').title='Sound unavailable. Try again below the games.';
  $('sound').disabled=true;
}
function enableSound(){
  if($('sound').disabled)return;
  try{
    if(!audio){
      audio=new AudioContext();
      osc=audio.createOscillator();osc.type='square';
      gain=audio.createGain();gain.gain.value=0;
      osc.connect(gain);gain.connect(audio.destination);osc.start();
    }
    if(audio.state==='suspended')audio.resume().catch(audioUnavailable);
  }catch{audioUnavailable();}
}
$('restoreAudio').onclick=()=>{
  $('sound').disabled=false;$('silent').hidden=true;
  enableSound();volume=-1;status();note(820,120,volume);
};
function note(hz,ms,level){
  if(!gain)return;
  const t=audio.currentTime,amp=gain.gain;
  amp.cancelScheduledValues(t);
  if(!hz || !level || paused || document.hidden){amp.setTargetAtTime(0,t,.004);return;}
  osc.frequency.setTargetAtTime(hz,t,.002);
  amp.setTargetAtTime([0,.012,.027,.05][level],t,.003);
  amp.setTargetAtTime(0,t+ms/1000,.006);
}
function readBlock(){
  return new Uint8Array(sim.memory.buffer,sim.sim_storage(),sim.sim_storage_size());
}
function restore(){
  try{
    const str=localStorage.getItem(storageKey);
    if(!str)return;
    const bytes=atob(str),block=readBlock();
    // The original fifteen 129-byte slots retain their offsets. New
    // circuit times start empty until a player sets their first record.
    if(bytes.length!==block.length && bytes.length!==15*129)return;
    block.fill(0,bytes.length);
    for(let i=0;i<bytes.length;i++)block[i]=bytes.charCodeAt(i);
  }catch{$('storage').hidden=false;}
}
function save(){
  revision=sim.sim_revision();
  try{
    localStorage.setItem(storageKey,btoa(String.fromCharCode(...readBlock())));
    $('storage').hidden=true;
  }catch{$('storage').hidden=false;}
}
$('save').onclick=()=>{if(sim)save();};
function status(){
  const v=sim.sim_sound();
  if(v!==volume){
    if(v>0)lastVolume=v;
    volume=v;
    $('sound').classList.toggle('muted',v===0);
    $('sound').title=v?'Mute sound':'Turn sound on';
    $('sound').setAttribute('aria-label',$('sound').title);
  }
  if(revision!==sim.sim_revision())save();
  if(!playing)return;
  const tag=sim.sim_name();
  const nameBytes=new Uint8Array(sim.memory.buffer,tag,24);
  const name=String.fromCharCode(...nameBytes.subarray(0,nameBytes.indexOf(0)));
  if(shown===name)return;
  shown=name;
  $('shake').hidden=name!=='FLOW'&&name!=='JELLY';
  const active=apps.findIndex(([title])=>title.toUpperCase()===name);
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(active===i)));
  if(name==='Center')center();
  const tips={
    Center:'Release the button and hold still for a moment to set the play angle.',
    'Wi-Fi':'Wi-Fi is available on the handheld. Press to go back.',
    Scores:'Aim and press to select. Double-press to go back.'
  };
  $('tip').textContent=active>=0?apps[active][1]:(tips[name]||'Tilt to aim. Press to select. Double-press to go back.');
}
const previous=new Uint8Array(2048);
let lit=null;
function display(){
  const bytes=new Uint8Array(sim.memory.buffer,sim.sim_pixels(),2048);
  const on=sim.sim_screen_on();
  if(lit===on){
    let i=0;
    while(i<bytes.length&&bytes[i]===previous[i])i++;
    if(i===bytes.length)return false;
  }
  lit=on;
  previous.set(bytes);
  if(!on)rgba.fill(0xff0e0906);
  else for(let page=0;page<16;page++)for(let col=0;col<128;col++){
    const mask=bytes[page*128+col];
    for(let bit=0;bit<8;bit++)rgba[page*1024+bit*128+col]=mask&(1<<bit)?0xffffffff:0xff0e0906;
  }
  ctx.putImageData(screenImage,0,0);
  return true;
}

// The wrapped present is exclusive to the gift page. Everything after it
// comes directly from the display buffer, including the centering animation.
const glyph={
  P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],E:[31,16,16,30,16,16,31],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],O:[14,17,17,17,17,17,14],N:[17,25,25,21,19,19,17]
};
function present(now){
  const r=(x,y,w,h,on=true)=>{
    ctx.fillStyle=on?'white':'black';ctx.fillRect(x,y,w,h);
  };
  r(0,0,128,128,false);
  for(const [xx,yy,k] of [[18,28,3],[29,76,2],[90,19,2],[107,61,4],[105,85,1],[12,56,1],[41,13,1],[74,12,1],[17,89,1],[115,35,1],[33,41,1],[94,80,2]]){
    let size=k+(Math.sin(now*.003+xx)>0?1:0);
    r(xx-size,yy-1,size*2+2,2);r(xx-1,yy-size,2,size*2+2);
    if(size>=4)r(xx-2,yy-2,4,4);
  }
  const t=Math.round(Math.sin(now*.003)*2);
  ctx.save();ctx.translate(0,t);
  r(37,56,54,32);r(34,45,60,12);
  r(37,57,54,3,false);
  r(56,45,16,43,false);r(60,45,8,43);
  r(37,83,54,2,false);r(37,83,3,3);r(88,83,3,3);
  for(let side=0;side<2;side++){
    ctx.save();
    if(side){ctx.translate(128,0);ctx.scale(-1,1);}
    ctx.translate(0,opening?-4:0);
    r(42,32,5,8);r(46,28,10,5);r(54,31,5,5);r(58,35,4,8);
    r(46,39,15,4);r(61,37,4,6);
    r(41,63,2,8,false);r(41,74,2,2,false);
    r(40,49,6,2,false);
    ctx.restore();
  }
  ctx.restore();
  const text='PRESS TO OPEN';
  [...text].forEach((ch,i)=>glyph[ch]?.forEach((row,j)=>{
    for(let b=0;b<5;b++)if(row&(16>>b))r(19+i*7+b,102+j,1,1);
  }));
  if(Math.sin(now*.004)>.2) {r(60,114,8,1);r(62,115,4,1);r(63,116,2,1);}
}
function center(){
  held.clear(); tx=ty=0;firstPour=0;
  if(drag){drag.ox=drag.lastX;drag.oy=drag.lastY;drag.x=drag.y=0;}
}
function start(){
  if(playing)return;
  playing=true;
  stage.classList.add('started');$('tools').hidden=false;
}
function focusGame(){
  play.focus({preventScroll:true});
  if(stage.getBoundingClientRect().top<-10)stage.scrollIntoView({block:'start'});
}
function launch(i){
  if(!sim)return;
  enableSound();note(0);start();center();
  clearTimeout(holdTimer);
  x=y=0;down=opening=false;owner=finger=drag=null;play.classList.remove('grab');
  if(i<0)sim.sim_menu();else sim.sim_launch(i);
  shown='';focusGame();status();
}
function press(on,source){
  if(!sim || on===down || paused || (!on && source!==owner))return;
  owner=on?source:null;
  const time=performance.now();
  if(on){
    enableSound();focusGame();
    downAt=elapsed;pressedUntil=time+112;
    if(!playing){opening=true;note(660,100,sim.sim_sound());}
  }else if(opening){
    opening=false;
    start();
    if(elapsed-downAt<700){
      // Consume this one tap at the wrapping screen.
      down=false;sim.sim_launch(0);firstPour=elapsed+740;
      note(988,135,sim.sim_sound());status();return;
    }
  }
  down=on;
  sim.sim_frame(Math.floor(elapsed),x,y,+down);
  if(playing)status();
}
let lastPresent=-1;
function animate(now){
  if(!sim)return;
  const dt=Math.max(0,Math.min(48,now-last));last=now;
  if(!paused&&!document.hidden&&!offstage){
    elapsed+=dt;
    if(held.size){
      for(const k of held){tx+=keyMap[k][0]*dt*.0017;ty+=keyMap[k][1]*dt*.0017;}
      tx=Math.min(.86,Math.max(-.86,tx));ty=Math.min(.86,Math.max(-.86,ty));
    }
    const power=Math.max(1,Math.hypot(tx,ty)/.92);
    const k=1-Math.exp(-dt/38);
    x+=(tx/power-x)*k;
    const pour=firstPour>elapsed?.27*Math.sin((firstPour-elapsed)*Math.PI/740):0;
    y+=((ty+pour)/power-y)*k;
    plunger+=((down||now<pressedUntil?1:0)-plunger)*(1-Math.exp(-dt/24));
    if(opening&&elapsed-downAt>=700)start();
    if(playing||opening)sim.sim_frame(Math.floor(elapsed),x,y,+down);
    let changed=false;
    if(playing){status();changed=display();}
    else if(lastPresent<0 || (!reduce.matches&&elapsed-lastPresent>67) || opening){
      lastPresent=elapsed;present(reduce.matches?0:elapsed);changed=true;
    }
    device.draw(x,y,plunger,playing?[.28,.46,.69,.95,1.08][sim.sim_light()]:1,changed);
  }
  frameId=requestAnimationFrame(animate);
}
function origin(e){
  return {id:e.pointerId,ox:e.clientX,oy:e.clientY,lastX:e.clientX,lastY:e.clientY,x:tx,y:ty};
}
function tilt(e){
  const dx=e.clientX-drag.ox,dy=e.clientY-drag.oy;
  const travel=Math.max(105,Math.min(226,play.clientWidth*.31,play.clientHeight*.32));
  tx=Math.min(.95,Math.max(-.95,drag.x+dx/travel*.7));
  ty=Math.min(.95,Math.max(-.95,drag.y+dy/travel*.7));
  drag.lastX=e.clientX;drag.lastY=e.clientY;
  if(Math.hypot(dx,dy)>3){start();firstPour=0;}
}
stage.addEventListener('contextmenu',e=>e.preventDefault());
play.addEventListener('mousedown',e=>{
  if(!sim)return;
  e.preventDefault();focusGame();enableSound();
  if(e.button===2){
    drag=origin(e);drag.mouse=true;play.classList.add('grab');
  }else if(e.button===0)press(true,'mouse');
});
window.addEventListener('mousemove',e=>{
  if(owner==='mouse'&&!(e.buttons&1))press(false,'mouse');
  if(!drag?.mouse)return;
  if(e.buttons&2)tilt(e);
  else {drag=null;play.classList.remove('grab');}
});
window.addEventListener('mouseup',e=>{
  if(e.button===2&&drag?.mouse){drag=null;play.classList.remove('grab');}
  if(e.button===0)press(false,'mouse');
});
// A short finger tap is an action, a moving finger drives the sensor.
// The dedicated Press key leaves one finger free to steer continuously.
let finger=null,holdTimer;
play.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'||!sim||finger)return;
  e.preventDefault();enableSound();focusGame();
  if(e.isTrusted)play.setPointerCapture(e.pointerId);
  finger=origin(e);
  holdTimer=setTimeout(()=>{if(finger&&!drag)press(true,finger);},170);
});
play.addEventListener('pointermove',e=>{
  if(!finger||finger.id!==e.pointerId)return;
  if(!drag){
    if(owner===finger||Math.hypot(e.clientX-finger.ox,e.clientY-finger.oy)<6)return;
    clearTimeout(holdTimer);drag=finger;
  }
  tilt(e);
});
function endTouch(e){
  if(!finger||finger.id!==e.pointerId)return;
  clearTimeout(holdTimer);
  if(!drag){
    if(e.type!=='pointercancel')press(true,finger);
    press(false,finger);
  }
  finger=drag=null;
}
play.addEventListener('pointerup',endTouch);
play.addEventListener('pointercancel',endTouch);
$('buttonPad').addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();
  if(e.isTrusted)$('buttonPad').setPointerCapture(e.pointerId);
  press(true,e.pointerId);
});
for(const evt of ['pointerup','pointercancel'])$('buttonPad').addEventListener(evt,e=>press(false,e.pointerId));
$('buttonPad').onclick=e=>{if(!e.detail){press(true,'pad');press(false,'pad');}};
$('center').onclick=()=>{center();focusGame();};
function shake(){
  if(!sim||!playing||paused||offstage||$('shake').hidden)return;
  enableSound();firstPour=0;focusGame();
  sim.sim_shake();
  if(!reduce.matches)$('device').animate?.([
    {transform:'translateX(0)'},
    {transform:'translateX(-2.3%) rotate(-1.6deg)'},
    {transform:'translateX(1.6%) rotate(1deg)'},
    {transform:'translateX(-.8%)'},
    {transform:'translateX(0)'}
  ],{duration:190,easing:'ease-out'});
}
$('shake').onclick=shake;
$('menu').onclick=()=>launch(-1);
$('tryInk').onclick=()=>launch(2);
$('sound').onclick=()=>{
  if(!sim)return;
  enableSound();
  sim.sim_volume(volume?0:lastVolume);
  status();note(820,82,volume);focusGame();
};
function expanded(value){
  document.body.classList.toggle('expanded',value);
  $('expand').title=value?'Exit expanded view':'Expand game';
  $('expand').setAttribute('aria-label',$('expand').title);
  focusGame();
}
$('expand').onclick=()=>expanded(!document.body.classList.contains('expanded'));
window.addEventListener('keydown',e=>{
  if(!sim||paused||offstage||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'&&e.target.closest?.('button,a'))return;
  if(keyMap[e.code]){
    e.preventDefault();held.add(e.code);start();firstPour=0;enableSound();
  }else if(e.code==='Space'){e.preventDefault();if(!e.repeat)press(true,'key');}
  else if(e.code==='KeyR')center();
  else if(e.code==='KeyK'&&!e.repeat)shake();
  else if(e.code==='KeyM'&&!e.repeat)launch(-1);
  else if(e.code==='Escape')expanded(false);
});
window.addEventListener('keyup',e=>{
  if(e.code==='Space')press(false,'key');
  if(held.delete(e.code)){
    if(![...held].some(k=>keyMap[k][0]))tx=0;
    if(![...held].some(k=>keyMap[k][1]))ty=0;
  }
});
function cancelInputs(){
  clearTimeout(holdTimer);finger=drag=null;if(held.size)center();
  play.classList.remove('grab');
  if(down)press(false,owner);note(0);
}
window.addEventListener('blur',cancelInputs);
new IntersectionObserver(([entry])=>{
  offstage=!entry.isIntersecting;
  if(offstage)cancelInputs();
}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelInputs();last=performance.now();});
const controls=$('controls');
$('help').onclick=()=>{cancelInputs();paused=true;controls.showModal();};
controls.addEventListener('close',()=>{paused=false;last=performance.now();});
controls.addEventListener('click',e=>{
  const r=controls.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)controls.close();
});
async function asset(name){
  if(window.thimbleFiles){
    const bytes=atob(window.thimbleFiles[name]);
    return Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer;
  }
  const response=await fetch('assets/'+name);
  if(!response.ok)throw new Error(name+' ('+response.status+')');
  return response.arrayBuffer();
}
function flat(){
  device=flatDevice($('device'),oled);
  $('flat').hidden=false;
}
function installCase(mesh){
  try{
    device=makeDevice($('device'),mesh,oled,flat);
    $('flat').hidden=true;
    lit=null;lastPresent=-1;
  }catch(error){console.warn('Using the flat case',String(error));flat();}
}
$('restoreCase').onclick=async()=>{
  $('restoreCase').disabled=true;
  installCase(await asset('case.mesh').catch(()=>null));
  $('restoreCase').disabled=false;
  if($('flat').hidden)focusGame();
  else $('restoreCase').textContent='retry 3D again when available';
};
async function boot(){
  $('loading').hidden=false;$('issue').hidden=true;
  cancelAnimationFrame(frameId);
  try{
    const [game,mesh]=await Promise.all([
      asset('arcade.wasm').then(bytes=>WebAssembly.instantiate(bytes,{
        env:{sim_note:note},wasi_snapshot_preview1:{poll_oneoff:()=>52}
      })),asset('case.mesh').catch(()=>null)
    ]);
    sim=game.instance.exports;sim._initialize();restore();sim.sim_init();
    revision=sim.sim_revision();
    installCase(mesh);
    $('loading').hidden=true;
    stage.classList.add('ready');status();last=performance.now();animate(last);
  }catch(error){
    sim=null;console.error(error);$('loading').hidden=true;$('issue').hidden=false;
    $('reason').textContent=!window.WebAssembly?'Open this page in a browser with WebAssembly enabled to run the games.':
      location.protocol==='file:'&&!window.thimbleFiles?'This copy needs the game files. Open the standalone Thimble.html instead.':
      window.thimbleFiles?'This copy of Thimble could not load its games. Reopen Thimble.html or download a fresh copy.':
      'The games couldn’t load. Check your connection and select Try again. If the problem continues, reload the page.';
  }
}
$('retry').onclick=boot;
boot();
