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
  g.save(); g.clearRect(0, 0, 512, 448); g.scale(2, 2);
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

// ---------- TRUE 3D ROUNDED theZia Ai CHARACTER BUILDER (legacy path) ----------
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

  const torso = new THREE.Group(); hips.add(torso);
  const torGeo = new THREE.CapsuleGeometry(0.37, 0.42, 8, 20);
  const body = CM(torGeo, shirt, TH * 1.15);
  body.scale.set(1.06, 0.94, 0.72); body.position.y = 0.47; torso.add(body);

  if (o.zipper) {
    const zTrim = CM(RB(0.085, 0.72, 0.04, 0.02), 0xffffff, 0.016); zTrim.position.set(0, 0.46, 0.258); torso.add(zTrim);
    const hem = CM(new THREE.CylinderGeometry(0.388, 0.372, 0.11, 20), 0xffffff, 0.022); hem.scale.set(1.05, 1, 0.72); hem.position.y = 0.18; torso.add(hem);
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
  const colRing = CM(new THREE.TorusGeometry(0.20, 0.048, 8, 20), 0xffffff, 0.018);
  colRing.rotation.x = PI / 2; colRing.position.set(0, 0.88, 0); torso.add(colRing);

  const scarfGroup = new THREE.Group(); scarfGroup.visible = !!o.scarf;
  {
    const scCol = o.scarf || 0x4ca6ef;
    const scRing = CM(new THREE.TorusGeometry(0.29, 0.095, 10, 22), scCol, 0.024);
    scRing.rotation.x = PI / 2; scRing.position.set(0, 0.89, 0.02); scarfGroup.add(scRing);
    const scTail = CM(RB(0.18, 0.40, 0.08, 0.03), shadeHex(scCol, -0.10), 0.020);
    scTail.position.set(0.16, 0.68, 0.29); scTail.rotation.z = -0.12; scarfGroup.add(scTail);
    torso.add(scarfGroup);
  }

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

  const head = new THREE.Group(); head.position.set(0, 0.94, 0); torso.add(head);
  const headGeo = SPH(0.50, 28);
  const hm = CM(headGeo, skin, 0.036);
  hm.scale.set(1.08, 0.95, 0.94); hm.position.y = 0.47; head.add(hm);

  const fcCanvas = document.createElement('canvas'); fcCanvas.width = fcCanvas.height = 512;
  const fcTex = new THREE.CanvasTexture(fcCanvas); fcTex.colorSpace = THREE.SRGBColorSpace; fcTex.anisotropy = 4;
  const faceGeo = new THREE.SphereGeometry(0.509, 24, 18, PI / 2 - 0.58, 1.16, PI * 0.22, PI * 0.56);
  const faceMesh = new THREE.Mesh(faceGeo, basic(0xffffff, { map: fcTex, transparent: true, depthWrite: false, side: THREE.FrontSide }));
  faceMesh.scale.set(1.08, 0.95, 0.94); faceMesh.position.y = 0.47; head.add(faceMesh);
  const setFace = (o2 = {}) => { drawFace(fcCanvas.getContext('2d'), o2, hex(skin), DEF_OUT); fcTex.needsUpdate = true; };
  setFace(o.faceDef || {});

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
      hips.position.y = 0.88 + (p.y ?? 0);
      legs.forEach((lg, i) => { lg.rotation.set(-PI / 2, 0, 0); knees[i].rotation.set(PI / 2, 0, 0); });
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

// ============================================================================
// LOOK KIT v3 — adult proportions, comic ink outfits, hand props (upright),
// sharper deadpan faces, sip gesture, stronger shadow contrast, camera moves.
//   const L = LOOK.init();   then L.actor / L.room / L.street / L.prop / L.film
// ============================================================================
const LOOK = (() => {
  const INK = '#22185c';
  const cl = x => Math.max(0, Math.min(1, x));
  const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * cl(k);
  const v3 = (x, y, z) => new V3(x, y, z);
  let stage, BG, FG, fg, key, hemi, back, gm, sunBG, sunFG, catcher, shadowsReady = false;
  function flagShadows() {
    const flag = (root, receive) => root.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) { o.castShadow = true; o.receiveShadow = receive; } });
    sets.forEach(g => flag(g, true)); props.forEach(g => flag(g, true)); actors.forEach(a => flag(a.root, false));
  }
  const actors = [], sets = [], props = [];

  const mats = {}, inks = {};
  function toonM(c, em = 0.05) {
    return mats[c + em] ??= new THREE.MeshToonMaterial({ color: c, gradientMap: gm, emissive: c, emissiveIntensity: em });
  }
  function inkM(th) {
    if (th === true) th = 0.02;
    if (!th) return null;
    th = Number(th);
    if (!Number.isFinite(th) || th <= 0) return null;
    if (inks[th]) return inks[th];
    const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`); };
    m.customProgramCacheKey = () => 'lk' + th;
    return inks[th] = m;
  }
  function part(p, geo, c, x = 0, y = 0, z = 0, th = 0.02, em) {
    const m = new THREE.Mesh(geo, toonM(c, em)); m.position.set(x, y, z);
    const im = inkM(th);
    if (im) m.add(new THREE.Mesh(geo, im));
    p.add(m); return m;
  }
  const ball = (p, r, c, x, y, z, th, em) => part(p, new THREE.SphereGeometry(r, r > 0.3 ? 56 : 24, r > 0.3 ? 40 : 18), c, x, y, z, th, em);
  const box = (p, w, h, d, c, x, y, z, th = 0.014, r = 0.05) => part(p, RB(w, h, d, r), c, x, y, z, th);
  const cyl = (p, rt, rb, h, c, x, y, z, th = 0.014) => part(p, new THREE.CylinderGeometry(rt, rb, h, 28), c, x, y, z, th);
  const torus = (p, r, t, c, x, y, z, th = 0.012) => part(p, new THREE.TorusGeometry(r, t, 12, 36), c, x, y, z, th);
  const card = (p, w, h, cw, ch, draw, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(cw, ch, draw), transparent: true }));
    m.position.set(x, y, z); p.add(m); return m;
  };
  function blobShadow(p, w, d) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: softShadowTex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0.55 }));
    m.rotation.x = -PI / 2; m.position.y = 0.015; p.add(m); return m;
  }

  // ---------- faces ----------
  const MOODS = {
    calm: [0.96, 2, -2, 'soft'], smug: [0.54, -2, 10, 'smirk'], side: [0.46, 12, 12, 'flat'], bored: [0.38, 6, 4, 'flat'],
    shock: [1.14, -24, -24, 'o'], nervous: [0.86, -20, -4, 'wavy'], happy: [0, -8, -8, 'smile'], grin: [0, -6, -6, 'grin'],
    angry: [0.68, 30, -14, 'frown'], sad: [0.62, -24, 14, 'frown'], think: [0.58, -16, 10, 'side'], sleepy: [0, 8, 8, 'flat'],
    grit: [0.42, 24, -10, 'grit'], sip: [0, -2, -2, 'soft'],
  };
  function drawFace2(g, mood, blink, look, lashes, talk, sweat = false, blush = true) {
    g.clearRect(0, 0, 512, 448); g.lineCap = g.lineJoin = 'round';
    const [open, bi, bo, mouth] = MOODS[mood] || MOODS.calm;
    const lid = blink ? 0 : open, smile = mood === 'happy' || mood === 'grin' || mood === 'sip';

    if (blush) {
      for (const s of [-1, 1]) {
        g.fillStyle = 'rgba(255,126,162,0.26)';
        g.beginPath(); g.ellipse(256 + s * 144, 266, 36, 16, 0, 0, 2 * PI); g.fill();
      }
    }

    for (const s of [-1, 1]) {
      const x = 256 + s * 96, y = 212;
      g.strokeStyle = g.fillStyle = INK;
      if (lid <= 0.05) {
        g.lineWidth = 18;
        g.beginPath();
        g.arc(x, smile ? y + 18 : y - 20, 42, smile ? PI * 1.18 : PI * 0.18, smile ? PI * 1.82 : PI * 0.82);
        g.stroke();
      } else {
        const top = y + 44 - 90 * Math.min(1, lid);
        g.save(); g.beginPath(); g.rect(x - 86, top, 172, 196); g.clip();
        g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 50, 48 * Math.max(1, lid), 0, 0, 2 * PI); g.fill(); g.lineWidth = 10; g.stroke();
        const r = mood === 'shock' ? 14 : 31, ix = x + look * 19;
        g.fillStyle = '#1b1348'; g.beginPath(); g.arc(ix, y + 6, r, 0, 2 * PI); g.fill();
        g.fillStyle = '#3f3296'; g.beginPath(); g.arc(ix, y + 8 + r * 0.34, r * 0.44, 0, PI); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ix - r * 0.34, y + 4 - r * 0.28, r * 0.27, 0, 2 * PI); g.fill();
        g.restore();
        if (lid < 1.05) { g.lineWidth = 20; g.beginPath(); g.moveTo(x - 58, top + 6); g.quadraticCurveTo(x, top - 4, x + 58, top + 6); g.stroke(); }
        if (lashes) { g.lineWidth = 12; g.beginPath(); g.moveTo(x + s * 50, top + 6); g.lineTo(x + s * 78, top - 16); g.stroke(); }
      }
      const bOff = mood === 'smug' && s > 0 ? -14 : 0;
      g.lineWidth = 24;
      g.beginPath();
      g.moveTo(x - s * 46, 126 + bi + bOff);
      g.quadraticCurveTo(x, 108 + (bi + bo) / 2 + bOff, x + s * 52, 126 + bo + bOff);
      g.stroke();
    }

    g.lineWidth = 14; g.strokeStyle = g.fillStyle = INK; g.beginPath();
    if (talk) { g.ellipse(256, 336, 26, 8 + talk * 11, 0, 0, 2 * PI); g.fill(); }
    else if (mouth === 'smirk') { g.moveTo(222, 336); g.quadraticCurveTo(276, 354, 310, 312); g.stroke(); }
    else if (mouth === 'flat') { g.moveTo(228, 336); g.lineTo(288, 332); g.stroke(); }
    else if (mouth === 'soft') { g.moveTo(230, 326); g.quadraticCurveTo(256, 344, 282, 326); g.stroke(); }
    else if (mouth === 'smile') { g.moveTo(208, 320); g.quadraticCurveTo(256, 370, 304, 320); g.stroke(); }
    else if (mouth === 'frown') { g.moveTo(222, 350); g.quadraticCurveTo(256, 320, 290, 350); g.stroke(); }
    else if (mouth === 'side') { g.moveTo(266, 334); g.quadraticCurveTo(290, 324, 310, 336); g.stroke(); }
    else if (mouth === 'o') { g.ellipse(256, 342, 22, 28, 0, 0, 2 * PI); g.fill(); }
    else if (mouth === 'wavy') { g.moveTo(200, 340); for (let i = 1; i <= 8; i++) g.lineTo(200 + i * 14, 340 + (i % 2 ? -10 : 8)); g.stroke(); }
    else if (mouth === 'grit') {
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(210, 316, 92, 42, 16); g.fill(); g.stroke();
      g.lineWidth = 7; g.beginPath(); g.moveTo(212, 337); g.lineTo(300, 337);
      for (const tx of [234, 256, 278]) { g.moveTo(tx, 318); g.lineTo(tx, 356); } g.stroke();
    } else {
      g.moveTo(198, 314); g.quadraticCurveTo(256, 404, 316, 314); g.closePath(); g.fill(); g.stroke();
    }

    if (sweat) {
      g.fillStyle = '#bce8ff'; g.strokeStyle = INK; g.lineWidth = 9;
      g.beginPath(); g.moveTo(418, 72); g.quadraticCurveTo(446, 128, 418, 146); g.quadraticCurveTo(390, 128, 418, 72); g.fill(); g.stroke();
    }
  }

  // ---------- smooth tapered limbs and larger fingered hands ----------
  const UP = v3(0, 1, 0);
  function limb(p, r0, r1, c, th = 0.024) {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), toonM(c)), im = inkM(th), o = im ? new THREE.Mesh(m.geometry, im) : null;
    if (o) m.add(o); p.add(m);
    let last = '';
    return (a, b, d) => {
      const id = [a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z].map(n => n.toFixed(3)).join();
      if (id === last) return; last = id;
      const curve = new THREE.QuadraticBezierCurve3(a, b.clone().multiplyScalar(2).sub(a.clone().add(d).multiplyScalar(0.5)), d);
      const g = new THREE.TubeGeometry(curve, 18, 1, 14), pos = g.attributes.position, q = v3(0, 0, 0);
      for (let i = 0; i <= 18; i++) {
        const cen = curve.getPointAt(i / 18), r = r0 + (r1 - r0) * (i / 18);
        for (let j = 0; j <= 14; j++) { const k = i * 15 + j; q.fromBufferAttribute(pos, k).sub(cen).multiplyScalar(r).add(cen); pos.setXYZ(k, q.x, q.y, q.z); }
      }
      m.geometry.dispose(); m.geometry = g; if (o) o.geometry = g;
    };
  }
  function handOf(p, side, cuff) {
    const h = new THREE.Group(); h.scale.setScalar(1.12); p.add(h);
    torus(h, 0.082, 0.028, cuff, 0, -0.01, 0, 0.014).rotation.x = PI / 2;
    ball(h, 0.112, '#ffffff', 0, 0.09, 0, 0.020).scale.set(1, 1.04, 0.64);
    const fingers = [-0.06, 0, 0.06].map(x => { const f = new THREE.Group(); f.position.set(x, 0.158, 0); h.add(f); part(f, new THREE.CapsuleGeometry(0.025, 0.065, 4, 10), '#ffffff', 0, 0.05, 0, 0.015); return f; });
    const th = new THREE.Group(); th.position.set(-side * 0.09, 0.06, 0.02); h.add(th); part(th, new THREE.CapsuleGeometry(0.029, 0.055, 4, 10), '#ffffff', 0, 0.045, 0, 0.015);
    h.shape = s => {
      fingers.forEach((f, i) => { const open = s === 'open' || (s === 'point' && i === (side > 0 ? 0 : 2)); f.rotation.set(open ? 0 : 2.3, 0, open ? (1 - i) * 0.17 : 0); });
      th.rotation.z = s === 'open' ? side * 0.9 : side * 0.3;
    };
    return h;
  }

  // ---------- gestures ----------
  const G = {
    rest: () => [[0.47, 1.44, 0.04], [0.46, 1.06, 0.12], 'open'],
    fist: () => [[0.58, 1.44, 0.12], [0.38, 1.24, 0.36], 'fist'],
    hips: () => [[0.70, 1.46, -0.02], [0.36, 1.18, 0.14], 'fist'],
    cross: () => [[0.50, 1.44, 0.24], [-0.14, 1.54, 0.38], 'fist'],
    wave: t => [[0.70, 1.88, 0.08], [0.78 + Math.sin(t * 9) * 0.16, 2.34, 0.20], 'open'],
    point: () => [[0.70, 1.76, 0.20], [1.08, 1.82, 0.42], 'point'],
    shrug: () => [[0.60, 1.52, 0.12], [0.84, 1.70, 0.32], 'open'],
    think: () => [[0.46, 1.48, 0.36], [0.16, 1.94, 0.60], 'point'],
    cheer: t => [[0.66, 2.12, 0.05], [0.80, 2.66 + Math.sin(t * 8) * 0.06, 0.15], 'open'],
    hold: () => [[0.50, 1.42, 0.30], [0.22, 1.48, 0.58], 'fist'],
    sip: t => [[0.46, 1.56, 0.34], [0.12, 2.18 + Math.sin(t * 2.2) * 0.025, 0.48], 'fist'],
    type: t => [[0.52, 1.44, 0.28], [0.24, 1.40 + Math.sin(t * 11) * 0.03, 0.68], 'open'],
    reach: () => [[0.44, 1.62, 0.48], [0.28, 1.64, 0.96], 'open'],
    talk: (t, s) => [[0.56, 1.46, 0.20], [0.48 + Math.sin(t * 4 + s) * 0.1, 1.56 + Math.sin(t * 5 + s * 2) * 0.14, 0.56], 'open'],
    startle: () => [[0.60, 1.78, 0.22], [0.56, 2.12, 0.48], 'open'],
  };

  // ---------- hair ----------
  function hairOn(head, style, c, c2) {
    if (style === 'none') return;
    if (style === 'old') { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ball(head, 0.14, c, s * 0.6, 0.18 - i * 0.1, -0.08 - i * 0.07, 0.016); return; }
    part(head, new THREE.SphereGeometry(0.665, 56, 24, 0, 2 * PI, 0, 1.12), c, 0, 0, 0, 0.026).rotation.x = -0.42;
    part(head, new THREE.SphereGeometry(0.662, 40, 24, PI, PI, 0.3, style === 'short' ? 1.35 : 1.95), c, 0, 0, 0, 0.026);
    if (style === 'short') return;
    for (const s of [-1, 1]) limb(head, 0.15, 0.06, c, 0.018)(v3(s * 0.5, 0.42, 0.02), v3(s * 0.7, 0.02, -0.02), v3(s * 0.56, style === 'long' ? -0.66 : -0.3, 0.04));
    if (style === 'long') part(head, new THREE.SphereGeometry(0.62, 32, 20), c, 0, -0.28, -0.22, 0.024).scale.set(1.05, 1.15, 0.62);
    if (style === 'pony') { torus(head, 0.13, 0.055, c2, 0, 0.42, -0.6); limb(head, 0.2, 0.04, c)(v3(0, 0.42, -0.64), v3(0, 0.2, -1.05), v3(0.1, -0.42, -0.86)); }
    if (style === 'bun') {
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.25 * Math.sqrt(i / 26); ball(head, 0.11, c, Math.cos(a) * r, 0.74 + (0.25 - r) * 0.7, -0.18 + Math.sin(a) * r, 0.014); }
      torus(head, 0.25, 0.065, c2, 0, 0.64, -0.17).rotation.x = PI / 2 - 0.25;
    }
  }

  // ---------- oversized pants and sneakers ----------
  function hemFolds(p, c) {
    const g = new THREE.Group(); p.add(g);
    [[0, 0.148, 0.046, 0], [0.085, 0.144, 0.04, 0.16], [0.17, 0.138, 0.03, -0.13]].forEach(([y, r, t, tip]) => { torus(g, r, t, c, 0, y, 0, 0.016).rotation.set(PI / 2 + tip, 0, 0); });
    return (end, knee) => { g.position.copy(end); g.quaternion.setFromUnitVectors(UP, knee.clone().sub(end).normalize()); };
  }
  const SOLE = [[-0.232, 0.06, 0.05, 0.1], [-0.21, 0.12, 0.022, 0.118], [-0.15, 0.148, 0.004, 0.125], [-0.05, 0.14, 0.004, 0.108], [0.06, 0.145, 0.006, 0.095], [0.16, 0.162, 0.006, 0.096], [0.24, 0.15, 0.018, 0.098], [0.295, 0.115, 0.038, 0.104], [0.325, 0.05, 0.066, 0.098]];
  const UPPER = [[-0.22, 0.06, 0.12, 0.23], [-0.2, 0.108, 0.09, 0.29], [-0.14, 0.134, 0.08, 0.315], [-0.06, 0.134, 0.075, 0.29], [0.02, 0.138, 0.065, 0.258], [0.1, 0.147, 0.062, 0.218], [0.18, 0.145, 0.065, 0.186], [0.25, 0.122, 0.072, 0.164], [0.296, 0.075, 0.08, 0.135], [0.312, 0.025, 0.09, 0.115]];
  function section(tab, z) {
    let i = 0; while (i < tab.length - 2 && z > tab[i + 1][0]) i++;
    const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(tab.length - 1, i + 2)], u = cl((z - p1[0]) / (p2[0] - p1[0]));
    return [1, 2, 3].map(k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u));
  }
  const ringPt = ([hw, y0, y1], a, pw = 0.8) => { const c = Math.cos(a), n = Math.sin(a), e = v => Math.sign(v) * Math.abs(v) ** pw; return [hw * e(c), (y0 + y1) / 2 + (y1 - y0) / 2 * e(n)]; };
  function loft(tab, za, zb, shape = q => q, NZ = 30, NA = 28, pw = 0.8) {
    const pos = [], idx = [];
    for (let i = 0; i <= NZ; i++) { const z = za + (zb - za) * i / NZ, q = shape(section(tab, z)); for (let j = 0; j < NA; j++) { const [x, y] = ringPt(q, j / NA * 2 * PI, pw); pos.push(x, y, z); } }
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA; idx.push(a, b, a + NA, b, b + NA, a + NA); }
    for (const [i, z, front] of [[0, za, false], [NZ, zb, true]]) {
      const q = shape(section(tab, z)), c = pos.length / 3; pos.push(0, (q[1] + q[2]) / 2, z);
      for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA; front ? idx.push(c, a, b) : idx.push(c, b, a); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function sneaker(p, side, main, trim) {
    const g = new THREE.Group(); p.add(g); g.rotation.y = side * 0.1;
    part(g, loft(SOLE, -0.232, 0.325), '#f6f4fa', 0, 0, 0, 0.018);
    part(g, loft(SOLE, 0.17, 0.33, ([w, a, b]) => [w * 1.035, a - 0.004, a + (b - a) * 0.46]), trim, 0, 0, 0, 0.006);
    part(g, loft(UPPER, -0.22, 0.312), main, 0, 0, 0, 0.018);
    for (const z of [0.015, 0.115]) part(g, loft(UPPER, z, z + 0.055, ([w, a, b]) => [w * 1.05, (a + b) / 2, b + 0.012], 6), '#f6f4fa', 0, 0, 0, 0.008);
    for (const s of [-1, 1]) for (const z of [-0.085, -0.04, 0.005]) {
      const pts = [0, 1, 2, 3].map(k => { const zz = z - 0.05 * k / 3, [x, y] = ringPt(section(UPPER, zz), -0.45 + k * 0.4); return v3(s * x * 1.035, y, zz); });
      part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.009, 6), '#f6f4fa', 0, 0, 0, 0);
    }
    torus(g, 0.1, 0.028, INK, 0, 0.305, -0.115, 0.006).rotation.x = PI / 2 + 0.2;
    return g;
  }

  // Main character — cohesive crimson + dark indigo + crisp off-white trim
  const mc = (o = {}) => actor({ top: '#e23b44', bottom: '#273a6e', outfit: 'hoodie', baggy: true, sneakers: '#e23b44', accent: '#f4f2f8', ...o });

  // ---------- actor ----------
  function actor(o = {}) {
    const {
      top = '#e23b44',
      bottom = '#273a6e',
      shoes = '#f4f2f8',
      outfit = 'hoodie',
      hair = 'none',
      hairColor = '#4a3228',
      tie = '#9d3d35',
      glasses = false,
      beard = false,
      lashes = false,
      baggy = false,
      sneakers = null
    } = o;
    const accent = o.accent ?? (outfit === 'hoodie' ? '#f4f2f8' : shadeHex(top, -0.22));
    const cuffCol = shadeHex(top, -0.20);
    const seamCol = shadeHex(top, -0.34);

    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
    root.add(body); FG.add(root); root.visible = false;
    const shade = blobShadow(root, 1.18, 0.78);

    const prof = [[0, 0.98], [0.29, 1.00], [0.33, 1.12], [0.27, 1.46], [0.34, 1.76], [0.25, 1.94], [0, 2.02]].map(([x, y]) => new THREE.Vector2(x, y));
    part(body, new THREE.LatheGeometry(prof, 36), top, 0, 0, 0, 0.026).scale.z = 0.72;

    const legs = [-1, 1].map(s => ({
      s,
      draw: limb(body, baggy ? 0.165 : 0.14, baggy ? 0.152 : 0.082, bottom, 0.024),
      shoe: sneakers ? sneaker(body, s, sneakers, accent) : ball(body, 0.15, shoes, s * 0.18, 0.1, 0.07, 0.018),
      folds: baggy ? hemFolds(body, bottom) : null
    }));
    if (!sneakers) legs.forEach(l => l.shoe.scale.set(0.95, 0.66, 1.4));

    if (outfit === 'hoodie') {
      box(body, 0.018, 0.78, 0.018, seamCol, 0, 1.50, 0.256, 0, 0.004);
      box(body, 0.44, 0.22, 0.04, INK, 0, 1.22, 0.242, 0, 0.028);
      box(body, 0.41, 0.19, 0.045, shadeHex(top, -0.05), 0, 1.22, 0.248, 0, 0.024);
      for (const s of [-1, 1]) {
        const cord = new THREE.QuadraticBezierCurve3(
          v3(s * 0.08, 1.90, 0.21),
          v3(s * 0.12, 1.72, 0.31),
          v3(s * 0.085, 1.54, 0.285)
        );
        part(body, new THREE.TubeGeometry(cord, 14, 0.014, 8), accent, 0, 0, 0, 0.005);
        ball(body, 0.024, INK, s * 0.085, 1.535, 0.285, 0);
      }
      torus(body, 0.26, 0.105, shadeHex(top, -0.06), 0, 1.94, -0.10, 0.024).rotation.x = PI / 2 - 0.35;
      torus(body, 0.31, 0.042, cuffCol, 0, 1.04, 0, 0.018).rotation.x = PI / 2;
    } else {
      torus(body, 0.18, 0.042, '#f4f2f8', 0, 1.94, 0.02, 0.014).rotation.x = PI / 2;
      if (outfit === 'cardigan' || outfit === 'suit') {
        box(body, 0.016, 0.80, 0.016, seamCol, 0, 1.48, 0.252, 0, 0.004);
        [1.74, 1.58, 1.42, 1.26].forEach(y => ball(body, 0.026, accent, 0, y, y > 1.62 ? 0.26 : 0.245, 0.008));
      }
      if (outfit === 'suit') box(body, 0.085, 0.46, 0.03, o.tie ?? tie, 0, 1.62, 0.265, 0.008, 0.014);
      if (outfit === 'apron') {
        box(body, 0.45, 0.72, 0.05, '#f4efe6', 0, 1.32, 0.252, 0.012, 0.02);
        box(body, 0.24, 0.15, 0.03, INK, 0, 1.22, 0.278, 0, 0.016);
        box(body, 0.215, 0.125, 0.034, accent, 0, 1.22, 0.282, 0, 0.014);
      }
      if (outfit === 'dress') cyl(body, 0.29, 0.50, 0.54, top, 0, 0.96, 0, 0.024).scale.z = 0.8;
      if (outfit === 'tee') torus(body, 0.29, 0.03, cuffCol, 0, 1.46, 0, 0.008).scale.set(1, 0.76, 1);
    }

    head.position.set(0, 2.52, 0);
    head.scale.setScalar(0.84);
    body.add(head);
    ball(head, 0.63, '#faf8ff', 0, 0, 0, 0.036, 0.08);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 448;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.635, 56, 40, PI / 2 - 1.05, 2.1, PI / 2 - 0.86, 1.84), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })));
    hairOn(head, hair, hairColor, tie);
    if (beard) for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.2; ball(head, 0.13, hairColor, Math.sin(a) * 0.46, -0.52 - Math.cos(a) * 0.08, Math.cos(a) * 0.4, 0.014); }
    if (glasses) { for (const s of [-1, 1]) torus(head, 0.17, 0.022, INK, s * 0.23, 0.02, 0.645, 0).scale.set(1, 0.9, 1); box(head, 0.12, 0.025, 0.02, INK, 0, 0.04, 0.66, 0); }

    const arms = [-1, 1].map(s => ({ s, draw: limb(body, 0.118, 0.076, top, 0.024), hand: handOf(body, s, cuffCol) }));
    let faceKey = '';

    const a = {
      root, body, head,
      hands: { left: arms[0].hand, right: arms[1].hand },
      put(x, z, ry = 0, s = 1) { root.visible = true; root.position.set(x, 0, z); root.rotation.set(0, ry, 0); root.scale.setScalar(s); return a; },
      stance({ walk = null, sit = false, seat = 0.62, lean = 0 } = {}) {
        const s0 = root.scale.y, drop = sit ? seat / s0 - 1.02 : (walk === null ? 0 : Math.abs(Math.cos(walk * 4)) * 0.05);
        body.position.y = drop; body.rotation.x = lean; shade.scale.set(1, sit ? 1.45 : 1, 1);
        legs.forEach(l => {
          const x = l.s * (baggy ? 0.175 : 0.155); let knee, foot;
          if (sit) {
            const floor = -drop;
            knee = v3(x * 1.08, 1.09, 0.52);
            foot = v3(x * 1.12, floor + 0.14, 0.54);
          } else if (walk !== null) {
            const p = walk * 4 + (l.s > 0 ? PI : 0), z = Math.sin(p) * 0.36, lift = Math.max(0, Math.cos(p)) * 0.16;
            foot = v3(x * 1.12, 0.14 + lift - drop, z);
            knee = v3(x * 1.08, 0.60 + lift * 0.5 - drop, z * 0.5 + 0.07);
          } else {
            foot = v3(x * 1.12, 0.14, 0);
            knee = v3(x * 1.08, 0.60, 0.03);
          }
          let hip = v3(x, 1.08, 0), end = foot;
          if (baggy) {
            if (sit) { hip.y += 0.04; knee.y += 0.04; }
            end = v3(foot.x, foot.y + 0.17, foot.z);
          }
          l.draw(hip, knee, end);
          if (l.folds) l.folds(end, knee);
          if (sneakers) l.shoe.position.set(foot.x, foot.y - 0.14, foot.z + 0.07);
          else l.shoe.position.set(foot.x, foot.y - 0.05, foot.z + 0.07);
        });
        return a;
      },
      gesture(t, left = 'rest', right = left, swing = null) {
        arms.forEach(m => {
          const name = m.s < 0 ? left : right;
          let [e, h, shape] = (G[name] || G.rest)(t, m.s);
          if (swing !== null && name === 'rest') { const z = Math.sin(swing * 4 + (m.s > 0 ? 0 : PI)) * 0.3; e = [0.46, 1.44, z * 0.5]; h = [0.45, 1.08, z]; }
          const E = v3(m.s * e[0], e[1], e[2]), H2 = v3(m.s * h[0], h[1], h[2]);
          m.draw(v3(m.s * 0.30, 1.84, 0), E, H2);
          m.hand.position.copy(H2);
          m.hand.quaternion.setFromUnitVectors(UP, H2.clone().sub(E).normalize());
          m.hand.shape(shape);
        });
        return a;
      },
      // attach any prop to left/right hand; use upright: true for cups, glasses, mugs, bottles
      holdProp(p, side = 'right', { x = 0, y = 0.12, z = 0.08, rx = 0, ry = 0, rz = 0, s = 1, upright = false } = {}) {
        const h = side === 'left' ? arms[0].hand : arms[1].hand;
        if (upright) {
          FG.add(p);
          p.visible = true;
          root.updateMatrixWorld(true);
          const palmPos = h.localToWorld(v3(0, 0.09, 0));
          const off = v3(x, y, z).applyAxisAngle(UP, root.rotation.y);
          p.position.copy(palmPos).add(off);
          p.rotation.set(rx, root.rotation.y + ry, rz);
          p.scale.setScalar(s * root.scale.y);
        } else {
          h.add(p);
          p.visible = true;
          p.position.set(x, y, z);
          p.rotation.set(rx, ry, rz);
          p.scale.setScalar(s);
        }
        return a;
      },
      face(mood, t, { look = 0, talk = false, tilt = 0, turn = 0, sweat = false, blush = true } = {}) {
        const blink = ((t + root.position.x) % 2.9 + 2.9) % 2.9 < 0.11 && mood !== 'shock';
        const mouth = talk ? 1 + (Math.floor(t * 11) % 2) : 0;
        const k = [mood, blink, look, mouth, sweat, blush].join();
        if (k !== faceKey) {
          faceKey = k;
          drawFace2(cv.getContext('2d'), mood, blink, look, lashes, mouth, sweat, blush);
          tx.needsUpdate = true;
        }
        head.rotation.set(Math.sin(t * 1.3) * 0.02, turn, tilt);
        return a;
      },
      walkTo(t, p0, p1, ta, tb, endRy = 0, s = 1) {
        const q = cl((t - ta) / (tb - ta)), dx = p1[0] - p0[0], dz = p1[1] - p0[1], moving = t > ta && q < 1;
        a.put(mix(p0[0], p1[0], q), mix(p0[1], p1[1], q), q >= 1 ? endRy : Math.atan2(dx, dz), s);
        const phase = moving ? q * Math.hypot(dx, dz) / s : null;
        return a.stance({ walk: phase }).gesture(t, 'rest', 'rest', phase);
      },
    };
    actors.push(a);
    a.put(0, 0).stance().gesture(0).face('calm', 0); root.visible = false;
    return a;
  }

  function crowd(n) {
    const tops = ['#4c6f9c', '#3c806c', '#6c5a88', '#b86448', '#8c3d4f', '#5a687c', '#3c7a88', '#6e7a64'];
    const hairs = ['short', 'long', 'bun', 'pony', 'none', 'short'], cols = ['#2f242c', '#4a3228', '#8c5a38', '#222234'], fits = ['tee', 'cardigan', 'hoodie', 'suit', 'dress', 'apron'];
    return Array.from({ length: n }, (_, i) => actor({ top: tops[i % tops.length], bottom: '#2b3248', outfit: fits[(i * 5 + 1) % fits.length], hair: hairs[(i * 7 + 2) % hairs.length], hairColor: cols[(i * 3) % cols.length], glasses: i % 5 === 2, lashes: i % 2 === 1 }));
  }

  // ---------- furniture and props ----------
  function prop(build, shadowW = 0) {
    const g = new THREE.Group(); FG.add(g); g.visible = false; build(g);
    if (shadowW) blobShadow(g, shadowW, shadowW * 0.6);
    g.at = (x, z, ry = 0, y = 0, s = 1) => { if (g.parent !== FG) FG.add(g); g.visible = true; g.position.set(x, y, z); g.rotation.set(0, ry, 0); g.scale.setScalar(s); return g; };
    props.push(g); return g;
  }
  const P = {
    chair: (c = '#b84c5c') => prop(g => { box(g, 0.8, 0.12, 0.72, c, 0, 0.56, 0); box(g, 0.8, 0.82, 0.1, c, 0, 1.06, -0.37); for (const x of [-0.33, 0.33]) for (const z of [-0.28, 0.28]) cyl(g, 0.04, 0.035, 0.52, '#6a3c2c', x, 0.26, z); }, 1.0),
    table: (c = '#9c623c', w = 2.2) => prop(g => { box(g, w, 0.1, 1.0, c, 0, 0.97, 0); for (const x of [-w / 2 + 0.14, w / 2 - 0.14]) for (const z of [-0.36, 0.36]) cyl(g, 0.055, 0.045, 0.94, '#6a3c24', x, 0.47, z); }, w),
    counter: (c = '#307c8c', w = 3.6) => prop(g => { box(g, w, 1.2, 0.9, c, 0, 0.6, 0); box(g, w + 0.2, 0.12, 1.05, '#efe2d0', 0, 1.26, 0); for (let i = 0; i < 4; i++) box(g, w / 4 - 0.2, 0.72, 0.04, '#f6f4f0', -w / 2 + (i + 0.5) * w / 4, 0.6, 0.46); }, w),
    bench: (c = '#9c623c') => prop(g => { box(g, 2.6, 0.12, 0.7, c, 0, 0.56, 0); box(g, 2.6, 0.56, 0.1, c, 0, 1.1, -0.34); for (const x of [-1.1, 1.1]) box(g, 0.14, 0.52, 0.6, '#342c54', x, 0.26, 0); }, 2.8),
    plate: () => prop(g => { cyl(g, 0.3, 0.24, 0.05, '#f6f4f0', 0, 0.02, 0); }),
    sandwich: () => prop(g => { box(g, 0.34, 0.07, 0.3, '#e0ac68', 0, 0.035, 0); box(g, 0.37, 0.035, 0.33, '#4cbc5c', 0, 0.088, 0, 0.008, 0.014); box(g, 0.35, 0.035, 0.31, '#e8486c', 0, 0.122, 0, 0.008, 0.014); box(g, 0.34, 0.07, 0.3, '#f0c888', 0, 0.172, 0); }),
    cup: (c = '#e8e2d8') => prop(g => { cyl(g, 0.125, 0.10, 0.23, c, 0, 0.115, 0, 0.016); torus(g, 0.068, 0.022, c, 0.14, 0.12, 0, 0.012); cyl(g, 0.105, 0.105, 0.02, '#4a2e20', 0, 0.22, 0, 0); }),
    coin: () => prop(g => { cyl(g, 0.17, 0.17, 0.05, '#ffc83c', 0, 0, 0).rotation.x = PI / 2; torus(g, 0.11, 0.016, '#e89420', 0, 0, 0.03, 0); }),
    lamp: () => prop(g => { cyl(g, 0.06, 0.08, 3.2, '#342c54', 0, 1.6, 0); ball(g, 0.2, '#fff4b0', 0, 3.3, 0, 0.016, 0.9); }, 0.6),
    plant: () => prop(g => { cyl(g, 0.26, 0.19, 0.42, '#c8684c', 0, 0.21, 0); cyl(g, 0.05, 0.06, 0.3, '#7a4a30', 0, 0.48, 0); ball(g, 0.27, '#2ca86c', 0, 0.58, 0, 0.012); for (let i = 0; i < 9; i++) ball(g, 0.19, i % 2 ? '#2ca86c' : '#4cc87c', (hash(i) - 0.5) * 0.5, 0.52 + hash(i + 3) * 0.42, (hash(i + 5) - 0.5) * 0.4, 0.012); }, 0.9),
  };

  // ---------- sets ----------
  function newSet() { const g = new THREE.Group(); BG.add(g); g.visible = false; sets.push(g); return g; }
  function room({ wall = ['#ffc45c', '#ff9a4c'], stripe = true, floor = ['#c87444', '#b9653a'], window: win = true, shelves = true, counterBack = false } = {}) {
    const g = newSet();
    card(g, 20, 8, 1280, 512, c => {
      const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, wall[0]); gr.addColorStop(1, wall[1]); c.fillStyle = gr; c.fillRect(0, 0, 1280, 512);
      if (stripe) { c.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 0; x < 1280; x += 64) c.fillRect(x, 0, 24, 512); }
      const sh = c.createLinearGradient(0, 400, 0, 512); sh.addColorStop(0, 'rgba(70,20,90,0)'); sh.addColorStop(1, 'rgba(70,20,90,.3)'); c.fillStyle = sh; c.fillRect(0, 400, 1280, 112);
    }, 0, 4, -3.4);
    card(g, 20, 14, 1024, 716, c => { for (let i = 0; i < 16; i++) { c.fillStyle = floor[i % 2]; c.fillRect(i * 64, 0, 64, 716); c.fillStyle = 'rgba(60,20,40,.25)'; c.fillRect(i * 64, 0, 3, 716); c.fillRect(i * 64, (i * 137) % 716, 64, 4); } }, 0, 0, 3.6).rotation.x = -PI / 2;
    box(g, 20, 0.24, 0.12, '#ffffff', 0, 0.12, -3.34);
    if (win) {
      card(g, 2.8, 2.1, 560, 420, c => {
        c.fillStyle = '#fff'; c.fillRect(0, 0, 560, 420); const gr = c.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, '#5ab8ff'); gr.addColorStop(1, '#d8f4ff'); c.fillStyle = gr; c.fillRect(22, 22, 516, 376);
        c.fillStyle = '#fff'; [[140, 110], [380, 80]].forEach(([x, y]) => { for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + i * 32, y - (i % 2) * 14, 30, 0, 2 * PI); c.fill(); } });
        c.fillStyle = '#4cbc7c'; c.beginPath(); c.arc(150, 520, 210, 0, 2 * PI); c.arc(440, 540, 220, 0, 2 * PI); c.fill();
        c.fillStyle = '#fff'; c.fillRect(270, 0, 20, 420); c.fillRect(0, 200, 560, 18);
      }, 2.6, 3.1, -3.3);
      for (const x of [1.0, 4.2]) for (let i = 0; i < 4; i++) cyl(g, 0.09, 0.14, 2.6, '#e8486c', x + (i - 1.5) * 0.13, 3.05, -3.16 + (i % 2) * 0.07, 0.012);
      box(g, 3.9, 0.1, 0.12, '#8a4a2c', 2.6, 4.4, -3.14);
    }
    if (shelves) for (const [sx, sy] of [[-3.6, 2.5], [-3.6, 3.5], [-6.3, 3.0]]) {
      box(g, 2.3, 0.1, 0.42, '#8a4a2c', sx, sy, -3.14);
      for (let i = 0; i < 8; i++) { const h = 0.3 + hash(sx + sy * 3 + i) * 0.34; box(g, 0.19, h, 0.3, ['#e8486c', '#3c8ce8', '#4cbc7c', '#ffd23c', '#a86ce0'][(i + Math.round(sy)) % 5], sx - 0.9 + i * 0.25, sy + 0.05 + h / 2, -3.14, 0.01); }
    }
    card(g, 1.0, 1.25, 200, 250, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 200, 250); c.fillStyle = '#a86ce0'; c.fillRect(14, 14, 172, 222); c.fillStyle = '#ffd23c'; c.beginPath(); c.arc(100, 96, 46, 0, 2 * PI); c.fill(); c.fillStyle = '#2ca86c'; c.beginPath(); c.moveTo(14, 236); c.lineTo(100, 130); c.lineTo(186, 236); c.fill(); }, -0.9, 3.3, -3.3);
    if (counterBack) box(g, 6, 1.2, 0.6, '#30a8b8', -2.5, 0.6, -3.0);
    return g;
  }
  function street({ sky = ['#4cb4ff', '#d8f4ff'] } = {}) {
    const g = newSet();
    card(g, 90, 36, 1280, 512, c => {
      const gr = c.createLinearGradient(0, 0, 0, 440); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, 1280, 512);
      c.fillStyle = '#fff'; for (let n = 0; n < 9; n++) { const x = hash(n) * 1280, y = 60 + hash(n + 9) * 190; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + i * 26, y - (i % 2) * 13, 24, 0, 2 * PI); c.fill(); } }
      c.fillStyle = '#6cd08c'; for (let n = 0; n < 8; n++) { c.beginPath(); c.arc(n * 190, 560, 150 + (n % 3) * 20, 0, 2 * PI); c.fill(); }
    }, 0, 11, -22);
    const ground = (w, d, c, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ color: c, gradientMap: gm })); m.rotation.x = -PI / 2; m.position.set(0, y, z); g.add(m); };
    ground(90, 40, '#58c070', -0.03, -4); ground(90, 7, '#6c70a8', -0.01, 1.5); ground(90, 3, '#e8d8c8', 0, -3.5);
    for (let x = -30; x < 30; x += 2.4) box(g, 1.1, 0.02, 0.14, '#ffffff', x, 0.0, 1.6, 0);
    for (let x = -30; x < 30; x += 1.5) box(g, 0.04, 0.012, 3, '#c8b4a8', x, 0.005, -3.5, 0);
    const walls = ['#ff8a6c', '#ffd25c', '#6cc4e8', '#b890f0', '#8cdc9c'];
    for (let i = 0; i < 11; i++) {
      const x = -25 + i * 5, h = 3 + hash(i) * 1.8, z = -7.6;
      box(g, 4.2, h, 2.4, walls[i % 5], x, h / 2, z, 0.03);
      const roof = cyl(g, 0.02, 3.3, 1.5, '#8a3c58', x, h + 0.72, z, 0.03); roof.rotation.y = PI / 4; roof.scale.z = 0.66;
      box(g, 0.9, 1.6, 0.08, '#5a3478', x - 0.9, 0.8, z + 1.23, 0.02);
      for (const [dx, dy] of [[0.9, 1.25], [0.9, 2.55], [-0.9, 2.55]]) if (dy < h - 0.3) { box(g, 1.0, 0.85, 0.08, '#ffffff', x + dx, dy, z + 1.22, 0.02); box(g, 0.82, 0.67, 0.06, '#4c6cd8', x + dx, dy, z + 1.26, 0); box(g, 0.06, 0.67, 0.05, '#ffffff', x + dx, dy, z + 1.3, 0); }
      if (i % 2) { cyl(g, 0.14, 0.2, 1.4, '#8a5a3c', x + 2.5, 0.7, -5.4, 0.02); for (const [a, b, r] of [[0, 1.9, 0.75], [-0.5, 1.5, 0.52], [0.5, 1.55, 0.55]]) ball(g, r, '#2cac6c', x + 2.5 + a, b, -5.4, 0.03); }
    }
    return g;
  }

  // ---------- sunlit town, leafy trees ----------
  const rnd = (i, k = 0) => hash(i * 7.31 + k * 3.17);
  function leafTree(p, x, z, s = 1, seed = 1) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); p.add(t);
    const bark = '#8a5638';
    limb(t, 0.24, 0.13, bark, 0.022)(v3(0, 0, 0), v3(-0.06, 0.9, 0), v3(0.04, 1.9, 0));
    for (const [bx, by] of [[-0.7, 2.5], [0.75, 2.4], [0.1, 3.0]]) limb(t, 0.11, 0.05, bark, 0.016)(v3(0.02, 1.6, 0), v3(bx * 0.4, 2.1, 0), v3(bx, by, 0));
    const crown = new THREE.Group(); crown.position.y = 1.9; t.add(crown);
    const clumps = [[-0.75, 0.65, 0, 0.6], [0.78, 0.55, 0.05, 0.62], [0, 1.25, -0.05, 0.72], [-0.35, 0.6, 0.35, 0.52], [0.35, 0.8, 0.35, 0.55], [0.05, 0.5, -0.4, 0.6]];
    const shades = ['#2f9c60', '#52bf68', '#93da70'], lg = new THREE.SphereGeometry(0.15, 8, 6), dummy = new THREE.Object3D();
    const leaves = shades.map(c => { const m = new THREE.InstancedMesh(lg, toonM(c, 0.12), 450); crown.add(m); return m; });
    const n = [0, 0, 0];
    clumps.forEach(([cx, cy, cz, r], j) => {
      ball(crown, r * 0.82, '#2f9c60', cx, cy, cz, 0.035);
      for (let i = 0; i < 75; i++) {
        const u = rnd(i + seed * 101 + j * 13, 1) * 2 - 1, a = rnd(i + seed * 57 + j * 29, 2) * 2 * PI, q = Math.sqrt(1 - u * u);
        const k = u > 0.35 ? 2 : u > -0.3 ? 1 : 0;
        dummy.position.set(cx + q * Math.cos(a) * r, cy + u * r, cz + q * Math.sin(a) * r);
        dummy.rotation.set(rnd(i, 3) * 1.2 - 0.6, a, rnd(i, 4) * 1.2 - 0.6); dummy.scale.set(1, 0.45, 0.75); dummy.updateMatrix();
        leaves[k].setMatrixAt(n[k]++, dummy.matrix);
      }
    });
    leaves.forEach((m, k) => { m.count = n[k]; });
    return q => { crown.rotation.z = Math.sin(q * 1.4 + seed) * 0.025; crown.rotation.x = Math.sin(q * 1.1 + seed * 2) * 0.015; };
  }

  function windowAt(g, x, y, z, shut, flowers) {
    box(g, 0.92, 1.0, 0.1, '#fff8ec', x, y, z);
    box(g, 0.72, 0.8, 0.06, '#4f78d8', x, y, z + 0.045, 0);
    box(g, 0.2, 0.62, 0.01, '#8fc0ff', x - 0.18, y + 0.04, z + 0.08, 0);
    box(g, 0.05, 0.8, 0.03, '#fff8ec', x, y, z + 0.095, 0); box(g, 0.72, 0.05, 0.03, '#fff8ec', x, y + 0.12, z + 0.095, 0);
    box(g, 1.08, 0.1, 0.24, '#e8d4c0', x, y - 0.55, z + 0.08);
    if (shut) for (const s of [-1, 1]) { box(g, 0.34, 0.96, 0.07, shut, x + s * 0.65, y, z + 0.02); for (let i = 0; i < 5; i++) box(g, 0.26, 0.035, 0.02, '#ffffff', x + s * 0.65, y - 0.32 + i * 0.16, z + 0.065, 0); }
    if (flowers) { box(g, 0.9, 0.16, 0.2, '#b8603c', x, y - 0.7, z + 0.14); for (let i = 0; i < 7; i++) ball(g, 0.085, ['#ff5c78', '#ffd23c', '#52bf68'][i % 3], x - 0.36 + i * 0.12, y - 0.58, z + 0.16, 0.008); }
  }

  function house(g, i, x, z, w, h) {
    const walls = ['#ff9274', '#ffd466', '#74c8e8', '#c29cf0', '#96dca0', '#ffb0bc'];
    const col = walls[i % walls.length], roofC = ['#a8405c', '#5a58a8', '#c8603c'][i % 3], d = 2.4, f = z + d / 2;
    box(g, w, h, d, col, x, h / 2, z, 0.03);
    box(g, w + 0.08, 0.34, d + 0.08, '#8c6c90', x, 0.17, z);
    card(g, w, h, 256, 256, c => {
      const sh = c.createLinearGradient(0, 0, 0, 70); sh.addColorStop(0, 'rgba(70,30,100,.32)'); sh.addColorStop(1, 'rgba(70,30,100,0)'); c.fillStyle = sh; c.fillRect(0, 0, 256, 70);
      c.fillStyle = 'rgba(80,30,80,.13)';
      for (let y = 14, r = 0; y < 256; y += 14, r++) { c.fillRect(0, y, 256, 2); if (i % 2) for (let q = (r % 2) * 18; q < 256; q += 36) c.fillRect(q, y - 14, 2, 14); }
    }, x, h / 2, f + 0.006);
    const kind = i % 3;
    if (kind === 0) {
      const rise = 1.35, half = w / 2 + 0.22, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
      const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rise - 0.12); tri.closePath();
      part(g, new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), col, x, h, z - d / 2, 0);
      for (const s of [-1, 1]) box(g, len, 0.18, d + 0.4, roofC, x + s * half / 2, h + rise / 2, z, 0.028).rotation.z = -s * ang;
      cyl(g, 0.24, 0.24, 0.08, '#fff8ec', x, h + 0.5, f + 0.02).rotation.x = PI / 2;
    } else if (kind === 1) {
      const r = cyl(g, w * 0.22, w * 0.74, 1.2, roofC, x, h + 0.6, z, 0.03); r.rotation.y = PI / 4; r.scale.z = 0.62;
      box(g, 0.42, 0.9, 0.42, '#c87058', x + w * 0.24, h + 1.05, z, 0.022); box(g, 0.54, 0.12, 0.54, '#8a3c58', x + w * 0.24, h + 1.54, z);
    } else {
      box(g, w + 0.3, 0.22, d + 0.3, '#fff0dc', x, h + 0.11, z, 0.025);
      box(g, w - 0.3, 0.34, d - 0.3, col, x, h + 0.39, z, 0.022);
      box(g, 0.9, 0.55, 0.8, '#a8a4c8', x - w * 0.2, h + 0.82, z - 0.3, 0.022);
    }
    const shut = [null, '#3c8c94', '#e8486c', null, '#5a58a8'][i % 5];
    for (let y = 2.75, row = 0; y < h - 0.45; y += 1.5, row++) {
      for (const dx of [-w * 0.24, w * 0.24]) windowAt(g, x + dx, y, f + 0.03, w > 4 ? shut : null, (i + row) % 3 === 0);
      if (i % 4 === 2 && row === 0) {
        box(g, w * 0.86, 0.1, 0.6, '#e8d4c0', x, y - 0.66, f + 0.3);
        for (let k = 0; k <= 12; k++) box(g, 0.045, 0.52, 0.045, '#3c3468', x - w * 0.41 + k * w * 0.82 / 12, y - 0.35, f + 0.56, 0);
        box(g, w * 0.86, 0.07, 0.08, '#3c3468', x, y - 0.08, f + 0.56);
      }
    }
    const dx = i % 2 ? w * 0.27 : -w * 0.27;
    box(g, 1.04, 1.72, 0.1, '#fff0dc', x + dx, 0.86, f + 0.02);
    box(g, 0.82, 1.56, 0.08, ['#5a3478', '#2c7884', '#b8485c'][i % 3], x + dx, 0.8, f + 0.07);
    ball(g, 0.055, '#ffd23c', x + dx + 0.24, 0.82, f + 0.14, 0.008);
    box(g, 1.3, 0.14, 0.45, '#b8b0c8', x + dx, 0.07, f + 0.25);
    if (i % 2 === 0) {
      box(g, w * 0.42, 1.2, 0.1, '#fff8ec', x + w * 0.22, 0.98, f + 0.02); box(g, w * 0.42 - 0.18, 1.02, 0.06, '#4f78d8', x + w * 0.22, 0.98, f + 0.07, 0);
      for (let k = 0; k < 7; k++) { const aw = w * 0.48 / 7; box(g, aw, 0.08, 0.72, k % 2 ? '#ffffff' : roofC, x + w * 0.22 - w * 0.24 + (k + 0.5) * aw, 1.78, f + 0.34, 0.008).rotation.x = 0.42; }
    } else windowAt(g, x - dx * 0.8, 1.15, f + 0.03, shut, true);
  }

  function paving(w, d, rx, rz, draw) { const t = canvasTex(256, 256, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, rz); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map: t, gradientMap: gm })); m.rotation.x = -PI / 2; return m; }
  const speckle = (c, base, a, b) => { c.fillStyle = base; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(rnd(i, 1) * 256, rnd(i, 2) * 256, 3, 3); } };

  function town({ sky = ['#3fa6ff', '#ffe9c8'] } = {}) {
    const g = newSet(); const ticks = [];
    card(g, 150, 60, 1500, 600, c => {
      const gr = c.createLinearGradient(0, 0, 0, 430); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, 1500, 600);
      c.fillStyle = '#fff'; for (let n = 0; n < 14; n++) { const x = rnd(n, 1) * 1500, y = 130 + rnd(n, 2) * 190; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + i * 19, y - (i % 2) * 11 - (i === 2 ? 9 : 0), 17, 0, 2 * PI); c.fill(); } }
    }, 0, 16, -26);
    const lay = (m, y, z) => { m.position.set(0, y, z); g.add(m); };
    lay(paving(150, 44, 60, 18, c => speckle(c, '#66bd6c', '#57ab62', '#7bcf74')), -0.04, -5);
    lay(paving(150, 7, 50, 2.4, c => speckle(c, '#726f9e', '#66628e', '#817eac')), -0.01, 1.5);
    lay(paving(150, 3.6, 100, 2.4, c => { speckle(c, '#ead6c4', '#dcc6b4', '#f4e4d4'); c.strokeStyle = '#b89c94'; c.lineWidth = 7; c.strokeRect(0, 0, 256, 256); c.beginPath(); c.moveTo(0, 128); c.lineTo(256, 128); c.moveTo(128, 0); c.lineTo(128, 128); c.moveTo(64, 128); c.lineTo(64, 256); c.stroke(); }), 0, -3.8);
    box(g, 80, 0.12, 0.22, '#f4e8dc', 0, 0.04, -1.95, 0.012);
    for (let x = -36; x < 36; x += 2.4) box(g, 1.1, 0.02, 0.13, '#fff6e0', x, 0.0, 1.6, 0);
    const haze = ['#b8cdf0', '#cdc4ee', '#e8c8d8', '#bcdce4'];
    for (let i = 0; i < 20; i++) {
      const x = -38 + i * 4 + rnd(i, 5), h = 5 + rnd(i, 6) * 3.6;
      box(g, 3.4, h, 1.2, haze[i % 4], x, h / 2, -15, 0);
      box(g, 3.6, 0.2, 1.4, '#9c98cc', x, h + 0.1, -15, 0);
      for (let y = 1.2; y < h - 0.5; y += 1.1) for (const dx of [-0.9, 0, 0.9]) box(g, 0.45, 0.6, 0.02, '#8fa8e0', x + dx, y, -14.39, 0);
    }
    let x = -27;
    for (let i = 0; i < 12; i++) { const w = 3.7 + rnd(i, 7) * 1.1, h = 3.3 + rnd(i, 8) * 2.1; house(g, i, x + w / 2, -7.8 - (i % 3) * 0.25, w, h); x += w + 0.35; }
    for (const [tx, s, seed] of [[-10.5, 1, 3], [-2.8, 0.82, 5], [6.4, 1.05, 8], [14, 0.95, 11]]) { ticks.push(leafTree(g, tx, -5.0, s, seed)); box(g, 1.2, 0.08, 1.0, '#8c6450', tx, 0.03, -5.0, 0.01); }
    for (let i = 0; i < 26; i++) { const bx = -26 + i * 2.1; if (i % 3) for (let k = 0; k < 3; k++) ball(g, 0.26 + rnd(i, k) * 0.1, k % 2 ? '#3aa862' : '#62c56c', bx + k * 0.3, 0.2, -5.5, 0.016); }
    g.userData.sun = true; g.userData.tick = q => ticks.forEach(f => f(q));
    return g;
  }
  const tree = (seed = 2) => { let sway; const p = prop(g => { sway = leafTree(g, 0, 0, 1, seed); }, 1.6); p.sway = q => sway(q); return p; };

  // ---------- big city beside the beach ----------
  function palm(p, x, z, s = 1, seed = 1) {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); p.add(t);
    const lean = rnd(seed, 1) - 0.5;
    limb(t, 0.2, 0.12, '#a8744c', 0.022)(v3(0, 0, 0), v3(lean * 0.3, 2.0, 0), v3(lean, 4.1, 0));
    const crown = new THREE.Group(); crown.position.set(lean, 4.1, 0); t.add(crown);
    const mats2 = ['#2f9c60', '#52bf68'].map(c => new THREE.MeshToonMaterial({ color: c, gradientMap: gm, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.14 }));
    for (let f = 0; f < 10; f++) {
      const pos = [], idx = [], N = 16, L = 2.0 + rnd(f, seed) * 0.5;
      for (let i = 0; i <= N; i++) {
        const u = i / N, w = 0.36 * Math.sin(PI * u ** 0.8) * (i % 2 ? 0.62 : 1) + 0.006, x2 = u * L, y = 0.9 * Math.sin(u * 2.2) - 1.15 * u * u;
        pos.push(x2, y - w * 0.4, w, x2, y, 0, x2, y - w * 0.4, -w);
        if (i < N) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats2[f % 2]); m.rotation.y = f / 10 * 2 * PI + seed; m.rotation.z = (f % 3 - 1) * 0.22; crown.add(m);
    }
    for (let i = 0; i < 3; i++) ball(crown, 0.16, '#8a5638', Math.cos(i * 2.1) * 0.17, -0.12, Math.sin(i * 2.1) * 0.17, 0.014);
    return q => { crown.rotation.z = Math.sin(q * 1.3 + seed) * 0.035; crown.rotation.x = Math.sin(q * 1.0 + seed * 2) * 0.025; };
  }

  function tower(g, i, x, z, w, d, h, col, edge) {
    const tex = canvasTex(128, 128, c => {
      c.fillStyle = col; c.fillRect(0, 0, 128, 128);
      const gr = c.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#d8f2ff'); gr.addColorStop(0.5, i % 3 ? '#4f8ce0' : '#3c6cc0'); gr.addColorStop(1, '#6cb0f0');
      c.fillStyle = gr; if (i % 2) c.fillRect(6, 22, 116, 88); else { c.fillRect(16, 16, 42, 92); c.fillRect(70, 16, 42, 92); }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
    for (let k = 0; k < 24; k++) { const face = Math.floor(k / 4); uv.setXY(k, uv.getX(k) * Math.max(1, Math.round((face < 2 ? d : w) / 1.1)), uv.getY(k) * Math.max(1, Math.round(h / 1.15))); }
    const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: tex, gradientMap: gm })); m.position.set(x, h / 2, z); g.add(m);
    if (edge) { const o = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, d + 0.08), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); o.position.copy(m.position); g.add(o); }
    box(g, w + 0.24, 0.24, d + 0.24, '#fff4e4', x, h + 0.1, z, 0);
    if (i % 3 === 0) { box(g, w * 0.6, 1.4, d * 0.6, col, x, h + 0.9, z, 0.03); cyl(g, 0.04, 0.07, 2.2, '#c8c4e0', x, h + 2.7, z, 0); }
    else if (i % 3 === 1) cyl(g, w * 0.24, w * 0.24, 0.8, '#fff4e4', x, h + 0.6, z, 0.03);
    else box(g, w * 0.5, 0.6, d * 0.5, '#a8a4c8', x - w * 0.15, h + 0.5, z, 0.03);
  }

  // ---------- shopfronts ----------
  const SHOPS = [['BAKERY', '#b8602c', '#ffe4b4'], ['FLOWERS', '#2f9c60', '#d8f4dc'], ['ICE CREAM', '#e8486c', '#ffe0ea'], ['SURF SHOP', '#1c88c0', '#d4f0fc'], ['CAFE', '#7a4a30', '#f4e0cc'],
    ['BOOKS', '#5a48a8', '#e8e0fc'], ['FRUIT', '#d8641c', '#fff0c8'], ['TOYS', '#d82c48', '#d8ecff'], ['SHOES', '#30344c', '#f0f0f8'], ['CLOTHES', '#a8408c', '#fce0f4']];
  function shop(p, cx, z, W, [name, sign, wall]) {
    const g = new THREE.Group(); p.add(g);
    const ww = W * 0.62, wx = cx - W * 0.16, dw = Math.max(0.8, W * 0.25), dx = cx + W * 0.32, wood = '#a8704c';
    const b = (w, h, d, c, x, y, zz, th = 0.008) => box(g, w, h, d, c, x, y, z + zz, th, Math.min(w, h, d) * 0.35);
    const o = (r, c, x, y, zz, th = 0.008) => ball(g, r, c, x, y, z + zz, th);
    const cy = (rt, rb, h, c, x, y, zz, th = 0.008) => cyl(g, rt, rb, h, c, x, y, z + zz, th);
    const row = (n, f) => { for (let i = 0; i < n; i++) f(wx - ww / 2 + ww * (i + 0.5) / n, i); };
    const pick = (i, a) => a[i % a.length];
    b(W, 3.1, 0.08, wall, cx, 1.55, 0.04, 0.016);
    b(ww, 2.05, 0.05, '#4a3c74', wx, 1.42, 0.09, 0);
    for (const y of [0.38, 2.46]) b(ww + 0.14, 0.1, 0.2, '#fff8ec', wx, y, 0.15);
    for (const s of [-1, 1]) b(0.09, 2.14, 0.2, '#fff8ec', wx + s * (ww / 2 + 0.03), 1.42, 0.15);
    b(dw + 0.16, 2.4, 0.07, '#fff8ec', dx, 1.2, 0.1); b(dw, 2.28, 0.07, sign, dx, 1.14, 0.14);
    b(dw - 0.22, 1.25, 0.03, '#8fc8ff', dx, 1.5, 0.19, 0); o(0.05, '#ffd23c', dx - dw * 0.3, 0.95, 0.22);
    const shelves = () => { for (const y of [0.75, 1.5]) b(ww - 0.06, 0.06, 0.34, wood, wx, y, 0.28); };

    if (name === 'BAKERY') { shelves();
      row(5, (x, i) => { o(0.16, pick(i, ['#e8a048', '#d88830']), x, 0.9, 0.32).scale.set(1.2, 0.75, 0.9); for (const k of [-1, 0, 1]) b(0.025, 0.04, 0.1, '#ffe0a8', x + k * 0.07, 1.02, 0.36, 0); });
      row(6, (x, i) => { cy(0.06, 0.06, 0.55, '#e0983c', x, 1.84, 0.3).rotation.z = (i % 2 ? 1 : -1) * 0.22; });
    } else if (name === 'FLOWERS') { shelves();
      for (const y of [0.78, 1.53]) row(5, (x, i) => { cy(0.11, 0.085, 0.22, pick(i, ['#e8704c', '#5a78d8', '#ffc83c']), x, y + 0.11, 0.3); for (let k = 0; k < 5; k++) o(0.075, pick(i + (y > 1 ? 2 : 0), ['#ff5c78', '#ffd23c', '#c878f0', '#ffffff', '#ff9a3c']), x + (k - 2) * 0.05, y + 0.34 + (k % 2) * 0.08, 0.32, 0.005); });
      for (const s of [-1, 1]) { cy(0.2, 0.15, 0.4, '#c8d0e4', wx + s * ww * 0.42, 0.2, 0.62); for (let k = 0; k < 7; k++) o(0.1, pick(k, ['#ff5c78', '#52bf68', '#ffd23c']), wx + s * ww * 0.42 + (k % 3 - 1) * 0.11, 0.5 + (k % 2) * 0.12, 0.62 + (k % 3) * 0.04); }
    } else if (name === 'ICE CREAM') {
      b(ww - 0.1, 0.55, 0.4, '#ff8ca8', wx, 0.72, 0.32);
      row(6, (x, i) => { b(ww / 7, 0.1, 0.28, '#fff8ec', x, 1.04, 0.34); o(0.11, pick(i, ['#ffb0c8', '#fff0b0', '#a8e8c8', '#b07050', '#c8b0f8', '#ffffff']), x, 1.12, 0.36); });
      row(3, (x, i) => { cy(0.17, 0.005, 0.44, '#e0a050', x, 1.72, 0.26); o(0.18, pick(i, ['#ffb0c8', '#a8e8c8', '#fff0b0']), x, 2.02, 0.26); o(0.05, '#e8243c', x, 2.2, 0.28); });
    } else if (name === 'SURF SHOP') {
      row(4, (x, i) => { const c = pick(i, ['#ffd23c', '#ff6c58', '#40c8c0', '#ffffff']); o(1, c, x, 1.4, 0.2, 0).scale.set(0.2, 0.92, 0.06); b(0.05, 1.5, 0.03, i % 2 ? '#e8486c' : '#3448a8', x, 1.4, 0.27, 0); });
    } else if (name === 'CAFE') { shelves();
      row(6, (x, i) => { cy(0.09, 0.07, 0.17, '#ffffff', x, 0.87, 0.32); torus(g, 0.05, 0.014, '#ffffff', x + 0.1, 0.88, z + 0.32, 0.004); });
      row(4, (x, i) => { cy(0.12, 0.12, 0.34, pick(i, ['#c8603c', '#3c8c94', '#e8b848', '#7a4a30']), x, 1.7, 0.3); cy(0.07, 0.07, 0.06, '#fff8ec', x, 1.9, 0.3); });
      for (const s of [-0.3, 0.3]) { cy(0.34, 0.34, 0.06, '#fff4e4', wx + s * ww, 0.72, 0.85); cy(0.035, 0.035, 0.7, '#3c3468', wx + s * ww, 0.36, 0.85); }
    } else if (name === 'BOOKS') {
      for (const y of [0.55, 1.15, 1.75]) { b(ww - 0.06, 0.06, 0.28, wood, wx, y, 0.26); row(14, (x, i) => { const h = 0.34 + ((i * 7) % 5) * 0.035; b(ww / 16, h, 0.18, pick(i + Math.round(y * 3), ['#f03c46', '#ffc83c', '#40a8d8', '#52bf68', '#c878f0', '#ff8c58']), x, y + 0.03 + h / 2, 0.27, 0.005); }); }
    } else if (name === 'FRUIT') { shelves();
      const fruit = (x, y, zz, c) => { for (const [fx, fy] of [[-0.11, 0], [0, 0], [0.11, 0], [-0.055, 0.09], [0.055, 0.09], [0, 0.17]]) o(0.068, c, x + fx, y + fy, zz, 0.004); };
      for (const [y, k] of [[0.86, 0], [1.61, 2]]) row(4, (x, i) => fruit(x, y, 0.32, pick(i + k, ['#ff8c1c', '#e8243c', '#ffd23c', '#7cc83c'])));
      row(3, (x, i) => { b(ww / 3.5, 0.34, 0.4, '#c89058', x, 0.19, 0.62); fruit(x, 0.42, 0.62, pick(i, ['#e8243c', '#ff8c1c', '#7cc83c'])); });
    } else if (name === 'TOYS') { shelves();
      row(4, (x, i) => o(0.17, pick(i, ['#f03c46', '#ffc83c', '#40a8d8', '#52bf68']), x, 0.96, 0.3));
      row(3, (x, i) => { const c = pick(i, ['#b87848', '#f8a8c0', '#c8c0d8']); o(0.16, c, x, 1.7, 0.3); o(0.125, c, x, 1.95, 0.32); for (const s of [-1, 1]) { o(0.055, c, x + s * 0.1, 2.06, 0.3); o(0.018, '#2a1c78', x + s * 0.045, 1.97, 0.44, 0); } });
    } else if (name === 'SHOES') { shelves();
      for (const [y, k] of [[0.78, 0], [1.53, 2]]) row(3, (x, i) => { const s = sneaker(g, 1, pick(i + k, ['#f03c46', '#3c6cd8', '#30a870', '#8c5ce0', '#ffc83c']), '#f4f2f8'); s.position.set(x, y, z + 0.3); s.rotation.y = 1.25; s.scale.setScalar(0.8); });
    } else if (name === 'CLOTHES') {
      b(ww - 0.2, 0.05, 0.05, '#c8d0e4', wx, 2.16, 0.3);
      row(4, (x, i) => { const c = pick(i, ['#f03c46', '#ffc83c', '#40a8d8', '#52bf68']), sw = ww / 6; b(sw, 0.62, 0.12, c, x, 1.7, 0.3); for (const s of [-1, 1]) b(0.1, 0.34, 0.1, c, x + s * sw * 0.62, 1.82, 0.3).rotation.z = s * 0.5; o(0.06, '#fff8ec', x, 2.04, 0.36); b(sw * 0.9, 0.66, 0.1, pick(i + 2, ['#3448a8', '#30344c', '#b89068', '#7c84a8']), x, 0.9, 0.3); });
    }
    const n = 9; for (let i = 0; i < n; i++) { b(W / n, 0.07, 0.7, i % 2 ? '#ffffff' : sign, cx - W / 2 + W * (i + 0.5) / n, 2.82, 0.36).rotation.x = 0.4; o(W / n / 2, i % 2 ? '#ffffff' : sign, cx - W / 2 + W * (i + 0.5) / n, 2.68, 0.68, 0.006).scale.set(1, 0.65, 0.16); }
    b(W * 0.96, 0.78, 0.16, '#fff8ec', cx, 3.54, 0.14, 0.018);
    card(g, W * 0.9, 0.66, 768, 140, c => {
      c.fillStyle = sign; c.fillRect(0, 0, 768, 140);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 96px Arial, sans-serif'; c.fillText(name, 384, 76, 700);
    }, cx, 3.54, z + 0.235);
  }

  function coast() {
    const g = newSet(); const ticks = [];
    const sky = canvasTex(1024, 512, c => {
      const gr = c.createLinearGradient(0, 0, 0, 262); gr.addColorStop(0, '#2480f0'); gr.addColorStop(0.7, '#78c4ff'); gr.addColorStop(1, '#ffe8cc'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 512);
      c.fillStyle = '#fff'; for (let n = 0; n < 16; n++) { const x = rnd(n, 1) * 1000, y = 160 + rnd(n, 2) * 70; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + i * 9, y - (i === 2 ? 6 : (i % 2) * 3), 10, 8, 0, 0, 2 * PI); c.fill(); } }
    });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide })));
    const lay = (m, y, z) => { m.position.set(0, y, z); g.add(m); return m; };
    lay(paving(300, 60, 60, 12, c => speckle(c, '#b8b4d0', '#aca8c6', '#c4c0da')), -0.06, -25);
    lay(paving(300, 7.5, 120, 3, c => speckle(c, '#e8d8cc', '#dccabc', '#f4e6da')), -0.02, -12.2);
    lay(paving(300, 5, 90, 1.5, c => speckle(c, '#6c6898', '#605c8a', '#7874a4')), -0.01, -6);
    lay(paving(300, 8.4, 90, 2.6, c => { speckle(c, '#f4dcc4', '#e8ccb4', '#fcecd8'); c.fillStyle = '#e09c84'; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128); c.strokeStyle = '#c89484'; c.lineWidth = 4; for (let k = 0; k <= 256; k += 128) { c.strokeRect(k, 0, 128, 128); c.strokeRect(k - 128, 128, 128, 128); } }), 0, 0.7);
    lay(paving(300, 8.6, 60, 2, c => speckle(c, '#ffdc94', '#f0c87c', '#ffeab4')), -0.01, 9.1);
    const sea = lay(paving(300, 140, 14, 9, c => { c.fillStyle = '#1ca8d8'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 70; i++) { c.fillStyle = i % 3 ? '#48c8e8' : '#1490c8'; c.beginPath(); c.ellipse(rnd(i, 3) * 256, rnd(i, 4) * 256, 10 + rnd(i, 5) * 20, 2.5, 0, 0, 2 * PI); c.fill(); } }), -0.03, 83);
    const foam = [13.1, 14.3, 16.2].map((z, k) => { const f = new THREE.Group(); g.add(f); for (let i = 0; i < 70; i++) ball(f, 0.5, '#ffffff', -70 + i * 2 + rnd(i, k), 0, 0, 0).scale.set(1.6 + rnd(i, k + 2), 0.06, 0.28 - k * 0.06); f.position.set(0, 0.02, z); return f; });
    ticks.push(q => { sea.material.map.offset.x = q * 0.012; foam.forEach((f, k) => { f.position.z = [13.1, 14.3, 16.2][k] + Math.sin(q * 1.6 + k * 2) * 0.28; }); });
    for (const z of [-4.9, -7.1]) for (let x = -60; x < 60; x += 2.6) box(g, 1.2, 0.02, 0.12, '#fff6e0', x, 0.0, -6, 0);
    box(g, 120, 0.12, 0.2, '#fff4e4', 0, 0.04, -3.45, 0);
    box(g, 120, 0.36, 0.34, '#fff4e4', 0, 0.18, 4.75, 0.016);
    const cols = ['#fff0dc', '#ffb89c', '#a8d8ee', '#d4b8f0', '#f8d878', '#b0e0c0'];
    const lots = [];
    for (let i = 0, x = -58; x < 56; i++) { const w = 3.9 + rnd(i, 7) * 1.7; lots.push({ i, x: x + w / 2, w, z: -16 - (i % 3) * 0.3 }); x += w + 0.7; }
    const first = lots.reduce((a, b) => Math.abs(b.x + 8) < Math.abs(a.x + 8) ? b : a).i, shops = {};
    lots.forEach(({ i, x, w, z }) => {
      tower(g, i, x, z, w, 3.4, 9 + rnd(i, 8) * 9, cols[i % cols.length], true);
      const kind = SHOPS[(((i - first) % SHOPS.length) + SHOPS.length) % SHOPS.length], fz = z + 1.72;
      shop(g, x, fz, w - 0.3, kind);
      if (i >= first && !shops[kind[0]]) shops[kind[0]] = { x, z: fz };
    });
    g.userData.shops = shops;
    for (let i = 0; i < 24; i++) tower(g, i + 1, -66 + i * 5.8 + rnd(i, 9) * 2, -28 - rnd(i, 10) * 8, 3.2, 3.2, 17 + rnd(i, 11) * 15, ['#b8ccf0', '#ccc4ee', '#e4cce0'][i % 3], false);
    for (let i = 0; i < 16; i++) { const c = car(g, ['#f03c46', '#ffc83c', '#30a0a8', '#8c5ce0', '#f4f6ff'][i % 5]);
      const x0 = i * 8, dir = i % 2 ? 1 : -1, z = i % 2 ? -4.75 : -7.25; c.rotation.y = dir > 0 ? 0 : PI;
      const move = q => { c.position.set((((x0 + dir * q * 4) % 128) + 128) % 128 - 64, 0, z); c.userData.spin(q * 4); }; ticks.push(move); move(0); }
    [[-17, -2.9], [-9.5, -2.9], [-4.6, -2.9], [6.5, -2.9], [13, -2.9], [21, -2.9], [-13, 3.9], [-5.5, 3.9], [4.4, 3.9], [11.5, 3.9], [19, 3.9]].forEach(([px, pz], i) => ticks.push(palm(g, px, pz, 0.9 + rnd(i, 12) * 0.2, i + 2)));
    for (let i = 0; i < 14; i++) { const ux = -30 + i * 4.6 + rnd(i, 13) * 1.5, uz = 7 + rnd(i, 14) * 4, c = ['#f03c46', '#ffc83c', '#8c5ce0', '#2c9cd8'][i % 4];
      cyl(g, 0.04, 0.04, 1.6, '#fff4e4', ux, 0.8, uz, 0.01); cyl(g, 0.05, 1.05, 0.45, c, ux, 1.7, uz, 0.022); ball(g, 0.09, '#fff4e4', ux, 1.98, uz, 0.01);
      box(g, 0.8, 0.04, 1.5, ['#ffffff', '#ff8ca0', '#70d8c0'][i % 3], ux + 1.2, 0.03, uz, 0, 0.015); }
    for (let i = 0; i < 6; i++) { const b = new THREE.Group(); g.add(b); box(b, 2.2, 0.45, 0.8, '#ffffff', 0, 0.25, 0, 0.04, 0.2); cyl(b, 0.01, 0.95, 2.6, i % 2 ? '#ffffff' : '#ff9274', 0, 1.9, 0, 0.04).scale.z = 0.1;
      b.position.set(-45 + i * 18, 0, 30 + (i % 3) * 14); ticks.push(q => { b.position.y = Math.sin(q * 1.5 + i) * 0.08; b.rotation.z = Math.sin(q + i) * 0.04; }); }
    for (let i = 0; i < 5; i++) { const b = new THREE.Group(); g.add(b); const wings = [-1, 1].map(s => { const w = box(b, 0.5, 0.05, 0.16, '#ffffff', s * 0.24, 0, 0, 0.012, 0.02); return [w, s]; });
      ticks.push(q => { b.position.set(-14 + i * 6 + q * 0.7, 6 + (i % 3) + Math.sin(q + i) * 0.2, 14 + i * 2); wings.forEach(([w, s]) => { w.rotation.z = s * Math.sin(q * 7 + i) * 0.4; }); }); }
    g.userData.sun = true; g.userData.sunPos = [7, 11, 9]; g.userData.tick = q => ticks.forEach(f => f(q));
    return g;
  }

  // ---------- car ----------
  const CAR_BODY = [[-2.14, 0.7, 0.58, 0.98], [-1.98, 0.93, 0.42, 1.12], [-1.25, 0.99, 0.36, 1.16], [0, 0.99, 0.36, 1.1], [1.15, 0.98, 0.36, 1.05], [1.9, 0.93, 0.42, 0.93], [2.15, 0.72, 0.52, 0.8]];
  const CAR_GLASS = [[-1.45, 0.7, 0.98, 1.1], [-1.05, 0.82, 0.98, 1.6], [-0.35, 0.86, 0.98, 1.76], [0.3, 0.84, 0.98, 1.7], [0.95, 0.8, 0.96, 1.14], [1.08, 0.72, 0.94, 1.02]];
  const CAR_ROOF = [[-1.08, 0.74, 1.54, 1.68], [-0.8, 0.85, 1.62, 1.8], [-0.35, 0.89, 1.66, 1.86], [0.15, 0.85, 1.62, 1.81], [0.45, 0.72, 1.55, 1.69]];
  function car(parent, color) {
    const root = new THREE.Group(); parent.add(root);
    const g = new THREE.Group(); g.rotation.y = PI / 2; root.add(g);
    const wheels = []; root.userData.spin = dist => wheels.forEach(w => { w.rotation.x = dist / 0.44; });
    const body = (tab, c, th, pw) => part(g, loft(tab, tab[0][0], tab[tab.length - 1][0], q => q, 36, 32, pw), c, 0, 0, 0, th);
    body(CAR_BODY, color, 0.028, 0.45);
    body(CAR_GLASS, '#34509c', 0.022, 0.45);
    body(CAR_ROOF, color, 0.022, 0.5);
    for (const s of [-1, 1]) {
      box(g, 0.06, 0.88, 0.09, color, s * 0.815, 1.39, 0.7, 0.008, 0.025).rotation.x = -0.82;
      box(g, 0.06, 0.74, 0.1, color, s * 0.86, 1.38, -0.22, 0.008, 0.025);
      box(g, 0.06, 0.76, 0.14, color, s * 0.81, 1.37, -1.17, 0.008, 0.025).rotation.x = 0.66;
      for (const z of [0.82, -0.22, -1.05]) box(g, 0.012, 0.62, 0.022, INK, s * 0.992, 0.75, z, 0, 0.004);
      for (const z of [0.02, -0.82]) box(g, 0.045, 0.055, 0.2, '#dfe6f4', s * 1.0, 0.94, z, 0.006, 0.02);
      box(g, 0.03, 0.09, 1.9, '#3c3468', s * 0.985, 0.58, -0.1, 0, 0.012);
      box(g, 0.2, 0.05, 0.07, '#3c3468', s * 1.04, 1.1, 0.88, 0, 0.02); box(g, 0.14, 0.17, 0.25, color, s * 1.17, 1.18, 0.88, 0.014, 0.06);
      for (const z of [-1.32, 1.34]) {
        torus(g, 0.49, 0.06, '#2c2458', s * 0.975, 0.44, z, 0.008).rotation.y = PI / 2;
        const w = new THREE.Group(); w.position.set(s * 0.94, 0.44, z); g.add(w); wheels.push(w);
        cyl(w, 0.44, 0.44, 0.3, '#262048', 0, 0, 0, 0.022).rotation.z = PI / 2;
        cyl(w, 0.29, 0.29, 0.03, '#c8d0e4', s * 0.155, 0, 0, 0.008).rotation.z = PI / 2;
        for (let k = 0; k < 5; k++) { const a = k * 2 * PI / 5; box(w, 0.02, 0.07, 0.24, '#4c5480', s * 0.175, Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0, 0.008).rotation.x = -a; }
        cyl(w, 0.075, 0.075, 0.04, '#ffffff', s * 0.19, 0, 0, 0.006).rotation.z = PI / 2;
      }
      box(g, 0.34, 0.15, 0.08, '#fff6c8', s * 0.48, 0.72, 2.14, 0.012, 0.04);
      box(g, 0.3, 0.17, 0.08, '#e8243c', s * 0.48, 0.8, -2.13, 0.012, 0.04);
      box(g, 0.1, 0.07, 0.06, '#ffa028', s * 0.72, 0.72, 2.1, 0.006, 0.025);
    }
    box(g, 0.5, 0.17, 0.06, '#2c2458', 0, 0.71, 2.16, 0.008, 0.02);
    for (const y of [0.68, 0.74]) box(g, 0.44, 0.022, 0.02, '#c8d0e4', 0, y, 2.195, 0, 0.008);
    for (const s of [-1, 1]) { box(g, 1.62, 0.17, 0.2, '#dfe6f4', 0, 0.5, s * 2.09, 0.016, 0.07); box(g, 0.46, 0.13, 0.03, '#ffffff', 0, 0.52, s * 2.2, 0.006, 0.01); }
    return root;
  }

  // ---------- camera helpers ----------
  const headAt = a => { stage.updateMatrixWorld(true); return a.head.getWorldPosition(new V3()); };
  const distFor = (h, fov) => h / 2 / Math.tan(fov * PI / 360);
  const C = {
    at: (pos, look, fov = 34, opts = {}) => {
      const o = typeof opts === 'number' ? { roll: opts } : opts;
      const fn = () => cam(pos, look, fov, o.roll ?? 0);
      fn.push = o.push ?? 0.05;
      return fn;
    },
    still: (pos, look, fov = 34, roll = 0) => {
      const fn = () => cam(pos, look, fov, roll);
      fn.push = 0;
      return fn;
    },
    push: (pos, look, fov = 34, amount = 0.06, roll = 0) => {
      const fn = () => cam(pos, look, fov, roll);
      fn.push = amount;
      return fn;
    },
    pan: (pos0, look0, pos1, look1, fov = 34, { fov1 = fov, roll = 0, roll1 = roll, ease = true } = {}) => {
      const fn = (u = 0) => {
        const k = ease ? sm(u) : cl(u);
        return cam(
          [mix(pos0[0], pos1[0], k), mix(pos0[1], pos1[1], k), mix(pos0[2], pos1[2], k)],
          [mix(look0[0], look1[0], k), mix(look0[1], look1[1], k), mix(look0[2], look1[2], k)],
          mix(fov, fov1, k),
          mix(roll, roll1, k)
        );
      };
      fn.noAutoPush = true;
      return fn;
    },
    follow: (a, offset = [0, 1.8, 5.2], { lookOffset = [0, 1.4, 0], fov = 36, roll = 0, local = false } = {}) => {
      const fn = () => {
        stage.updateMatrixWorld(true);
        const base = a.root.getWorldPosition(new V3());
        const ry = local ? a.root.rotation.y : 0;
        const off = v3(offset[0], offset[1], offset[2]).applyAxisAngle(UP, ry);
        const lkOff = v3(lookOffset[0], lookOffset[1], lookOffset[2]).applyAxisAngle(UP, ry);
        return cam(
          [base.x + off.x, base.y + off.y, base.z + off.z],
          [base.x + lkOff.x, base.y + lkOff.y, base.z + lkOff.z],
          fov,
          roll
        );
      };
      fn.noAutoPush = true;
      return fn;
    },
    close: (a, { yaw = 0, size = 2.3, fov = 28, rise = 0.05, roll = 0, push = 0.05 } = {}) => {
      const fn = () => {
        const h = headAt(a), s = a.root.scale.y, d = distFor(size * s, fov), dy = (size > 2.8 ? -0.55 : -0.02) * s;
        return cam([h.x + Math.sin(yaw) * d, h.y + dy + rise * d, h.z + Math.cos(yaw) * d], [h.x, h.y + dy, h.z], fov, roll);
      };
      fn.push = push;
      return fn;
    },
    group: (list, { yaw = 0, fov = 32, margin = 1.15, lift = 0.16, roll = 0, push = 0.05 } = {}) => {
      const fn = () => {
        const pts = list.map(headAt), xs = pts.map(p => p.x), zs = pts.map(p => p.z);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
        const top = Math.max(...pts.map(p => p.y)) + 1.0, mid = top / 2, wide = Math.max(...xs) - Math.min(...xs) + 2.0;
        const d = Math.max(distFor(top * margin, fov), distFor(wide * margin * 9 / 16, fov)) + (Math.max(...zs) - cz);
        return cam([cx + Math.sin(yaw) * d, mid + lift * d, cz + Math.cos(yaw) * d], [cx, mid, cz], fov, roll);
      };
      fn.push = push;
      return fn;
    },
  };

  // ---------- timing ----------
  const words = () => WORDS.map(w => String(w[2]).toLowerCase().replace(/[^a-z]/g, ''));
  function at(phrase, fallback) {
    const wd = words(), p = phrase.toLowerCase().split(/\s+/).map(x => x.replace(/[^a-z]/g, ''));
    for (let i = 0; i <= wd.length - p.length; i++) if (p.every((x, j) => wd[i + j] === x)) return WORDS[i][0];
    if (fallback === undefined) throw new Error('Phrase not found in data.js: ' + phrase);
    return fallback * AUDIO_DUR;
  }

  // ---------- film ----------
  function film(scenes, { maxShot = 2.6, glow = 0.11 } = {}) {
    const END_ = AUDIO_DUR + 1.0, list = [...scenes].sort((a, b) => a.t - b.t), shots = [];
    list.forEach((s, i) => {
      const t1 = i + 1 < list.length ? list[i + 1].t : END_, cams = s.cams || [s.cam];
      const n = Math.max(1, Math.ceil((t1 - s.t) / maxShot)), d = (t1 - s.t) / n;
      for (let j = 0; j < n; j++) shots.push({ a: s.t + j * d, b: s.t + (j + 1) * d, s, cam: cams[j % cams.length] });
    });
    function render(time) {
      const t = Math.max(0, Math.min(END_, time)); T = t;
      actors.forEach(a => { a.root.visible = false; });
      sets.forEach(g => { g.visible = false; });
      props.forEach(g => { if (g.parent !== FG) FG.add(g); g.visible = false; g.rotation.set(0, 0, 0); });
      const sh = shots.find(x => t >= x.a && t < x.b) || shots[shots.length - 1];
      const u = cl((t - sh.a) / Math.max(0.001, sh.b - sh.a));
      sh.s.set.visible = true; sh.s.act(t);
      const c = sh.cam(u, t);
      const pushAmt = sh.cam.noAutoPush ? 0 : (sh.cam.push ?? c.push ?? 0.05);
      if (pushAmt) c.pos.lerp(c.look, pushAmt * sm(u));
      applyCam(c);
      const blur = sh.cam.blur ?? sh.s.blur ?? 0, pad = blur ? 28 : 0;
      const sunny = !!sh.s.set.userData.sun;
      if (sunny && !shadowsReady) { flagShadows(); shadowsReady = true; }
      sh.s.set.userData.tick?.(t);
      key.visible = !sunny;
      hemi.intensity = sunny ? 0.90 : 0.95;
      catcher.visible = sunny;
      if (sunny) { const sp = sh.s.set.userData.sunPos || [-9, 11, 7]; sunBG.position.set(...sp); sunFG.position.set(...sp); }
      octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, out.width, out.height);
      BG.visible = true; FG.visible = false; sunBG.visible = sunny; sunFG.visible = false; renderer.render(stage, camera);
      octx.filter = blur ? `blur(${blur}px)` : 'none';
      octx.drawImage(renderer.domElement, -pad, -pad * 9 / 16, out.width + pad * 2, out.height + pad * 9 / 8);
      octx.filter = 'none';
      BG.visible = false; FG.visible = true; sunBG.visible = false; sunFG.visible = sunny; fg.render(stage, camera);
      octx.drawImage(fg.domElement, 0, 0, out.width, out.height);
      octx.globalCompositeOperation = 'screen'; octx.globalAlpha = glow; octx.filter = 'blur(18px)';
      octx.drawImage(out, 0, 0);
      octx.filter = 'none'; octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
      const fade = cl((t - (END_ - 0.45)) / 0.45);
      if (fade > 0) { octx.fillStyle = `rgba(0,0,0,${fade})`; octx.fillRect(0, 0, out.width, out.height); }
      return out.toDataURL('image/jpeg', 0.92);
    }
    window.DUR = window.DURATION = END_;
    window.SHOTS = window.BOARD = shots.map(x => [x.a, x.b]);
    window.renderFrame = render;
    window.ready = false;
    (async () => { try { await document.fonts.ready; } catch (e) {} window.ready = true; })();
  }

  function init() {
    if (stage) return api;
    renderer.toneMapping = THREE.NoToneMapping;
    fg = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    fg.setSize(W * 1.5, H * 1.5); fg.setPixelRatio(1); fg.outputColorSpace = THREE.SRGBColorSpace; fg.setClearColor(0x000000, 0);
    gm = new THREE.DataTexture(new Uint8Array([140, 182, 226, 255]), 4, 1, THREE.RedFormat); gm.minFilter = gm.magFilter = THREE.LinearFilter; gm.needsUpdate = true;
    stage = new THREE.Scene(); BG = new THREE.Group(); FG = new THREE.Group(); stage.add(BG, FG);
    hemi = new THREE.HemisphereLight(0xf5f8ff, 0x62508a, 0.95);
    key = new THREE.DirectionalLight(0xffe6c4, 1.65); key.position.set(5, 6, 5);
    back = new THREE.DirectionalLight(0x88ccff, 1.45); back.position.set(-5, 3, -3);
    stage.add(hemi, key, back);
    const mkSun = () => {
      const l = new THREE.DirectionalLight(0xffe0aa, 2.5); l.position.set(-9, 11, 7); l.castShadow = true;
      l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03;
      Object.assign(l.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 55 });
      l.shadow.camera.updateProjectionMatrix(); l.visible = false; stage.add(l); return l;
    };
    sunBG = mkSun(); sunFG = mkSun();
    fg.shadowMap.enabled = true; fg.shadowMap.type = THREE.PCFSoftShadowMap;
    catcher = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.ShadowMaterial({ color: 0x241450, opacity: 0.36, depthWrite: false }));
    catcher.rotation.x = -PI / 2; catcher.position.y = 0.012; catcher.receiveShadow = true; catcher.visible = false; FG.add(catcher);
    return api;
  }
  const oneCar = (color = '#f03c46') => { let c; const p = prop(g => { c = car(g, color); }, 2.4); p.drive = dist => c.userData.spin(dist); return p; };
  const tools = { newSet, prop, part, box, ball, cyl, torus, card, limb, toonM, loft, paving, speckle, rnd, palm, leafTree, tower, house, car, shop };
  const api = { init, actor, mc, crowd, tools, car: oneCar, prop, P, room, street, town, coast, tree, cam: C, at, film };
  return api;
})();
