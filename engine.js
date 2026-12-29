import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORDS, CHUNKS, ENV, AUDIO_DUR } from './data.js';
let T = 0;

// Landscape 16:9 -> renders crisp 1920x1080 (W*1.5 x H*1.5)
const W = 1280, H = 720, V3 = THREE.Vector3, PI = Math.PI;
const out = document.getElementById('out'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W * 1.5, H * 1.5); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 800);
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- look ----------
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mc = {}; const toon = c => mc[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.03 });
const oc = {};
function olMat(th) {
  if (oc[th]) return oc[th];
  const m = new THREE.MeshBasicMaterial({ color: 0x31215a, side: THREE.BackSide });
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
function sign(text, w, h, bg, fg, px, dbl = false) {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (g, cw, ch) => {
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#31215a'; g.lineWidth = 18; g.strokeRect(9, 9, cw - 18, ch - 18);
    g.fillStyle = fg; g.font = `900 ${px}px InterB, Arial Black, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + 6);
  });
  const mat = basic(0xe8e8e8, { map: tex, side: dbl ? THREE.DoubleSide : THREE.FrontSide });
  const grp = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); grp.add(a);
  if (dbl) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(0xe8e8e8, { map: tex })); b.rotation.y = PI; b.position.z = -0.01; grp.add(b); a.material = basic(0xe8e8e8, { map: tex }); }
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
const DEF_OUT = '#31215a';

// ---------- cute 2.5D faces (crisp 512px) ----------
function drawFace(g, o, lidCol = '#fffbfe', outCol = DEF_OUT, eyeCol = '#2a1266') {
  g.save();
  g.clearRect(0, 0, 512, 512);
  g.scale(2, 2); // work in clean 0..256 design coordinates at 2x resolution
  const ey = o.ey ?? 118, ex = o.ex ?? 46, k = o.k ?? 1;
  const lx = (o.lx ?? 0) * 6, ly = (o.ly ?? 0) * 5;
  const eTop = shadeHex(eyeCol, -0.25), eBot = shadeHex(eyeCol, 0.34);

  // soft pink blush ovals (under outer corners of eyes)
  if (o.blush !== false) {
    for (const s of [-1, 1]) {
      const bx = 128 + s * (ex + 22 * k), by = ey + 28 * k;
      const bg = g.createRadialGradient(bx, by, 2, bx, by, 24 * k);
      bg.addColorStop(0, 'rgba(255,120,175,0.52)');
      bg.addColorStop(1, 'rgba(255,120,175,0)');
      g.fillStyle = bg;
      g.beginPath(); g.ellipse(bx, by, 24 * k, 13 * k, 0, 0, 2 * PI); g.fill();
    }
  }

  const eye = (x, s) => {
    const t = o.eyes ?? 'normal';
    g.strokeStyle = outCol; g.lineCap = 'round'; g.lineJoin = 'round';
    if (t === 'happy') {
      g.lineWidth = 9 * k;
      g.beginPath(); g.arc(x, ey + 9 * k, 16 * k, PI * 1.12, PI * 1.88); g.stroke();
      return;
    }
    if (t === 'closed' || t === 'sleepy') {
      g.lineWidth = 8.5 * k;
      g.beginPath(); g.arc(x, ey - 5 * k, 16 * k, PI * 0.16, PI * 0.84); g.stroke();
      return;
    }
    if (t === 'blink') {
      g.lineWidth = 8.5 * k;
      g.beginPath(); g.moveTo(x - 16 * k, ey); g.lineTo(x + 16 * k, ey); g.stroke();
      return;
    }
    if (t === 'wide') {
      g.fillStyle = '#ffffff'; g.lineWidth = 6 * k;
      g.beginPath(); g.ellipse(x, ey, 26 * k, 32 * k, 0, 0, 2 * PI); g.fill(); g.stroke();
      const eg = g.createLinearGradient(x, ey - 16 * k, x, ey + 18 * k);
      eg.addColorStop(0, eTop); eg.addColorStop(1, eBot);
      g.fillStyle = eg;
      g.beginPath(); g.ellipse(x + lx * 1.1, ey + ly * 1.1, 13 * k, 16 * k, 0, 0, 2 * PI); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(x + lx * 1.1 - 4 * k, ey + ly * 1.1 - 6 * k, 5.2 * k, 0, 2 * PI); g.fill();
      g.beginPath(); g.arc(x + lx * 1.1 + 5 * k, ey + ly * 1.1 + 6 * k, 2.3 * k, 0, 2 * PI); g.fill();
      return;
    }
    // glossy cute cartoon iris/pupil
    const rx = (o.rx ?? 18.5) * k, ry = (o.ry ?? 26.5) * k;
    const cx = x + lx, cy = ey + ly;
    const eg = g.createLinearGradient(cx, cy - ry, cx, cy + ry);
    eg.addColorStop(0, eTop); eg.addColorStop(0.55, eyeCol); eg.addColorStop(1, eBot);
    g.fillStyle = eg;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 2 * PI); g.fill();
    g.lineWidth = 4.2 * k; g.strokeStyle = outCol; g.stroke();

    // lower glossy lavender crescent
    g.fillStyle = 'rgba(182,135,255,0.48)';
    g.beginPath(); g.ellipse(cx + 1 * k, cy + ry * 0.42, rx * 0.56, ry * 0.28, 0, 0, 2 * PI); g.fill();

    // crisp white specular highlights
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(cx - rx * 0.28, cy - ry * 0.34, rx * 0.34, ry * 0.29, -0.25, 0, 2 * PI); g.fill();
    g.beginPath(); g.arc(cx + rx * 0.32, cy + ry * 0.30, rx * 0.16, 0, 2 * PI); g.fill();
    if (t === 'sparkle') {
      g.beginPath(); g.arc(cx + rx * 0.38, cy - ry * 0.20, rx * 0.12, 0, 2 * PI); g.fill();
    }
    if (t === 'half') {
      g.fillStyle = lidCol;
      g.fillRect(x - rx - 8 * k, ey - ry - 10 * k, (rx + 8 * k) * 2, ry * 0.96 + 8 * k);
      g.strokeStyle = outCol; g.lineWidth = 6.5 * k;
      g.beginPath(); g.moveTo(x - rx - 5 * k, ey - 3 * k); g.lineTo(x + rx + 5 * k, ey - 3 * k); g.stroke();
    }
    if (t === 'angry') {
      g.save();
      g.fillStyle = lidCol;
      g.beginPath();
      g.moveTo(x - s * (rx + 8 * k), ey - ry * 0.4);
      g.lineTo(x + s * (rx + 8 * k), ey - ry * 0.05);
      g.lineTo(x + s * (rx + 8 * k), ey - ry - 12 * k);
      g.lineTo(x - s * (rx + 8 * k), ey - ry - 12 * k);
      g.closePath(); g.fill();
      g.strokeStyle = outCol; g.lineWidth = 6.5 * k;
      g.beginPath(); g.moveTo(x - s * (rx + 5 * k), ey - ry * 0.4); g.lineTo(x + s * (rx + 5 * k), ey - ry * 0.05); g.stroke();
      g.restore();
    }
  };
  eye(128 - ex, -1); eye(128 + ex, 1);

  // eyebrows
  const br = o.brow;
  if (br) {
    const by = ey - 38 * k;
    g.strokeStyle = br === 'grandpa' ? outCol : outCol;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = 128 + s * ex; let yi = 0, yo = 0;
      if (br === 'up') yi = yo = -9 * k;
      if (br === 'angry') { yi = 10 * k; yo = -6 * k; }
      if (br === 'sad') { yi = -10 * k; yo = 6 * k; }
      if (br === 'flat') yi = yo = 4 * k;
      if (br === 'grandpa') {
        g.fillStyle = '#f3f1fa'; g.lineWidth = 4.5 * k;
        g.beginPath(); g.roundRect(x - 22 * k, by - 2 * k, 44 * k, 15 * k, 7 * k); g.fill(); g.stroke();
      } else {
        g.lineWidth = 7 * k;
        g.beginPath(); g.moveTo(x - s * 17 * k, by + yi); g.lineTo(x + s * 17 * k, by + yo); g.stroke();
      }
    }
  }

  // mouth
  const my = o.my ?? 168, m = o.mouth ?? 'smile';
  g.fillStyle = '#6c244b'; g.strokeStyle = outCol; g.lineWidth = 6.5 * k; g.lineCap = 'round'; g.lineJoin = 'round';
  if (m === 'smile') { g.beginPath(); g.arc(128, my - 18 * k, 22 * k, PI * 0.22, PI * 0.78); g.stroke(); }
  if (m === 'tiny') { g.beginPath(); g.arc(128, my - 12 * k, 12 * k, PI * 0.2, PI * 0.8); g.stroke(); }
  if (m === 'frown') { g.beginPath(); g.arc(128, my + 20 * k, 20 * k, PI * 1.22, PI * 1.78); g.stroke(); }
  if (m === 'flat') { g.beginPath(); g.moveTo(128 - 18 * k, my); g.lineTo(128 + 18 * k, my); g.stroke(); }
  if (m === 'smirk') { g.beginPath(); g.moveTo(128 - 14 * k, my + 2 * k); g.quadraticCurveTo(128 + 6 * k, my + 6 * k, 128 + 19 * k, my - 6 * k); g.stroke(); }
  if (m === 'cat') {
    g.beginPath(); g.arc(128 - 9 * k, my - 2 * k, 9 * k, PI * 0.1, PI * 0.9);
    g.arc(128 + 9 * k, my - 2 * k, 9 * k, PI * 0.1, PI * 0.9); g.stroke();
  }
  if (m === 'wavy') {
    g.beginPath();
    for (let i = 0; i <= 6; i++) { const x = 128 - 24 * k + i * 8 * k, y = my + (i % 2 ? -5 : 5) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  if (m === 'o') {
    g.fillStyle = '#5f1d45';
    g.beginPath(); g.ellipse(128, my, 10.5 * k, 13.5 * k, 0, 0, 2 * PI); g.fill(); g.stroke();
    g.fillStyle = '#ff7da4';
    g.beginPath(); g.ellipse(128, my + 5 * k, 6 * k, 4.5 * k, 0, 0, 2 * PI); g.fill();
  }
  if (m === 'talk') {
    g.beginPath(); g.ellipse(128, my, 17 * k, 9 * k, 0, 0, 2 * PI); g.fill(); g.stroke();
  }
  if (m === 'grin' || m === 'laugh' || m === 'open') {
    const hgt = m === 'grin' ? 18 : m === 'laugh' ? 32 : 24;
    g.beginPath();
    g.moveTo(128 - 30 * k, my - 8 * k);
    g.quadraticCurveTo(128, my - 12 * k, 128 + 30 * k, my - 8 * k);
    g.quadraticCurveTo(128 + 24 * k, my + hgt * k, 128, my + hgt * k);
    g.quadraticCurveTo(128 - 24 * k, my + hgt * k, 128 - 30 * k, my - 8 * k);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(128 - 22 * k, my - 7.5 * k, 44 * k, 6.5 * k);
    if (m !== 'grin') { g.fillStyle = '#ff7ca5'; g.beginPath(); g.ellipse(128, my + hgt * k - 7 * k, 13 * k, 5.5 * k, 0, 0, 2 * PI); g.fill(); }
  }

  // tears / sweat / bandage
  if (o.tear) {
    g.fillStyle = 'rgba(110,196,255,0.92)';
    for (const s of [-1, 1]) {
      g.beginPath(); g.roundRect(128 + s * ex - 6 * k, ey + 18 * k, 12 * k, 68 * k, 6 * k); g.fill();
      g.strokeStyle = outCol; g.lineWidth = 3 * k; g.stroke();
    }
  }
  if (o.sweat) {
    g.fillStyle = '#8ad6ff'; g.strokeStyle = outCol; g.lineWidth = 4 * k;
    g.beginPath(); g.moveTo(208, 42); g.quadraticCurveTo(226, 78, 208, 86); g.quadraticCurveTo(190, 78, 208, 42); g.fill(); g.stroke();
  }
  if (o.bandage) {
    g.save(); g.translate(194, 60); g.rotate(0.55); g.fillStyle = '#f8d8b6'; g.strokeStyle = outCol; g.lineWidth = 4;
    for (const r of [0, PI / 2]) { g.save(); g.rotate(r); g.beginPath(); g.roundRect(-30, -9, 60, 18, 5); g.fill(); g.stroke(); g.restore(); }
    g.restore();
  }
  g.restore();
}

function faceSlot(size, z, y = 0, lid = '#fffbfe', outCol = DEF_OUT, eyeCol = '#2a1266', frontOnly = false) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    basic(0xffffff, { map: tex, transparent: true, depthWrite: false, side: frontOnly ? THREE.FrontSide : THREE.DoubleSide })
  );
  mesh.position.set(0, y, z);
  const set = (o = {}) => { drawFace(c.getContext('2d'), o, lid, outCol, eyeCol); tex.needsUpdate = true; };
  set(); return { mesh, set };
}

// ---------- 2.5D cute cartoon card builders ----------
function cardMesh(tex, w, h, { x = 0, y = 0, z = 0, frontOnly = false, alphaTest = 0.08, depthWrite = true } = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    basic(0xffffff, { map: tex, transparent: true, alphaTest, depthWrite, side: frontOnly ? THREE.FrontSide : THREE.DoubleSide })
  );
  m.position.set(x, y, z);
  return m;
}
function outlineShape(g, drawPath, fill, outCol, lw = 14, innerShade = null) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  drawPath();
  g.fillStyle = fill; g.fill();
  if (innerShade) {
    g.save();
    g.clip();
    innerShade();
    g.restore();
  }
  drawPath();
  g.lineWidth = lw; g.strokeStyle = outCol; g.stroke();
  g.restore();
}

const softShadowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2 - 4);
  gr.addColorStop(0, 'rgba(38,24,78,0.34)');
  gr.addColorStop(0.65, 'rgba(38,24,78,0.16)');
  gr.addColorStop(1, 'rgba(38,24,78,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

// ---------- 2.5D cute cartoon characters ----------
const ACT = [];
function human(o) {
  const skin = hex(o.skin ?? 0xfff8fa);
  const shirt = hex(o.shirt ?? 0x6f8bf0);
  const sleeve = hex(o.sleeve ?? o.shirt ?? 0x6f8bf0);
  const pants = hex(o.pants ?? 0x4b537a);
  const shoe = hex(o.shoe ?? o.pants ?? 0x3b4266);
  const hair = hex(o.hair ?? 0x4d3228);
  const outCol = hex(o.outline ?? DEF_OUT);
  const eyeCol = hex(o.eyeCol ?? '#2a1266');
  const isBaby = !!o.baby;
  const hs = o.hairStyle ?? (isBaby ? 'tuft' : 'messy');
  const LW = 13;

  const root = new THREE.Group(); root.name = o.name;
  // subtle grounded contact shadow disc
  const shd = new THREE.Mesh(
    new THREE.PlaneGeometry(isBaby ? 1.05 : 1.38, isBaby ? 0.56 : 0.72),
    basic(0xffffff, { map: softShadowTex, transparent: true, depthWrite: false })
  );
  shd.rotation.x = -PI / 2; shd.position.y = 0.015; root.add(shd);

  const hips = new THREE.Group(); hips.position.y = isBaby ? 0.62 : 0.90; root.add(hips);

  // --- legs (flat cute rounded capsules with shoes) ---
  const legs = [];
  const legW = 0.42, legH = isBaby ? 0.62 : 0.94;
  const legTex = canvasTex(140, 260, (g, cw, ch) => {
    outlineShape(g, () => {
      g.beginPath(); g.roundRect(24, 16, cw - 48, ch - 68, 42);
    }, pants, outCol, LW, () => {
      g.fillStyle = 'rgba(49,33,90,0.12)'; g.fillRect(0, ch - 110, cw, 60);
    });
    // cute rounded shoe cuff
    outlineShape(g, () => {
      g.beginPath(); g.roundRect(16, ch - 66, cw - 32, 50, [18, 18, 28, 28]);
    }, shoe, outCol, LW, () => {
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(20, ch - 60, cw - 40, 12);
    });
  });
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set((isBaby ? 0.16 : 0.21) * s, 0, -0.018); hips.add(p);
    const leg = cardMesh(legTex, legW, legH, { y: -legH / 2 + 0.08 });
    p.add(leg);
    legs.push(p);
  }

  // --- torso (plump rounded cartoon sweater/hoodie/onesie/cardigan) ---
  const torso = new THREE.Group(); hips.add(torso);
  const torW = isBaby ? 1.02 : 1.06, torH = isBaby ? 0.86 : 1.02;
  const torsoTex = canvasTex(320, 320, (g, cw, ch) => {
    outlineShape(g, () => {
      g.beginPath();
      g.moveTo(cw * 0.26, 26);
      g.quadraticCurveTo(cw * 0.5, 10, cw * 0.74, 26);
      g.quadraticCurveTo(cw * 0.90, ch * 0.35, cw * 0.88, ch - 34);
      g.quadraticCurveTo(cw * 0.5, ch - 6, cw * 0.12, ch - 34);
      g.quadraticCurveTo(cw * 0.10, ch * 0.35, cw * 0.26, 26);
      g.closePath();
    }, shirt, outCol, LW + 1, () => {
      // soft cool bottom shadow rim
      g.fillStyle = 'rgba(49,33,90,0.13)';
      g.fillRect(0, ch - 78, cw, 80);
      // knit/cardigan horizontal lines if sweater
      if (o.sweater) {
        g.strokeStyle = shadeHex(shirt, -0.22);
        g.lineWidth = 5;
        for (let y = 76; y < ch - 52; y += 26) {
          g.beginPath(); g.moveTo(20, y); g.lineTo(cw - 20, y); g.stroke();
        }
        // dark cardigan front trim & center slit
        g.strokeStyle = shadeHex(shirt, -0.35);
        g.lineWidth = 10;
        g.beginPath(); g.moveTo(cw * 0.5, 22); g.lineTo(cw * 0.5, ch - 18); g.stroke();
      }
      // sash
      if (o.sash) {
        g.fillStyle = hex(o.sash);
        g.save(); g.translate(cw / 2, ch / 2); g.rotate(-0.62);
        g.fillRect(-cw * 0.7, -20, cw * 1.4, 40);
        g.strokeStyle = outCol; g.lineWidth = 7; g.strokeRect(-cw * 0.7, -20, cw * 1.4, 40);
        g.restore();
      }
      // hoodie pocket
      if (o.hoodie) {
        outlineShape(g, () => {
          g.beginPath(); g.roundRect(cw * 0.26, ch * 0.58, cw * 0.48, ch * 0.24, 24);
        }, hex(o.hoodie), outCol, 8);
      }
      // collar
      if (isBaby) {
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(cw / 2, 34, 58, 22, 0, 0, 2 * PI); g.fill();
        g.strokeStyle = outCol; g.lineWidth = 8; g.stroke();
      } else {
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(cw / 2, 20, 34, 0.08 * PI, 0.92 * PI); g.fill();
        g.strokeStyle = outCol; g.lineWidth = 8; g.stroke();
      }
    });
    // cute cardigan buttons
    if (o.sweater) {
      g.fillStyle = '#f3d27a'; g.strokeStyle = outCol; g.lineWidth = 5;
      for (const y of [122, 178, 232]) {
        g.beginPath(); g.arc(cw / 2, y, 10, 0, 2 * PI); g.fill(); g.stroke();
      }
    }
  });
  torso.add(cardMesh(torsoTex, torW, torH, { y: torH * 0.46, z: 0.0 }));

  // --- arms & cute rounded mitten hands ---
  const arms = [], hands = [];
  const armW = isBaby ? 0.36 : 0.42, armH = isBaby ? 0.60 : 0.88;
  const makeArmTex = side => canvasTex(150, 280, (g, cw, ch) => {
    const slEnd = o.longSleeve || o.sweater ? ch * 0.68 : ch * 0.44;
    // skin lower arm
    outlineShape(g, () => {
      g.beginPath(); g.roundRect(30, slEnd - 30, cw - 60, ch - slEnd + 6, 36);
    }, skin, outCol, LW);
    // cute rounded mitten hand with tiny thumb bump
    outlineShape(g, () => {
      g.beginPath();
      g.ellipse(cw / 2, ch - 46, 38, 34, 0, 0, 2 * PI);
    }, skin, outCol, LW);
    outlineShape(g, () => {
      g.beginPath();
      g.ellipse(cw / 2 - side * 30, ch - 52, 16, 13, side * 0.4, 0, 2 * PI);
    }, skin, outCol, 9);
    // sleeve
    outlineShape(g, () => {
      g.beginPath(); g.roundRect(22, 14, cw - 44, slEnd, 42);
    }, sleeve, outCol, LW, () => {
      if (o.sweater) {
        g.strokeStyle = shadeHex(sleeve, -0.24); g.lineWidth = 5;
        for (let y = 44; y < slEnd - 12; y += 22) { g.beginPath(); g.moveTo(16, y); g.lineTo(cw - 16, y); g.stroke(); }
      }
      g.fillStyle = shadeHex(sleeve, -0.14); g.fillRect(0, slEnd - 16, cw, 34);
    });
  });
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set((isBaby ? 0.40 : 0.43) * s, torH * 0.80, 0.022); torso.add(p);
    const arm = cardMesh(makeArmTex(s), armW, armH, { y: -armH * 0.40 });
    p.add(arm);
    const mk = new THREE.Group(); mk.position.set(0, -armH * 0.72, 0.02); p.add(mk);
    arms.push(p); hands.push(mk);
  }

  // --- head (big adorable rounded chibi cartoon head!) ---
  const head = new THREE.Group(); head.position.set(0, torH * 0.86, 0); torso.add(head);
  const hw = isBaby ? 1.24 : 1.18, hh = isBaby ? 1.06 : 1.02;
  // keeping a lightweight ref mesh for headBox() accuracy
  const hm = new THREE.Mesh(
    new THREE.PlaneGeometry(hw * 0.92, hh * 0.90),
    basic(0xffffff, { visible: false })
  );
  hm.position.y = hh * 0.46; head.add(hm);

  // hair back layer (visible behind head & when viewed from behind!)
  if (hs !== 'none' && hs !== 'tuft' && hs !== 'bald') {
    const bkTex = canvasTex(360, 360, (g, cw, ch) => {
      if (hs === 'grandpa') {
        // fluffy curly grandpa side tufts left & right!
        for (const s of [-1, 1]) {
          outlineShape(g, () => {
            g.beginPath();
            const cx = cw / 2 + s * 124, cy = ch * 0.46;
            g.arc(cx, cy - 28, 34, 0, 2 * PI);
            g.arc(cx + s * 18, cy + 2, 36, 0, 2 * PI);
            g.arc(cx + s * 4, cy + 34, 30, 0, 2 * PI);
          }, hair, outCol, 12);
        }
      } else if (hs === 'long') {
        outlineShape(g, () => {
          g.beginPath(); g.roundRect(28, 28, cw - 56, ch - 38, [130, 130, 76, 76]);
        }, hair, outCol, 14, () => {
          g.fillStyle = 'rgba(49,33,90,0.14)'; g.fillRect(0, ch - 110, cw, 110);
        });
      } else if (hs === 'bun') {
        outlineShape(g, () => { g.beginPath(); g.arc(cw / 2, 58, 56, 0, 2 * PI); }, hair, outCol, 14);
        outlineShape(g, () => { g.beginPath(); g.ellipse(cw / 2, ch * 0.46, 132, 118, 0, 0, 2 * PI); }, hair, outCol, 14);
      } else {
        outlineShape(g, () => { g.beginPath(); g.ellipse(cw / 2, ch * 0.46, 132, 118, 0, 0, 2 * PI); }, hair, outCol, 14);
      }
    });
    head.add(cardMesh(bkTex, hw * 1.18, hh * 1.16, { y: hh * 0.48, z: -0.042 }));
  }

  // main chibi head card (plump rounded shape + soft cool lavender bottom shadow + crisp indigo outline)
  const drawHeadSilhouette = (g, cw, ch) => {
    g.beginPath();
    g.moveTo(cw / 2, 34);
    g.bezierCurveTo(cw * 0.86, 34, cw - 28, ch * 0.28, cw - 28, ch * 0.56);
    g.bezierCurveTo(cw - 28, ch - 26, cw * 0.82, ch - 20, cw / 2, ch - 20);
    g.bezierCurveTo(cw * 0.18, ch - 20, 28, ch - 26, 28, ch * 0.56);
    g.bezierCurveTo(28, ch * 0.28, cw * 0.14, 34, cw / 2, 34);
    g.closePath();
  };
  const headTex = canvasTex(380, 340, (g, cw, ch) => {
    outlineShape(g, () => drawHeadSilhouette(g, cw, ch), skin, outCol, 14, () => {
      // soft subtle shadow on lower cheek edge
      const sh = g.createLinearGradient(0, ch * 0.58, 0, ch);
      sh.addColorStop(0, 'rgba(130,115,180,0)');
      sh.addColorStop(1, 'rgba(110,95,165,0.16)');
      g.fillStyle = sh; g.fillRect(0, ch * 0.58, cw, ch * 0.44);
      // gentle glossy dome shine
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath(); g.ellipse(cw * 0.34, ch * 0.23, 38, 18, -0.35, 0, 2 * PI); g.fill();
    });
  });
  head.add(cardMesh(headTex, hw, hh, { y: hh * 0.48, z: 0.045, frontOnly: true }));

  // clean back-of-head card so characters look tidy if rotated away
  const backHeadTex = canvasTex(380, 340, (g, cw, ch) => {
    const fill = (hs === 'none' || hs === 'tuft' || hs === 'bald' || hs === 'grandpa') ? skin : hair;
    outlineShape(g, () => drawHeadSilhouette(g, cw, ch), fill, outCol, 14, () => {
      g.fillStyle = 'rgba(49,33,90,0.12)'; g.fillRect(0, ch * 0.65, cw, ch * 0.35);
    });
  });
  const backHead = cardMesh(backHeadTex, hw, hh, { y: hh * 0.48, z: 0.042, frontOnly: true });
  backHead.rotation.y = PI;
  head.add(backHead);

  // crisp 2.5D face layer (FrontSide so no reversed eyes on back of head!)
  const face = faceSlot(hw * 0.88, 0.056, hh * 0.47, skin, outCol, eyeCol, true);
  head.add(face.mesh);

  // optional fluffy grandpa beard & mustache
  if (o.beard) {
    const bCol = hex(typeof o.beard === 'string' || typeof o.beard === 'number' ? o.beard : 0xf4f2fa);
    const beardTex = canvasTex(360, 280, (g, cw, ch) => {
      outlineShape(g, () => {
        g.beginPath();
        g.moveTo(64, 34);
        g.quadraticCurveTo(cw * 0.5, 58, cw - 64, 34);
        g.bezierCurveTo(cw - 44, ch * 0.46, cw * 0.66, ch - 30, cw * 0.5, ch - 12);
        g.bezierCurveTo(cw * 0.34, ch - 30, 44, ch * 0.46, 64, 34);
        g.closePath();
      }, bCol, outCol, 13, () => {
        g.strokeStyle = 'rgba(130,120,175,0.28)'; g.lineWidth = 6;
        for (const dx of [-52, -24, 0, 24, 52]) {
          g.beginPath(); g.moveTo(cw / 2 + dx, 58); g.quadraticCurveTo(cw / 2 + dx * 0.65, ch * 0.68, cw / 2 + dx * 0.2, ch - 26); g.stroke();
        }
      });
    });
    head.add(cardMesh(beardTex, hw * 0.86, hh * 0.72, { y: -hh * 0.03, z: 0.062, frontOnly: true }));
  }
  if (o.mustache) {
    const mCol = hex(typeof o.mustache === 'string' || typeof o.mustache === 'number' ? o.mustache : 0xf4f2fa);
    const musTex = canvasTex(280, 120, (g, cw, ch) => {
      for (const s of [-1, 1]) {
        outlineShape(g, () => {
          g.beginPath();
          g.moveTo(cw / 2, ch * 0.38);
          g.quadraticCurveTo(cw / 2 + s * 66, ch * 0.14, cw / 2 + s * 98, ch * 0.62);
          g.quadraticCurveTo(cw / 2 + s * 54, ch * 0.88, cw / 2, ch * 0.62);
          g.closePath();
        }, mCol, outCol, 11);
      }
    });
    head.add(cardMesh(musTex, hw * 0.66, hh * 0.26, { y: hh * 0.27, z: 0.066, frontOnly: true }));
  }

  // optional round gold glasses (like grandpa in the clip!)
  if (o.glasses) {
    const gCol = hex(typeof o.glasses === 'string' || typeof o.glasses === 'number' ? o.glasses : 0xdca024);
    const glTex = canvasTex(380, 180, (g, cw, ch) => {
      g.strokeStyle = gCol; g.lineWidth = 10; g.lineCap = 'round';
      // bridge & temples
      g.beginPath(); g.moveTo(cw / 2 - 22, ch * 0.50); g.quadraticCurveTo(cw / 2, ch * 0.38, cw / 2 + 22, ch * 0.50); g.stroke();
      g.beginPath(); g.moveTo(12, ch * 0.44); g.lineTo(54, ch * 0.48); g.stroke();
      g.beginPath(); g.moveTo(cw - 12, ch * 0.44); g.lineTo(cw - 54, ch * 0.48); g.stroke();
      // lenses
      for (const s of [-1, 1]) {
        const cx = cw / 2 + s * 74, cy = ch * 0.50;
        g.fillStyle = 'rgba(220,238,255,0.22)';
        g.beginPath(); g.arc(cx, cy, 52, 0, 2 * PI); g.fill();
        g.strokeStyle = outCol; g.lineWidth = 15; g.stroke();
        g.strokeStyle = gCol; g.lineWidth = 9; g.stroke();
        // subtle lens shine
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 5;
        g.beginPath(); g.arc(cx, cy, 38, PI * 1.15, PI * 1.48); g.stroke();
      }
    });
    head.add(cardMesh(glTex, hw * 0.90, hh * 0.44, { y: hh * 0.51, z: 0.068, frontOnly: true, alphaTest: 0, depthWrite: false }));
  }

  // front hair bangs / cute single baby tuft / cap
  if (hs !== 'none' && hs !== 'bald' && hs !== 'grandpa') {
    const fgTex = canvasTex(380, 220, (g, cw, ch) => {
      if (hs === 'tuft') {
        outlineShape(g, () => {
          g.beginPath();
          g.moveTo(cw * 0.48, ch - 26);
          g.bezierCurveTo(cw * 0.42, ch * 0.45, cw * 0.64, ch * 0.16, cw * 0.54, 18);
          g.bezierCurveTo(cw * 0.72, ch * 0.24, cw * 0.62, ch * 0.62, cw * 0.55, ch - 24);
          g.closePath();
        }, hair, outCol, 12);
      } else if (hs === 'cap') {
        const capCol = hex(o.capCol ?? 0x22a6f2);
        outlineShape(g, () => {
          g.beginPath(); g.ellipse(cw / 2, ch * 0.72, 152, 88, 0, PI, 0); g.closePath();
        }, capCol, outCol, 14, () => {
          g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(cw * 0.36, ch * 0.44, 48, 22, -0.2, 0, 2 * PI); g.fill();
        });
        outlineShape(g, () => {
          g.beginPath(); g.roundRect(cw * 0.18, ch * 0.66, cw * 0.66, 36, 18);
        }, shadeHex(capCol, -0.18), outCol, 12);
      } else if (hs === 'messy') {
        outlineShape(g, () => {
          g.beginPath();
          g.moveTo(36, ch * 0.84);
          g.quadraticCurveTo(22, ch * 0.26, cw * 0.28, ch * 0.18);
          g.lineTo(cw * 0.36, 16);
          g.lineTo(cw * 0.48, ch * 0.22);
          g.lineTo(cw * 0.60, 20);
          g.lineTo(cw * 0.70, ch * 0.24);
          g.quadraticCurveTo(cw - 22, ch * 0.32, cw - 36, ch * 0.84);
          g.lineTo(cw * 0.76, ch * 0.62);
          g.lineTo(cw * 0.64, ch * 0.80);
          g.lineTo(cw * 0.50, ch * 0.60);
          g.lineTo(cw * 0.36, ch * 0.78);
          g.lineTo(cw * 0.22, ch * 0.62);
          g.closePath();
        }, hair, outCol, 13, () => {
          g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(cw * 0.38, ch * 0.42, 48, 16, -0.12, 0, 2 * PI); g.fill();
        });
      } else {
        // slick / long / bun neat bangs
        outlineShape(g, () => {
          g.beginPath();
          g.moveTo(36, ch * 0.82);
          g.quadraticCurveTo(30, ch * 0.14, cw / 2, 18);
          g.quadraticCurveTo(cw - 30, ch * 0.14, cw - 36, ch * 0.82);
          g.quadraticCurveTo(cw * 0.70, ch * 0.56, cw / 2, ch * 0.66);
          g.quadraticCurveTo(cw * 0.30, ch * 0.56, 36, ch * 0.82);
          g.closePath();
        }, hair, outCol, 13, () => {
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(cw * 0.38, ch * 0.36, 52, 16, -0.16, 0, 2 * PI); g.fill();
        });
      }
    });
    const fy = hs === 'tuft' ? hh * 1.12 : hh * 0.84;
    head.add(cardMesh(fgTex, hw * 1.04, hh * 0.64, { y: fy, z: 0.072, frontOnly: true }));
  }

  // optional top hat
  if (o.hat === 'top') {
    const hatTex = canvasTex(280, 240, (g, cw, ch) => {
      outlineShape(g, () => { g.beginPath(); g.roundRect(54, 18, cw - 108, ch - 66, 18); }, '#272440', outCol, 12);
      g.fillStyle = '#c83f4f'; g.fillRect(58, ch - 82, cw - 116, 28);
      g.strokeStyle = outCol; g.lineWidth = 8; g.strokeRect(58, ch - 82, cw - 116, 28);
      outlineShape(g, () => { g.beginPath(); g.roundRect(14, ch - 52, cw - 28, 34, 17); }, '#272440', outCol, 12);
    });
    head.add(cardMesh(hatTex, hw * 1.02, hh * 0.86, { y: hh * 1.16, z: 0.076 }));
  }

  // optional party hat (toggled by rig.party.visible)
  const party = new THREE.Group();
  {
    const pCol = hex(o.partyCol ?? 0xff5fa8);
    const pTex = canvasTex(200, 220, (g, cw, ch) => {
      outlineShape(g, () => {
        g.beginPath(); g.moveTo(cw / 2, 42); g.lineTo(cw - 32, ch - 24); g.lineTo(32, ch - 24); g.closePath();
      }, pCol, outCol, 12);
      outlineShape(g, () => { g.beginPath(); g.arc(cw / 2, 34, 24, 0, 2 * PI); }, '#ffe14a', outCol, 10);
    });
    party.add(cardMesh(pTex, 0.56, 0.62, { y: 0.28 }));
    party.position.set(0.14, hh * 0.96, 0.08); party.rotation.z = -0.18; party.visible = false;
    head.add(party);
  }

  if (isBaby) root.scale.setScalar(0.72);
  const rig = { root, hips, torso, head, hm, arms, hands, legs, party, kind: 'human' };
  const baseHipsY = isBaby ? 0.62 : 0.90;
  rig.pose = (p = {}) => {
    arms[0].rotation.set(p.aLx ?? 0, 0, p.aLz ?? 0.08);
    arms[1].rotation.set(p.aRx ?? 0, 0, -(p.aRz ?? 0.08));
    legs[0].rotation.set(p.lL ?? 0, 0, p.lLz ?? 0);
    legs[1].rotation.set(p.lR ?? 0, 0, -(p.lRz ?? 0));
    torso.rotation.set(p.tx ?? 0, p.ty ?? 0, p.tz ?? 0);
    head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);
    hips.position.y = baseHipsY + (p.y ?? 0);
  };
  const bs = hash(ACT.length + 11);
  rig.face = o2 => {
    o2 = { ...(o.faceDef || {}), ...(o2 || {}) };
    if ((!o2.eyes || o2.eyes === 'normal') && ((T * 0.45 + bs) % 1) < 0.045) o2.eyes = 'closed';
    face.set(o2);
  };
  rig.pose(); ACT.push(rig); return rig;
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
  if (withFace) { const f = faceSlot(r * 1.5, r * 1.06, r * 0.56, hex(0x9a9ea5)); root.add(f.mesh); rig.face = o => f.set({ eyes: 'half', mouth: 'flat', ex: 46, ey: 112, my: 172, brow: null, blush: false, ...o }); rig.face(); }
  ACT.push(rig); return rig;
}
function eyes3(parent, x, y, z, r, pupil = 0x111111) {
  for (const s of [1, -1]) { const w = M(SPH(r, 14), 0xffffff, r * 0.12); w.position.set(x * s, y, z); parent.add(w); const p = M(SPH(r * 0.55, 12), pupil, 0); p.position.set(x * s, y, z + r * 0.62); parent.add(p); }
}
function wingShape(len, h) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(len * 0.45, h); s.lineTo(len, h * 0.85); s.lineTo(len * 0.8, h * 0.35); s.lineTo(len * 0.6, h * 0.45); s.lineTo(len * 0.45, 0.05); s.lineTo(0, -h * 0.15); return new THREE.ShapeGeometry(s); }
function makeDragon() {
  const root = new THREE.Group(), red = 0xd8443a, belly = 0xf3c46b;
  const body = M(SPH(0.36), red); body.scale.set(1, 0.95, 1.2); body.position.y = 0.5; root.add(body);
  const bl = M(SPH(0.27), belly, 0.015); bl.scale.set(1, 1.05, 0.7); bl.position.set(0, 0.48, 0.2); root.add(bl);
  const head = new THREE.Group(); head.position.set(0, 0.98, 0.22); root.add(head);
  const hm = M(RB(0.56, 0.48, 0.52, 0.18), red); head.add(hm);
  const sn = M(RB(0.4, 0.26, 0.32, 0.1), red); sn.position.set(0, -0.08, 0.34); head.add(sn);
  for (const s of [1, -1]) { const nh = M(SPH(0.03, 8), 0x3a1010, 0); nh.position.set(0.08 * s, -0.02, 0.5); head.add(nh); const hn = M(new THREE.ConeGeometry(0.07, 0.26, 10), 0xf8e8c0, 0.015); hn.position.set(0.17 * s, 0.32, -0.08); hn.rotation.x = -0.4; head.add(hn); }
  eyes3(head, 0.14, 0.08, 0.24, 0.085);
  const tears = new THREE.Group(); for (const s of [1, -1]) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.5, 4, 8), basic(0x6ab8ff)); t.position.set(0.32 * s, -0.05, 0.25); t.rotation.z = 1.2 * s; tears.add(t); const t2 = t.clone(); t2.position.set(0.5 * s, -0.25, 0.25); t2.rotation.z = 0.6 * s; tears.add(t2); } tears.visible = false; head.add(tears);
  const wings = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(0.22 * s, 0.75, -0.1); const w = M(wingShape(0.85, 0.5), 0xb33228, 0.012, new THREE.MeshToonMaterial({ color: 0xb33228, gradientMap: grad, side: THREE.DoubleSide })); w.scale.x = s; p.add(w); p.rotation.y = -0.3 * s; root.add(p); wings.push(p); }
  const tail = M(new THREE.ConeGeometry(0.13, 0.85, 12), red); tail.rotation.x = -PI / 2 - 0.4; tail.position.set(0, 0.32, -0.6); root.add(tail);
  for (const s of [1, -1]) { const l = M(RB(0.14, 0.3, 0.16, 0.05), red, 0.015); l.position.set(0.17 * s, 0.14, 0.05); root.add(l); }
  const fire = new THREE.Group(); { const a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 14), basic(0xff7a1a, { transparent: true, opacity: 0.95 })); a.rotation.x = PI / 2; a.position.z = 0.4; fire.add(a); const b = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 12), basic(0xffe45a)); b.rotation.x = PI / 2; b.position.z = 0.3; fire.add(b); } fire.position.set(0, -0.08, 0.5); fire.rotation.x = 0.5; fire.visible = false; head.add(fire);
  const rig = { root, head, wings, fire, tears, kind: 'dragon' };
  rig.pose = (p = {}) => { wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.set(0, -0.3 * s, (p.wing ?? 0.4) * s); }); head.rotation.set(p.hx ?? 0, p.hy ?? 0, 0); fire.visible = !!p.fire; tears.visible = !!p.tears; };
  rig.pose(); ACT.push(rig); return rig;
}
function makeGriffin() {
  const root = new THREE.Group(), tan = 0xc99a5b, white = 0xf4f1ea;
  const body = M(new THREE.CapsuleGeometry(0.55, 1.2, 8, 16), tan, 0.03); body.rotation.x = PI / 2; body.position.y = 1.35; root.add(body);
  const chest = M(SPH(0.55), white, 0.03); chest.position.set(0, 1.55, 0.75); root.add(chest);
  const legs = [];
  for (const [x, z] of [[0.35, 0.8], [-0.35, 0.8], [0.35, -0.75], [-0.35, -0.75]]) { const p = new THREE.Group(); p.position.set(x, 1.15, z); const l = M(new THREE.CapsuleGeometry(0.15, 0.85, 4, 10), z > 0 ? white : tan, 0.025); l.position.y = -0.6; p.add(l); const paw = M(RB(0.3, 0.16, 0.34, 0.07), z > 0 ? 0xe0a43a : tan, 0.02); paw.position.set(0, -1.1, 0.06); p.add(paw); root.add(p); legs.push(p); }
  const head = new THREE.Group(); head.position.set(0, 2.25, 1.05); root.add(head);
  const hm = M(SPH(0.42), white, 0.03); head.add(hm);
  const beak = M(new THREE.ConeGeometry(0.14, 0.42, 14), 0xf2b51c, 0.02); beak.rotation.x = PI / 2 + 0.35; beak.position.set(0, -0.08, 0.46); head.add(beak);
  eyes3(head, 0.16, 0.08, 0.32, 0.1);
  const crest = M(new THREE.ConeGeometry(0.12, 0.4, 10), white, 0.02); crest.position.set(0, 0.35, -0.25); crest.rotation.x = -0.9; head.add(crest);
  const wings = []; for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(0.4 * s, 1.75, 0.3); const w = M(wingShape(1.6, 0.9), 0x8a5a2e, 0.02, new THREE.MeshToonMaterial({ color: 0x8a5a2e, gradientMap: grad, side: THREE.DoubleSide })); w.scale.x = s; p.add(w); p.rotation.y = -1.2 * s; root.add(p); wings.push(p); }
  const tail = M(new THREE.CylinderGeometry(0.05, 0.07, 1.0, 8), tan, 0.015); tail.position.set(0, 1.5, -1.3); tail.rotation.x = -0.8; root.add(tail);
  const tuft = M(SPH(0.14), 0x6a4422, 0.015); tuft.position.set(0, 1.85, -1.7); root.add(tuft);
  const rig = { root, head, legs, wings, kind: 'griffin' };
  rig.pose = (p = {}) => { const g = p.gallop ?? 0; legs[0].rotation.x = g; legs[1].rotation.x = g * 0.6; legs[2].rotation.x = -g; legs[3].rotation.x = -g * 0.6; wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.set(0, -1.2 * s, (p.wing ?? 0.15) * s); }); head.rotation.set(p.hx ?? 0, p.hy ?? 0, 0); root.children[0].position.y = 1.35; };
  rig.pose(); ACT.push(rig); return rig;
}
function makeCritter(kind) {
  const root = new THREE.Group(); const C = { cat: [0x9aa0aa, 0xffffff], owl: [0x8a5a34, 0xe8d0a8], fox: [0xe8782a, 0xffffff], bunny: [0xf4f0f4, 0xffc2d2], hamster: [0xe9a24c, 0xfff2dc] }[kind];
  const sz = kind === 'hamster' ? 0.42 : 1;
  const body = M(SPH(0.3 * sz), C[0], 0.022 * sz); body.scale.set(1, 1, 1.1); body.position.y = 0.3 * sz; root.add(body);
  const head = new THREE.Group(); head.position.set(0, (kind === 'owl' || kind === 'hamster' ? 0.5 : 0.68) * sz, 0.12 * sz); root.add(head);
  const hm = M(SPH((kind === 'owl' ? 0.3 : 0.25) * sz), C[0], 0.022 * sz); head.add(hm);
  const bel = M(SPH(0.2 * sz), C[1], 0.012 * sz); bel.scale.set(1, 1, 0.6); bel.position.set(0, 0.26 * sz, 0.17 * sz); root.add(bel);
  const ear = (x, y, z, len, w, rx = 0) => { const e = M(new THREE.ConeGeometry(w * sz, len * sz, 10), C[0], 0.015 * sz); e.position.set(x * sz, y * sz, z * sz); e.rotation.set(rx, 0, -Math.sign(x) * 0.25); head.add(e); };
  if (kind === 'cat') { ear(0.15, 0.24, 0, 0.18, 0.09); ear(-0.15, 0.24, 0, 0.18, 0.09); }
  if (kind === 'fox') { ear(0.15, 0.26, 0, 0.26, 0.1); ear(-0.15, 0.26, 0, 0.26, 0.1); const t = M(SPH(0.2), C[0], 0.02); t.scale.set(0.8, 0.8, 2); t.position.set(0, 0.35, -0.45); root.add(t); const tt = M(SPH(0.12), 0xffffff, 0.015); tt.position.set(0, 0.42, -0.78); root.add(tt); const sn = M(new THREE.ConeGeometry(0.1, 0.22, 10), C[0], 0.015); sn.rotation.x = PI / 2; sn.position.set(0, -0.05, 0.28); head.add(sn); }
  if (kind === 'bunny') { for (const s of [1, -1]) { const e = M(new THREE.CapsuleGeometry(0.06, 0.4, 4, 10), C[0], 0.015); e.position.set(0.09 * s, 0.42, -0.02); e.rotation.z = -0.15 * s; head.add(e); } }
  if (kind === 'owl') { ear(0.2, 0.25, 0, 0.14, 0.07); ear(-0.2, 0.25, 0, 0.14, 0.07); const bk = M(new THREE.ConeGeometry(0.05, 0.12, 8), 0xf0a020, 0.01); bk.rotation.x = PI / 2 + 0.5; bk.position.set(0, -0.06, 0.29); head.add(bk); }
  if (kind === 'hamster') { for (const s of [1, -1]) { const e = M(SPH(0.04), C[0], 0.008); e.position.set(0.08 * s, 0.1, 0); head.add(e); } }
  const f = faceSlot((kind === 'owl' ? 0.5 : 0.42) * sz, (kind === 'owl' ? 0.27 : 0.235) * sz, 0.02 * sz, hex(C[0])); head.add(f.mesh);
  const wings = [];
  if (kind === 'cat' || kind === 'owl') for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(0.2 * s, 0.42, -0.05); const w = M(wingShape(0.5, 0.3), kind === 'cat' ? 0xffffff : 0x6a4426, 0.01, new THREE.MeshToonMaterial({ color: kind === 'cat' ? 0xffffff : 0x6a4426, gradientMap: grad, side: THREE.DoubleSide })); w.scale.x = s; p.add(w); p.rotation.y = -0.5 * s; root.add(p); wings.push(p); }
  const rig = { root, head, kind };
  rig.face = o => f.set({ ex: 46, ey: 112, my: 168, k: 1.15, mouth: 'smile', ...o });
  rig.pose = (p = {}) => { wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.set(0, -0.5 * s, (p.wing ?? 0.5) * s); }); head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0); };
  rig.face({ eyes: 'normal', mouth: 'smile' }); rig.pose(); ACT.push(rig); return rig;
}
function makeRobot() {
  const root = new THREE.Group(), metal = 0x8794aa, dark = 0x3c4558, acc = 0xe8a22a, T = 0.07;
  const hips = new THREE.Group(); hips.position.y = 6.6; root.add(hips);
  const pel = M(RB(3.2, 1.2, 2.2, 0.3), dark, T); hips.add(pel);
  const legs = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(1.3 * s, -0.3, 0); hips.add(p); const th = M(RB(1.4, 3.0, 1.6, 0.3), metal, T); th.position.y = -1.6; p.add(th); const kn = M(SPH(0.75), dark, T); kn.position.y = -3.2; p.add(kn); const sh = M(RB(1.7, 2.8, 1.9, 0.3), metal, T); sh.position.y = -4.6; p.add(sh); const ft = M(RB(2.0, 0.7, 3.0, 0.25), dark, T); ft.position.set(0, -6.0, 0.4); p.add(ft); const st = M(RB(1.75, 0.3, 0.2, 0.05), acc, 0.04); st.position.set(0, -4.0, 0.96); p.add(st); legs.push(p); }
  const torso = new THREE.Group(); torso.position.y = 0.4; hips.add(torso);
  const ch = M(RB(4.4, 4.0, 2.7, 0.45), metal, T); ch.position.y = 2.2; torso.add(ch);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 28), basic(0x6ff4ff)); core.rotation.x = PI / 2; core.position.set(0, 2.5, 1.36); torso.add(core);
  const plate = M(RB(3.4, 0.4, 0.3, 0.1), acc, 0.04); plate.position.set(0, 3.7, 1.3); torso.add(plate);
  const head = new THREE.Group(); head.position.y = 4.3; torso.add(head);
  const hm = M(RB(2.3, 1.7, 2.1, 0.35), metal, T); hm.position.y = 0.85; head.add(hm);
  const vis = new THREE.Mesh(RB(1.9, 0.5, 0.15, 0.07), basic(0xff3b3b)); vis.position.set(0, 0.95, 1.06); head.add(vis);
  const ant = M(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), dark, 0.03); ant.position.set(0.7, 2.1, 0); head.add(ant); const tip = new THREE.Mesh(SPH(0.16), basic(0xff3b3b)); tip.position.set(0.7, 2.65, 0); head.add(tip);
  const arms = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(2.75 * s, 3.6, 0); torso.add(p); const sp = M(SPH(0.85), dark, T); p.add(sp); const up = M(RB(1.1, 2.6, 1.2, 0.25), metal, T); up.position.y = -1.5; p.add(up); const lo = M(RB(1.35, 2.5, 1.45, 0.25), metal, T); lo.position.y = -3.9; p.add(lo); const cn = M(new THREE.CylinderGeometry(0.4, 0.5, 0.9, 16), dark, T); cn.position.y = -5.5; p.add(cn); arms.push(p); }
  const rig = { root, hips, legs, torso, head, arms, kind: 'robot' };
  rig.pose = (p = {}) => { legs[0].rotation.set(p.lL ?? 0, 0, 0); legs[1].rotation.set(p.lR ?? 0, 0, 0); arms[0].rotation.set(p.aLx ?? 0, 0, p.aLz ?? 0.1); arms[1].rotation.set(p.aRx ?? 0, 0, -(p.aRz ?? 0.1)); torso.rotation.set(p.tx ?? 0, p.ty ?? 0, 0); head.rotation.set(p.hx ?? 0, 0, 0); };
  rig.pose(); ACT.push(rig); return rig;
}

// ---------- town (real 3D world) ----------
const town = new THREE.Group(); scene.add(town);
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), basic(0xffffff, { side: THREE.BackSide, fog: false })); scene.add(sky);
const skyTex = {};
for (const [k, top, mid, bot] of [['day', '#4ca6ef', '#9bd2f8', '#eaf7ff'], ['gold', '#eb8154', '#f8b272', '#ffe6bd'], ['atk', '#3a0c16', '#8c1e22', '#ef5a2e']]) {
  skyTex[k] = canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.42, mid); gr.addColorStop(0.5, bot); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
const hemi = new THREE.HemisphereLight(0xffffff, 0x806a50, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 120 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun); scene.add(sun.target);
const rim = new THREE.PointLight(0xffd9a0, 0, 12, 1.5); scene.add(rim);
function mood(k) {
  sky.material.map = skyTex[k]; sky.material.needsUpdate = true;
  const L = { day: [0xdcf0ff, 0x908064, 1.18, 0xffffff, 2.2, [18, 30, 16]], gold: [0xffd8aa, 0x6e503a, 1.05, 0xffc686, 2.1, [-22, 14, 14]], atk: [0xff9a82, 0x422026, 0.9, 0xff7a56, 1.85, [-14, 22, -12]] }[k];
  hemi.color.set(L[0]); hemi.groundColor.set(L[1]); hemi.intensity = L[2]; sun.color.set(L[3]); sun.intensity = L[4]; sun.position.set(...L[5]); sun.target.position.set(0, 0, 0);
  renderer.toneMappingExposure = k === 'atk' ? 1.08 : 1.16;
}
const cob = canvasTex(512, 512, (g, w) => { g.fillStyle = '#c4b59c'; g.fillRect(0, 0, w, w); let n = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { n++; const l = 66 + hash(n) * 11; g.fillStyle = `hsl(32,${18 + hash(n + 9) * 10}%,${l}%)`; g.beginPath(); g.roundRect(x * 64 + (y % 2) * 32 + 4 - 32, y * 64 + 4, 56, 56, 14); g.fill(); g.beginPath(); g.roundRect(x * 64 + (y % 2) * 32 + 4 + 480, y * 64 + 4, 56, 56, 14); g.fill(); } });
cob.wrapS = cob.wrapT = THREE.RepeatWrapping; cob.repeat.set(40, 40);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshToonMaterial({ color: 0xffffff, map: cob, gradientMap: grad })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; town.add(ground);
const plaza = new THREE.Mesh(new THREE.CircleGeometry(10, 48), toon(0xded4be)); plaza.rotation.x = -PI / 2; plaza.position.y = 0.01; plaza.receiveShadow = true; town.add(plaza);
const lawn = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), toon(0x7cc864)); lawn.rotation.x = -PI / 2; lawn.position.set(8.5, 0.02, 6); lawn.receiveShadow = true; town.add(lawn);
// academy
const acad = new THREE.Group(); acad.position.set(0, 0, -24); town.add(acad);
{ const b = M(RB(18, 9, 6, 0.3), 0xeadfc8, 0.06); b.position.y = 4.5; acad.add(b); const r = M(RB(19.4, 1.1, 7, 0.3), 0xb8473a, 0.06); r.position.y = 9.4; acad.add(r);
  for (let i = 0; i < 6; i++) { const c = M(new THREE.CylinderGeometry(0.38, 0.42, 7.2, 16), 0xffffff, 0.04); c.position.set(-7 + i * 2.8, 3.6, 3.4); acad.add(c); }
  const d = M(RB(3, 4.6, 0.4, 0.1), 0x2c4a7c, 0.04); d.position.set(0, 2.3, 3.05); acad.add(d);
  const s = sign('PET ACADEMY', 9, 1.5, '#2c4a7c', '#ffd34a', 150); s.position.set(0, 7.6, 3.08); acad.add(s);
  const tw = M(RB(4.2, 4.2, 4.2, 0.3), 0xeadfc8, 0.06); tw.position.set(0, 11.9, 0); acad.add(tw); const tr = M(new THREE.ConeGeometry(3.3, 2.6, 4), 0xb8473a, 0.06); tr.rotation.y = PI / 4; tr.position.set(0, 15.3, 0); acad.add(tr);
}
const clockCanvas = document.createElement('canvas'); clockCanvas.width = clockCanvas.height = 256; const clockTex = new THREE.CanvasTexture(clockCanvas); clockTex.colorSpace = THREE.SRGBColorSpace;
function drawClock(h, m) { const g = clockCanvas.getContext('2d'); g.clearRect(0, 0, 256, 256); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 120, 0, 2 * PI); g.fill(); g.lineWidth = 12; g.strokeStyle = '#31215a'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; g.fillStyle = '#31215a'; g.fillRect(128 + Math.sin(a) * 96 - 5, 128 - Math.cos(a) * 96 - 5, 10, 10); } const hand = (a, l, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; hand(h / 12 * 2 * PI, 58, 12); hand(m / 60 * 2 * PI, 88, 8); clockTex.needsUpdate = true; }
drawClock(9, 0);
const clock = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), basic(0xe8e8e8, { map: clockTex })); clock.position.set(0, 11.9, -21.85); town.add(clock);
// shops
const shopCols = [0xf09288, 0x90c8ec, 0xf6d876, 0xa8de92, 0xd8aee8, 0xf4b686];
let sn = 0;
function shop(x, z, ry) { sn++; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const h = 5 + hash(sn) * 3; const b = M(RB(6, h, 5.4, 0.25), shopCols[sn % 6], 0.05); b.position.y = h / 2; g.add(b); const rf = M(RB(6.4, 0.6, 5.8, 0.2), 0x6b4a3a, 0.05); rf.position.y = h + 0.2; g.add(rf); const aw = M(RB(5.2, 0.25, 1.4, 0.08), [0xe84a4a, 0x2f8f5a, 0x3a6fd0][sn % 3], 0.03); aw.position.set(0, 3.2, 3.2); aw.rotation.x = 0.35; g.add(aw); const win = M(RB(3.6, 1.8, 0.1, 0.05), 0x3a5878, 0.02); win.position.set(0, 1.6, 2.72); g.add(win); const dr = M(RB(1.1, 2.4, 0.1, 0.05), 0x5a3a28, 0.02); dr.position.set(2.2, 1.2, 2.73); g.add(dr); town.add(g); }
for (let i = 0; i < 6; i++) { shop(-17, -16 + i * 6.6, PI / 2); shop(17, -16 + i * 6.6, -PI / 2); }
for (let i = 0; i < 6; i++) shop(-16 + i * 6.6, 28, PI);
function tree(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); const t = M(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 10), 0x7a5232, 0.04); t.position.y = 1.2; g.add(t); const a = M(SPH(1.5), 0x5eb252, 0.05); a.position.y = 3.2; g.add(a); const b = M(SPH(1.1), 0x74c660, 0.045); b.position.set(0.6, 4.1, 0.3); g.add(b); town.add(g); return g; }
tree(14, 12); tree(-12, 11); tree(-12, -13); tree(12, -13);
for (const [x, z] of [[-9, 8], [9, -9], [-9, -9]]) { const p = M(new THREE.CylinderGeometry(0.1, 0.14, 4.2, 8), 0x31215a, 0.03); p.position.set(x, 2.1, z); town.add(p); const l = new THREE.Mesh(SPH(0.32, 14), basic(0xfff2c4)); l.position.set(x, 4.4, z); town.add(l); }
// fountain
const fountain = new THREE.Group(); fountain.position.set(0, 0, -6); town.add(fountain);
{ const b = M(new THREE.CylinderGeometry(2.4, 2.6, 0.7, 36), 0xbdb6a8, 0.05); b.position.y = 0.35; fountain.add(b); const w = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.1, 36), toon(0x7cc8f0)); w.position.y = 0.66; fountain.add(w); const p = M(new THREE.CylinderGeometry(0.3, 0.42, 1.8, 16), 0xbdb6a8, 0.04); p.position.y = 1.3; fountain.add(p); const bw = M(new THREE.CylinderGeometry(1.0, 0.45, 0.4, 24), 0xbdb6a8, 0.04); bw.position.y = 2.3; fountain.add(bw); }
const drops = new THREE.Group(); for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(SPH(0.09, 8), basic(0xa8dcff)); const a = i / 18 * 2 * PI; d.position.set(Math.cos(a) * (0.6 + hash(i) * 0.9), 2.6 + hash(i + 3) * 0.6, Math.sin(a) * (0.6 + hash(i) * 0.9)); drops.add(d); } fountain.add(drops);
// PET DAY banner
const banner = new THREE.Group(); banner.position.set(0, 0, -11); town.add(banner);
{ for (const s of [1, -1]) { const p = M(new THREE.CylinderGeometry(0.12, 0.14, 6.6, 10), 0x6b4a3a, 0.03); p.position.set(4.6 * s, 3.3, 0); banner.add(p); } const sg = sign('PET DAY!', 8.6, 1.6, '#ff5b8a', '#ffffff', 220); sg.position.y = 5.6; banner.add(sg);
  for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 3), toon(shopCols[i % 6])); f.rotation.x = PI; f.position.set(-4.4 + i * 0.8, 4.45 - Math.sin(i / 11 * PI) * 0.35, 0); banner.add(f); } }
// race
const race = new THREE.Group(); town.add(race);
{ const ln = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.5), basic(0xffffff)); ln.rotation.x = -PI / 2; ln.position.set(0, 0.03, 2); race.add(ln); for (const s of [1, -1]) { const p = M(new THREE.CylinderGeometry(0.14, 0.16, 5.6, 10), 0xffffff, 0.03); p.position.set(5.8 * s, 2.8, 2); race.add(p); } const sg = sign('PET RACE', 11.2, 1.4, '#1f7a4a', '#ffffff', 170, true); sg.position.set(0, 5.1, 2); sg.rotation.y = PI; race.add(sg); }
// park bench(es)
function bench(x, z, ry = 0, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); const seat = M(RB(2.6, 0.16, 0.75, 0.05), 0xa66a3a, 0.025); seat.position.y = 0.86; g.add(seat); const bk = M(RB(2.6, 0.6, 0.12, 0.05), 0xa66a3a, 0.025); bk.position.set(0, 1.4, -0.34); g.add(bk); for (const sx of [1, -1]) for (const sz of [1, -1]) { const l = M(RB(0.12, 0.86, 0.12, 0.03), 0x31215a, 0.015); l.position.set(1.1 * sx, 0.43, 0.28 * sz); g.add(l); } town.add(g); return g; }
const bench1 = bench(8, 4.2); const bench2 = bench(-7, 5, 0, 0.8);
const ROCK_ON_BENCH = new V3(7.6, 0.95, 4.25);
// podium
const podium = new THREE.Group(); podium.position.set(-6, 0, -1); town.add(podium);
{ const pf = M(RB(3, 0.4, 2.4, 0.08), 0x6b4a3a, 0.03); pf.position.y = 0.2; podium.add(pf); const lc = M(RB(1.4, 1.35, 0.7, 0.1), 0x2f5fa8, 0.03); lc.position.set(0, 1.07, 0.7); podium.add(lc); const st = sign('MAYOR', 1.2, 0.36, '#ffd34a', '#2f5fa8', 220); st.position.set(0, 1.2, 1.06); podium.add(st); }
// pedestal / statue
const ped = new THREE.Group(); ped.position.set(0, 0, -6); town.add(ped);
{ const b = M(RB(3.2, 2.0, 3.2, 0.12), 0xd2cbbd, 0.05); b.position.y = 1.0; ped.add(b); const t = M(RB(3.7, 0.3, 3.7, 0.08), 0xc0b8a8, 0.05); t.position.y = 2.15; ped.add(t); const pl = sign('DWAYNE', 2.0, 0.6, '#c9952a', '#3a2408', 230); pl.position.set(0, 1.1, 1.62); ped.add(pl); }
const statue = M(rockGeo(1.5), ROCKC, 0.1); statue.position.set(0, 2.3 + 0.75, -6); town.add(statue);
const drape = M(new THREE.ConeGeometry(2.0, 3.8, 24, 1, true), 0xc0392b, 0.06, new THREE.MeshToonMaterial({ color: 0xc0392b, gradientMap: grad, side: THREE.DoubleSide })); drape.position.set(0, 2.3 + 1.9, -6); town.add(drape);
// props
const PROPS = [];
const prop = o => { PROPS.push(o); return o; };
const gift = prop(new THREE.Group()); { const b = M(RB(0.72, 0.55, 0.72, 0.05), 0xe84a7a, 0.02); b.position.y = 0.27; gift.add(b); const r1 = M(RB(0.14, 0.56, 0.74, 0.02), 0xffd34a, 0.01); r1.position.y = 0.27; gift.add(r1); const lid = new THREE.Group(); lid.position.set(0, 0.56, -0.36); const lm = M(RB(0.78, 0.14, 0.78, 0.04), 0xe84a7a, 0.02); lm.position.z = 0.36; lid.add(lm); gift.add(lid); gift.userData.lid = lid; const gl = new THREE.Mesh(SPH(0.5, 16), basic(0xfff3a0, { transparent: true, opacity: 0.35 })); gl.position.y = 0.75; gift.add(gl); gift.userData.glow = gl; }
const debris = prop(new THREE.Group()); for (let i = 0; i < 46; i++) { const s = 0.5 + hash(i) * 1.6; const m = M(RB(s, s * (0.5 + hash(i + 1)), s * (0.6 + hash(i + 2) * 0.8), 0.15), [0x8794aa, 0x3c4558, 0xe8a22a][i % 3], 0.05); const a = hash(i + 5) * 2 * PI, e = hash(i + 6) * 1.3, r = 2.5 + hash(i + 7) * 8; m.position.set(Math.cos(a) * Math.cos(e) * r, 1 + Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r * 0.7); m.rotation.set(hash(i + 8) * 6, hash(i + 9) * 6, 0); debris.add(m); }
{ for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(SPH(1.2 + hash(i + 40) * 1.4, 16), toon(i % 2 ? 0x6a6a74 : 0x8a8a92)); p.position.set((hash(i + 41) - 0.5) * 7, 1 + hash(i + 42) * 5, (hash(i + 43) - 0.5) * 4); debris.add(p); } const fb = new THREE.Mesh(SPH(3, 24), basic(0xffb040, { transparent: true, opacity: 0.85 })); fb.position.y = 2.5; debris.add(fb); const fc = new THREE.Mesh(SPH(1.9, 20), basic(0xfff2a0)); fc.position.y = 2.5; debris.add(fc); }
const pebbles = prop(new THREE.Group()); for (let i = 0; i < 20; i++) { const p = M(SPH(0.07 + hash(i + 70) * 0.08, 8), 0x8d8d92, 0.01); p.position.set((hash(i + 71) - 0.5) * 7, 0.2 + hash(i + 72) * 0.9, (hash(i + 73) - 0.5) * 7); pebbles.add(p); }
const leaf = prop(new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), toon(0x5aa84a))); leaf.scale.set(1, 0.5, 1);
const fly = prop(new THREE.Group());

// ---------- cast (cute 2.5D cartoon defaults!) ----------
const guy = human({ name: 'guy', skin: 0xfff8fa, shirt: 0x4f84ea, hoodie: 0x3b68c8, pants: 0x3e4466, hair: 0x5c382c, hairStyle: 'messy' });
const pal = human({ name: 'friend', skin: 0xffe4d6, shirt: 0xe6645a, pants: 0x443e48, hair: 0x261d34, hairStyle: 'slick', partyCol: 0x34c3ff });
const mayor = human({ name: 'mayor', skin: 0xffede4, shirt: 0x3b3556, pants: 0x332e48, hair: 0xb0acc0, hairStyle: 'slick', hat: 'top', sash: 0xd04a5a });
const EX = [
  human({ skin: 0xfff6f2, shirt: 0xf4cf64, pants: 0x4b6394, hair: 0x854428, hairStyle: 'long', partyCol: 0x6ee06e }),
  human({ skin: 0xe8c4b0, shirt: 0xa46cc8, pants: 0x3a3650, hair: 0x241c34, hairStyle: 'bun', partyCol: 0xffb030 }),
  human({ skin: 0xfff8fa, shirt: 0x4cd088, pants: 0x524640, hair: 0xdaa84c, hairStyle: 'messy', partyCol: 0xff4fa3 }),
  human({ skin: 0xf6dcd0, shirt: 0xec8e42, pants: 0x3c4058, hair: 0x3a241c, hairStyle: 'long', partyCol: 0x34c3ff }),
  human({ skin: 0xfff6f4, shirt: 0x3cc6b4, pants: 0x443c44, hair: 0x583828, hairStyle: 'slick', partyCol: 0xffe14a }),
  human({ skin: 0xecd0be, shirt: 0xff80b4, pants: 0x466292, hair: 0x261d34, hairStyle: 'messy', partyCol: 0x6ee06e }),
  human({ skin: 0xfff8fa, shirt: 0x9aaec0, pants: 0x3e4258, hair: 0xb45238, hairStyle: 'bun', partyCol: 0xff4fa3 }),
  human({ skin: 0xfff4f0, shirt: 0x4c6082, pants: 0x54443e, hair: 0xdca84c, hairStyle: 'long', partyCol: 0xffb030 }),
];
const dwayne = makeRock(0.3);
const drg = makeDragon(), grf = makeGriffin(), bot = makeRobot();
const cat = makeCritter('cat'), owl = makeCritter('owl'), fox = makeCritter('fox'), bun = makeCritter('bunny'), ham = makeCritter('hamster');
ACT.forEach(a => scene.add(a.root));
PROPS.forEach(p => scene.add(p));

// ---------- helpers ----------
function put(a, x, y, z, ry = 0, s = 1) { const o = a.root || a; o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); return a; }
function attach(a, parent, x = 0, y = 0, z = 0) { const o = a.root || a; parent.add(o); o.visible = true; o.position.set(x, y, z); return a; }
function faceCam(a, pos) { const o = a.root || a; const p = pos || camera.position; o.rotation.y = Math.atan2(p.x - o.position.x, p.z - o.position.z); }
const wp = o => { scene.updateMatrixWorld(true); return o.getWorldPosition(new V3()); };
function boxOf(list) { scene.updateMatrixWorld(true); const b = new THREE.Box3(); list.forEach(o => b.expandByObject(o.root || o)); return b; }
function headBox(r) { scene.updateMatrixWorld(true); return new THREE.Box3().expandByObject(r.head); }
function ptsBox(pts, pad = 0) { const b = new THREE.Box3(); pts.forEach(p => b.expandByPoint(Array.isArray(p) ? new V3(...p) : p)); return b.expandByScalar(pad); }

// Wide 16:9 symmetrical safe framing (no caption band needed!)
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

// ---------- overlay (NO captions!) ----------
function caption(t) { return; }
function vignette() { const g = octx, gr = g.createRadialGradient(W / 2, H * 0.5, H * 0.36, W / 2, H * 0.5, W * 0.64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(28,16,52,0.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function speed(cx = W / 2, cy = H * 0.5, n = 48, col = 'rgba(255,255,255,0.55)') { const g = octx; g.strokeStyle = col; for (let i = 0; i < n; i++) { const a = hash(i + 200) * 2 * PI, r0 = 280 + hash(i + 300) * 220, r1 = r0 + 180 + hash(i + 400) * 280; g.lineWidth = 2 + hash(i + 500) * 4; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); } }
function confetti(seed = 0) { const g = octx, cols = ['#ff4fa3', '#ffd21f', '#34c3ff', '#6ee06e', '#ff8a30']; for (let i = 0; i < 96; i++) { g.save(); g.translate(hash(i + seed) * W, hash(i + seed + 50) * H * 0.88); g.rotate(hash(i + seed + 99) * 6); g.fillStyle = cols[i % 5]; g.fillRect(-8, -5, 16, 10); g.restore(); } }
function impact(text, x, y, size, fill, rot = -0.08) { const g = octx; g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${size}px InterB, Arial Black, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.22; g.strokeStyle = '#31215a'; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); }
function flash(a, col = '255,250,230') { octx.fillStyle = `rgba(${col},${a})`; octx.fillRect(0, 0, W, H); }
function shakeLines() { const g = octx; g.strokeStyle = 'rgba(255,255,255,0.72)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const x = 80 + hash(i + 900) * (W - 160), y = 120 + hash(i + 901) * (H - 240); g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x - 6, y - 8); g.lineTo(x + 6, y + 8); g.lineTo(x + 18, y); g.stroke(); } }
function clockBlur(p) { const [x, y] = proj(p); const g = octx; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x, y, 34 + i * 12, -0.4 + i, 1.4 + i); g.stroke(); } }

// ---------- reset ----------
function reset() {
  ACT.forEach(a => { scene.add(a.root); a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(1); a.pose && a.pose(); if (a.kind === 'human') { a.face({}); a.party.visible = false; } if (a.kind === 'rock') a.face(); if (a.face && a.kind !== 'human' && a.kind !== 'rock') a.face({ eyes: 'normal', mouth: 'smile' }); });
  PROPS.forEach(p => { scene.add(p); p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
  gift.userData.lid.visible = true; gift.userData.glow.visible = false;
  banner.visible = true; race.visible = false; fountain.visible = true; drops.visible = true; ped.visible = false; statue.visible = false; drape.visible = false; rim.intensity = 0;
  drops.children.forEach((d, i) => d.position.y = 2.6 + hash(i + 3) * 0.6); drawClock(9, 0); mood('day');
}
