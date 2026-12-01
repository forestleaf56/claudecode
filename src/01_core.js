'use strict';
/* ============ CORE UTILITIES ============ */
const $=s=>document.querySelector(s);
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const chance=p=>Math.random()<p;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function RNG(seed){let s=(seed|0)||0x2f6b1a3;const f=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296};
 f.int=(a,b)=>a+Math.floor(f()*(b-a+1));f.pick=a=>a[Math.floor(f()*a.length)];f.range=(a,b)=>a+f()*(b-a);f.chance=p=>f()<p;for(let i=0;i<5;i++)f();return f}
function hashStr(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function h2(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,982451653)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}
function noise2(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 return lerp(lerp(h2(xi,yi,s),h2(xi+1,yi,s),u),lerp(h2(xi,yi+1,s),h2(xi+1,yi+1,s),u),v)}
function fbm(x,y,s,o=3){let t=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){t+=noise2(x*f,y*f,s+i*31)*a;n+=a;a*=.5;f*=2.03}return t/n}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`}
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
 if(k>=0){r+= (255-r)*k;g+=(255-g)*k;b+=(255-b)*k}else{r*=1+k;g*=1+k;b*=1+k}
 return '#'+((1<<24)|(Math.round(r)<<16)|(Math.round(g)<<8)|Math.round(b)).toString(16).slice(1)}
function mix(h1,h2c,t){const a=parseInt(h1.slice(1),16),b=parseInt(h2c.slice(1),16);
 const r=Math.round(lerp(a>>16,b>>16,t)),g=Math.round(lerp(a>>8&255,b>>8&255,t)),bl=Math.round(lerp(a&255,b&255,t));
 return '#'+((1<<24)|(r<<16)|(g<<8)|bl).toString(16).slice(1)}
function jit(hex,amt,r=Math.random){return shade(hex,(r()*2-1)*amt)}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
const isMobile=isTouch&&Math.min(screen.width,screen.height)<820;

/* ============ AUDIO: fully synthesized ============ */
const SND={ctx:null,vol:{master:.8,music:.5,sfx:.8},mood:null,next:0,step:0,bar:0,
 init(){if(this.ctx){this.resume();return}
  try{const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C()}catch(e){return}
  const c=this.ctx;this.master=c.createGain();this.master.connect(c.destination);
  this.comp=c.createDynamicsCompressor();this.comp.connect(this.master);
  this.musicG=c.createGain();this.sfxG=c.createGain();this.musicG.connect(this.comp);this.sfxG.connect(this.comp);
  this.rev=c.createConvolver();this.rev.buffer=this.ir(3.2);this.revG=c.createGain();this.revG.gain.value=.5;this.rev.connect(this.revG);this.revG.connect(this.comp);
  const len=c.sampleRate;this.nb=c.createBuffer(1,len,c.sampleRate);const d=this.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  this.applyVol();this.next=c.currentTime+.2;setInterval(()=>this.tick(),90)},
 resume(){if(this.ctx&&this.ctx.state!=='running')this.ctx.resume()},
 ir(sec){const c=this.ctx,len=Math.floor(c.sampleRate*sec),b=c.createBuffer(2,len,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}return b},
 applyVol(){if(!this.ctx)return;this.master.gain.value=this.vol.master;this.musicG.gain.value=this.vol.music*.55;this.sfxG.gain.value=this.vol.sfx*.7},
 env(g,t,a,peak,dur){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur)},
 o(type,f,t,dur,vol,dest,f2,att=.005,rev=0){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);this.env(g,t,att,vol,dur);o.connect(g);g.connect(dest||this.sfxG);if(rev){const s=c.createGain();s.gain.value=rev;g.connect(s);s.connect(this.rev)}
  o.start(t);o.stop(t+dur+.05)},
 n(t,dur,vol,ft='bandpass',f=1000,q=1,f2,dest,rev=0){const c=this.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;
  fl.type=ft;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;this.env(g,t,.004,vol,dur);
  s.connect(fl);fl.connect(g);g.connect(dest||this.sfxG);if(rev){const r=c.createGain();r.gain.value=rev;g.connect(r);r.connect(this.rev)}s.start(t,Math.random()*.5);s.stop(t+dur+.05)},
 play(name,vol=1){if(!this.ctx||this.ctx.state!=='running')return;const t=this.ctx.currentTime+.01,v=vol;
  switch(name){
  case 'swing':this.n(t,.16,.35*v,'bandpass',600,1.2,2400);break;
  case 'hit':this.n(t,.12,.6*v,'lowpass',1400,1,300);this.o('sine',140,t,.18,.5*v,null,55);break;
  case 'crit':this.n(t,.16,.7*v,'lowpass',2000,1,300);this.o('sine',120,t,.25,.6*v,null,45);this.o('square',1830,t,.3,.06*v,null,null,.002,.4);this.o('square',2410,t,.25,.04*v,null,null,.002,.4);break;
  case 'block':this.o('triangle',900,t,.12,.18*v,null,600);this.n(t,.06,.3*v,'highpass',3000);break;
  case 'miss':this.n(t,.2,.18*v,'bandpass',900,2,300);break;
  case 'arrow':this.n(t,.09,.3*v,'highpass',3000,1,6000);this.o('triangle',500,t,.06,.08*v,null,200);break;
  case 'cast':this.o('sine',300,t,.45,.16*v,null,900,.05,.6);this.o('triangle',450,t+.05,.4,.08*v,null,1300,.05,.6);break;
  case 'fire':this.n(t,.6,.45*v,'lowpass',2400,1,200,null,.3);this.o('sawtooth',90,t,.4,.1*v,null,40);break;
  case 'frost':for(let i=0;i<4;i++)this.o('sine',1800+i*420+Math.random()*200,t+i*.04,.35,.07*v,null,null,.002,.8);this.n(t,.3,.2*v,'highpass',5000);break;
  case 'shock':this.n(t,.25,.4*v,'bandpass',3000,4,800);this.o('square',220,t,.15,.08*v,null,880);break;
  case 'shadow':this.o('sawtooth',110,t,.7,.16*v,null,55,.05,.5);this.o('sawtooth',113,t,.7,.12*v,null,57,.05,.5);break;
  case 'nature':this.n(t,.4,.25*v,'bandpass',500,.8,1800);this.o('triangle',330,t,.3,.08*v,null,500,.02,.5);break;
  case 'heal':[0,4,7,12].forEach((s,i)=>this.o('sine',523*Math.pow(2,s/12),t+i*.07,.8,.09*v,null,null,.02,.9));break;
  case 'buff':[0,7,12].forEach((s,i)=>this.o('triangle',392*Math.pow(2,s/12),t+i*.06,.5,.07*v,null,null,.01,.7));break;
  case 'ui':this.o('triangle',880,t,.06,.08*v,null,660);break;
  case 'open':this.n(t,.35,.3*v,'bandpass',320,3,180);this.o('triangle',140,t,.2,.12*v,null,90);break;
  case 'coin':this.o('triangle',1250,t,.12,.12*v);this.o('triangle',1680,t+.07,.2,.12*v);break;
  case 'level':[0,4,7,12,16,19,24].forEach((s,i)=>this.o('triangle',392*Math.pow(2,s/12),t+i*.08,.9,.09*v,null,null,.01,.9));break;
  case 'quest':[0,7,12].forEach((s,i)=>{this.o('sawtooth',196*Math.pow(2,s/12),t,1.4,.05*v,null,null,.12,.6)});this.o('triangle',784,t+.2,1,.07*v,null,null,.02,.8);break;
  case 'death':this.n(t,.7,.35*v,'lowpass',900,1,120);this.o('sine',160,t,.6,.2*v,null,40);break;
  case 'echo':[0,3,7,10,14].forEach((s,i)=>this.o('sine',659*Math.pow(2,s/12),t+i*.13,2.2,.07*v,null,null,.05,1.3));break;
  case 'step':this.n(t,.05,.06*v,'lowpass',500);break;
  case 'summon':this.o('sawtooth',70,t,1,.15*v,null,140,.2,.6);this.n(t,1,.2*v,'bandpass',200,2,900,null,.4);break;
  case 'boom':this.n(t,.9,.7*v,'lowpass',800,1,60,null,.3);this.o('sine',80,t,.8,.5*v,null,30);break;
  }},
 /* music */
 moods:{
  title:{root:50,sc:[0,2,3,5,7,8,10],bpm:52,ch:[0,5,2,6],harp:.55,pad:.12,bass:.1,dr:0},
  village:{root:55,sc:[0,2,4,5,7,9,10],bpm:66,ch:[0,3,4,0,5,3,4,4],harp:.7,pad:.09,bass:.1,dr:0},
  forest:{root:52,sc:[0,2,3,5,7,9,10],bpm:58,ch:[0,6,5,6],harp:.5,pad:.11,bass:.08,dr:0},
  dungeon:{root:45,sc:[0,1,3,5,7,8,10],bpm:48,ch:[0,1,5,0],harp:.3,pad:.13,bass:.12,dr:0},
  mine:{root:47,sc:[0,2,3,5,7,8,11],bpm:54,ch:[0,5,3,4],harp:.35,pad:.12,bass:.12,dr:.2},
  deep:{root:44,sc:[0,1,4,5,7,8,10],bpm:44,ch:[0,1,6,0],harp:.4,pad:.15,bass:.1,dr:0},
  camp:{root:57,sc:[0,2,4,7,9],bpm:60,ch:[0,3,4,0],harp:.8,pad:.08,bass:.06,dr:0},
  combat:{root:50,sc:[0,2,3,5,7,8,10],bpm:112,ch:[0,5,6,4],harp:.45,pad:.1,bass:.16,dr:1},
  boss:{root:46,sc:[0,1,3,5,6,8,10],bpm:120,ch:[0,1,5,6],harp:.5,pad:.12,bass:.18,dr:1.2},
  ending:{root:53,sc:[0,2,4,5,7,9,11],bpm:56,ch:[0,5,3,4],harp:.6,pad:.11,bass:.07,dr:0}},
 setMood(m){if(this.mood===m)return;this.mood=m;this.mel=7},
 midi(m){return 440*Math.pow(2,(m-69)/12)},
 deg(md,i){const L=md.sc.length,o=Math.floor(i/L);return md.root+md.sc[((i%L)+L)%L]+12*o},
 tick(){if(!this.ctx||this.ctx.state!=='running'||!this.mood)return;const c=this.ctx;
  while(this.next<c.currentTime+.35){const md=this.moods[this.mood];const spb=60/md.bpm/2;const t=this.next;const s=this.step%8;
   const chd=md.ch[this.bar%md.ch.length];
   if(s===0){ // pad chord
    [0,2,4].forEach((k,i)=>{const f=this.midi(this.deg(md,chd+k)-(i?0:12));this.pad(f,t,spb*8.2,md.pad)});
    if(md.bass)this.o('triangle',this.midi(this.deg(md,chd)-24),t,spb*3.5,md.bass,this.musicG,null,.02,.1)}
   if(md.bass&&s===4)this.o('triangle',this.midi(this.deg(md,chd+(Math.random()<.5?4:0))-24),t,spb*3,md.bass*.8,this.musicG,null,.02,.1);
   if(Math.random()<md.harp*(s%2?.55:1)){this.mel+=pick([-2,-1,-1,0,1,1,2,3,-3]);this.mel=clamp(this.mel,3,15);
    if(s===0)this.mel=chd+7;const f=this.midi(this.deg(md,this.mel));this.harp(f,t,.09)}
   if(md.dr){if(s===0||s===4||(s===6&&Math.random()<.5)){this.o('sine',90,t,.3,.35*md.dr,this.musicG,38,.003);this.n(t,.08,.06*md.dr,'lowpass',300,1,null,this.musicG)}
    if(s===2||s===6)this.n(t,.12,.07*md.dr,'bandpass',1800,1,null,this.musicG,.2);
    if(Math.random()<.3)this.n(t,.03,.04*md.dr,'highpass',7000,1,null,this.musicG)}
   this.next+=spb;this.step++;if(this.step%8===0)this.bar++}},
 pad(f,t,dur,vol){const c=this.ctx,g=c.createGain(),fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=700+Math.random()*300;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.35);g.gain.linearRampToValueAtTime(.0001,t+dur);
  [-6,6].forEach(dt=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+dur+.1)});
  fl.connect(g);g.connect(this.musicG);const s=c.createGain();s.gain.value=.6;g.connect(s);s.connect(this.rev)},
 harp(f,t,vol){this.o('triangle',f,t,1.6,vol,this.musicG,null,.004,.7);this.o('sine',f*2,t,.7,vol*.35,this.musicG,null,.002,.6)}
};
