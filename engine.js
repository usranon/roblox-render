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
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([108, 178, 234, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mc = {}; const toon = c => mc[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.76, metalness: 0.02 });
const oc = {};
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

// ---------- color helpers ----------
const hex = c => typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0');
function shadeHex(c, f = -0.16) {
  const col = new THREE.Color(c);
  if (f < 0) col.multiplyScalar(1 + f);
  else col.lerp(new THREE.Color(0xffffff), f);
  return '#' + col.getHexString();
}
const DEF_OUT = '#22194f';

// ---------- theZia Ai minimalist deadpan/cute faces (crisp 512px) ----------
function drawFace(g, o, lidCol = '#ffffff', outCol = DEF_OUT) {
  g.save();
  g.clearRect(0, 0, 512, 512);
  g.scale(2, 2);
  const ey = o.ey ?? 122, ex = o.ex ?? 44, k = o.k ?? 1;
  const lx = (o.lx ?? 0) * 5, ly = (o.ly ?? 0) * 4;

  if (o.blush !== false) {
    for (const s of [-1, 1]) {
      const bx = 128 + s * (ex + 22 * k), by = ey + 20 * k;
      g.fillStyle = 'rgba(255,148,175,0.38)';
      g.beginPath(); g.ellipse(bx, by, 17 * k, 8.5 * k, 0, 0, 2 * PI); g.fill();
    }
  }

  const eye = (x, s) => {
    const t = o.eyes ?? 'normal';
    g.strokeStyle = outCol; g.fillStyle = outCol; g.lineCap = 'round'; g.lineJoin = 'round';
    if (t === 'happy') {
      g.lineWidth = 8.8 * k; g.beginPath(); g.arc(x, ey + 7 * k, 15 * k, PI * 1.12, PI * 1.88); g.stroke(); return;
    }
    if (t === 'closed' || t === 'sleepy') {
      g.lineWidth = 7.8 * k; g.beginPath(); g.arc(x, ey - 5 * k, 13 * k, PI * 0.16, PI * 0.84); g.stroke(); return;
    }
    if (t === 'blink') {
      g.lineWidth = 8.2 * k; g.beginPath(); g.moveTo(x - 14 * k, ey); g.lineTo(x + 14 * k, ey); g.stroke(); return;
    }
    if (t === 'wide') {
      g.fillStyle = '#ffffff'; g.lineWidth = 6.2 * k;
      g.beginPath(); g.ellipse(x, ey, 16 * k, 18 * k, 0, 0, 2 * PI); g.fill(); g.stroke();
      g.fillStyle = outCol; g.beginPath(); g.arc(x + lx, ey + ly, 6.6 * k, 0, 2 * PI); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + lx - 2 * k, ey + ly - 2 * k, 2.2 * k, 0, 2 * PI); g.fill(); return;
    }
    if (t === 'sparkle' || t === 'dot') {
      g.fillStyle = outCol; g.beginPath(); g.ellipse(x + lx, ey + ly, 8.6 * k, 11.6 * k, 0, 0, 2 * PI); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + lx - 2.6 * k, ey + ly - 3.6 * k, 3.0 * k, 0, 2 * PI); g.fill(); return;
    }
    if (t === 'angry') {
      g.fillStyle = outCol; g.beginPath(); g.ellipse(x + lx, ey + 2 * k + ly, 10 * k, 9 * k, 0, 0, 2 * PI); g.fill();
      g.fillStyle = lidCol; g.beginPath(); g.moveTo(x - s * 18 * k, ey - 8 * k); g.lineTo(x + s * 18 * k, ey - 2 * k);
      g.lineTo(x + s * 18 * k, ey - 20 * k); g.lineTo(x - s * 18 * k, ey - 20 * k); g.closePath(); g.fill();
      g.strokeStyle = outCol; g.lineWidth = 7.4 * k; g.beginPath(); g.moveTo(x - s * 15 * k, ey - 7 * k); g.lineTo(x + s * 15 * k, ey - 2 * k); g.stroke(); return;
    }
    g.fillStyle = outCol; g.beginPath(); g.ellipse(x + lx, ey + 3 * k + ly, 11.5 * k, 9.5 * k, 0, 0, 2 * PI); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + lx - 3.2 * k, ey + 0.5 * k + ly, 2.8 * k, 0, 2 * PI); g.fill();
    g.fillStyle = lidCol; g.fillRect(x - 16 * k, ey - 16 * k, 32 * k, 15 * k);
    g.strokeStyle = outCol; g.lineWidth = 7.6 * k; g.beginPath(); g.moveTo(x - 14.5 * k, ey - 1 * k); g.lineTo(x + 14.5 * k, ey - 1 * k); g.stroke();
  };
  eye(128 - ex, -1); eye(128 + ex, 1);

  const br = o.brow ?? 'flat';
  if (br && br !== 'none') {
    const by = ey - 28 * k;
    g.strokeStyle = outCol; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const x = 128 + s * ex;
      if (br === 'grandpa') {
        g.save(); g.translate(x, by - 2 * k); g.rotate(s < 0 ? 0.14 : -0.10);
        g.fillStyle = '#ffffff'; g.lineWidth = 5.4 * k;
        g.beginPath(); g.roundRect(-21 * k, -6.5 * k, 42 * k, 13 * k, 6.5 * k); g.fill(); g.stroke();
        g.restore();
      } else {
        let yi = 0, yo = 0;
        if (br === 'up') yi = yo = -9 * k;
        if (br === 'angry') { yi = 7 * k; yo = -5 * k; }
        if (br === 'sad') { yi = -7 * k; yo = 5 * k; }
        if (br === 'arch') { yi = -3 * k; yo = 2 * k; }
        g.lineWidth = 7.2 * k; g.beginPath(); g.moveTo(x - s * 14 * k, by + yi); g.lineTo(x + s * 14 * k, by + yo); g.stroke();
      }
    }
  }

  const my = o.my ?? 162, m = o.mouth ?? 'flat';
  g.fillStyle = '#6c2b48'; g.strokeStyle = outCol; g.lineWidth = 6.5 * k; g.lineCap = 'round'; g.lineJoin = 'round';
  if (m === 'flat') { g.beginPath(); g.moveTo(128 - 13 * k, my); g.lineTo(128 + 13 * k, my); g.stroke(); }
  if (m === 'smile' || m === 'tiny') { g.beginPath(); g.arc(128, my - 10 * k, (m === 'tiny' ? 10 : 16) * k, PI * 0.22, PI * 0.78); g.stroke(); }
  if (m === 'frown') { g.beginPath(); g.arc(128, my + 16 * k, 14 * k, PI * 1.22, PI * 1.78); g.stroke(); }
  if (m === 'smirk') { g.beginPath(); g.moveTo(128 - 11 * k, my + 2 * k); g.quadraticCurveTo(128 + 5 * k, my + 5 * k, 128 + 15 * k, my - 5 * k); g.stroke(); }
  if (m === 'wavy') {
    g.beginPath(); for (let i = 0; i <= 4; i++) { const x = 128 - 16 * k + i * 8 * k, y = my + (i % 2 ? -4 : 4) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  }
  if (m === 'o') { g.fillStyle = '#5e223d'; g.beginPath(); g.ellipse(128, my, 8.5 * k, 10.5 * k, 0, 0, 2 * PI); g.fill(); g.stroke(); }
  if (m === 'talk') { g.beginPath(); g.ellipse(128, my, 13 * k, 7.5 * k, 0, 0, 2 * PI); g.fill(); g.stroke(); }
  if (m === 'grin' || m === 'laugh' || m === 'open') {
    const hgt = m === 'grin' ? 15 : 22;
    g.beginPath(); g.moveTo(128 - 22 * k, my - 6 * k); g.quadraticCurveTo(128, my - 8 * k, 128 + 22 * k, my - 6 * k);
    g.quadraticCurveTo(128 + 18 * k, my + hgt * k, 128, my + hgt * k); g.quadraticCurveTo(128 - 18 * k, my + hgt * k, 128 - 22 * k, my - 6 * k);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ff84a8'; g.beginPath(); g.ellipse(128, my + hgt * k - 5 * k, 10 * k, 4.5 * k, 0, 0, 2 * PI); g.fill();
  }
  if (o.tear) { g.fillStyle = 'rgba(110,196,255,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(128 + s * ex - 4 * k, ey + 14 * k, 8 * k, 52 * k, 4 * k); g.fill(); } }
  if (o.sweat) { g.fillStyle = '#bfe8ff'; g.strokeStyle = outCol; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(202, 54); g.quadraticCurveTo(216, 84, 202, 92); g.quadraticCurveTo(188, 84, 202, 54); g.fill(); g.stroke(); }
  g.restore();
}

function faceSlot(size, z, y = 0, lid = '#ffffff', outCol = DEF_OUT, frontOnly = false) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    basic(0xffffff, { map: tex, transparent: true, depthWrite: false, side: frontOnly ? THREE.FrontSide : THREE.DoubleSide })
  );
  mesh.position.set(0, y, z);
  const set = (o = {}) => { drawFace(c.getContext('2d'), o, lid, outCol); tex.needsUpdate = true; };
  set(); return { mesh, set };
}

// ---------- crisp 2D card builders (with optional real 3D lighting + silhouette castShadow!) ----------
function cardMesh(tex, w, h, { x = 0, y = 0, z = 0, frontOnly = false, alphaTest = 0.08, depthWrite = true, lit = false, castShadow = false } = {}) {
  const side = frontOnly ? THREE.FrontSide : THREE.DoubleSide;
  const mat = lit
    ? new THREE.MeshStandardMaterial({
        map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.44,
        roughness: 0.86, metalness: 0.0, alphaTest: 0.36, depthWrite, side
      })
    : basic(0xffffff, { map: tex, transparent: true, alphaTest, depthWrite, side });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  return m;
}
function outlineShape(g, drawPath, fill, outCol, lw = 12, innerShade = null) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  drawPath(); g.fillStyle = fill; g.fill();
  if (innerShade) { g.save(); g.clip(); innerShade(); g.restore(); }
  drawPath(); g.lineWidth = lw; g.strokeStyle = outCol; g.stroke();
  g.restore();
}

const softShadowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2 - 4);
  gr.addColorStop(0, 'rgba(42,46,72,0.40)');
  gr.addColorStop(0.65, 'rgba(42,46,72,0.16)');
  gr.addColorStop(1, 'rgba(42,46,72,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

// ---------- volumetric cel-shaded theZia Ai character builder ----------
const ACT = [];
function human(o) {
  const skin = hex(o.skin ?? 0xffffff);
  const shirt = hex(o.shirt ?? 0xe84838);
  const sleeve = hex(o.sleeve ?? o.shirt ?? 0xe84838);
  const pants = hex(o.pants ?? 0x3b4868);
  const shoe = hex(o.shoe ?? 0x313a58);
  const hair = hex(o.hair ?? 0x4b3848);
  const outCol = hex(o.outline ?? DEF_OUT);
  const hs = o.hairStyle ?? 'bald';
  const LW = 11.5;

  const root = new THREE.Group(); root.name = o.name;
  const shd = new THREE.Mesh(
    new THREE.PlaneGeometry(o.small ? 1.12 : 1.42, o.small ? 0.56 : 0.70),
    basic(0xffffff, { map: softShadowTex, transparent: true, depthWrite: false })
  );
  shd.rotation.x = -PI / 2; shd.position.y = 0.015; root.add(shd);

  const hips = new THREE.Group(); hips.position.y = 0.88; root.add(hips);

  // --- 2-segment volumetric tube legs ---
  const legs = [], knees = [];
  const cylShade = (g, cw, ch, col) => {
    const gr = g.createLinearGradient(0, 0, cw, 0);
    gr.addColorStop(0.0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.0)');
    gr.addColorStop(1.0, 'rgba(34,25,79,0.24)');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
  };
  const thighTex = canvasTex(110, 150, (g, cw, ch) => {
    outlineShape(g, () => { g.beginPath(); g.roundRect(22, 10, cw - 44, ch - 20, 32); }, pants, outCol, LW, () => cylShade(g, cw, ch, pants));
  });
  const shinTex = canvasTex(120, 160, (g, cw, ch) => {
    outlineShape(g, () => { g.beginPath(); g.roundRect(26, 8, cw - 52, ch - 46, 28); }, pants, outCol, LW, () => cylShade(g, cw, ch, pants));
    outlineShape(g, () => { g.beginPath(); g.roundRect(14, ch - 48, cw - 28, 36, 18); }, shoe, outCol, LW, () => {
      g.fillStyle = 'rgba(255,255,255,0.26)'; g.beginPath(); g.ellipse(cw * 0.36, ch - 36, 20, 6, 0, 0, 2 * PI); g.fill();
    });
  });
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.16 * s, 0.02, -0.018); hips.add(p);
    const th = cardMesh(thighTex, 0.28, 0.50, { y: -0.21, lit: true, castShadow: true }); p.add(th);
    const kn = new THREE.Group(); kn.position.set(0, -0.40, 0.005); p.add(kn);
    kn.add(cardMesh(shinTex, 0.30, 0.52, { y: -0.23, lit: true, castShadow: true }));
    p.userData.thigh = th;
    legs.push(p); knees.push(kn);
  }

  // --- volumetric cel-shaded torso ---
  const torso = new THREE.Group(); hips.add(torso);
  const torW = 0.88, torH = 0.96;
  const drawTorsoBody = (g, cw, ch) => { g.beginPath(); g.roundRect(36, 18, cw - 72, ch - 40, [70, 70, 44, 44]); };
  const torsoTex = canvasTex(280, 310, (g, cw, ch) => {
    outlineShape(g, () => drawTorsoBody(g, cw, ch), shirt, outCol, LW + 1, () => {
      // soft 3D pillowy light & shade
      const gr = g.createLinearGradient(0, 0, cw, ch);
      gr.addColorStop(0, 'rgba(255,255,255,0.24)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0)');
      gr.addColorStop(1, 'rgba(34,25,79,0.22)');
      g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
      if (o.zipper) {
        g.fillStyle = '#ffffff'; g.fillRect(cw / 2 - 8, 18, 16, ch - 36);
        g.strokeStyle = outCol; g.lineWidth = 6;
        g.beginPath(); g.moveTo(cw / 2 - 8, 18); g.lineTo(cw / 2 - 8, ch - 18); g.moveTo(cw / 2 + 8, 18); g.lineTo(cw / 2 + 8, ch - 18); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.moveTo(cw / 2 - 18, 38); g.lineTo(cw / 2 - 18, 92); g.moveTo(cw / 2 + 18, 38); g.lineTo(cw / 2 + 18, 86); g.stroke();
        g.fillStyle = '#ffffff'; g.fillRect(36, ch - 42, cw - 72, 22);
        g.strokeStyle = outCol; g.lineWidth = 6; g.strokeRect(36, ch - 42, cw - 72, 22);
      }
      if (o.vest) {
        const vCol = hex(o.vest);
        g.fillStyle = vCol;
        g.fillRect(34, 18, cw * 0.28, ch - 26); g.fillRect(cw - 34 - cw * 0.28, 18, cw * 0.28, ch - 26);
        g.strokeStyle = outCol; g.lineWidth = 7;
        g.strokeRect(34, 18, cw * 0.28, ch - 26); g.strokeRect(cw - 34 - cw * 0.28, 18, cw * 0.28, ch - 26);
        g.strokeStyle = shadeHex(vCol, -0.18); g.lineWidth = 4;
        for (let y = 70; y < ch - 40; y += 34) { g.beginPath(); g.moveTo(40, y); g.lineTo(34 + cw * 0.26, y); g.moveTo(cw - 34 - cw * 0.26, y); g.lineTo(cw - 40, y); g.stroke(); }
        g.fillStyle = shadeHex(vCol, -0.14); g.strokeStyle = outCol; g.lineWidth = 6;
        g.fillRect(54, ch - 96, 36, 30); g.strokeRect(54, ch - 96, 36, 30);
        g.fillRect(cw - 90, ch - 96, 36, 30); g.strokeRect(cw - 90, ch - 96, 36, 30);
        g.fillStyle = outCol;
        for (const y of [118, 166, 214]) { g.beginPath(); g.arc(cw / 2, y, 5, 0, 2 * PI); g.fill(); }
      }
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cw / 2, 20, 32, 0.08 * PI, 0.92 * PI); g.fill();
      g.strokeStyle = outCol; g.lineWidth = 7; g.stroke();
      if (o.sash) {
        g.fillStyle = hex(o.sash); g.save(); g.translate(cw / 2, ch / 2); g.rotate(-0.6);
        g.fillRect(-cw * 0.7, -18, cw * 1.4, 36); g.strokeStyle = outCol; g.lineWidth = 6; g.strokeRect(-cw * 0.7, -18, cw * 1.4, 36); g.restore();
      }
    });
  });
  torso.add(cardMesh(torsoTex, torW, torH, { y: torH * 0.45, z: 0.0, frontOnly: true, lit: true, castShadow: true }));

  const backTorsoTex = canvasTex(280, 310, (g, cw, ch) => {
    outlineShape(g, () => drawTorsoBody(g, cw, ch), o.vest ? hex(o.vest) : shirt, outCol, LW + 1, () => {
      cylShade(g, cw, ch, shirt);
      if (o.zipper) { g.fillStyle = '#ffffff'; g.fillRect(36, ch - 42, cw - 72, 22); g.strokeStyle = outCol; g.lineWidth = 6; g.strokeRect(36, ch - 42, cw - 72, 22); }
    });
    if (o.zipper) outlineShape(g, () => { g.beginPath(); g.roundRect(cw * 0.24, 14, cw * 0.52, 86, [28, 28, 48, 48]); }, shadeHex(shirt, -0.08), outCol, 10);
  });
  const backTorso = cardMesh(backTorsoTex, torW, torH, { y: torH * 0.45, z: -0.008, frontOnly: true, lit: true, castShadow: true });
  backTorso.rotation.y = PI; torso.add(backTorso);

  const scarfGroup = new THREE.Group(); scarfGroup.visible = !!o.scarf;
  {
    const scCol = hex(o.scarf || 0x4ca6ef);
    const scTex = canvasTex(260, 175, (g, cw, ch) => {
      outlineShape(g, () => { g.beginPath(); g.roundRect(142, 60, 52, 92, 22); }, shadeHex(scCol, -0.14), outCol, 11);
      g.strokeStyle = outCol; g.lineWidth = 6; for (const fx of [152, 168, 184]) { g.beginPath(); g.moveTo(fx, 150); g.lineTo(fx, 166); g.stroke(); }
      outlineShape(g, () => { g.beginPath(); g.roundRect(24, 18, cw - 48, 62, 31); }, scCol, outCol, 11, () => {
        g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(46, 20, 18, 58); g.fillRect(108, 20, 18, 58); g.fillRect(172, 20, 18, 58);
      });
    });
    scarfGroup.add(cardMesh(scTex, 0.88, 0.58, { y: torH * 0.72, z: 0.036, lit: true }));
    torso.add(scarfGroup);
  }

  // --- 2-segment bent-elbow arms (eL < 0 curls INWARD across chest, eR < 0 curls INWARD across chest!) ---
  const arms = [], elbows = [], hands = [];
  const upArmTex = canvasTex(110, 150, (g, cw, ch) => {
    outlineShape(g, () => { g.beginPath(); g.roundRect(22, 10, cw - 44, ch - 20, 32); }, sleeve, outCol, LW, () => cylShade(g, cw, ch, sleeve));
  });
  const makeForeArmTex = side => canvasTex(120, 160, (g, cw, ch) => {
    const slEnd = o.shortSleeve ? 26 : 86;
    outlineShape(g, () => { g.beginPath(); g.roundRect(26, slEnd - 16, cw - 52, ch - slEnd - 18, 26); }, skin, outCol, LW, () => cylShade(g, cw, ch, skin));
    outlineShape(g, () => { g.beginPath(); g.arc(cw / 2, ch - 34, 27, 0, 2 * PI); }, '#ffffff', outCol, LW, () => {
      g.fillStyle = 'rgba(155,148,188,0.22)'; g.beginPath(); g.arc(cw / 2 + 8, ch - 28, 20, 0, 2 * PI); g.fill();
    });
    outlineShape(g, () => { g.beginPath(); g.ellipse(cw / 2 - side * 22, ch - 38, 12, 9, side * 0.35, 0, 2 * PI); }, '#ffffff', outCol, 8);
    if (!o.shortSleeve) {
      outlineShape(g, () => { g.beginPath(); g.roundRect(24, 10, cw - 48, slEnd, 28); }, sleeve, outCol, LW, () => {
        cylShade(g, cw, ch, sleeve);
        if (o.zipper) { g.fillStyle = '#ffffff'; g.fillRect(0, slEnd - 18, cw, 20); }
      });
    }
  });
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.32 * s, torH * 0.76, 0.026); torso.add(p);
    p.add(cardMesh(upArmTex, 0.27, 0.48, { y: -0.19, lit: true, castShadow: true }));
    const el = new THREE.Group(); el.position.set(0, -0.36, 0.008); p.add(el);
    el.add(cardMesh(makeForeArmTex(s), 0.28, 0.48, { y: -0.20, lit: true, castShadow: true }));
    const mk = new THREE.Group(); mk.position.set(0, -0.36, 0.032); el.add(mk);
    arms.push(p); elbows.push(el); hands.push(mk);
  }

  // --- volumetric cel-shaded round head (sun highlight + cool bottom crescent + real 3D light!) ---
  const head = new THREE.Group(); head.position.set(0, torH * 0.88, 0); torso.add(head);
  const hw = 1.12, hh = 1.00;
  const hm = new THREE.Mesh(new THREE.PlaneGeometry(hw * 0.92, hh * 0.90), basic(0xffffff, { visible: false }));
  hm.position.y = hh * 0.48; head.add(hm);

  if (hs !== 'bald' && hs !== 'none') {
    const bkTex = canvasTex(360, 340, (g, cw, ch) => {
      if (hs === 'grandpa') {
        for (const s of [-1, 1]) outlineShape(g, () => {
          g.beginPath(); const cx = cw / 2 + s * 116, cy = ch * 0.48;
          g.arc(cx, cy - 22, 28, 0, 2 * PI); g.arc(cx + s * 14, cy + 4, 30, 0, 2 * PI); g.arc(cx + s * 2, cy + 28, 25, 0, 2 * PI);
        }, hair, outCol, 11);
      } else if (hs === 'headscarf') {
        outlineShape(g, () => { g.beginPath(); g.ellipse(cw / 2, ch * 0.48, 134, 120, 0, 0, 2 * PI); }, hex(o.scarfCol || 0x2b8c78), outCol, 12);
      } else {
        outlineShape(g, () => { g.beginPath(); g.ellipse(cw / 2, ch * 0.48, 128, 116, 0, 0, 2 * PI); }, hair, outCol, 12);
      }
    });
    head.add(cardMesh(bkTex, hw * 1.14, hh * 1.12, { y: hh * 0.49, z: -0.042, lit: true }));
  }

  const drawHeadShape = (g, cw, ch) => { g.beginPath(); g.ellipse(cw / 2, ch / 2, cw * 0.42, ch * 0.42, 0, 0, 2 * PI); };
  const headTex = canvasTex(360, 320, (g, cw, ch) => {
    outlineShape(g, () => drawHeadShape(g, cw, ch), skin, outCol, 13, () => {
      // soft 3D sphere shading gradient
      const sg = g.createRadialGradient(cw * 0.36, ch * 0.28, 16, cw * 0.5, ch * 0.52, cw * 0.50);
      sg.addColorStop(0, 'rgba(255,255,255,0.45)');
      sg.addColorStop(0.58, 'rgba(255,255,255,0)');
      sg.addColorStop(1, 'rgba(135,128,175,0.28)');
      g.fillStyle = sg; g.fillRect(0, 0, cw, ch);
      // glossy top dome highlight
      g.fillStyle = 'rgba(255,255,255,0.68)'; g.beginPath(); g.ellipse(cw * 0.34, ch * 0.24, 34, 15, -0.35, 0, 2 * PI); g.fill();
    });
  });
  head.add(cardMesh(headTex, hw, hh, { y: hh * 0.48, z: 0.045, frontOnly: true, lit: true, castShadow: true }));

  const backHeadTex = canvasTex(360, 320, (g, cw, ch) => {
    const fill = (hs === 'bald' || hs === 'none' || hs === 'grandpa') ? skin : (hs === 'headscarf' ? hex(o.scarfCol || 0x2b8c78) : hair);
    outlineShape(g, () => drawHeadShape(g, cw, ch), fill, outCol, 13, () => {
      const sg = g.createRadialGradient(cw * 0.36, ch * 0.28, 14, cw * 0.5, ch * 0.54, cw * 0.52);
      sg.addColorStop(0, 'rgba(255,255,255,0.32)');
      sg.addColorStop(1, 'rgba(120,115,165,0.30)');
      g.fillStyle = sg; g.fillRect(0, 0, cw, ch);
    });
  });
  const backHead = cardMesh(backHeadTex, hw, hh, { y: hh * 0.48, z: 0.042, frontOnly: true, lit: true, castShadow: true });
  backHead.rotation.y = PI; head.add(backHead);

  if (o.beard) {
    const bCol = hex(typeof o.beard === 'string' || typeof o.beard === 'number' ? o.beard : 0xf4f4f8);
    const beardTex = canvasTex(340, 240, (g, cw, ch) => {
      outlineShape(g, () => {
        g.beginPath(); g.moveTo(46, 26); g.quadraticCurveTo(cw * 0.5, 42, cw - 46, 26);
        g.bezierCurveTo(cw - 36, ch * 0.72, cw * 0.72, ch - 18, cw / 2, ch - 12);
        g.bezierCurveTo(cw * 0.28, ch - 18, 36, ch * 0.72, 46, 26); g.closePath();
      }, bCol, outCol, 12, () => {
        g.fillStyle = 'rgba(145,138,182,0.22)'; g.fillRect(0, ch - 82, cw, 82);
      });
    });
    head.add(cardMesh(beardTex, hw * 0.88, hh * 0.58, { y: hh * 0.14, z: 0.052, frontOnly: true, lit: true }));
  }

  const face = faceSlot(hw * 0.86, 0.058, hh * 0.46, skin, outCol, true);
  head.add(face.mesh);

  if (o.glasses) {
    const gCol = hex(typeof o.glasses === 'string' || typeof o.glasses === 'number' ? o.glasses : 0xdca024);
    const glTex = canvasTex(380, 170, (g, cw, ch) => {
      g.strokeStyle = gCol; g.lineWidth = 9; g.beginPath(); g.moveTo(cw / 2 - 20, ch * 0.50); g.lineTo(cw / 2 + 20, ch * 0.50); g.stroke();
      for (const s of [-1, 1]) {
        const cx = cw / 2 + s * 66, cy = ch * 0.50;
        g.fillStyle = 'rgba(225,240,255,0.22)'; g.beginPath(); g.arc(cx, cy, 46, 0, 2 * PI); g.fill();
        g.strokeStyle = outCol; g.lineWidth = 13; g.stroke(); g.strokeStyle = gCol; g.lineWidth = 8; g.stroke();
      }
    });
    head.add(cardMesh(glTex, hw * 0.86, hh * 0.40, { y: hh * 0.48, z: 0.068, frontOnly: true, alphaTest: 0, depthWrite: false }));
  }

  if (hs !== 'bald' && hs !== 'none' && hs !== 'grandpa') {
    const fgTex = canvasTex(360, 210, (g, cw, ch) => {
      if (hs === 'headscarf') {
        const scCol = hex(o.scarfCol || 0x2b8c78);
        outlineShape(g, () => {
          g.beginPath(); g.arc(cw / 2, ch * 0.88, 138, PI, 0);
          g.quadraticCurveTo(cw * 0.5, ch * 0.52, cw / 2 - 138, ch * 0.88); g.closePath();
        }, scCol, outCol, 12, () => {
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(cw * 0.36, 52, 54, 18, -0.25, 0, 2 * PI); g.fill();
          g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(72 + i * 27, 94 - Math.sin(i / 8 * PI) * 28, 5, 0, 2 * PI); g.fill(); }
        });
      } else {
        outlineShape(g, () => {
          g.beginPath(); g.moveTo(42, ch * 0.80); g.quadraticCurveTo(36, ch * 0.14, cw / 2, 18);
          g.quadraticCurveTo(cw - 36, ch * 0.14, cw - 42, ch * 0.80);
          g.quadraticCurveTo(cw * 0.68, ch * 0.54, cw / 2, ch * 0.64);
          g.quadraticCurveTo(cw * 0.32, ch * 0.54, 42, ch * 0.80); g.closePath();
        }, hair, outCol, 12);
      }
    });
    head.add(cardMesh(fgTex, hw * 1.02, hh * 0.60, { y: hh * 0.78, z: 0.072, frontOnly: true, lit: true }));
  }

  const party = new THREE.Group(); party.visible = false; head.add(party);
  if (o.small) root.scale.setScalar(0.84);
  const rig = { root, hips, torso, head, hm, arms, elbows, hands, legs, knees, party, scarf: scarfGroup, kind: 'human' };
  rig.pose = (p = {}) => {
    arms[0].rotation.set(p.aLx ?? 0, 0, p.aLz ?? 0.12);
    arms[1].rotation.set(p.aRx ?? 0, 0, -(p.aRz ?? 0.12));
    elbows[0].rotation.set(0, 0, p.eL ?? 0);
    elbows[1].rotation.set(0, 0, -(p.eR ?? 0));
    if (p.sit) {
      hips.position.y = 0.68 + (p.y ?? 0);
      legs.forEach((lg, i) => {
        lg.rotation.set(0, 0, 0);
        lg.userData.thigh.scale.set(1, 0.48, 1); lg.userData.thigh.position.y = -0.10;
        knees[i].position.set(0, -0.18, 0.12); knees[i].rotation.set(0, 0, 0);
      });
    } else {
      hips.position.y = 0.88 + (p.y ?? 0);
      legs[0].rotation.set(p.lL ?? 0, 0, p.lLz ?? 0); legs[1].rotation.set(p.lR ?? 0, 0, -(p.lRz ?? 0));
      legs.forEach((lg, i) => {
        lg.userData.thigh.scale.set(1, 1, 1); lg.userData.thigh.position.y = -0.21;
        knees[i].position.set(0, -0.40, 0.005); knees[i].rotation.set(i === 0 ? (p.kL ?? 0) : (p.kR ?? 0), 0, 0);
      });
    }
    torso.rotation.set(p.tx ?? 0, p.ty ?? 0, p.tz ?? 0);
    head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);
  };
  const bs = hash(ACT.length + 11);
  rig.face = o2 => {
    o2 = { ...(o.faceDef || {}), ...(o2 || {}) };
    if ((!o2.eyes || o2.eyes === 'normal') && ((T * 0.45 + bs) % 1) < 0.042) o2.eyes = 'closed';
    face.set(o2);
  };
  rig.pose(); ACT.push(rig); return rig;
}

// Keep held props 100% upright & locked to hand world position (no tilted sideways props!)
function holdUpright(prop, rig, handIdx = 0, ox = 0, oy = 0, oz = 0.10) {
  scene.add(prop); prop.visible = true;
  scene.updateMatrixWorld(true);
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

// ---------- overlay (clean: NO captions, NO SFX words!) ----------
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
