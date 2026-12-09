try {
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const manifest=await fetch('./assets/manifest.json').then(r=>{if(!r.ok)throw Error('Manifest missing');return r.json()});
const scene=new THREE.Scene();scene.background=new THREE.Color(0x172638);
const camera=new THREE.PerspectiveCamera(38,1,.01,100);camera.position.set(.18,.16,.42);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;$('stage').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9edff,0x405064,2));const key=new THREE.DirectionalLight(0xffffff,3.1);key.position.set(2,3,4);scene.add(key);const fill=new THREE.DirectionalLight(0x83b9e8,1.4);fill.position.set(-3,-1,-2);scene.add(fill);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=.12;controls.maxDistance=1.2;controls.target.set(0,0,0);
const root=new THREE.Group();scene.add(root);const nodes=new Map(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let selected='battery',exploded=false,tool='Precision driver';const removed=new Set(),screwsDone=new Set(),cablesDone=new Set();let challengeReinstalled=false;
const data=Object.fromEntries(manifest.parts.map(p=>[p.id,p]));
const loader=new GLTFLoader();const gltf=await loader.loadAsync('./assets/smartphone_assembled.glb');
gltf.scene.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.castShadow=true;o.receiveShadow=true;nodes.set(o.name,o);o.userData.part=o.name;}});root.add(gltf.scene);$('loading').textContent='3D model loaded · '+nodes.size+' meshes';
const colors={};for(const [id,obj] of nodes){colors[id]=obj.material.color.clone();}
const inventory=['display','battery','mainboard','camera','speaker','usb_c','chassis','rear_cover','battery_flex','display_flex','screw_01','screw_02','screw_03','screw_04'];
const labels={display:'Display assembly',battery:'Battery',mainboard:'Main logic board',camera:'Camera module',speaker:'Loudspeaker',usb_c:'USB-C charging port',chassis:'Midframe',rear_cover:'Rear cover',battery_flex:'Battery flex cable',display_flex:'Display flex cable',screw_01:'Frame screw 1',screw_02:'Frame screw 2',screw_03:'Frame screw 3',screw_04:'Frame screw 4'};
function cableKey(id){return ({battery:'battery_flex',display:'display_flex',mainboard:'battery_flex',camera:'battery_flex',usb_c:'battery_flex'})[id]||id;}
function requiredReady(id){const req=data[id]?.requires||[];return req.every(r=>r.includes('flex')?cablesDone.has(r):removed.has(r)||r.startsWith('screw_')&&removed.has(r));}
function offset(id){return (data[id]?.exploded_offset_mm||[0,0,0]).map(v=>v/1000)}
function refreshPositions(){for(const [id,obj] of nodes){if(!obj.userData.home)obj.userData.home=obj.position.clone();const off=offset(id);obj.position.copy(obj.userData.home);if(exploded){obj.position.add(new THREE.Vector3(...off));}}}
function select(id){if(!nodes.has(id))return;selected=id;renderUI();}
function renderUI(){for(const id of inventory){const obj=nodes.get(id);if(obj)obj.visible=!removed.has(id);}
for(const b of document.querySelectorAll('[data-part]')){b.setAttribute('aria-pressed',String(b.dataset.part===selected));b.querySelector('small').textContent=removed.has(b.dataset.part)?'Removed':'Installed';}
const d=data[selected]||{};$('partName').textContent=labels[selected]||selected;$('partState').textContent=removed.has(selected)?'Removed':'Installed';$('description').textContent=d.id?`${d.name}. Suggested tool: ${d.tool}.`:'Select a component.';
$('screwState').textContent=d.screws?(screwsDone.has(selected)?'Released':`${d.screws} secured`):'None required';$('cableState').textContent=d.cables?(cablesDone.has(selected)?'Disconnected':`${d.cables} connected`):'None required';
const toolOK=tool===d.tool;$('releaseScrews').disabled=!d.screws||screwsDone.has(selected)||removed.has(selected)||tool!=='Precision driver';$('disconnect').disabled=!d.cables||cablesDone.has(selected)||removed.has(selected)||!['Tweezers','Spudger'].includes(tool);$('remove').disabled=removed.has(selected)||!toolOK||!requiredReady(selected)||!!d.screws&&!screwsDone.has(selected)||!!d.cables&&!cablesDone.has(selected);$('reinstall').disabled=!removed.has(selected)||!toolOK;
$('status').textContent=removed.has(selected)?'Component removed. Select the matching tool to reinstall it.':!toolOK?`Choose ${d.tool} to work on this component.`:!requiredReady(selected)?'Remove the required parent components or disconnect prerequisite flex cables first.': 'Component ready for the next simulated repair action.';
const n=removed.size;$('removedCount').textContent=n+' removed';$('inventoryMeter').style.width=(n/inventory.length*100)+'%';let step=cablesDone.has('battery_flex')?1:0;if(removed.has('battery'))step=2;if(challengeReinstalled)step=3;$('challengeMeter').style.width=(step/3*100)+'%';$('challengeText').textContent=`Progress: ${step} / 3`;$('toolHint').textContent=`Selected: ${tool} · Suggested: ${d.tool||'—'}`;
}
const partsEl=$('parts');for(const id of inventory){const b=document.createElement('button');b.className='part';b.dataset.part=id;b.innerHTML=`<span>${labels[id]}</span><small>Installed</small>`;b.addEventListener('click',()=>select(id));partsEl.appendChild(b)}
$('tools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(!b)return;tool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('selected',x===b));renderUI()});
$('releaseScrews').onclick=()=>{if(tool!=='Precision driver')return;screwsDone.add(selected);renderUI()};$('disconnect').onclick=()=>{if(!['Tweezers','Spudger'].includes(tool))return;cablesDone.add(cableKey(selected));renderUI()};
$('remove').onclick=()=>{if($('remove').disabled)return;removed.add(selected);if(selected==='battery')challengeReinstalled=false;renderUI()};$('reinstall').onclick=()=>{if($('reinstall').disabled)return;removed.delete(selected);if(selected==='battery'&&cablesDone.has('battery_flex'))challengeReinstalled=true;renderUI()};
$('explode').onclick=()=>{exploded=true;refreshPositions();$('viewState').textContent='Exploded view';};$('assemble').onclick=()=>{exploded=false;removed.clear();screwsDone.clear();cablesDone.clear();challengeReinstalled=false;for(const obj of nodes.values())obj.visible=true;refreshPositions();$('viewState').textContent='Assembled model';renderUI()};$('resetView').onclick=()=>{controls.reset();camera.position.set(.18,.16,.42);controls.target.set(0,0,0)};$('zoomIn').onclick=()=>{camera.position.multiplyScalar(.82)};$('zoomOut').onclick=()=>{camera.position.multiplyScalar(1.22)};
$('resetChallenge').onclick=()=>{selected='battery';removed.delete('battery');cablesDone.delete('battery_flex');screwsDone.delete('battery');challengeReinstalled=false;renderUI()};
renderer.domElement.addEventListener('pointerup',e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([...nodes.values()].filter(o=>o.visible),true);if(hits.length){let o=hits[0].object;while(o&&!o.userData.part)o=o.parent;if(o?.userData.part)select(o.userData.part)}});
function resize(){const w=$('stage').clientWidth,h=$('stage').clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}new ResizeObserver(resize).observe($('stage'));resize();refreshPositions();renderUI();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}animate();

} catch (err) {
 console.error("ElectroExplorer startup failed", err);
 const box=document.getElementById("loading");
 if(box) { box.textContent="3D engine could not start: "+(err?.message||String(err))+". Open this project from an HTTPS website, not a content:// file."; box.style.color="#ffd18a"; box.style.maxWidth="90%"; box.style.whiteSpace="normal"; }
}
