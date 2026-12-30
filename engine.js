import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORDS, CHUNKS, ENV, AUDIO_DUR } from './data.js';
let T = 0;

// Landscape 16:9 -> crisp 1920x1080 (W*1.5 x H*1.5)
const W = 1280, H = 720, V3 = THREE.Vector3, PI = Math.PI;
const out = document.getElementById('out'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W * 1.5, H * 1.5); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 800);
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- look ----------
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([115, 185, 240, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mc = {}; const toon = c => mc[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.76, metalness: 0.02 });
const oc = {};
const DEF_OUT = '#22194f';
function olMat(th) {
  if (oc[th]) return oc[th];
  const m = new THREE.MeshBasicMaterial({ color: 0x22194f, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ol' + th; return oc[th] = m;
}
function M(geo, c, th = 0.025, mat) {
  const m = new THREE.Mesh(geo, mat || toon(c)); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// Character outlined cel-lit 3D mesh helper
function charMat(c, extra = {}) {
  const col = new THREE.Color(c);
  return new THREE.MeshStandardMaterial({
    color: col, emissive: col, emissiveIntensity: 0.34, roughness: 0.68, metalness: 0.0, ...extra
  });
}
function CM(geo, c, th = 0.032, mat = null) {
  const m = new THREE.Mesh(geo, mat || charMat(c));
  m.castShadow = true; m.receiveShadow = true;
  if (th > 0) m.add(new THREE.Mesh(geo, olMat(th)));
  return m;
}

const RB = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
const SPH = (r, s = 20) => new THREE.SphereGeometry(r, s, Math.round(s * 0.75));
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function setFog(color = null, near = 38, far = 215) {
  if (color == null) { scene.fog = null; return; }
  if (scene.fog) { scene.fog.color.set(color); scene.fog.near = near; scene.fog.far = far; }
  else scene.fog = new THREE.Fog(color, near, far);
}
function sign(text, w, h, bg, fg, px, dbl = false) {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (g, cw, ch) => {
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#22194f'; g.lineWidth = 18; g.strokeRect(9, 9, cw - 18, ch - 18);
    g.fillStyle = fg; g.font = `900 ${px}px InterB, Arial Black, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + 6);
  });
  const mat = basic(0xffffff, { map: tex, side: dbl ? THREE.DoubleSide : THREE.FrontSide });
  const grp = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); grp.add(a);
  if (dbl) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(0xffffff, { map: tex })); b.rotation.y = PI; b.position.z = -0.01; grp.add(b); }
  return grp;
}

const hex = c => typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0');
function shadeHex(c, f = -0.16) {
  const col = new THREE.Color(c);
  if (f < 0) col.multiplyScalar(1 + f); else col.lerp(new THREE.Color(0xffffff), f);
  return '#' + col.getHexString();
}

// ---------- theZia Ai minimalist deadpan/cute faces (crisp 512px) ----------
function drawFace(g, o, lidCol = '#ffffff', outCol = DEF_OUT) {
  g.save(); g.clearRect(0, 0, 512, 512); g.scale(2, 2);
  const ey = o.ey ?? 118, ex = o.ex ?? 46, k = o.k ?? 1;
  const lx = (o.lx ?? 0) * 5, ly = (o.ly ?? 0) * 4;

  if (o.blush !== false) {
    for (const s of [-1, 1]) {
      const bx = 128 + s * (ex + 24 * k), by = ey + 24 * k;
      g.fillStyle = 'rgba(255,142,172,0.44)';
      g.beginPath(); g.ellipse(bx, by, 19 * k, 9.5 * k, 0, 0, 2 * PI); g.fill();
    }
  }
  const eye = (x, s) => {
    const t = o.eyes ?? 'normal';
    g.strokeStyle = outCol; g.fillStyle = outCol; g.lineCap = 'round'; g.lineJoin = 'round';
    if (t === 'happy') { g.lineWidth = 9.5 * k; g.beginPath(); g.arc(x, ey + 8 * k, 16 * k, PI * 1.12, PI * 1.88); g.stroke(); return; }
    if (t === 'closed' || t === 'sleepy') { g.lineWidth = 8.4 * k; g.beginPath(); g.arc(x, ey - 5 * k, 14 * k, PI * 0.16, PI * 0.84); g.stroke(); return; }
    if (t === 'blink') { g.lineWidth = 8.5 * k; g.beginPath(); g.moveTo(x - 15 * k, ey); g.lineTo(x + 15 * k, ey); g.stroke(); return; }
    if (t === 'wide') {
      g.fillStyle = '#ffffff'; g.lineWidth = 6.6 * k; g.beginPath(); g.ellipse(x, ey, 17 * k, 19 * k, 0, 0, 2 * PI); g.fill(); g.stroke();
      g.fillStyle = outCol; g.beginPath(); g.arc(x + lx, ey + ly, 7 * k, 0, 2 * PI); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + lx - 2 * k, ey + ly - 2 * k, 2.4 * k, 0, 2 * PI); g.fill(); return;
    }
    if (t === 'sparkle' || t === 'dot') {
      g.fillStyle = outCol; g.beginPath(); g.ellipse(x + lx, ey + ly, 9 * k, 12 * k, 0, 0, 2 * PI); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + lx - 2.6 * k, ey + ly - 3.6 * k, 3.2 * k, 0, 2 * PI); g.fill(); return;
    }
    if (t === 'angry') {
      g.fillStyle = outCol; g.beginPath(); g.ellipse(x + lx, ey + 2 * k + ly, 10.5 * k, 9.5 * k, 0, 0, 2 * PI); g.fill();
      g.fillStyle = lidCol; g.beginPath(); g.moveTo(x - s * 18 * k, ey - 8 * k); g.lineTo(x + s * 18 * k, ey - 2 * k);
      g.lineTo(x + s * 18 * k, ey - 20 * k); g.lineTo(x - s * 18 * k, ey - 20 * k); g.closePath(); g.fill();
      g.strokeStyle = outCol; g.lineWidth = 7.6 * k; g.beginPath(); g.moveTo(x - s * 16 * k, ey - 7 * k); g.lineTo(x + s * 16 * k, ey - 2 * k); g.stroke(); return;
    }
    g.fillStyle = outCol; g.beginPath(); g.ellipse(x + lx, ey + 4 * k + ly, 12 * k, 10 * k, 0, 0, 2 * PI); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + lx - 3.2 * k, ey + 1 * k + ly, 3.0 * k, 0, 2 * PI); g.fill();
    g.fillStyle = lidCol; g.fillRect(x - 17 * k, ey - 17 * k, 34 * k, 16 * k);
    g.strokeStyle = outCol; g.lineWidth = 8.2 * k; g.beginPath(); g.moveTo(x - 15.5 * k, ey - 1 * k); g.lineTo(x + 15.5 * k, ey - 1 * k); g.stroke();
  };
  eye(128 - ex, -1); eye(128 + ex, 1);

  const br = o.brow ?? 'flat';
  if (br && br !== 'none') {
    const by = ey - 30 * k; g.strokeStyle = outCol; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const x = 128 + s * ex;
      if (br === 'grandpa') {
        g.save(); g.translate(x, by - 2 * k); g.rotate(s < 0 ? 0.14 : -0.10);
        g.fillStyle = '#ffffff'; g.lineWidth = 6 * k;
        g.beginPath(); g.roundRect(-22 * k, -7 * k, 44 * k, 14 * k, 7 * k); g.fill(); g.stroke(); g.restore();
      } else {
        let yi = 0, yo = 0;
        if (br === 'up') yi = yo = -9 * k; if (br === 'angry') { yi = 7 * k; yo = -5 * k; } if (br === 'sad') { yi = -7 * k; yo = 5 * k; } if (br === 'arch') { yi = -3 * k; yo = 2 * k; }
        g.lineWidth = 7.6 * k; g.beginPath(); g.moveTo(x - s * 15 * k, by + yi); g.lineTo(x + s * 15 * k, by + yo); g.stroke();
      }
    }
  }
  const my = o.my ?? 162, m = o.mouth ?? 'flat';
  g.fillStyle = '#6c2b48'; g.strokeStyle = outCol; g.lineWidth = 7 * k; g.lineCap = 'round'; g.lineJoin = 'round';
  if (m === 'flat') { g.beginPath(); g.moveTo(128 - 14 * k, my); g.lineTo(128 + 14 * k, my); g.stroke(); }
  if (m === 'smile' || m === 'tiny') { g.beginPath(); g.arc(128, my - 10 * k, (m === 'tiny' ? 11 : 17) * k, PI * 0.22, PI * 0.78); g.stroke(); }
  if (m === 'frown') { g.beginPath(); g.arc(128, my + 16 * k, 15 * k, PI * 1.22, PI * 1.78); g.stroke(); }
  if (m === 'smirk') { g.beginPath(); g.moveTo(128 - 11 * k, my + 2 * k); g.quadraticCurveTo(128 + 5 * k, my + 5 * k, 128 + 16 * k, my - 5 * k); g.stroke(); }
  if (m === 'wavy') { g.beginPath(); for (let i = 0; i <= 4; i++) { const x = 128 - 16 * k + i * 8 * k, y = my + (i % 2 ? -4 : 4) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  if (m === 'o') { g.fillStyle = '#5e223d'; g.beginPath(); g.ellipse(128, my, 9 * k, 11 * k, 0, 0, 2 * PI); g.fill(); g.stroke(); }
  if (m === 'talk') { g.beginPath(); g.ellipse(128, my, 13 * k, 8 * k, 0, 0, 2 * PI); g.fill(); g.stroke(); }
  if (m === 'grin' || m === 'laugh' || m === 'open') {
    const hgt = m === 'grin' ? 16 : 23;
    g.beginPath(); g.moveTo(128 - 22 * k, my - 6 * k); g.quadraticCurveTo(128, my - 8 * k, 128 + 22 * k, my - 6 * k);
    g.quadraticCurveTo(128 + 18 * k, my + hgt * k, 128, my + hgt * k); g.quadraticCurveTo(128 - 18 * k, my + hgt * k, 128 - 22 * k, my - 6 * k);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ff84a8'; g.beginPath(); g.ellipse(128, my + hgt * k - 5 * k, 11 * k, 5 * k, 0, 0, 2 * PI); g.fill();
  }
  if (o.tear) { g.fillStyle = 'rgba(110,196,255,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(128 + s * ex - 4 * k, ey + 14 * k, 8 * k, 52 * k, 4 * k); g.fill(); } }
  if (o.sweat) { g.fillStyle = '#bfe8ff'; g.strokeStyle = outCol; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(202, 54); g.quadraticCurveTo(216, 84, 202, 92); g.quadraticCurveTo(188, 84, 202, 54); g.fill(); g.stroke(); }
  g.restore();
}

function faceSlot(size, z, y = 0, lid = '#ffffff', outCol = DEF_OUT) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), basic(0xffffff, { map: tex, transparent: true, depthWrite: false, side: THREE.FrontSide }));
  mesh.position.set(0, y, z);
  const set = (o = {}) => { drawFace(c.getContext('2d'), o, lid, outCol); tex.needsUpdate = true; };
  set(); return { mesh, set, tex };
}

function cardMesh(tex, w, h, { x = 0, y = 0, z = 0, frontOnly = false, alphaTest = 0.08, depthWrite = true, lit = false, castShadow = false } = {}) {
  const side = frontOnly ? THREE.FrontSide : THREE.DoubleSide;
  const mat = lit
    ? new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.44, roughness: 0.86, metalness: 0.0, alphaTest: 0.36, depthWrite, side })
    : basic(0xffffff, { map: tex, transparent: true, alphaTest, depthWrite, side });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.castShadow = castShadow; return m;
}
function outlineShape(g, drawPath, fill, outCol, lw = 12, innerShade = null) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  drawPath(); g.fillStyle = fill; g.fill();
  if (innerShade) { g.save(); g.clip(); innerShade(); g.restore(); }
  drawPath(); g.lineWidth = lw; g.strokeStyle = outCol; g.stroke(); g.restore();
}
const softShadowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2 - 4);
  gr.addColorStop(0, 'rgba(38,42,68,0.40)'); gr.addColorStop(0.65, 'rgba(38,42,68,0.16)'); gr.addColorStop(1, 'rgba(38,42,68,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

// ---------- TRUE 3D ROUNDED theZia Ai CHARACTER BUILDER (gorgeous from FRONT, 3/4, SIDE & BACK!) ----------
const ACT = [];
function human(o) {
  const skin = o.skin ?? 0xffffff;
  const shirt = o.shirt ?? 0xe84838;
  const sleeve = o.sleeve ?? o.shirt ?? 0xe84838;
  const pants = o.pants ?? 0x3b4868;
  const shoe = o.shoe ?? 0x313a58;
  const hair = o.hair ?? 0x4b3848;
  const hs = o.hairStyle ?? 'bald';
  const TH = 0.030;

  const root = new THREE.Group(); root.name = o.name;
  const shd = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.85), basic(0xffffff, { map: softShadowTex, transparent: true, depthWrite: false }));
  shd.rotation.x = -PI / 2; shd.position.y = 0.015; root.add(shd);

  const hips = new THREE.Group(); hips.position.y = 0.88; root.add(hips);

  // --- REAL 3D capsule legs + knee spheres + rounded shoes (TRUE 90deg bent sitting!) ---
  const legs = [], knees = [];
  const thGeo = new THREE.CapsuleGeometry(0.112, 0.24, 6, 14);
  const shGeo = new THREE.CapsuleGeometry(0.105, 0.24, 6, 14);
  const footGeo = RB(0.26, 0.16, 0.36, 0.07);
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.17 * s, 0, 0); hips.add(p);
    const th = CM(thGeo, pants, TH); th.position.y = -0.20; p.add(th);
    const kn = new THREE.Group(); kn.position.set(0, -0.41, 0); p.add(kn);
    const sh = CM(shGeo, pants, TH); sh.position.y = -0.20; kn.add(sh);
    const ft = CM(footGeo, shoe, TH * 0.9); ft.position.set(0, -0.40, 0.06); kn.add(ft);
    legs.push(p); knees.push(kn);
  }

  // --- REAL 3D capsule torso (hoodie/vest/zipper/back hood!) ---
  const torso = new THREE.Group(); hips.add(torso);
  const torGeo = new THREE.CapsuleGeometry(0.37, 0.42, 8, 20);
  const body = CM(torGeo, shirt, TH * 1.15);
  body.scale.set(1.06, 0.94, 0.72); body.position.y = 0.47; torso.add(body);

  // crisp front details (zipper / vest / buttons / collar)
  if (o.zipper) {
    // white hoodie zipper trim + hem cuff + drawstring!
    const zTrim = CM(RB(0.085, 0.72, 0.04, 0.02), 0xffffff, 0.016); zTrim.position.set(0, 0.46, 0.258); torso.add(zTrim);
    const hem = CM(new THREE.CylinderGeometry(0.388, 0.372, 0.11, 20), 0xffffff, 0.022); hem.scale.set(1.05, 1, 0.72); hem.position.y = 0.18; torso.add(hem);
    // REAL 3D plump folded hoodie hood on the back (gorgeous rear view!)
    const bkHood = CM(RB(0.56, 0.34, 0.26, 0.11), shadeHex(shirt, -0.06), TH);
    bkHood.position.set(0, 0.76, -0.24); bkHood.rotation.x = 0.22; torso.add(bkHood);
  }
  if (o.vest) {
    const vCol = o.vest;
    for (const s of [-1, 1]) {
      const vp = CM(RB(0.24, 0.70, 0.48, 0.06), vCol, 0.022); vp.position.set(s * 0.22, 0.46, 0.03); torso.add(vp);
      const pk = CM(RB(0.14, 0.12, 0.05, 0.02), shadeHex(vCol, -0.14), 0.014); pk.position.set(s * 0.22, 0.30, 0.27); torso.add(pk);
    }
    for (const by of [0.34, 0.50, 0.66]) {
      const bt = new THREE.Mesh(SPH(0.028, 8), basic(0x22194f)); bt.position.set(0, by, 0.275); torso.add(bt);
    }
    const bkVest = CM(RB(0.62, 0.68, 0.14, 0.06), vCol, 0.020); bkVest.position.set(0, 0.46, -0.22); torso.add(bkVest);
  }
  // crisp white collar ring
  const colRing = CM(new THREE.TorusGeometry(0.20, 0.048, 8, 20), 0xffffff, 0.018);
  colRing.rotation.x = PI / 2; colRing.position.set(0, 0.88, 0); torso.add(colRing);

  // optional 3D cozy wrapped scarf torus + hanging tail!
  const scarfGroup = new THREE.Group(); scarfGroup.visible = !!o.scarf;
  {
    const scCol = o.scarf || 0x4ca6ef;
    const scRing = CM(new THREE.TorusGeometry(0.29, 0.095, 10, 22), scCol, 0.024);
    scRing.rotation.x = PI / 2; scRing.position.set(0, 0.89, 0.02); scarfGroup.add(scRing);
    const scTail = CM(RB(0.18, 0.40, 0.08, 0.03), shadeHex(scCol, -0.10), 0.020);
    scTail.position.set(0.16, 0.68, 0.29); scTail.rotation.z = -0.12; scarfGroup.add(scTail);
    torso.add(scarfGroup);
  }

  // --- REAL 3D capsule arms + elbow joints + cute rounded white 3D mitten spheres ---
  const arms = [], elbows = [], hands = [];
  const upGeo = new THREE.CapsuleGeometry(0.098, 0.20, 6, 12);
  const loGeo = new THREE.CapsuleGeometry(0.092, 0.20, 6, 12);
  const hndGeo = SPH(0.12, 14);
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.42 * s, 0.80, 0); torso.add(p);
    const up = CM(upGeo, sleeve, TH); up.position.y = -0.17; p.add(up);
    const el = new THREE.Group(); el.position.set(0, -0.35, 0); p.add(el);
    const lo = CM(loGeo, sleeve, TH); lo.position.y = -0.16; el.add(lo);
    if (o.zipper) {
      const cuff = CM(new THREE.CylinderGeometry(0.104, 0.10, 0.07, 14), 0xffffff, 0.016); cuff.position.y = -0.27; el.add(cuff);
    }
    const hn = CM(hndGeo, 0xffffff, TH * 0.9); hn.position.y = -0.35; el.add(hn);
    const mk = new THREE.Group(); mk.position.set(0, -0.36, 0.06); el.add(mk);
    arms.push(p); elbows.push(el); hands.push(mk);
  }

  // --- REAL 3D pure-white round head + curved wrapped face patch + crisp #22194f outline! ---
  const head = new THREE.Group(); head.position.set(0, 0.94, 0); torso.add(head);
  const headGeo = SPH(0.50, 28);
  const hm = CM(headGeo, skin, 0.036);
  hm.scale.set(1.08, 0.95, 0.94); hm.position.y = 0.47; head.add(hm);

  // Curved face patch wrapped seamlessly right onto the 3D sphere front!
  const fcCanvas = document.createElement('canvas'); fcCanvas.width = fcCanvas.height = 512;
  const fcTex = new THREE.CanvasTexture(fcCanvas); fcTex.colorSpace = THREE.SRGBColorSpace; fcTex.anisotropy = 4;
  const faceGeo = new THREE.SphereGeometry(0.509, 24, 18, PI / 2 - 0.58, 1.16, PI * 0.22, PI * 0.56);
  const faceMesh = new THREE.Mesh(faceGeo, basic(0xffffff, { map: fcTex, transparent: true, depthWrite: false, side: THREE.FrontSide }));
  faceMesh.scale.set(1.08, 0.95, 0.94); faceMesh.position.y = 0.47; head.add(faceMesh);
  const setFace = (o2 = {}) => { drawFace(fcCanvas.getContext('2d'), o2, hex(skin), DEF_OUT); fcTex.needsUpdate = true; };
  setFace(o.faceDef || {});

  // 3D Grandpa fluffy white beard + side tufts
  if (o.beard) {
    const bCol = typeof o.beard === 'string' || typeof o.beard === 'number' ? o.beard : 0xf4f4f8;
    const brd = CM(RB(0.56, 0.34, 0.28, 0.13), bCol, 0.028);
    brd.position.set(0, 0.16, 0.34); brd.rotation.x = 0.18; head.add(brd);
  }
  if (hs === 'grandpa') {
    for (const s of [-1, 1]) {
      for (const [dy, dz, r] of [[0.46, 0.0, 0.16], [0.56, -0.06, 0.14], [0.38, -0.06, 0.13]]) {
        const tf = CM(SPH(r, 14), hair, 0.024); tf.position.set(s * 0.52, dy, dz); head.add(tf);
      }
    }
  } else if (hs === 'headscarf') {
    const scTex = canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = hex(o.scarfCol || 0x2b8c78); g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      for (let y = 38; y < h; y += 54) for (let x = 24; x < w; x += 48) { g.beginPath(); g.arc(x + ((y / 54) % 2 ? 22 : 0), y, 7, 0, 2 * PI); g.fill(); }
    });
    const capGeo = new THREE.SphereGeometry(0.522, 26, 18, 0, PI * 2, 0, PI * 0.58);
    const scMat = charMat(0xffffff, { map: scTex, emissiveMap: scTex, emissiveIntensity: 0.38, side: THREE.DoubleSide });
    const scCap = new THREE.Mesh(capGeo, scMat);
    scCap.scale.set(1.09, 0.96, 0.96); scCap.position.set(0, 0.48, -0.02); scCap.rotation.x = -0.32;
    scCap.castShadow = true; scCap.add(new THREE.Mesh(capGeo, olMat(0.028)));
    head.add(scCap);
  } else if (hs !== 'bald' && hs !== 'none') {
    const hGeo = new THREE.SphereGeometry(0.52, 24, 16, 0, PI * 2, 0, PI * 0.52);
    const hCap = CM(hGeo, hair, 0.028); hCap.scale.set(1.09, 0.96, 0.95); hCap.position.set(0, 0.49, -0.02); hCap.rotation.x = -0.22; head.add(hCap);
  }

  const party = new THREE.Group(); party.visible = false; head.add(party);
  if (o.small) root.scale.setScalar(0.84);
  const rig = { root, hips, torso, head, hm, arms, elbows, hands, legs, knees, party, scarf: scarfGroup, kind: 'human' };
  rig.pose = (p = {}) => {
    arms[0].rotation.set(p.aLx ?? 0, 0, p.aLz ?? 0.14);
    arms[1].rotation.set(p.aRx ?? 0, 0, -(p.aRz ?? 0.14));
    elbows[0].rotation.set(p.eLx ?? 0, 0, p.eL ?? 0);
    elbows[1].rotation.set(p.eRx ?? 0, 0, -(p.eR ?? 0));
    if (p.sit) {
      // TRUE 3D bent-knee seated pose: thighs straight forward ON seat, shins straight DOWN in front!
      hips.position.y = 0.88 + (p.y ?? 0);
      legs.forEach((lg, i) => {
        lg.rotation.set(-PI / 2, 0, 0);
        knees[i].rotation.set(PI / 2, 0, 0);
      });
    } else {
      hips.position.y = 0.88 + (p.y ?? 0);
      legs[0].rotation.set(p.lL ?? 0, 0, p.lLz ?? 0);
      legs[1].rotation.set(p.lR ?? 0, 0, -(p.lRz ?? 0));
      knees[0].rotation.set(p.kL ?? 0, 0, 0);
      knees[1].rotation.set(p.kR ?? 0, 0, 0);
    }
    torso.rotation.set(p.tx ?? 0, p.ty ?? 0, p.tz ?? 0);
    head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);
  };
  const bs = hash(ACT.length + 11);
  rig.face = o2 => {
    o2 = { ...(o.faceDef || {}), ...(o2 || {}) };
    if ((!o2.eyes || o2.eyes === 'normal') && ((T * 0.45 + bs) % 1) < 0.042) o2.eyes = 'closed';
    setFace(o2);
  };
  rig.pose(); ACT.push(rig); return rig;
}

function holdUpright(prop, rig, handIdx = 0, ox = 0, oy = 0, oz = 0.12) {
  scene.add(prop); prop.visible = true; scene.updateMatrixWorld(true);
  const p = rig.hands[handIdx].getWorldPosition(new V3());
  prop.position.set(p.x + ox, p.y + oy, p.z + oz);
  prop.rotation.set(0, rig.root.rotation.y || 0, 0);
}

function rockGeo(r) {
  let g = new THREE.IcosahedronGeometry(r, 3); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const f = 1 + 0.09 * Math.sin(n.x * 4 + 1) * Math.sin(n.y * 3.3 + 2) + 0.06 * Math.sin(n.z * 5 + n.x * 2) + 0.04 * Math.sin(n.y * 9);
    v.multiplyScalar(f); v.x *= 1.22; v.y *= 0.82; v.z *= 1.0; if (v.y < -r * 0.55) v.y = -r * 0.55 + (v.y + r * 0.55) * 0.2;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
const ROCKC = 0x8d9097;
function makeRock(r = 0.32, withFace = true) {
  const root = new THREE.Group(); const m = M(rockGeo(r), ROCKC, r * 0.075); m.position.y = r * 0.5; root.add(m);
  const rig = { root, kind: 'rock', r };
  if (withFace) { const f = faceSlot(r * 1.5, r * 1.06, r * 0.56, hex(0x9a9ea5)); root.add(f.mesh); rig.face = o => f.set({ eyes: 'half', mouth: 'flat', blush: false, ...o }); rig.face(); }
  ACT.push(rig); return rig;
}
function eyes3(parent, x, y, z, r, pupil = 0x111111) {
  for (const s of [1, -1]) { const w = M(SPH(r, 14), 0xffffff, r * 0.12); w.position.set(x * s, y, z); parent.add(w); const p = M(SPH(r * 0.55, 12), pupil, 0); p.position.set(x * s, y, z + r * 0.62); parent.add(p); }
}
function wingShape(len, h) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(len * 0.45, h); s.lineTo(len, h * 0.85); s.lineTo(len * 0.8, h * 0.35); s.lineTo(len * 0.6, h * 0.45); s.lineTo(len * 0.45, 0.05); s.lineTo(0, -h * 0.15); return new THREE.ShapeGeometry(s); }
function makeDragon() { return { root: new THREE.Group(), pose: () => {}, kind: 'dragon' }; }
function makeGriffin() { return { root: new THREE.Group(), pose: () => {}, kind: 'griffin' }; }
function makeCritter() { return { root: new THREE.Group(), pose: () => {}, face: () => {}, kind: 'critter' }; }
function makeRobot() { return { root: new THREE.Group(), pose: () => {}, kind: 'robot' }; }

// ---------- base sky / lights ----------
const town = new THREE.Group(); scene.add(town);
const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 16), basic(0xffffff, { side: THREE.BackSide, fog: false })); scene.add(sky);
const skyTex = {};
for (const [k, top, mid, bot] of [['day', '#3c8ce8', '#8ecbff', '#e2f4ff'], ['gold', '#eb8154', '#f8b272', '#ffe6bd'], ['atk', '#162044', '#263464', '#46588c']]) {
  skyTex[k] = canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.42, mid); gr.addColorStop(0.5, bot); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
const hemi = new THREE.HemisphereLight(0xf0f7ff, 0x8e96a8, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun); scene.add(sun.target);
const rim = new THREE.PointLight(0xffd9a0, 0, 12, 1.5); scene.add(rim);
function mood(k) {
  sky.material.map = skyTex[k] || skyTex.day; sky.material.needsUpdate = true;
  if (k === 'day') { hemi.color.set(0xf2f8ff); hemi.groundColor.set(0x949ba8); hemi.intensity = 1.2; sun.color.set(0xffffff); sun.intensity = 2.3; sun.position.set(24, 38, 20); renderer.toneMappingExposure = 1.12; }
  else if (k === 'gold') { hemi.color.set(0xffddb4); hemi.groundColor.set(0x7c6862); hemi.intensity = 1.1; sun.color.set(0xffdca8); sun.intensity = 2.0; sun.position.set(-22, 16, 16); renderer.toneMappingExposure = 1.12; }
  else { hemi.color.set(0x9cb4e8); hemi.groundColor.set(0x4a506e); hemi.intensity = 1.15; sun.color.set(0xd8e4ff); sun.intensity = 1.25; sun.position.set(-16, 26, 14); renderer.toneMappingExposure = 1.15; }
}
const clockCanvas = document.createElement('canvas'); clockCanvas.width = clockCanvas.height = 256; const clockTex = new THREE.CanvasTexture(clockCanvas); clockTex.colorSpace = THREE.SRGBColorSpace;
function drawClock(h, m) { const g = clockCanvas.getContext('2d'); g.clearRect(0, 0, 256, 256); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 120, 0, 2 * PI); g.fill(); g.lineWidth = 12; g.strokeStyle = '#22194f'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; g.fillStyle = '#22194f'; g.fillRect(128 + Math.sin(a) * 96 - 5, 128 - Math.cos(a) * 96 - 5, 10, 10); } const hand = (a, l, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; hand(h / 12 * 2 * PI, 58, 12); hand(m / 60 * 2 * PI, 88, 8); clockTex.needsUpdate = true; }
drawClock(8, 0);
const clock = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), basic(0xe8e8e8, { map: clockTex })); clock.visible = false; scene.add(clock);

const PROPS = [];
const prop = o => { PROPS.push(o); return o; };
const acad = new THREE.Group(), banner = new THREE.Group(), race = new THREE.Group(), fountain = new THREE.Group(), drops = new THREE.Group(), ped = new THREE.Group(), statue = new THREE.Group(), drape = new THREE.Group(), bench1 = new THREE.Group(), bench2 = new THREE.Group();
const gift = prop(new THREE.Group()), debris = prop(new THREE.Group()), pebbles = prop(new THREE.Group()), leaf = prop(new THREE.Group()), fly = prop(new THREE.Group());
const ROCK_ON_BENCH = new V3(7.6, 0.95, 4.25);

const guy = human({ name: 'guy', shirt: 0xe84838, zipper: true, pants: 0x3b4868, hairStyle: 'bald' });
const pal = human({ name: 'friend', shirt: 0x3d82d6, pants: 0x34302c, hairStyle: 'slick' });
const mayor = human({ name: 'mayor', shirt: 0x2a2a40, pants: 0x2a2a40, hairStyle: 'grandpa', vest: 0x5c8f6e });
const EX = [];
const dwayne = makeRock(0.3), drg = makeDragon(), grf = makeGriffin(), bot = makeRobot();
const cat = makeCritter(), owl = makeCritter(), fox = makeCritter(), bun = makeCritter(), ham = makeCritter();
ACT.forEach(a => scene.add(a.root)); PROPS.forEach(p => scene.add(p));

// ---------- camera & framing helpers ----------
function put(a, x, y, z, ry = 0, s = 1) { const o = a.root || a; o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); return a; }
function attach(a, parent, x = 0, y = 0, z = 0) { const o = a.root || a; parent.add(o); o.visible = true; o.position.set(x, y, z); return a; }
function faceCam(a, pos) { const o = a.root || a; const p = pos || camera.position; o.rotation.y = Math.atan2(p.x - o.position.x, p.z - o.position.z); }
const wp = o => { scene.updateMatrixWorld(true); return o.getWorldPosition(new V3()); };
function boxOf(list) { scene.updateMatrixWorld(true); const b = new THREE.Box3(); list.forEach(o => b.expandByObject(o.root || o)); return b; }
function headBox(r) { scene.updateMatrixWorld(true); return new THREE.Box3().expandByObject(r.head); }
function ptsBox(pts, pad = 0) { const b = new THREE.Box3(); pts.forEach(p => b.expandByPoint(Array.isArray(p) ? new V3(...p) : p)); return b.expandByScalar(pad); }

const SAFE = { x: 0.88, top: 0.84, bot: -0.84 }, SHIFT = (SAFE.top + SAFE.bot) / 2, HALFY = (SAFE.top - SAFE.bot) / 2;
function setProj(fov) { camera.fov = fov; camera.aspect = W / H; camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] = -SHIFT; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
function basis(f, roll) { let up = new V3(0, 1, 0); if (Math.abs(f.y) > 0.995) up.set(0, 0, -1); const r = new V3().crossVectors(f, up).normalize(); const u = new V3().crossVectors(r, f).normalize(); if (roll) { r.applyAxisAngle(f, roll); u.applyAxisAngle(f, roll); } return { r, u }; }
const MIN_CAM_Y = 0.35;
function fit(box, opts = {}) {
  let o = { ...opts }, r;
  for (let i = 0; i < 40; i++) { r = fit0(box, o); if (r.pos.y >= MIN_CAM_Y || (o.pitch ?? 0.1) >= 0.02) break; o.pitch = (o.pitch ?? 0.1) * 0.88 + 0.004; }
  if (r.pos.y < MIN_CAM_Y) r.pos.y = MIN_CAM_Y;
  return r;
}
function fit0(box, { yaw = 0, pitch = 0.1, zoom = 1, fov = 35, roll = 0 } = {}) {
  const c = box.getCenter(new V3()); const dir = new V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); const f = dir.clone().negate(); const { r, u } = basis(f, roll);
  const cs = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) cs.push(new V3(x, y, z));
  const ty = Math.tan(fov * PI / 360), tx = ty * W / H;
  const ok = d => { const cp = c.clone().addScaledVector(dir, d); for (const p of cs) { const v = p.clone().sub(cp); const z = v.dot(f); if (z < 0.05) return false; if (Math.abs(v.dot(r) / (z * tx)) > SAFE.x || Math.abs(v.dot(u) / (z * ty)) > HALFY) return false; } return true; };
  let lo = 0.05, hi = 600; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; }
  return { pos: c.clone().addScaledVector(dir, hi * Math.max(1, zoom)), look: c, up: u, fov };
}
function cam(pos, look, fov = 40, roll = 0) { const p = new V3(...pos), l = new V3(...look); const { u } = basis(l.clone().sub(p).normalize(), roll); return { pos: p, look: l, up: u, fov }; }
function applyCam(c) { camera.position.copy(c.pos); camera.up.copy(c.up); camera.lookAt(c.look); setProj(c.fov); }
function proj(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }

function caption() { return; }
function vignette() { const g = octx, gr = g.createRadialGradient(W / 2, H * 0.5, H * 0.38, W / 2, H * 0.5, W * 0.66); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(28,22,52,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function speed() { return; }
function confetti() { return; }
function impact() { return; }
function flash(a, col = '255,250,235') { octx.fillStyle = `rgba(${col},${a})`; octx.fillRect(0, 0, W, H); }
function shakeLines() { return; }
function clockBlur() { return; }

function reset() {
  ACT.forEach(a => { scene.add(a.root); a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(1); a.pose && a.pose(); if (a.kind === 'human') { a.face({}); a.party.visible = false; } });
  PROPS.forEach(p => { scene.add(p); p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
  town.visible = false; clock.visible = false; rim.intensity = 0; setFog(null); mood('day');
}
