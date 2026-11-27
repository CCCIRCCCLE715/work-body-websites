const stage=document.querySelector('#stickers');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const data=[['pagoda',0,19,-4,0],['apple',14,12,6,.08],['head',24,16,-8,0],['phone-new',36,17,8,.15],['pixel-heart',52,11,-12,.4],['camera',61,18,12,.65],['portrait',74,27,3,.28],['balloon-yellow',68,9,-8,.85]];
const labels={head:'黄白头像',portrait:'黄白',pagoda:'应县木塔',apple:'红苹果','phone-new':'蓝色电话','pixel-heart':'水晶像素爱心',camera:'摄像机','balloon-yellow':'黄色气球'};
const items=data.map(([name,x,w,a],index)=>{
 const el=document.createElement('button');el.className=`sticker ${name}`;el.setAttribute('aria-label',`${labels[name]}贴纸，拖动移动，点击弹起`);el.innerHTML=`<img src="assets/${name}.png" alt="" draggable="false">`;stage.append(el);
 return {el,name,x,w,a,delay:index*.24,y:0,v:0,rotation:0,dx:0,dy:0,drag:false,settled:false,landedAt:0};
});
const decorations=[...document.querySelectorAll('.spark')].map(el=>({el,a:el.classList.contains('s1')?-8:el.classList.contains('pink-heart')?13:0}));
let exitOrder=[],scrollDistance=0;
function updateScroll(){scrollDistance=Math.max(0,window.scrollY-document.querySelector('.stage').offsetTop);if(reduce.matches){items.forEach(o=>paint(o,performance.now()));paintDecorations(performance.now());}}
window.addEventListener('scroll',updateScroll,{passive:true});
function exitProgress(o){const raw=(scrollDistance/stage.clientHeight-o.exitRank*.025)/.32;const p=Math.max(0,Math.min(1,raw));return p*p*(3-2*p);}
function paintDecorations(t){decorations.forEach((o,i)=>{const p=exitProgress(o);o.el.style.transform=`translate3d(0,${reduce.matches?0:-p*stage.clientHeight*1.1}px,0) rotate(${o.a+(reduce.matches?0:Math.sin(t/1600+i)*1.2)}deg)`;o.el.style.opacity=reduce.matches?1-p:1;});}
let start=performance.now(),last=start,frame;
function layout(){items.forEach(o=>{o.el.style.width=(o.w*(stage.clientWidth<700?1.35:1))+'%';o.el.style.left=o.x+'%';o.base=o.name==='balloon-yellow'?stage.clientHeight*.17:0;});
 const left=stage.getBoundingClientRect().left;
 exitOrder=[...items.filter(o=>o.name!=='balloon-yellow'),...decorations].sort((a,b)=>{const x=o=>o.x===undefined?o.el.getBoundingClientRect().left-left:stage.clientWidth*(o.x+o.w/2)/100;return x(b)-x(a);});
 exitOrder.unshift(items.find(o=>o.name==='balloon-yellow'));exitOrder.forEach((o,i)=>o.exitRank=i);updateScroll();}

function revealTitle(){
 document.querySelectorAll('.letter-title .letter').forEach((el,index)=>{
  el.getAnimations().forEach(animation=>animation.cancel());
  el.style.opacity='1';
  if(reduce.matches)return;
  el.animate([{opacity:0,transform:'translateY(22px) rotate(-5deg) scale(.94)'},{opacity:1,transform:'translateY(0) rotate(0deg) scale(1)'}],{duration:420,delay:450+index*85,easing:'cubic-bezier(.23,1,.32,1)',fill:'both'});
 });
}
function restart(){revealTitle();cancelAnimationFrame(frame);start=performance.now()+(reduce.matches?0:450);last=performance.now();items.forEach(o=>{o.drag=false;o.el.style.zIndex='';o.y=reduce.matches?0:-stage.clientHeight*1.35;o.v=0;o.dx=0;o.dy=0;o.rotation=reduce.matches?0:o.a-25;o.settled=reduce.matches;o.landedAt=start;});frame=requestAnimationFrame(tick);}
function paint(o,t){
 const resting=o.settled&&!o.drag&&!reduce.matches;
 const age=Math.max(0,t-o.landedAt)/1000;
 const sway=resting?Math.sin(age*2.2)*1.6*Math.min(age*2,1):0;
 const bob=o.name==='balloon-yellow'&&resting?Math.sin(age*1.2)*7:0;
 const p=exitProgress(o),lift=reduce.matches?0:p*(stage.clientHeight+o.el.clientHeight);
 o.el.style.transform=`translate3d(${o.dx+sway}px,${o.y+o.dy-o.base+bob-lift}px,0) rotate(${o.a+o.rotation+sway}deg)`;
 o.el.style.opacity=reduce.matches?1-p:1;o.el.style.pointerEvents=p>.95?'none':'auto';
}
function tick(t){const dt=Math.min((t-last)/1000,.033);last=t;items.forEach(o=>{if(!o.drag&&!o.settled&&(t-start)/1000>o.delay){o.v+=2000*dt;o.y+=o.v*dt;o.rotation+=(0-o.rotation)*Math.min(1,dt*6);if(o.y>=0){o.y=0;o.v*=-.27;if(Math.abs(o.v)<35){o.v=0;o.rotation=0;o.settled=true;o.landedAt=t;}}}paint(o,t);});paintDecorations(t);if(!reduce.matches||items.some(o=>!o.settled))frame=requestAnimationFrame(tick);}
items.forEach(o=>{let originX,originY,initialX,initialY,moved;
 o.el.addEventListener('pointerdown',e=>{o.drag=true;o.settled=true;o.y=0;o.rotation=0;originX=e.clientX;originY=e.clientY;initialX=o.dx;initialY=o.dy;moved=false;o.el.setPointerCapture(e.pointerId);o.el.style.zIndex=20;});
 o.el.addEventListener('pointermove',e=>{if(!o.drag)return;const dx=e.clientX-originX,dy=e.clientY-originY;moved||=Math.abs(dx)+Math.abs(dy)>5;o.dx=Math.max(-o.x/100*stage.clientWidth,Math.min(stage.clientWidth*(1-(o.x+o.w)/100),initialX+dx));o.dy=Math.max(-stage.clientHeight+o.el.clientHeight+o.base,Math.min(o.base,initialY+dy));paint(o,performance.now());});
 function release(){if(!o.drag)return;o.drag=false;o.el.style.zIndex='';if(!moved&&!reduce.matches){o.y=-60;o.v=-240;o.settled=false;}}
 o.el.addEventListener('pointerup',release);o.el.addEventListener('pointercancel',release);
 o.el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();o.dx=0;o.dy=0;paint(o,performance.now());}});
});

new ResizeObserver(layout).observe(stage);reduce.addEventListener('change',restart);layout();restart();

// The editor and homepage share exactly the same print renderer.
const portraitImage=document.querySelector('.sticker.portrait img');
function renderPortraitPrint(){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
 const query=new URLSearchParams(location.search).get('dotSize');
 const saved=query??localStorage.getItem('huangbai-dot-size-v2');
 const value=Number(saved),spacing=saved!==null&&Number.isFinite(value)&&value>=4&&value<=24?value:10;
 createHalftoneRenderer(portraitImage)(canvas,spacing);
 portraitImage.after(canvas);portraitImage.parentElement.classList.add('printed');
}
if(portraitImage.complete&&portraitImage.naturalWidth)renderPortraitPrint();else portraitImage.addEventListener('load',renderPortraitPrint,{once:true});
