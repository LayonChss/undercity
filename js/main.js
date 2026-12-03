import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const mount=document.getElementById('scene');
const labelLayer=document.getElementById('label-layer');
const scene=new THREE.Scene();

const DAY_BG=new THREE.Color(0x9ec9e6);
const DUSK_BG=new THREE.Color(0x52527a);
const NIGHT_BG=new THREE.Color(0x141722);
const RAIN_DAY_BG=new THREE.Color(0x738d9e);
const RAIN_NIGHT_BG=new THREE.Color(0x10141f);
const _baseCol=new THREE.Color();
const _rainCol=new THREE.Color();
const _bgCol=new THREE.Color();
const _upAxis=new THREE.Vector3(0,1,0);
scene.background=DAY_BG.clone();

const camera=new THREE.PerspectiveCamera(33,innerWidth/innerHeight,1,1600);
camera.position.set(96,156,96);

const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.06;
mount.appendChild(renderer.domElement);

const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,0,0);
controls.enableRotate=false;
controls.enableDamping=true;
controls.dampingFactor=0.11;
controls.panSpeed=1.15;
controls.zoomSpeed=1.1;
controls.screenSpacePanning=true;
controls.minDistance=45;

let isPanning=false;
controls.addEventListener('start',()=>{
 isPanning=true;
 clearHoverPeek();
});
controls.addEventListener('end',()=>{
 isPanning=false;
});

function applyZoomLimits(){
 controls.maxDistance=innerWidth<=760?490:470;
 if(camera.position.distanceTo(controls.target)>controls.maxDistance){
  const dir=new THREE.Vector3().subVectors(camera.position,controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir,controls.maxDistance);
 }
}
applyZoomLimits();

controls.maxPolarAngle=Math.PI*.43;
controls.mouseButtons.LEFT=THREE.MOUSE.PAN;
controls.mouseButtons.RIGHT=THREE.MOUSE.PAN;
controls.touches.ONE=THREE.TOUCH.PAN;
controls.touches.TWO=THREE.TOUCH.DOLLY_PAN;

const hemiLight=new THREE.HemisphereLight(0xdceeff,0x33444d,1.25);
scene.add(hemiLight);

const sun=new THREE.DirectionalLight(0xffdfb0,3.5);
sun.position.set(-92,135,70);
sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);
sun.shadow.camera.left=-176;
sun.shadow.camera.right=176;
sun.shadow.camera.top=176;
sun.shadow.camera.bottom=-176;
sun.shadow.camera.near=20;
sun.shadow.camera.far=380;
sun.shadow.bias=-0.00025;
sun.shadow.normalBias=0.025;
scene.add(sun);

const fillLight=new THREE.DirectionalLight(0x8ec5f0,0.58);
fillLight.position.set(96,76,-84);
scene.add(fillLight);

function makeNoiseTexture(baseHex,varAmount,repeat,rough=false){
 const c=document.createElement('canvas');
 c.width=128;c.height=128;
 const ctx=c.getContext('2d');
 const base=new THREE.Color(baseHex);
 ctx.fillStyle=`rgb(${base.r*255|0},${base.g*255|0},${base.b*255|0})`;
 ctx.fillRect(0,0,128,128);
 for(let i=0;i<2200;i++){
  const x=Math.random()*128,y=Math.random()*128;
  const delta=(Math.random()-.5)*varAmount;
  ctx.fillStyle=delta>0?`rgba(255,255,255,${delta})`:`rgba(0,0,0,${-delta})`;
  ctx.fillRect(x,y,rough?2:1.5,rough?2:1.5);
 }
 const tex=new THREE.CanvasTexture(c);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.repeat.set(repeat,repeat);
 tex.colorSpace=THREE.SRGBColorSpace;
 return tex;
}

function makeBrickTexture(baseHex,mortarHex,repeatX=3,repeatY=3){
 const c=document.createElement('canvas');
 c.width=128;c.height=128;
 const ctx=c.getContext('2d');
 ctx.fillStyle=mortarHex;
 ctx.fillRect(0,0,128,128);
 const rows=8,cols=4;
 const bh=128/rows,bw=128/cols;
 const base=new THREE.Color(baseHex);
 for(let r=0;r<rows;r++){
  const offset=(r%2)*(bw*0.5);
  for(let col=-1;col<=cols;col++){
   const shade=0.90+Math.random()*0.20;
   ctx.fillStyle=`rgb(${Math.min(255,(base.r*255*shade)|0)},${Math.min(255,(base.g*255*shade)|0)},${Math.min(255,(base.b*255*shade)|0)})`;
   ctx.fillRect(col*bw+offset+1.2,r*bh+1.2,bw-2.4,bh-2.4);
  }
 }
 const tex=new THREE.CanvasTexture(c);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.repeat.set(repeatX,repeatY);
 tex.colorSpace=THREE.SRGBColorSpace;
 return tex;
}

function makeSoftShadowTex(){
 const c=document.createElement('canvas');
 c.width=64;c.height=64;
 const ctx=c.getContext('2d');
 const g=ctx.createRadialGradient(32,32,4,32,32,30);
 g.addColorStop(0,'rgba(10,18,16,0.50)');
 g.addColorStop(0.58,'rgba(10,18,16,0.18)');
 g.addColorStop(1,'rgba(10,18,16,0)');
 ctx.fillStyle=g;
 ctx.fillRect(0,0,64,64);
 return new THREE.CanvasTexture(c);
}

function makeSubtleHaloTex(){
 const c=document.createElement('canvas');
 c.width=64;c.height=64;
 const ctx=c.getContext('2d');
 const g=ctx.createRadialGradient(32,32,2,32,32,30);
 g.addColorStop(0,'rgba(255,212,102,0.42)');
 g.addColorStop(0.5,'rgba(255,192,72,0.14)');
 g.addColorStop(1,'rgba(255,180,55,0)');
 ctx.fillStyle=g;
 ctx.fillRect(0,0,64,64);
 return new THREE.CanvasTexture(c);
}

function makeHeadlightHaloTex(){
 const c=document.createElement('canvas');
 c.width=64;c.height=64;
 const ctx=c.getContext('2d');
 const g=ctx.createRadialGradient(32,32,2,32,32,30);
 g.addColorStop(0,'rgba(255,236,165,0.40)');
 g.addColorStop(0.5,'rgba(255,215,120,0.12)');
 g.addColorStop(1,'rgba(255,200,90,0)');
 ctx.fillStyle=g;
 ctx.fillRect(0,0,64,64);
 return new THREE.CanvasTexture(c);
}

const mat=(c,r=.86,m=0,mapTex=null,emissiveHex=0x000000,emissiveInt=0)=>new THREE.MeshStandardMaterial({
 color:c,
 roughness:r,
 metalness:m,
 map:mapTex,
 emissive:emissiveHex,
 emissiveIntensity:emissiveInt
});

const asphaltTex=makeNoiseTexture(0xffffff,0.18,32,true);
const grassTex=makeNoiseTexture(0xffffff,0.20,24,false);
const dirtTex=makeNoiseTexture(0xffffff,0.24,22,true);
const concreteTex=makeNoiseTexture(0xffffff,0.12,12,true);
const brickTex=makeBrickTexture('#ffffff','#6d655e',3,3);
const aoShadowTex=makeSoftShadowTex();
const haloTex=makeSubtleHaloTex();
const headlightHaloTex=makeHeadlightHaloTex();

const groundMat=mat(0x4b7a3c,0.92,0,grassTex);
const dirtUpperMat=mat(0x7c5436,0.95,0,dirtTex);
const dirtLowerMat=mat(0x5a3b24,0.96,0,dirtTex);

const blockPlazaMat=mat(0x8e9599,0.90,0.02,concreteTex);
const roadMat=mat(0x232a2f,0.82,0.08,asphaltTex);
const sidewalkMat=mat(0xa4aaaE,0.87,0.02,concreteTex);
const plazaStoneMat=mat(0xc8cecf,0.82,0.03,concreteTex);
const plazaTrimMat=mat(0x8a9398,0.85,0.04,concreteTex);
const curbMat=mat(0x787e82,0.90);
const lineMat=mat(0xfaf3dc,0.65);
const crosswalkMat=mat(0xf5f2e6,0.70);
const grassMat=mat(0x48853a,0.88,0,grassTex);
const grassBrightMat=mat(0x5da343,0.85,0,grassTex);
const medianGrassMat=mat(0x478239,0.88);
const rockMat=mat(0x7d858a,0.92,0.04,concreteTex);

const waterMat=new THREE.MeshStandardMaterial({
 color:0x0ea5e9,emissive:0x0284c7,emissiveIntensity:0.30,roughness:0.08,metalness:0.28
});
const foamMat=new THREE.MeshStandardMaterial({
 color:0xe0f2fe,emissive:0x7dd3fc,emissiveIntensity:0.35,roughness:0.2
});
const baseMat=mat(0x7c8287,0.89,0.03,concreteTex);

const buildingMats=[
 mat(0xd5d9db,0.82,0.03,concreteTex),
 mat(0xd8b892,0.80,0.03,concreteTex),
 mat(0xcf8458,0.80,0.03,brickTex),
 mat(0x9fbec2,0.68,0.12,concreteTex),
 mat(0xc6cacd,0.82,0.03,concreteTex),
 mat(0x235663,0.18,0.52,concreteTex)
];

const lotFloorMat=mat(0xb2b8bc,0.88,0.02,concreteTex);
const dividerWallMat=mat(0x6b7478,0.86,0.02,concreteTex);

const cityHallStoneMat=mat(0xf5efe4,0.70,0.04,concreteTex);
const cityHallAccentMat=mat(0x1b4332,0.62,0.14);
const goldDomeMat=new THREE.MeshStandardMaterial({color:0xfacc15,emissive:0xca8a04,emissiveIntensity:0.20,roughness:0.24,metalness:0.72});

const policeBlueMat=mat(0x142a47,0.66,0.18,concreteTex);
const policeSlateMat=mat(0x1e3a5f,0.68,0.16,concreteTex);
const policeTrimMat=mat(0xd8e0e8,0.64,0.24);
const policeWhiteMat=mat(0xf1f5f9,0.42,0.14);
const policeBeaconMat=new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x0284c7,emissiveIntensity:0.95,roughness:0.2});
const policeRedBeaconMat=new THREE.MeshStandardMaterial({color:0xf87171,emissive:0xdc2626,emissiveIntensity:0.95,roughness:0.2});

const patrolBlueSirenMat=new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x0284c7,emissiveIntensity:1.15,roughness:0.2});
const patrolRedSirenMat=new THREE.MeshStandardMaterial({color:0xf87171,emissive:0xdc2626,emissiveIntensity:1.15,roughness:0.2});

const courtStoneMat=mat(0xe8e0d2,0.72,0.05,concreteTex);
const courtColumnMat=mat(0xfbf8f2,0.68,0.04);
const courtTrimMat=mat(0x7c2d12,0.66,0.16);
const courtBronzeMat=new THREE.MeshStandardMaterial({color:0xb45309,emissive:0x78350f,emissiveIntensity:0.14,roughness:0.32,metalness:0.58});

const pharmacyWhiteMat=mat(0xf1f5f9,0.76,0.03,concreteTex);
const pharmacyGreenMat=new THREE.MeshStandardMaterial({color:0x10b981,emissive:0x059669,emissiveIntensity:0.25,roughness:0.35});
const washBlueMat=mat(0x0284c7,0.52,0.18);
const washWetFloorMat=mat(0x334155,0.18,0.35);
const workshopBrickMat=mat(0xb86240,0.82,0.03,brickTex);
const workshopDoorMat=mat(0x475569,0.58,0.38);
const cafeWarmMat=mat(0xd9a773,0.80,0.03,concreteTex);
const awningRedMat=mat(0xdc2626,0.74);
const awningBlueMat=mat(0x2563eb,0.74);
const awningGreenMat=mat(0x16a34a,0.74);
const awningOrangeMat=mat(0xea580c,0.74);
const prisonWallMat=mat(0x525b60,0.88,0.06,concreteTex);

const frameConcreteMat=mat(0xbec4c8,0.82,0.03,concreteTex);
const frameWarmMat=mat(0xcfb89e,0.80,0.02,concreteTex);
const darkRecessMat=mat(0x212d32,0.70,0.25);

const glassMat=new THREE.MeshStandardMaterial({
 color:0x172b33,
 emissive:0x000000,
 emissiveIntensity:0,
 roughness:0.16,
 metalness:0.58
});
const glassWarmMat=new THREE.MeshStandardMaterial({
 color:0x172b33,
 emissive:0xffcf64,
 emissiveIntensity:0,
 roughness:0.18,
 metalness:0.45
});

const roofMat=mat(0x637370,0.86,0.05,concreteTex);
const roofLightMat=mat(0x889093,0.86,0.04,concreteTex);
const darkMetal=mat(0x222d32,0.62,0.35);
const woodMat=mat(0x8c5530,0.82);
const trunkMat=mat(0x5e412b,0.90);

const lampOffMat=new THREE.MeshStandardMaterial({
 color:0x525d62,emissive:0x000000,emissiveIntensity:0,roughness:0.4
});
const lampOnMat=new THREE.MeshStandardMaterial({
 color:0xfff0b3,emissive:0xffcc4d,emissiveIntensity:1.85,roughness:0.25
});
const subtleHaloMat=new THREE.SpriteMaterial({
 map:haloTex,
 transparent:true,
 opacity:0,
 depthWrite:false,
 blending:THREE.AdditiveBlending
});

const streetLampBulbs=[];
const streetLampHalos=[];
const nightPointLights=[];

const leafMats=[
 mat(0x3a7339,0.82),
 mat(0x52943e,0.82),
 mat(0x2d6336,0.82),
 mat(0x6db048,0.82)
];
const flowerMats=[
 mat(0xef4444,0.72),
 mat(0xf59e0b,0.72),
 mat(0xec4899,0.72),
 mat(0x38bdf8,0.72)
];
const aoMat=new THREE.MeshBasicMaterial({
 map:aoShadowTex,transparent:true,depthWrite:false,opacity:0.78
});

const unitBox=new THREE.BoxGeometry(1,1,1);
const unitCyl=new THREE.CylinderGeometry(1,1,1,10);
const unitPlane=new THREE.PlaneGeometry(1,1);
const leafGeo=new THREE.IcosahedronGeometry(1,1);
const rockGeo=new THREE.DodecahedronGeometry(1,0);
const puffGeo=new THREE.IcosahedronGeometry(1,1);

const mergedBuckets={
 sidewalk:[],
 curb:[],
 lines:[],
 crosswalks:[],
 glass:[],
 glassWarm:[],
 frameConcrete:[],
 frameWarm:[],
 bases:[],
 darkDetails:[],
 wood:[],
 medianGrass:[],
 treeTrunks:[],
 treeLeaves0:[],
 treeLeaves1:[],
 treeLeaves2:[],
 treeLeaves3:[],
 aoShadows:[]
};

const leafBuckets=[
 mergedBuckets.treeLeaves0,
 mergedBuckets.treeLeaves1,
 mergedBuckets.treeLeaves2,
 mergedBuckets.treeLeaves3
];

function pushMergedBox(bucket,w,h,d,x,y,z,rotY=0){
 const g=unitBox.clone();
 g.scale(w,h,d);
 if(rotY!==0) g.rotateY(rotY);
 g.translate(x,y,z);
 bucket.push(g);
}

function box(w,h,d,material,x,y,z,parent=scene,shadow=true){
 const mesh=new THREE.Mesh(unitBox,material);
 mesh.scale.set(w,h,d);
 mesh.position.set(x,y,z);
 mesh.castShadow=shadow;
 mesh.receiveShadow=true;
 parent.add(mesh);
 return mesh;
}

function cylinder(rt,rb,h,material,x,y,z,parent=scene,segments=10){
 const geo=segments===10&&rt===rb?unitCyl:new THREE.CylinderGeometry(rt,rb,1,segments);
 const m=new THREE.Mesh(geo,material);
 if(geo===unitCyl) m.scale.set(rt,h,rb);
 else m.scale.set(1,h,1);
 m.position.set(x,y,z);
 m.castShadow=true;
 m.receiveShadow=true;
 parent.add(m);
 return m;
}

function addAO(x,z,w,d){
 const p=unitPlane.clone();
 p.rotateX(-Math.PI/2);
 p.scale(w,1,d);
 p.translate(x,0.025,z);
 mergedBuckets.aoShadows.push(p);
}

function addRooftopMechanicals(g,x,z,w,d,topY,seed=0){
 const tankX=x+((seed%2===0)?-w*0.22:w*0.22);
 const tankZ=z+((seed%3===0)?-d*0.20:d*0.20);
 box(1.7,0.35,1.7,darkRecessMat,tankX,topY+0.18,tankZ,g,false);
 cylinder(0.72,0.72,1.35,roofLightMat,tankX,topY+1.02,tankZ,g,12);
 cylinder(0.82,0.82,0.22,darkMetal,tankX,topY+1.78,tankZ,g,12);

 const acX=x-tankX*0.75;
 const acZ=z-tankZ*0.65;
 box(1.25,0.75,0.95,roofLightMat,acX,topY+0.38,acZ,g,false);
 box(0.65,0.55,0.12,darkRecessMat,acX,topY+0.42,acZ+0.49,g,false);

 if(seed%2===1){
  cylinder(0.05,0.09,2.4,darkMetal,x,topY+1.2,z,g,8);
 }
}

const sharpLabels=[];
const labelByBuildingId=new Map();
let hoveredBuildingId=null;
let hoverPeekBuildingId=null;
let hoverTimer=null;
let lastLabelsActive=false;

function createSharpLabel(worldPos,html,kindClass='',buildingId=null){
 const el=document.createElement('div');
 el.className='building-label'+(kindClass?' '+kindClass:'');
 el.innerHTML=html;
 labelLayer.appendChild(el);
 const item={el,worldPos:worldPos.clone(),buildingId,visible:false};
 sharpLabels.push(item);
 if(buildingId) labelByBuildingId.set(buildingId,item);
 return item;
}

const _projVec=new THREE.Vector3();
function updateSharpLabels(){
 const hasAnyToShow=labelsVisible || hoverPeekBuildingId!==null;

 if(!hasAnyToShow){
  if(lastLabelsActive){
   for(let i=0;i<sharpLabels.length;i++){
    if(sharpLabels[i].visible){
     sharpLabels[i].el.style.display='none';
     sharpLabels[i].visible=false;
    }
   }
   lastLabelsActive=false;
  }
  return;
 }

 lastLabelsActive=true;
 const w=innerWidth;
 const h=innerHeight;
 const dist=camera.position.distanceTo(controls.target);
 const zoomScale=dist>220?0.9:1;

 for(let i=0;i<sharpLabels.length;i++){
  const item=sharpLabels[i];
  const shouldShow=labelsVisible || (item.buildingId && item.buildingId===hoverPeekBuildingId);

  if(!shouldShow){
   if(item.visible){
    item.el.style.display='none';
    item.visible=false;
   }
   continue;
  }

  _projVec.copy(item.worldPos).project(camera);
  if(_projVec.z>1 || _projVec.x<-1.15 || _projVec.x>1.15 || _projVec.y<-1.15 || _projVec.y>1.15){
   if(item.visible){
    item.el.style.display='none';
    item.visible=false;
   }
   continue;
  }

  item.el.classList.toggle('hover-peek',!labelsVisible && item.buildingId===hoverPeekBuildingId);
  if(!item.visible){
   item.el.style.display='block';
   item.visible=true;
  }
  const sx=Math.round((_projVec.x*.5+.5)*w);
  const sy=Math.round((-(_projVec.y*.5)+.5)*h);
  item.el.style.transform=`translate3d(${sx}px,${sy}px,0) translate(-50%,-100%) scale(${zoomScale})`;
 }
}

function clearHoverPeek(){
 if(hoverTimer){
  clearTimeout(hoverTimer);
  hoverTimer=null;
 }
 hoveredBuildingId=null;
 if(hoverPeekBuildingId!==null){
  hoverPeekBuildingId=null;
  if(!labelsVisible) updateSharpLabels();
 }
}

const movingClouds=[];
const cloudMat=new THREE.MeshStandardMaterial({
 color:0xf4f9fc,roughness:0.95,metalness:0,transparent:true,opacity:0.86
});

function makeCloud(x,y,z,scale,speed){
 const g=new THREE.Group();
 g.position.set(x,y,z);
 g.scale.setScalar(scale);
 scene.add(g);

 const parts=[
  [0,0,0,1.4,0.68,1.1],
  [-1.1,-0.1,0.15,1.0,0.55,0.9],
  [1.1,-0.08,-0.1,1.05,0.58,0.95],
  [0.2,0.32,0.1,0.85,0.52,0.8]
 ];
 for(const [px,py,pz,sx,sy,sz] of parts){
  const m=new THREE.Mesh(puffGeo,cloudMat);
  m.position.set(px,py,pz);
  m.scale.set(sx,sy,sz);
  g.add(m);
 }

 movingClouds.push({group:g,speed,bound:520});
}

const cloudSpots=[
 [-270,-18,-240,14,2.4],
 [-110,-16,-280,15,2.0],
 [90,-18,-260,13,2.6],
 [250,-15,-210,15,1.9],
 [-290,-16,70,14,2.2],
 [280,-17,95,15,2.1],
 [-220,-18,260,13,2.5],
 [215,-16,270,15,2.0]
];
cloudSpots.forEach(([x,y,z,s,sp])=>makeCloud(x,y,z,s,sp));

box(290,0.5,290,groundMat,0,-0.25,0,scene,false);
box(288.5,6.5,288.5,dirtUpperMat,0,-3.75,0,scene,false);
box(286,5.5,286,dirtLowerMat,0,-9.75,0,scene,false);
box(262,.3,262,blockPlazaMat,0,-.12,0,scene,false);

const roadAxes=[-120,-72,-24,24,72,120];
const blockCenters=[-96,-48,0,48,96];

function road(x,z,w,d){
 box(w,.16,d,roadMat,x,.04,z,scene,false);

 if(w>d){
  pushMergedBox(mergedBuckets.sidewalk,w,.22,1.35,x,.15,z-d/2-.68);
  pushMergedBox(mergedBuckets.sidewalk,w,.22,1.35,x,.15,z+d/2+.68);
  pushMergedBox(mergedBuckets.curb,w,.26,.18,x,.165,z-d/2-.05);
  pushMergedBox(mergedBuckets.curb,w,.26,.18,x,.165,z+d/2+.05);

  for(const segCenter of blockCenters){
   pushMergedBox(mergedBuckets.medianGrass,31,.20,1.15,segCenter,.155,z);
   pushMergedBox(mergedBuckets.curb,31.3,.23,1.35,segCenter,.145,z);
  }

  for(let p=x-w/2+3;p<x+w/2-2;p+=7.5){
   if(roadAxes.some(r=>Math.abs(p-r)<8.6)) continue;
   pushMergedBox(mergedBuckets.lines,2.5,.024,.12,p,.130,z-2.5);
   pushMergedBox(mergedBuckets.lines,2.5,.024,.12,p,.130,z+2.5);
  }
 }else{
  pushMergedBox(mergedBuckets.sidewalk,1.35,.22,d,x-w/2-.68,.15,z);
  pushMergedBox(mergedBuckets.sidewalk,1.35,.22,d,x+w/2+.68,.15,z);
  pushMergedBox(mergedBuckets.curb,.18,.26,d,x-w/2-.05,.165,z);
  pushMergedBox(mergedBuckets.curb,.18,.26,d,x+w/2+.05,.165,z);

  for(const segCenter of blockCenters){
   pushMergedBox(mergedBuckets.medianGrass,1.15,.20,31,x,.155,segCenter);
   pushMergedBox(mergedBuckets.curb,1.35,.23,31.3,x,.145,segCenter);
  }

  for(let p=z-d/2+3;p<z+d/2-2;p+=7.5){
   if(roadAxes.some(r=>Math.abs(p-r)<8.6)) continue;
   pushMergedBox(mergedBuckets.lines,.12,.024,2.5,x-2.5,.130,p);
   pushMergedBox(mergedBuckets.lines,.12,.024,2.5,x+2.5,.130,p);
  }
 }
}

roadAxes.forEach(z=>road(0,z,252,10.4));
roadAxes.forEach(x=>road(x,0,10.4,252));

pushMergedBox(mergedBuckets.sidewalk,254,.16,1.6,0,.09,-126.5);
pushMergedBox(mergedBuckets.sidewalk,254,.16,1.6,0,.09,126.5);
pushMergedBox(mergedBuckets.sidewalk,1.6,.16,254,-126.5,.09,0);
pushMergedBox(mergedBuckets.sidewalk,1.6,.16,254,126.5,.09,0);

roadAxes.forEach(rx=>{
 roadAxes.forEach(rz=>{
  for(let s=-3.6;s<=3.6;s+=1.2){
   if(rx>-120){
    pushMergedBox(mergedBuckets.crosswalks,2.2,.026,.50,rx-6.5,.146,rz+s);
   }
   if(rx<120){
    pushMergedBox(mergedBuckets.crosswalks,2.2,.026,.50,rx+6.5,.146,rz+s);
   }
   if(rz>-120){
    pushMergedBox(mergedBuckets.crosswalks,.50,.026,2.2,rx+s,.146,rz-6.5);
   }
   if(rz<120){
    pushMergedBox(mergedBuckets.crosswalks,.50,.026,2.2,rx+s,.146,rz+6.5);
   }
  }
  if(rx>-120){
   pushMergedBox(mergedBuckets.lines,.28,.026,4.0,rx-8.1,.148,rz+2.3);
  }
  if(rx<120){
   pushMergedBox(mergedBuckets.lines,.28,.026,4.0,rx+8.1,.148,rz-2.3);
  }
  if(rz>-120){
   pushMergedBox(mergedBuckets.lines,4.0,.026,.28,rx-2.3,.148,rz-8.1);
  }
  if(rz<120){
   pushMergedBox(mergedBuckets.lines,4.0,.026,.28,rx+2.3,.148,rz+8.1);
  }
 });
});

const offGreen=new THREE.MeshStandardMaterial({color:0x0b2218,roughness:0.65});
const offYellow=new THREE.MeshStandardMaterial({color:0x241c06,roughness:0.65});
const offRed=new THREE.MeshStandardMaterial({color:0x260909,roughness:0.65});

const onGreen=new THREE.MeshStandardMaterial({color:0x4ade80,emissive:0x22c55e,emissiveIntensity:2.2,roughness:0.25});
const onYellow=new THREE.MeshStandardMaterial({color:0xfde047,emissive:0xfacc15,emissiveIntensity:2.2,roughness:0.25});
const onRed=new THREE.MeshStandardMaterial({color:0xff6b6b,emissive:0xef4444,emissiveIntensity:2.2,roughness:0.25});

const intersections=[];
const CYCLE_PERIOD=14.0;

function createSignalHead(x,z,incomingDirX,incomingDirZ){
 const g=new THREE.Group();
 g.position.set(x,0,z);
 g.rotation.y=Math.atan2(-incomingDirX,-incomingDirZ);
 scene.add(g);

 cylinder(.08,.11,4.3,darkMetal,0,2.15,0,g,8);
 box(.58,1.32,.48,darkMetal,0,4.35,0,g,false);

 const redBulb=new THREE.Mesh(unitCyl,offRed);
 redBulb.scale.set(.16,.24,.16);
 redBulb.rotation.x=Math.PI/2;
 redBulb.position.set(0,4.72,.26);
 g.add(redBulb);

 const yellowBulb=new THREE.Mesh(unitCyl,offYellow);
 yellowBulb.scale.set(.16,.24,.16);
 yellowBulb.rotation.x=Math.PI/2;
 yellowBulb.position.set(0,4.35,.26);
 g.add(yellowBulb);

 const greenBulb=new THREE.Mesh(unitCyl,offGreen);
 greenBulb.scale.set(.16,.24,.16);
 greenBulb.rotation.x=Math.PI/2;
 greenBulb.position.set(0,3.98,.26);
 g.add(greenBulb);

 const beacon=new THREE.Mesh(unitBox,onGreen);
 beacon.scale.set(.26,.26,.26);
 beacon.position.set(0,5.12,.14);
 g.add(beacon);

 return {redBulb,yellowBulb,greenBulb,beacon};
}

function setSignalBulbState(head,state){
 head.redBulb.material=state==='red'?onRed:offRed;
 head.yellowBulb.material=state==='yellow'?onYellow:offYellow;
 head.greenBulb.material=state==='green'?onGreen:offGreen;
 head.beacon.material=state==='green'?onGreen:(state==='yellow'?onYellow:onRed);
}

const activeSignalCoords=[-72,-24,24,72];

for(const rx of activeSignalCoords){
 for(const rz of activeSignalCoords){
  const xHeads=[];
  const zHeads=[];

  if(rz===-72 || rz===24){
   xHeads.push(createSignalHead(rx-8.2,rz+6.4,-1,0));
  }
  if(rz===-24 || rz===72){
   xHeads.push(createSignalHead(rx+8.2,rz-6.4,1,0));
  }
  if(rx===-72 || rx===24){
   zHeads.push(createSignalHead(rx-6.4,rz-8.2,0,-1));
  }
  if(rx===-24 || rx===72){
   zHeads.push(createSignalHead(rx+6.4,rz+8.2,0,1));
  }

  if(xHeads.length || zHeads.length){
   const waveOffset=((Math.abs(rx)+Math.abs(rz))*0.05)%CYCLE_PERIOD;
   intersections.push({
    rx,
    rz,
    waveOffset,
    xHeads,
    zHeads,
    xState:'green',
    zState:'red'
   });
  }
 }
}

function evaluateIntersectionStates(inter,globalTime){
 const t=(globalTime+inter.waveOffset)%CYCLE_PERIOD;
 let nextX='red';
 let nextZ='red';

 if(t<5.2){
  nextX='green';
  nextZ='red';
 }else if(t<7.0){
  nextX='yellow';
  nextZ='red';
 }else if(t<12.2){
  nextX='red';
  nextZ='green';
 }else{
  nextX='red';
  nextZ='yellow';
 }

 if(nextX!==inter.xState || nextZ!==inter.zState){
  inter.xState=nextX;
  inter.zState=nextZ;
  inter.xHeads.forEach(h=>setSignalBulbState(h,inter.xState));
  inter.zHeads.forEach(h=>setSignalBulbState(h,inter.zState));
 }
}

const pickables=[];
let estCounter=1;
const trunkBaseGeo=new THREE.CylinderGeometry(1,1,1,7);

function makeTree(x,z,s=1,castShadowTree=true){
 addAO(x,z,2.3*s,2.3*s);

 const trunk=trunkBaseGeo.clone();
 trunk.scale(0.17*s,1.35*s,0.17*s);
 trunk.translate(x,0.675*s,z);
 mergedBuckets.treeTrunks.push(trunk);

 const b1=leafBuckets[Math.floor(Math.abs(x*3+z*5))%leafBuckets.length];
 const c1=leafGeo.clone();
 c1.scale(1.06*s,0.98*s,1.04*s);
 c1.translate(x,1.76*s,z);
 b1.push(c1);

 const b2=leafBuckets[(Math.floor(Math.abs(x+z))+1)%leafBuckets.length];
 const c2=leafGeo.clone();
 c2.scale(0.74*s,0.72*s,0.74*s);
 c2.translate(x+0.22*s,2.24*s,z-0.15*s);
 b2.push(c2);

 const b3=leafBuckets[(Math.floor(Math.abs(x-z))+2)%leafBuckets.length];
 const c3=leafGeo.clone();
 c3.scale(0.65*s,0.63*s,0.65*s);
 c3.translate(x-0.20*s,2.08*s,z+0.18*s);
 b3.push(c3);
}

function makeRock(x,z,sx=1,sy=0.75,sz=1,rotY=0){
 const m=new THREE.Mesh(rockGeo,rockMat);
 m.position.set(x,sy*0.42,z);
 m.scale.set(sx,sy,sz);
 m.rotation.set(0.15,rotY,-0.1);
 m.castShadow=true;
 m.receiveShadow=true;
 scene.add(m);
 addAO(x,z,sx*2.1,sz*2.1);
 return m;
}

const outerRocks=[
 [-133,131,1.35,0.85,1.15,0.4],
 [-136,133,0.85,0.58,0.8,1.2],
 [133,131,1.4,0.9,1.2,2.1],
 [136,129,0.8,0.55,0.75,0.7],
 [-132,-131,1.3,0.82,1.15,1.8],
 [132,-131,1.45,0.88,1.25,2.6],
 [-78,135,1.1,0.68,0.95,0.9],
 [64,136,1.25,0.75,1.05,1.5],
 [-62,-135,1.15,0.72,1.0,2.3],
 [76,-136,1.2,0.7,1.05,0.3],
 [136,-68,1.1,0.68,0.95,1.1],
 [136,58,1.2,0.74,1.0,2.8],
 [-136,-54,1.15,0.7,0.95,0.6],
 [-136,66,1.25,0.78,1.05,1.9]
];
outerRocks.forEach(([x,z,sx,sy,sz,r])=>makeRock(x,z,sx,sy,sz,r));

const cornerMarkers=[
 [-136,-136],
 [136,-136],
 [-136,136],
 [136,136]
];

function isClearForOuterTree(tx,tz){
 for(let i=0;i<outerRocks.length;i++){
  if(Math.hypot(tx-outerRocks[i][0],tz-outerRocks[i][1])<3.6) return false;
 }
 for(let i=0;i<cornerMarkers.length;i++){
  if(Math.hypot(tx-cornerMarkers[i][0],tz-cornerMarkers[i][1])<4.2) return false;
 }
 return true;
}

const outerTreeCoords=[];
for(let p=-128;p<=128;p+=11){
 const jitA=Math.sin(p*0.37)*1.8;
 const jitB=Math.cos(p*0.43)*1.8;
 const scaleA=0.92+((Math.abs(p)%5)*0.08);
 const scaleB=0.86+((Math.abs(p+2)%4)*0.09);

 outerTreeCoords.push([p+jitA,-133.2+jitB*0.5,scaleA]);
 outerTreeCoords.push([p+5.5-jitB,-139.2+jitA*0.5,scaleB]);
 outerTreeCoords.push([p-jitA,133.2-jitB*0.5,scaleA]);
 outerTreeCoords.push([p+5.5+jitB,139.2-jitA*0.5,scaleB]);

 outerTreeCoords.push([-133.2+jitB*0.5,p+jitA,scaleA]);
 outerTreeCoords.push([-139.2+jitA*0.5,p+5.5-jitB,scaleB]);
 outerTreeCoords.push([133.2-jitB*0.5,p-jitA,scaleA]);
 outerTreeCoords.push([139.2-jitA*0.5,p+5.5+jitB,scaleB]);
}

outerTreeCoords.forEach(([x,z,s])=>{
 if(isClearForOuterTree(x,z)){
  makeTree(x,z,s);
 }
});

function makeCivicLandmark(x,z,kindKey,name,meta,kind,floors,desc,colorHex){
 const g=new THREE.Group();
 g.position.set(x,0,z);
 scene.add(g);

 const id=`EST-${String(estCounter++).padStart(3,'0')}`;
 const w=19.2;
 const d=17.6;
 let h=17.0;
 let mainMesh;

 addAO(x,z,w*1.35,d*1.35);
 box(w+5.4,.28,d+5.4,plazaStoneMat,0,.14,0,g,true);
 box(w+3.2,.32,d+3.2,plazaTrimMat,0,.44,0,g,true);
 pushMergedBox(mergedBuckets.bases,w+1.4,.42,d+1.4,x,.81,z);
 pushMergedBox(mergedBuckets.bases,w+.6,.42,d+.6,x,1.23,z);

 if(kindKey==='prefeitura'){
  h=16.8;
  const baseTop=1.44;
  mainMesh=box(w,h,d,cityHallStoneMat,0,baseTop+h/2,0,g,true);

  box(w+.55,.45,d+.55,cityHallAccentMat,0,baseTop+5.6,0,g,true);
  box(w+.55,.45,d+.55,cityHallAccentMat,0,baseTop+11.2,0,g,true);
  box(w+1.1,.85,d+1.1,cityHallAccentMat,0,baseTop+h+.42,0,g,true);
  box(w+.45,.55,d+.45,cityHallStoneMat,0,baseTop+h+1.12,0,g,true);

  box(12.2,.36,4.2,courtColumnMat,0,.46,d/2+2.1,g,true);
  box(11.0,.36,3.2,courtColumnMat,0,.82,d/2+1.6,g,true);
  box(9.8,.36,2.3,cityHallStoneMat,0,1.18,d/2+1.15,g,true);

  box(10.2,10.4,2.6,cityHallStoneMat,0,baseTop+5.2,d/2+1.05,g,true);
  box(11.2,.75,3.2,cityHallAccentMat,0,baseTop+10.75,d/2+1.15,g,true);
  box(10.6,.55,2.8,goldDomeMat,0,baseTop+11.35,d/2+1.15,g,true);

  for(const px of [-4.2,-2.5,-0.85,0.85,2.5,4.2]){
   cylinder(.28,.34,9.2,courtColumnMat,px,baseTop+4.8,d/2+2.15,g,12);
   pushMergedBox(mergedBuckets.frameConcrete,.86,.26,.86,x+px,baseTop+.13,z+d/2+2.15);
   pushMergedBox(mergedBuckets.frameConcrete,.86,.26,.86,x+px,baseTop+9.45,z+d/2+2.15);
  }

  cylinder(4.5,4.9,1.8,cityHallStoneMat,0,baseTop+h+2.25,0,g,22);
  cylinder(4.35,4.55,.45,cityHallAccentMat,0,baseTop+h+3.35,0,g,22);
  cylinder(2.4,4.2,2.4,goldDomeMat,0,baseTop+h+4.75,0,g,22);
  cylinder(1.25,1.45,1.25,cityHallStoneMat,0,baseTop+h+6.55,0,g,16);
  cylinder(.15,2.2,1.5,goldDomeMat,0,baseTop+h+7.85,0,g,18);
  cylinder(.08,.11,3.6,darkMetal,0,baseTop+h+10.35,0,g,8);
  box(1.9,.95,.12,cityHallAccentMat,.95,baseTop+h+11.55,0,g,false);
  box(1.9,.22,.14,goldDomeMat,.95,baseTop+h+11.85,0,g,false);

  for(const wy of [baseTop+3.2,baseTop+8.4,baseTop+13.8]){
   for(let idx=0;idx<6;idx++){
    const wx=[-7.2,-5.4,-3.6,3.6,5.4,7.2][idx];
    const lit=((idx+Math.floor(wy))%3!==0);
    const winBucket=lit?mergedBuckets.glassWarm:mergedBuckets.glass;
    pushMergedBox(mergedBuckets.frameConcrete,1.48,2.25,.14,x+wx,wy,z+d/2+.07);
    pushMergedBox(winBucket,1.22,1.98,.08,x+wx,wy,z+d/2+.16);
    pushMergedBox(mergedBuckets.frameConcrete,1.48,2.25,.14,x+wx,wy,z-d/2-.07);
    pushMergedBox(winBucket,1.22,1.98,.08,x+wx,wy,z-d/2-.16);
   }
  }
 }else if(kindKey==='delegacia'){
  h=14.6;
  const baseTop=1.44;
  mainMesh=box(w,h,d,policeBlueMat,0,baseTop+h/2,0,g,true);

  box(w+.6,.45,d+.6,policeTrimMat,0,baseTop+4.8,0,g,true);
  box(w+.6,.45,d+.6,policeTrimMat,0,baseTop+9.6,0,g,true);
  box(w+1.05,.52,d+1.05,policeBeaconMat,0,baseTop+h-.2,0,g,false);
  box(w+1.0,.8,d+1.0,policeTrimMat,0,baseTop+h+.55,0,g,true);

  box(6.4,6.4,6.4,policeSlateMat,-4.8,baseTop+h+4.15,-3.2,g,true);
  box(6.9,.45,6.9,policeTrimMat,-4.8,baseTop+h+7.55,-3.2,g,true);
  box(3.4,2.2,3.4,policeBlueMat,-4.8,baseTop+h+8.85,-3.2,g,true);
  box(3.8,.35,3.8,policeTrimMat,-4.8,baseTop+h+10.05,-3.2,g,true);
  box(1.15,.55,1.15,policeBeaconMat,-5.4,baseTop+h+10.5,-3.2,g,false);
  box(1.15,.55,1.15,policeRedBeaconMat,-4.2,baseTop+h+10.5,-3.2,g,false);
  cylinder(.09,.18,6.2,darkMetal,-4.8,baseTop+h+13.2,-3.2,g,8);
  cylinder(.65,.65,.12,policeTrimMat,-4.8,baseTop+h+14.8,-3.2,g,10);
  cylinder(1.15,1.15,.10,policeTrimMat,-4.8,baseTop+h+13.4,-3.2,g,10);

  box(11.4,.42,3.6,policeTrimMat,0,.48,d/2+1.8,g,true);
  box(10.4,.42,2.8,policeTrimMat,0,.90,d/2+1.4,g,true);
  box(10.6,.65,3.2,policeSlateMat,0,6.2,d/2+1.4,g,true);
  box(11.2,.45,3.5,policeTrimMat,0,6.75,d/2+1.4,g,true);
  for(const px of [-4.6,0,4.6]){
   box(.65,5.2,.65,policeTrimMat,px,3.6,d/2+2.6,g,true);
  }
  box(2.6,.62,1.25,policeBeaconMat,-2.2,7.25,d/2+1.8,g,false);
  box(2.6,.62,1.25,policeRedBeaconMat,2.2,7.25,d/2+1.8,g,false);

  for(const wy of [baseTop+2.7,baseTop+7.2,baseTop+11.8]){
   const xs=[-7.2,-4.8,-2.4,2.4,4.8,7.2];
   for(let idx=0;idx<xs.length;idx++){
    const wx=xs[idx];
    const lit=((idx+Math.floor(wy))%3!==0);
    const winBucket=lit?mergedBuckets.glassWarm:mergedBuckets.glass;
    pushMergedBox(mergedBuckets.darkDetails,1.52,2.05,.14,x+wx,wy,z+d/2+.07);
    pushMergedBox(winBucket,1.26,1.78,.08,x+wx,wy,z+d/2+.16);
    pushMergedBox(mergedBuckets.darkDetails,.12,1.78,.06,x+wx,wy,z+d/2+.22);
    pushMergedBox(mergedBuckets.darkDetails,1.52,2.05,.14,x+wx,wy,z-d/2-.07);
    pushMergedBox(winBucket,1.26,1.78,.08,x+wx,wy,z-d/2-.16);
   }
  }
 }else{
  h=19.2;
  const baseTop=1.44;
  mainMesh=box(w,h,d,courtStoneMat,0,baseTop+h/2,0,g,true);

  box(16.8,.36,4.8,courtColumnMat,0,.46,d/2+2.4,g,true);
  box(15.6,.36,3.8,courtColumnMat,0,.82,d/2+1.9,g,true);
  box(14.4,.36,2.9,courtStoneMat,0,1.18,d/2+1.45,g,true);
  box(13.2,.36,2.1,courtColumnMat,0,1.54,d/2+1.05,g,true);

  for(const cx of [-7.4,-5.2,-3.0,-0.8,0.8,3.0,5.2,7.4]){
   cylinder(.34,.42,11.6,courtColumnMat,cx,baseTop+6.3,d/2+1.25,g,12);
   pushMergedBox(mergedBuckets.frameConcrete,.98,.32,.98,x+cx,baseTop+.65,z+d/2+1.25);
   pushMergedBox(mergedBuckets.frameConcrete,1.02,.34,1.02,x+cx,baseTop+12.0,z+d/2+1.25);
  }

  box(17.8,1.1,2.6,courtColumnMat,0,baseTop+12.75,d/2+1.15,g,true);
  box(18.4,.55,3.0,courtTrimMat,0,baseTop+13.55,d/2+1.2,g,true);
  box(13.6,.95,2.2,courtStoneMat,0,baseTop+14.25,d/2+1.1,g,true);
  box(8.4,.85,1.8,courtBronzeMat,0,baseTop+15.0,d/2+1.0,g,true);

  box(w+1.0,.85,d+1.0,courtTrimMat,0,baseTop+h+.42,0,g,true);
  box(w*.74,2.8,d*.74,courtStoneMat,0,baseTop+h+2.25,0,g,true);
  box(w*.79,.55,d*.79,courtTrimMat,0,baseTop+h+3.85,0,g,true);
  box(w*.52,1.4,d*.52,courtColumnMat,0,baseTop+h+4.8,0,g,true);
  box(w*.57,.35,d*.57,courtBronzeMat,0,baseTop+h+5.65,0,g,true);

  const xs=[-6.8,-4.1,-1.4,1.4,4.1,6.8];
  for(let idx=0;idx<xs.length;idx++){
   const wx=xs[idx];
   const winBucket=(idx%3!==0)?mergedBuckets.glassWarm:mergedBuckets.glass;
   pushMergedBox(mergedBuckets.frameConcrete,1.62,2.45,.14,x+wx,baseTop+16.2,z+d/2+.07);
   pushMergedBox(winBucket,1.34,2.18,.08,x+wx,baseTop+16.2,z+d/2+.16);
   pushMergedBox(mergedBuckets.frameConcrete,1.62,2.45,.14,x+wx,baseTop+16.2,z-d/2-.07);
   pushMergedBox(winBucket,1.34,2.18,.08,x+wx,baseTop+16.2,z-d/2-.16);
  }
 }

 mainMesh.userData={
  name,
  meta,
  kind,
  desc,
  floors,
  id,
  style:0,
  isLowRise:false,
  isCivic:true,
  colorHex
 };
 pickables.push(mainMesh);

 createSharpLabel(
  new THREE.Vector3(x,h+7.5,z),
  `${name}<small>${kind.toUpperCase()}</small>`,
  'civic-label',
  id
 );

 return g;
}

function buildFacadeGroup(g,x,z,w,d,baseY,mainH,frameBucket,isGlass,seed,frontSignZ){
 const rotY=frontSignZ<0?Math.PI:0;
 const frontFaceZ=z+frontSignZ*(d/2);

 pushMergedBox(mergedBuckets.darkDetails,2.7,.22,1.15,x,baseY+2.55,frontFaceZ+frontSignZ*0.62,rotY);
 pushMergedBox(frameBucket,1.72,2.30,.12,x,baseY+1.15,frontFaceZ+frontSignZ*0.06,rotY);
 pushMergedBox(mergedBuckets.glassWarm,1.44,2.04,.08,x,baseY+1.15,frontFaceZ+frontSignZ*0.15,rotY);

 const floorsCount=Math.floor(mainH/3.1);
 for(let f=0;f<floorsCount;f++){
  const y=baseY+1.35+f*3.1;
  if(y>baseY+mainH-.65) break;
  pushMergedBox(frameBucket,w+.28,.16,d+.28,x,y+1.4,z);

  if(!isGlass && f>0 && f%2===0){
   pushMergedBox(frameBucket,w*0.58,.14,0.65,x,y-0.55,frontFaceZ+frontSignZ*0.36,rotY);
   pushMergedBox(mergedBuckets.darkDetails,w*0.58,.55,0.08,x,y-0.25,frontFaceZ+frontSignZ*0.72,rotY);
  }

  const count=Math.max(3,Math.floor(w/2.35));
  for(let i=0;i<count;i++){
   const xx=x-w/2+1.05+i*(w-2.1)/Math.max(1,count-1);
   const zz=z-d/2+1.05+i*(d-2.1)/Math.max(1,count-1);
   const litAtNight=isGlass
    ?(((f+i+seed)%3)===0)
    :(((f*3+i*5+seed)%5)!==0);
   const winBucket=litAtNight?mergedBuckets.glassWarm:mergedBuckets.glass;

   pushMergedBox(frameBucket,1.22,1.68,.12,xx,y,z+d/2+.06);
   pushMergedBox(winBucket,1.00,1.48,.08,xx,y,z+d/2+.14);

   pushMergedBox(frameBucket,1.22,1.68,.12,xx,y,z-d/2-.06);
   pushMergedBox(winBucket,1.00,1.48,.08,xx,y,z-d/2-.14);

   pushMergedBox(frameBucket,.12,1.68,1.22,x+w/2+.06,y,zz);
   pushMergedBox(winBucket,.08,1.48,1.00,x+w/2+.14,y,zz);

   pushMergedBox(frameBucket,.12,1.68,1.22,x-w/2-.06,y,zz);
   pushMergedBox(winBucket,.08,1.48,1.00,x-w/2-.14,y,zz);
  }
 }
}

function makeTallBuilding(x,z,w,d,h,spec,frontSignZ=1){
 const g=new THREE.Group();
 g.position.set(x,0,z);
 scene.add(g);

 const id=`EST-${String(estCounter++).padStart(3,'0')}`;
 const base=spec.mat;
 const frameBucket=mergedBuckets.frameConcrete;
 const isGlass=spec.isGlass||false;
 const variant=(Math.abs(Math.round(x+z))%3);

 addAO(x,z,w*1.32,d*1.32);
 pushMergedBox(mergedBuckets.bases,w+1.0,.45,d+1.0,x,.225,z);
 pushMergedBox(mergedBuckets.bases,w+.5,.35,d+.5,x,.625,z);

 const baseY=0.8;
 const mainH=variant===0?h*0.76:(variant===1?h*0.84:h*0.72);
 const body=box(w,mainH,d,base,0,baseY+mainH/2,0,g,true);
 body.userData={
  name:spec.name,
  meta:spec.meta,
  kind:spec.kind,
  desc:spec.desc,
  floors:spec.floors,
  id,
  style:isGlass?5:1,
  isLowRise:false,
  colorHex:'#'+base.color.getHexString()
 };
 pickables.push(body);

 const topBaseY=baseY+mainH;
 const upperH=Math.max(2.6,h-mainH);
 const sw=variant===1?w*0.72:w*0.82;
 const sd=variant===2?d*0.74:d*0.82;
 const sx=variant===1?-w*0.08:(variant===2?w*0.06:0);
 const sz=variant===2?-d*0.06:0;

 box(w+.35,.32,d+.35,frameConcreteMat,0,topBaseY+0.16,0,g,true);
 box(sw,upperH,sd,base,sx,topBaseY+0.32+upperH/2,sz,g,true);
 const crownY=topBaseY+0.32+upperH;
 box(sw+.55,.42,sd+.55,roofMat,sx,crownY+0.21,sz,g,true);
 box(sw+.72,.22,sd+.72,frameConcreteMat,sx,crownY+0.52,sz,g,false);

 addRooftopMechanicals(g,sx,sz,sw,sd,crownY+0.62,Math.abs(Math.round(x*3+z)));
 buildFacadeGroup(g,x,z,w,d,baseY,mainH,frameBucket,isGlass,Math.abs(Math.round(x+z)),frontSignZ);

 createSharpLabel(
  new THREE.Vector3(x,h+2.8,z),
  `${spec.name}<small>${spec.floors} PAVIMENTOS</small>`,
  '',
  id
 );

 return g;
}

function makeMediumBuilding(x,z,w,d,h,spec,frontSignZ=1){
 const g=new THREE.Group();
 g.position.set(x,0,z);
 scene.add(g);

 const id=`EST-${String(estCounter++).padStart(3,'0')}`;
 const base=spec.mat;
 const frameBucket=mergedBuckets.frameWarm;
 const variant=(Math.abs(Math.round(x-z))%2);
 const rotY=frontSignZ<0?Math.PI:0;
 const frontFaceZ=z+frontSignZ*(d/2);

 addAO(x,z,w*1.25,d*1.25);
 pushMergedBox(mergedBuckets.bases,w+.8,.4,d+.8,x,.2,z);

 const baseY=0.4;
 const mainH=h*0.78;
 const body=box(w,mainH,d,base,0,baseY+mainH/2,0,g,true);
 body.userData={
  name:spec.name,
  meta:spec.meta,
  kind:spec.kind,
  desc:spec.desc,
  floors:spec.floors,
  id,
  style:1,
  isLowRise:false,
  colorHex:'#'+base.color.getHexString()
 };
 pickables.push(body);

 const topY=baseY+mainH;
 const upperH=Math.max(1.8,h-mainH);
 const sw=w*0.80;
 const sd=d*0.80;
 const sx=variant===0?w*0.05:-w*0.05;
 box(w+.28,.26,d+.28,frameWarmMat,0,topY+0.13,0,g,true);
 box(sw,upperH,sd,base,sx,topY+0.26+upperH/2,0,g,true);
 const roofTop=topY+0.26+upperH;
 box(sw+.55,.38,sd+.55,roofLightMat,sx,roofTop+0.19,0,g,true);
 box(2.2,.65,2.2,darkMetal,sx,roofTop+0.7,0,g,true);
 addRooftopMechanicals(g,sx,0,sw,sd,roofTop+0.38,Math.abs(Math.round(x+z*2)));

 pushMergedBox(mergedBuckets.darkDetails,3.2,.18,1.0,x,baseY+2.35,frontFaceZ+frontSignZ*0.58,rotY);
 pushMergedBox(frameBucket,1.62,2.15,.12,x,baseY+1.08,frontFaceZ+frontSignZ*0.06,rotY);
 pushMergedBox(mergedBuckets.glassWarm,1.34,1.90,.08,x,baseY+1.08,frontFaceZ+frontSignZ*0.14,rotY);

 const floorsCount=spec.floors;
 const floorStep=mainH/floorsCount;
 for(let f=0;f<floorsCount;f++){
  const y=baseY+1.15+f*floorStep;
  if(y>baseY+mainH-.55) break;
  pushMergedBox(frameBucket,w+.22,.14,d+.22,x,y+1.15,z);

  if(f>0){
   pushMergedBox(frameBucket,w*0.54,.12,0.58,x,y-0.5,frontFaceZ+frontSignZ*0.34,rotY);
  }

  const count=Math.max(3,Math.floor(w/2.3));
  for(let i=0;i<count;i++){
   const xx=x-w/2+1.0+i*(w-2.0)/Math.max(1,count-1);
   const zz=z-d/2+1.0+i*(d-2.0)/Math.max(1,count-1);
   const litAtNight=(((f*2+i*3+Math.abs(Math.round(x-z)))%4)!==0);
   const winBucket=litAtNight?mergedBuckets.glassWarm:mergedBuckets.glass;

   pushMergedBox(frameBucket,1.15,1.46,.12,xx,y,z+d/2+.06);
   pushMergedBox(winBucket,.95,1.28,.08,xx,y,z+d/2+.14);

   pushMergedBox(frameBucket,1.15,1.46,.12,xx,y,z-d/2-.06);
   pushMergedBox(winBucket,.95,1.28,.08,xx,y,z-d/2-.14);

   pushMergedBox(frameBucket,.12,1.46,1.15,x+w/2+.06,y,zz);
   pushMergedBox(winBucket,.08,1.28,.95,x+w/2+.14,y,zz);

   pushMergedBox(frameBucket,.12,1.46,1.15,x-w/2-.06,y,zz);
   pushMergedBox(winBucket,.08,1.28,.95,x-w/2-.14,y,zz);
  }
 }

 createSharpLabel(
  new THREE.Vector3(x,h+2.4,z),
  `${spec.name}<small>${spec.floors} PAVIMENTOS</small>`,
  'mid-label',
  id
 );

 return g;
}

function makeEstablishmentLot(x,z,spec,qx,qz){
 const g=new THREE.Group();
 g.position.set(x,0,z);
 scene.add(g);

 const id=`EST-${String(estCounter++).padStart(3,'0')}`;
 const lotW=13.6;
 const lotD=13.6;
 const w=8.8;
 const d=8.4;
 const h=spec.h||3.6;

 addAO(x,z,lotW*1.08,lotD*1.08);

 box(lotW,.12,lotD,lotFloorMat,0,.18,0,g,false);

 const innerX=-qx*(lotW/2-0.14);
 const innerZ=-qz*(lotD/2-0.14);
 box(0.28,0.68,lotD,dividerWallMat,innerX,0.50,0,g,true);
 box(lotW,0.68,0.28,dividerWallMat,0,0.50,innerZ,g,true);

 const bldgShiftZ=qz*1.35;
 let mainMesh;
 const localFrontFaceZ=bldgShiftZ+qz*(d/2);
 const awningZ=localFrontFaceZ+qz*0.48;

 if(spec.kindKey==='carwash'){
  box(w,.14,d,washWetFloorMat,0,.31,bldgShiftZ,g,false);
  mainMesh=box(3.1,3.2,d-.6,pharmacyWhiteMat,-qx*2.6,1.85,bldgShiftZ,g,true);
  box(5.2,.30,d-.4,washBlueMat,qx*1.5,3.45,bldgShiftZ,g,true);
  box(5.4,.14,d-.2,roofLightMat,qx*1.5,3.68,bldgShiftZ,g,true);
  for(const pz of [-3.1,0,3.1]){
   box(.24,3.2,.24,darkMetal,qx*3.8,1.75,bldgShiftZ+pz,g,true);
   box(.52,1.15,.52,pharmacyWhiteMat,qx*1.4,0.88,bldgShiftZ+pz,g,false);
  }
  box(5.3,.32,.18,pharmacyGreenMat,qx*1.5,3.46,bldgShiftZ+qz*(d/2-.06),g,false);
  box(.48,3.6,.48,washBlueMat,qx*4.8,2.0,bldgShiftZ+qz*4.8,g,true);
  pushMergedBox(mergedBuckets.frameConcrete,1.85,1.25,.12,x-qx*2.6,2.15,z+localFrontFaceZ+qz*0.06);
  pushMergedBox(mergedBuckets.glassWarm,1.62,1.05,.08,x-qx*2.6,2.15,z+localFrontFaceZ+qz*0.14);
 }else if(spec.kindKey==='workshop'){
  mainMesh=box(w,3.9,d,workshopBrickMat,0,2.15,bldgShiftZ,g,true);
  box(w+.55,.42,d+.55,roofMat,0,4.3,bldgShiftZ,g,true);
  box(w+.72,.20,d+.72,frameConcreteMat,0,4.55,bldgShiftZ,g,false);

  box(2.6,2.5,.14,workshopDoorMat,-2.1,1.55,localFrontFaceZ+qz*0.07,g,false);
  box(2.6,2.5,.14,workshopDoorMat,2.1,1.55,localFrontFaceZ+qz*0.07,g,false);

  pushMergedBox(mergedBuckets.frameConcrete,2.85,.22,.20,x-2.1,2.94,z+localFrontFaceZ+qz*0.11);
  pushMergedBox(mergedBuckets.frameConcrete,2.85,.22,.20,x+2.1,2.94,z+localFrontFaceZ+qz*0.11);
  pushMergedBox(mergedBuckets.frameConcrete,2.2,.85,.12,x,3.45,z+localFrontFaceZ+qz*0.06);
  pushMergedBox(mergedBuckets.glassWarm,1.95,.65,.08,x,3.45,z+localFrontFaceZ+qz*0.14);
  cylinder(.24,.30,2.2,darkMetal,-w*0.35,5.55,bldgShiftZ-d*0.25,g,8);
 }else if(spec.kindKey==='pharmacy'){
  mainMesh=box(w,3.7,d,pharmacyWhiteMat,0,2.04,bldgShiftZ,g,true);
  box(w+.45,.38,d+.45,roofLightMat,0,4.02,bldgShiftZ,g,true);
  box(w+.5,.38,.18,pharmacyGreenMat,0,3.72,bldgShiftZ+qz*(d/2+.16),g,false);

  const crossX=qx*(w/2+.14);
  const crossZ=bldgShiftZ+qz*(d/2+.16);
  box(.28,1.12,.22,pharmacyGreenMat,crossX,4.72,crossZ,g,false);
  box(1.12,.28,.18,pharmacyGreenMat,crossX,4.72,crossZ+qz*0.06,g,false);

  pushMergedBox(mergedBuckets.frameConcrete,5.42,2.12,.12,x,1.40,z+localFrontFaceZ+qz*0.06);
  pushMergedBox(mergedBuckets.glassWarm,5.16,1.88,.08,x,1.40,z+localFrontFaceZ+qz*0.14);
 }else if(spec.kindKey==='prison'){
  mainMesh=box(w,5.6,d,prisonWallMat,0,2.99,bldgShiftZ,g,true);
  box(w+.5,.4,d+.5,darkMetal,0,5.95,bldgShiftZ,g,true);
  box(w+.65,.25,d+.65,roofLightMat,0,6.18,bldgShiftZ,g,false);
  box(2.2,1.6,2.2,prisonWallMat,qx*2.2,7.0,bldgShiftZ-qz*2.0,g,true);
  box(2.5,.24,2.5,darkMetal,qx*2.2,7.9,bldgShiftZ-qz*2.0,g,false);
  for(const gx of [-2.5,-0.85,0.85,2.5]){
   pushMergedBox(mergedBuckets.darkDetails,.16,1.25,.10,x+gx,3.7,z+localFrontFaceZ+qz*0.06);
   pushMergedBox(mergedBuckets.glassWarm,.55,.85,.06,x+gx,2.1,z+localFrontFaceZ+qz*0.05);
  }
 }else{
  const wallMat=spec.wallMat||buildingMats[0];
  const awningMat=spec.awningMat||awningBlueMat;
  const isTwoStory=spec.floors>=2;
  const litShop=((Math.abs(Math.round(x+z))%5)!==0);
  const frontGlassMat=litShop?mergedBuckets.glassWarm:mergedBuckets.glass;

  mainMesh=box(w,h,d,wallMat,0,h/2+.19,bldgShiftZ,g,true);
  box(w+.52,.42,d+.52,roofMat,0,h+.36,bldgShiftZ,g,true);
  box(w+.68,.18,d+.68,frameWarmMat,0,h+.58,bldgShiftZ,g,false);
  box(w*.78,.32,1.08,awningMat,0,2.58,awningZ,g,true);

  pushMergedBox(mergedBuckets.frameWarm,w*.68,1.92,.12,x,1.32,z+localFrontFaceZ+qz*0.06);
  pushMergedBox(frontGlassMat,w*.62,1.72,.08,x,1.32,z+localFrontFaceZ+qz*0.14);

  if(isTwoStory){
   const upperWinBucket=((Math.abs(Math.round(x-z))%4)!==0)?mergedBuckets.glassWarm:mergedBuckets.glass;
   pushMergedBox(mergedBuckets.frameWarm,w*.66,1.62,.12,x,3.95,z+localFrontFaceZ+qz*0.06);
   pushMergedBox(upperWinBucket,w*.60,1.42,.08,x,3.95,z+localFrontFaceZ+qz*0.14);
  }
  addRooftopMechanicals(g,0,bldgShiftZ,w,d,h+.66,Math.abs(Math.round(x*2-z)));
 }

 mainMesh.userData={
  name:spec.name,
  meta:spec.meta,
  kind:spec.kind,
  desc:spec.desc,
  floors:spec.floors,
  id,
  style:0,
  isLowRise:true,
  colorHex:spec.colorHex
 };
 pickables.push(mainMesh);

 createSharpLabel(
  new THREE.Vector3(x,h+2.2,z+bldgShiftZ),
  `${spec.name}<small>${spec.kind.toUpperCase()}</small>`,
  'shop-label',
  id
 );

 return g;
}

const parkCenter={x:0,z:0};

const benches=[];
const _benchVec=new THREE.Vector3();

function addBenchFacing(x,z,y,faceX,faceZ){
 const rotY=Math.atan2(faceX,faceZ);
 _benchVec.set(0,0.34,0).applyAxisAngle(_upAxis,rotY);
 pushMergedBox(mergedBuckets.wood,2.1,.14,.62,x+_benchVec.x,y+_benchVec.y,z+_benchVec.z,rotY);

 _benchVec.set(0,0.52,-0.25).applyAxisAngle(_upAxis,rotY);
 pushMergedBox(mergedBuckets.wood,2.1,.28,.12,x+_benchVec.x,y+_benchVec.y,z+_benchVec.z,rotY);

 _benchVec.set(-0.78,0.17,0).applyAxisAngle(_upAxis,rotY);
 pushMergedBox(mergedBuckets.darkDetails,0.14,0.34,.56,x+_benchVec.x,y+_benchVec.y,z+_benchVec.z,rotY);

 _benchVec.set(0.78,0.17,0).applyAxisAngle(_upAxis,rotY);
 pushMergedBox(mergedBuckets.darkDetails,0.14,0.34,.56,x+_benchVec.x,y+_benchVec.y,z+_benchVec.z,rotY);

 benches.push({
  x,
  z,
  y:y+0.42,
  rotY,
  occupiedBy:null
 });
}

function makePark(x,z){
 pushMergedBox(mergedBuckets.curb,36.6,.24,36.6,x,.12,z);
 box(35.8,.24,35.8,plazaStoneMat,x,.14,z,scene,false);

 pushMergedBox(mergedBuckets.sidewalk,35.6,.06,4.2,x,.29,z);
 pushMergedBox(mergedBuckets.sidewalk,4.2,.06,35.6,x,.29,z);

 cylinder(7.6,7.9,.08,plazaStoneMat,x,.31,z,scene,36);
 cylinder(6.9,7.1,.04,plazaTrimMat,x,.36,z,scene,36);

 cylinder(3.75,3.95,.54,frameConcreteMat,x,.58,z,scene,32);
 cylinder(3.45,3.45,.08,waterMat,x,.87,z,scene,32);

 cylinder(1.85,2.05,.46,frameConcreteMat,x,.96,z,scene,28);
 cylinder(1.62,1.62,.08,waterMat,x,1.21,z,scene,28);

 cylinder(.72,.98,1.25,frameConcreteMat,x,1.44,z,scene,20);
 cylinder(.46,.16,1.10,foamMat,x,2.14,z,scene,16);

 const quadCenters=[[-9.8,-9.8],[9.8,-9.8],[-9.8,9.8],[9.8,9.8]];

 quadCenters.forEach(([qx,qz],qIdx)=>{
  const qWorldX=x+qx;
  const qWorldZ=z+qz;

  pushMergedBox(mergedBuckets.sidewalk,13.6,.06,13.6,qWorldX,.30,qWorldZ);

  const lawnSize=11.2;
  const halfLawn=lawnSize/2;

  box(lawnSize,.10,lawnSize,grassBrightMat,qWorldX,.38,qWorldZ,scene,true);

  pushMergedBox(mergedBuckets.curb,lawnSize+0.24,.14,.24,qWorldX,.40,qWorldZ-halfLawn);
  pushMergedBox(mergedBuckets.curb,lawnSize+0.24,.14,.24,qWorldX,.40,qWorldZ+halfLawn);
  pushMergedBox(mergedBuckets.curb,.24,.14,lawnSize+0.24,qWorldX-halfLawn,.40,qWorldZ);
  pushMergedBox(mergedBuckets.curb,.24,.14,lawnSize+0.24,qWorldX+halfLawn,.40,qWorldZ);

  const fMat1=flowerMats[qIdx%flowerMats.length];
  const fMat2=flowerMats[(qIdx+1)%flowerMats.length];
  const inwardX=qx<0?1:-1;
  const inwardZ=qz<0?1:-1;

  box(2.6,.08,2.6,fMat1,qWorldX+inwardX*2.4,.46,qWorldZ+inwardZ*2.4,scene,false);
  box(1.9,.08,1.9,fMat2,qWorldX-inwardX*2.8,.455,qWorldZ-inwardZ*2.8,scene,false);

  const shrub=new THREE.Mesh(leafGeo,leafMats[(qIdx+1)%leafMats.length]);
  shrub.position.set(qWorldX+inwardX*3.6,0.74,qWorldZ-inwardZ*1.2);
  shrub.scale.set(0.95,0.62,0.95);
  shrub.castShadow=true;
  shrub.receiveShadow=true;
  scene.add(shrub);

  makeTree(qWorldX-inwardX*1.2,qWorldZ+inwardZ*3.4,0.92);
  makeTree(qWorldX-inwardX*3.6,qWorldZ+inwardZ*1.6,0.82);

  const benchInwardZ=qWorldZ+(qz<0?halfLawn+0.65:-halfLawn-0.65);
  addBenchFacing(qWorldX,benchInwardZ,0.33,0,qz<0?1:-1);

  const benchInwardX=qWorldX+(qx<0?halfLawn+0.65:-halfLawn-0.65);
  addBenchFacing(benchInwardX,qWorldZ,0.33,qx<0?1:-1,0);
 });

 const pergX=x+13.8;
 const pergZ=z+13.8;
 pushMergedBox(mergedBuckets.sidewalk,4.4,.06,4.4,pergX,.30,pergZ);
 for(const px of [-1.6,1.6]){
  for(const pz of [-1.6,1.6]){
   pushMergedBox(mergedBuckets.wood,.22,2.5,.22,pergX+px,1.58,pergZ+pz);
  }
 }
 pushMergedBox(mergedBuckets.wood,3.8,.22,.28,pergX,2.88,pergZ-1.4);
 pushMergedBox(mergedBuckets.wood,3.8,.22,.28,pergX,2.88,pergZ);
 pushMergedBox(mergedBuckets.wood,3.8,.22,.28,pergX,2.88,pergZ+1.4);
 for(const rz of [-1.2,-0.4,0.4,1.2]){
  pushMergedBox(mergedBuckets.wood,.14,.16,3.9,pergX+rz,3.04,pergZ);
 }
 addBenchFacing(pergX-0.5,pergZ-0.5,0.33,-0.7,-0.7);

 addBenchFacing(x,z-8.4,0.32,0,1);
 addBenchFacing(x,z+8.4,0.32,0,-1);
 addBenchFacing(x-8.4,z,0.32,1,0);
 addBenchFacing(x+8.4,z,0.32,-1,0);

 createSharpLabel(
  new THREE.Vector3(x,5.4,z),
  `PRAÇA CENTRAL<small>ÁREA VERDE · D09</small>`,
  'park-label',
  null
 );
}

makePark(parkCenter.x,parkCenter.z);

const blocks=[];
for(const x of blockCenters){
 for(const z of blockCenters){
  if(x===parkCenter.x && z===parkCenter.z) continue;
  blocks.push([x,z]);
 }
}

blocks.forEach(([bx,bz],bIdx)=>{
 const isCivicBlock=(
  (bx===-96 && bz===-96) ||
  (bx===96 && bz===-48) ||
  (bx===-96 && bz===48)
 );

 pushMergedBox(mergedBuckets.sidewalk,36.2,.14,36.2,bx,.09,bz);
 box(32.4,.12,32.4,grassMat,bx,.12,bz,scene,false);

 if(!isCivicBlock){
  box(32.4,0.72,0.34,dividerWallMat,bx,0.54,bz,scene,true);
  box(0.34,0.72,32.4,dividerWallMat,bx,0.54,bz,scene,true);
 }

 addBenchFacing(bx+4.5,bz-16.4,0.16,0,-1);
 addBenchFacing(bx-4.5,bz+16.4,0.16,0,1);
 if(bIdx%2===0){
  addBenchFacing(bx-16.4,bz+4.5,0.16,-1,0);
 }else{
  addBenchFacing(bx+16.4,bz-4.5,0.16,1,0);
 }
});

const civicSpecs=[
 {key:'delegacia',x:-96,z:-96,name:'Delegacia',meta:'SEGURANÇA PÚBLICA',kind:'Policial',floors:4,desc:'Unidade policial com torre de rádio, sala de registro e pátio de viaturas.',colorHex:'#142a47'},
 {key:'tribunal',x:96,z:-48,name:'Tribunal',meta:'PODER JUDICIÁRIO',kind:'Judiciário',floors:6,desc:'Sede judicial com colunata frontal, plenários e câmaras de julgamento.',colorHex:'#e8e0d2'},
 {key:'prefeitura',x:-96,z:48,name:'Prefeitura',meta:'ADMINISTRAÇÃO MUNICIPAL',kind:'Executivo',floors:5,desc:'Sede do governo municipal, gabinete e atendimento administrativo.',colorHex:'#f5efe4'}
];
civicSpecs.forEach(c=>makeCivicLandmark(c.x,c.z,c.key,c.name,c.meta,c.kind,c.floors,c.desc,c.colorHex));

const tallEstablishments=[
 {name:'Banco',meta:'INSTITUIÇÃO FINANCEIRA',kind:'Financeiro',floors:7,h:23,desc:'Agência bancária e torre administrativa de serviços financeiros.',mat:buildingMats[3]},
 {name:'Hospital',meta:'COMPLEXO HOSPITALAR',kind:'Saúde',floors:8,h:25,desc:'Hospital geral com pronto-socorro, internação e centro cirúrgico.',mat:buildingMats[0],isGlass:true},
 {name:'Hotel',meta:'HOSPEDAGEM URBANA',kind:'Hotelaria',floors:6,h:21,desc:'Hotel urbano com recepção, quartos e salão de eventos.',mat:buildingMats[1]},
 {name:'Shopping center',meta:'CENTRO COMERCIAL',kind:'Comercial',floors:4,h:15,desc:'Centro comercial com lojas, praça de alimentação e estacionamento.',mat:buildingMats[4],isGlass:true},
 {name:'Seguradora',meta:'SERVIÇOS FINANCEIROS',kind:'Seguros',floors:6,h:20,desc:'Edifício comercial de corretora de seguros e escritórios.',mat:buildingMats[5],isGlass:true},
 {name:'Clínica Médica',meta:'SAÚDE & CONSULTÓRIOS',kind:'Saúde',floors:5,h:17,desc:'Centro médico com consultórios particulares e exames.',mat:buildingMats[0]},
 {name:'Escritório Contábil',meta:'CONTABILIDADE & FISCAL',kind:'Serviços',floors:5,h:16,desc:'Prédio de escritórios contábeis, auditoria e serviços fiscais.',mat:buildingMats[2]},
 {name:'Edifício Comercial',meta:'ESCRITÓRIOS & SALAS',kind:'Comercial',floors:6,h:19,desc:'Edifício corporativo com salas comerciais e atendimento ao público.',mat:buildingMats[3],isGlass:true}
];

const mediumEstablishments=[
 {name:'Edifício Residencial',meta:'HABITAÇÃO URBANA',kind:'Residencial',floors:4,h:12.5,desc:'Prédio residencial de médio porte com apartamentos e portaria.',mat:buildingMats[1]},
 {name:'Centro Empresarial',meta:'SALAS COMERCIAIS',kind:'Comercial',floors:3,h:10.5,desc:'Edifício comercial com escritórios, consultórios e recepção térrea.',mat:buildingMats[0]},
 {name:'Faculdade',meta:'ENSINO SUPERIOR',kind:'Educação',floors:4,h:13.0,desc:'Campus urbano com salas de aula, biblioteca e auditório.',mat:buildingMats[3]},
 {name:'Escola Técnica',meta:'EDUCAÇÃO PROFISSIONAL',kind:'Educação',floors:3,h:10.8,desc:'Unidade de ensino técnico com laboratórios e salas administrativas.',mat:buildingMats[2]},
 {name:'Policlínica',meta:'ATENDIMENTO MÉDICO',kind:'Saúde',floors:3,h:11.0,desc:'Unidade médica de especialidades, exames laboratoriais e triagem.',mat:buildingMats[4]},
 {name:'Biblioteca Municipal',meta:'ACERVO & CULTURA',kind:'Cultura',floors:3,h:10.5,desc:'Espaço público de leitura, acervo geral e salas de estudo.',mat:buildingMats[1]},
 {name:'Galeria Comercial',meta:'LOJAS & SERVIÇOS',kind:'Comercial',floors:3,h:10.2,desc:'Galeria de múltiplos pavimentos com lojas e serviços variados.',mat:buildingMats[0]},
 {name:'Condomínio Central',meta:'EDIFÍCIO MISTO',kind:'Residencial',floors:4,h:12.8,desc:'Condomínio urbano de quatro pavimentos com acesso pela calçada.',mat:buildingMats[2]},
 {name:'Coworking',meta:'ESCRITÓRIOS COMPARTILHADOS',kind:'Serviços',floors:3,h:10.6,desc:'Prédio moderno para empresas, reuniões e estações de trabalho.',mat:buildingMats[3]},
 {name:'Centro Cultural',meta:'ARTE & EXPOSIÇÕES',kind:'Cultura',floors:4,h:12.2,desc:'Centro cultural com exposições, oficinas e espaço comunitário.',mat:buildingMats[4]}
];

const minorEstablishments=[
 {kindKey:'market',name:'Supermercado',meta:'VAREJO ALIMENTAR',kind:'Mercado',floors:1,h:3.8,desc:'Supermercado de bairro com corredores de mantimentos, padaria e frios.',wallMat:buildingMats[1],awningMat:awningGreenMat,colorHex:'#d4b692'},
 {kindKey:'cafe',name:'Restaurante',meta:'GASTRONOMIA',kind:'Restaurante',floors:1,h:3.6,desc:'Restaurante com refeições completas, salão e saída para a calçada.',wallMat:cafeWarmMat,awningMat:awningOrangeMat,colorHex:'#d9a773'},
 {kindKey:'cafe',name:'Bar',meta:'VIDA NOTURNA',kind:'Bar',floors:1,h:3.5,desc:'Bar de bairro com porções, bebidas e área voltada para a rua.',wallMat:buildingMats[2],awningMat:awningRedMat,colorHex:'#c98258'},
 {kindKey:'cafe',name:'Boate',meta:'ENTRETENIMENTO',kind:'Casa Noturna',floors:2,h:5.8,desc:'Espaço noturno com música, bar e acesso direto pela via.',wallMat:buildingMats[5],awningMat:awningBlueMat,colorHex:'#235663'},
 {kindKey:'carwash',name:'Posto de gasolina',meta:'ABASTECIMENTO',kind:'Combustíveis',floors:1,h:3.6,desc:'Posto de abastecimento com bombas, loja de apoio e acesso pela rua.',colorHex:'#0284c7'},
 {kindKey:'workshop',name:'Oficina mecânica',meta:'MANUTENÇÃO',kind:'Oficina',floors:1,h:4.0,desc:'Oficina automotiva para revisão mecânica, elétrica e troca de peças.',colorHex:'#b86240'},
 {kindKey:'market',name:'Concessionária',meta:'VEÍCULOS',kind:'Automóveis',floors:1,h:4.2,desc:'Showroom de automóveis com vitrine ampla e pátio de exposição.',wallMat:pharmacyWhiteMat,awningMat:awningBlueMat,colorHex:'#f1f5f9'},
 {kindKey:'pharmacy',name:'Farmácia',meta:'SAÚDE & DROGARIA',kind:'Farmácia',floors:1,h:3.8,desc:'Farmácia com medicamentos, higiene e atendimento rápido na esquina.',colorHex:'#f1f5f9'},
 {kindKey:'market',name:'Academia',meta:'FITNESS & SAÚDE',kind:'Academia',floors:1,h:4.0,desc:'Academia de musculação e condicionamento físico com acesso direto à rua.',wallMat:buildingMats[3],awningMat:awningGreenMat,colorHex:'#b2c7c9'},
 {kindKey:'cafe',name:'Motel',meta:'HOSPEDAGEM',kind:'Motel',floors:2,h:5.6,desc:'Unidade de hospedagem com suítes e acesso pelas vias da cidade.',wallMat:buildingMats[1],awningMat:awningRedMat,colorHex:'#d4b692'},
 {kindKey:'workshop',name:'Galpão industrial',meta:'ARMAZENAGEM',kind:'Logística',floors:1,h:4.6,desc:'Galpão amplo para estocagem de cargas e operações industriais leves.',colorHex:'#b86240'},
 {kindKey:'workshop',name:'Fábrica',meta:'PRODUÇÃO INDUSTRIAL',kind:'Indústria',floors:2,h:6.2,desc:'Planta fabril com área de produção, carga e descarga.',colorHex:'#b86240'},
 {kindKey:'workshop',name:'Transportadora',meta:'FRETES & CARGAS',kind:'Transporte',floors:1,h:4.3,desc:'Base de expedição e logística rodoviária conectada às avenidas.',colorHex:'#b86240'},
 {kindKey:'pharmacy',name:'Loja de conveniência',meta:'CONVENIÊNCIA',kind:'Conveniência',floors:1,h:3.6,desc:'Loja rápida com bebidas geladas, lanches e itens essenciais.',colorHex:'#f1f5f9'},
 {kindKey:'cafe',name:'Barbearia',meta:'ESTÉTICA MASCULINA',kind:'Barbearia',floors:1,h:3.5,desc:'Barbearia com cortes clássicos, barba e fachada voltada para a rua.',colorHex:'#d9a773'},
 {kindKey:'market',name:'Loja de eletrônicos',meta:'TECNOLOGIA',kind:'Eletrônicos',floors:1,h:3.7,desc:'Comércio de aparelhos eletrônicos, cabos, celulares e acessórios.',wallMat:buildingMats[4],awningMat:awningBlueMat,colorHex:'#c4c8c9'},
 {kindKey:'prison',name:'Presídio',meta:'SISTEMA PRISIONAL',kind:'Penitenciária',floors:2,h:5.8,desc:'Unidade prisional de segurança com muralhas perimetrais e pátio interno.',colorHex:'#525b60'},
 {kindKey:'carwash',name:'Lava Jato',meta:'LAVAGEM AUTOMOTIVA',kind:'Lava Jato',floors:1,h:3.6,desc:'Box de lavagem veicular com pista molhada e saída livre para a rua.',colorHex:'#0284c7'},
 {kindKey:'cafe',name:'Padaria',meta:'PANIFICAÇÃO & CAFÉ',kind:'Padaria',floors:1,h:3.6,desc:'Padaria e confeitaria de bairro com pães frescos, bolos e café.',wallMat:cafeWarmMat,awningMat:awningOrangeMat,colorHex:'#d9a773'},
 {kindKey:'market',name:'Joalheria',meta:'RELÓGIOS & JOIAS',kind:'Joalheria',floors:1,h:3.7,desc:'Loja especializada em alianças, relógios e peças de ourivesaria.',wallMat:pharmacyWhiteMat,awningMat:awningBlueMat,colorHex:'#f1f5f9'},
 {kindKey:'market',name:'Loja de Roupas',meta:'VESTUÁRIO & MODA',kind:'Vestuário',floors:1,h:3.7,desc:'Loja de roupas casuais, sociais e acessórios.',wallMat:buildingMats[1],awningMat:awningRedMat,colorHex:'#d4b692'},
 {kindKey:'pharmacy',name:'Pet Shop',meta:'ANIMAIS & RAÇÕES',kind:'Pet Shop',floors:1,h:3.6,desc:'Loja de rações, acessórios para animais e banho e tosa.',colorHex:'#f1f5f9'},
 {kindKey:'market',name:'Cartório',meta:'REGISTRO CIVIL',kind:'Cartório',floors:1,h:3.9,desc:'Cartório de notas, autenticações e registros de imóveis.',wallMat:buildingMats[4],awningMat:awningGreenMat,colorHex:'#c4c8c9'},
 {kindKey:'market',name:'Imobiliária',meta:'COMPRA & LOCAÇÃO',kind:'Imobiliária',floors:1,h:3.7,desc:'Escritório de venda, aluguel e administração de imóveis.',wallMat:buildingMats[3],awningMat:awningBlueMat,colorHex:'#b2c7c9'},
 {kindKey:'workshop',name:'Gráfica',meta:'IMPRESSÃO & EDITORIAL',kind:'Gráfica',floors:1,h:4.0,desc:'Gráfica rápida e offset para impressos comerciais e embalagens.',colorHex:'#b86240'},
 {kindKey:'market',name:'Livraria',meta:'LIVROS & PAPELARIA',kind:'Livraria',floors:1,h:3.6,desc:'Livraria de rua com livros, cadernos, revistas e materiais de escritório.',wallMat:buildingMats[1],awningMat:awningGreenMat,colorHex:'#d4b692'},
 {kindKey:'pharmacy',name:'Lavanderia',meta:'LAVAGEM & SECAGEM',kind:'Lavanderia',floors:1,h:3.6,desc:'Lavanderia comercial com máquinas de lavar, secar e passar roupas.',colorHex:'#f1f5f9'},
 {kindKey:'market',name:'Açougue',meta:'CARNES & CORTES',kind:'Açougue',floors:1,h:3.6,desc:'Açougue de bairro com cortes bovinos, suínos, aves e frios.',wallMat:buildingMats[2],awningMat:awningRedMat,colorHex:'#c98258'},
 {kindKey:'market',name:'Ótica',meta:'ÓCULOS & LENTES',kind:'Ótica',floors:1,h:3.6,desc:'Ótica com armações de grau, óculos de sol e lentes corretivas.',wallMat:buildingMats[3],awningMat:awningBlueMat,colorHex:'#b2c7c9'},
 {kindKey:'cafe',name:'Sorveteria',meta:'SORVETES & AÇAÍ',kind:'Sorveteria',floors:1,h:3.5,desc:'Sorveteria com picolés, massas, açaí e mesas na calçada.',wallMat:cafeWarmMat,awningMat:awningOrangeMat,colorHex:'#d9a773'},
 {kindKey:'workshop',name:'Depósito de Materiais',meta:'CONSTRUÇÃO & REFORMA',kind:'Construção',floors:1,h:4.2,desc:'Depósito de cimento, tijolos, ferragens e materiais de obra.',colorHex:'#b86240'},
 {kindKey:'pharmacy',name:'Clínica Odontológica',meta:'SAÚDE BUCAL',kind:'Odontologia',floors:1,h:3.8,desc:'Clínica odontológica com consultórios e atendimento clínico.',colorHex:'#f1f5f9'}
];

let tallIdx=0;
let medIdx=0;
let minorIdx=0;

blocks.forEach(([bx,bz],bIdx)=>{
 const isCivicBlock=(
  (bx===-96 && bz===-96) ||
  (bx===96 && bz===-48) ||
  (bx===-96 && bz===48)
 );
 if(isCivicBlock) return;

 const pattern=bIdx%3;

 if(pattern===0){
  const t=tallEstablishments[tallIdx++%tallEstablishments.length];
  makeTallBuilding(bx-8.8,bz-8.8,9.8,9.8,t.h,t,-1);

  const med=mediumEstablishments[medIdx++%mediumEstablishments.length];
  makeMediumBuilding(bx+8.8,bz-8.8,9.6,9.6,med.h,med,-1);

  const m1=minorEstablishments[minorIdx++%minorEstablishments.length];
  const m2=minorEstablishments[minorIdx++%minorEstablishments.length];
  makeEstablishmentLot(bx-8.8,bz+8.8,m1,-1,1);
  makeEstablishmentLot(bx+8.8,bz+8.8,m2,1,1);
 }else if(pattern===1){
  const m1=minorEstablishments[minorIdx++%minorEstablishments.length];
  makeEstablishmentLot(bx-8.8,bz-8.8,m1,-1,-1);

  const med=mediumEstablishments[medIdx++%mediumEstablishments.length];
  makeMediumBuilding(bx+8.8,bz-8.8,9.6,9.6,med.h,med,-1);

  const m3=minorEstablishments[minorIdx++%minorEstablishments.length];
  makeEstablishmentLot(bx-8.8,bz+8.8,m3,-1,1);

  const t=tallEstablishments[tallIdx++%tallEstablishments.length];
  makeTallBuilding(bx+8.8,bz+8.8,9.4,9.4,Math.min(18,t.h),t,1);
 }else{
  const med=mediumEstablishments[medIdx++%mediumEstablishments.length];
  makeMediumBuilding(bx-8.8,bz-8.8,9.6,9.6,med.h,med,-1);

  const t=tallEstablishments[tallIdx++%tallEstablishments.length];
  makeTallBuilding(bx+8.8,bz-8.8,9.8,9.8,t.h,t,-1);

  const m1=minorEstablishments[minorIdx++%minorEstablishments.length];
  const m2=minorEstablishments[minorIdx++%minorEstablishments.length];
  makeEstablishmentLot(bx-8.8,bz+8.8,m1,-1,1);
  makeEstablishmentLot(bx+8.8,bz+8.8,m2,1,1);
 }
});

addBenchFacing(-72,126.5,0.12,0,-1);
addBenchFacing(0,126.5,0.12,0,-1);
addBenchFacing(72,126.5,0.12,0,-1);
addBenchFacing(-72,-126.5,0.12,0,1);
addBenchFacing(0,-126.5,0.12,0,1);
addBenchFacing(72,-126.5,0.12,0,1);
addBenchFacing(-126.5,-72,0.12,1,0);
addBenchFacing(-126.5,0,0.12,1,0);
addBenchFacing(-126.5,72,0.12,1,0);
addBenchFacing(126.5,-72,0.12,-1,0);
addBenchFacing(126.5,0,0.12,-1,0);
addBenchFacing(126.5,72,0.12,-1,0);

const nearIntersection=(v)=>roadAxes.some(r=>Math.abs(v-r)<8.2);
const insidePark=(x,z)=>Math.abs(x-parkCenter.x)<18.4 && Math.abs(z-parkCenter.z)<18.4;

function addSubtleHalo(lx,lz){
 const sp=new THREE.Sprite(subtleHaloMat);
 sp.position.set(lx,3.95,lz);
 sp.scale.set(2.4,2.4,1);
 scene.add(sp);
 streetLampHalos.push(sp);
}

roadAxes.forEach(axis=>{
 for(let p=-120;p<=120;p+=12){
  if(nearIntersection(p)) continue;

  makeTree(p,axis,.44);
  makeTree(axis,p,.44);

  const isLampSlot=(Math.abs(p)%24===0);

  for(const side of [-5.95,5.95]){
   const perp=axis+side;

   if(!isLampSlot){
    if(!insidePark(p,perp)){
     makeTree(p,perp,.58);
    }
    if(!insidePark(perp,p)){
     makeTree(perp,p,.58);
    }
   }

   if(isLampSlot){
    const curb=axis+(side>0?5.35:-5.35);
    const lx=p;
    const lz=curb+(side>0?-.32:.32);
    cylinder(.07,.11,4.0,darkMetal,lx,2.0,curb,scene,8);
    const bulb=box(.96,.24,.4,lampOffMat,lx,4.0,lz,scene,false);
    streetLampBulbs.push(bulb);
    addSubtleHalo(lx,lz);
   }
  }
 }
});

for(const rx of [-72,-24,24,72]){
 for(const rz of [-72,-24,24,72]){
  const pl=new THREE.PointLight(0xffcf6b,0,76,0.88);
  pl.position.set(rx,5.5,rz);
  pl.castShadow=false;
  scene.add(pl);
  nightPointLights.push(pl);
 }
}

for(const p of [-96,0,96]){
 for(const edge of [-123,123]){
  const plZ=new THREE.PointLight(0xffcf6b,0,74,0.88);
  plZ.position.set(p,4.8,edge);
  plZ.castShadow=false;
  scene.add(plZ);
  nightPointLights.push(plZ);

  const plX=new THREE.PointLight(0xffcf6b,0,74,0.88);
  plX.position.set(edge,4.8,p);
  plX.castShadow=false;
  scene.add(plX);
  nightPointLights.push(plX);
 }
}

for(const edge of [-120,120]){
 for(const p of [-96,-48,0,48,96]){
  const outZ=edge+(edge>0?5.35:-5.35);
  const lzH=outZ+(edge>0?-.32:.32);
  cylinder(.07,.11,4.0,darkMetal,p,2.0,outZ,scene,8);
  const bulbH=box(.96,.24,.4,lampOffMat,p,4.0,lzH,scene,false);
  streetLampBulbs.push(bulbH);
  addSubtleHalo(p,lzH);

  const outX=edge+(edge>0?5.35:-5.35);
  const lxV=outX+(edge>0?-.32:.32);
  cylinder(.07,.11,4.0,darkMetal,outX,2.0,p,scene,8);
  const bulbV=box(.96,.24,.4,lampOffMat,lxV,4.0,p,scene,false);
  streetLampBulbs.push(bulbV);
  addSubtleHalo(lxV,p);
 }
}

for(const qx of [-120,120]){
 for(const qz of [-120,120]){
  const postX=qx+(qx>0?6.2:-6.2);
  const postZ=qz+(qz>0?6.2:-6.2);
  cylinder(.08,.12,4.2,darkMetal,postX,2.1,postZ,scene,8);
  const cBulb=box(1.05,.25,.42,lampOffMat,postX,4.2,postZ,scene,false);
  streetLampBulbs.push(cBulb);
  addSubtleHalo(postX,postZ);
 }
}

const RAIN_COUNT=1150;
const rainPositions=new Float32Array(RAIN_COUNT*6);
const rainSeeds=new Float32Array(RAIN_COUNT);

function resetRainDrop(i,randomY=false){
 const x=(Math.random()*2-1)*160;
 const z=(Math.random()*2-1)*160;
 const y=randomY?(Math.random()*56+1):(48+Math.random()*14);
 const len=1.35+Math.random()*0.65;
 const tiltX=-0.38;
 const tiltZ=-0.16;

 const idx=i*6;
 rainPositions[idx]=x;
 rainPositions[idx+1]=y;
 rainPositions[idx+2]=z;
 rainPositions[idx+3]=x+tiltX*len;
 rainPositions[idx+4]=y-len;
 rainPositions[idx+5]=z+tiltZ*len;
 rainSeeds[i]=0.85+Math.random()*0.35;
}

for(let i=0;i<RAIN_COUNT;i++){
 resetRainDrop(i,true);
}

const rainGeo=new THREE.BufferGeometry();
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainMat=new THREE.LineBasicMaterial({
 color:0xaad4f5,
 transparent:true,
 opacity:0,
 depthWrite:false
});
const rainLines=new THREE.LineSegments(rainGeo,rainMat);
rainLines.visible=false;
rainLines.frustumCulled=false;
scene.add(rainLines);

let rainEnabled=false;
let rainMix=0;

function updateRain(delta){
 const targetMix=rainEnabled?1:0;
 rainMix+=(targetMix-rainMix)*Math.min(1,delta*3.5);

 rainMat.opacity=rainMix*0.32;
 rainLines.visible=rainMix>0.015;

 roadMat.roughness=0.82-rainMix*0.28;
 roadMat.metalness=0.08+rainMix*0.20;
 sidewalkMat.roughness=0.87-rainMix*0.18;

 if(!rainLines.visible) return;

 const fallSpeed=44*rainMix;
 const windX=-16.5*rainMix;
 const windZ=-7.0*rainMix;
 const posAttr=rainGeo.getAttribute('position');
 const arr=posAttr.array;

 for(let i=0;i<RAIN_COUNT;i++){
  const sp=rainSeeds[i];
  const dx=windX*sp*delta;
  const dy=-fallSpeed*sp*delta;
  const dz=windZ*sp*delta;

  const idx=i*6;
  arr[idx]+=dx;
  arr[idx+1]+=dy;
  arr[idx+2]+=dz;
  arr[idx+3]+=dx;
  arr[idx+4]+=dy;
  arr[idx+5]+=dz;

  if(arr[idx+4]<=0.05 || Math.abs(arr[idx])>170 || Math.abs(arr[idx+2])>170){
   resetRainDrop(i,false);
  }
 }

 posAttr.needsUpdate=true;
}

const shirtPalette=[0x38bdf8,0xf97316,0xfacc15,0xa855f7,0x22c55e,0xf43f5e,0xffffff,0x60a5fa];
const umbrellaPalette=[0xef4444,0x0ea5e9,0xfacc15,0xa855f7,0x10b981,0xf97316];
const pantsPalette=[0x1e293b,0x334155,0x18181b,0x292524];
const skinPalette=[0xf1c27d,0xe0ac69,0x8d5524,0xc68642];
const pedMaterials=shirtPalette.map(c=>mat(c,0.72));
const umbrellaMaterials=umbrellaPalette.map(c=>mat(c,0.55));
const pantsMaterials=pantsPalette.map(c=>mat(c,0.85));
const skinMaterials=skinPalette.map(c=>mat(c,0.75));
const umbrellaCanopyGeo=new THREE.ConeGeometry(0.68,0.34,10);
const pedestrians=[];

const FOUNTAIN_CENTER_X=parkCenter.x;
const FOUNTAIN_CENTER_Z=parkCenter.z;
const FOUNTAIN_CLEAR_RADIUS=4.8;
const FOUNTAIN_CLEAR_RADIUS_SQ=FOUNTAIN_CLEAR_RADIUS*FOUNTAIN_CLEAR_RADIUS;

function isBlockedByFountain(x,z){
 const dx=x-FOUNTAIN_CENTER_X;
 const dz=z-FOUNTAIN_CENTER_Z;
 return (dx*dx+dz*dz)<FOUNTAIN_CLEAR_RADIUS_SQ;
}

function createPedestrian(waypoints,speed,colorIdx,scale=1.14,loop=true,initialWp=0){
 const g=new THREE.Group();
 g.scale.setScalar(scale);
 scene.add(g);

 const shirtMat=pedMaterials[colorIdx%pedMaterials.length];
 const legMat=pantsMaterials[colorIdx%pantsMaterials.length];
 const headMat=skinMaterials[colorIdx%skinMaterials.length];
 const umbMat=umbrellaMaterials[colorIdx%umbrellaMaterials.length];

 box(0.42,0.58,0.26,shirtMat,0,0.84,0,g,false);
 box(0.28,0.28,0.28,headMat,0,1.28,0,g,false);

 const leftLeg=box(0.15,0.52,0.16,legMat,-0.10,0.26,0,g,false);
 const rightLeg=box(0.15,0.52,0.16,legMat,0.10,0.26,0,g,false);
 const leftArm=box(0.12,0.46,0.13,shirtMat,-0.28,0.86,0,g,false);
 const rightArm=box(0.12,0.46,0.13,shirtMat,0.28,0.86,0,g,false);

 const umbrellaGroup=new THREE.Group();
 umbrellaGroup.position.set(0.18,0.95,0.08);
 umbrellaGroup.visible=false;
 const shaft=new THREE.Mesh(unitCyl,darkMetal);
 shaft.scale.set(0.022,1.15,0.022);
 shaft.position.set(0,0.55,0);
 umbrellaGroup.add(shaft);
 const canopy=new THREE.Mesh(umbrellaCanopyGeo,umbMat);
 canopy.position.set(0,1.12,0);
 umbrellaGroup.add(canopy);
 g.add(umbrellaGroup);

 const startPt=waypoints[initialWp%waypoints.length];
 const nextPt=waypoints[(initialWp+1)%waypoints.length];

 const ped={
  group:g,
  leftLeg,
  rightLeg,
  leftArm,
  rightArm,
  umbrellaGroup,
  waypoints,
  wpIndex:initialWp%waypoints.length,
  loop,
  pos:new THREE.Vector3(startPt.x,startPt.y,startPt.z),
  speed:speed||1.15,
  stridePhase:Math.random()*Math.PI*2,
  state:'walking',
  restTimer:0,
  restCooldown:1.5+Math.random()*2.5,
  currentBench:null,
  pendingBench:null
 };

 g.position.copy(ped.pos);
 if(nextPt){
  g.rotation.y=Math.atan2(nextPt.x-startPt.x,nextPt.z-startPt.z);
 }

 pedestrians.push(ped);
}

function buildBlockSidewalkLoop(bx,bz,y=0.17){
 const r=17.3;
 return [
  {x:bx-r,y,z:bz-r},
  {x:bx+r,y,z:bz-r},
  {x:bx+r,y,z:bz+r},
  {x:bx-r,y,z:bz+r}
 ];
}

function buildParkExitRoute(){
 const px=parkCenter.x;
 const pz=parkCenter.z;
 return [
  {x:px-1.1,y:0.39,z:pz-16.5},
  {x:px-1.1,y:0.39,z:pz-6.5},
  {x:px-6.5,y:0.39,z:pz-1.1},
  {x:px-16.5,y:0.39,z:pz-1.1},
  {x:px-16.5,y:0.39,z:pz+1.1},
  {x:px-6.5,y:0.39,z:pz+1.1},
  {x:px-1.1,y:0.39,z:pz+6.5},
  {x:px-1.1,y:0.39,z:17.5},
  {x:0,y:0.17,z:30.7},
  {x:30.7,y:0.17,z:30.7},
  {x:65.3,y:0.17,z:30.7},
  {x:65.3,y:0.17,z:65.3},
  {x:30.7,y:0.17,z:65.3},
  {x:0,y:0.17,z:30.7},
  {x:px+1.1,y:0.39,z:17.5},
  {x:px+1.1,y:0.39,z:pz+6.5},
  {x:px+6.5,y:0.39,z:pz+1.1},
  {x:px+16.5,y:0.39,z:pz+1.1},
  {x:px+16.5,y:0.39,z:pz-1.1},
  {x:px+6.5,y:0.39,z:pz-1.1},
  {x:px+1.1,y:0.39,z:pz-6.5}
 ];
}

function buildPerimeterRoutes(){
 return [
  [
   {x:-110,y:0.14,z:126.5},
   {x:-36,y:0.14,z:126.5},
   {x:36,y:0.14,z:126.5},
   {x:110,y:0.14,z:126.5},
   {x:36,y:0.14,z:126.5},
   {x:-36,y:0.14,z:126.5}
  ],
  [
   {x:110,y:0.14,z:-126.5},
   {x:36,y:0.14,z:-126.5},
   {x:-36,y:0.14,z:-126.5},
   {x:-110,y:0.14,z:-126.5},
   {x:-36,y:0.14,z:-126.5},
   {x:36,y:0.14,z:-126.5}
  ],
  [
   {x:-126.5,y:0.14,z:110},
   {x:-126.5,y:0.14,z:36},
   {x:-126.5,y:0.14,z:-36},
   {x:-126.5,y:0.14,z:-110},
   {x:-126.5,y:0.14,z:-36},
   {x:-126.5,y:0.14,z:36}
  ],
  [
   {x:126.5,y:0.14,z:-110},
   {x:126.5,y:0.14,z:-36},
   {x:126.5,y:0.14,z:36},
   {x:126.5,y:0.14,z:110},
   {x:126.5,y:0.14,z:36},
   {x:126.5,y:0.14,z:-36}
  ]
 ];
}

const perimeterLoops=buildPerimeterRoutes();

const walkConfigs=[
 {pts:buildParkExitRoute(),spd:1.15,col:0,wp:0},
 {pts:buildParkExitRoute(),spd:1.05,col:2,wp:3},
 {pts:buildParkExitRoute(),spd:1.20,col:5,wp:6},
 {pts:buildParkExitRoute(),spd:1.00,col:7,wp:9},
 {pts:buildParkExitRoute(),spd:1.12,col:3,wp:12},
 {pts:buildParkExitRoute(),spd:1.08,col:6,wp:15},

 {pts:perimeterLoops[0],spd:1.12,col:1,wp:0},
 {pts:perimeterLoops[0],spd:1.22,col:4,wp:2},
 {pts:perimeterLoops[0],spd:1.06,col:6,wp:4},
 {pts:perimeterLoops[1],spd:1.08,col:3,wp:0},
 {pts:perimeterLoops[1],spd:1.18,col:6,wp:2},
 {pts:perimeterLoops[1],spd:1.04,col:1,wp:4},
 {pts:perimeterLoops[2],spd:1.14,col:0,wp:0},
 {pts:perimeterLoops[2],spd:1.04,col:5,wp:2},
 {pts:perimeterLoops[2],spd:1.16,col:2,wp:4},
 {pts:perimeterLoops[3],spd:1.16,col:2,wp:0},
 {pts:perimeterLoops[3],spd:1.06,col:7,wp:2},
 {pts:perimeterLoops[3],spd:1.12,col:4,wp:4}
];

blocks.forEach(([bx,bz],idx)=>{
 walkConfigs.push({pts:buildBlockSidewalkLoop(bx,bz),spd:1.06+(idx%4)*0.04,col:idx%8,wp:idx%4});
 if(idx%2===0){
  walkConfigs.push({pts:buildBlockSidewalkLoop(bx,bz),spd:1.12+(idx%3)*0.03,col:(idx+3)%8,wp:(idx+2)%4});
 }
});

walkConfigs.forEach(cfg=>createPedestrian(cfg.pts,cfg.spd,cfg.col,1.14,true,cfg.wp));

const BENCH_SEARCH_RADIUS_SQ=2.25*2.25;

function findCandidateBench(ped){
 if(ped.restCooldown>0) return null;
 let best=null;
 let bestDistSq=BENCH_SEARCH_RADIUS_SQ;
 for(let i=0;i<benches.length;i++){
  const b=benches[i];
  if(b.occupiedBy && b.occupiedBy!==ped) continue;
  const dx=ped.pos.x-b.x;
  const dz=ped.pos.z-b.z;
  const distSq=dx*dx+dz*dz;
  if(distSq<bestDistSq){
   bestDistSq=distSq;
   best=b;
  }
 }
 return best;
}

function updatePedestrians(delta){
 const rainPaceFactor=1-rainMix*0.38;
 const hasUmbrella=rainMix>0.12;

 for(let i=0;i<pedestrians.length;i++){
  const p=pedestrians[i];
  p.umbrellaGroup.visible=hasUmbrella;

  if(p.restCooldown>0){
   p.restCooldown-=delta;
  }

  if(p.state==='sitting'){
   p.restTimer-=delta;
   p.leftLeg.rotation.x=-Math.PI*0.35;
   p.rightLeg.rotation.x=-Math.PI*0.35;
   p.leftArm.rotation.x=-0.15;
   p.rightArm.rotation.x=-0.15;
   if(p.currentBench){
    p.group.position.set(p.currentBench.x,p.currentBench.y-0.12,p.currentBench.z);
    p.group.rotation.y=p.currentBench.rotY;
   }
   if(p.restTimer<=0){
    if(p.currentBench && p.currentBench.occupiedBy===p){
     p.currentBench.occupiedBy=null;
    }
    p.currentBench=null;
    p.pendingBench=null;
    p.state='walking';
    p.restCooldown=3.2+Math.random()*2.3;
   }
   continue;
  }

  const nearBench=findCandidateBench(p);
  if(nearBench && !p.pendingBench){
   const sitProb=rainEnabled?0.55:0.82;
   if(Math.random()<sitProb){
    p.pendingBench=nearBench;
   }else{
    p.restCooldown=2.2;
   }
  }

  let goalX,goalZ,goalY,arrivedGoal=false;
  const stepDist=p.speed*rainPaceFactor*delta;

  if(p.pendingBench && (!p.pendingBench.occupiedBy || p.pendingBench.occupiedBy===p)){
   goalX=p.pendingBench.x;
   goalZ=p.pendingBench.z;
   goalY=p.pendingBench.y;
   const bDist=Math.hypot(goalX-p.pos.x,goalZ-p.pos.z);
   if(bDist<=Math.max(0.22,stepDist)){
    p.pos.set(goalX,goalY,goalZ);
    p.state='sitting';
    p.restTimer=2.8+Math.random()*2.4;
    p.currentBench=p.pendingBench;
    p.pendingBench.occupiedBy=p;
    p.pendingBench=null;
    continue;
   }
  }else{
   p.pendingBench=null;
   const target=p.waypoints[p.wpIndex];
   goalX=target.x;
   goalZ=target.z;
   goalY=target.y;
   const wDist=Math.hypot(goalX-p.pos.x,goalZ-p.pos.z);
   if(wDist<=stepDist || wDist<0.04){
    p.pos.set(goalX,goalY,goalZ);
    p.wpIndex=(p.wpIndex+1)%p.waypoints.length;
    arrivedGoal=true;
   }
  }

  if(!arrivedGoal){
   const dx=goalX-p.pos.x;
   const dz=goalZ-p.pos.z;
   const dy=goalY-p.pos.y;
   const dist=Math.hypot(dx,dz);
   if(dist>0.0001){
    const ux=dx/dist;
    const uz=dz/dist;
    const candX=p.pos.x+ux*stepDist;
    const candZ=p.pos.z+uz*stepDist;

    if(isBlockedByFountain(candX,candZ)){
     p.pendingBench=null;
     p.wpIndex=(p.wpIndex+1)%p.waypoints.length;
    }else{
     p.pos.x=candX;
     p.pos.z=candZ;
     p.pos.y+=dy*Math.min(1,stepDist/Math.max(0.01,dist));
     p.group.rotation.y=Math.atan2(ux,uz);
    }
   }
  }

  p.stridePhase+=delta*p.speed*rainPaceFactor*5.4;
  const swing=Math.sin(p.stridePhase)*0.48;
  const bob=Math.abs(Math.cos(p.stridePhase))*0.035;

  p.leftLeg.rotation.x=swing;
  p.rightLeg.rotation.x=-swing;
  p.leftArm.rotation.x=hasUmbrella?-0.55:-swing*0.72;
  p.rightArm.rotation.x=hasUmbrella?-0.65:swing*0.72;
  p.group.position.set(p.pos.x,p.pos.y+bob,p.pos.z);
 }
}

const carColors=[0xef4444,0xf8fafc,0x0284c7,0xf59e0b,0x16a34a,0x1e293b];
const headlightMat=new THREE.MeshStandardMaterial({
 color:0xfff4c2,
 emissive:0xffd25a,
 emissiveIntensity:0.15,
 roughness:0.2
});
const headlightHaloMat=new THREE.SpriteMaterial({
 map:headlightHaloTex,
 transparent:true,
 opacity:0,
 depthWrite:false,
 blending:THREE.AdditiveBlending
});
const taillightMat=new THREE.MeshStandardMaterial({
 color:0xd9383a,
 emissive:0xff3b3b,
 emissiveIntensity:0.85
});
const movingCars=[];
const carLanes=new Map();
const patrolBeacons=[];

function makeCar(x,z,rot,color,axis='x',dir=1,speed=6.5,isPolice=false){
 const g=new THREE.Group();
 g.position.set(x,.2,z);
 g.rotation.y=rot;
 scene.add(g);

 const bodyMat=isPolice?policeBlueMat:mat(color,.32,.18);
 const roofCapMat=isPolice?policeWhiteMat:mat(color,.34,.18);

 box(1.95,.55,3.95,bodyMat,0,.52,0,g,false);
 if(isPolice){
  box(1.98,.16,1.25,policeWhiteMat,0,.54,1.28,g,false);
  box(2.00,.14,1.55,policeTrimMat,0,.54,-0.15,g,false);
 }
 box(1.52,.52,1.98,glassMat,0,1.02,-.12,g,false);
 box(1.44,.08,1.78,roofCapMat,0,1.3,-.12,g,false);

 let leftSiren=null;
 let rightSiren=null;
 let sirenHalo=null;

 if(isPolice){
  box(1.16,.14,.28,darkMetal,0,1.39,-.12,g,false);
  leftSiren=box(.46,.16,.24,patrolBlueSirenMat,-.28,1.41,-.12,g,false);
  rightSiren=box(.46,.16,.24,patrolRedSirenMat,.28,1.41,-.12,g,false);

  const sirenHaloMat=new THREE.SpriteMaterial({
   map:headlightHaloTex,
   color:0x60a5fa,
   transparent:true,
   opacity:0.22,
   depthWrite:false,
   blending:THREE.AdditiveBlending
  });
  sirenHalo=new THREE.Sprite(sirenHaloMat);
  sirenHalo.position.set(0,1.52,-.12);
  sirenHalo.scale.set(2.2,1.4,1);
  g.add(sirenHalo);
 }

 box(.36,.15,.1,headlightMat,-.62,.55,1.99,g,false);
 box(.36,.15,.1,headlightMat,.62,.55,1.99,g,false);

 const haloL=new THREE.Sprite(headlightHaloMat);
 haloL.position.set(-.62,.56,2.15);
 haloL.scale.set(1.2,1.2,1);
 g.add(haloL);

 const haloR=new THREE.Sprite(headlightHaloMat);
 haloR.position.set(.62,.56,2.15);
 haloR.scale.set(1.2,1.2,1);
 g.add(haloR);

 box(.36,.13,.08,taillightMat,-.62,.54,-1.98,g,false);
 box(.36,.13,.08,taillightMat,.62,.54,-1.98,g,false);

 const wheels=mat(0x1b2022,0.9);
 for(const xx of [-.98,.98]){
  for(const zz of [-1.24,1.24]){
   const wh=new THREE.Mesh(unitCyl,wheels);
   wh.scale.set(.34,.22,.34);
   wh.rotation.z=Math.PI/2;
   wh.position.set(xx,.34,zz);
   g.add(wh);
  }
 }

 const laneCoord=axis==='x'?z:x;
 const laneKey=`${axis}_${laneCoord.toFixed(2)}_${dir}`;
 const carObj={
  group:g,
  axis,
  dir,
  maxSpeed:speed,
  currentSpeed:speed,
  min:-118,
  max:118,
  length:3.95,
  minGap:7.6,
  laneKey,
  isPolice
 };

 if(isPolice){
  patrolBeacons.push({
   leftSiren,
   rightSiren,
   sirenHalo,
   phase:movingCars.length*1.35
  });
 }

 movingCars.push(carObj);
 if(!carLanes.has(laneKey)) carLanes.set(laneKey,[]);
 carLanes.get(laneKey).push(carObj);
}

for(let i=0;i<8;i++){
 const p=-108+i*30;
 const spd1=5.5+(i%3)*0.9;
 const spd2=5.9+((i+1)%3)*0.9;
 makeCar(p,-72+2.6,Math.PI/2,carColors[i%6],'x',1,spd1,i===1);
 makeCar(p+12,-24-2.6,-Math.PI/2,carColors[(i+1)%6],'x',-1,spd2,i===4);
 makeCar(p,24+2.6,Math.PI/2,carColors[(i+2)%6],'x',1,spd2,i===6);
 makeCar(p+12,72-2.6,-Math.PI/2,carColors[(i+3)%6],'x',-1,spd1,i===2);

 makeCar(-72-2.6,p,0,carColors[(i+2)%6],'z',1,spd2,i===0);
 makeCar(-24+2.6,p+12,Math.PI,carColors[(i+3)%6],'z',-1,spd1,i===5);
 makeCar(24-2.6,p,0,carColors[(i+4)%6],'z',1,spd1,i===3);
 makeCar(72+2.6,p+12,Math.PI,carColors[(i+5)%6],'z',-1,spd2,i===7);
}

const perimeterCars=[
 [-88,-120+2.6,Math.PI/2,carColors[0],'x',1,6.0,true],
 [34,-120+2.6,Math.PI/2,carColors[2],'x',1,6.5,false],
 [84,-120-2.6,-Math.PI/2,carColors[4],'x',-1,5.9,false],
 [88,120-2.6,-Math.PI/2,carColors[1],'x',-1,6.1,true],
 [-32,120-2.6,-Math.PI/2,carColors[3],'x',-1,6.6,false],
 [-86,120+2.6,Math.PI/2,carColors[5],'x',1,5.8,false],
 [-120-2.6,-84,0,carColors[2],'z',1,6.3,true],
 [-120-2.6,32,0,carColors[4],'z',1,5.9,false],
 [-120+2.6,86,Math.PI,carColors[0],'z',-1,6.4,false],
 [120+2.6,84,Math.PI,carColors[3],'z',-1,6.1,true],
 [120+2.6,-34,Math.PI,carColors[5],'z',-1,6.5,false],
 [120-2.6,-86,0,carColors[1],'z',1,5.8,false]
];

for(const [cx,cz,rot,col,axis,dir,spd,pol] of perimeterCars){
 makeCar(cx,cz,rot,col,axis,dir,spd,pol);
}

for(const [x,z] of cornerMarkers){
 box(3.2,.44,3.2,darkMetal,x,.22,z,scene,false);
 box(1.5,.36,1.5,mat(0x4ade80,.45),x,.62,z,scene,false);
}

function commitMerged(geos,material,receive=true,cast=false){
 if(!geos.length) return;
 const merged=mergeGeometries(geos,false);
 const mesh=new THREE.Mesh(merged,material);
 mesh.receiveShadow=receive;
 mesh.castShadow=cast;
 scene.add(mesh);
 geos.forEach(g=>g.dispose());
}

commitMerged(mergedBuckets.sidewalk,sidewalkMat,true);
commitMerged(mergedBuckets.curb,curbMat,true);
commitMerged(mergedBuckets.medianGrass,medianGrassMat,true);
commitMerged(mergedBuckets.lines,lineMat,false);
commitMerged(mergedBuckets.crosswalks,crosswalkMat,false);
commitMerged(mergedBuckets.glass,glassMat,false);
commitMerged(mergedBuckets.glassWarm,glassWarmMat,false);
commitMerged(mergedBuckets.frameConcrete,frameConcreteMat,true);
commitMerged(mergedBuckets.frameWarm,frameWarmMat,true);
commitMerged(mergedBuckets.bases,baseMat,true);
commitMerged(mergedBuckets.darkDetails,darkRecessMat,false);
commitMerged(mergedBuckets.wood,woodMat,true);
commitMerged(mergedBuckets.treeTrunks,trunkMat,true,true);
commitMerged(mergedBuckets.treeLeaves0,leafMats[0],true,true);
commitMerged(mergedBuckets.treeLeaves1,leafMats[1],true,true);
commitMerged(mergedBuckets.treeLeaves2,leafMats[2],true,true);
commitMerged(mergedBuckets.treeLeaves3,leafMats[3],true,true);
commitMerged(mergedBuckets.aoShadows,aoMat,false,false);

renderer.shadowMap.needsUpdate=true;

function buildPreviewSVG(colorHex,isGlass,isLowRise,isCivic){
 if(isCivic){
  return `
  <svg width="68" height="74" viewBox="0 0 80 88" fill="none">
   <polygon points="40,78 10,63 40,48 70,63" fill="rgba(255,255,255,0.08)"/>
   <polygon points="40,22 14,35 14,64 40,76" fill="${colorHex}" stroke="#cbd5e1" stroke-width="1.2"/>
   <polygon points="40,22 66,35 66,64 40,76" fill="#64748b" stroke="#cbd5e1" stroke-width="1.2"/>
   <polygon points="40,12 66,25 40,38 14,25" fill="#f6c522" stroke="#cbd5e1" stroke-width="1.2"/>
   <rect x="22" y="46" width="8" height="16" fill="#f8fafc"/>
   <rect x="36" y="46" width="8" height="16" fill="#f8fafc"/>
   <rect x="50" y="46" width="8" height="16" fill="#f8fafc"/>
  </svg>`;
 }
 if(isLowRise){
  return `
  <svg width="68" height="74" viewBox="0 0 80 88" fill="none">
   <polygon points="40,78 10,63 40,48 70,63" fill="rgba(255,255,255,0.08)"/>
   <polygon points="40,36 14,48 14,64 40,76" fill="${colorHex}" stroke="#cbd5e1" stroke-width="1.2"/>
   <polygon points="40,36 66,48 66,64 40,76" fill="#64748b" stroke="#cbd5e1" stroke-width="1.2"/>
   <polygon points="40,26 68,40 40,54 12,40" fill="#475569" stroke="#cbd5e1" stroke-width="1.2"/>
   <polygon points="20,52 34,59 34,68 20,61" fill="#38bdf8"/>
   <polygon points="46,59 60,52 60,61 46,68" fill="#38bdf8"/>
  </svg>`;
 }
 const wallLeft=isGlass?'#235663':colorHex;
 const wallRight=isGlass?'#183c45':'#64748b';
 const roof=isGlass?'#3c7a87':'#94a3b8';
 const win=isGlass?'#7dd3fc':'#f6c522';
 return `
 <svg width="68" height="74" viewBox="0 0 80 88" fill="none">
  <polygon points="40,78 12,63 40,48 68,63" fill="rgba(255,255,255,0.08)"/>
  <polygon points="40,12 16,24 16,62 40,74" fill="${wallLeft}" stroke="#cbd5e1" stroke-width="1.2"/>
  <polygon points="40,12 64,24 64,62 40,74" fill="${wallRight}" stroke="#cbd5e1" stroke-width="1.2"/>
  <polygon points="40,4 64,16 40,28 16,16" fill="${roof}" stroke="#cbd5e1" stroke-width="1.2"/>
  <g fill="${win}">
   <polygon points="21,28 26,30.5 26,36 21,33.5"/>
   <polygon points="30,32.5 35,35 35,40.5 30,38"/>
   <polygon points="21,40 26,42.5 26,48 21,45.5"/>
   <polygon points="30,44.5 35,47 35,52.5 30,50"/>
   <polygon points="45,35 50,32.5 50,38 45,40.5"/>
   <polygon points="54,30.5 59,28 59,33.5 54,36"/>
  </g>
 </svg>`;
}

const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
const card=document.getElementById('building-card');
let selectedMesh=null;
let selectedOrigEmissive=new THREE.Color(0x000000);
let selectedOrigEmissiveIntensity=0;
let labelsVisible=false;

function clearSelection(){
 if(selectedMesh){
  selectedMesh.material.emissive.copy(selectedOrigEmissive);
  selectedMesh.material.emissiveIntensity=selectedOrigEmissiveIntensity;
  if(selectedMesh.userData.hasUniqueMat){
   selectedMesh.material.dispose();
   selectedMesh.userData.hasUniqueMat=false;
  }
  selectedMesh=null;
 }
}

function showBuilding(mesh){
 clearHoverPeek();
 clearSelection();
 if(!mesh.userData.hasUniqueMat){
  mesh.material=mesh.material.clone();
  mesh.userData.hasUniqueMat=true;
 }
 selectedMesh=mesh;
 selectedOrigEmissive.copy(mesh.material.emissive);
 selectedOrigEmissiveIntensity=mesh.material.emissiveIntensity;
 mesh.material.emissive.setHex(0x4ade80);
 mesh.material.emissiveIntensity=0.22;

 const data=mesh.userData;
 document.getElementById('building-name').textContent=data.name;
 document.getElementById('building-meta').textContent=data.meta;
 document.getElementById('building-kind').textContent=data.kind;
 document.getElementById('building-floors').textContent=String(data.floors).padStart(2,'0');
 document.getElementById('building-id').textContent=data.id;
 document.getElementById('building-desc').textContent=data.desc;
 document.getElementById('building-thumb').innerHTML=buildPreviewSVG(data.colorHex,data.style===5,data.isLowRise,data.isCivic);
 card.style.display='block';

 if(window.HUD_HOOKS && typeof window.HUD_HOOKS.aoSelecionarEstabelecimento==='function'){
  window.HUD_HOOKS.aoSelecionarEstabelecimento(data);
 }
}

let lastRaycastTime=0;
let lastMovePos={x:-999,y:-999};

renderer.domElement.addEventListener('pointermove',e=>{
 if(isPanning || labelsVisible){
  if(hoveredBuildingId || hoverPeekBuildingId) clearHoverPeek();
  return;
 }

 const now=performance.now();
 if(now-lastRaycastTime<55) return;
 if(Math.hypot(e.clientX-lastMovePos.x,e.clientY-lastMovePos.y)<4) return;
 lastRaycastTime=now;
 lastMovePos={x:e.clientX,y:e.clientY};

 pointer.x=e.clientX/innerWidth*2-1;
 pointer.y=-(e.clientY/innerHeight)*2+1;
 raycaster.setFromCamera(pointer,camera);
 const hit=raycaster.intersectObjects(pickables,false)[0];
 const hitId=hit?hit.object.userData.id:null;

 if(hitId!==hoveredBuildingId){
  if(hoverTimer){
   clearTimeout(hoverTimer);
   hoverTimer=null;
  }
  hoveredBuildingId=hitId;
  hoverPeekBuildingId=null;

  if(hitId){
   hoverTimer=setTimeout(()=>{
    if(!isPanning && !labelsVisible && hoveredBuildingId===hitId){
     hoverPeekBuildingId=hitId;
     updateSharpLabels();
    }
   },900);
  }
  updateSharpLabels();
 }
},{passive:true});

renderer.domElement.addEventListener('pointerleave',()=>{
 clearHoverPeek();
},{passive:true});

let downPos={x:0,y:0};
renderer.domElement.addEventListener('pointerdown',e=>{
 downPos={x:e.clientX,y:e.clientY};
},{passive:true});

renderer.domElement.addEventListener('pointerup',e=>{
 const dist=Math.hypot(e.clientX-downPos.x,e.clientY-downPos.y);
 if(dist>5) return;

 pointer.x=e.clientX/innerWidth*2-1;
 pointer.y=-(e.clientY/innerHeight)*2+1;

 raycaster.setFromCamera(pointer,camera);
 const hit=raycaster.intersectObjects(pickables,false)[0];
 if(hit) showBuilding(hit.object);
},{passive:true});

document.getElementById('close-card').onclick=()=>{
 card.style.display='none';
 clearSelection();
};

document.getElementById('toggle-labels').onclick=()=>{
 labelsVisible=!labelsVisible;
 if(labelsVisible){
  clearHoverPeek();
 }
 document.querySelector('#toggle-labels span').textContent=
  labelsVisible?'OCULTAR NOMES':'MOSTRAR NOMES';
 updateSharpLabels();
};

const rainBtn=document.getElementById('toggle-rain');
const rainLabel=document.getElementById('rain-label');
rainBtn.onclick=()=>{
 rainEnabled=!rainEnabled;
 rainLabel.textContent=rainEnabled?'CHUVA: ON':'CHUVA: OFF';
 rainBtn.classList.toggle('rain-toggle',rainEnabled);
};

let dayNightMode='auto';
let lampMode='auto';
let dayFactor=1.0;
let dayCycleClock=12;

const cycleBadge=document.getElementById('cycle-badge');
const daynightLabel=document.getElementById('daynight-label');
const streetlightsLabel=document.getElementById('streetlights-label');
const streetlightsBtn=document.getElementById('toggle-streetlights');

const DAY_FILL_COLOR=new THREE.Color(0x8ec5f0);
const NIGHT_FILL_COLOR=new THREE.Color(0xf5c469);
const DAY_HEMI_SKY=new THREE.Color(0xdceeff);
const NIGHT_HEMI_SKY=new THREE.Color(0x524b3d);

function applyStreetLamps(isOn,nightFactor){
 for(let i=0;i<streetLampBulbs.length;i++){
  streetLampBulbs[i].material=isOn?lampOnMat:lampOffMat;
 }
 subtleHaloMat.opacity=isOn?(0.10+nightFactor*0.22):0;

 const lightIntensity=isOn?(4.8+nightFactor*6.2):0;
 for(let i=0;i<nightPointLights.length;i++){
  nightPointLights[i].intensity=lightIntensity;
 }
}

function updateLighting(delta){
 if(dayNightMode==='auto'){
  dayCycleClock=(dayCycleClock+delta)%90;
  if(dayCycleClock<42){
   dayFactor=1;
  }else if(dayCycleClock<50){
   dayFactor=1-(dayCycleClock-42)/8;
  }else if(dayCycleClock<82){
   dayFactor=0;
  }else{
   dayFactor=(dayCycleClock-82)/8;
  }
 }else if(dayNightMode==='day'){
  dayFactor=Math.min(1,dayFactor+delta*2.2);
 }else{
  dayFactor=Math.max(0,dayFactor-delta*2.2);
 }

 const nightFactor=1-dayFactor;
 _rainCol.lerpColors(RAIN_NIGHT_BG,RAIN_DAY_BG,dayFactor);

 if(dayFactor>=0.5){
  _baseCol.lerpColors(DUSK_BG,DAY_BG,(dayFactor-0.5)*2);
 }else{
  _baseCol.lerpColors(NIGHT_BG,DUSK_BG,dayFactor*2);
 }

 _bgCol.copy(_baseCol).lerp(_rainCol,rainMix*0.55);
 scene.background.copy(_bgCol);
 document.body.style.backgroundColor='#'+_bgCol.getHexString();

 const rainDim=1-rainMix*0.18;
 renderer.toneMappingExposure=(1.01+dayFactor*0.06)*(1-rainMix*0.06);
 sun.intensity=(0.14+dayFactor*3.36)*rainDim;

 fillLight.color.lerpColors(NIGHT_FILL_COLOR,DAY_FILL_COLOR,dayFactor);
 fillLight.intensity=(0.30+dayFactor*0.28)*(1-rainMix*0.12);

 hemiLight.color.lerpColors(NIGHT_HEMI_SKY,DAY_HEMI_SKY,dayFactor);
 hemiLight.intensity=(0.56+dayFactor*0.69)*(1-rainMix*0.1);

 glassWarmMat.emissiveIntensity=nightFactor>0.15?(nightFactor*1.45):0;
 glassMat.emissiveIntensity=0;

 headlightMat.emissiveIntensity=0.10+nightFactor*1.20;
 headlightHaloMat.opacity=nightFactor*0.20;

 cloudMat.opacity=(0.18+dayFactor*0.68)*(1-rainMix*0.25);

 const isNight=dayFactor<0.45;
 if(dayNightMode==='auto'){
  cycleBadge.textContent=isNight?'NOITE · AUTO':'DIA · AUTO';
  cycleBadge.classList.toggle('night',isNight);
 }else if(dayNightMode==='day'){
  cycleBadge.textContent='DIA · FIXO';
  cycleBadge.classList.remove('night');
 }else{
  cycleBadge.textContent='NOITE · FIXO';
  cycleBadge.classList.add('night');
 }

 const lampsShouldBeOn=lampMode==='on' || (lampMode==='auto' && isNight);
 applyStreetLamps(lampsShouldBeOn,nightFactor);

 if(lampMode==='auto'){
  streetlightsLabel.textContent=lampsShouldBeOn?'POSTES: ACESOS':'POSTES: AUTO';
  streetlightsBtn.classList.toggle('active-toggle',lampsShouldBeOn);
 }else if(lampMode==='on'){
  streetlightsLabel.textContent='POSTES: LIGADOS';
  streetlightsBtn.classList.add('active-toggle');
 }else{
  streetlightsLabel.textContent='POSTES: APAGADOS';
  streetlightsBtn.classList.remove('active-toggle');
 }
}

document.getElementById('toggle-daynight').onclick=()=>{
 if(dayNightMode==='auto'){
  dayNightMode='night';
  daynightLabel.textContent='MODO: NOITE';
 }else if(dayNightMode==='night'){
  dayNightMode='day';
  daynightLabel.textContent='MODO: DIA';
 }else{
  dayNightMode='auto';
  daynightLabel.textContent='MODO: AUTO';
 }
 updateLighting(0);
};

streetlightsBtn.onclick=()=>{
 if(lampMode==='auto'){
  lampMode='on';
 }else if(lampMode==='on'){
  lampMode='off';
 }else{
  lampMode='auto';
 }
 updateLighting(0);
};

document.getElementById('reset').onclick=()=>{
 camera.position.set(96,156,96);
 controls.target.set(0,0,0);
 controls.update();
 card.style.display='none';
 clearSelection();
 clearHoverPeek();

 const t=document.getElementById('toast');
 t.classList.add('show');
 setTimeout(()=>t.classList.remove('show'),1500);
};

document.getElementById('zoom-in').onclick=()=>{
 camera.position.lerp(controls.target,.14);
 controls.update();
};

document.getElementById('zoom-out').onclick=()=>{
 const dir=new THREE.Vector3().subVectors(camera.position,controls.target);
 const curDist=dir.length();
 if(curDist<=0.001) return;
 const nextDist=Math.min(controls.maxDistance,curDist*1.16);
 camera.position.copy(controls.target).addScaledVector(dir/curDist,nextDist);
 controls.update();
};

document.getElementById('clock').textContent=
 new Intl.DateTimeFormat('pt-BR',{
  hour:'2-digit',
  minute:'2-digit'
 }).format(new Date());

window.addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 applyZoomLimits();
 renderer.setSize(innerWidth,innerHeight);
});

const clock=new THREE.Clock();
let simTime=0;

function updateIntersections(timeSec){
 for(let i=0;i<intersections.length;i++){
  evaluateIntersectionStates(intersections[i],timeSec);
 }
}

function getForwardGap(carA,carB){
 const span=carA.max-carA.min;
 const posA=carA.group.position[carA.axis];
 const posB=carB.group.position[carB.axis];
 if(carA.dir>0){
  let d=posB-posA;
  if(d<=0) d+=span;
  return d;
 }else{
  let d=posA-posB;
  if(d<=0) d+=span;
  return d;
 }
}

function hasExitClearance(car,interCenter){
 const laneCars=carLanes.get(car.laneKey);
 if(!laneCars) return true;
 for(let i=0;i<laneCars.length;i++){
  const other=laneCars[i];
  if(other===car) continue;
  const oPos=other.group.position[car.axis];
  const distFromCenter=(oPos-interCenter)*car.dir;
  if(distFromCenter>=0 && distFromCenter<9.5){
   return false;
  }
 }
 return true;
}

function getSignalConstraint(car){
 const perpCoord=car.axis==='x'?car.group.position.z:car.group.position.x;
 const pos=car.group.position[car.axis];
 const frontOffset=car.length*0.5;
 const stopLineOffset=8.6;

 let maxDistToStopLine=Infinity;

 for(let k=0;k<intersections.length;k++){
  const inter=intersections[k];
  const interPerp=car.axis==='x'?inter.rz:inter.rx;
  if(Math.abs(perpCoord-interPerp)>4.2) continue;

  const interCenter=car.axis==='x'?inter.rx:inter.rz;
  const sigState=car.axis==='x'?inter.xState:inter.zState;

  const distToCenter=(interCenter-pos)*car.dir;
  const distToStopLine=distToCenter-frontOffset-stopLineOffset;

  if(sigState!=='green' && distToStopLine>-0.5 && distToStopLine<maxDistToStopLine){
   maxDistToStopLine=Math.max(0,distToStopLine);
   continue;
  }

  if(sigState==='green' && distToStopLine>=0 && distToStopLine<6.5 && !hasExitClearance(car,interCenter)){
   if(distToStopLine<maxDistToStopLine){
    maxDistToStopLine=Math.max(0,distToStopLine);
   }
  }
 }

 return maxDistToStopLine;
}

function updatePatrolBeacons(timeSec){
 const nightBoost=1+(1-dayFactor)*0.85;
 for(let i=0;i<patrolBeacons.length;i++){
  const b=patrolBeacons[i];
  const pulse=Math.sin(timeSec*9.0+b.phase);
  const blueActive=pulse>=0;

  b.leftSiren.material.emissiveIntensity=blueActive?(1.75*nightBoost):(0.25*nightBoost);
  b.rightSiren.material.emissiveIntensity=!blueActive?(1.75*nightBoost):(0.25*nightBoost);

  if(b.sirenHalo){
   b.sirenHalo.material.color.setHex(blueActive?0x60a5fa:0xf87171);
   b.sirenHalo.material.opacity=(0.14+(1-dayFactor)*0.18);
  }
 }
}

function updateCars(delta){
 const span=236;
 const rainSpeedFactor=1-rainMix*0.14;

 for(const laneCars of carLanes.values()){
  for(let i=0;i<laneCars.length;i++){
   const car=laneCars[i];
   let leader=null;
   let smallestGap=Infinity;

   for(let j=0;j<laneCars.length;j++){
    if(i===j) continue;
    const other=laneCars[j];
    const gap=getForwardGap(car,other);
    if(gap<smallestGap){
     smallestGap=gap;
     leader=other;
    }
   }

   const effectiveMaxSpeed=car.maxSpeed*rainSpeedFactor;
   let targetSpeed=effectiveMaxSpeed;
   const safeDist=car.minGap;
   const stopDist=car.length+1.8;
   let maxAllowedStep=Infinity;

   if(leader && smallestGap<safeDist){
    if(smallestGap<=stopDist){
     targetSpeed=0;
    }else{
     const ratio=(smallestGap-stopDist)/(safeDist-stopDist);
     targetSpeed=Math.min(effectiveMaxSpeed,leader.currentSpeed*0.85+effectiveMaxSpeed*0.15*ratio);
    }
    maxAllowedStep=Math.min(maxAllowedStep,Math.max(0,smallestGap-stopDist));
   }

   const distToStopLine=getSignalConstraint(car);
   if(distToStopLine<Infinity){
    const brakeZone=15.0;
    if(distToStopLine<=0.25){
     targetSpeed=0;
    }else if(distToStopLine<brakeZone){
     const sigRatio=Math.max(0,distToStopLine/brakeZone);
     targetSpeed=Math.min(targetSpeed,effectiveMaxSpeed*sigRatio);
    }
    maxAllowedStep=Math.min(maxAllowedStep,Math.max(0,distToStopLine));
   }

   const accelRate=targetSpeed<car.currentSpeed?24:8.5;
   if(car.currentSpeed<targetSpeed){
    car.currentSpeed=Math.min(targetSpeed,car.currentSpeed+accelRate*delta);
   }else{
    car.currentSpeed=Math.max(targetSpeed,car.currentSpeed-accelRate*delta);
   }

   let step=car.dir*car.currentSpeed*delta;
   if(maxAllowedStep<Infinity && Math.abs(step)>maxAllowedStep){
    step=car.dir*maxAllowedStep;
    car.currentSpeed=0;
   }

   let nextPos=car.group.position[car.axis]+step;
   if(nextPos>car.max) nextPos=car.min+(nextPos-car.max)%span;
   if(nextPos<car.min) nextPos=car.max-(car.min-nextPos)%span;
   car.group.position[car.axis]=nextPos;
  }
 }
}

function updateClouds(delta){
 for(let i=0;i<movingClouds.length;i++){
  const cl=movingClouds[i];
  cl.group.position.x+=cl.speed*delta;
  if(cl.group.position.x>cl.bound){
   cl.group.position.x=-cl.bound;
  }
 }
}

window.MAPA={
 camera,
 controls,
 THREE,
 pickables,
 mostrarPredio:showBuilding,
 centralizar:()=>document.getElementById('reset').click(),
 aproximar:()=>document.getElementById('zoom-in').click(),
 afastar:()=>document.getElementById('zoom-out').click(),
 isNight:()=>dayFactor<0.45,
 getEnvState:()=>({
  dayNightMode,
  lampMode,
  rainEnabled,
  labelsVisible
 })
};

// ==================== CÓDIGO DO HUD (MÁFIA) ====================
const DADOS_EXEMPLO = {
  dinheiro: 245780,
  renda: 12500,
  diamantes: 1250,
  estrelas: 82,
  nivel: 12,
  xp: 2850,
  xpProximoNivel: 5000,
  minutosDoJogo: 17 * 60 + 32,
  diaSemanaIndex: 0,
  diaMes: 29,
  mesIndex: 10,
  familias: [
    {
      id: 'moretti',
      nome: 'Família Moretti',
      cor: '#f6c522',
      corAlpha: 'rgba(246, 197, 34, 0.24)',
      controle: 38,
      quarteiroes: [[1, 1], [1, 2], [2, 1], [2, 2], [2, 3], [3, 2]]
    },
    {
      id: 'valenti',
      nome: 'Família Valenti',
      cor: '#ef4444',
      corAlpha: 'rgba(239, 68, 68, 0.24)',
      controle: 64,
      quarteiroes: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]]
    },
    {
      id: 'castellano',
      nome: 'Clã Castellano',
      cor: '#38bdf8',
      corAlpha: 'rgba(56, 189, 248, 0.24)',
      controle: 52,
      quarteiroes: [[3, 0], [4, 0], [4, 1], [4, 2], [3, 1]]
    },
    {
      id: 'ferretti',
      nome: 'Sindicato Ferretti',
      cor: '#a855f7',
      corAlpha: 'rgba(168, 85, 247, 0.24)',
      controle: 45,
      quarteiroes: [[0, 3], [0, 4], [1, 3], [1, 4], [2, 4]]
    },
    {
      id: 'bellini',
      nome: 'Cartel Bellini',
      cor: '#34d399',
      corAlpha: 'rgba(52, 211, 153, 0.24)',
      controle: 71,
      quarteiroes: [[3, 3], [3, 4], [4, 3], [4, 4]]
    }
  ],
  negocios: [
    { nome: 'Bar', tipo: 'Vida Noturna', renda: 1850 },
    { nome: 'Lava Jato', tipo: 'Lavagem Automotiva', renda: 2400 },
    { nome: 'Oficina mecânica', tipo: 'Manutenção', renda: 3650 },
    { nome: 'Boate', tipo: 'Entretenimento', renda: 4600 }
  ],
  equipe: [
    { nome: 'Marco "Navalha"', funcao: 'Subchefe Operacional', lealdade: 92 },
    { nome: 'Elena Vance', funcao: 'Contadora & Lavagem', lealdade: 85 },
    { nome: 'Bruno K.', funcao: 'Chefe de Segurança', lealdade: 78 }
  ],
  missoes: [
    {
      titulo: 'Cobrança no Distrito Sul',
      descricao: 'Recolher a taxa semanal dos comércios aliados.',
      recompensa: '$ 8.500 · +320 XP',
      progresso: 75
    },
    {
      titulo: 'Rota Noturna Segura',
      descricao: 'Escoltar carregamento pela Avenida Central sem alertas.',
      recompensa: '$ 14.000 · +500 XP',
      progresso: 40
    },
    {
      titulo: 'Expansão de Influência',
      descricao: 'Elevar o domínio da família acima de 50% no centro.',
      recompensa: '25 Diamantes · +4 Respect',
      progresso: 38
    }
  ],
  conquistas: [
    { titulo: 'Primeiro Quarteirão', desc: 'Assumiu o controle inicial no Distrito 09.', concluida: true },
    { titulo: 'Cofre Cheio', desc: 'Acumulou mais de $ 200.000 em caixa.', concluida: true },
    { titulo: 'Conselho Completo', desc: 'Recrutou 3 tenentes de confiança.', concluida: true }
  ]
};

const estado = {
  dinheiro: DADOS_EXEMPLO.dinheiro,
  renda: DADOS_EXEMPLO.renda,
  diamantes: DADOS_EXEMPLO.diamantes,
  estrelas: DADOS_EXEMPLO.estrelas,
  nivel: DADOS_EXEMPLO.nivel,
  xp: DADOS_EXEMPLO.xp,
  xpProximoNivel: DADOS_EXEMPLO.xpProximoNivel,
  minutosDoJogo: DADOS_EXEMPLO.minutosDoJogo,
  diaSemanaIndex: DADOS_EXEMPLO.diaSemanaIndex,
  diaMes: DADOS_EXEMPLO.diaMes,
  mesIndex: DADOS_EXEMPLO.mesIndex,
  negocios: DADOS_EXEMPLO.negocios,
  equipe: DADOS_EXEMPLO.equipe,
  missoes: DADOS_EXEMPLO.missoes,
  familias: DADOS_EXEMPLO.familias,
  territorioAtual: DADOS_EXEMPLO.familias[0],
  menuAtivo: 'cidade',
  painelAberto: null
};

// Ganchos prontos para integração nas próximas partes
window.HUD_HOOKS = {
  aoSelecionarEstabelecimento(userData) {
    // Gancho disparado quando um prédio é clicado no mapa 3D
    void userData;
  },
  aoMudarTerritorio(familia) {
    // Gancho disparado quando o centro da câmera entra no território de outra família
    void familia;
  },
  aoTrocarMenu(nome) {
    // Gancho disparado ao alternar abas ou painéis do HUD
    void nome;
  }
};

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const DIAS_NO_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const BLOCK_CENTERS = [-96, -48, 0, 48, 96];
const ROAD_AXES = [-120, -72, -24, 24, 72, 120];

const ICONS = {
  avatar: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16"/><path d="M6 10l2-5h8l2 5"/><circle cx="12" cy="14" r="3.5"/><path d="M5.5 21a6.5 6.5 0 0 1 13 0"/></svg>',
  money: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
  diamond: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/></svg>',
  star: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  stats: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  trophy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
  city: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/><path d="M9 18v.01"/></svg>',
  business: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  crew: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  missions: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
  map: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
  alert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  chevron: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  crest: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  expand: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>'
};

const fmtInt = (n) => new Intl.NumberFormat('pt-BR').format(Math.round(n));
const fmtK = (n) => n >= 1000 ? `+${(n / 1000).toFixed(1).replace('.', '')}k` : `+${n}`;

function buildHUD() {
  const root = document.createElement('div');
  root.id = 'game-hud';
  root.innerHTML = `
    <div class="gf-backdrop" id="gf-backdrop"></div>

    <div class="gf-top-left">
      <div class="gf-panel-box gf-profile">
        <div class="gf-avatar" aria-hidden="true">${ICONS.avatar}</div>
        <div class="gf-profile-info">
          <div class="gf-profile-top">
            <span class="gf-player-name">Don Carlos</span>
            <span class="gf-player-level" id="gf-level-text">Nível 12</span>
          </div>
          <div class="gf-xp-track" role="progressbar" aria-label="Experiência do jogador" id="gf-xp-bar" aria-valuemin="0" aria-valuemax="5000" aria-valuenow="2850">
            <div class="gf-xp-fill" id="gf-xp-fill"></div>
          </div>
          <div class="gf-xp-text" id="gf-xp-text">XP 2.850 / 5.000</div>
        </div>
      </div>

      <div class="gf-resources">
        <div class="gf-panel-box gf-res-pill" aria-label="Dinheiro e renda por ciclo">
          <div class="gf-res-icon money" aria-hidden="true">${ICONS.money}</div>
          <div class="gf-res-values">
            <span class="gf-res-main" id="gf-money-val">$ 245.780</span>
            <span class="gf-res-sub" id="gf-income-val">+12,5k</span>
          </div>
        </div>

        <div class="gf-panel-box gf-res-pill" aria-label="Diamantes">
          <div class="gf-res-icon diamond" aria-hidden="true">${ICONS.diamond}</div>
          <div class="gf-res-values">
            <span class="gf-res-main" id="gf-diamonds-val">1.250</span>
          </div>
          <button type="button" class="gf-plus-btn" data-action="add-diamonds" aria-label="Adicionar diamantes"><span>+</span></button>
        </div>

        <div class="gf-panel-box gf-res-pill" aria-label="Estrelas de respeito">
          <div class="gf-res-icon respect" aria-hidden="true">${ICONS.star}</div>
          <div class="gf-res-values">
            <span class="gf-res-main" id="gf-stars-val">82</span>
          </div>
          <button type="button" class="gf-plus-btn" data-action="add-stars" aria-label="Adicionar estrelas de respeito"><span>+</span></button>
        </div>
      </div>
    </div>

    <div class="gf-top-right">
      <button type="button" class="gf-icon-btn" data-panel="estatisticas" aria-label="Estatísticas">${ICONS.stats}</button>
      <button type="button" class="gf-icon-btn" data-panel="conquistas" aria-label="Conquistas">${ICONS.trophy}</button>
      <button type="button" class="gf-icon-btn" data-panel="configuracoes" aria-label="Configurações">${ICONS.settings}</button>
      <button type="button" class="gf-icon-btn" data-panel="pausa" aria-label="Pausa ou Sair">${ICONS.pause}</button>
    </div>

    <nav class="gf-panel-box gf-nav" aria-label="Menu principal">
      <button type="button" class="gf-nav-btn is-active" data-menu="cidade">${ICONS.city}<span>Cidade</span></button>
      <button type="button" class="gf-nav-btn" data-menu="negocios">${ICONS.business}<span>Negócios</span></button>
      <button type="button" class="gf-nav-btn" data-menu="equipe">${ICONS.crew}<span>Equipe</span></button>
      <button type="button" class="gf-nav-btn" data-menu="missoes">${ICONS.missions}<span>Missões</span></button>
      <button type="button" class="gf-nav-btn" data-menu="mapa">${ICONS.map}<span>Mapa</span></button>
    </nav>

    <aside class="gf-right-dock" id="gf-right-dock" aria-label="Minimapa e território atual">
      <div class="gf-panel-box gf-minimap-box">
        <div class="gf-minimap-head">
          <span class="gf-minimap-title">Distrito 09</span>
          <div class="gf-minimap-ctrls">
            <button type="button" class="gf-mini-btn" id="gf-mini-in" aria-label="Aproximar minimapa"><span>+</span></button>
            <button type="button" class="gf-mini-btn" id="gf-mini-out" aria-label="Afastar minimapa"><span>−</span></button>
          </div>
          <button type="button" class="gf-minimap-expand" id="gf-mini-expand" aria-label="Expandir minimapa">${ICONS.expand}</button>
        </div>
        <div class="gf-minimap-canvas-wrap">
          <canvas id="gf-minimap-canvas" width="220" height="220" aria-label="Minimapa interativo da cidade"></canvas>
        </div>
      </div>

      <div class="gf-panel-box gf-territory-box" aria-live="polite">
        <div class="gf-terr-label">Território Atual</div>
        <div class="gf-terr-row">
          <div class="gf-terr-crest" id="gf-terr-crest">${ICONS.crest}</div>
          <div class="gf-terr-info">
            <div class="gf-terr-name" id="gf-terr-name">Família Moretti</div>
            <div class="gf-terr-control-text" id="gf-terr-control">Controle: 38%</div>
          </div>
        </div>
        <div class="gf-terr-bar">
          <div class="gf-terr-bar-fill" id="gf-terr-bar-fill"></div>
        </div>
      </div>
    </aside>

    <div class="gf-bottom-left">
      <button type="button" class="gf-mission-alert" id="gf-mission-alert" aria-label="Abrir painel de missões">
        <span class="gf-alert-badge" aria-hidden="true">${ICONS.alert}</span>
        <span class="gf-alert-copy">
          <span class="gf-alert-title" style="display:block">Nova missão disponível!</span>
          <span class="gf-alert-desc" id="gf-alert-desc" style="display:block">Cobrança no Distrito Sul</span>
        </span>
        <span class="gf-alert-arrow" aria-hidden="true">${ICONS.chevron}</span>
      </button>
    </div>

    <div class="gf-panel-box gf-clock-box" aria-label="Relógio e data do jogo">
      <span class="gf-clock-icon" id="gf-clock-icon" aria-hidden="true">${ICONS.sun}</span>
      <div>
        <div class="gf-clock-time" id="gf-game-time">17:32</div>
        <div class="gf-clock-date" id="gf-game-date">Dom, 29 Nov</div>
      </div>
    </div>

    <section class="gf-panel-box gf-drawer" id="gf-drawer" role="dialog" aria-modal="false" aria-labelledby="gf-drawer-title" hidden>
      <div class="gf-drawer-head">
        <h2 class="gf-drawer-title" id="gf-drawer-title" style="margin:0">Painel</h2>
        <button type="button" class="gf-drawer-close" id="gf-drawer-close" aria-label="Fechar painel">×</button>
      </div>
      <div class="gf-drawer-body" id="gf-drawer-body"></div>
    </section>
  `;
  document.body.appendChild(root);
}

buildHUD();

const elCache = {
  levelText: document.getElementById('gf-level-text'),
  xpBar: document.getElementById('gf-xp-bar'),
  xpFill: document.getElementById('gf-xp-fill'),
  xpText: document.getElementById('gf-xp-text'),
  moneyVal: document.getElementById('gf-money-val'),
  incomeVal: document.getElementById('gf-income-val'),
  diamondsVal: document.getElementById('gf-diamonds-val'),
  starsVal: document.getElementById('gf-stars-val'),
  terrCrest: document.getElementById('gf-terr-crest'),
  terrName: document.getElementById('gf-terr-name'),
  terrControl: document.getElementById('gf-terr-control'),
  terrBarFill: document.getElementById('gf-terr-bar-fill'),
  alertDesc: document.getElementById('gf-alert-desc'),
  clockIcon: document.getElementById('gf-clock-icon'),
  gameTime: document.getElementById('gf-game-time'),
  gameDate: document.getElementById('gf-game-date'),
  drawer: document.getElementById('gf-drawer'),
  drawerTitle: document.getElementById('gf-drawer-title'),
  drawerBody: document.getElementById('gf-drawer-body'),
  backdrop: document.getElementById('gf-backdrop'),
  rightDock: document.getElementById('gf-right-dock'),
  miniCanvas: document.getElementById('gf-minimap-canvas')
};

const lastRendered = {};
function setTextIfChanged(key, el, value) {
  if (lastRendered[key] !== value) {
    lastRendered[key] = value;
    el.textContent = value;
  }
}

function atualizarTopoEResources() {
  setTextIfChanged('level', elCache.levelText, `Nível ${estado.nivel}`);
  const pct = Math.max(0, Math.min(100, (estado.xp / estado.xpProximoNivel) * 100));
  elCache.xpFill.style.width = `${pct.toFixed(1)}%`;
  elCache.xpBar.setAttribute('aria-valuemax', String(estado.xpProximoNivel));
  elCache.xpBar.setAttribute('aria-valuenow', String(Math.round(estado.xp)));
  setTextIfChanged('xpText', elCache.xpText, `XP ${fmtInt(estado.xp)} / ${fmtInt(estado.xpProximoNivel)}`);
  setTextIfChanged('money', elCache.moneyVal, `$ ${fmtInt(estado.dinheiro)}`);
  setTextIfChanged('income', elCache.incomeVal, fmtK(estado.renda));
  setTextIfChanged('diamonds', elCache.diamondsVal, fmtInt(estado.diamantes));
  setTextIfChanged('stars', elCache.starsVal, fmtInt(estado.estrelas));
  if (estado.missoes.length > 0) {
    setTextIfChanged('alertDesc', elCache.alertDesc, estado.missoes[0].titulo);
  }
}

function obterFamiliaPorCoordenada(wx, wz) {
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let gx = 0; gx < 5; gx++) {
    for (let gz = 0; gz < 5; gz++) {
      const d = Math.hypot(wx - BLOCK_CENTERS[gx], wz - BLOCK_CENTERS[gz]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = gz * 5 + gx;
      }
    }
  }
  const gx = bestIdx % 5;
  const gz = Math.floor(bestIdx / 5);
  for (const fam of estado.familias) {
    if (fam.quarteiroes.some(([qx, qz]) => qx === gx && qz === gz)) return fam;
  }
  return estado.familias[0];
}

function atualizarTerritorio() {
  const target = window.MAPA ? window.MAPA.controls.target : { x: 0, z: 0 };
  const fam = obterFamiliaPorCoordenada(target.x, target.z);
  const mudou = !estado.territorioAtual || estado.territorioAtual.id !== fam.id;
  estado.territorioAtual = fam;

  setTextIfChanged('terrName', elCache.terrName, fam.nome);
  setTextIfChanged('terrControl', elCache.terrControl, `Controle: ${fam.controle}%`);
  elCache.terrBarFill.style.width = `${fam.controle}%`;
  elCache.terrBarFill.style.backgroundColor = fam.cor;
  elCache.terrCrest.style.color = fam.cor;
  elCache.terrCrest.style.borderColor = fam.cor;

  if (mudou && window.HUD_HOOKS && typeof window.HUD_HOOKS.aoMudarTerritorio === 'function') {
    window.HUD_HOOKS.aoMudarTerritorio(fam);
  }
}

function avancarRelogioJogo(deltaSec) {
  estado.minutosDoJogo += deltaSec;
  while (estado.minutosDoJogo >= 1440) {
    estado.minutosDoJogo -= 1440;
    estado.diaSemanaIndex = (estado.diaSemanaIndex + 1) % 7;
    estado.diaMes += 1;
    const maxDias = DIAS_NO_MES[estado.mesIndex] || 30;
    if (estado.diaMes > maxDias) {
      estado.diaMes = 1;
      estado.mesIndex = (estado.mesIndex + 1) % 12;
    }
  }
  const totalMin = Math.floor(estado.minutosDoJogo);
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  setTextIfChanged('gameTime', elCache.gameTime, `${hh}:${mm}`);
  setTextIfChanged('gameDate', elCache.gameDate, `${DIAS_SEMANA[estado.diaSemanaIndex]}, ${estado.diaMes} ${MESES[estado.mesIndex]}`);

  const isNight = window.MAPA ? window.MAPA.isNight() : (totalMin < 360 || totalMin >= 1140);
  const desiredIcon = isNight ? 'moon' : 'sun';
  if (lastRendered.clockIcon !== desiredIcon) {
    lastRendered.clockIcon = desiredIcon;
    elCache.clockIcon.innerHTML = isNight ? ICONS.moon : ICONS.sun;
  }
}

function focarNoMapa(wx, wz, zoomFactor = 0.65) {
  if (!window.MAPA) return;
  const { camera, controls } = window.MAPA;
  const clampedX = Math.max(-120, Math.min(120, wx));
  const clampedZ = Math.max(-120, Math.min(120, wz));
  const offset = new window.MAPA.THREE.Vector3().subVectors(camera.position, controls.target);
  if (zoomFactor !== 1) offset.multiplyScalar(zoomFactor);
  const len = offset.length();
  const minD = controls.minDistance || 45;
  const maxD = controls.maxDistance || 470;
  if (len < minD) offset.setLength(minD);
  if (len > maxD) offset.setLength(maxD);
  controls.target.set(clampedX, 0, clampedZ);
  camera.position.copy(controls.target).add(offset);
  controls.update();
  atualizarTerritorio();
}

function montarConteudoPainel(chave) {
  const body = elCache.drawerBody;
  body.innerHTML = '';

  if (chave === 'negocios') {
    elCache.drawerTitle.textContent = 'Negócios & Renda';
    const totalBox = document.createElement('div');
    totalBox.className = 'gf-card-item';
    totalBox.innerHTML = `<div class="gf-card-item-row"><span class="gf-item-title">Renda Total por Ciclo</span><span class="gf-item-income">+${fmtK(estado.renda)}</span></div><span class="gf-item-sub">${estado.negocios.length} estabelecimentos sob controle</span>`;
    body.appendChild(totalBox);

    estado.negocios.forEach((neg, idx) => {
      const cardItem = document.createElement('div');
      cardItem.className = 'gf-card-item';
      const coords = BLOCK_CENTERS[idx % BLOCK_CENTERS.length];
      cardItem.innerHTML = `
        <div class="gf-card-item-row">
          <div><div class="gf-item-title">${neg.nome}</div><div class="gf-item-sub">${neg.tipo}</div></div>
          <button type="button" class="gf-go-btn" data-go-x="${coords}" data-go-z="${coords}">IR</button>
        </div>
        <div class="gf-item-income">+$ ${fmtInt(neg.renda)} / ciclo</div>
      `;
      body.appendChild(cardItem);
    });
    return;
  }

  if (chave === 'equipe') {
    elCache.drawerTitle.textContent = 'Equipe & Tenentes';
    estado.equipe.forEach((membro) => {
      const cardItem = document.createElement('div');
      cardItem.className = 'gf-card-item';
      cardItem.innerHTML = `
        <div class="gf-card-item-row">
          <div><div class="gf-item-title">${membro.nome}</div><div class="gf-item-sub">${membro.funcao}</div></div>
          <span class="gf-item-reward">${membro.lealdade}%</span>
        </div>
        <div class="gf-prog-track"><div class="gf-prog-fill loyalty" style="width:${membro.lealdade}%"></div></div>
      `;
      body.appendChild(cardItem);
    });
    return;
  }

  if (chave === 'missoes') {
    elCache.drawerTitle.textContent = 'Missões Ativas';
    estado.missoes.forEach((missao) => {
      const cardItem = document.createElement('div');
      cardItem.className = 'gf-card-item';
      cardItem.innerHTML = `
        <div class="gf-card-item-row"><div class="gf-item-title">${missao.titulo}</div><span class="gf-item-reward">${missao.recompensa}</span></div>
        <div class="gf-item-sub">${missao.descricao}</div>
        <div class="gf-prog-track"><div class="gf-prog-fill" style="width:${missao.progresso}%"></div></div>
      `;
      body.appendChild(cardItem);
    });
    return;
  }

  if (chave === 'mapa') {
    elCache.drawerTitle.textContent = 'Legenda de Territórios';
    estado.familias.forEach((fam) => {
      const item = document.createElement('div');
      item.className = 'gf-legend-item';
      const [gx, gz] = fam.quarteiroes[0] || [2, 2];
      item.innerHTML = `
        <div class="gf-legend-left">
          <span class="gf-swatch" style="background:${fam.cor}"></span>
          <div><div class="gf-item-title">${fam.nome}</div><div class="gf-item-sub">Controle: ${fam.controle}%</div></div>
        </div>
        <button type="button" class="gf-go-btn" data-go-x="${BLOCK_CENTERS[gx]}" data-go-z="${BLOCK_CENTERS[gz]}">IR</button>
      `;
      body.appendChild(item);
    });
    return;
  }

  if (chave === 'estatisticas') {
    elCache.drawerTitle.textContent = 'Estatísticas da Família';
    const grid = document.createElement('div');
    grid.className = 'gf-stat-grid';
    grid.innerHTML = `
      <div class="gf-stat-cell"><div class="gf-item-sub">Caixa Atual</div><div class="gf-stat-val">$ ${fmtInt(estado.dinheiro)}</div></div>
      <div class="gf-stat-cell"><div class="gf-item-sub">Renda / Ciclo</div><div class="gf-stat-val">+${fmtK(estado.renda)}</div></div>
      <div class="gf-stat-cell"><div class="gf-item-sub">Estrelas</div><div class="gf-stat-val">${estado.estrelas}</div></div>
      <div class="gf-stat-cell"><div class="gf-item-sub">Negócios</div><div class="gf-stat-val">${estado.negocios.length}</div></div>
    `;
    body.appendChild(grid);
    return;
  }

  if (chave === 'conquistas') {
    elCache.drawerTitle.textContent = 'Conquistas';
    DADOS_EXEMPLO.conquistas.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'gf-card-item';
      item.innerHTML = `<div class="gf-card-item-row"><div class="gf-item-title">${c.titulo}</div><span class="gf-item-income">Concluída</span></div><div class="gf-item-sub">${c.desc}</div>`;
      body.appendChild(item);
    });
    return;
  }

  if (chave === 'configuracoes') {
    elCache.drawerTitle.textContent = 'Configurações do Mapa';
    const env = window.MAPA ? window.MAPA.getEnvState() : { labelsVisible: false, rainEnabled: false, dayNightMode: 'auto' };

    const addToggleRow = (label, isOn, clickId) => {
      const row = document.createElement('div');
      row.className = 'gf-setting-row';
      row.innerHTML = `<span class="gf-item-title">${label}</span><button type="button" class="gf-setting-btn ${isOn ? 'is-on' : ''}" data-bridge-click="${clickId}">${isOn ? 'LIGADO' : 'DESLIGADO'}</button>`;
      body.appendChild(row);
    };

    addToggleRow('Nomes dos prédios', env.labelsVisible, 'toggle-labels');
    addToggleRow('Chuva na cidade', env.rainEnabled, 'toggle-rain');

    const dnRow = document.createElement('div');
    dnRow.className = 'gf-setting-row';
    const dnText = env.dayNightMode === 'auto' ? 'AUTO' : (env.dayNightMode === 'night' ? 'NOITE' : 'DIA');
    dnRow.innerHTML = `<span class="gf-item-title">Ciclo Dia / Noite</span><button type="button" class="gf-setting-btn is-on" data-bridge-click="toggle-daynight">${dnText}</button>`;
    body.appendChild(dnRow);
    return;
  }

  elCache.drawerTitle.textContent = 'Pausa';
  const pauseCard = document.createElement('div');
  pauseCard.className = 'gf-card-item';
  pauseCard.innerHTML = `<div class="gf-item-title">Distrito 09 em Execução</div><div class="gf-item-sub">A simulação 3D continua ativa ao fundo. Você pode centralizar a câmera ou fechar este painel.</div><div style="margin-top:6px"><button type="button" class="gf-go-btn" data-bridge-click="reset">CENTRALIZAR CÂMERA</button></div>`;
  body.appendChild(pauseCard);
}

function abrirPainel(chave) {
  if (estado.painelAberto === chave && !elCache.drawer.hidden) {
    fecharPainel();
    return;
  }
  estado.painelAberto = chave;
  montarConteudoPainel(chave);
  elCache.drawer.hidden = false;
  requestAnimationFrame(() => {
    elCache.drawer.classList.add('is-open');
    elCache.backdrop.classList.add('is-open');
  });
  document.querySelectorAll('#game-hud .gf-icon-btn[data-panel]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.panel === chave);
  });
}

function fecharPainel() {
  estado.painelAberto = null;
  elCache.drawer.classList.remove('is-open');
  elCache.backdrop.classList.remove('is-open');
  document.querySelectorAll('#game-hud .gf-icon-btn[data-panel]').forEach((btn) => btn.classList.remove('is-active'));
  setTimeout(() => {
    if (!estado.painelAberto) elCache.drawer.hidden = true;
  }, 190);
}

function setMenuAtivo(menu) {
  estado.menuAtivo = menu;
  document.querySelectorAll('#game-hud .gf-nav-btn[data-menu]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.menu === menu);
  });
  if (window.HUD_HOOKS && typeof window.HUD_HOOKS.aoTrocarMenu === 'function') {
    window.HUD_HOOKS.aoTrocarMenu(menu);
  }
  if (menu === 'cidade') {
    fecharPainel();
    if (window.MAPA) window.MAPA.centralizar();
  } else {
    abrirPainel(menu);
  }
}

document.querySelectorAll('#game-hud .gf-nav-btn[data-menu]').forEach((btn) => btn.addEventListener('click', () => setMenuAtivo(btn.dataset.menu)));
document.querySelectorAll('#game-hud .gf-icon-btn[data-panel]').forEach((btn) => btn.addEventListener('click', () => abrirPainel(btn.dataset.panel)));
document.getElementById('gf-mission-alert').addEventListener('click', () => { setMenuAtivo('missoes'); abrirPainel('missoes'); });
document.getElementById('gf-drawer-close').addEventListener('click', fecharPainel);
elCache.backdrop.addEventListener('click', fecharPainel);

document.querySelector('#game-hud .gf-top-left').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  if (btn.dataset.action === 'add-diamonds') estado.diamantes += 100;
  if (btn.dataset.action === 'add-stars') estado.estrelas += 5;
  atualizarTopoEResources();
});

elCache.drawerBody.addEventListener('click', (e) => {
  const goBtn = e.target.closest('button[data-go-x]');
  if (goBtn) {
    focarNoMapa(Number(goBtn.dataset.goX), Number(goBtn.dataset.goZ), 0.62);
    fecharPainel();
    return;
  }
  const bridgeBtn = e.target.closest('button[data-bridge-click]');
  if (bridgeBtn) {
    const targetEl = document.getElementById(bridgeBtn.dataset.bridgeClick);
    if (targetEl) targetEl.click();
    if (estado.painelAberto === 'configuracoes') montarConteudoPainel('configuracoes');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && estado.painelAberto) fecharPainel();
});

let miniZoom = 1.0;
const WORLD_SPAN = 290;

function worldToMini(wx, wz, size) {
  const pad = 10;
  const inner = size - pad * 2;
  const nx = (wx / WORLD_SPAN) * miniZoom + 0.5;
  const nz = (wz / WORLD_SPAN) * miniZoom + 0.5;
  return { x: pad + nx * inner, y: pad + nz * inner };
}

function miniToWorld(mx, my, size) {
  const pad = 10;
  const inner = size - pad * 2;
  const nx = (mx - pad) / inner;
  const nz = (my - pad) / inner;
  return { x: ((nx - 0.5) / miniZoom) * WORLD_SPAN, z: ((nz - 0.5) / miniZoom) * WORLD_SPAN };
}

function desenharMinimapa() {
  const canvas = elCache.miniCanvas;
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const size = Math.max(96, Math.round(rect.width || 200));
  if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
    canvas.width = size * dpr;
    canvas.height = size * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#11151d';
  ctx.fillRect(0, 0, size, size);

  for (let gx = 0; gx < 5; gx++) {
    for (let gz = 0; gz < 5; gz++) {
      const bx = BLOCK_CENTERS[gx];
      const bz = BLOCK_CENTERS[gz];
      let ownerColor = 'rgba(255,255,255,0.05)';
      for (const fam of estado.familias) {
        if (fam.quarteiroes.some(([qx, qz]) => qx === gx && qz === gz)) {
          ownerColor = fam.corAlpha;
          break;
        }
      }
      const p1 = worldToMini(bx - 18, bz - 18, size);
      const p2 = worldToMini(bx + 18, bz + 18, size);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    }
  }

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
  ctx.lineWidth = Math.max(1.5, 2.2 * miniZoom);
  for (const r of ROAD_AXES) {
    const a = worldToMini(r, -135, size);
    const b = worldToMini(r, 135, size);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    const c = worldToMini(-135, r, size);
    const d = worldToMini(135, r, size);
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
  }

  const pCenter = worldToMini(0, 0, size);
  const pEdge = worldToMini(18, 0, size);
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(pCenter.x, pCenter.y, Math.max(2.5, pEdge.x - pCenter.x), 0, Math.PI * 2);
  ctx.fill();

  const target = window.MAPA ? window.MAPA.controls.target : { x: 0, z: 0 };
  const camPt = worldToMini(target.x, target.z, size);
  ctx.strokeStyle = '#f6c522';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(camPt.x, camPt.y, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f6c522';
  ctx.beginPath();
  ctx.arc(camPt.x, camPt.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

let minimapDragging = false;
function moverPorMinimapa(clientX, clientY) {
  const rect = elCache.miniCanvas.getBoundingClientRect();
  const w = worldToMini(0, 0, rect.width || 200);
  void w;
  const pt = miniToWorld(clientX - rect.left, clientY - rect.top, rect.width || 200);
  focarNoMapa(pt.x, pt.z, 1);
}

elCache.miniCanvas.addEventListener('pointerdown', (e) => { minimapDragging = true; moverPorMinimapa(e.clientX, e.clientY); });
window.addEventListener('pointermove', (e) => { if (minimapDragging) moverPorMinimapa(e.clientX, e.clientY); });
window.addEventListener('pointerup', () => { minimapDragging = false; });

document.getElementById('gf-mini-in').addEventListener('click', () => { miniZoom = Math.min(2.0, Number((miniZoom + 0.25).toFixed(2))); desenharMinimapa(); });
document.getElementById('gf-mini-out').addEventListener('click', () => { miniZoom = Math.max(0.85, Number((miniZoom - 0.25).toFixed(2))); desenharMinimapa(); });
document.getElementById('gf-mini-expand').addEventListener('click', () => elCache.rightDock.classList.toggle('is-expanded'));

atualizarTopoEResources();
atualizarTerritorio();
avancarRelogioJogo(0);
desenharMinimapa();

function animate(){
 requestAnimationFrame(animate);
 const delta=Math.min(clock.getDelta(),0.05);
 simTime+=delta;
 updateLighting(delta);
 updateRain(delta);
 updateIntersections(simTime);
 updatePatrolBeacons(simTime);
 updateCars(delta);
 updatePedestrians(delta);
 updateClouds(delta);
 controls.update();
 renderer.render(scene,camera);
 updateSharpLabels();

 // Atualizações do HUD integradas ao loop principal
 avancarRelogioJogo(delta);
 atualizarTerritorio();
 desenharMinimapa();
}
animate();
