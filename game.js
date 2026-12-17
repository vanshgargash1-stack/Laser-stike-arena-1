(() => {
const $ = id => document.getElementById(id);
const video=$("camera"), menu=$("menu"), hud=$("hud"), error=$("menuError");
let scene,camera,renderer,clock,gun,shieldMesh,botGroup=[],running=false,health=100,score=0,shield=false,roomSocket=null,roomCode="",wave=1,spawnTimer=0,fireTimer=0,deviceBaseline=null;
const raycaster=new THREE.Raycaster(), center=new THREE.Vector2(0,0);
function say(t){$("toast").textContent=t;clearTimeout(say.timer);say.timer=setTimeout(()=>$("toast").textContent="",1400)}
async function startCamera(){
  if(!navigator.mediaDevices?.getUserMedia) throw new Error("This browser cannot access the camera. Try Chrome on Android over HTTPS.");
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});
  video.srcObject=stream;video.style.display="block";await video.play();
}
function init3D(){
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0x06111d,8,28);
  camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,80);camera.position.set(0,1.55,0);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;$("game").innerHTML="";$("game").appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0x9ceeff,0x15202c,2));
  const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(2,5,3);scene.add(light);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(14,48),new THREE.MeshBasicMaterial({color:0x07334a,transparent:true,opacity:.12,side:THREE.DoubleSide}));floor.rotation.x=-Math.PI/2;floor.position.set(0,-1.5,-7);scene.add(floor);
  makeGun();clock=new THREE.Clock();window.addEventListener("resize",resize);renderer.setAnimationLoop(tick);
}
function makeGun(){
  gun=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(.22,.18,.72),new THREE.MeshStandardMaterial({color:0x172b3c,metalness:.8,roughness:.25}));body.position.set(.42,-.34,-.7);gun.add(body);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.48,12),new THREE.MeshStandardMaterial({color:0x36dfff,emissive:0x087ca5,emissiveIntensity:1.8,metalness:.5}));barrel.rotation.x=Math.PI/2;barrel.position.set(.42,-.29,-1.18);gun.add(barrel);
  const grip=new THREE.Mesh(new THREE.BoxGeometry(.12,.28,.16),new THREE.MeshStandardMaterial({color:0x07111d}));grip.position.set(.42,-.53,-.58);gun.add(grip);
  camera.add(gun);scene.add(camera);
  shieldMesh=new THREE.Mesh(new THREE.SphereGeometry(1.35,24,16),new THREE.MeshBasicMaterial({color:0x23dfff,wireframe:true,transparent:true,opacity:.2}));shieldMesh.position.set(0,0,-.1);camera.add(shieldMesh);shieldMesh.visible=false;
}
function spawnBot(){
  const g=new THREE.Group();const color=0xff426e;
  const mat=new THREE.MeshStandardMaterial({color:0x26394b,metalness:.65,roughness:.3,emissive:0x360c25});
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),mat);g.add(core);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.13,12,12),new THREE.MeshBasicMaterial({color}));eye.position.set(0,.08,.36);g.add(eye);
  for(let s of [-1,1]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.13,.5,.14),mat);arm.position.set(s*.48,-.05,0);arm.rotation.z=s*.3;g.add(arm)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.025,6,28),new THREE.MeshBasicMaterial({color:0xff4a78}));ring.rotation.x=Math.PI/2;g.add(ring);
  const x=(Math.random()-.5)*4.6,y=(Math.random()-.5)*1.6,z=-(5+Math.random()*7);g.position.set(x,y,z);g.userData={hp:3,maxHp:3,phase:Math.random()*6,hit:0};scene.add(g);botGroup.push(g);
}
function resize(){if(!camera||!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function tick(){
 if(!running)return;const dt=Math.min(clock.getDelta(),.04);spawnTimer+=dt;
 if(spawnTimer>Math.max(1.1,3-wave*.12)&&botGroup.length<5){spawnBot();spawnTimer=0}
 for(const b of botGroup){b.userData.phase+=dt;b.position.y+=Math.sin(b.userData.phase*2)*dt*.16;b.position.x+=Math.sin(b.userData.phase)*dt*.22;b.rotation.y+=dt*.55;b.position.z+=dt*(shield?0.22:0.32);if(b.position.z>1.2){scene.remove(b);b.userData.hp=0;health=Math.max(0,health-12);updateHud()}}
 botGroup=botGroup.filter(b=>b.userData.hp>0);
 renderer.render(scene,camera);
 if(health<=0)finish();
}
function updateHud(){$("health").textContent=health;$("score").textContent=String(score).padStart(4,"0")}
function fire(){
 if(!running||performance.now()-fireTimer<230)return;fireTimer=performance.now();
 const origin=new THREE.Vector3(0,0,0);raycaster.setFromCamera(center,camera);
 const targets=raycaster.intersectObjects(botGroup,true);
 const start=new THREE.Vector3(.42,-.29,-1.18).applyMatrix4(camera.matrixWorld);
 const end=targets.length?targets[0].point:raycaster.ray.at(18,new THREE.Vector3());
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.012,.025,start.distanceTo(end),6),new THREE.MeshBasicMaterial({color:0x57f5ff,transparent:true,opacity:.9}));beam.position.copy(start).add(end).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().sub(start).normalize());scene.add(beam);setTimeout(()=>scene.remove(beam),90);
 if(targets.length){let obj=targets[0].object;while(obj.parent&&!obj.userData.hp)obj=obj.parent;if(obj.userData.hp){obj.userData.hp--;obj.scale.multiplyScalar(.96);if(obj.userData.hp<=0){scene.remove(obj);botGroup=botGroup.filter(b=>b!==obj);score+=100;if(score%500===0)wave++;say("TARGET ELIMINATED +100");updateHud();if(roomSocket)roomSocket.emit("shoot",{room:roomCode,hit:true})}}}
 else if(roomSocket)roomSocket.emit("shoot",{room:roomCode,hit:false});
}
function setShield(on){shield=on;shieldMesh.visible=on;$("shieldBtn").classList.toggle("active",on);if(roomSocket)roomSocket.emit("state",{room:roomCode,shield:on,health})}
async function begin(mode){
 error.textContent="";
 try{await startCamera()}catch(e){error.textContent=e.message+" Use HTTPS and allow camera permission.";return}
 menu.classList.add("hidden");hud.classList.remove("hidden");$("mode").textContent=mode; $("status").textContent="CAMERA ONLINE • SOLO SIMULATION";
 init3D();running=true;health=100;score=0;wave=1;spawnTimer=0;updateHud();for(let i=0;i<3;i++)spawnBot();
 if(mode==="ROOM")connectRoom();
}
function connectRoom(){
 if(typeof io!=="function"){$("roomStatus").textContent="SERVER NOT CONNECTED";say("MULTIPLAYER SERVER NOT AVAILABLE");return}
 roomSocket=io();roomSocket.on("connect",()=>{roomSocket.emit("join-room",roomCode);$("roomStatus").textContent="ROOM "+roomCode});
 roomSocket.on("room-update",data=>say(data.message||"PLAYER JOINED"));
 roomSocket.on("peer-state",data=>{if(data.shield)say("ALLY SHIELD ACTIVE")});
 roomSocket.on("connect_error",()=>{$("roomStatus").textContent="OFFLINE • SOLO FALLBACK";$("mode").textContent="SOLO"});
}
function finish(){if(!running)return;running=false;renderer.setAnimationLoop(null);$("finalScore").textContent=score;$("endPanel").classList.remove("hidden");}
$("soloBtn").onclick=()=>begin("SOLO");
$("joinBtn").onclick=()=>{roomCode=$("roomInput").value.trim().toUpperCase();if(roomCode.length<3){error.textContent="Enter a room code with at least 3 characters.";return}begin("ROOM")};
$("fireBtn").addEventListener("pointerdown",e=>{e.preventDefault();fire()});
$("shieldBtn").addEventListener("pointerdown",e=>{e.preventDefault();setShield(true)});
["pointerup","pointercancel","pointerleave"].forEach(ev=>$("shieldBtn").addEventListener(ev,()=>setShield(false)));
$("againBtn").onclick=()=>{$("endPanel").classList.add("hidden");if(renderer){renderer.dispose();$("game").innerHTML=""}botGroup=[];begin(roomCode?"ROOM":"SOLO")};
$("menuBtn").onclick=()=>location.reload();
window.addEventListener("deviceorientation",e=>{if(!running||e.beta==null)return;if(deviceBaseline===null)deviceBaseline=e.beta;const raised=Math.abs(e.beta-deviceBaseline)>28;if(raised&&!shield)setShield(true);if(!raised&&shield)setShield(false)});
})();
