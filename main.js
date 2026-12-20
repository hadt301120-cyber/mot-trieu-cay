import * as THREE from 'three';
import * as E from './econ.js';

const $ = id => document.getElementById(id);

// ---------------- Lưu / tải ----------------
const KEY = 'mot-trieu-cay-v1';
let S = load();
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.tl)) {
      if (d.won && d.won1 === undefined) { d.won1 = true; d.won = false; } // bản cũ: "won" là mốc 1 triệu
      return E.upgrade(Object.assign(E.fresh(), d));
    }
  } catch (e) {}
  return E.fresh();
}
function save() { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
setInterval(save, 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else catchUp(); });
addEventListener('pagehide', save);

// ---------------- Định dạng số ----------------
const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
function fmt(n) {
  n = Math.floor(n);
  if (n < 1000) return String(n);
  if (n < 1e6 && n % 1 === 0 && n < 10000) return n.toLocaleString('vi-VN');
  let u = 0; while (n >= 1000 && u < UNITS.length - 1) { n /= 1000; u++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : n.toFixed(0)).replace('.', ',') + UNITS[u];
}
const fmtTime = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' giờ ' : '') + m + ' phút'; };

// ---------------- Âm thanh (tạo bằng WebAudio, không cần file) ----------------
let ac = null, soundOn = true;
try { soundOn = localStorage.getItem(KEY + '-snd') !== '0'; } catch (e) {}
function audio() {
  if (!soundOn) return null;
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function thunk(pitch = 1, vol = .25) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(180 * pitch, t); o.frequency.exponentialRampToValueAtTime(60 * pitch, t + .12);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .15);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + .16);
  const len = a.sampleRate * .05, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const n = a.createBufferSource(), f = a.createBiquadFilter(), g2 = a.createGain();
  n.buffer = b; f.type = 'bandpass'; f.frequency.value = 1200 * pitch; g2.gain.value = vol * .8;
  n.connect(f).connect(g2).connect(a.destination); n.start(t);
}
function chime(f0 = 660) {
  const a = audio(); if (!a) return;
  const t = a.currentTime;
  [1, 1.25, 1.5].forEach((m, i) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = f0 * m;
    g.gain.setValueAtTime(0, t + i * .06); g.gain.linearRampToValueAtTime(.12, t + i * .06 + .01); g.gain.exponentialRampToValueAtTime(.001, t + i * .06 + .35);
    o.connect(g).connect(a.destination); o.start(t + i * .06); o.stop(t + i * .06 + .4);
  });
}

// ---------------- Cảnh 3D ----------------
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, .1, 220);
const CAM_LOOK = new THREE.Vector3(.7, 1.45, 0);

// vật liệu toon 3 bậc sáng, giống tranh vẽ tay
const grad = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const matCache = new Map();
function toon(color, emissive) {
  const k = color + '/' + (emissive || 0);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: grad, emissive: emissive || 0 }));
  return matCache.get(k);
}
const INK = new THREE.MeshBasicMaterial({ color: 0x3a2a1c, side: THREE.BackSide });
const G = {
  sphere: new THREE.SphereGeometry(1, 22, 16),
  cone: new THREE.ConeGeometry(1, 1, 18),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  tcyl: new THREE.CylinderGeometry(.7, 1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, .28, 10, 24),
  oct: new THREE.OctahedronGeometry(1),
};
// tạo một khối: hình, màu, vị trí, kích thước, có viền đen hay không
function part(geo, color, pos, scl, opt = {}) {
  const m = new THREE.Mesh(G[geo], opt.mat || toon(color, opt.em));
  if (pos) m.position.set(...pos);
  if (scl) Array.isArray(scl) ? m.scale.set(...scl) : m.scale.setScalar(scl);
  if (opt.rot) m.rotation.set(...opt.rot);
  if (opt.line) { const o = new THREE.Mesh(G[geo], INK); o.scale.setScalar(1 + opt.line); m.add(o); }
  m.castShadow = !!opt.shadow;
  return m;
}
const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => k && g.add(k)); return g; };

// ---------- Bầu trời ----------
const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top,mid,bot;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>.12?mix(mid,top,smoothstep(.12,.6,h)):mix(bot,mid,smoothstep(-.05,.12,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
}));
scene.add(sky);
scene.fog = new THREE.Fog(0xe6eed8, 22, 75);

// ---------- Ánh sáng ----------
const hemi = new THREE.HemisphereLight(0xfff4dc, 0x6f9a52, 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d2, 2.4);
sun.position.set(12, 22, 10); sun.target.position.set(0, 0, -6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 70 });
sun.shadow.bias = -.0015; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
scene.add(sun, sun.target);

// ---------- Mặt đất đồi cỏ ----------
const groundGeo = new THREE.PlaneGeometry(160, 160, 80, 80);
{
  const p = groundGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y);
    const k = THREE.MathUtils.smoothstep(r, 9, 45);
    p.setZ(i, k * (4 + 3 * Math.sin(x * .09) * Math.cos(y * .07) + 2 * Math.sin(x * .21 + y * .13)));
  }
  groundGeo.computeVertexNormals();
}
const groundMat = new THREE.MeshToonMaterial({ color: 0x93c66b, gradientMap: grad });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);
// lối mòn đất dưới chân
const path = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), toon(0xd9b98a));
path.rotation.x = -Math.PI / 2; path.position.set(.7, .01, .1); path.scale.set(1.3, 1, 1); path.receiveShadow = true;
scene.add(path);

// núi xa
const mountains = group();
[[-40, -60, 22, 26, 0x86a9b9], [-8, -75, 30, 30, 0x7c9fb3], [30, -62, 24, 22, 0x8db0bd], [62, -45, 20, 18, 0x93b4c0], [-66, -38, 18, 16, 0x93b4c0]]
  .forEach(([x, z, r, h, c]) => mountains.add(part('cone', c, [x, h / 2 - 1, z], [r, h, r])));
scene.add(mountains);

// hoa dại
const flowers = new THREE.InstancedMesh(G.sphere, new THREE.MeshToonMaterial({ gradientMap: grad }), 260);
{
  const m = new THREE.Matrix4(), c = new THREE.Color(), cols = [0xffffff, 0xfff1a8, 0xf7b8c8, 0xffd36b];
  let k = 0;
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * 6.283, r = 2.2 + Math.random() ** .7 * 18;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    m.makeScale(.05, .04, .05).setPosition(x, .04, z);
    flowers.setMatrixAt(k, m); flowers.setColorAt(k++, c.set(cols[i % 4]));
  }
}
scene.add(flowers);

// mây bông
const clouds = [];
for (let i = 0; i < 8; i++) {
  const g = group();
  const n = 4 + (i % 3);
  for (let j = 0; j < n; j++) g.add(part('sphere', 0xffffff, [j * 1.3 - n * .6, Math.sin(j * 1.7) * .4, Math.cos(j) * .5], 1.1 + Math.sin(j * 2.1 + i) * .45));
  g.position.set(-45 + i * 13 + Math.random() * 6, 12 + Math.random() * 7, -35 - Math.random() * 25);
  g.scale.setScalar(1.3 + Math.random());
  g.userData.v = .25 + Math.random() * .3;
  clouds.push(g); scene.add(g);
}

// ---------------- Các vùng rừng ----------------
const LOOK = [
  { ground: 0x93c66b, sky: [0x5fa9e2, 0xcde7f0, 0xfbe6c2], fog: 0xe3ecd6, tree: 'Cây sồi', leaf: 0x6fb04f },
  { ground: 0x7fb466, sky: [0x5596d0, 0xc2deea, 0xf1e4cc], fog: 0xd6e4d4, tree: 'Cây thông', leaf: 0x3f8a5a },
  { ground: 0xa4cf70, sky: [0x6cbad6, 0xd6eedf, 0xfff0c6], fog: 0xe2efd5, tree: 'Cây tre', leaf: 0x86c04a },
  { ground: 0xeef3f6, sky: [0x86acd6, 0xdce7f2, 0xf6eee4], fog: 0xe6edf3, tree: 'Thông tuyết', leaf: 0xffffff, path: 0xdfe6ee },
  { ground: 0x9cc28c, sky: [0x6a5fb5, 0xc8a6d8, 0xffd1bd], fog: 0xd8c4de, tree: 'Cây phép', leaf: 0xf3a9cc },
  { ground: 0xcfe6b8, sky: [0x7ab8f5, 0xe6f0ff, 0xfff0f5], fog: 0xeef2fb, tree: 'Cây mây', leaf: 0xffffff, path: 0xf2ead8 },
  { ground: 0x5e4a44, sky: [0x5a2a3a, 0xd9664a, 0xffb36b], fog: 0x8a5a4a, tree: 'Cây lửa', leaf: 0xff8a3a, path: 0x7a5a4a },
  { ground: 0xd6eef2, sky: [0x5ab8d8, 0xcff0f5, 0xf0f8ff], fog: 0xdff0f5, tree: 'Cây pha lê', leaf: 0x9ff0ff, path: 0xeef6f8 },
  { ground: 0x34406a, sky: [0x0f1640, 0x3a3a8a, 0x8a6ab8], fog: 0x3a3a6a, tree: 'Cây sao', leaf: 0xbfe8ff, path: 0x4a4a7a },
];
const ROUND = {
  4: { t: 0x6b4a7a, c: [0xf3a9cc, 0xc9a5f0, 0xffc7dc], orb: 0xfff3b0 },
  5: { t: 0xb79a8a, c: [0xffffff, 0xfde8f0, 0xeaf2ff] },
  6: { t: 0x3a2a26, c: [0xff8a3a, 0xe0562f, 0xffb347], em: 0x3a1000, orb: 0xffe08a },
  8: { t: 0x3a2f5a, c: [0x3b4ea8, 0x5a4ad8, 0x2f6ab8], em: 0x10183a, orb: 0xdff4ff },
};

function makeTree(z, s = 1, rnd = Math.random) {
  const g = new THREE.Group();
  const ln = s >= 1 ? .05 : 0, sh = s >= 1;
  const trunk = c => part('tcyl', c, [0, .55 * s, 0], [.17 * s, 1.1 * s, .17 * s], { line: ln, shadow: sh });
  if (z === 0) {
    g.add(trunk(0x8a5a3b));
    const greens = [0x6fb04f, 0x5f9e45, 0x82c35c];
    [[0, 1.55, 0, .7], [.45, 1.3, .15, .48], [-.45, 1.35, -.05, .52], [.05, 1.95, .05, .5], [-.15, 1.4, .42, .42]]
      .forEach(([x, y, zz, r], i) => g.add(part('sphere', greens[i % 3], [x * s, y * s, zz * s], r * s * (.9 + rnd() * .2), { line: ln, shadow: sh })));
  } else if (z === 1 || z === 3) {
    g.add(trunk(0x7a4f33));
    const col = z === 1 ? 0x3f8a5a : 0x4f8a6a;
    [[1.05, .75, .95], [1.6, .6, .8], [2.1, .45, .65]].forEach(([y, r, h]) => {
      g.add(part('cone', col, [0, y * s, 0], [r * s, h * s, r * s], { line: ln, shadow: sh }));
      if (z === 3) g.add(part('cone', 0xffffff, [0, (y + h * .28) * s, 0], [r * .62 * s, h * .45 * s, r * .62 * s]));
    });
  } else if (z === 2) {
    for (let i = 0; i < 4; i++) {
      const x = (i % 2 - .5) * .28, zz = (Math.floor(i / 2) - .5) * .25, h = 2.3 + (i * .37 % .6);
      g.add(part('cyl', 0x8cbf4a, [x * s, h / 2 * s, zz * s], [.06 * s, h * s, .06 * s], { line: ln, shadow: sh }));
      for (let k = 1; k < 4; k++) g.add(part('cyl', 0x6f9c38, [x * s, h * k / 4 * s, zz * s], [.068 * s, .03 * s, .068 * s]));
      g.add(part('sphere', 0x6aa83f, [x * s * 1.6, h * s, zz * s * 1.6], [.32 * s, .14 * s, .32 * s], { line: ln }));
    }
  } else if (z === 7) {
    g.add(part('sphere', 0x9aa8b8, [0, .1 * s, 0], [.45 * s, .25 * s, .45 * s], { line: ln, shadow: sh }));
    [[0, 1.1, 0, .32, 1.1, 0x8fe8ff], [.3, .75, .1, .2, .7, 0xc9a5f0], [-.28, .8, -.05, .22, .75, 0x9ff0ff], [.05, .6, .3, .16, .5, 0xffc7f0]]
      .forEach(([x, y, zz, r, h, c]) => g.add(part('oct', c, [x * s, y * s, zz * s], [r * s, h * s, r * s], { line: ln, shadow: sh, em: 0x103a48 })));
  } else {
    const P = ROUND[z];
    g.add(trunk(P.t));
    [[0, 1.55, 0, .7], [.45, 1.3, .15, .48], [-.45, 1.38, -.05, .5], [.05, 1.95, .05, .48]]
      .forEach(([x, y, zz, r], i) => g.add(part('sphere', P.c[i % 3], [x * s, y * s, zz * s], r * s, { line: ln, shadow: sh, em: P.em })));
    if (P.orb) for (let i = 0; i < 5; i++) g.add(part('sphere', 0, [(rnd() - .5) * 1.4 * s, (1.2 + rnd()) * s, (rnd() - .5) * 1.2 * s], .06 * s, { mat: new THREE.MeshBasicMaterial({ color: P.orb }) }));
  }
  return g;
}

// rừng nền (dựng lại khi sang vùng mới)
let bgForest = group(); scene.add(bgForest);
const WORK = [[-2.4, -1.9], [3.6, -1.7], [-4.2, -4.2], [5, -4.4], [-1.2, -3.6], [2.3, -4.2]]; // chỗ đứng của người giúp
const SLOT = { 0: 0, 1: 1, 2: 2, 3: 3, 6: 4, 7: 5 };
const workTrees = [];
function seeded(n) { let s = n * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function buildForest(z) {
  scene.remove(bgForest); bgForest = group(); workTrees.length = 0;
  const r = seeded(z + 3);
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, d = 5 + r() ** .8 * 22, x = Math.cos(a) * d, zz = Math.sin(a) * d;
    if (zz > 0 && Math.abs(x) < 7) continue; // chừa khoảng trước camera
    const t = makeTree(z, .9 + r() * .6, r); t.position.set(x, 0, zz); t.rotation.y = r() * 6;
    bgForest.add(t);
  }
  WORK.forEach(([x, zz]) => { const t = makeTree(z, .85, r); t.position.set(x + .75, 0, zz); bgForest.add(t); workTrees.push(t); });
  bgForest.traverse(m => { if (m.isMesh && m.material !== INK && !(m.material.isMeshBasicMaterial)) m.castShadow = true; });
  scene.add(bgForest);
}

// ---------------- Nhân vật chibi ----------------
const SKIN_LOOK = [
  { shirt: 0x4f7db3, pants: 0x5a4030, scarf: 0xd9463b, hat: 'straw' },
  { shirt: 0xc0392b, pants: 0x3d4f6b, scarf: 0x2c2c2c, hat: 'beanie', hc: 0xc0392b },
  { shirt: 0x3f6b3a, pants: 0x2f3d2c, scarf: 0x9fd06a, hat: 'band', hc: 0x9fd06a },
  { shirt: 0x8a6a4a, pants: 0x5a4030, scarf: 0xc9a14a, hat: 'helmet', hc: 0x9aa3ad },
  { shirt: 0x6b4fa8, pants: 0x4a3780, scarf: 0xffd36b, hat: 'wizard', hc: 0x5a3f98 },
  { shirt: 0xf2f2f2, pants: 0xdadada, scarf: 0xff7a3c, hat: 'astro' },
  { shirt: 0xf2c230, pants: 0xd9a020, scarf: 0xffffff, hat: 'crown', glow: 0x5a3f00 },
  { shirt: 0xffb3c8, pants: 0xff9ab8, scarf: 0xff6f9c, hat: 'pig' },
];
const SUPER_COL = [0xffd84a, 0xffe45a, 0x7fdcff, 0xff6a8a];
function makeHat(t, hc) {
  const h = new THREE.Group(), L = .04, gold = 0x5a4000;
  if (t === 'straw') h.add(part('cyl', 0xe9c46a, [0, .27, 0], [.58, .03, .58], { line: .03 }), part('sphere', 0xe9c46a, [0, .28, 0], [.3, .22, .3], { line: L }), part('cyl', 0xd9463b, [0, .33, 0], [.27, .06, .27]));
  else if (t === 'pig') {
    const P = 0xffb3c8;
    h.add(part('sphere', P, [0, .1, -.02], [.4, .36, .4], { line: L }));
    h.add(part('cone', P, [-.25, .32, .02], [.11, .2, .06], { rot: [.5, 0, .7], line: L }), part('cone', P, [.25, .32, .02], [.11, .2, .06], { rot: [.5, 0, -.7], line: L }));
    h.add(part('cyl', 0xff9ab8, [0, -.08, .36], [.1, .06, .08], { rot: [Math.PI / 2, 0, 0], line: .05 }));
    h.add(part('sphere', 0x8a3a52, [-.035, -.08, .4], .018), part('sphere', 0x8a3a52, [.035, -.08, .4], .018));
  }
  else if (t === 'beanie') h.add(part('sphere', hc, [0, .12, 0], [.38, .3, .38], { line: L }), part('cyl', 0xf2efe6, [0, .08, 0], [.385, .08, .385]), part('sphere', 0xf2efe6, [0, .44, 0], .08, { line: L }));
  else if (t === 'band') h.add(part('cyl', hc, [0, .12, 0], [.375, .07, .375], { line: .03 }), part('box', hc, [0, .1, -.42], [.05, .04, .2], { rot: [.6, 0, .3] }), part('box', hc, [.07, .06, -.44], [.05, .04, .2], { rot: [.9, 0, -.3] }));
  else if (t === 'helmet') h.add(part('sphere', hc, [0, .1, 0], [.4, .36, .4], { line: L }), part('cyl', 0x6b5a40, [0, -.02, 0], [.41, .06, .41]), part('cone', 0xf2efe6, [-.33, .35, 0], [.06, .25, .06], { rot: [0, 0, .6], line: L }), part('cone', 0xf2efe6, [.33, .35, 0], [.06, .25, .06], { rot: [0, 0, -.6], line: L }));
  else if (t === 'wizard') h.add(part('cyl', hc, [0, .24, 0], [.55, .03, .55], { line: .03 }), part('cone', hc, [0, .62, -.05], [.3, .75, .3], { rot: [-.25, 0, 0], line: L }), part('sphere', 0xffd36b, [0, .95, -.15], .06, { em: 0x806010 }));
  else if (t === 'astro') {
    const g = new THREE.Mesh(G.sphere, new THREE.MeshToonMaterial({ color: 0xbfe8ff, gradientMap: grad, transparent: true, opacity: .35, depthWrite: false }));
    g.scale.setScalar(.47);
    h.add(g, part('torus', 0xdadada, [0, -.36, 0], [.3, .3, .3], { rot: [Math.PI / 2, 0, 0], line: .03 }), part('sphere', 0xff7a3c, [0, .5, 0], .04, { em: 0x803010 }));
  } else if (t === 'crown') {
    h.add(part('cyl', 0xffd84a, [0, .36, 0], [.24, .12, .24], { line: .03, em: gold }));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; h.add(part('cone', 0xffd84a, [Math.cos(a) * .21, .48, Math.sin(a) * .21], [.05, .14, .05], { em: gold })); }
    h.add(part('sphere', 0xff4a6a, [0, .36, .24], .04, { em: 0x801020 }));
  }
  return h;
}
const auraGeo = new THREE.ConeGeometry(1, 1, 14, 1, true);
function makeAcc(t, hair) {
  const g = new THREE.Group(), L = .04;
  if (t === 'ears') g.add(part('cone', hair, [-.22, .36, 0], [.1, .24, .07], { rot: [0, 0, .35], line: L }), part('cone', hair, [.22, .36, 0], [.1, .24, .07], { rot: [0, 0, -.35], line: L }));
  else if (t === 'bow') g.add(part('sphere', 0xff6fa5, [.22, .3, -.05], [.1, .07, .05], { rot: [0, 0, .5], line: L }), part('sphere', 0xff6fa5, [.34, .22, -.05], [.1, .07, .05], { rot: [0, 0, .5], line: L }));
  else if (t === 'horns') g.add(part('cone', 0xffe7a8, [-.18, .4, 0], [.05, .2, .05], { rot: [0, 0, .4], line: L }), part('cone', 0xffe7a8, [.18, .4, 0], [.05, .2, .05], { rot: [0, 0, -.4], line: L }));
  else if (t === 'halo') g.add(part('torus', 0xffd84a, [0, .52, 0], [.2, .2, .2], { rot: [Math.PI / 2, 0, 0], em: 0x806010 }));
  else if (t === 'leaf') g.add(part('sphere', 0x5fd38d, [.05, .43, 0], [.1, .04, .18], { rot: [0, 0, .4], line: L }));
  else if (t === 'star') g.add(part('oct', 0xffd84a, [.28, .3, .05], .08, { em: 0x806010, line: L }));
  return g;
}
function makeChar(opt = {}) {
  const c = new THREE.Group();
  const shirt = opt.shirt ?? 0x4f7db3, pants = opt.pants ?? 0x5a4030, line = .06;
  const shirtMat = opt.glow ? toon(shirt, opt.glow) : null;
  c.add(part('cyl', pants, [-.1, .17, 0], [.075, .34, .075], { line, shadow: true }));
  c.add(part('cyl', pants, [.1, .17, 0], [.075, .34, .075], { line, shadow: true }));
  c.add(part('sphere', 0x3e2b1e, [-.1, .03, .05], [.1, .06, .14]));
  c.add(part('sphere', 0x3e2b1e, [.1, .03, .05], [.1, .06, .14]));
  c.add(part('tcyl', shirt, [0, .55, 0], [.27, .5, .23], { line, shadow: true, mat: shirtMat }));
  c.add(part('torus', opt.scarf ?? 0xd9463b, [0, .8, 0], [.17, .17, .17], { rot: [Math.PI / 2, 0, 0] }));
  if (opt.hat === 'pig') c.add(part('torus', 0xff9ab8, [0, .42, -.27], [.07, .07, .07], { line: .06 }));
  // đầu to kiểu chibi
  const head = group();
  head.position.y = 1.12;
  head.add(part('sphere', 0xffe0c4, [0, 0, 0], .36, { line: .04, shadow: true }));
  const hair = opt.hair ?? 0x3b2a22;
  head.add(part('sphere', hair, [0, .06, -.04], [.38, .34, .37]));
  head.add(part('sphere', hair, [-.18, .14, .22], [.14, .1, .1]));
  head.add(part('sphere', hair, [.12, .16, .25], [.16, .09, .09]));
  if (opt.long) head.add(part('sphere', hair, [0, -.2, -.12], [.34, .36, .26]));
  if (opt.acc) head.add(makeAcc(opt.acc, hair));
  for (const x of [-.13, .13]) {
    head.add(part('sphere', 0x2a1d16, [x, -.03, .32], [.055, .08, .03]));
    head.add(part('sphere', 0xffffff, [x + .02, 0, .345], .018));
    head.add(part('sphere', 0xf5a3a0, [x * 1.5, -.12, .29], [.06, .03, .02]));
  }
  head.add(part('sphere', 0x9c4a3a, [0, -.15, .33], [.04, .015, .02]));
  const hat = makeHat(opt.hat || 'straw', opt.hc); head.add(hat);
  if (opt.eye) head.children.filter(m => m.scale.x === .055).forEach(m => m.material = toon(opt.eye));
  // tóc dựng đứng khi hoá Siêu
  const spikeMat = new THREE.MeshToonMaterial({ color: 0xffd84a, gradientMap: grad, emissive: 0x5a4000 });
  const spikes = group();
  [[0, .4, -.02, 0, 0], [-.2, .32, -.05, 0, .55], [.2, .32, -.05, 0, -.55], [-.1, .36, .14, .45, .25], [.1, .36, .14, .45, -.25], [0, .26, -.3, -.75, 0], [-.27, .12, -.16, -.3, .95], [.27, .12, -.16, -.3, -.95]]
    .forEach(([x, y, z, rx, rz]) => spikes.add(part('cone', 0, [x, y, z], [.11, .38, .11], { rot: [rx, 0, rz], line: .05, mat: spikeMat })));
  spikes.visible = false; head.add(spikes);
  c.add(head);
  // hào quang
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const aura = group();
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(auraGeo, auraMat); m.scale.set(.5 + i * .13, 1.8, .5 + i * .13); m.position.y = .9; m.rotation.y = i; aura.add(m); }
  const bolts = group();
  const boltMat = new THREE.MeshBasicMaterial({ color: 0xc8f6ff });
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(G.box, boltMat); b.scale.set(.025, .35, .025); bolts.add(b); }
  bolts.visible = false; aura.add(bolts); aura.visible = false; c.add(aura);
  // tay trái
  const armL = group(part('cyl', shirt, [0, -.16, 0], [.065, .32, .065], { line, mat: shirtMat }), part('sphere', 0xffe0c4, [0, -.34, 0], .085, { line }));
  armL.position.set(-.3, .74, 0); armL.rotation.z = -.25; c.add(armL);
  // tay phải cầm dụng cụ
  const armR = group(part('cyl', shirt, [0, -.16, 0], [.065, .32, .065], { line, mat: shirtMat }));
  const hand = group(); hand.position.y = -.34; armR.add(hand);
  const glove = part('sphere', 0xffe0c4, [0, 0, 0], .095, { line });
  hand.add(glove);
  const holder = group(); hand.add(holder);
  armR.position.set(.3, .74, 0); c.add(armR);
  Object.assign(c.userData, { head, hat, spikes, spikeMat, aura, auraMat, bolts, armR, hand, glove, holder, swing: 1 });
  return c;
}

// dụng cụ: cán chạy theo tay (trục -y), lưỡi hướng về -z (chiều chém xuống)
function makeTool(i) {
  const g = new THREE.Group(), L = .045;
  if (i === 1) {
    g.add(part('cyl', 0x8a5a3b, [0, -.25, 0], [.035, .6, .035], { line: L }));
    g.add(part('sphere', 0x8f939a, [0, -.5, -.1], [.08, .13, .16], { line: L }));
  } else if (i === 2) {
    g.add(part('cyl', 0x7a4f33, [0, -.27, 0], [.035, .66, .035], { line: L }));
    g.add(part('box', 0x9aa3ad, [0, -.52, -.08], [.05, .16, .14], { line: L }));
    g.add(part('box', 0xdfe6ec, [0, -.52, -.17], [.03, .26, .06], { line: L }));
  } else if (i === 3) {
    g.add(part('box', 0x9b5b2e, [0, -.06, 0], [.07, .14, .12], { line: L }));
    g.add(part('box', 0xd6dde3, [0, -.42, -.03], [.02, .62, .16], { line: L }));
  } else if (i === 4) {
    g.add(part('box', 0xe57a2e, [0, -.1, 0], [.16, .22, .26], { line: L }));
    g.add(part('box', 0xb8c0c8, [0, -.48, 0], [.04, .62, .1], { line: L }));
    g.add(part('box', 0x333333, [0, -.48, -.06], [.045, .64, .02]));
  } else if (i === 5) {
    g.add(part('cyl', 0x555b60, [0, -.3, 0], [.05, .6, .05], { line: L }));
    const drum = part('cyl', 0xf2c230, [0, -.66, 0], [.24, .32, .24], { line: L, rot: [0, 0, Math.PI / 2] });
    for (let k = 0; k < 6; k++) drum.add(part('box', 0xdfe6ec, [Math.cos(k) * 1.05, 0, Math.sin(k) * 1.05], [.25, .9, .1], { rot: [0, -k, 0] }));
    g.add(drum); g.userData.spin = drum;
  } else if (i === 6) {
    g.add(part('cyl', 0xfff3c4, [0, -.3, 0], [.04, .74, .04], { line: L, em: 0x6b5a20 }));
    g.add(part('sphere', 0x8ff0ff, [0, -.62, -.18], [.05, .26, .24], { line: L, em: 0x2a8fa8 }));
    const ring = part('torus', 0xbffaff, [0, -.62, -.1], .28, { em: 0x58c8d8 });
    g.add(ring); g.userData.spin = ring;
  }
  return g;
}
const GLOVE_COL = [0xffe0c4, 0xf1e1c0, 0xa8693a, 0x9aa3ad, 0xffd84a, 0xbfe8ff];
const GLOVE_EM = [0, 0, 0, 0, 0x5a4400, 0x2a5a78];

// ---------------- Cây chính ----------------
const TREE_POS = new THREE.Vector3(1.4, 0, .15);
let zone = -1, mainTree = null, falling = [], grow = 1, shake = 0;
function newMainTree() {
  mainTree = makeTree(zone, 1.08);
  mainTree.position.copy(TREE_POS); mainTree.rotation.y = Math.random() * 6;
  mainTree.scale.setScalar(.01); grow = 0;
  scene.add(mainTree);
}
function fellMain() {
  if (!mainTree) return;
  if (falling.length < 3) {
    const f = mainTree; f.userData.t = 0; f.userData.dir = Math.random() < .5 ? 1 : -1;
    falling.push(f);
  } else scene.remove(mainTree);
  newMainTree();
}

let hero = null;
function buildHero() {
  if (hero) scene.remove(hero);
  hero = makeChar(SKIN_LOOK[S.skin] || SKIN_LOOK[0]);
  hero.position.set(.1, 0, -.15);
  hero.rotation.y = Math.atan2(TREE_POS.x - hero.position.x, TREE_POS.z - hero.position.z) - .7;
  scene.add(hero);
  setToolMesh(); updateGlove(); applySuperLook();
}
function applySuperLook() {
  if (!hero) return;
  const u = hero.userData, on = superT > 0 && S.ss > 0;
  u.hat.visible = !on; u.spikes.visible = on; u.aura.visible = on;
  if (on) {
    const c = SUPER_COL[S.ss - 1];
    u.spikeMat.color.set(c); u.spikeMat.emissive.set(c).multiplyScalar(.35); u.auraMat.color.set(c);
    u.bolts.visible = S.ss >= 2;
  }
}

// ---------------- Người giúp ----------------
function makeBear() {
  const b = new THREE.Group(), L = .05, c = 0x8b5a3c;
  b.add(part('sphere', c, [0, .45, 0], [.36, .42, .32], { line: L, shadow: true }));
  b.add(part('sphere', 0xd9b48c, [0, .42, .22], [.2, .25, .12]));
  const h = group(part('sphere', c, [0, 0, 0], .27, { line: L }), part('sphere', c, [-.18, .2, 0], .09, { line: L }), part('sphere', c, [.18, .2, 0], .09, { line: L }),
    part('sphere', 0xd9b48c, [0, -.06, .22], [.11, .08, .08]), part('sphere', 0x2a1d16, [0, -.03, .29], .035), part('sphere', 0x2a1d16, [-.09, .06, .23], .03), part('sphere', 0x2a1d16, [.09, .06, .23], .03));
  h.position.y = .98; b.add(h);
  const arm = group(part('cyl', c, [0, -.15, 0], [.08, .3, .08], { line: L }), part('sphere', c, [0, -.3, 0], .1, { line: L }));
  arm.position.set(.32, .65, 0); b.add(arm); b.userData.arm = arm;
  return b;
}
function makeRobot() {
  const r = new THREE.Group(), L = .05;
  r.add(part('box', 0xc58b52, [0, .5, 0], [.5, .55, .38], { line: L, shadow: true }));
  r.add(part('box', 0xd9a066, [0, 1, 0], [.42, .34, .34], { line: L }));
  r.add(part('sphere', 0x7fe3ff, [-.1, 1.02, .18], .05, { em: 0x3aa0c8 }));
  r.add(part('sphere', 0x7fe3ff, [.1, 1.02, .18], .05, { em: 0x3aa0c8 }));
  r.add(part('cyl', 0x555b60, [0, 1.25, 0], [.015, .18, .015]));
  r.add(part('sphere', 0xff6a4a, [0, 1.35, 0], .05, { em: 0x802010 }));
  r.add(part('cyl', 0x555b60, [-.12, .12, 0], [.07, .25, .07], { line: L }));
  r.add(part('cyl', 0x555b60, [.12, .12, 0], [.07, .25, .07], { line: L }));
  const arm = group(part('cyl', 0x8a8f95, [0, -.17, 0], [.06, .34, .06], { line: L }), part('box', 0xdfe6ec, [0, -.4, -.08], [.04, .16, .2], { line: L }));
  arm.position.set(.32, .68, 0); r.add(arm); r.userData.arm = arm;
  return r;
}
function makeDigger() {
  const d = new THREE.Group(), L = .05;
  d.add(part('box', 0x4a4a4a, [0, .14, 0], [.9, .22, .6], { line: L, shadow: true }));
  d.add(part('box', 0xf2b630, [0, .45, 0], [.7, .38, .5], { line: L, shadow: true }));
  d.add(part('box', 0xbfe6f2, [-.15, .78, 0], [.32, .3, .42], { line: L }));
  const arm = group(part('box', 0xf2b630, [0, -.3, 0], [.12, .6, .12], { line: L }), part('box', 0x8a8f95, [0, -.65, -.1], [.3, .16, .25], { line: L }));
  arm.position.set(.4, .6, 0); arm.rotation.z = -.6; d.add(arm); d.userData.arm = arm; d.userData.az = true;
  return d;
}
function makeDragon() {
  const g = new THREE.Group(), seg = [];
  for (let i = 0; i < 9; i++) {
    const s = part('sphere', i % 2 ? 0x8fd6b8 : 0x6fc2a0, [0, 0, 0], .32 * (1 - i * .07), { line: .05 });
    g.add(s); seg.push(s);
  }
  seg[0].add(part('cone', 0xfff3c4, [-.15, .35, 0], [.06, .3, .06], { rot: [0, 0, .3] }), part('cone', 0xfff3c4, [.15, .35, 0], [.06, .3, .06], { rot: [0, 0, -.3] }),
    part('sphere', 0x2a1d16, [-.13, .08, .26], .05), part('sphere', 0x2a1d16, [.13, .08, .26], .05));
  g.userData.seg = seg; g.userData.fly = true;
  return g;
}
function makeShip() {
  const g = new THREE.Group();
  g.add(part('sphere', 0xc8ccd2, [0, 0, 0], [1.1, .25, 1.1], { line: .04 }));
  g.add(part('sphere', 0x9fe6ff, [0, .2, 0], [.45, .35, .45], { line: .04, em: 0x2a6a80 }));
  for (let i = 0; i < 6; i++) g.add(part('sphere', 0xfff3a0, [Math.cos(i) * .85, -.05, Math.sin(i) * .85], .07, { em: 0x9a8a20 }));
  const beam = new THREE.Mesh(G.tcyl, new THREE.MeshBasicMaterial({ color: 0xa8f0ff, transparent: true, opacity: .35, depthWrite: false }));
  beam.scale.set(.25, 4, .25); beam.position.y = -2; g.add(beam); g.userData.beam = beam; g.userData.hover = true;
  return g;
}
const HELPER_MAKERS = [
  () => { const c = makeChar({ shirt: 0x5f9e46 }); c.userData.holder.add(makeTool(1)); c.scale.setScalar(.85); c.userData.arm = c.userData.armR; return c; },
  makeBear, makeRobot, makeDigger, makeDragon, makeShip,
  () => { const c = makeChar({ shirt: 0x6b4fa8, pants: 0x4a3780, hat: 'wizard', hc: 0x3f6b3a, hair: 0xe8e8e8, long: true }); c.userData.holder.add(part('cyl', 0x8a5a3b, [0, -.3, 0], [.03, .8, .03], { line: .04 }), part('sphere', 0x9ff0ff, [0, -.72, 0], .08, { em: 0x2a8fa8 })); c.scale.setScalar(.95); c.userData.arm = c.userData.armR; return c; },
  () => {
    const g = new THREE.Group(), c = 0x9a9488, L = .05;
    g.add(part('sphere', c, [0, .7, 0], [.55, .6, .45], { line: L, shadow: true }), part('sphere', 0x6f9a52, [0, 1.15, -.05], [.4, .12, .35]));
    g.add(part('sphere', c, [0, 1.35, .05], .3, { line: L }), part('sphere', 0x9ff0ff, [-.1, 1.38, .3], .05, { em: 0x2a8fa8 }), part('sphere', 0x9ff0ff, [.1, 1.38, .3], .05, { em: 0x2a8fa8 }));
    g.add(part('sphere', c, [-.25, .15, 0], [.18, .2, .18], { line: L }), part('sphere', c, [.25, .15, 0], [.18, .2, .18], { line: L }));
    const arm = group(part('sphere', c, [0, -.25, 0], [.16, .3, .16], { line: L }), part('sphere', c, [0, -.55, 0], .2, { line: L }));
    arm.position.set(.55, .95, 0); g.add(arm); g.userData.arm = arm; g.scale.setScalar(1.3);
    return g;
  },
  () => {
    const g = new THREE.Group();
    [[0, 0, 0], [-1.6, -.3, .6], [1.6, -.3, .6]].forEach(([x, y, z], k) => { const sh = makeShip(); sh.scale.setScalar(k ? .45 : .6); sh.position.set(x, y, z); g.add(sh); if (!k) g.userData.beam = sh.userData.beam; });
    g.userData.hover = true; g.userData.base = 6.6;
    return g;
  },
];
const helperObjs = [];
function syncHelpers() {
  E.HELPERS.forEach((_, i) => {
    if (S.helpers[i] > 0 && !helperObjs[i]) {
      const o = HELPER_MAKERS[i]();
      if (SLOT[i] !== undefined) { const [x, z] = WORK[SLOT[i]]; o.position.set(x, 0, z); o.rotation.y = Math.PI / 2; }
      else if (i === 5) o.position.set(-2.5, 5.2, -7);
      else if (i === 8) o.position.set(3, 6.6, -10);
      o.userData.ph = Math.random() * 6;
      helperObjs[i] = o; scene.add(o);
    }
  });
}

// ---------------- Hạt: lá, vụn gỗ ----------------
const parts = [];
const leafGeo = new THREE.PlaneGeometry(.13, .09), chipGeo = new THREE.BoxGeometry(.07, .05, .04), coinGeo = new THREE.CylinderGeometry(.07, .07, .02, 12);
function burst(pos, n, kind) {
  for (let i = 0; i < n; i++) {
    let m = parts.find(p => !p.visible && p.userData.kind === kind);
    if (!m) {
      if (parts.length > 220) return;
      m = kind === 'leaf' ? new THREE.Mesh(leafGeo, new THREE.MeshToonMaterial({ gradientMap: grad, side: THREE.DoubleSide }))
        : kind === 'gold' ? new THREE.Mesh(coinGeo, toon(0xffd84a, 0x6a5000)) : new THREE.Mesh(chipGeo, toon(0xc9945a));
      m.userData.kind = kind; parts.push(m); scene.add(m);
    }
    if (kind === 'leaf') m.material.color.set(LOOK[zone].leaf);
    m.visible = true; m.position.copy(pos);
    const a = Math.random() * 6.283, sp = kind === 'leaf' ? .8 + Math.random() * 1.2 : 1.5 + Math.random() * 2;
    m.userData.v = new THREE.Vector3(Math.cos(a) * sp, kind === 'leaf' ? Math.random() * 1.5 : 1.5 + Math.random() * 2, Math.sin(a) * sp);
    m.userData.life = kind === 'leaf' ? 1.4 + Math.random() : kind === 'gold' ? 1.1 : .7;
    m.userData.spin = (Math.random() - .5) * 10;
  }
}

// ---------------- Chữ bay ----------------
const fl = $('fl'), tmpV = new THREE.Vector3();
let floatCount = 0;
function floatText(txt, cls, at, jitter = 40) {
  if (floatCount > 24) return;
  tmpV.copy(at).project(camera);
  const r = canvas.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'num ' + (cls || ''); el.textContent = txt;
  el.style.left = ((tmpV.x + 1) / 2 * r.width + (Math.random() - .5) * jitter) + 'px';
  el.style.top = ((1 - tmpV.y) / 2 * r.height + (Math.random() - .5) * jitter * .5) + 'px';
  fl.appendChild(el); floatCount++;
  setTimeout(() => { el.remove(); floatCount--; }, 900);
}
const banner = $('banner');
function showBanner(html) { banner.innerHTML = html; banner.classList.add('on'); clearTimeout(showBanner.t); showBanner.t = setTimeout(() => banner.classList.remove('on'), 2200); }

// ---------------- Vùng ----------------
function setZone(z, quiet) {
  if (z === zone) return;
  zone = z;
  let bonus = 0;
  if (z > S.zoneMax) { for (let k = S.zoneMax + 1; k <= z; k++) bonus += 20 * k; S.gold += bonus; S.zoneMax = z; }
  const L = LOOK[z];
  groundMat.color.set(L.ground);
  skyU.top.value.set(L.sky[0]); skyU.mid.value.set(L.sky[1]); skyU.bot.value.set(L.sky[2]);
  scene.fog.color.set(L.fog);
  path.material = toon(L.path ?? 0xd9b98a);
  hemi.intensity = z === 8 ? 1.1 : 1.6; sun.intensity = z === 8 ? 1.4 : 2.4;
  buildForest(z);
  if (mainTree) scene.remove(mainTree);
  newMainTree();
  $('tname').textContent = L.tree;
  if (!quiet) { showBanner(E.ZONES[z].name + '<small>Cây cứng hơn, nhiều gỗ hơn' + (bonus ? ' · +' + bonus + ' vàng' : '') + '</small>'); chime(520); }
}

// ---------------- Chặt ----------------
let autoFelled = 0, autoT = 0, hinted = false;
const HIT_AT = new THREE.Vector3(), LEAF_AT = new THREE.Vector3(), NUM_AT = new THREE.Vector3();
function afterHit(felled, byTap) {
  const z = E.zoneOf(S);
  if (z !== zone) setZone(z);
  if (felled > 0) {
    fellMain();
    if (byTap) { thunk(.6, .3); if (felled > 1) floatText('+' + fmt(felled) + ' cây', 'tree', NUM_AT); }
    else autoFelled += felled;
  }
  syncKing();
  if (S.trees >= E.MILESTONE && !S.won1) { S.won1 = true; save(); winModal('Một triệu cây!', 'Mốc đầu tiên đã xong. Còn 99 triệu cây nữa mới phá đảo, những khu rừng mới đang chờ phía trước.'); }
  if (S.trees >= E.GOAL && !S.won) { S.won = true; save(); winModal('Phá đảo!', 'Bạn đã chặt sạch 100 triệu cây và hạ ' + fmt(S.kings) + ' Vua Cây. Huyền thoại tiều phu là bạn. Cứ chặt tiếp nếu còn sức.'); }
}
HIT_AT.set(TREE_POS.x - .1, .9, TREE_POS.z + .2);
LEAF_AT.set(TREE_POS.x, 1.8, TREE_POS.z);
NUM_AT.set(TREE_POS.x - .2, 1.15, TREE_POS.z + .4);
let superT = 0, autoAcc = 0, camShake = 0;
const buffs = { dmg: 0, wood: 0 };
const MUL = () => (superT > 0 ? E.SUPER[S.ss - 1].mult : 1) * (buffs.dmg > 0 ? 3 : 1);
function damage(d) {
  if (boss) { boss.hp -= d; if (boss.hp <= 0) winBoss(); return 0; }
  return E.hit(S, d);
}
function strike(manual) {
  const crit = Math.random() < E.critChance(S);
  const d = E.tapDmg(S) * MUL() * (crit ? 5 : 1);
  const felled = damage(d);
  const u = hero.userData; u.swing = u.swing < .5 ? .3 : 0;
  shake = 1;
  if (S.ss > 0 && superT <= 0) S.energy = Math.min(E.SUPER_NEED, S.energy + 1);
  if (manual || crit || Math.random() < .3) { burst(HIT_AT, crit ? 6 : 3, 'chip'); burst(LEAF_AT, crit ? 5 : 2, 'leaf'); }
  if (manual || crit) floatText((crit ? 'Chí mạng! ' : '') + fmt(d), crit ? 'crit' : '', NUM_AT);
  thunk(crit ? .8 : 1 + Math.random() * .15, manual ? .25 : .08);
  afterHit(felled, manual);
}
function tap(e) {
  e.preventDefault();
  if (!hinted) { hinted = true; $('tapHint').remove(); }
  if (tapEvent(e.clientX, e.clientY)) return;
  strike(true);
}
canvas.addEventListener(window.PointerEvent ? 'pointerdown' : 'touchstart', tap, { passive: false });

// ---------------- Sự kiện ngẫu nhiên ----------------
let evT = 30 + Math.random() * 25, squirrel = null, chest = null, boss = null;
function makeSquirrel() {
  const g = new THREE.Group(), c = 0xf2c230, em = 0x5a4000, L = .05;
  g.add(part('sphere', c, [0, .22, 0], [.2, .18, .26], { line: L, em, shadow: true }));
  g.add(part('sphere', c, [0, .38, .2], .15, { line: L, em }));
  g.add(part('sphere', c, [0, .5, -.32], [.16, .3, .14], { line: L, em, rot: [-.5, 0, 0] }));
  g.add(part('cone', c, [-.07, .53, .2], [.04, .1, .04], { em }), part('cone', c, [.07, .53, .2], [.04, .1, .04], { em }));
  g.add(part('sphere', 0x2a1d16, [-.06, .41, .33], .025), part('sphere', 0x2a1d16, [.06, .41, .33], .025));
  g.scale.setScalar(1.6);
  return g;
}
function makeChest() {
  const g = new THREE.Group(), L = .05;
  g.add(part('box', 0x9b5b2e, [0, .2, 0], [.6, .4, .4], { line: L, shadow: true }));
  const lid = group(part('box', 0xa8673a, [0, .08, .2], [.62, .16, .42], { line: L }));
  lid.position.set(0, .4, -.2); g.add(lid); g.userData.lid = lid;
  g.add(part('box', 0xffd84a, [0, .2, 0], [.08, .42, .42], { em: 0x5a4000 }), part('box', 0xffd84a, [0, .34, .21], [.1, .1, .03], { em: 0x5a4000 }));
  g.scale.setScalar(1.3);
  return g;
}
const EVENTS = [
  { w: 30, f: () => { squirrel = makeSquirrel(); squirrel.position.set(-5, 0, 2); squirrel.rotation.y = Math.PI / 2; squirrel.userData.t = 0; scene.add(squirrel); showBanner('Sóc vàng!<small>Chạm vào nó trước khi nó chạy mất</small>'); chime(990); } },
  { w: 25, f: () => { chest = makeChest(); chest.position.set(-1.6, 7, 1.4); chest.rotation.y = .5; chest.userData.t = 0; scene.add(chest); showBanner('Rương báu rơi!<small>Chạm vào rương để mở</small>'); } },
  { w: 15, f: () => { buffs.dmg = 20; showBanner('Gió thần!<small>Sát thương ×3 trong 20 giây</small>'); chime(800); } },
  { w: 15, f: () => { buffs.wood = 30; showBanner('Mưa gỗ!<small>Gỗ ×2 trong 30 giây</small>'); chime(600); } },
  { w: 15, f: () => S.boss > 0 ? null : startBoss() },
];
function pickEvent() {
  let r = Math.random() * EVENTS.reduce((a, e) => a + e.w, 0);
  for (const e of EVENTS) if ((r -= e.w) < 0) return e.f();
}
const income = () => { const z = E.ZONES[zone]; return (E.tapDmg(S) * (2 + E.autoRate(S)) + E.dps(S)) * MUL() / z.hp * z.wood; };
function startBoss() {
  const z = E.ZONES[zone];
  const power = E.tapDmg(S) * MUL() * (3 + E.autoRate(S)) + E.dps(S) * MUL();
  const hp = Math.max(z.hp * 25, power * 12);
  boss = { hp, max: hp, t: 30, tree: makeTree(zone, 1.9) };
  boss.tree.position.copy(TREE_POS); boss.tree.position.x += .3; scene.add(boss.tree);
  if (mainTree) mainTree.visible = false;
  showBanner('Cây cổ thụ!<small>Hạ nó trong 30 giây để nhận thưởng lớn</small>'); chime(400);
}
function endBoss() { scene.remove(boss.tree); boss = null; if (mainTree) mainTree.visible = true; }
function winBoss() {
  const z = E.ZONES[zone], g = Math.round((10 + zone * 4) * E.goldMult(S)), w = Math.max(z.wood * 300, income() * 40);
  S.gold += g; S.wood += w;
  const f = boss.tree; f.userData.t = 0; f.userData.dir = 1; falling.push(f);
  boss = null; if (mainTree) mainTree.visible = true;
  burst(tmpV.set(TREE_POS.x, 1, TREE_POS.z + .5), 16, 'gold');
  showBanner('Hạ được cây cổ thụ!<small>+' + fmt(w) + ' gỗ, +' + g + ' vàng</small>'); chime(880);
}
function screenOf(o, h) {
  tmpV.copy(o.position); tmpV.y += h; tmpV.project(camera);
  const r = canvas.getBoundingClientRect();
  return [r.left + (tmpV.x + 1) / 2 * r.width, r.top + (1 - tmpV.y) / 2 * r.height];
}
function tapEvent(x, y) {
  if (squirrel) { const [sx, sy] = screenOf(squirrel, .5); if (Math.hypot(sx - x, sy - y) < 60) { catchSquirrel(); return true; } }
  if (chest && chest.userData.landed && !chest.userData.open) { const [sx, sy] = screenOf(chest, .35); if (Math.hypot(sx - x, sy - y) < 65) { openChest(); return true; } }
  return false;
}
function catchSquirrel() {
  const g = Math.round((2 + zone * 2 + Math.floor(Math.random() * 3)) * E.goldMult(S)), w = Math.max(20, income() * 25);
  S.gold += g; S.wood += w;
  const at = squirrel.position.clone(); at.y = .8;
  floatText('+' + fmt(w) + ' gỗ, +' + g + ' vàng', 'crit', at, 0);
  burst(at, 12, 'gold'); scene.remove(squirrel); squirrel = null; chime(1100);
}
function openChest() {
  const g = Math.round((5 + zone * 3 + Math.floor(Math.random() * 5)) * E.goldMult(S));
  S.gold += g; chest.userData.open = true;
  const at = chest.position.clone(); at.y = 1;
  floatText('+' + g + ' vàng', 'crit', at, 0);
  burst(at, 16, 'gold'); chime(1200);
}
function updateEvents(dt) {
  if (!squirrel && !chest && !boss && !king) { evT -= dt; if (evT <= 0) { evT = 40 + Math.random() * 40; pickEvent(); } }
  if (squirrel) {
    const u = squirrel.userData; u.t += dt;
    squirrel.position.x = -5 + u.t * 1.5; squirrel.position.y = Math.abs(Math.sin(u.t * 9)) * .25;
    if (squirrel.position.x > 6.5) { scene.remove(squirrel); squirrel = null; }
  }
  if (chest) {
    const u = chest.userData; u.t += dt;
    if (!u.landed) { chest.position.y = Math.max(0, chest.position.y - dt * 9); if (chest.position.y === 0) { u.landed = true; thunk(.5, .3); } }
    else if (u.open) { u.lid.rotation.x = Math.max(-1.9, u.lid.rotation.x - dt * 8); u.ot = (u.ot || 0) + dt; if (u.ot > 1.6) { scene.remove(chest); chest = null; } }
    else { chest.scale.setScalar(1.3 + Math.sin(u.t * 6) * .06); if (u.t > 15) { scene.remove(chest); chest = null; } }
  }
  if (boss) {
    boss.t -= dt; boss.tree.rotation.z = Math.sin(time * 45) * .03 * shake;
    if (boss.t <= 0) { showBanner('Cây cổ thụ biến mất<small>Lần sau nhanh tay hơn nhé</small>'); endBoss(); }
  }
  if (buffs.dmg > 0) { buffs.dmg -= dt; if (Math.random() < dt * 8) burst(tmpV.set(TREE_POS.x + (Math.random() - .5) * 3, .5 + Math.random() * 2, TREE_POS.z), 1, 'leaf'); }
  if (buffs.wood > 0) { buffs.wood -= dt; E.mods.wood = 2; if (Math.random() < dt * 6) burst(tmpV.set((Math.random() - .5) * 5, 4, Math.random() * 2 - 1), 1, 'chip'); }
  else E.mods.wood = 1;
}

// ---------------- Hoá Siêu ----------------
function powerUp() {
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + .6);
  f.type = 'lowpass'; f.frequency.value = 2200;
  g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .85);
  o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + .9);
}
function goSuper() {
  if (S.ss <= 0 || superT > 0 || S.energy < E.SUPER_NEED) return;
  S.energy = 0; superT = E.SUPER_DUR; applySuperLook();
  const fl2 = $('flash'); fl2.style.transition = 'none'; fl2.style.opacity = .9;
  requestAnimationFrame(() => { fl2.style.transition = 'opacity .6s'; fl2.style.opacity = 0; });
  camShake = .5; powerUp();
  showBanner('Siêu Tiều Phu cấp ' + S.ss + '!<small>Sát thương ×' + E.SUPER[S.ss - 1].mult + ' trong ' + E.SUPER_DUR + ' giây</small>');
}
$('superBtn').addEventListener('click', goSuper);

// ---------------- Vua Cây (mỗi 10.000 cây) ----------------
let king = null;
function makeKing() {
  const t = makeTree(zone, 2.3);
  const f = group(), L = .05;
  f.add(part('sphere', 0xffffff, [-.14, 0, 0], [.1, .12, .05], { line: L }), part('sphere', 0xffffff, [.14, 0, 0], [.1, .12, .05], { line: L }));
  f.add(part('sphere', 0xd92b2b, [-.13, -.02, .04], .05, { em: 0x600000 }), part('sphere', 0xd92b2b, [.13, -.02, .04], .05, { em: 0x600000 }));
  f.add(part('box', 0x2a1d16, [-.15, .14, .02], [.17, .04, .03], { rot: [0, 0, -.45] }), part('box', 0x2a1d16, [.15, .14, .02], [.17, .04, .03], { rot: [0, 0, .45] }));
  f.add(part('sphere', 0x2a1d16, [0, -.24, .01], [.12, .05, .03]));
  f.position.set(0, 1.25, .36); t.add(f);
  const cr = group(part('cyl', 0xffd84a, [0, 0, 0], [.35, .18, .35], { line: .04, em: 0x5a4000 }));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cr.add(part('cone', 0xffd84a, [Math.cos(a) * .31, .2, Math.sin(a) * .31], [.07, .22, .07], { em: 0x5a4000 })); }
  cr.position.y = 5.6; t.add(cr);
  t.rotation.y = -.22;
  return t;
}
function syncKing() {
  if (S.boss > 0 && !king) {
    king = makeKing(); king.position.copy(TREE_POS); king.position.x += .45; king.scale.setScalar(.01); king.userData.g = 0; scene.add(king);
    if (mainTree) mainTree.visible = false;
    showBanner('Vua Cây #' + (S.kings + 1) + '!<small>Hạ nó mới chặt tiếp được</small>'); camShake = .4; chime(330);
  } else if (S.boss <= 0 && king) {
    const f = king; f.userData.t = 0; f.userData.dir = 1; falling.push(f); king = null;
    if (mainTree) mainTree.visible = true;
    const r = E.bossReward(S);
    burst(tmpV.set(TREE_POS.x, 1.2, TREE_POS.z + .5), 18, 'gold');
    showBanner('Hạ Vua Cây!<small>+' + fmt(r.wood) + ' gỗ, +' + fmt(r.gold) + ' vàng</small>'); chime(880);
  }
}
function winModal(t, p) { $('winT').textContent = t; $('winP').textContent = p; $('mWin').hidden = false; chime(440); }

// ---------------- Gacha bạn đồng hành ----------------
const RAR = ['N', 'R', 'SR', 'SSR', 'UR'];
const CHAR_LOOK = [
  { hair: 0x7fcf6a, eye: 0x3a7a3a, shirt: 0xfff1a8, acc: 'leaf' },
  { hair: 0x8a5a3b, eye: 0x5a3a2a, shirt: 0xe07a3a },
  { hair: 0xf4f4f4, eye: 0xff6fa5, shirt: 0xffc4dc, acc: 'ears', long: true },
  { hair: 0x9fd8ff, eye: 0x3a7ac8, shirt: 0xe8f4ff, acc: 'bow', long: true },
  { hair: 0xc98a4a, eye: 0x5a3a1a, shirt: 0xffd36b, acc: 'ears' },
  { hair: 0xff7a3a, eye: 0xffb03a, shirt: 0xd9463b, acc: 'ears', long: true },
  { hair: 0xffe27a, eye: 0x3aa0ff, shirt: 0x4f7db3, tool: 6 },
  { hair: 0xff8fc0, eye: 0x7a4ad8, shirt: 0x5a6a7a, acc: 'star', long: true, tool: 4 },
  { hair: 0xdff4ff, eye: 0x5ac8ff, shirt: 0x8fd0f2, acc: 'bow', long: true },
  { hair: 0x5a4ad8, eye: 0xffd84a, shirt: 0x2f2a4a, acc: 'horns', tool: 8 },
  { hair: 0x3aa86a, eye: 0xffd84a, shirt: 0xf2f2e0, acc: 'halo', long: true, tool: 7 },
  { hair: 0x2a2a6a, eye: 0xb07aff, shirt: 0x1a1a4a, acc: 'halo', long: true, tool: 10 },
];
const TYPE_TX = { tap: 'sát thương chặt', dps: 'sức người giúp', wood: 'gỗ nhận được', gold: 'vàng nhận được', crit: 'tỉ lệ chí mạng', all: 'mọi sát thương' };
const bonusTx = (c, st) => '+' + Math.round(c.v * E.starMult(st || 1) * 100) + '% ' + TYPE_TX[c.type];
function portrait(i, cls = '') {
  const L = CHAR_LOOK[i], H = hex(L.hair), Y = hex(L.eye), C = hex(L.shirt), K = '#3b2f5e';
  const acc = {
    ears: `<path d="M13 24L11 5l15 11zM51 24l2-19-15 11z" fill="${H}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`,
    bow: `<path d="M42 12l11-7v15zM42 12l-9-7v13z" fill="#ff6fa5" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`,
    horns: `<path d="M19 15l-5-13 10 8zM45 15l5-13-10 8z" fill="#ffe7a8" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`,
    halo: `<ellipse cx="32" cy="6" rx="14" ry="4" fill="none" stroke="#ffd84a" stroke-width="3"/>`,
    leaf: `<path d="M33 10c-1-8 9-10 11-5-5 0-7 3-11 5z" fill="#5fd38d" stroke="${K}" stroke-width="2"/>`,
    star: `<path d="M49 8l2 4.5 5 .6-3.7 3.4 1 4.9-4.3-2.5-4.3 2.5 1-4.9-3.7-3.4 5-.6z" fill="#ffd84a" stroke="${K}" stroke-width="1.5" stroke-linejoin="round"/>`,
  }[L.acc] || '';
  return `<svg class="pt ${cls}" viewBox="0 0 64 64" aria-hidden="true">` +
    (L.long ? `<path d="M12 30c-2 18 2 30 8 32h24c6-2 10-14 8-32z" fill="${H}" stroke="${K}" stroke-width="2"/>` : '') +
    `<path d="M10 64c2-11 10-15 22-15s20 4 22 15z" fill="${C}" stroke="${K}" stroke-width="2"/>` +
    `<ellipse cx="32" cy="33" rx="17" ry="17.5" fill="#ffe6d2" stroke="${K}" stroke-width="2"/>` +
    `<path d="M14 33c0-15 8-21 18-21s18 6 18 21c-3-5-7-8-9-11-3 5-9 7-15 6-4 1-9 2-12 5z" fill="${H}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>` +
    `<ellipse cx="25" cy="37" rx="4.2" ry="5.8" fill="${Y}" stroke="${K}" stroke-width="1.6"/><ellipse cx="39" cy="37" rx="4.2" ry="5.8" fill="${Y}" stroke="${K}" stroke-width="1.6"/>` +
    `<circle cx="26.4" cy="35" r="1.8" fill="#fff"/><circle cx="40.4" cy="35" r="1.8" fill="#fff"/><circle cx="24" cy="39.5" r=".9" fill="#fff"/><circle cx="38" cy="39.5" r=".9" fill="#fff"/>` +
    `<ellipse cx="20.5" cy="43" rx="3" ry="1.5" fill="#ff9ab8" opacity=".75"/><ellipse cx="43.5" cy="43" rx="3" ry="1.5" fill="#ff9ab8" opacity=".75"/>` +
    `<path d="M29.5 45q2.5 2.2 5 0" fill="none" stroke="${K}" stroke-width="1.6" stroke-linecap="round"/>` + acc + '</svg>';
}
let comp = null;
function buildComp() {
  if (comp) { scene.remove(comp); comp = null; }
  if (S.comp < 0 || !S.chars[S.comp]) return;
  const L = CHAR_LOOK[S.comp];
  comp = makeChar({ shirt: L.shirt, pants: 0x3b2f5e, scarf: L.eye, hat: 'none', hair: L.hair, eye: L.eye, acc: L.acc, long: L.long });
  comp.userData.holder.add(makeTool(L.tool ?? 2));
  comp.scale.setScalar(.9);
  comp.position.set(-.5, 0, .9);
  comp.rotation.y = Math.atan2(TREE_POS.x - comp.position.x, TREE_POS.z - comp.position.z) - .55;
  scene.add(comp);
}
function showPulls(res) {
  const best = Math.max(...res.map(r => RAR.indexOf(E.CHARS[r.i].r)));
  const m = $('mGacha'); m.dataset.r = RAR[best];
  $('gCards').className = res.length > 1 ? 'ten' : 'one';
  $('gCards').innerHTML = res.map((r, k) => {
    const c = E.CHARS[r.i];
    return `<div class="gc r-${c.r}" style="animation-delay:${k * .12}s">${portrait(r.i)}<i>${c.r}</i><b>${c.name}</b><span>${r.isNew ? 'MỚI!' : r.refund ? '+' + r.refund + ' vàng' : '★'.repeat(r.star)}</span></div>`;
  }).join('');
  m.hidden = false;
  res.forEach((r, k) => setTimeout(() => chime(480 + RAR.indexOf(E.CHARS[r.i].r) * 140), 300 + k * 120));
  if (best >= 3) { camShake = .3; setTimeout(powerUp, 200); }
}

// ---------------- Cửa hàng ----------------
let tab = 'hand', qty = 1;
const ICON = {
  fist: '<svg viewBox="0 0 24 24"><path d="M6 10h11a3 3 0 0 1 0 6h-2v3H8a3 3 0 0 1-3-3v-4a2 2 0 0 1 1-2z" fill="#fff" stroke="#4a3826" stroke-width="2"/><path d="M9 10V7m3 3V6m3 4V7" stroke="#4a3826" stroke-width="2" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#fff" stroke="#4a3826" stroke-width="2" stroke-linejoin="round"/></svg>',
  axe: '<svg viewBox="0 0 24 24"><path d="M7 21L17 5" stroke="#4a3826" stroke-width="2.5" stroke-linecap="round"/><path d="M13 4c3-2 7 0 8 4l-6 2z" fill="#fff" stroke="#4a3826" stroke-width="2" stroke-linejoin="round"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L5 14h6l-1 8 8-12h-6z" fill="#fff" stroke="#4a3826" stroke-width="2" stroke-linejoin="round"/></svg>',
  shirt: '<svg viewBox="0 0 24 24"><path d="M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z" fill="#fff" stroke="#4a3826" stroke-width="2" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="#fff" stroke="#4a3826" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#4a3826" stroke-width="2"/></svg>',
  pal: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="#fff" stroke="#4a3826" stroke-width="2"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7z" fill="#fff" stroke="#4a3826" stroke-width="2" stroke-linejoin="round"/></svg>',
};
const TOOL_COL = ['#f1d3b0', '#b9bcc2', '#d3dbe2', '#e7b98a', '#f0a35c', '#f2cf55', '#9fe6f5', '#d8e4ff', '#ffe27a', '#c9a5f0', '#ff9ad0'];
const HELP_COL = ['#9fd07f', '#c99a74', '#e0b07a', '#f2cb5a', '#9fdcc2', '#c3d4ea', '#b9e39a', '#b8b0a8', '#a8b4ff'];
const item = (id, ic, col, name, desc, label, cost, cls = '', gold = false) =>
  `<div class="it ${cls}"><div class="ic" style="--c:${col}">${ICON[ic]}</div><div class="tx"><b>${name}</b><span>${desc}</span></div>` +
  (id ? `<button class="buy${gold ? ' gold' : ''}" data-a="${id}" ${gold ? 'data-g' : 'data-c'}="${cost}">${label}${cost ? `<small>${fmt(cost)}${gold ? ' vàng' : ''}</small>` : ''}</button>` : '') + '</div>';
const hex = n => '#' + n.toString(16).padStart(6, '0');
const dec = x => x.toFixed(1).replace('.', ',');

function bulk(i, n) { let c = 0, k = S.helpers[i]; for (let j = 0; j < n; j++) c += Math.round(E.HELPERS[i].cost * 1.15 ** (k + j)); return c; }
function renderShop() {
  let h = '';
  if (tab === 'hand') {
    const m = E.handMult(S);
    h += item('hand', 'fist', '#f1d3b0', E.gloveName(S.hand) + ' · cấp ' + S.hand, `Sức tay ×${m.toFixed(1).replace('.', ',')} → ×${(m + .3).toFixed(1).replace('.', ',')}. Đổi găng mỗi 8 cấp`, 'Nâng', E.handCost(S));
    h += S.crit >= E.CRIT_MAX
      ? item(null, 'star', '#ffd96b', 'Đòn chí mạng · tối đa', `${Math.round(E.critChance(S) * 100)}% cơ hội gây ×5 sát thương`)
      : item('crit', 'star', '#ffd96b', 'Đòn chí mạng · cấp ' + S.crit, `${Math.round(E.critChance(S) * 100)}% → ${Math.round((E.critChance(S) + .03) * 100)}% cơ hội gây ×5`, 'Nâng', E.critCost(S));
    h += S.auto >= E.AUTO_MAX
      ? item(null, 'fist', '#bfe3a0', 'Tự chặt · tối đa', `Tự vung ${dec(E.autoRate(S))} nhát mỗi giây`)
      : item('auto', 'fist', '#bfe3a0', 'Tự chặt · cấp ' + S.auto, S.auto ? `${dec(E.autoRate(S))} → ${dec(E.autoRate(S) + .6)} nhát/giây, không cần chạm` : 'Nhân vật tự vung tay 0,6 nhát/giây, không cần chạm', 'Nâng', E.autoCost(S));
  } else if (tab === 'tool') {
    E.TOOLS.forEach((t, i) => {
      if (i < S.tool) return;
      if (i === S.tool) h += S.tl[i] >= E.TOOL_MAX
        ? item(null, 'axe', TOOL_COL[i], t.name + ' · cấp tối đa', `Mỗi nhát ${fmt(E.tapDmg(S))} · mua dụng cụ mới để mạnh hơn`, '', 0, 'cur')
        : item('tu', 'axe', TOOL_COL[i], t.name + ' · cấp ' + S.tl[i] + '/' + E.TOOL_MAX, `Mỗi nhát ${fmt(E.tapDmg(S))} · nâng cấp +35% sức dụng cụ`, 'Nâng', E.toolUpCost(S), 'cur');
      else if (i === S.tool + 1 && S.tl[S.tool] < E.TOOL_MAX) h += item(null, 'lock', TOOL_COL[i], t.name, `Nâng ${E.TOOLS[S.tool].name.toLowerCase()} lên cấp ${E.TOOL_MAX} để mở khoá · giá ${fmt(t.cost)} gỗ`, '', 0, 'lock');
      else if (i === S.tool + 1) h += item('tb', 'axe', TOOL_COL[i], t.name, `Sức gốc ${fmt(t.dmg)}, gấp ${fmt(t.dmg / E.TOOLS[S.tool].dmg)} lần ${E.TOOLS[S.tool].name.toLowerCase()}`, 'Mua', t.cost);
      else if (i === S.tool + 2) h += item(null, 'lock', '#d8ccb4', '???', 'Mua món trước để mở', '', 0, 'lock');
    });
  } else if (tab === 'gold') {
    h += '<div class="sec">Hoá Siêu Tiều Phu</div>';
    if (S.ss < 4) {
      const n = E.SUPER[S.ss];
      h += item('ss', 'bolt', hex(SUPER_COL[S.ss]), 'Siêu Tiều Phu cấp ' + (S.ss + 1), (S.ss ? `Đang ở cấp ${S.ss}. ` : 'Chặt đủ ' + E.SUPER_NEED + ' nhát để nạp, rồi bấm nút Siêu. ') + `Bộc phát ×${n.mult} sát thương trong ${E.SUPER_DUR} giây`, S.ss ? 'Nâng' : 'Mở', n.cost, '', true);
    } else h += item(null, 'bolt', hex(SUPER_COL[3]), 'Siêu Tiều Phu cấp 4 · tối đa', `Bộc phát ×${E.SUPER[3].mult} sát thương trong ${E.SUPER_DUR} giây`, '', 0, 'cur');
    h += `<div class="sec">Skin · đang được +${Math.round((E.skinMult(S) - 1) * 100)}% sát thương</div>`;
    E.SKINS.map((k, i) => [k, i]).sort((a, b) => a[0].cost - b[0].cost).forEach(([k, i]) => {
      const col = hex(SKIN_LOOK[i].shirt), desc = k.bonus ? `+${Math.round(k.bonus * 100)}% sát thương mãi mãi khi sở hữu` : 'Bộ đồ ban đầu';
      if (!S.skins[i]) h += item('sk' + i, 'shirt', col, k.name, desc, 'Mua', k.cost, '', true);
      else if (S.skin === i) h += item(null, 'shirt', col, k.name + ' · đang mặc', desc, '', 0, 'cur');
      else h += item('we' + i, 'shirt', col, k.name, desc, 'Mặc', 0);
    });
  } else if (tab === 'gacha') {
    const owned = S.chars.filter(x => x).length;
    h += `<div class="gbanner"><div class="gtx"><b>Triệu hồi bạn đồng hành</b><span>Mỗi bạn đồng hành cộng sức mạnh mãi mãi. Trùng thì lên sao, tối đa 5★. Chắc chắn ra SSR trong ${E.PITY - S.pity} lượt nữa.</span></div>${portrait(11, 'big')}</div>`;
    h += `<div class="grow"><button class="buy gold" data-a="g1" data-g="${E.PULL}">Quay 1 lần<small>${E.PULL} vàng</small></button><button class="buy pink" data-a="g10" data-g="${E.PULL10}">Quay 10 lần<small>${E.PULL10} vàng</small></button></div>`;
    h += `<div class="sec">Tỉ lệ: UR 0,5% · SSR 4% · SR 15% · R 30% · N 50,5%</div>`;
    h += `<div class="sec">Bộ sưu tập · ${owned}/${E.CHARS.length}</div><div class="cgrid">` + E.CHARS.map((c, i) => S.chars[i]
      ? `<div class="cc r-${c.r}${S.comp === i ? ' on' : ''}">${portrait(i)}<i>${c.r} ${'★'.repeat(S.chars[i])}</i><b>${c.name}</b><span>${bonusTx(c, S.chars[i])}</span><button class="mini" data-a="eq${i}">${S.comp === i ? 'Đang đi cùng' : 'Đi cùng'}</button></div>`
      : `<div class="cc r-${c.r} no"><div class="sil">?</div><i>${c.r}</i><b>???</b><span>${bonusTx(c, 1)}</span></div>`).join('') + '</div>';
  } else {
    h += `<div id="qty">Mỗi lần thuê <button data-q="1" class="${qty === 1 ? 'on' : ''}">x1</button><button data-q="10" class="${qty === 10 ? 'on' : ''}">x10</button></div>`;
    E.HELPERS.forEach((p, i) => {
      if (i > 0 && S.helpers[i - 1] === 0 && S.helpers[i] === 0) { if (S.helpers[i - 1] === 0 && (i === 1 || S.helpers[i - 2] > 0)) h += item(null, 'lock', '#d8ccb4', '???', 'Thuê người phía trên để mở', '', 0, 'lock'); return; }
      const n = S.helpers[i], each = p.dps * 2 ** Math.floor(n / 25), next = (Math.floor(n / 25) + 1) * 25;
      h += item('h' + i, 'pal', HELP_COL[i], `${p.name} · ${n}`, `${fmt(each)} sát thương/giây mỗi con · đủ ${next} thì ×2`, 'Thuê', bulk(i, qty));
    });
  }
  $('list').innerHTML = h;
  refreshShop();
}
function refreshShop() {
  document.querySelectorAll('.buy').forEach(b => { b.disabled = b.dataset.g !== undefined ? S.gold < +b.dataset.g : S.wood < +b.dataset.c; });
}
function buy(a) {
  let cost;
  if (a === 'hand') { cost = E.handCost(S); if (S.wood < cost) return; S.wood -= cost; S.hand++; updateGlove(); }
  else if (a === 'crit') { cost = E.critCost(S); if (S.wood < cost || S.crit >= E.CRIT_MAX) return; S.wood -= cost; S.crit++; }
  else if (a === 'tu') { cost = E.toolUpCost(S); if (S.wood < cost || S.tl[S.tool] >= E.TOOL_MAX) return; S.wood -= cost; S.tl[S.tool]++; }
  else if (a === 'tb') { const t = E.TOOLS[S.tool + 1]; if (!t || S.wood < t.cost || S.tl[S.tool] < E.TOOL_MAX) return; S.wood -= t.cost; S.tool++; setToolMesh(); showBanner(t.name + '<small>Dụng cụ mới!</small>'); chime(700); }
  else if (a === 'auto') { cost = E.autoCost(S); if (S.wood < cost || S.auto >= E.AUTO_MAX) return; S.wood -= cost; S.auto++; }
  else if (a === 'ss') {
    const n = E.SUPER[S.ss]; if (!n || S.gold < n.cost) return;
    S.gold -= n.cost; S.ss++; S.energy = E.SUPER_NEED; if (superT > 0) applySuperLook();
    showBanner('Siêu Tiều Phu cấp ' + S.ss + '<small>Bấm nút Siêu để bộc phát</small>'); chime(900);
  }
  else if (a.startsWith('sk')) {
    const i = +a.slice(2), k = E.SKINS[i]; if (S.skins[i] || S.gold < k.cost) return;
    S.gold -= k.cost; S.skins[i] = 1; S.skin = i; buildHero();
    showBanner(k.name + '<small>+' + Math.round(k.bonus * 100) + '% sát thương</small>'); chime(760);
  }
  else if (a.startsWith('we')) { S.skin = +a.slice(2); buildHero(); }
  else if (a === 'g1' || a === 'g10') {
    const n = a === 'g1' ? 1 : 10, c = n === 1 ? E.PULL : E.PULL10; if (S.gold < c) return;
    S.gold -= c; const res = E.pull(S, n);
    if (S.comp < 0) S.comp = res[0].i;
    buildComp(); showPulls(res);
  }
  else if (a.startsWith('eq')) { const i = +a.slice(2); S.comp = S.comp === i ? -1 : i; buildComp(); }
  else if (a[0] === 'h') { const i = +a.slice(1); cost = bulk(i, qty); if (S.wood < cost) return; S.wood -= cost; S.helpers[i] += qty; syncHelpers(); }
  thunk(1.6, .15);
  renderShop(); hudNow(); save();
}
$('list').addEventListener('click', e => {
  const q = e.target.closest('[data-q]'); if (q) { qty = +q.dataset.q; renderShop(); return; }
  const b = e.target.closest('.buy, .mini'); if (b && !b.disabled) buy(b.dataset.a);
});
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
  tab = b.dataset.t; document.querySelectorAll('#tabs button').forEach(o => o.classList.toggle('on', o === b)); renderShop(); $('list').scrollTop = 0;
});

function setToolMesh() {
  const h = hero.userData.holder; h.clear(); h.add(makeTool(S.tool)); hero.userData.tool = h.children[0];
}
function updateGlove() {
  const t = Math.min(5, Math.floor(S.hand / 8));
  hero.userData.glove.material = toon(GLOVE_COL[t], GLOVE_EM[t]);
}

// ---------------- Bảng thông số ----------------
let lastShopRefresh = 0;
function hudNow() {
  $('trees').textContent = Math.floor(S.trees).toLocaleString('vi-VN');
  $('pbar').style.width = Math.min(100, Math.max(.6, S.trees / E.GOAL * 100)) + '%';
  $('wood').textContent = fmt(S.wood);
  $('gold').textContent = fmt(S.gold);
  const d = E.dps(S);
  const m = MUL();
  $('rate').textContent = fmt(E.tapDmg(S) * m) + ' / nhát';
  $('zname').textContent = E.ZONES[zone].name + (d > 0 ? ' · ' + fmt(d * m) + '/giây' : '');
  $('hpw').classList.toggle('king', S.boss > 0 || !!boss);
  if (S.boss > 0) { $('hbar').style.width = Math.max(0, S.boss / S.bossMax * 100) + '%'; $('tname').textContent = 'Vua Cây #' + (S.kings + 1) + ' · ' + fmt(S.boss) + ' máu'; }
  else if (boss) { $('hbar').style.width = Math.max(0, boss.hp / boss.max * 100) + '%'; $('tname').textContent = 'Cây cổ thụ · còn ' + Math.ceil(boss.t) + ' giây'; }
  else { $('hbar').style.width = Math.max(0, S.cur / E.ZONES[zone].hp * 100) + '%'; $('tname').textContent = LOOK[zone].tree; }
  const chips = [];
  if (superT > 0) chips.push(['Siêu cấp ' + S.ss + ' ×' + E.SUPER[S.ss - 1].mult, superT]);
  if (buffs.dmg > 0) chips.push(['Gió thần ×3', buffs.dmg]);
  if (buffs.wood > 0) chips.push(['Mưa gỗ ×2', buffs.wood]);
  $('buffs').innerHTML = chips.map(([t, s]) => `<span class="chip">${t} · ${Math.ceil(s)}s</span>`).join('');
  const sb = $('superBtn');
  sb.hidden = S.ss <= 0;
  sb.style.setProperty('--p', (superT > 0 ? superT / E.SUPER_DUR : S.energy / E.SUPER_NEED) * 100 + '%');
  sb.classList.toggle('ready', superT <= 0 && S.energy >= E.SUPER_NEED);
  sb.classList.toggle('active', superT > 0);
  sb.firstChild.textContent = superT > 0 ? Math.ceil(superT) + 's' : 'SIÊU';
}

// ---------------- Menu ----------------
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.modal').hidden = true);
$('menuBtn').onclick = () => { $('mMenu').hidden = false; resetArm = false; $('resetBtn').textContent = 'Chơi lại từ đầu'; };
const sndLabel = () => $('sndBtn').textContent = 'Âm thanh: ' + (soundOn ? 'Bật' : 'Tắt');
sndLabel();
$('sndBtn').onclick = () => { soundOn = !soundOn; try { localStorage.setItem(KEY + '-snd', soundOn ? '1' : '0'); } catch (e) {} sndLabel(); };
let resetArm = false;
$('resetBtn').onclick = () => {
  if (!resetArm) { resetArm = true; $('resetBtn').textContent = 'Chạm lần nữa để xoá hết'; return; }
  S = E.fresh(); save();
  helperObjs.forEach(o => o && scene.remove(o)); helperObjs.length = 0;
  superT = 0; buffs.dmg = buffs.wood = 0; buildHero(); buildComp();
  if (king) { scene.remove(king); king = null; if (mainTree) mainTree.visible = true; } setZone(0, true); renderShop(); hudNow();
  $('mMenu').hidden = true;
};

// ---------------- Thời gian vắng mặt ----------------
function catchUp(first) {
  const away = Math.min(8 * 3600, (Date.now() - S.t) / 1000), d = E.dps(S);
  S.t = Date.now();
  if (away < 60 || d <= 0) return;
  const t0 = S.trees, w0 = S.wood;
  E.hit(S, d * away);
  $('awayTx').textContent = `Trong ${fmtTime(away)} bạn đi vắng, người giúp đã chặt ${fmt(S.trees - t0)} cây và kiếm được ${fmt(S.wood - w0)} gỗ.`;
  $('mAway').hidden = false;
  if (!first) { setZone(E.zoneOf(S)); renderShop(); }
  save();
}

// ---------------- Kích thước ----------------
const stage = $('stage');
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dist = 8.2 / Math.min(1, camera.aspect * 1.3);
  camera.position.set(-.6, 1.5 + dist * .17, dist);
  camera.lookAt(CAM_LOOK);
  camera.updateProjectionMatrix();
}
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 300));
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault());

// ---------------- Vòng lặp ----------------
const ease = t => 1 - (1 - t) ** 3;
let last = performance.now(), hudT = 0, time = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; time += dt;
  // người giúp tự chặt
  const d = E.dps(S);
  if (d > 0) {
    const f = damage(d * MUL() * dt);
    afterHit(f, false);
    autoT += dt;
    if (autoT > .6) { if (autoFelled) floatText('+' + fmt(autoFelled) + ' cây', 'tree', tmpV.set(TREE_POS.x + .3, 1.6, TREE_POS.z), 10); autoFelled = 0; autoT = 0; }
  }
  // tự chặt
  if (S.auto > 0) {
    autoAcc += dt * E.autoRate(S) * (superT > 0 ? 2 : 1);
    let n = 0; while (autoAcc >= 1 && n < 5) { autoAcc--; n++; strike(false); }
    if (autoAcc > 3) autoAcc = 0;
  }
  updateEvents(dt);
  if (superT > 0) {
    superT -= dt;
    const a = hero.userData;
    a.aura.rotation.y += dt * 3;
    a.aura.children.forEach((m, k) => { if (m.isMesh) m.scale.y = 1.8 + Math.sin(time * 14 + k * 2) * .25; });
    a.auraMat.opacity = .26 + Math.sin(time * 20) * .08;
    if (a.bolts.visible) a.bolts.children.forEach(b => { if (Math.random() < .35) { b.position.set((Math.random() - .5), .3 + Math.random() * 1.4, (Math.random() - .5)); b.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); } b.visible = Math.random() < .6; });
    if (superT <= 0) { superT = 0; applySuperLook(); }
  }
  // vung tay
  const u = hero.userData;
  if (u.swing < 1) u.swing = Math.min(1, u.swing + dt / .2);
  const s = u.swing, IDLE = -.55, UP = -2.7, DOWN = -1.15;
  u.armR.rotation.x = s < .3 ? IDLE + (UP - IDLE) * ease(s / .3) : s < .55 ? UP + (DOWN - UP) * ((s - .3) / .25) ** 2 : DOWN + (IDLE - DOWN) * ease((s - .55) / .45);
  u.head.rotation.z = Math.sin(time * 2) * .04;
  hero.position.y = Math.abs(Math.sin(time * 2.4)) * .015;
  if (u.tool?.userData.spin) u.tool.userData.spin.rotation.y += dt * 12;
  // cây chính
  if (mainTree) {
    if (grow < 1) { grow = Math.min(1, grow + dt / .35); const g = grow; mainTree.scale.setScalar(Math.max(.01, 1 + Math.sin(g * Math.PI) * .15 * (1 - g) - (1 - ease(g)))); }
    shake = Math.max(0, shake - dt * 4);
    mainTree.rotation.z = Math.sin(time * 45) * .05 * shake;
  }
  if (king) {
    if (king.userData.g < 1) { king.userData.g = Math.min(1, king.userData.g + dt / .5); king.scale.setScalar(Math.max(.01, ease(king.userData.g))); }
    king.rotation.z = Math.sin(time * 45) * .025 * shake;
  }
  if (comp) {
    const c = comp.userData, sw = (Math.sin(time * 5) + 1) / 2;
    c.armR.rotation.x = -.6 - sw * 1.9; comp.position.y = Math.abs(Math.sin(time * 5)) * .04;
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i]; f.userData.t += dt;
    const t = f.userData.t;
    f.rotation.x = f.userData.dir * Math.min(Math.PI / 2, (t / .55) ** 2 * Math.PI / 2) * .9;
    f.position.z = TREE_POS.z - Math.sin(f.rotation.x) * .2;
    if (t > .55 && !f.userData.boom) { f.userData.boom = true; thunk(.45, .35); burst(tmpV.set(TREE_POS.x, .2, TREE_POS.z + f.userData.dir * -1.2), 8, 'leaf'); }
    if (t > .8) { f.position.y -= dt * 3; f.scale.multiplyScalar(1 - dt * 3); }
    if (t > 1.3) { scene.remove(f); falling.splice(i, 1); }
  }
  // người giúp
  helperObjs.forEach((o, i) => {
    if (!o) return;
    const ph = time * (2.2 + i * .3) + o.userData.ph;
    if (o.userData.arm) {
      const sw = (Math.sin(ph * 2) + 1) / 2;
      if (o.userData.az) o.userData.arm.rotation.z = -.3 - sw * .9;
      else o.userData.arm.rotation.x = -.6 - sw * 1.8;
      if (workTrees[SLOT[i]]) workTrees[SLOT[i]].rotation.z = Math.max(0, Math.sin(ph * 2 - 1)) * .03;
      o.position.y = Math.abs(Math.sin(ph * 2)) * .03;
    }
    if (o.userData.fly) {
      const seg = o.userData.seg;
      seg.forEach((m, k) => { const a = time * .6 - k * .17; m.position.set(Math.cos(a) * 6 + 1, 5.5 + Math.sin(a * 3) * .5, Math.sin(a) * 3.5 - 6); });
    }
    if (o.userData.hover) { o.position.y = (o.userData.base || 5.2) + Math.sin(time * 1.5 + i) * .2; o.rotation.y += dt * .6; o.userData.beam.material.opacity = .25 + Math.sin(time * 6) * .1; }
  });
  // hạt
  for (const m of parts) {
    if (!m.visible) continue;
    const v = m.userData.v;
    m.userData.life -= dt;
    if (m.userData.kind === 'leaf') { v.y -= 2.2 * dt; v.multiplyScalar(1 - dt * 1.8); m.position.x += Math.sin(time * 5 + m.id) * dt * .4; }
    else v.y -= 9 * dt;
    m.position.addScaledVector(v, dt);
    if (m.position.y < .02) { m.position.y = .02; v.set(0, 0, 0); }
    m.rotation.x += m.userData.spin * dt; m.rotation.y += m.userData.spin * dt * .7;
    if (m.userData.life <= 0) m.visible = false;
  }
  // mây trôi
  for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 60) c.position.x = -60; }
  camera.position.x = -.6 + Math.sin(time * .3) * .08 + (Math.random() - .5) * camShake;
  camShake = Math.max(0, camShake - dt * 1.2);
  camera.lookAt(CAM_LOOK);
  renderer.render(scene, camera);
  hudT += dt;
  if (hudT > .1) { hudT = 0; hudNow(); }
  if (now - lastShopRefresh > 250) { lastShopRefresh = now; refreshShop(); }
  requestAnimationFrame(frame);
}

// ---------------- Bắt đầu ----------------
catchUp(true);
setZone(E.zoneOf(S), true);
buildHero(); syncHelpers(); buildComp(); syncKing();
renderShop(); resize(); hudNow();
if (S.trees > 0) { hinted = true; $('tapHint').remove(); }
$('load').remove();
requestAnimationFrame(frame);
