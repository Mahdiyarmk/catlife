import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";

const socket = io();
const gameEl = document.querySelector("#game");
const welcome = document.querySelector("#welcome");
const nameInput = document.querySelector("#playerName");
const playBtn = document.querySelector("#playBtn");
const hud = document.querySelector("#hud");
const playerCount = document.querySelector("#playerCount");
const myNameEl = document.querySelector("#myName");
const joystick = document.querySelector("#joystick");
const stick = document.querySelector("#stick");
const chatBox = document.querySelector("#chatBox");
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const chatMessages = document.querySelector("#chatMessages");
const hint = document.querySelector("#hint");
const toast = document.querySelector("#toast");

let joined = false, myId = null, myCat = null;
const cats = new Map();
const keys = new Set();
const moveInput = { x: 0, z: 0 };
let lastSent = 0;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#b9d9c2");
scene.fog = new THREE.Fog("#b9d9c2", 28, 75);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 150);
camera.position.set(0, 11, 13);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
gameEl.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x78917b, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.1);
sun.position.set(-8, 15, 8); sun.castShadow = true; scene.add(sun);

const mat = (color, roughness=0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat("#8fbd91"));
ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);

function box(w,h,d,color,x,y,z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(color));
  m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}
// paths and a small cozy shared town
box(8,.05,90,"#d9cba9",0,.03,0);
box(90,.05,7,"#d9cba9",0,.04,0);
for (let i=0;i<18;i++) {
  const x = (i%6)*11-27, z = Math.floor(i/6)*13-13;
  if (Math.abs(x)<7 && Math.abs(z)<7) continue;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,1.4,7),mat("#8a6244"));
  trunk.position.set(x,.7,z); trunk.castShadow=true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.25,10,8),mat(i%2?"#4f9868":"#68a875"));
  crown.position.set(x,2,z); crown.castShadow=true; scene.add(crown);
}
function house(x,z,color) {
  box(4,2.7,3.5,color,x,1.35,z);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1,1.7,4),mat("#8a6259"));
  roof.position.set(x,3.5,z); roof.rotation.y=Math.PI/4; roof.castShadow=true; scene.add(roof);
  box(.8,1.5,.08,"#684c3d",x,0.8,z+1.8);
  box(.7,.7,.08,"#bde4e7",x-1.25,1.7,z+1.8);
}
house(-12,-10,"#f1d4a8"); house(13,-12,"#d6c5ee"); house(-13,13,"#f0c3bf"); house(13,13,"#c4d9ed");
for(let i=0;i<10;i++){
  const f = new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),mat(["#f7d66b","#e98d9a","#ffffff"][i%3]));
  f.position.set(Math.sin(i*8)*7,.35,Math.cos(i*8)*7); scene.add(f);
}

function makeCat(id, data) {
  const group = new THREE.Group();
  const fur = mat(data.color || "#e6a86a");
  const cream = mat("#fff0d7");
  const dark = mat("#3d3935");
  const body = new THREE.Mesh(new THREE.SphereGeometry(.55,16,12),fur);
  body.scale.set(1, .85, 1.25); body.position.y=.65; body.castShadow=true; group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.48,18,14),fur);
  head.position.set(0,1.25,.48); head.castShadow=true; group.add(head);
  for (const side of [-1,1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.18,.42,4),fur);
    ear.position.set(side*.31,1.68,.47); ear.rotation.z=side*-.18; group.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),dark);
    eye.position.set(side*.17,1.31,.88); group.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),mat("#e58c9a"));
  nose.position.set(0,1.16,.91); group.add(nose);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.8,8),fur);
  tail.position.set(0,.85,-.75); tail.rotation.x=-.9; group.add(tail);
  const labelCanvas = document.createElement("canvas"); labelCanvas.width=256; labelCanvas.height=64;
  const ctx = labelCanvas.getContext("2d");
  ctx.fillStyle="#203b2b"; ctx.font="bold 30px Tahoma"; ctx.textAlign="center"; ctx.fillText(data.name || "Cat",128,42);
  const texture = new THREE.CanvasTexture(labelCanvas);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({map:texture, transparent:true}));
  label.position.y=2.15; label.scale.set(2.2,.55,1); group.add(label);
  group.position.set(data.x||0,0,data.z||0); group.rotation.y=data.rotation||0;
  scene.add(group);
  cats.set(id,{group,data});
  return group;
}
function updateCount(){ playerCount.textContent = String(cats.size); }
function addOrUpdate(data) {
  if (cats.has(data.id)) {
    const c=cats.get(data.id); c.data=data;
    c.group.position.set(data.x,0,data.z); c.group.rotation.y=data.rotation||0;
  } else makeCat(data.id,data);
  updateCount();
}
function removeCat(id) { const c=cats.get(id); if(c){scene.remove(c.group);cats.delete(id);updateCount();} }

playBtn.addEventListener("click",()=>{
  if(joined) return;
  const name = nameInput.value.trim() || "گربه";
  myNameEl.textContent=name;
  welcome.classList.add("hidden"); hud.classList.remove("hidden");
  joystick.classList.remove("hidden"); chatBox.classList.remove("hidden"); hint.classList.remove("hidden");
  socket.emit("join-world",{name}); joined=true;
  showToast("به شهر گربه‌ها خوش اومدی!");
});
socket.on("connect",()=>{myId=socket.id;});
socket.on("world-state",list=>{ list.forEach(addOrUpdate); });
socket.on("player-joined",data=>{addOrUpdate(data);showToast(`${data.name} وارد شهر شد`);});
socket.on("player-moved",data=>addOrUpdate(data));
socket.on("player-left",id=>removeCat(id));
socket.on("chat",data=>{
  const line=document.createElement("div"); line.className="chat-line";
  const strong=document.createElement("b"); strong.textContent=data.name+": ";
  line.append(strong,document.createTextNode(data.message)); chatMessages.appendChild(line);
  chatMessages.scrollTop=chatMessages.scrollHeight;
  while(chatMessages.children.length>8) chatMessages.firstChild.remove();
});
socket.on("disconnect",()=>showToast("اتصال قطع شد؛ دوباره وصل می‌شویم..."));

chatForm.addEventListener("submit",e=>{
  e.preventDefault(); const value=chatInput.value.trim();
  if(value){socket.emit("chat",value);chatInput.value="";}
});

window.addEventListener("keydown",e=>keys.add(e.key.toLowerCase()));
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));

let dragging=false, joyX=0, joyY=0;
function setStick(e){
  const r=joystick.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
  let dx=e.clientX-cx, dy=e.clientY-cy, len=Math.hypot(dx,dy), max=37;
  if(len>max){dx=dx/len*max;dy=dy/len*max;}
  stick.style.transform=`translate(${dx}px,${dy}px)`;
  joyX=dx/max; joyY=dy/max;
}
joystick.addEventListener("pointerdown",e=>{dragging=true;joystick.setPointerCapture(e.pointerId);setStick(e);});
joystick.addEventListener("pointermove",e=>{if(dragging)setStick(e);});
function resetStick(){dragging=false;joyX=0;joyY=0;stick.style.transform="";}
joystick.addEventListener("pointerup",resetStick);
joystick.addEventListener("pointercancel",resetStick);

const clock = new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  const me=cats.get(myId);
  if(joined && me){
    let dx=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0);
    let dz=(keys.has("s")||keys.has("arrowdown")?1:0)-(keys.has("w")||keys.has("arrowup")?1:0);
    dx += joyX; dz += joyY;
    const len=Math.hypot(dx,dz);
    if(len>.08){
      dx/=Math.max(1,len); dz/=Math.max(1,len);
      me.group.position.x+=dx*5*dt; me.group.position.z+=dz*5*dt;
      me.group.rotation.y=Math.atan2(dx,dz);
      const now=performance.now();
      if(now-lastSent>70){
        socket.emit("move",{x:me.group.position.x,z:me.group.position.z,rotation:me.group.rotation.y});
        lastSent=now;
      }
    }
    camera.position.lerp(new THREE.Vector3(me.group.position.x,10.5,me.group.position.z+12),.06);
    camera.lookAt(me.group.position.x,0,me.group.position.z);
  }
  renderer.render(scene,camera);
}
animate();
window.addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
let toastTimer;
function showToast(message){
  toast.textContent=message;toast.classList.remove("hidden");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.add("hidden"),2200);
}