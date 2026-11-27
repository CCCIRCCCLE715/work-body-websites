import * as THREE from './three.module.js';
import {createLookRig} from './look-rig.js';
const params=new URLSearchParams(location.search),isBefore=params.get('version')==='before';
const hero=document.querySelector('.hero'),canvas=document.querySelector('.scene'),button=document.querySelector('.tracking');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.05,30);
camera.position.set(0,.625,1.8);camera.lookAt(0,.625,0);
scene.add(new THREE.HemisphereLight(0xbad8ff,0x4e302b,1.4));
for(const [color,intensity,position] of [[0xffe3c9,2.8,[-2,3,4]],[0x85b9ff,1.4,[2,1.5,2]],[0xffa252,3.4,[-2,1,-1]]]){
 const light=new THREE.DirectionalLight(color,intensity);light.position.set(...position);scene.add(light);
}
const [meta,binary,eyeAssets,texture]=await Promise.all([
 fetch('assets/avatar/avatar.json').then(r=>r.json()),fetch('assets/avatar/avatar.bin').then(r=>r.arrayBuffer()),
 fetch('assets/quad-assets.json').then(r=>r.json()),new THREE.TextureLoader().loadAsync('assets/avatar/basecolor.jpg')
]);
texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const material=new THREE.MeshStandardMaterial({map:texture,roughness:.57,metalness:.04});
function geometry(data){
 const g=new THREE.BufferGeometry();
 for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
  const a=data[name];g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(binary,a.offset,a.count),size));
 }
 const a=data.index;g.setIndex(new THREE.BufferAttribute(new Uint32Array(binary,a.offset,a.count),1));return g;
}
const body=new THREE.Mesh(geometry(meta.meshes.Spacesuit),material);body.name='Spacesuit';scene.add(body);
const headMesh=new THREE.SkinnedMesh(geometry(meta.meshes.HeadAndNeck),material);headMesh.name='HeadAndNeck';
const count=headMesh.geometry.attributes.position.count,skinIndex=new Uint16Array(count*4),skinWeight=new Float32Array(count*4);
const descriptor=meta.meshes.HeadAndNeck.headWeight,weights=new Float32Array(binary,descriptor.offset,descriptor.count);
for(let i=0;i<count;i++){skinIndex[i*4+1]=1;skinWeight[i*4]=1-weights[i];skinWeight[i*4+1]=weights[i];}
headMesh.geometry.setAttribute('skinIndex',new THREE.BufferAttribute(skinIndex,4));headMesh.geometry.setAttribute('skinWeight',new THREE.BufferAttribute(skinWeight,4));
const root=new THREE.Bone(),head=new THREE.Bone();root.name='Root';head.name='Head';head.position.fromArray(meta.pivot);root.add(head);headMesh.add(root);scene.add(headMesh);
scene.updateMatrixWorld(true);headMesh.bind(new THREE.Skeleton([root,head]));headMesh.frustumCulled=false;
const eg=new THREE.BufferGeometry(),source=eyeAssets.eye;
eg.setAttribute('position',new THREE.Float32BufferAttribute(source.positions.flat().map(v=>v/.14*meta.radius),3));
eg.setAttribute('normal',new THREE.Float32BufferAttribute(source.normals.flat(),3));eg.setIndex(source.quads.flatMap(f=>[f[0],f[1],f[2],f[0],f[2],f[3]]));
const eyeMaterial=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.17,metalness:0,clearcoat:1,clearcoatRoughness:.06});
eyeMaterial.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 eyeDirection;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n eyeDirection=normal;');
 shader.fragmentShader='varying vec3 eyeDirection;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 e=normalize(eyeDirection);float r=length(e.xy);float front=step(0.0,e.z);
 float iris=(1.0-smoothstep(.385,.405,r))*front;float pupil=1.0-smoothstep(.172,.19,r);
 float fibers=.5+.5*sin(atan(e.y,e.x)*76.0+sin(r*140.0)*1.2);
 vec3 brown=mix(vec3(.10,.033,.009),vec3(.24,.105,.034),fibers*.45);
 brown=mix(brown,vec3(.018,.009,.004),smoothstep(.34,.39,r));
 brown=mix(brown,vec3(.0015,.002,.003),pupil);
 diffuseColor.rgb=mix(vec3(.91,.93,.91),brown,iris);`);
};
const eyes=meta.eyes.map((center,i)=>{
 const eye=new THREE.Mesh(eg,eyeMaterial);eye.name=i?'Eye_R':'Eye_L';eye.position.fromArray(center).sub(head.position);head.add(eye);return eye;
});
const newMeshes=[],eyeShaders=[];
if(!isBefore){
 const source=await fetch('assets/oval-head.json').then(r=>r.json());
 headMesh.material=material.clone();headMesh.material.visible=false;
 eyes.forEach(e=>e.visible=false);
 const eyeCenters=[[-.05113,.51024,.122],[.06545,.51604,.129]];
 meta.eyes=eyeCenters;eyes.forEach((eye,i)=>eye.position.fromArray(eyeCenters[i]).sub(head.position));
 const palette={skin:0xd79a79,hair:0x12100f,glasses:0x090b10,eye:0xf8f5eb};
 for(const part of source.parts){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(part.positions.flat(),3));g.setIndex(part.index);g.computeVertexNormals();
  const n=part.positions.length,si=new Uint16Array(n*4),sw=new Float32Array(n*4);
  part.positions.forEach((v,i)=>{const t=THREE.MathUtils.clamp((v[1]-.285)/.05,0,1),w=t*t*(3-2*t);si[i*4+1]=1;sw[i*4]=1-w;sw[i*4+1]=w;});
  g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
  const m=new THREE.MeshStandardMaterial({color:palette[part.kind],roughness:part.kind==='glasses'?.24:part.kind==='eye'?.23:.49,metalness:part.kind==='glasses'?.12:0});
  if(part.kind==='skin'){
   m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 restPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPosition=position;');
    shader.fragmentShader='varying vec3 restPosition;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=(restPosition-vec3(.01383,.175,.002))/.58;
      float lip=exp(-pow((p.x-.005)/.085,4.0)-pow((p.y-.411)/.022,2.0))*smoothstep(.20,.24,p.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.23,.19),lip*.55);
`);
   };
  }
  if(part.kind==='eye'){
   const eyeIndex=part.sourceBounds[0][0]<0?0:1;
   const center=new THREE.Vector2(eyeIndex===0?-.112:.089,eyeIndex===0?.578:.588).multiplyScalar(.58);center.x+=.01383;center.y+=.175;
   const gaze={value:new THREE.Vector2()};eyeShaders.push({gaze,index:eyeIndex});
   m.onBeforeCompile=shader=>{
    shader.uniforms.gaze=gaze;shader.uniforms.irisCenter={value:center};
    shader.vertexShader='varying vec3 restPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPosition=position;');
    shader.fragmentShader='varying vec3 restPosition;uniform vec2 gaze;uniform vec2 irisCenter;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 p=restPosition.xy-irisCenter-gaze;float r=length(p)/.015;
     float iris=1.0-smoothstep(.94,1.0,r),pupil=1.0-smoothstep(.43,.48,r);
     float fibers=.5+.5*sin(atan(p.y,p.x)*66.0+sin(r*70.0));
     vec3 brown=mix(vec3(.10,.028,.007),vec3(.27,.115,.028),fibers*.55);
     brown=mix(brown,vec3(.018,.009,.004),smoothstep(.80,.96,r));
     brown=mix(brown,vec3(.002,.003,.004),pupil);
     diffuseColor.rgb=mix(vec3(.94,.94,.90),brown,iris);
     float glint=1.0-smoothstep(.0012,.0025,length(p-vec2(-.004,.005)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),glint*.95);`);
   };
  }
  const mesh=new THREE.SkinnedMesh(g,m);mesh.name=`Oval_${part.rank}_${part.kind}`;scene.add(mesh);mesh.bind(headMesh.skeleton);mesh.frustumCulled=false;newMeshes.push(mesh);
 }
}
const rig=createLookRig(head,eyes),reduce=matchMedia('(prefers-reduced-motion: reduce)');let active=!reduce.matches;
function label(){button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?'暂停视线跟随':'开启视线跟随');button.querySelector('span').textContent=active?'MOVE TO EXPLORE':'点击开启视线跟随';}
rig.setEnabled(active);label();button.addEventListener('click',()=>{active=!active;rig.setEnabled(active);label();});
reduce.addEventListener('change',()=>{active=!reduce.matches;rig.setEnabled(active);label();});
const anchor=new THREE.Vector3().fromArray(meta.eyes[0]).add(new THREE.Vector3().fromArray(meta.eyes[1])).multiplyScalar(.5);
const raycaster=new THREE.Raycaster(),plane=new THREE.Plane(),cursor=new THREE.Vector2(),normal=new THREE.Vector3(),point=new THREE.Vector3(),planePoint=new THREE.Vector3();
function follow(event){
 if(!active)return;
 const r=canvas.getBoundingClientRect(),a=anchor.clone().project(camera);
 cursor.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
 const dx=cursor.x-a.x,dy=a.y-cursor.y;
 const projectedEyes=meta.eyes.map(p=>new THREE.Vector3().fromArray(p).project(camera));
 const nearRadius=Math.abs(projectedEyes[1].x-projectedEyes[0].x)*r.width*.35;
 const distance=Math.hypot(dx*r.width/2,dy*r.height/2)/nearRadius;
 const depth=.08+.37*(1-Math.exp(-distance*distance));
 camera.getWorldDirection(normal);planePoint.copy(anchor).addScaledVector(normal,-depth);plane.setFromNormalAndCoplanarPoint(normal,planePoint);
 raycaster.setFromCamera(cursor,camera);raycaster.ray.intersectPlane(plane,point);
 rig.target(dx/(dx<0?1+a.x:1-a.x),dy/(dy<0?1-a.y:1+a.y),point);
}
window.follow=follow;
window.addEventListener('message',e=>{if(e.origin!==location.origin)return;const d=e.data;if(d.type==='gaze')follow({clientX:d.x*innerWidth,clientY:d.y*innerHeight});if(d.type==='neutral')rig.reset();if(d.type==='tracking'){active=d.value;rig.setEnabled(active);label();}if(d.type==='clay'){const clay=new THREE.MeshStandardMaterial({color:0xb4b8c5,roughness:.7});for(const mesh of [body,...(isBefore?[headMesh,...eyes]:newMeshes)]){mesh.userData.originalMaterial??=mesh.material;mesh.material=d.value?clay:mesh.userData.originalMaterial;}}});
window.addEventListener('pointermove',follow);window.addEventListener('pointerdown',follow);
window.addEventListener('blur',()=>rig.reset());document.addEventListener('pointerleave',()=>rig.reset());window.addEventListener('pointercancel',()=>rig.reset());window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')rig.reset();});
new ResizeObserver(()=>{
 const {width,height}=hero.getBoundingClientRect();renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.z=width<700?1.95:1.8;camera.updateProjectionMatrix();camera.updateMatrixWorld();rig.reset();
}).observe(hero);
// Static sky: no camera, page or background transform is driven by the pointer.
const stars=document.querySelector('.stars');let seed=42;
for(let i=0;i<95;i++){
 seed=(seed*1664525+1013904223)>>>0;const x=seed/4294967296*1440;seed=(seed*1664525+1013904223)>>>0;const y=seed/4294967296*670;
 const star=document.createElementNS('http://www.w3.org/2000/svg','circle');star.setAttribute('cx',x);star.setAttribute('cy',y);star.setAttribute('r',i%9===0?1:.5);star.setAttribute('fill',i%3?'#b7cbf6':'#ffe7cb');stars.append(star);
}
let last=0;
function tick(now){const dt=last?Math.min((now-last)/1000,.05):1/60;last=now;rig.update(dt);for(const e of eyeShaders){const state=rig.state.eyes[e.index];e.gaze.value.set(Math.sin(state.yaw)*.023,-Math.sin(state.pitch)*.027);}renderer.render(scene,camera);requestAnimationFrame(tick);}requestAnimationFrame(tick);
hero.dataset.ready='true';document.body.dataset.ready='true';
window.avatar={scene,camera,body,head,headMesh,eyes,rig,renderer,meta,newMeshes,isBefore,eyeShaders};
