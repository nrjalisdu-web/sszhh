import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3f2);
scene.fog = new THREE.Fog(0xbfe3f2, 260, 520);

const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 900);
const HOME = { pos: new THREE.Vector3(86, 58, 118), target: new THREE.Vector3(0, 6, -6) };
camera.position.copy(HOME.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 14;
controls.maxDistance = 300;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.55;
canvas.addEventListener('pointerdown', () => controls.autoRotate = false, { once: true });

const sun = new THREE.DirectionalLight(0xfff2d8, 2.6);
sun.position.set(90, 130, 60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -150; sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150;
scene.add(sun);
const ambient = new THREE.HemisphereLight(0xcfeaff, 0x5d8a5a, 0.95);
scene.add(ambient);

const M = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- ground, roads, paths ---------- */
const world = new THREE.Group(); scene.add(world);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), M(0x69a85c));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);

function flat(w, d, color, x, z, y = 0.03, rot = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(color));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot;
  m.position.set(x, y, z); m.receiveShadow = true; world.add(m); return m;
}
flat(260, 11, 0x4b4f52, 0, 74);            // front road (Palashi side)
flat(9, 130, 0x8a8d90, 0, 8);              // central drive
flat(120, 6, 0xb8a888, -8, -38);           // path before buildings
flat(6, 74, 0xb8a888, -46, 6);             // pond-side path
flat(64, 5, 0xb8a888, 48, 34);             // field path
for (let i = 0; i < 26; i++) flat(3.4, 0.55, 0xf5f5f0, -118 + i * 9.5, 74, 0.06); // road dashes

/* ---------- pond ---------- */
const pond = new THREE.Group(); pond.position.set(-62, 0, 8); world.add(pond);
const waterMat = new THREE.MeshStandardMaterial({ color: 0x2e8fa8, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.92 });
const water = new THREE.Mesh(new THREE.CircleGeometry(30, 48), waterMat);
water.rotation.x = -Math.PI / 2; water.scale.set(1.25, 0.78, 1); water.position.y = 0.12;
pond.add(water);
const bank = new THREE.Mesh(new THREE.RingGeometry(29.4, 33.5, 48), M(0x8f9a6a));
bank.rotation.x = -Math.PI / 2; bank.scale.set(1.25, 0.78, 1); bank.position.y = 0.07; bank.receiveShadow = true;
pond.add(bank);
// ghat steps
for (let i = 0; i < 5; i++) pond.add(box(13, 0.5, 1.7, M(0xb9b3a4), 33 + i * 0.4, 0.25 + i * 0.32, 4 + i * 1.55));
// ripples
const ripples = [];
for (let i = 0; i < 7; i++) {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 32),
    new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  r.rotation.x = -Math.PI / 2;
  r.position.set(rand(-26, 26), 0.2, rand(-13, 13));
  r.userData.phase = Math.random();
  pond.add(r); ripples.push(r);
}

/* ---------- playground ---------- */
const field = flat(72, 48, 0x4e9a4c, 58, 8, 0.045);
flat(70, 1, 0xffffff, 58, 8, 0.07);                       // halfway line
const circle = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.1, 40), M(0xffffff));
circle.rotation.x = -Math.PI / 2; circle.position.set(58, 0.07, 8); world.add(circle);
flat(13, 4.6, 0xd9c08a, 58, 8, 0.065);                    // cricket pitch
function goalPost(x, flip) {
  const g = new THREE.Group(); const mat = M(0xf8fafc);
  [-4.4, 4.4].forEach(z => g.add(box(0.32, 3.4, 0.32, mat, 0, 1.7, z)));
  g.add(box(0.32, 0.32, 9.1, mat, 0, 3.4, 0));
  g.position.set(x, 0, 8); g.rotation.y = flip ? Math.PI : 0; world.add(g);
}
goalPost(24.5, false); goalPost(91.5, true);

/* ---------- buildings ---------- */
function signTexture(text, sub, bg = '#7c2d12', fg = '#fff7e6') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 190;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 190);
  x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(12, 12, 1000, 166);
  x.fillStyle = fg; x.textAlign = 'center';
  x.font = 'bold 64px "Hind Siliguri", sans-serif';
  x.fillText(text, 512, sub ? 86 : 118);
  if (sub) { x.font = '500 40px "Hind Siliguri", sans-serif'; x.fillText(sub, 512, 148); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

function hallBuilding({ w, floors, d = 17, wall = 0xe8dcc4, trim = 0x9a3b26, sign = null }) {
  const g = new THREE.Group();
  const floorH = 3.6, h = floors * floorH;
  g.add(box(w, h, d, M(wall), 0, h / 2, 0));
  g.add(box(w + 1.6, 0.9, d + 1.6, M(trim), 0, h + 0.45, 0));                 // parapet
  g.add(box(w + 0.8, 1.1, d + 0.8, M(trim), 0, 0.55, 0));                     // plinth
  const winMat = M(0x274b5c, { roughness: 0.25, metalness: 0.35 });
  const litMat = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: 0 });
  const cols = Math.floor(w / 4.4);
  for (let f = 0; f < floors; f++) {
    const y = 2 + f * floorH;
    g.add(box(w + 0.5, 0.34, d + 0.5, M(trim), 0, y + 1.55, 0));              // floor band
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + 3 + i * ((w - 6) / (cols - 1));
      [d / 2 + 0.06, -d / 2 - 0.06].forEach((z, side) => {
        const lit = Math.random() < 0.4;
        const win = box(1.7, 2.1, 0.12, lit ? litMat : winMat, x, y, z);
        win.castShadow = false; g.add(win);
        if (side === 0 && f > 0) g.add(box(2.5, 0.22, 1.25, M(0xcbbfa5), x, y - 1.25, z + 0.62)); // balcony slab
      });
    }
  }
  // entrance portico
  const portico = new THREE.Group();
  portico.add(box(13, 0.8, 5.4, M(trim), 0, 5.4, 0));
  [-5.4, -1.8, 1.8, 5.4].forEach(x => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 5.2, 12), M(0xf3ead6));
    col.position.set(x, 2.6, 2.1); col.castShadow = true; portico.add(col);
  });
  portico.add(box(5.4, 4.4, 0.3, M(0x3d2c1e), 0, 2.2, -1.2));
  portico.position.set(0, 0, d / 2 + 2.4);
  g.add(portico);
  if (sign) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.72, 34), 6.2),
      new THREE.MeshBasicMaterial({ map: signTexture(sign[0], sign[1]) }));
    s.position.set(0, h - 1.4, d / 2 + 0.35); g.add(s);
  }
  g.userData.litMat = litMat;
  return g;
}

const buildings = [];
const main = hallBuilding({ w: 78, floors: 4, sign: ['শহীদ সার্জেন্ট জহুরুল হক হল', 'ঢাকা বিশ্ববিদ্যালয়'] });
main.position.set(-6, 0, -58); world.add(main); buildings.push(main);
const ext1 = hallBuilding({ w: 52, floors: 5, wall: 0xdfe3da, trim: 0x51606b });
ext1.position.set(66, 0, -56); ext1.rotation.y = -0.1; world.add(ext1); buildings.push(ext1);
const ext2 = hallBuilding({ w: 44, floors: 4, wall: 0xe4d3b8, trim: 0x7c4a21 });
ext2.position.set(-84, 0, -54); ext2.rotation.y = 0.12; world.add(ext2); buildings.push(ext2);
const canteen = hallBuilding({ w: 30, floors: 2, d: 13, wall: 0xf0e2c8, trim: 0x2f6f4f });
canteen.position.set(38, 0, -34); world.add(canteen); buildings.push(canteen);

/* ---------- entrance arch + flag ---------- */
const arch = new THREE.Group();
const brick = M(0x9a3b26);
[-8.5, 8.5].forEach(x => { arch.add(box(2.6, 11, 2.6, brick, x, 5.5, 0)); arch.add(box(3.4, 0.8, 3.4, M(0xe8dcc4), x, 11.2, 0)); });
arch.add(box(21, 3.1, 3, brick, 0, 12.6, 0));
const archSign = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 2.7),
  new THREE.MeshBasicMaterial({ map: signTexture('শহীদ সার্জেন্ট জহুরুল হক হল', 'SHAHEED SERGEANT ZAHURUL HAQ HALL') }));
archSign.position.set(0, 12.6, 1.56); arch.add(archSign);
const archSign2 = archSign.clone(); archSign2.rotation.y = Math.PI; archSign2.position.z = -1.56; arch.add(archSign2);
arch.position.set(0, 0, 62); world.add(arch);

const flagGroup = new THREE.Group();
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 17, 10), M(0xd7dde2, { metalness: 0.6, roughness: 0.35 }));
pole.position.y = 8.5; pole.castShadow = true; flagGroup.add(pole);
const flagCanvas = document.createElement('canvas'); flagCanvas.width = 300; flagCanvas.height = 180;
const fx = flagCanvas.getContext('2d');
fx.fillStyle = '#006a4e'; fx.fillRect(0, 0, 300, 180);
fx.fillStyle = '#f42a41'; fx.beginPath(); fx.arc(135, 90, 54, 0, Math.PI * 2); fx.fill();
const flagGeo = new THREE.PlaneGeometry(7.5, 4.5, 24, 10);
const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(flagCanvas), side: THREE.DoubleSide }));
flag.position.set(3.85, 14.4, 0); flag.castShadow = true; flagGroup.add(flag);
flagGroup.position.set(16, 0, -36); world.add(flagGroup);

/* ---------- trees, lamps, benches, people ---------- */
function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.48 * s, 3.6 * s, 8), M(0x6b4a2f));
  trunk.position.y = 1.8 * s; trunk.castShadow = true; g.add(trunk);
  const greens = [0x2f7d3b, 0x3c9950, 0x256b32];
  for (let i = 0; i < 3; i++) {
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(2.1, 3.1) * s, 1), M(greens[i % 3], { flatShading: true }));
    blob.position.set(rand(-1.1, 1.1) * s, (4.6 + i * 1.25) * s, rand(-1.1, 1.1) * s);
    blob.castShadow = true; g.add(blob);
  }
  g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); world.add(g);
}
function palm(x, z) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 8.5, 8), M(0x8a6b4a));
  trunk.position.y = 4.25; trunk.rotation.z = rand(-0.07, 0.07); trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 8; i++) {
    const leaf = box(0.32, 0.08, 4.6, M(0x2e8b47), 0, 0, 2.1);
    const holder = new THREE.Group(); holder.add(leaf);
    holder.position.y = 8.6; holder.rotation.y = i / 8 * Math.PI * 2; holder.rotation.x = 0.5;
    g.add(holder);
  }
  g.position.set(x, 0, z); world.add(g);
}
const clearOf = (x, z) =>
  !(Math.abs(x + 62) < 44 && Math.abs(z - 8) < 30) &&      // pond
  !(x > 18 && x < 98 && z > -20 && z < 36) &&              // field
  !(z < -28) && !(Math.abs(x) < 8 && z > -40) && z < 66;   // buildings / drive / road
let planted = 0;
while (planted < 130) {
  const x = rand(-124, 124), z = rand(-88, 68);
  if (!clearOf(x, z)) continue;
  Math.random() < 0.22 ? palm(x, z) : tree(x, z, rand(0.85, 1.5));
  planted++;
}
for (let i = 0; i < 9; i++) palm(-104 + i * 10.5, -16 + Math.sin(i) * 3);   // pond palms
for (let i = 0; i < 7; i++) tree(-112 + i * 9, 34 + (i % 2) * 5, 1.25);    // pond bank shade

const lampHeads = [];
function lamp(x, z) {
  const g = new THREE.Group();
  g.add(box(0.22, 5.6, 0.22, M(0x374151), 0, 2.8, 0));
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc65c, emissiveIntensity: 0 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), headMat);
  head.position.y = 5.8; g.add(head); lampHeads.push(headMat);
  g.position.set(x, 0, z); world.add(g);
}
[-7, 7].forEach(x => [-30, -6, 18, 42].forEach(z => lamp(x, z)));
[[-30, -16], [-22, 30], [20, 40], [96, 40], [96, -22]].forEach(([x, z]) => lamp(x, z));

function bench(x, z, rot = 0) {
  const g = new THREE.Group(); const wood = M(0x8a5a33);
  g.add(box(3.4, 0.24, 1.05, wood, 0, 0.85, 0));
  g.add(box(3.4, 0.9, 0.2, wood, 0, 1.45, -0.48));
  [-1.4, 1.4].forEach(dx => g.add(box(0.24, 0.85, 0.95, M(0x4b5563), dx, 0.42, 0)));
  g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
}
bench(-24, -8, Math.PI / 2); bench(-24, 14, Math.PI / 2); bench(-38, 34, 0.5);
bench(30, 38, Math.PI); bench(86, 38, Math.PI); bench(12, 52, 0);

const walkers = [];
function person(x, z, color, path) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 4, 10), M(color));
  body.position.y = 1.15; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), M(0xc98d64));
  head.position.y = 2.15; head.castShadow = true; g.add(head);
  g.position.set(x, 0, z); world.add(g);
  walkers.push({ g, path, t: Math.random(), speed: rand(0.014, 0.024) });
}
const pathA = [new THREE.Vector3(0, 0, 58), new THREE.Vector3(0, 0, -32)];
const pathB = [new THREE.Vector3(-40, 0, 36), new THREE.Vector3(-24, 0, -18), new THREE.Vector3(-8, 0, -36)];
const pathC = [new THREE.Vector3(24, 0, 36), new THREE.Vector3(92, 0, 36)];
[0x2563eb, 0xdc2626, 0x059669, 0xf59e0b, 0x7c3aed, 0x0ea5e9].forEach((c, i) =>
  person(0, 0, c, [pathA, pathB, pathC][i % 3]));

/* ---------- labels ---------- */
const labelGroup = new THREE.Group(); scene.add(labelGroup);
function label(text, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 118;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(6,45,32,.82)';
  ctx.beginPath(); ctx.roundRect(56, 14, 400, 76, 38); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 42px "Hind Siliguri", sans-serif';
  ctx.fillText(text, 256, 66);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(21, 4.85, 1); sp.position.set(x, y, z); labelGroup.add(sp);
}
label('মূল ভবন', -6, 24, -58);
label('সম্প্রসারিত ভবন', 66, 26, -56);
label('পুকুর', -62, 9, 8);
label('খেলার মাঠ', 58, 8, 8);
label('প্রবেশদ্বার', 0, 19, 62);
label('ক্যান্টিন', 38, 13, -34);

/* ---------- clouds ---------- */
const clouds = [];
for (let i = 0; i < 9; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 4; j++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(4, 7.5), 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, flatShading: true }));
    puff.position.set(j * rand(4, 6) - 8, rand(-1, 1.4), rand(-2, 2));
    puff.scale.y = 0.55; g.add(puff);
  }
  g.position.set(rand(-190, 190), rand(62, 92), rand(-150, 60));
  scene.add(g); clouds.push(g);
}

/* ---------- time of day ---------- */
const TIMES = {
  day:    { sky: 0xbfe3f2, fog: 0xbfe3f2, sun: 0xfff2d8, sunI: 2.6, sunPos: [90, 130, 60], amb: 0.95, lit: 0, lamp: 0 },
  sunset: { sky: 0xf6b17a, fog: 0xf2a56b, sun: 0xff9a3c, sunI: 2.1, sunPos: [-130, 34, 40], amb: 0.55, lit: 1.5, lamp: 1.6 },
  night:  { sky: 0x0b1e3a, fog: 0x0b1e3a, sun: 0x9db8ff, sunI: 0.55, sunPos: [-60, 110, -70], amb: 0.32, lit: 2.2, lamp: 2.6 }
};
function setTime(name) {
  const t = TIMES[name];
  scene.background.set(t.sky); scene.fog.color.set(t.fog);
  sun.color.set(t.sun); sun.intensity = t.sunI; sun.position.set(...t.sunPos);
  ambient.intensity = t.amb;
  buildings.forEach(b => b.userData.litMat.emissiveIntensity = t.lit);
  lampHeads.forEach(m => m.emissiveIntensity = t.lamp);
  waterMat.color.set(name === 'night' ? 0x14506b : name === 'sunset' ? 0x3d7f96 : 0x2e8fa8);
  document.querySelectorAll('[data-time]').forEach(b => b.classList.toggle('on', b.dataset.time === name));
}
document.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => setTime(b.dataset.time)));

/* ---------- walk mode ---------- */
let mode = 'orbit';
const keys = {};
let yaw = Math.PI, pitch = -0.06;
const joy = { x: 0, y: 0 };
const orbitBtn = document.getElementById('orbitBtn'), walkBtn = document.getElementById('walkBtn');
const hint = document.getElementById('hint'), joystick = document.getElementById('joystick');

function setMode(next) {
  mode = next;
  orbitBtn.classList.toggle('on', mode === 'orbit');
  walkBtn.classList.toggle('on', mode === 'walk');
  controls.enabled = mode === 'orbit';
  controls.autoRotate = false;
  joystick.hidden = mode !== 'walk';
  if (mode === 'walk') {
    camera.position.set(0, 2.1, 56); yaw = Math.PI; pitch = -0.04;
    hint.textContent = 'W A S D বা joystick দিয়ে হাঁটুন · টেনে চারদিকে তাকান';
  } else {
    camera.position.copy(HOME.pos); controls.target.copy(HOME.target);
    hint.textContent = 'টেনে ঘোরান · দুই আঙুলে zoom করুন · স্ক্রলেও zoom হয়';
  }
}
orbitBtn.addEventListener('click', () => setMode('orbit'));
walkBtn.addEventListener('click', () => setMode('walk'));
document.getElementById('resetBtn').addEventListener('click', () => setMode(mode));
addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

let lookDrag = null;
canvas.addEventListener('pointerdown', e => { if (mode === 'walk') lookDrag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => {
  if (mode !== 'walk' || !lookDrag) return;
  yaw -= (e.clientX - lookDrag.x) * 0.0042;
  pitch = THREE.MathUtils.clamp(pitch - (e.clientY - lookDrag.y) * 0.0035, -0.85, 0.85);
  lookDrag = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => lookDrag = null);

const stick = document.getElementById('stick');
let joyDrag = false;
joystick.addEventListener('pointerdown', e => { joyDrag = true; joystick.setPointerCapture(e.pointerId); moveStick(e); });
joystick.addEventListener('pointermove', e => joyDrag && moveStick(e));
joystick.addEventListener('pointerup', () => { joyDrag = false; joy.x = joy.y = 0; stick.style.transform = 'translate(-50%,-50%)'; });
function moveStick(e) {
  const r = joystick.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
  joy.x = dx; joy.y = dy;
  stick.style.transform = `translate(calc(-50% + ${dx * 34}px), calc(-50% + ${dy * 34}px))`;
}

/* ---------- HUD ---------- */
const infoPanel = document.getElementById('infoPanel');
document.getElementById('infoBtn').addEventListener('click', () => infoPanel.hidden = !infoPanel.hidden);
document.getElementById('infoClose').addEventListener('click', () => infoPanel.hidden = true);
const labelBtn = document.getElementById('labelBtn');
labelBtn.addEventListener('click', () => {
  labelGroup.visible = !labelGroup.visible;
  labelBtn.classList.toggle('on', labelGroup.visible);
});

/* ---------- loop ---------- */
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
const flagBase = flagGeo.attributes.position.array.slice();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

  if (mode === 'orbit') controls.update();
  else {
    const speed = (keys['shift'] ? 26 : 13) * dt;
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const move = new THREE.Vector3();
    if (keys['w'] || keys['arrowup']) move.add(fwd);
    if (keys['s'] || keys['arrowdown']) move.sub(fwd);
    if (keys['a'] || keys['arrowleft']) move.sub(right);
    if (keys['d'] || keys['arrowright']) move.add(right);
    move.addScaledVector(fwd, -joy.y).addScaledVector(right, joy.x);
    if (move.lengthSq() > 0) camera.position.addScaledVector(move.normalize(), speed);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -122, 122);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -86, 84);
    camera.position.y = 2.1 + Math.sin(t * 7) * (move.lengthSq() > 0 ? 0.05 : 0);
    camera.lookAt(camera.position.clone().add(new THREE.Vector3(
      Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))));
  }

  // flag wave
  const pos = flagGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = flagBase[i * 3];
    pos.setZ(i, Math.sin(x * 1.5 + t * 5.2) * 0.34 * ((x + 3.75) / 7.5));
  }
  pos.needsUpdate = true; flagGeo.computeVertexNormals();

  // pond ripples + gentle water shimmer
  ripples.forEach(r => {
    const p = (t * 0.22 + r.userData.phase) % 1;
    r.scale.setScalar(1 + p * 5.5);
    r.material.opacity = 0.5 * (1 - p);
  });
  water.position.y = 0.12 + Math.sin(t * 1.4) * 0.03;

  // walkers along paths
  walkers.forEach(w => {
    w.t = (w.t + dt * w.speed) % 2;
    const tt = w.t < 1 ? w.t : 2 - w.t;
    const seg = Math.min(Math.floor(tt * (w.path.length - 1)), w.path.length - 2);
    const local = tt * (w.path.length - 1) - seg;
    const a = w.path[seg], b = w.path[seg + 1];
    const dir = w.t < 1 ? 1 : -1;
    w.g.position.lerpVectors(a, b, local);
    w.g.position.y = Math.abs(Math.sin(t * 6 + w.t * 40)) * 0.09;
    w.g.rotation.y = Math.atan2((b.x - a.x) * dir, (b.z - a.z) * dir);
  });

  clouds.forEach((c, i) => { c.position.x += dt * (1.1 + i * 0.14); if (c.position.x > 230) c.position.x = -230; });

  renderer.render(scene, camera);
}
animate();
setTime('day');
document.getElementById('loading').classList.add('done');
