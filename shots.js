// ==================== WHAT IF YOU WERE INVISIBLE — shots.js (1920x1080) ====================
const END = AUDIO_DUR + 1.0;
const DUR = END;

// ---------- helpers ----------
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * clamp01(k);
const lerpV = (a, b, k) => new V3(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
function panCam(p0, p1, l0, l1, k, fov = 38, roll = 0) {
  k = ease(k);
  const p = lerpV(p0, p1, k), l = lerpV(l0, l1, k);
  const { u } = basis(l.clone().sub(p).normalize(), roll);
  return { pos: p, look: l, up: u, fov };
}
function shakeCam(c, amp, t) {
  if (!amp) return c;
  c.pos.x += Math.sin(t * 72) * amp; c.pos.y += Math.cos(t * 64) * amp * 0.65; return c;
}
const mkBox = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.04, mat = null) => {
  const m = M(RB(w, h, d, r), c, 0, mat); m.position.set(x, y, z); return m;
};
const mkCyl = (rt, rb, h, c, x = 0, y = 0, z = 0, seg = 12) => {
  const m = M(new THREE.CylinderGeometry(rt, rb, h, seg), c, 0); m.position.set(x, y, z); return m;
};
const mkCard = (w, h, cw, ch, draw, opts = {}) => cardMesh(canvasTex(cw, ch, draw), w, h, opts);

// ---------- rich procedural textures ----------
const roadTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#565e6d'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    const l = 70 + hash(i) * 32; g.fillStyle = `rgb(${l},${l + 3},${l + 8})`;
    g.fillRect(hash(i + 3) * w, hash(i + 7) * h, 2, 2);
  }
  g.fillStyle = '#f2f4f8'; g.fillRect(0, 12, w, 6); g.fillRect(0, h - 18, w, 6);
  for (let x = 20; x < w; x += 84) g.fillRect(x, h / 2 - 4, 42, 8);
});
roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(42, 1);

const grassTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#72b454'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 650; i++) {
    g.fillStyle = i % 3 === 0 ? '#5ea042' : i % 3 === 1 ? '#84c462' : '#94d072';
    g.fillRect(hash(i) * w, hash(i + 5) * h, 3, 7);
  }
  for (let i = 0; i < 28; i++) {
    g.fillStyle = ['#fff8d2', '#ffbfd4', '#d8f0ff'][i % 3];
    g.beginPath(); g.arc(hash(i * 9) * w, hash(i * 5) * h, 2.5, 0, 2 * PI); g.fill();
  }
});
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(58, 26);

const woodTableTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#cf9254'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) {
    g.fillStyle = y % 16 ? 'rgba(145,88,36,0.12)' : 'rgba(255,224,180,0.10)'; g.fillRect(0, y, w, 4);
  }
  g.strokeStyle = 'rgba(120,68,28,0.22)'; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const yy = i * 16; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 4, w * 0.7, yy - 4, w, yy); g.stroke();
  }
});

const sidingMat = baseCol => new THREE.MeshStandardMaterial({
  map: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = baseCol; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      g.fillStyle = 'rgba(34,25,79,0.08)'; g.fillRect(0, y + 19, w, 3);
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, y, w, 2);
    }
  }), roughness: 0.85
});
const brickMat = baseCol => new THREE.MeshStandardMaterial({
  map: canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c8bfb4'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 12; r++) for (let c = -1; c < 6; c++) {
      const x = c * 48 + (r % 2) * 24, y = r * 22;
      g.fillStyle = (r + c) % 2 ? baseCol : shadeHex(baseCol, -0.10);
      g.fillRect(x + 2, y + 2, 44, 18);
    }
  }), roughness: 0.88
});
const SIDINGS = ['#f2e8d4', '#d8e4f0', '#f4ddd0', '#e0ead8', '#eae2f2', '#f6e6be'].map(sidingMat);
const BRICKS = [brickMat('#b85e4c'), brickMat('#a86854'), brickMat('#c2765a')];
const STUCCO = [toon(0xf4f2ec), toon(0xe2e8ee), toon(0xf0eae0)];

function leafMat(base, hi, lo) {
  const tex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 95; i++) {
      g.fillStyle = i % 3 === 0 ? hi : lo;
      g.beginPath(); g.ellipse(hash(i * 3) * w, hash(i * 5) * h, 9 + hash(i) * 6, 6 + hash(i + 2) * 5, hash(i + 7) * 3, 0, 2 * PI); g.fill();
    }
  });
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 });
}
const MAT_LEAF_G = [leafMat('#529c46', '#7bc460', '#387432'), leafMat('#5da84e', '#88d06c', '#40803a'), leafMat('#488c42', '#6fb658', '#2e622c')];
const MAT_LEAF_PINK = [leafMat('#eba8c0', '#ffd2e4', '#c97896'), leafMat('#f0b6cc', '#ffe2ec', '#d088a4')];
const MAT_PINE = [leafMat('#366e48', '#4f8f60', '#244f34'), leafMat('#3f7c54', '#5ca06e', '#2a5a3c')];
const MAT_BARK = new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.94 });

const woodFloorTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c89b6e'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) {
    g.fillStyle = y % 64 ? '#be8e60' : '#d2a274'; g.fillRect(0, y, w, 30);
    g.fillStyle = '#92663e'; g.fillRect(0, y + 30, w, 2); g.fillRect(((y / 32) * 73) % w, y, 2, 30);
  }
});
woodFloorTex.wrapS = woodFloorTex.wrapT = THREE.RepeatWrapping; woodFloorTex.repeat.set(5, 4);
const stripeWallTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f8f0d2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#eedfb0'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
});
stripeWallTex.wrapS = stripeWallTex.wrapT = THREE.RepeatWrapping; stripeWallTex.repeat.set(4, 2);
const backTileTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#f4eee4'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d4c9b8'; g.lineWidth = 3;
  for (let y = 0; y < h; y += 32) { const off = (y / 32) % 2 ? 32 : 0; for (let x = -32; x < w; x += 64) g.strokeRect(x + off, y, 64, 32); }
});
backTileTex.wrapS = backTileTex.wrapT = THREE.RepeatWrapping; backTileTex.repeat.set(4, 1.5);

// ---------- volumetric 3D sculpted tree builders ----------
function makeLeafClusterGeo(r, seed = 1) {
  let g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 0.86 + 0.24 * hash(seed * 31 + Math.round(v.x * 10) * 7 + Math.round(v.y * 10) * 13 + Math.round(v.z * 10) * 17);
    p.setXYZ(i, v.x * n, v.y * n * 0.88, v.z * n);
  }
  g.computeVertexNormals(); return g;
}
const LOBE_GEOS = [makeLeafClusterGeo(1.0, 1), makeLeafClusterGeo(1.0, 2), makeLeafClusterGeo(1.0, 3)];
function make3DTree(x, z, s = 1, type = 'green', idx = 0) {
  const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(s);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.30, 2.7, 9), MAT_BARK);
  trunk.position.y = 1.35; trunk.castShadow = true; trunk.receiveShadow = true; tr.add(trunk);
  if (type === 'pine') {
    const pm = MAT_PINE[idx % MAT_PINE.length];
    for (let i = 0; i < 4; i++) {
      const cn = new THREE.Mesh(new THREE.ConeGeometry(1.85 - i * 0.36, 2.15 - i * 0.16, 9), pm);
      cn.position.y = 2.4 + i * 1.1; cn.rotation.y = i * 0.45 + idx; cn.castShadow = true; cn.receiveShadow = true; tr.add(cn);
    }
  } else {
    for (const bs of [-1, 1]) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.35, 6), MAT_BARK);
      br.position.set(bs * 0.38, 2.25, 0.08 * bs); br.rotation.z = bs * -0.58; tr.add(br);
    }
    const mats = type === 'pink' ? MAT_LEAF_PINK : MAT_LEAF_G;
    const lobes = [[0, 3.65, 0, 1.35], [-0.95, 3.15, 0.35, 0.95], [0.95, 3.2, -0.3, 0.98], [0.35, 3.3, 0.85, 0.92], [-0.35, 3.25, -0.82, 0.90], [0.15, 4.35, 0.1, 0.92], [-0.55, 3.9, 0.4, 0.78], [0.62, 3.88, -0.38, 0.80]];
    lobes.forEach(([lx, ly, lz, lr], i) => {
      const m = new THREE.Mesh(LOBE_GEOS[(idx + i) % LOBE_GEOS.length], mats[(idx + i) % mats.length]);
      m.position.set(lx, ly, lz); m.scale.setScalar(lr); m.rotation.set(i * 0.5, i * 0.9, 0);
      m.castShadow = true; m.receiveShadow = true; tr.add(m);
    });
  }
  return tr;
}

// ---------- 5 DISTINCT ARCHITECTURAL HOUSE STYLES ----------
function makeHouse(x, z, ry, idx) {
  const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry;
  const style = idx % 5;
  const roofCols = [0x9e4c40, 0x48566e, 0x6e4f3b, 0x4d6052, 0x7e4246, 0x4a5266];
  const rCol = roofCols[idx % roofCols.length];
  const dCol = roofCols[(idx + 2) % roofCols.length];
  const wMat = basic(0x94c4ec); houseWinMats.push(wMat);
  const addWin = (wx, wy, wz, ww = 1.15, wh = 1.15, shut = true) => {
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), wMat); wn.position.set(wx, wy, wz); h.add(wn);
    h.add(mkBox(ww + 0.18, 0.10, 0.14, 0xffffff, wx, wy - wh / 2, wz + 0.03, 0.02));
    h.add(mkBox(0.08, wh, 0.10, 0xffffff, wx, wy, wz + 0.03, 0.01));
    h.add(mkBox(ww, 0.08, 0.10, 0xffffff, wx, wy, wz + 0.03, 0.01));
    if (shut) for (const s of [-1, 1]) h.add(mkBox(0.26, wh + 0.04, 0.06, dCol, wx + s * (ww / 2 + 0.16), wy, wz + 0.02, 0.02));
  };

  if (style === 0) {
    const w = 8.4, ht = 6.2, dp = 6.4;
    const b = M(RB(w, ht, dp, 0.06), 0xffffff, 0, SIDINGS[idx % SIDINGS.length]); b.position.y = ht / 2; h.add(b);
    const rf = M(new THREE.CylinderGeometry(0.1, w * 0.66, 2.8, 4), rCol, 0);
    rf.rotation.y = PI / 4; rf.scale.set(1.16, 1, dp / w * 1.14); rf.position.y = ht + 1.35; h.add(rf);
    h.add(mkBox(0.95, 2.8, 0.95, 0x9c564a, w * 0.3, ht + 1.4, -0.8, 0.04));
    h.add(mkBox(3.8, 0.24, 2.0, 0xc2b29f, 0, 0.12, dp / 2 + 0.9, 0.03));
    h.add(mkBox(4.0, 0.18, 2.1, rCol, 0, 2.95, dp / 2 + 0.9, 0.03));
    for (const px of [-1.7, 1.7]) h.add(mkCyl(0.08, 0.09, 2.75, 0xffffff, px, 1.5, dp / 2 + 1.8, 8));
    h.add(mkBox(1.25, 2.35, 0.14, dCol, 0, 1.3, dp / 2 + 0.04, 0.03));
    for (const wx of [-2.8, 2.8]) addWin(wx, 2.0, dp / 2 + 0.04);
    for (const wx of [-2.8, 0, 2.8]) addWin(wx, 4.6, dp / 2 + 0.04);
  } else if (style === 1) {
    const w = 7.4, ht = 4.2, dp = 6.2;
    const b = M(RB(w, ht, dp, 0.06), 0xffffff, 0, BRICKS[idx % BRICKS.length]); b.position.y = ht / 2; h.add(b);
    const rf = M(new THREE.ConeGeometry(w * 0.78, 3.6, 4), 0x5c463c, 0);
    rf.rotation.y = PI / 4; rf.scale.set(1.1, 1, dp / w * 1.15); rf.position.y = ht + 1.7; h.add(rf);
    h.add(mkBox(1.7, 1.4, 1.6, 0xf2ece0, 0, ht + 1.1, dp / 2 - 1.1, 0.04));
    addWin(0, ht + 1.15, dp / 2 - 0.27, 0.9, 0.85, false);
    h.add(mkBox(1.1, 2.6, 1.1, 0x8e4c3e, -2.2, ht + 1.8, -0.5, 0.04));
    h.add(mkBox(1.3, 2.3, 0.16, 0x6b4428, 0, 1.2, dp / 2 + 0.05, 0.03));
    for (const wx of [-2.2, 2.2]) { addWin(wx, 2.1, dp / 2 + 0.04, 1.3, 1.2); h.add(mkBox(1.4, 0.3, 0.32, 0x6b4a30, wx, 1.38, dp / 2 + 0.18, 0.03)); }
  } else if (style === 2) {
    const w = 7.6, ht = 6.6, dp = 6.0;
    const b = M(RB(w, ht, dp, 0.04), 0xffffff, 0, STUCCO[idx % STUCCO.length]); b.position.y = ht / 2; h.add(b);
    h.add(mkBox(w * 0.36, ht, 0.16, 0xb88050, w * 0.32, ht / 2, dp / 2 + 0.02, 0.02));
    h.add(mkBox(w + 0.8, 0.34, dp + 1.1, 0x3a404e, 0, ht + 0.14, 0.3, 0.04));
    h.add(mkBox(w * 0.95, 0.22, 1.5, 0x4a5262, 0, 3.25, dp / 2 + 0.7, 0.03));
    h.add(mkBox(1.3, 2.5, 0.14, 0x2f3542, 2.2, 1.3, dp / 2 + 0.06, 0.02));
    addWin(-1.6, 1.8, dp / 2 + 0.04, 3.2, 2.0, false);
    addWin(-1.2, 4.9, dp / 2 + 0.04, 3.8, 1.65, false);
  } else if (style === 3) {
    const w = 9.2, ht = 3.8, dp = 6.0;
    const b = M(RB(w, ht, dp, 0.06), 0xffffff, 0, SIDINGS[(idx + 2) % SIDINGS.length]); b.position.y = ht / 2; h.add(b);
    const rf = M(new THREE.ConeGeometry(w * 0.72, 2.5, 4), rCol, 0); rf.rotation.y = PI / 4; rf.scale.set(1.12, 1, dp / w * 1.15); rf.position.y = ht + 1.2; h.add(rf);
    h.add(mkBox(3.1, 2.65, 0.12, 0xf6f6f2, 2.5, 1.35, dp / 2 + 0.04, 0.03));
    for (let gy = 0.65; gy < 2.5; gy += 0.62) h.add(mkBox(2.9, 0.05, 0.15, 0xc8ccd6, 2.5, gy, dp / 2 + 0.05, 0.01));
    h.add(mkBox(3.2, 0.05, 5.2, 0xb6b8be, 2.5, 0.03, dp / 2 + 2.6, 0.01));
    h.add(mkBox(1.2, 2.25, 0.14, dCol, -1.2, 1.2, dp / 2 + 0.04, 0.03));
    addWin(-3.1, 2.0, dp / 2 + 0.04, 1.6, 1.2);
  } else {
    const w = 6.4, ht = 7.1, dp = 6.4;
    const b = M(RB(w, ht, dp, 0.06), 0xffffff, 0, SIDINGS[(idx + 4) % SIDINGS.length]); b.position.y = ht / 2; h.add(b);
    h.add(mkBox(w + 0.18, 0.22, dp + 0.18, 0xffffff, 0, 3.6, 0, 0.02));
    const rf = M(new THREE.ConeGeometry(w * 0.80, 3.8, 4), 0x4b425c, 0); rf.rotation.y = PI / 4; rf.scale.set(1.08, 1, dp / w * 1.12); rf.position.y = ht + 1.8; h.add(rf);
    const aw = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), wMat); aw.position.set(0, ht + 0.9, dp / 2 - 0.6); h.add(aw);
    h.add(mkBox(2.6, 0.18, 1.8, dCol, 0, 2.75, dp / 2 + 0.8, 0.03));
    h.add(mkBox(1.2, 2.45, 0.14, 0x5c3648, 0, 1.25, dp / 2 + 0.04, 0.03));
    addWin(-1.8, 2.1, dp / 2 + 0.04, 1.0, 1.4); addWin(1.8, 2.1, dp / 2 + 0.04, 1.0, 1.4);
    addWin(-1.5, 5.1, dp / 2 + 0.04, 1.0, 1.4); addWin(1.5, 5.1, dp / 2 + 0.04, 1.0, 1.4);
  }

  for (const bx of [-2.4, 2.4]) {
    const sh = new THREE.Mesh(LOBE_GEOS[(idx + (bx > 0 ? 1 : 0)) % LOBE_GEOS.length], MAT_LEAF_G[idx % MAT_LEAF_G.length]);
    sh.scale.set(0.95, 0.56, 0.65); sh.position.set(bx, 0.42, 3.7); sh.castShadow = true; h.add(sh);
  }
  const fCol = idx % 2 ? 0xf2ede4 : 0x9c724c;
  for (let fx = -3.4; fx <= 3.4; fx += 0.95) {
    if (Math.abs(fx) < 1.3) continue;
    h.add(mkBox(0.16, idx % 2 ? 0.82 : 1.05, 0.10, fCol, fx, 0.42, 6.2, 0.02));
  }
  h.add(mkBox(6.8, 0.10, 0.08, fCol, 0, 0.62, 6.2, 0.02));
  h.add(mkBox(0.12, 1.1, 0.12, 0x6e543a, -1.9, 0.55, 6.5, 0.02));
  h.add(mkBox(0.55, 0.36, 0.34, idx % 2 ? 0x3b68c8 : 0xc8483c, -1.9, 1.15, 6.5, 0.06));
  return h;
}

// ---------- sky, white sun, clouds, moon & stars ----------
const SKY_DAY = canvasTex(16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#3684e6'); gr.addColorStop(0.36, '#7bc0fb'); gr.addColorStop(0.52, '#d8f1ff'); gr.addColorStop(1, '#eaf7ff');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const SKY_NIGHT = canvasTex(16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0f1838'); gr.addColorStop(0.40, '#1e2f60'); gr.addColorStop(0.56, '#394f86'); gr.addColorStop(1, '#26345c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const skyDayObjs = new THREE.Group(); scene.add(skyDayObjs);
const whiteSun = new THREE.Mesh(SPH(9.5, 28), basic(0xffffff)); whiteSun.position.set(32, 62, -165); skyDayObjs.add(whiteSun);
const sunHaloTex = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), basic(0xffffff, { map: sunHaloTex, transparent: true, depthWrite: false }));
sunHalo.position.set(32, 62, -164); skyDayObjs.add(sunHalo);
for (let i = 0; i < 14; i++) {
  const cl = new THREE.Group(); cl.position.set(-140 + i * 24 + hash(i) * 8, 36 + hash(i + 4) * 24, -120 - hash(i + 9) * 55);
  for (let j = 0; j < 4; j++) {
    const p = new THREE.Mesh(SPH(4.5 + hash(i + j) * 3.5, 12), basic(0xffffff, { transparent: true, opacity: 0.92 }));
    p.scale.set(1.5, 0.72, 0.9); p.position.set((j - 1.5) * 4.5, (j % 2) * 1.4, 0); cl.add(p);
  }
  skyDayObjs.add(cl);
}
const skyNightObjs = new THREE.Group(); skyNightObjs.visible = false; scene.add(skyNightObjs);
skyNightObjs.add(new THREE.Mesh(SPH(5.2, 20), basic(0xf4f6ff))); skyNightObjs.children[0].position.set(-48, 56, -155);
{
  const sGeo = new THREE.BufferGeometry(), sPts = [];
  for (let i = 0; i < 180; i++) {
    const a = hash(i * 2.1) * PI, b = (hash(i * 3.7) * 0.42 + 0.08) * PI;
    sPts.push(Math.cos(a) * Math.sin(b) * 220, Math.cos(b) * 140 + 18, -Math.sin(a) * Math.sin(b) * 190);
  }
  sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPts, 3));
  skyNightObjs.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false })));
}

const lampGlowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,222,135,0.95)'); gr.addColorStop(0.32, 'rgba(255,195,95,0.38)'); gr.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const lampPoolTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,220,130,0.44)'); gr.addColorStop(0.6, 'rgba(255,205,105,0.18)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const lampLights = [new THREE.PointLight(0xffd27a, 0, 26, 1.4), new THREE.PointLight(0xffd27a, 0, 26, 1.4)];
lampLights[0].position.set(2.0, 4.6, -13); lampLights[1].position.set(16.0, 4.6, -13);
scene.add(lampLights[0], lampLights[1]);

const lampBulbs = [], lampHalos = [], lampPools = [], houseWinMats = [], sunRays = new THREE.Group();
function setTimeOfDay(isNight, useFog = true) {
  sky.material.map = isNight ? SKY_NIGHT : SKY_DAY; sky.material.needsUpdate = true;
  skyDayObjs.visible = !isNight; skyNightObjs.visible = isNight;
  sunRays.visible = !isNight;
  if (!isNight) {
    hemi.color.set(0xeef6ff); hemi.groundColor.set(0x969ca8); hemi.intensity = 1.25;
    sun.color.set(0xffffff); sun.intensity = 2.3; sun.position.set(22, 34, 24);
    renderer.toneMappingExposure = 1.12;
    lampLights.forEach(l => l.intensity = 0);
    lampBulbs.forEach(b => b.material.color.set(0xdfe8f0));
    lampHalos.forEach(h => h.visible = false); lampPools.forEach(p => p.visible = false);
    houseWinMats.forEach(m => m.color.set(0x94c4ec));
    if (useFog) setFog(0xcde8ff, 48, 220); else setFog(null);
  } else {
    hemi.color.set(0x88a4e0); hemi.groundColor.set(0x3a405c); hemi.intensity = 1.05;
    sun.color.set(0xc8daf8); sun.intensity = 0.85; sun.position.set(-20, 26, 18);
    renderer.toneMappingExposure = 1.18;
    lampLights.forEach(l => l.intensity = 24);
    lampBulbs.forEach(b => b.material.color.set(0xffe8a0));
    lampHalos.forEach(h => h.visible = true); lampPools.forEach(p => p.visible = true);
    houseWinMats.forEach(m => m.color.set(0xffdc88));
    if (useFog) setFog(0x233362, 42, 195); else setFog(null);
  }
}

// ---------- SHARED 400-METER NEIGHBORHOOD WORLD ----------
const S_WORLD = new THREE.Group(); scene.add(S_WORLD);
const streetBench = new THREE.Group();
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(460, 260), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }));
  grass.rotation.x = -PI / 2; grass.position.set(0, -0.02, -30); grass.receiveShadow = true; S_WORLD.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 9.0), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82 }));
  road.rotation.x = -PI / 2; road.position.set(0, 0.01, -18.5); road.receiveShadow = true; S_WORLD.add(road);

  const swMat = new THREE.MeshStandardMaterial({ color: 0xd4d2cc, roughness: 0.88 });
  for (const sz of [-12.6, -24.4]) {
    const sw = M(new THREE.BoxGeometry(400, 0.16, 2.8), 0xd4d2cc, 0, swMat);
    sw.position.set(0, 0.06, sz); sw.receiveShadow = true; S_WORLD.add(sw);
  }

  let hi = 0;
  for (let x = -180; x <= 180; x += 15) {
    hi++;
    S_WORLD.add(makeHouse(x, -31.5, 0, hi));
    if (Math.abs(x) > 16) S_WORLD.add(makeHouse(x, -4.8, PI, hi + 17));
  }

  let bi = 100;
  for (let x = -165; x <= 165; x += 22) {
    bi++;
    S_WORLD.add(makeHouse(x + 6, -54.0 - hash(bi) * 6, 0, bi));
    S_WORLD.add(makeHouse(x - 4, 16.0 + hash(bi + 3) * 5, PI, bi + 40));
  }

  for (let x = -188; x <= 188; x += 14) {
    const tType = hash(x * 3.1) > 0.72 ? 'pink' : hash(x + 5) > 0.56 ? 'pine' : 'green';
    S_WORLD.add(make3DTree(x + (Math.abs(x) < 10 ? 9.5 : 6.0), -26.8, 0.96 + hash(x) * 0.28, tType, Math.abs(x)));
    if (Math.abs(x + 5) > 9.5) S_WORLD.add(make3DTree(x + 5, -10.5, 0.9 + hash(x + 2) * 0.25, hash(x + 9) > 0.62 ? 'pine' : 'green', Math.abs(x) + 3));
  }
  for (let x = -180; x <= 180; x += 11) {
    S_WORLD.add(make3DTree(x + hash(x) * 4, -44.0 - hash(x + 7) * 5, 1.15 + hash(x + 2) * 0.4, hash(x) > 0.5 ? 'pine' : 'green', Math.abs(x) + 11));
    S_WORLD.add(make3DTree(x + hash(x + 1) * 4, -66.0 - hash(x + 3) * 6, 1.45 + hash(x + 4) * 0.45, hash(x + 2) > 0.45 ? 'pine' : 'green', Math.abs(x) + 21));
    S_WORLD.add(make3DTree(x, 8.0 + hash(x + 8) * 4, 1.1 + hash(x + 5) * 0.35, hash(x + 3) > 0.6 ? 'pine' : 'green', Math.abs(x) + 31));
  }

  const skyCols = [0x9eb2c8, 0xb0bed0, 0x8ea4bc, 0xc2ccd8];
  for (let i = -8; i <= 8; i++) {
    const bw = 9 + hash(i + 20) * 10, bh = 12 + hash(i + 30) * 18;
    const bld = M(new THREE.BoxGeometry(bw, bh, 8), skyCols[Math.abs(i) % 4], 0);
    bld.position.set(i * 22 + hash(i) * 6, bh / 2 - 1, -92 - hash(i + 5) * 20); S_WORLD.add(bld);
  }
  const wt = new THREE.Group(); wt.position.set(-28, 0, -82);
  for (const sx of [-1.4, 1.4]) for (const sz of [-1.4, 1.4]) wt.add(mkCyl(0.18, 0.24, 14, 0x627084, sx, 7, sz, 6));
  wt.add(mkCyl(3.4, 3.2, 5.2, 0xc6d4e2, 0, 16.5, 0, 14));
  wt.add(M(new THREE.ConeGeometry(3.8, 2.6, 14), 0x7c8ea2, 0)); wt.children[wt.children.length - 1].position.y = 20.4;
  S_WORLD.add(wt);
  for (let i = -6; i <= 6; i++) {
    const hl = M(SPH(32 + hash(i + 8) * 14, 18), i % 2 ? 0x609658 : 0x72a862, 0);
    hl.scale.set(1.9, 0.62, 0.8); hl.position.set(i * 44, -6.0, -112 - hash(i) * 20); S_WORLD.add(hl);
  }

  const carCols = [0xe65c52, 0x5c96d8, 0xf4c84c, 0x68b47c];
  for (let i = 0; i < 6; i++) {
    const cx = -95 + i * 38 + 8; if (Math.abs(cx - 4) < 18) continue;
    const car = new THREE.Group(); car.position.set(cx, 0.1, i % 2 ? -15.6 : -21.4);
    car.add(mkBox(3.4, 0.9, 1.65, carCols[i % 4], 0, 0.72, 0, 0.16));
    car.add(mkBox(1.85, 0.78, 1.5, carCols[i % 4], -0.2, 1.48, 0, 0.18));
    for (const wx of [-1.05, 1.05]) for (const wz of [-0.78, 0.78]) {
      const wh = M(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 12), 0x262834, 0); wh.rotation.x = PI / 2; wh.position.set(wx, 0.36, wz); car.add(wh);
    }
    S_WORLD.add(car);
  }

  for (let x = -180; x <= 180; x += 14) {
    for (const lz of [-13.4, -23.6]) {
      const lp = new THREE.Group(); lp.position.set(x, 0, lz);
      lp.add(mkCyl(0.08, 0.13, 4.4, 0x2c3244, 0, 2.2, 0, 8));
      lp.add(mkBox(0.55, 0.10, 0.14, 0x2c3244, 0, 4.4, lz < -18 ? 0.25 : -0.25, 0.02));
      const bulb = new THREE.Mesh(SPH(0.28, 12), basic(0xdfe8f0));
      bulb.position.set(0, 4.35, lz < -18 ? 0.48 : -0.48); lp.add(bulb); lampBulbs.push(bulb);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), basic(0xffffff, { map: lampGlowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      halo.position.copy(bulb.position); halo.visible = false; lp.add(halo); lampHalos.push(halo);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.4), basic(0xffffff, { map: lampPoolTex, transparent: true, depthWrite: false }));
      pool.rotation.x = -PI / 2; pool.position.set(0, 0.16, lz < -18 ? 0.8 : -0.8); pool.visible = false; lp.add(pool); lampPools.push(pool);
      S_WORLD.add(lp);
    }
    if (x < 180) { const wire = mkCyl(0.02, 0.02, 14.0, 0x2a2d3a, x + 7, 4.32, -13.4, 4); wire.rotation.z = PI / 2; S_WORLD.add(wire); }
  }

  // bench cleanly positioned away from lamp poles (top surface y = 1.04, front edge z = -12.44)
  streetBench.position.set(6.4, 0.14, -12.8);
  streetBench.add(mkBox(2.9, 0.16, 0.72, 0xa86f42, 0, 0.82, 0, 0.04));
  streetBench.add(mkBox(2.9, 0.56, 0.12, 0xa86f42, 0, 1.32, -0.32, 0.04));
  for (const sx of [-1.2, 1.2]) for (const sz of [-0.26, 0.26]) streetBench.add(mkBox(0.12, 0.82, 0.12, 0x2d3244, sx, 0.41, sz, 0.02));
  S_WORLD.add(streetBench);

  S_WORLD.add(mkBox(2.2, 0.08, 6.2, 0xd8d2c6, 0, 0.02, -9.2, 0.02));
  const porch = new THREE.Group(); porch.position.set(8.6, 0, -1.8);
  porch.add(mkBox(3.6, 0.24, 4.6, 0xc8b8a2, 0, 0.12, 0, 0.03));
  porch.add(mkBox(3.8, 0.22, 4.8, 0xb65a4c, 0, 4.45, 0, 0.04));
  porch.add(mkBox(1.1, 0.06, 1.6, 0x9e6a42, -0.7, 0.26, 0, 0.02));
  for (const pz of [-2.0, 2.0]) porch.add(mkCyl(0.10, 0.10, 4.2, 0xffffff, 1.55, 2.25, pz, 8));
  porch.add(mkBox(0.10, 1.0, 4.2, 0xf2ece2, 1.55, 0.72, 0, 0.02));
  for (const pz of [-1.5, 1.5]) {
    porch.add(mkCyl(0.26, 0.18, 0.44, 0xc86e44, 0.7, 0.46, pz, 10));
    const sh = new THREE.Mesh(LOBE_GEOS[0], MAT_LEAF_G[0]); sh.scale.set(0.45, 0.55, 0.45); sh.position.set(0.7, 1.02, pz); porch.add(sh);
  }
  for (let fz = -4.5; fz <= 3.5; fz += 0.9) porch.add(mkBox(0.14, 1.15, 0.12, 0xf6f2e8, 3.8, 0.58, fz, 0.02));
  porch.add(mkBox(0.10, 0.10, 8.2, 0xf6f2e8, 3.8, 0.85, -0.5, 0.02));
  porch.add(mkBox(2.8, 2.6, 2.4, 0x9ea8b8, 6.6, 1.3, 1.4, 0.04));
  const sr = M(new THREE.ConeGeometry(2.3, 1.3, 4), 0x8e4c3e, 0); sr.rotation.y = PI / 4; sr.position.set(6.6, 3.2, 1.4); porch.add(sr);
  porch.add(make3DTree(6.8, -2.5, 1.05, 'green', 9));
  porch.add(make3DTree(10.5, 0.2, 1.15, 'pink', 4));
  S_WORLD.add(porch);
}

// ---------- COZY HERO KITCHEN ----------
const S_KITCHEN = new THREE.Group(); scene.add(S_KITCHEN);
const kitchenDoorPivot = new THREE.Group();
const TABLESET = new THREE.Group(); S_KITCHEN.add(TABLESET); // hidden in living-room shots
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.78 }));
  floor.rotation.x = -PI / 2; floor.position.set(0, 0.02, -1.5); floor.receiveShadow = true; S_KITCHEN.add(floor);
  const rugTex = canvasTex(256, 256, (g, w, h) => {
    ['#d96c48', '#f2bc44', '#6eb8a4', '#fff4da'].forEach((c, i) => {
      g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, 124 - i * 24, 92 - i * 18, 0, 0, 2 * PI); g.fill();
    });
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.2), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }));
  rug.rotation.x = -PI / 2; rug.position.set(0, 0.03, -1.2); S_KITCHEN.add(rug);

  const wMat = new THREE.MeshStandardMaterial({ map: stripeWallTex, roughness: 0.90 });
  const tileMat = new THREE.MeshStandardMaterial({ map: backTileTex, roughness: 0.75 });
  const addWall = (w, h, x, y, z, mat = wMat) => { const b = M(new THREE.BoxGeometry(w, h, 0.26), 0xffffff, 0, mat); b.position.set(x, y, z); S_KITCHEN.add(b); };
  addWall(4.4, 7.6, -4.8, 3.8, -6.2); addWall(4.4, 7.6, 4.8, 3.8, -6.2);
  addWall(5.2, 2.5, 0, 1.25, -6.2); addWall(5.2, 2.1, 0, 6.55, -6.2);
  S_KITCHEN.add(mkBox(5.6, 0.22, 0.42, 0xffffff, 0, 2.52, -6.12, 0.04));
  S_KITCHEN.add(mkBox(5.6, 0.22, 0.36, 0xffffff, 0, 5.52, -6.12, 0.04));
  S_KITCHEN.add(mkBox(0.20, 3.1, 0.36, 0xffffff, -2.6, 4.02, -6.12, 0.03));
  S_KITCHEN.add(mkBox(0.20, 3.1, 0.36, 0xffffff, 2.6, 4.02, -6.12, 0.03));
  S_KITCHEN.add(mkBox(0.08, 3.0, 0.14, 0xffffff, 0, 4.02, -6.12, 0.02));
  S_KITCHEN.add(mkBox(5.2, 0.08, 0.14, 0xffffff, 0, 4.02, -6.12, 0.02));
  const curtainRod = mkCyl(0.05, 0.05, 6.8, 0x8a5c34, 0, 5.82, -5.85, 10); curtainRod.rotation.z = PI / 2; S_KITCHEN.add(curtainRod);
  const makeCurtain = side => {
    const tex = canvasTex(180, 360, (g, cw, ch) => {
      outlineShape(g, () => {
        g.beginPath(); g.moveTo(20, 10); g.lineTo(cw - 20, 10);
        g.quadraticCurveTo(side > 0 ? cw - 60 : cw - 10, ch * 0.55, cw - 18, ch - 12);
        g.lineTo(18, ch - 12);
        g.quadraticCurveTo(side > 0 ? 10 : 60, ch * 0.55, 20, 10); g.closePath();
      }, '#ea922c', '#9a5418', 8, () => {
        g.strokeStyle = 'rgba(130,68,14,0.28)'; g.lineWidth = 10;
        for (const x of [52, 92, 132]) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x + (side > 0 ? -12 : 12), ch - 12); g.stroke(); }
      });
      g.fillStyle = '#fff4d4'; g.fillRect(side > 0 ? 14 : 62, ch * 0.54, 104, 18);
    });
    return cardMesh(tex, 1.35, 3.7, { x: side * 2.55, y: 3.92, z: -5.80 });
  };
  S_KITCHEN.add(makeCurtain(-1), makeCurtain(1));
  for (let i = -1; i <= 1; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 6.2), basic(0xfff4d0, { transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }));
    ray.position.set(i * 1.4, 3.6, -4.0); ray.rotation.set(-0.42, 0.08, -0.18); sunRays.add(ray);
  }
  S_KITCHEN.add(sunRays);

  const lw = M(new THREE.BoxGeometry(0.26, 7.6, 10.5), 0xffffff, 0, wMat); lw.position.set(-6.9, 3.8, -1.2); S_KITCHEN.add(lw);
  const rw1 = M(new THREE.BoxGeometry(0.26, 7.6, 3.55), 0xffffff, 0, wMat); rw1.position.set(6.9, 3.8, -4.675); S_KITCHEN.add(rw1);
  const rw2 = M(new THREE.BoxGeometry(0.26, 7.6, 4.75), 0xffffff, 0, wMat); rw2.position.set(6.9, 3.8, 1.675); S_KITCHEN.add(rw2);
  const rwTop = M(new THREE.BoxGeometry(0.26, 3.2, 2.20), 0xffffff, 0, wMat); rwTop.position.set(6.9, 6.0, -1.8); S_KITCHEN.add(rwTop);
  S_KITCHEN.add(mkBox(0.36, 4.45, 0.18, 0xffffff, 6.86, 2.22, -2.92, 0.02));
  S_KITCHEN.add(mkBox(0.36, 4.45, 0.18, 0xffffff, 6.86, 2.22, -0.68, 0.02));
  S_KITCHEN.add(mkBox(0.36, 0.22, 2.42, 0xffffff, 6.86, 4.45, -1.8, 0.02));
  S_KITCHEN.add(mkBox(14.2, 0.2, 10.5, 0xfaf2e2, 0, 7.6, -1.2, 0.02));
  S_KITCHEN.add(mkCyl(0.04, 0.04, 1.8, 0x3b3538, 0, 6.6, -1.2, 8));
  const shade = M(new THREE.ConeGeometry(0.78, 0.52, 16), 0xf6c466, 0); shade.position.set(0, 5.6, -1.2); S_KITCHEN.add(shade);

  const bs = M(new THREE.BoxGeometry(12.8, 1.35, 0.10), 0xffffff, 0, tileMat); bs.position.set(0, 2.15, -6.02); S_KITCHEN.add(bs);
  S_KITCHEN.add(mkBox(12.8, 1.5, 1.35, 0x72b6a4, 0, 0.76, -5.35, 0.05));
  S_KITCHEN.add(mkBox(13.0, 0.14, 1.52, 0xf2e4cc, 0, 1.56, -5.32, 0.03));
  for (let i = -5; i <= 5; i++) {
    const cx = i * 1.1;
    S_KITCHEN.add(mkBox(0.95, 0.88, 0.08, 0x5ea290, cx, 0.58, -4.65, 0.03));
    S_KITCHEN.add(mkBox(0.95, 0.34, 0.08, 0x5ea290, cx, 1.24, -4.65, 0.03));
    const k1 = M(SPH(0.045, 8), 0xe6be54, 0); k1.position.set(cx, 1.24, -4.58); S_KITCHEN.add(k1);
    const k2 = M(SPH(0.045, 8), 0xe6be54, 0); k2.position.set(cx + 0.32, 0.82, -4.58); S_KITCHEN.add(k2);
  }
  S_KITCHEN.add(mkBox(1.5, 0.08, 0.9, 0xb8c4d0, -1.8, 1.63, -5.25, 0.02));
  S_KITCHEN.add(mkCyl(0.05, 0.06, 0.45, 0xd8e0ea, -1.8, 1.85, -5.65, 8));

  const shelfRowTex = (seed) => canvasTex(600, 140, (g, w, h) => {
    for (let i = 0; i < 6; i++) {
      const ix = 54 + i * 96, pick = (i + seed) % 5;
      if (pick === 0) for (let p = 0; p < 3; p++) outlineShape(g, () => { g.beginPath(); g.ellipse(ix, 118 - p * 12, 34, 10, 0, 0, 2 * PI); }, p % 2 ? '#fff' : '#f4e6c6', DEF_OUT, 5);
      else if (pick === 1) { outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 22, 54, 44, 72, 10); }, ['#e66a4e', '#62a866', '#f2b844'][i % 3], DEF_OUT, 6); outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 24, 40, 48, 18, 6); }, '#8a5c34', DEF_OUT, 5); g.fillStyle = '#fff9ee'; g.fillRect(ix - 14, 78, 28, 20); }
      else if (pick === 2) { outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 30, 62, 60, 62, 10); }, '#d94e3b', DEF_OUT, 6); outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 32, 50, 64, 14, 7); }, '#4a4a5e', DEF_OUT, 5); }
      else if (pick === 3) { outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 20, 74, 38, 50, 8); }, ['#4c9be8', '#f4d24c', '#90d0b8'][i % 3], DEF_OUT, 6); g.strokeStyle = DEF_OUT; g.lineWidth = 6; g.beginPath(); g.arc(ix + 20, 98, 12, -PI / 2, PI / 2); g.stroke(); }
      else { outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 24, 38, 48, 86, 6); }, ['#f29e4c', '#5c84d0', '#88b86a'][i % 3], DEF_OUT, 6); g.fillStyle = '#fff5dc'; g.fillRect(ix - 16, 62, 32, 24); }
    }
  });
  [[-4.7, 3.3, 1], [-4.7, 4.45, 2], [4.7, 3.3, 3], [4.7, 4.45, 4]].forEach(([sx, sy, sd]) => {
    S_KITCHEN.add(mkBox(3.4, 0.14, 0.62, 0xc28e5c, sx, sy, -5.75, 0.03));
    S_KITCHEN.add(cardMesh(shelfRowTex(sd), 3.3, 0.78, { x: sx, y: sy + 0.44, z: -5.68, lit: true }));
  });

  const tb = new THREE.Group(); tb.position.set(0, 0, -1.2);
  tb.add(mkBox(4.8, 0.22, 2.3, 0xffffff, 0, 1.24, 0, 0.06, new THREE.MeshStandardMaterial({ map: woodTableTex, roughness: 0.72 })));
  for (const px of [-1.2, 0.8]) { const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), basic(0xfff4da)); pm.rotation.x = -PI / 2; pm.position.set(px, 1.36, 0.22); tb.add(pm); }
  for (const sx of [-2.0, 2.0]) for (const sz of [-0.9, 0.9]) tb.add(mkBox(0.22, 1.24, 0.22, 0x9c6838, sx, 0.62, sz, 0.03));
  TABLESET.add(tb);
  const addChair = (x, z, ry) => {
    const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry;
    ch.add(mkBox(0.86, 0.14, 0.82, 0xc2864a, 0, 0.78, 0, 0.03));
    for (const sx of [-0.34, 0.34]) for (const sz of [-0.32, 0.32]) ch.add(mkBox(0.1, 0.78, 0.1, 0x8a582e, sx, 0.39, sz, 0.02));
    ch.add(mkBox(0.86, 0.14, 0.1, 0xc2864a, 0, 1.62, -0.36, 0.02));
    for (const bx of [-0.26, 0, 0.26]) ch.add(mkBox(0.08, 0.82, 0.08, 0xb07640, bx, 1.2, -0.36, 0.02));
    TABLESET.add(ch);
  };
  addChair(-2.9, -1.2, PI / 2); addChair(2.9, -1.2, -PI / 2); addChair(-1.1, -2.55, 0); addChair(1.1, -2.55, 0);

  const addPlant = (x, y, z, s = 1) => {
    const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s);
    p.add(mkCyl(0.24, 0.17, 0.38, 0xc86e44, 0, 0.19, 0, 10));
    const cr = new THREE.Mesh(LOBE_GEOS[1], MAT_LEAF_G[1]); cr.scale.set(0.45, 0.56, 0.45); cr.position.y = 0.68; p.add(cr);
    S_KITCHEN.add(p);
  };
  addPlant(-2.2, 2.62, -6.02, 0.66); addPlant(2.2, 2.62, -6.02, 0.60);
  addPlant(-5.9, 0.02, -3.5, 1.45); addPlant(5.6, 0.02, -4.4, 1.30);
  addPlant(-5.8, 1.63, -5.1, 0.72); addPlant(5.2, 1.63, -5.1, 0.78);

  const frame1 = sign('HOME', 1.4, 1.0, '#fff9ee', '#4e7c58', 150); frame1.position.set(-4.7, 5.7, -6.04); S_KITCHEN.add(frame1);
  const frame2 = sign('EAT GOOD', 1.6, 0.9, '#fff9ee', '#c8603c', 125); frame2.position.set(4.7, 5.7, -6.04); S_KITCHEN.add(frame2);

  TABLESET.add(mkCyl(0.45, 0.28, 0.22, 0xe8b86a, 1.78, 1.46, -1.35, 14));
  for (const [fx, fz, fc] of [[1.65, -1.3, 0xe64a3b], [1.89, -1.32, 0xf2942c], [1.77, -1.44, 0xf6c94c]]) {
    const fr = M(SPH(0.14, 10), fc, 0); fr.position.set(fx, 1.62, fz); TABLESET.add(fr);
  }
  TABLESET.add(mkBox(0.44, 0.68, 0.22, 0xf2bc44, -2.14, 1.69, -1.35, 0.03));
  TABLESET.add(mkBox(0.26, 0.52, 0.26, 0xf4f8ff, -1.74, 1.61, -1.42, 0.03));
  S_KITCHEN.add(mkBox(0.9, 0.52, 0.58, 0xf2d8ae, 3.2, 1.88, -5.18, 0.08));
  S_KITCHEN.add(mkCyl(0.26, 0.30, 0.36, 0xd84c3e, -3.5, 1.81, -5.18, 12));
  kitchenDoorPivot.position.set(6.78, 0, -2.85);
  kitchenDoorPivot.add(mkBox(0.16, 4.28, 2.12, 0xa86c3e, 0, 2.14, 1.06, 0.04));
  const dKnob = M(SPH(0.09, 10), 0xe6be54, 0); dKnob.position.set(-0.14, 1.9, 1.75); kitchenDoorPivot.add(dKnob);
  S_KITCHEN.add(kitchenDoorPivot);
  const rail = mkCyl(0.03, 0.03, 2.2, 0x3b3538, -1.8, 2.55, -5.9, 8); rail.rotation.z = PI / 2; S_KITCHEN.add(rail);
  for (let i = 0; i < 4; i++) S_KITCHEN.add(mkBox(0.08, 0.45, 0.06, 0x8a6440, -2.5 + i * 0.46, 2.25, -5.9, 0.02));
  for (let i = 0; i < 8; i++) S_KITCHEN.add(mkCyl(0.10, 0.10, 0.28 + hash(i) * 0.16, [0xfff2d2, 0xe8b468, 0xd85c48, 0x76b876][i % 4], 0.4 + i * 0.34, 1.78, -5.45, 8));
  S_KITCHEN.add(mkBox(2.0, 1.5, 0.1, 0xdfe4ee, -3.5, 0.76, -4.64, 0.03));
  S_KITCHEN.add(mkBox(1.5, 0.85, 0.12, 0x2e3444, -3.5, 0.78, -4.62, 0.03));
}

// ---------- CAST ----------
const addTo = (parent, mesh, x = 0, y = 0, z = 0) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
function longHair(a, c) { addTo(a.head, CM(RB(0.92, 0.72, 0.34, 0.16), c, 0.028), 0, 0.30, -0.30); }
function hairBun(a, c) { addTo(a.head, CM(SPH(0.20, 14), c, 0.026), 0, 1.00, -0.18); }
function specs(a, tube = 0.018) {
  for (const s of [-1, 1]) addTo(a.head, new THREE.Mesh(new THREE.TorusGeometry(0.125, tube, 8, 22), basic(0x22194f)), s * 0.175, 0.48, 0.515);
  addTo(a.head, new THREE.Mesh(RB(0.1, 0.022, 0.022, 0.005), basic(0x22194f)), 0, 0.50, 0.52);
}
const HERO = human({ name: 'hero', shirt: 0xe64438, zipper: true, hairStyle: 'bald' });
const ELDER = human({ name: 'elder', shirt: 0xb8423a, vest: 0x8a5a3c, hairStyle: 'grandpa', hair: 0xe2e4ec, faceDef: { brow: 'grandpa' } });
const DAD = human({ name: 'dad', shirt: 0x3d82d6, pants: 0x34302c, hairStyle: 'slick', hair: 0x4b3428 });
const MOM = human({ name: 'mom', shirt: 0xf2bc44, pants: 0x5a4868, hairStyle: 'slick', hair: 0x6e3f2a }); longHair(MOM, 0x6e3f2a);
const GRAN = human({ name: 'gran', shirt: 0x7e5cb8, hairStyle: 'headscarf', scarfCol: 0x2a8f7a });
const TEACH = human({ name: 'teacher', shirt: 0xf4ecd6, vest: 0x5a8c60, hairStyle: 'slick', hair: 0x3a2a30 }); hairBun(TEACH, 0x3a2a30); specs(TEACH);
const JUNE = human({ name: 'june', shirt: 0xe89a3c, pants: 0x3f5a7a, hairStyle: 'slick', hair: 0x2f2236 }); longHair(JUNE, 0x2f2236);
const JUNEOLD = human({ name: 'juneold', shirt: 0xe89a3c, pants: 0x3f5a7a, hairStyle: 'slick', hair: 0xd6d8e2 }); hairBun(JUNEOLD, 0xd6d8e2); specs(JUNEOLD, 0.032);
const OLIVER = human({ name: 'oliver', shirt: 0x4c9c68, zipper: true, hairStyle: 'slick', hair: 0x8a5a30 });
const GIRL = human({ name: 'girl', shirt: 0xee7fa8, pants: 0x7a5cb0, hairStyle: 'slick', hair: 0x4b3428 }); hairBun(GIRL, 0x4b3428);
const XS = [0x4c9be8, 0x68b47c, 0x9a6cc0, 0xd8704c, 0x5a6478, 0xc85878].map((c, i) =>
  human({ name: 'extra' + i, shirt: c, hairStyle: i % 3 === 2 ? 'bald' : 'slick', hair: [0x2f2236, 0x8a5a30, 0x4b3428][i % 3] }));
const STORY_CAST = [HERO, ELDER, DAD, MOM, GRAN, TEACH, JUNE, JUNEOLD, OLIVER, GIRL, ...XS];
STORY_CAST.forEach(a => scene.add(a.root));

// ---------- invisibility (private materials per character) ----------
STORY_CAST.forEach(a => {
  const seen = new Map(); a.gm = []; a.gmesh = [];
  a.root.traverse(o => {
    if (!o.isMesh) return;
    let c = seen.get(o.material);
    if (!c) {
      const m = o.material; c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
      seen.set(m, c); a.gm.push({ c, ol: m.side === THREE.BackSide, op: m.opacity, tr: m.transparent, dw: m.depthWrite });
    }
    o.material = c; a.gmesh.push([o, o.castShadow]);
  });
});
function ghost(a, al) {
  al = clamp01(al);
  if (al > 0.02 && al < 0.97) al = Math.max(al, 0.36);
  for (const g of a.gm) {
    const tr = g.tr || al < 0.99;
    if (g.c.transparent !== tr) { g.c.transparent = tr; g.c.needsUpdate = true; }
    g.c.opacity = g.op * al * (g.ol ? al * al * 0.7 : 1); g.c.depthWrite = g.dw;
  }
  for (const [o, cs] of a.gmesh) o.castShadow = cs && al > 0.5;
  if (al <= 0.02) a.root.visible = false;
}

// ---------- props ----------
const FREE = [];
const item = (...parts) => { const g = new THREE.Group(); parts.forEach(p => g.add(p)); scene.add(g); g.visible = false; FREE.push(g); return g; };
const ball = (r, c, x = 0, y = 0, z = 0) => { const m = M(SPH(r, 14), c, 0); m.position.set(x, y, z); return m; };
const ring = (r, tube, c, x = 0, y = 0, z = 0) => { const m = M(new THREE.TorusGeometry(r, tube, 8, 24), c, 0); m.position.set(x, y, z); return m; };
const glow = (w, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), basic(0xffffff, { map: lampGlowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); return m; };
const BISCUIT = item(mkCyl(0.17, 0.17, 0.07, 0xd9a25a)); 
const TOWEL = item(mkBox(0.82, 0.92, 0.10, 0xf4f8ff, 0, 0, 0, 0.05), mkBox(0.84, 0.12, 0.12, 0xe65c52, 0, -0.28, 0), ball(0.36, 0xf4f8ff, 0, 0.42, -0.04));
const ATLAS = item(mkBox(0.66, 0.50, 0.16, 0x3f6ea8), mkBox(0.58, 0.42, 0.18, 0xfff4da, 0.02, 0, 0), mkBox(0.66, 0.50, 0.04, 0x3f6ea8, 0, 0, 0.10), ball(0.12, 0x68b47c, 0, 0, 0.12));
const TEA = item(mkCyl(0.14, 0.11, 0.22, 0xffffff), ring(0.07, 0.022, 0xffffff, 0.16, 0, 0));
const CAKE = item(mkCyl(0.56, 0.56, 0.30, 0xfff0e0, 0, 0.15, 0, 20), mkCyl(0.58, 0.58, 0.08, 0xee7fa8, 0, 0.32, 0, 20), mkCyl(0.03, 0.03, 0.24, 0x4c9be8, 0, 0.48, 0), ball(0.06, 0xffc84c, 0, 0.65, 0));
const SLICE = item(mkBox(0.36, 0.22, 0.30, 0xfff0e0), mkBox(0.38, 0.06, 0.32, 0xee7fa8, 0, 0.13, 0), mkCyl(0.14, 0.14, 0.02, 0xffffff, 0, -0.13, 0));
const COINS = item(...[0, 1, 2, 3].map(i => mkCyl(0.10, 0.10, 0.035, 0xf2c43c, i * 0.05, i * 0.04, 0)));
const BOOK = item(mkBox(0.14, 0.52, 0.40, 0xc8503c));
const PENCIL = item(mkBox(0.04, 0.42, 0.04, 0xf2c43c, 0, 0, 0, 0.01));
const PAD = item(mkCard(0.66, 0.80, 264, 320, g => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 264, 320); g.strokeStyle = '#22194f'; g.fillStyle = '#22194f'; g.lineWidth = 9; g.lineCap = 'round';
  g.strokeRect(5, 5, 254, 310); g.beginPath(); g.arc(132, 160, 105, 0, 2 * PI); g.stroke();
  for (const x of [90, 174]) { g.beginPath(); g.arc(x, 122, 11, 0, 2 * PI); g.fill(); }
  g.fillStyle = '#ffb3a0'; g.beginPath(); g.ellipse(146, 172, 46, 33, 0.35, 0, 2 * PI); g.fill(); g.stroke();
  g.beginPath(); g.arc(132, 205, 42, 0.2 * PI, 0.8 * PI); g.stroke();
}));
const COAT = item(mkBox(0.92, 0.82, 0.50, 0x3b5478, 0, 0, 0, 0.18));
const REDLAMP = item(mkCyl(0.17, 0.20, 0.10, 0x2c3244, 0, -0.24, 0), new THREE.Mesh(SPH(0.21, 14), basic(0xff4a38)), mkCyl(0.12, 0.17, 0.10, 0x2c3244, 0, 0.22, 0), ring(0.14, 0.025, 0x2c3244, 0, 0.34, 0), glow(2.0, 0, 0, 0.05));
const SOUP = item(mkCyl(0.26, 0.17, 0.20, 0x4c9be8), mkCyl(0.22, 0.22, 0.03, 0xf2a03c, 0, 0.11, 0));
const BLANKET = item(mkBox(1.16, 0.80, 0.66, 0x9aa4b4, 0, 0, 0, 0.26));
const DISH = item(mkCyl(0.34, 0.24, 0.07, 0xffffff), ring(0.24, 0.02, 0x4c9be8));
DISH.children[1].rotation.x = PI / 2;
const DOG = item(mkBox(1.0, 0.48, 0.46, 0xc8905a, 0, 0.56, 0, 0.2), ball(0.30, 0xc8905a, 0.58, 0.92, 0), ball(0.09, 0x22194f, 0.86, 0.90, 0), ball(0.045, 0x22194f, 0.78, 1.03, 0.17),
  mkBox(0.14, 0.34, 0.12, 0x8a5a34, 0.48, 1.06, 0.27), mkBox(0.1, 0.42, 0.1, 0x8a5a34, -0.55, 0.86, 0),
  ...[[-0.34, 0.16], [0.34, 0.16], [-0.34, -0.16], [0.34, -0.16]].map(([x, z]) => mkCyl(0.07, 0.07, 0.36, 0xc8905a, x, 0.18, z)));
const BIKE = item(ring(0.46, 0.055, 0x22194f, -0.66, 0.50, 0), ring(0.46, 0.055, 0x22194f, 0.66, 0.50, 0), mkBox(1.25, 0.08, 0.08, 0x3d82d6, 0, 0.72, 0), mkBox(0.08, 0.56, 0.08, 0x3d82d6, -0.2, 0.92, 0), mkBox(0.34, 0.08, 0.18, 0x22194f, -0.2, 1.22, 0), mkBox(0.08, 0.78, 0.08, 0x3d82d6, 0.62, 0.90, 0), mkBox(0.08, 0.06, 0.56, 0x22194f, 0.62, 1.30, 0));
const MAILBOX = item(mkBox(0.14, 1.1, 0.14, 0x6b472d, 0, 0.55, 0), mkBox(0.76, 0.54, 0.46, 0xd84c3e, 0, 1.32, 0, 0.2), mkBox(0.06, 0.38, 0.08, 0xf2c43c, 0.42, 1.62, 0));
const PUFF = item(...Array.from({ length: 26 }, (_, i) => ball(0.07 + hash(i) * 0.12, 0xffffff, (hash(i + 1) - 0.5) * 1.8, (hash(i + 2) - 0.5) * 2.0, (hash(i + 3) - 0.3) * 0.9)));
const AMBU = item(mkBox(3.6, 1.8, 1.7, 0xf6f8fc, 0, 1.3, 0, 0.14), mkBox(1.1, 1.2, 1.66, 0xf6f8fc, 2.2, 1.0, 0, 0.2), mkBox(3.62, 0.2, 1.72, 0xe64438, 0, 0.9, 0), mkBox(0.7, 0.2, 0.06, 0xe64438, 0, 1.7, 0.87), mkBox(0.2, 0.7, 0.06, 0xe64438, 0, 1.7, 0.87), mkBox(0.5, 0.16, 0.4, 0x4c9be8, 0.6, 2.3, 0),
  ...[-1.1, 1.9].map(x => { const w = mkCyl(0.42, 0.42, 0.24, 0x262834, x, 0.42, 0.82); w.rotation.x = PI / 2; return w; }));
const SLIPPERS = [JUNE, JUNEOLD].map(a => [0, 1].map(i => { const s = CM(RB(0.34, 0.20, 0.48, 0.10), 0xf29ac0, 0.024); s.position.set(0, -0.39, 0.10); s.visible = false; a.knees[i].add(s); return s; }));

// ---------- extra sets ----------
const mkSet = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
function room(g, wall, floorC) {
  addTo(g, mkBox(16, 0.1, 12, floorC), 0, -0.04, -1);
  addTo(g, mkBox(16, 8, 0.3, wall), 0, 4, -6.4);
  addTo(g, mkBox(0.3, 8, 12, shadeHex(wall, -0.08)), -7.6, 4, -1);
  addTo(g, mkBox(0.3, 8, 12, shadeHex(wall, -0.08)), 7.6, 4, -1);
  addTo(g, mkBox(16, 0.3, 0.1, '#ffffff'), 0, 0.2, -6.2);
}
const SCHOOL = mkSet(); room(SCHOOL, '#d8e8f2', '#c89b6e');
addTo(SCHOOL, mkBox(5.6, 2.6, 0.12, 0x8a5c34), 0, 3.4, -6.2); addTo(SCHOOL, mkBox(5.3, 2.35, 0.14, 0x2f5c4a), 0, 3.4, -6.17);
[[-2.4, -1.4], [0, -1.4], [2.4, -1.4], [-2.4, 0.9], [2.4, 0.9]].forEach(([x, z]) => {
  addTo(SCHOOL, mkBox(1.6, 0.12, 0.8, 0xc28e5c), x, 1.28, z);
  for (const s of [-0.68, 0.68]) addTo(SCHOOL, mkBox(0.1, 1.24, 0.6, 0x5a6478), x + s, 0.62, z);
  addTo(SCHOOL, mkBox(0.8, 0.14, 0.7, 0xa86c3e), x, 0.78, z - 0.72);
});
const CINEMA = mkSet(); room(CINEMA, '#7a2f4a', '#4a2c44');
addTo(CINEMA, mkBox(3.6, 1.5, 1.0, 0xb83c48), 2.0, 0.75, -2.0); addTo(CINEMA, mkBox(3.8, 0.14, 1.2, 0xf2c46c), 2.0, 1.56, -2.0);
for (const x of [-4.6, -2.6]) { addTo(CINEMA, mkBox(1.5, 2.2, 0.1, 0xf2c46c), x, 3.2, -6.2); addTo(CINEMA, mkBox(1.3, 2.0, 0.12, 0x2e3a6a), x, 3.2, -6.17); addTo(CINEMA, ball(0.34, 0xfff0c0), x, 3.5, -6.08); }
for (let i = 0; i < 12; i++) addTo(CINEMA, new THREE.Mesh(SPH(0.11, 10), basic(0xffe8a0)), -5.5 + i, 5.4, -6.15);
const LIBRARY = mkSet(); room(LIBRARY, '#8a6a52', '#9c6c44');
for (const sx of [-5.2, -1.8, 1.8, 5.2]) {
  addTo(LIBRARY, mkBox(2.9, 5.2, 0.5, 0x6b472d), sx, 2.6, -6.0);
  for (let r = 0; r < 4; r++) {
    addTo(LIBRARY, mkBox(2.7, 0.1, 0.56, 0xc28e5c), sx, 0.5 + r * 1.22, -5.92);
    for (let i = 0; i < 9; i++) { const hh = 0.62 + hash(sx * 7 + r * 13 + i) * 0.34; addTo(LIBRARY, mkBox(0.22, hh, 0.34, [0xc8503c, 0x3f6ea8, 0x5a8c60, 0xf2bc44, 0x7e5cb8][(i + r) % 5]), sx - 1.12 + i * 0.28, 0.56 + r * 1.22 + hh / 2, -5.75); }
  }
}
const libDesk = [mkBox(2.4, 0.16, 1.1, 0xb07640, 2.4, 1.25, -1.6), mkBox(0.14, 1.2, 0.9, 0x8a582e, 1.35, 0.6, -1.6), mkBox(0.14, 1.2, 0.9, 0x8a582e, 3.45, 0.6, -1.6),
  mkBox(0.86, 0.14, 0.8, 0xc2864a, 2.4, 0.78, -2.65), mkBox(0.86, 1.1, 0.1, 0xc2864a, 2.4, 1.4, -3.05), mkCyl(0.04, 0.06, 0.7, 0x2c3244, 3.25, 1.68, -1.8), mkCyl(0.14, 0.34, 0.28, 0x4e8c68, 3.25, 2.12, -1.8)];
libDesk.forEach(m => LIBRARY.add(m));
const SQUEAKY = item(mkBox(0.86, 0.14, 0.82, 0x4ca6ef, 0, 0.78, 0), mkBox(0.86, 0.9, 0.1, 0x4ca6ef, 0, 1.36, -0.38), ...[-0.34, 0.34].flatMap(x => [mkBox(0.1, 0.78, 0.1, 0x8a582e, x, 0.39, -0.3), mkBox(0.1, 0.78, 0.1, 0x8a582e, x, 0.39, 0.3)]));

const LIVING = mkSet();
addTo(LIVING, mkBox(2.9, 0.34, 1.0, 0x5e8cc0, 0, 0, 0, 0.14), -3.6, 0.68, -2.6);
addTo(LIVING, mkBox(2.9, 1.1, 0.3, 0x5e8cc0, 0, 0, 0, 0.14), -3.6, 1.3, -3.15);
for (const s of [-1.5, 1.5]) addTo(LIVING, mkBox(0.34, 0.95, 1.1, 0x4e78ac, 0, 0, 0, 0.14), -3.6 + s, 0.6, -2.65);
addTo(LIVING, mkBox(1.5, 1.6, 1.0, 0xf4f8ff, 0, 0, 0, 0.1), 4.0, 0.82, -3.7);
addTo(LIVING, ring(0.46, 0.07, 0x8a96a8), 4.0, 0.82, -3.17);
addTo(LIVING, new THREE.Mesh(new THREE.CircleGeometry(0.43, 24), basic(0x34405c)), 4.0, 0.82, -3.18);
const DRAPE2 = item(...Array.from({ length: 9 }, (_, i) => { const m = CM(new THREE.CylinderGeometry(0.12, 0.19, 3.0, 16), i % 2 ? 0xf7a13a : 0xffb652, 0.018); m.position.set(-0.8 + i * 0.2, 1.75, (i % 2) * 0.07); return m; }), mkBox(2.2, 0.10, 0.10, 0x8a5c34, 0, 3.32, 0.05), ball(0.10, 0xe6be54, -1.15, 3.32, 0.05), ball(0.10, 0xe6be54, 1.15, 3.32, 0.05));

const FIELD = mkSet();
addTo(FIELD, mkBox(90, 0.1, 60, 0x35543e), 0, -0.06, -16);
for (const z of [-2.6, -1.4]) addTo(FIELD, mkBox(60, 0.1, 0.12, 0x9aa4b4), 0, 0.12, z);
for (let x = -28; x <= 28; x += 0.9) addTo(FIELD, mkBox(0.28, 0.1, 1.8, 0x5a4030), x, 0.04, -2.0);
const pond = addTo(FIELD, new THREE.Mesh(new THREE.CircleGeometry(3.6, 36), basic(0x8fb4d8)), -8.5, 0.02, -7.5); pond.rotation.x = -PI / 2; pond.scale.set(1.5, 0.8, 1);
addTo(FIELD, mkCyl(0.07, 0.09, 1.2, 0x2c3244), 2.6, 0.6, -1.2);
const pipe = addTo(FIELD, new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.6, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x8c5a40, roughness: 0.9, side: THREE.DoubleSide })), 6.5, 1.1, -4.6); pipe.rotation.x = PI / 2;
addTo(FIELD, ring(1.15, 0.11, 0x6e4430), 6.5, 1.1, -3.3);
for (let i = 0; i < 22; i++) addTo(FIELD, make3DTree(0, 0, 0.9 + hash(i) * 0.5, 'pine', i), -30 + i * 2.9, 0, -15 - hash(i + 4) * 8);
for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(LOBE_GEOS[i % 3], MAT_LEAF_G[2]); b.scale.set(0.8, 0.6, 0.8); addTo(FIELD, b, (i % 2 ? 1 : -1) * (9 + hash(i) * 12), 0.4, -3 - hash(i + 2) * 9); }

const nearLamps = S_WORLD.children.filter(o => o.position.z === -13.4 && Math.abs(o.position.x) < 14 && o.children.length > 3);

// ---------- staging helpers ----------
const WD = WORDS.map(w => String(w[2]).toLowerCase().replace(/[^a-z]/g, ''));
function at(phrase) {
  const p = phrase.toLowerCase().split(/\s+/).map(x => x.replace(/[^a-z]/g, ''));
  for (let i = 0; i <= WD.length - p.length; i++) if (p.every((x, j) => WD[i + j] === x)) return WORDS[i][0];
  throw new Error('Phrase not found in data.js: ' + phrase);
}
const ramp = (t, a, d = 1) => ease((t - a) / d);
const seatY = s => 0.96 - 0.88 * s;
function who(a, x, z, { y = 0, ry = 0, s = 1, pose = {}, face = {}, al = 1 } = {}) {
  put(a, x, y, z, ry, s); a.pose(pose); a.face(face); ghost(a, al); return a;
}
const sitAt = (a, x, z, o = {}) => who(a, x, z, { ...o, y: seatY(o.s ?? 1), pose: { sit: true, aLx: -0.5, aRx: -0.5, ...(o.pose || {}) } });
const hold = (p, a, hand = 0, ox = 0, oy = 0, oz = 0.14) => holdUpright(p, a, hand, ox, oy, oz);
const show = (p, x, y, z, ry = 0, s = 1) => put(p, x, y, z, ry, s);
const talk = t => (Math.sin(t * 13) > 0 ? 'talk' : 'tiny');
const walk = (t, sp = 7) => ({ lL: Math.sin(t * sp) * 0.5, lR: -Math.sin(t * sp) * 0.5, aLx: -Math.sin(t * sp) * 0.4, aRx: Math.sin(t * sp) * 0.4 });
const wave = t => ({ aRz: 2.5 + Math.sin(t * 9) * 0.3, eR: 0.3 });
const HOLD = { aLx: -0.55, eLx: -0.9 };
const C = (px, py, pz, lx, ly, lz, fov = 38) => () => cam([px, py, pz], [lx, ly, lz], fov);
const CU = (a, yaw = 0, d = 3.6, fov = 36) => () => {
  const h = wp(a.head); h.y += 0.45 * a.root.scale.y;
  return cam([h.x + Math.sin(yaw) * d, h.y + 0.25, h.z + Math.cos(yaw) * d], [h.x, h.y - 0.12, h.z], fov);
};
const ON = (p, d = 2.4, up = 0.4, fov = 34) => () => { const v = wp(p); return cam([v.x + 0.3, v.y + up, v.z + d], [v.x, v.y, v.z], fov); };
const wide = [C(0, 3.1, 7.2, 0, 1.8, -2, 42), C(-2.8, 2.8, 6.0, 0.3, 1.7, -2.3, 40), C(2.7, 2.5, 5.6, -0.3, 1.7, -2.3, 40)];
const street = [C(0, 3.6, -5.5, 0, 1.8, -19, 46), C(-7, 2.6, -9, 0, 1.6, -17, 42), C(6.5, 2.2, -10, 0, 1.6, -17, 40)];
const field = [C(0, 3.2, 9.5, 0, 1.6, -3, 44), C(-5, 2.4, 6, 0.5, 1.5, -3, 40), C(5, 2.0, 6, -0.5, 1.6, -3, 40)];

let FX = null; // 2D weather for the current frame
const rain = t => () => { octx.strokeStyle = 'rgba(210,232,255,0.55)'; octx.lineWidth = 2; octx.beginPath(); for (let i = 0; i < 220; i++) { const x = hash(i) * 1400 - 60, y = (hash(i + 9) * 800 + t * 900) % 800 - 40; octx.moveTo(x, y); octx.lineTo(x - 7, y + 24); } octx.stroke(); };
const fogVeil = t => () => { for (let i = 0; i < 9; i++) { const x = ((hash(i) * 1600 + t * (14 + i * 3)) % 1800) - 260, y = 180 + hash(i + 3) * 460; const g = octx.createRadialGradient(x, y, 10, x, y, 300); g.addColorStop(0, 'rgba(230,238,250,0.17)'); g.addColorStop(1, 'rgba(230,238,250,0)'); octx.fillStyle = g; octx.fillRect(x - 300, y - 300, 600, 600); } };

const SETS = {
  living: () => { S_KITCHEN.visible = LIVING.visible = true; S_WORLD.visible = true; TABLESET.visible = false; },
  dining: () => { S_KITCHEN.visible = S_WORLD.visible = TABLESET.visible = true; },
  school: () => { SCHOOL.visible = true; },
  cinema: () => { CINEMA.visible = true; rim.intensity = 10; rim.position.set(0, 4.5, 1); },
  library: () => { setTimeOfDay(true, false); lampLights.forEach(l => l.intensity = 0); LIBRARY.visible = true; rim.intensity = 18; rim.position.set(2.8, 3.2, 0.2); },
  street: () => { S_WORLD.visible = true; nearLamps.forEach(o => o.visible = false); },
  rainy: () => { S_WORLD.visible = true; nearLamps.forEach(o => o.visible = false); setFog(0xaebccd, 14, 110); sky.material.map = skyTex.atk; skyDayObjs.visible = false; sun.intensity = 1.2; },
  fog: () => { setTimeOfDay(true, false); lampLights.forEach(l => l.intensity = 0); FIELD.visible = true; setFog(0x8c98b4, 7, 42); rim.intensity = 14; rim.position.set(0, 4, 3); FX = fogVeil(T); }
};

// ---------- STORYBOARD (start phrase, set, camera rotation, staging) ----------
const SC = [];
const sc = (phrase, set, cams, fn) => SC.push({ t0: phrase ? at(phrase) : 0, set, cams, fn });

// hide and seek
sc(null, 'living', [wide[0], wide[1], CU(HERO, 0.3)], t => {
  who(HERO, 0, -1, { s: 0.7, al: t < at('turn invisible') ? 1 : 1 - 0.85 * ramp(t, at('turn invisible'), 1.2), face: { eyes: 'happy', mouth: 'smile' } });
});
sc('You were not behind', 'living', [C(-1, 2.6, 5, -3, 1.6, -4), C(-2.5, 2, 3.5, -3.6, 1, -2.6)], t => {
  who(DAD, t < at('You were not under') ? -1.7 : -3.4, -1.5, { ry: -2.2, pose: { tx: t < at('You were not under') ? 0.25 : 0.95, hx: 0.2 }, face: { eyes: 'wide', mouth: 'o' } });
  show(DRAPE2, -3.2, 0, -4.3);
});
sc('You were standing', 'living', [wide[0], CU(HERO, 0.2, 3.2), C(3.4, 2.6, 3.6, 3.2, 1.4, -3), ON(BISCUIT, 1.9)], t => {
  who(HERO, -0.6, -0.4, { s: 0.7, al: 0.45, pose: { aLx: -0.9, eLx: -1.2 }, face: { mouth: talk(t) } });
  hold(BISCUIT, HERO, 0, 0, 0.05);
  who(DAD, 4.0, -2.3, { ry: PI, pose: { tx: 0.8, aLx: -1.2, aRx: -1.2 } });
});
sc('By the second hour', 'living', [wide[2], CU(DAD), CU(MOM, -0.25), C(0, 3, 7, 0, 1.8, -2)], t => {
  who(DAD, 2.2, -1.4, { pose: { aLx: -1.4, eLx: -1.4, ty: Math.sin(t) * 0.4 }, face: { mouth: talk(t), brow: 'sad' } });
  who(MOM, -1.2, -1.2, { pose: { aLx: -1.1, eLx: -1.5, aRx: -1.1, eRx: -1.5, hx: 0.2 }, face: { eyes: 'closed', mouth: 'frown', brow: 'sad', tear: t > at('By the fourth') } });
  if (t > at('By the fourth')) show(TOWEL, -1.2, 1.55, -0.55, 0, 0.6);
  who(HERO, -2.6, -0.8, { s: 0.7, al: 0.3 });
});
sc('You tapped her', 'living', [C(0, 2.6, 5.5, -0.8, 1.7, -1), CU(MOM, 0.3), wide[0], CU(HERO, -0.2, 3)], t => {
  const thrown = ramp(t, at('threw the towel'), 0.5), hung = t > at('hit you directly');
  who(MOM, -1.7, -1.2, { ry: PI / 2, pose: { aRz: thrown * 2.0 }, face: { eyes: t > at('She screamed') ? 'wide' : 'closed', mouth: t > at('She screamed') ? 'open' : 'frown' } });
  who(HERO, 0.3, -1.2, { ry: -0.4, s: 0.7, al: 0.22, face: { mouth: 'smile' } });
  if (thrown < 0.05) show(TOWEL, -1.35, 1.6, -0.7, 0, 0.6);
  else show(TOWEL, lerp(-1.3, 0.3, thrown), hung ? 1.85 + Math.sin(t * 2) * 0.04 : 1.6 + Math.sin(thrown * PI) * 0.7, -0.7);
});
// house rule
sc('From that day', 'living', [wide[0], CU(DAD, 0.2), CU(MOM, -0.2), CU(HERO)], t => {
  who(DAD, -1.5, -1.6, { ry: 0.2, pose: { aRz: 1.6, eR: -1.2 }, face: { mouth: talk(t), brow: 'arch' } });
  who(MOM, 1.5, -1.6, { ry: -0.2, face: { mouth: 'tiny' } });
  who(HERO, 0, -0.2, { s: 0.7, face: { mouth: t > at('I am here') ? talk(t) : 'flat' } });
});
sc('You said it at breakfast', 'dining', [C(0, 3.2, 6, 0, 1.8, -2), CU(HERO, 0.1, 3)], t => {
  sitAt(HERO, -1.1, -2.55, { s: 0.7, al: 0.4 + 0.6 * ramp(t, at('You said it at'), 0.8), face: { mouth: talk(t) } });
  sitAt(DAD, 1.1, -2.55, { face: { mouth: 'smile' } });
});
sc('You said it on the stairs', 'living', [C(1.5, 2.4, 5, 0, 1.6, -1.5), CU(GRAN, -0.2)], t => {
  const bath = t > at('outside the bathroom');
  who(HERO, bath ? 1.6 : -0.8, -1.2, { s: 0.7, y: bath ? 0 : Math.abs(Math.sin(t * 6)) * 0.15, pose: bath ? {} : walk(t), face: { mouth: talk(t) } });
  if (bath) who(GRAN, -1.4, -1.2, { ry: 0.5, pose: { aLz: 1.8, aRz: 1.8 }, face: { eyes: 'wide', mouth: 'open', brow: 'up', sweat: true } });
});
// school
sc('School was complicated', 'school', [C(0, 3.6, 7.5, 0, 1.9, -2.5, 44), CU(HERO, 0.15, 3), CU(TEACH, -0.15, 2.2)], t => {
  const nervous = t > at('You vanished whenever');
  sitAt(HERO, 0, -2.12, { s: 0.75, al: nervous ? 0.12 + 0.3 * Math.max(0, Math.sin(t * 2.2)) : 1, face: { eyes: 'wide', mouth: 'wavy', sweat: true } });
  sitAt(XS[0], -2.4, -2.12, { s: 0.75 }); sitAt(XS[1], 2.4, -2.12, { s: 0.75 });
  who(TEACH, -2.2, -4.6, { pose: { aRz: 1.9 }, face: { mouth: talk(t) } });
});
sc('Your teacher marked', 'school', [C(2.5, 3, 5, -0.5, 1.8, -2.5), CU(TEACH, 0.1, 2.2), C(0, 2.6, 3, 0, 1.9, -2.1)], t => {
  sitAt(HERO, 0, -2.12, { s: 0.75, al: 0.2, pose: { aRz: 2.7, aRx: 0 }, face: { mouth: 'talk' } });
  sitAt(XS[0], -2.4, -2.12, { s: 0.75, face: { eyes: 'sleepy' } });
  who(TEACH, 1.8, -4.4, { ry: -0.3, pose: { ...HOLD, hy: Math.sin(t * 1.6) * 0.5 }, face: { brow: 'arch' } });
  hold(PAD, TEACH, 0, 0, 0.1);
});
// advantages
sc('At twelve', 'dining', [C(0, 3, 5.5, 0, 1.9, -2), CU(XS[2], -0.3, 3), CU(HERO, 0.3, 3)], t => {
  sitAt(HERO, -1.1, -2.55, { s: 0.82, al: t > at('You won every') ? 0.1 : 1, face: { mouth: 'smirk' } });
  sitAt(XS[2], 1.1, -2.55, { s: 0.82, face: { eyes: 'wide', mouth: 'wavy', tear: t > at('You won every') } });
  if (t > at('You escaped')) show(DISH, -0.2, 1.42 + Math.sin(t * 3) * 0.02, -0.9);
});
sc('One Saturday', 'cinema', [C(0, 3, 7, 0.6, 1.8, -2, 42), CU(XS[3], -0.3), C(-1, 2.4, 4, 1.2, 1.7, -2), ON(COINS, 4.2, 1.0)], t => {
  const paid = t > at('left the money');
  const x = paid ? 0.9 : lerp(-4.5, -0.5, ramp(t, at('One Saturday'), 4));
  who(HERO, x, -0.8, { s: 0.85, al: 0.25, ry: paid ? 0 : PI / 2, pose: paid ? { aLx: -1.2 } : walk(t, 5), face: { mouth: t > at('felt guilty') && !paid ? 'frown' : 'flat', brow: 'sad' } });
  who(XS[3], 2.2, -3.1, { ry: -0.3, face: { eyes: 'sleepy' } });
  show(COINS, 1.0, paid ? 1.68 : -5, -1.6);
});
sc('The cashier watched', 'cinema', [ON(COINS, 4.4, 1.0), CU(XS[3], -0.15, 3), C(0, 3, 7, 1, 1.8, -2, 42)], t => {
  const q = ramp(t, at('and quit'), 1.6);
  who(XS[3], lerp(2.2, -4.5, q), lerp(-3.1, -0.4, q), { ry: q > 0 ? -PI / 2 : -0.3, pose: q > 0 && q < 1 ? walk(t, 11) : { aLz: 1.2, aRz: 1.2 }, face: { eyes: 'wide', mouth: 'open', brow: 'up' } });
  show(COINS, 1.0, 1.66 + Math.sin(t * 5) * 0.12 * (1 - q), -1.6);
});
// limits
sc('At sixteen', 'rainy', [...street, CU(HERO, 0.2, 3.4)], t => {
  const wet = t > at('Rain outlined');
  who(HERO, 0, -17, { s: 0.92, al: wet ? 0.38 : 1 - 0.8 * ramp(t, at('learned the limits'), 1), pose: { aLz: 0.5, aRz: 0.5 }, face: { mouth: 'frown' } });
  if (wet) FX = rain(t);
});
sc('Flour was', 'dining', [C(0, 2.8, 5, 0, 1.8, -1.5), CU(HERO, 0.1, 3.4)], t => {
  const q = ramp(t, at('Flour was'), 0.5);
  who(HERO, 0, 0.6, { s: 0.92, al: 0.25 + 0.55 * q, face: { eyes: 'blink', mouth: 'flat' } });
  show(PUFF, 0, 2.0 - ramp(t, at('Flour was') + 0.6, 1.5) * 1.2, 1.1, 0, 0.15 + q * 0.5);
});
sc('Dogs were', 'street', [C(1, 2.2, -10, 0, 1.3, -17), ON(DOG, 3.4, 0.6), CU(HERO, -0.2)], t => {
  who(HERO, -1.2, -16, { s: 0.92, al: 0.15, face: { eyes: 'wide', mouth: 'wavy' } });
  show(DOG, 1.0, 0.1 + Math.abs(Math.sin(t * 9)) * 0.14, -16, PI);
});
sc('And being invisible', 'street', [street[0], C(3, 2.2, -10, -1, 1.4, -17), CU(XS[1], 0.2), ON(MAILBOX, 4, 0.5, 40)], t => {
  const hit = at('straight into you'), q = clamp01((t - at('cyclist') + 1.2) / Math.max(0.2, hit - at('cyclist') + 1.2)), after = t > at('then apologizing');
  const bx = after ? 0.8 : lerp(8, 0.4, q);
  who(HERO, -0.8, -16.5, { s: 0.92, al: 0.2, y: t > hit && t < hit + 0.8 ? 0.4 : 0 });
  show(BIKE, bx, 0.1, -16.5);
  if (after) who(XS[1], 2.2, -16.5, { ry: PI / 2, pose: { tx: 0.45 + Math.sin(t * 5) * 0.2, aLz: 0.6 }, face: { eyes: 'closed', mouth: talk(t), sweat: true } });
  else who(XS[1], bx - 0.2, -16.5, { ry: -PI / 2, y: 0.4, pose: { sit: true, aLx: -1.2, aRx: -1.2 }, face: { mouth: t > hit ? 'o' : 'smile' } });
  show(MAILBOX, 4.0, 0.1, -16.5);
});
// being forgotten
sc('But the strangest', 'dining', [wide[0], C(0, 3, 4.5, -1.1, 1.8, -2.5), CU(HERO, 0.1, 3.2), wide[1]], t => {
  const fade = 0.8 - 0.65 * ramp(t, at('The more you'), 4);
  sitAt(HERO, -1.1, -2.55, { s: 0.92, al: fade, face: { brow: 'sad', mouth: 'frown' } });
  const seated = t > at('Friends stopped');
  sitAt(XS[0], 1.1, -2.55, { s: 0.92, ry: 0.3, face: { mouth: talk(t), eyes: 'happy' } });
  who(XS[1], seated ? -3.8 : 3.5, seated ? 0.2 : 0.4, { ry: seated ? PI / 2 : -0.8, face: { mouth: 'smile' } });
});
sc('At your own', 'dining', [C(0, 3.6, 7, 0, 1.9, -2, 42), ON(SLICE, 2.6, 0.5), C(0, 2.8, 5, 0, 2, -2.4)], t => {
  [[XS[0], -3.0], [XS[1], -2.0], [MOM, 2.0], [DAD, 3.0], [XS[2], 0.95], [XS[3], -0.95]].forEach(([a, x], i) => who(a, x, -3.45 - (i % 2) * 0.2, { face: { eyes: 'happy', mouth: i % 2 ? 'grin' : 'smile' } }));
  show(CAKE, 1.3, 1.36, -1.0);
  show(SLICE, 0, 2.15 + Math.sin(t * 2) * 0.07, -1.6, 0.4);
});
sc('You told yourself', 'living', [C(0, 2.6, 6, 0, 1.8, -3), CU(HERO, 0.1, 3.4), C(-2, 2, 2, -3.4, 1.8, -2.8)], t => {
  sitAt(HERO, -3.6, -2.55, { al: 0.55 - 0.3 * ramp(t, at('Nobody could'), 2), face: { eyes: 'closed', mouth: 'flat', brow: 'sad' } });
});
// library
sc('By twenty four', 'library', [wide[0], C(-3, 2.6, 3, -1.5, 1.9, -5), ON(BOOK, 4.6), wide[1]], t => {
  const x = -1.8 + Math.sin(t * 0.35) * 1.8;
  who(HERO, x, -4.4, { ry: PI, al: 0.35, pose: { aLx: -2.0 - Math.max(0, Math.sin(t * 2)) * 0.5 } });
  show(BOOK, x + 0.45, 2.45 + Math.sin(t * 2) * 0.2, -5.0);
});
sc('Then one rainy', 'library', [wide[2], CU(JUNE, -0.3, 3.4), C(-1, 3, 6, 0.5, 1.8, -3), CU(JUNE, -0.6, 3), CU(HERO, 0.4)], t => {
  const look = t > at('looked up');
  sitAt(JUNE, 2.4, -2.65, { ry: look ? -0.7 : 0, pose: { hx: look ? 0 : 0.35 }, face: { eyes: look ? 'sparkle' : 'normal', mouth: t > at('you missed one') ? talk(t) : 'flat' } });
  who(HERO, -1.4, -3.4, { ry: 0.6, al: 0.2, face: { eyes: 'wide', mouth: 'o' } });
  show(PENCIL, 2.5, 1.55, -1.5); FX = t < at('a woman') ? rain(t) : null;
});
sc('You froze', 'library', [ON(ATLAS, 4.4, 0.5), CU(HERO, 0.3, 3.4), CU(JUNE, -0.5, 3.2), wide[0]], t => {
  sitAt(JUNE, 2.4, -2.65, { ry: -0.7, face: { mouth: 'smile' } });
  who(HERO, -1.2, -2.6, { ry: 0.6, al: 0.14, pose: { aLx: -1.1, aRx: -1.1 }, face: { eyes: 'wide' } });
  show(ATLAS, -0.65, 1.65 + (t > at('To her') ? Math.sin(t * 2) * 0.08 : 0), -2.0);
});
sc('She explained', 'library', [CU(JUNE, -0.4, 3.2), ON(PAD, 3.4, 0.5), C(-0.5, 2.8, 4.5, 0, 1.6, -2.5), CU(HERO, 0.4)], t => {
  sitAt(JUNE, 2.4, -2.65, { ry: -0.5, pose: HOLD, face: { mouth: talk(t), eyes: 'happy' } });
  show(PAD, 2.1, 1.67, -1.1, 0, 0.8);
  const step = t > at('The floorboard');
  who(HERO, step ? -1.6 + Math.sin(t * 0.8) * 0.8 : -1.6, -2.6, { al: 0.16, pose: step ? walk(t, 4) : {}, face: { mouth: t > at('politely coughed') ? 'o' : 'flat' } });
});
sc('Then she slid', 'library', [ON(TEA, 3.8, 1.0), CU(JUNE, -0.3), wide[2]], t => {
  sitAt(JUNE, 2.4, -2.65, { face: { mouth: 'smile' } });
  show(TEA, lerp(2.9, 1.55, ramp(t, at('slid her'), 1.6)), 1.45, -1.3);
  who(HERO, -0.4, -2.0, { ry: 0.7, al: 0.3, face: { eyes: 'wide' } });
});
sc('Nobody had waited', 'library', [CU(HERO, 0.1, 3), ON(TEA, 3.8, 0.9)], t => {
  who(HERO, 0.2, -1.6, { ry: 0.3, al: 0.3 + 0.5 * ramp(t, at('Nobody had'), 3), face: { eyes: 'sparkle', mouth: 'tiny', brow: 'sad' } });
  show(TEA, 1.55, 1.45, -1.3);
});
sc('June never asked', 'library', [wide[0], CU(JUNE, -0.3, 3.2), C(0, 2.4, 4, 0, 1.6, -2)], t => {
  sitAt(JUNE, 2.4, -2.65, { ry: -0.6, face: { mouth: talk(t), eyes: 'happy' } });
  show(SQUEAKY, -0.2, 0, -2.0, 0.5); sitAt(HERO, -0.2, -2.0, { ry: 0.5, al: 0.45, face: { mouth: 'smile' } });
});
sc('She bought a squeaky', 'library', [ON(SQUEAKY, 5.4, 1.8, 40), CU(JUNE, -0.4)], t => {
  const sat = t > at('when you sat');
  show(SQUEAKY, -0.2, sat ? Math.abs(Math.sin(t * 9)) * 0.04 : 0, -2.0, 0.5);
  if (sat) sitAt(HERO, -0.2, -2.0, { ry: 0.5, al: 0.3 });
  sitAt(JUNE, 2.4, -2.65, { ry: -0.6, face: { eyes: sat ? 'happy' : 'normal', mouth: 'smile' } });
});
sc('She drew your', 'library', [ON(PAD, 3.4, 0.4), CU(JUNE, -0.2, 3), CU(HERO, 0.3, 3)], t => {
  sitAt(JUNE, 2.4, -2.65, { pose: HOLD, face: { eyes: 'normal', mouth: 'smirk', brow: 'arch' } });
  show(PAD, 2.1, 1.67, -1.1, 0, 0.8); hold(PENCIL, JUNE, 1, 0, 0.1);
  sitAt(HERO, -0.2, -2.0, { ry: 0.5, al: 0.4, face: { brow: 'arch' } }); show(SQUEAKY, -0.2, 0, -2.0, 0.5);
});
sc('And one night', 'library', [CU(JUNE, -0.2, 3), wide[2], CU(HERO, 0.3, 3), CU(JUNE, -0.5, 2.8)], t => {
  sitAt(JUNE, 2.4, -2.65, { pose: { ...HOLD, hx: 0.3 }, face: { mouth: t > at('do you hide') ? talk(t) : 'flat' } });
  show(PAD, 2.1, 1.67, -1.1, 0, 0.8);
  sitAt(HERO, -0.2, -2.0, { ry: 0.5, al: 0.6, face: { eyes: 'wide' } }); show(SQUEAKY, -0.2, 0, -2.0, 0.5);
});
sc('You did not answer', 'library', [CU(HERO, 0.5, 3.2), wide[0]], t => {
  sitAt(JUNE, 2.4, -2.65, { ry: -0.6, face: { brow: 'sad' } });
  sitAt(HERO, -0.2, -2.0, { ry: 0.5, al: 0.6 - 0.48 * ramp(t, at('very very faint') - 0.8, 2), face: { eyes: 'closed', mouth: 'frown' } }); show(SQUEAKY, -0.2, 0, -2.0, 0.5);
});
// the fog
sc('The answer arrived', 'fog', [C(0, 5, 14, 0, 1.5, -5, 46), field[1], field[2]], t => {
  if (t > at('a six year')) who(OLIVER, lerp(0, 6.5, ramp(t, at('a six year'), 7)), -3.2, { ry: PI / 2, s: 0.68, pose: walk(t), al: 1 - ramp(t, at('did not come'), 1.5) });
});
sc('His mother said', 'living', [CU(XS[5], 0.1, 3), C(0, 2.8, 6, 0, 1.8, -2)], t => {
  who(XS[5], -0.4, -1.2, { pose: { aLx: -1.1, eLx: -1.5, aRx: -1.1, eRx: -1.5 }, face: { mouth: talk(t), brow: 'sad', tear: true } });
  who(XS[0], 1.6, -1.8, { ry: -0.5, face: { brow: 'sad' } });
});
const searchers = (t, z = -5) => [XS[1], XS[2], XS[3], XS[4]].forEach((a, i) => {
  who(a, -6 + i * 3.6 + Math.sin(t * 0.3 + i) * 0.8, z - (i % 2) * 1.5, { ry: Math.sin(t * 0.7 + i * 2) * 0.9, pose: { ...walk(t + i, 4), aRx: -1.3 }, face: { mouth: talk(t + i), brow: 'sad' } });
});
sc('Searchers swept', 'fog', [field[0], CU(XS[2], 0.2), field[1]], t => searchers(t));
sc('You walked past', 'fog', [field[2], CU(HERO, 0.2), field[0]], t => {
  searchers(t, -6); who(HERO, lerp(-6, 3, ramp(t, at('You walked past'), 8)), -1.2, { ry: PI / 2, al: 0.3, pose: walk(t, 5) });
});
sc('A child who', 'fog', [C(6.5, 2, 3.5, 6.5, 1, -4), CU(OLIVER, -0.1, 2.8), C(3.5, 2.4, 4, 6.2, 1.2, -4)], t => {
  who(OLIVER, 6.5, -3.55, { s: 0.68, y: -0.2, pose: { sit: true, aLx: -0.9, aRx: -0.9, hx: 0.25 }, face: { eyes: 'normal', mouth: 'wavy', brow: 'sad', tear: t > at('nobody is coming') } });
  if (t > at('when grown ups')) searchers(t, -9);
});
sc('So you did not', 'fog', [field[0], C(-4, 2.2, 5, -1, 1.5, -2), CU(HERO, 0.6), C(-9, 3, 4, -7, 0.5, -6), CU(HERO, -0.4, 3)], t => {
  const x = lerp(-9, 3.6, ramp(t, at('You walked along'), 13));
  who(HERO, x, -2.0, { ry: PI / 2, al: 0.42, pose: walk(t, 4), face: { mouth: talk(t) } });
});
sc('From inside', 'fog', [C(5, 1.8, 2.5, 6.4, 1, -4), CU(OLIVER, -0.2, 2.6), CU(HERO, 0.7, 3), C(2, 2.6, 5, 5, 1.2, -3)], t => {
  who(OLIVER, 6.5, -3.4, { s: 0.68, y: -0.2, ry: -0.5, pose: { sit: true }, face: { eyes: t > at('that is not') ? 'normal' : 'wide', brow: 'arch', mouth: t > at('a very small') && t < at('It is you') ? talk(t) : 'flat' } });
  who(HERO, 4.3, -2.2, { ry: 1.0, al: 0.4, pose: { tx: 0.3 }, face: { mouth: t > at('It is you') ? talk(t) : 'smile' } });
});
const carry = (t, x, al, moving = true, pose = {}) => {
  who(HERO, x, -1.4, { al, ry: 0.35, pose: { ...(moving ? walk(t, 5) : {}), tx: 0.2, ...pose }, face: { mouth: 'flat', brow: 'sad' } });
  who(OLIVER, x - 0.68, -1.8, { s: 0.66, y: 1.12, ry: 0.35, pose: { sit: true, aLx: -1.5, aRx: -1.5 }, face: { brow: 'sad', mouth: 'wavy' } });
};
sc('He was shivering', 'fog', [CU(OLIVER, 0.3, 3), field[1], C(1, 2.6, 6, 1, 1.7, -2)], t => {
  if (t < at('lifted him')) {
    who(OLIVER, 2.2, -1.6, { s: 0.68, y: -0.15, pose: { sit: true }, face: { eyes: 'closed', mouth: 'wavy', brow: 'sad' } });
    who(HERO, 0.7, -1.6, { ry: 1.2, al: 0.45, pose: { tx: 0.45, aLx: -1.0, aRx: -1.0 } });
    if (t > at('You wrapped')) show(COAT, 2.2, 0.85, -1.45);
  } else { const x = lerp(1, -1, ramp(t, at('lifted him'), 4)); carry(t, x, 0.35); show(COAT, x - 0.2, 2.05, -1.65, 0.35); }
});
sc('That was when', 'fog', [field[0], C(-3, 2.2, 5, -0.5, 2, -2), field[2], CU(OLIVER, 0.2, 3.4)], t => {
  carry(t, -0.6 + Math.sin(t * 0.25), 0.08); show(COAT, -0.8 + Math.sin(t * 0.25), 2.05, -1.65, 0.35);
  if (t > at('The searchers')) searchers(t, -10);
});
const lampAt = (y = 0) => show(REDLAMP, 2.6, 1.5 + y, -1.2);
const lampPost = () => { lampAt(); rim.color.set(0xff8a70); rim.position.set(2.6, 2.2, 0.4); };
sc('The only signal', 'fog', [ON(REDLAMP, 3.4, 0.4), C(-2, 2.4, 6, 1, 1.6, -2), CU(HERO, 0.2, 3.4)], t => {
  lampPost(); carry(t, 0.2, 0.15, false);
});
sc('They needed to see you', 'fog', [CU(HERO, 0, 3), CU(HERO, 0.5, 3.4), CU(OLIVER, 0.3, 3), ON(REDLAMP, 2.6)], t => {
  lampPost(); carry(t, 0.8, 0.12 + 0.07 * Math.max(0, Math.sin(t * 7)), false);
});
sc('Then Oliver tightened', 'fog', [CU(OLIVER, 0.35, 2.6), CU(HERO, 0.1, 2.8), C(0, 2.6, 5, 1, 2, -1.6)], t => {
  lampPost(); carry(t, 0.8, 0.22, false, { hy: -0.4 });
});
sc('You lifted the lamp', 'fog', [C(0, 2.0, 6.5, 1, 2.6, -1.6, 42), CU(HERO, 0.2, 4), ON(REDLAMP, 3.2, -0.6), C(-2.5, 1.2, 5, 1, 2.6, -1.5, 42), CU(HERO, -0.2, 3.2)], t => {
  const up = ramp(t, at('You lifted the'), 1.2), col = 0.2 + 0.8 * ramp(t, at('Color poured'), 6);
  carry(t, 0.8, col, false, { aLz: up * 2.7, hx: -0.15 });
  hold(REDLAMP, HERO, 0, 0, 0.25);
  HERO.face({ eyes: t > at('did not wish') ? 'sparkle' : 'closed', mouth: 'flat', brow: 'up' });
  rim.color.set(0xffc0a0); rim.position.set(1.4, 3.6, 1.2); rim.intensity = 14 + col * 14;
});
sc('Over here you', 'fog', [CU(HERO, 0.1, 3.2), C(0, 2.2, 8, 0.8, 2.4, -2, 44)], t => {
  carry(t, 0.8, 1, false, { aLz: 2.7 + Math.sin(t * 9) * 0.25 }); hold(REDLAMP, HERO, 0, 0, 0.25);
  HERO.face({ eyes: 'closed', mouth: 'open', brow: 'up' });
});
sc('Forty torches', 'fog', [field[0], CU(HERO, 0, 3.6), C(0, 4.5, 11, 0, 1.6, -3, 46), CU(OLIVER, 0.3, 3)], t => {
  carry(t, 0.8, 1, false, { aLz: 2.4 }); hold(REDLAMP, HERO, 0, 0, 0.25); HERO.face({ eyes: 'blink', mouth: 'smile' });
  [-7, -4.6, -2.4, 4, 6.2, 8.4].forEach((x, i) => { who(XS[i], x, -4.5 - (i % 2) * 1.6, { ry: Math.atan2(0.8 - x, 4), pose: { aRx: -1.5 }, face: { eyes: 'wide', mouth: 'grin' } }); });
  rim.intensity = 36; rim.position.set(0.8, 4, 3);
  FX = () => { fogVeil(t)(); flash(0.10 * Math.max(0, 1 - (t - at('Forty torches')) * 0.6)); };
});
// after
sc('Oliver went home', 'dining', [CU(OLIVER, 0.1, 3), ON(SOUP, 2.2, 0.8), C(0, 3, 6, 0, 1.8, -2)], t => {
  sitAt(OLIVER, -1.1, -2.55, { s: 0.68, face: { eyes: 'happy', mouth: 'smile' } });
  sitAt(XS[5], 1.1, -2.55, { face: { eyes: 'happy', mouth: 'smile' } });
  show(SOUP, -1.1, 1.46, -1.95);
});
const bench = (t, face = {}) => {
  show(AMBU, -3.6, 0.1, -19.5);
  who(HERO, 0, -17.2, { y: seatY(1), pose: { sit: true, aLx: -0.4, aRx: -0.4 }, face: { mouth: 'smile', ...face } });
  show(BLANKET, 0, 1.55, -17.3);
  addSeat.position.set(0, 0, -17.3); addSeat.visible = true;
};
const addSeat = item(mkBox(1.5, 0.85, 0.7, 0x3b4868, 0, 0.42, 0));
sc('You sat on the back', 'street', [C(-1, 2.6, -11, -1.2, 1.6, -18), CU(HERO, 0.2, 3.4), C(3, 2.4, -12, 0, 1.8, -17.5)], t => {
  bench(t, { eyes: t > at('looked you right') ? 'sparkle' : 'normal' });
  who(XS[0], 1.8, -16.8, { ry: -1.1, pose: { aRx: -1.2 + Math.sin(t * 8) * 0.2 }, face: { eyes: 'happy', mouth: talk(t) } });
  who(XS[2], -2.0, -17, { ry: 1.0, face: { mouth: 'smile' } });
});
const slip = i => SLIPPERS[i].forEach(s => s.visible = true);
sc('Then June pushed', 'street', [C(2, 2.4, -11, 1.5, 1.6, -17.5), () => { const v = wp(JUNE.root); return cam([v.x + 0.4, 2.0, v.z + 6.2], [v.x, 1.25, v.z], 34); }, CU(JUNE, -0.3, 3), CU(HERO, 0.3, 3), C(0.5, 2.6, -12, 1, 2, -17.2)], t => {
  bench(t, { eyes: 'wide', mouth: 'flat' });
  const q = ramp(t, at('Then June'), 3.5);
  who(JUNE, lerp(6, 1.6, q), -16.6, { ry: -1.0, pose: q < 1 ? walk(t, 9) : { tx: t > at('studied your') ? 0.25 : 0 }, face: t > at('and frowned') ? { mouth: 'frown', brow: 'angry' } : { eyes: 'wide', mouth: 'o' } });
  slip(0);
});
sc('I have been drawing', 'street', [CU(JUNE, 0.15, 2.8), CU(HERO, -0.45, 3), C(0.8, 2.6, -12, 0.8, 2, -17)], t => {
  bench(t, { eyes: t > at('she said') ? 'happy' : 'wide', mouth: t > at('she said') ? 'grin' : 'flat' });
  who(JUNE, 1.6, -16.6, { ry: -1.0, pose: { aRz: 0.9, eR: -1.4, tx: 0.2 }, face: { mouth: talk(t), brow: 'arch' } }); slip(0);
});
// decades later
const oldPair = (t, jf = {}, hf = {}) => {
  sitAt(ELDER, -1.1, -2.55, { face: { mouth: 'smile', ...hf } });
  sitAt(JUNEOLD, 1.1, -2.55, { face: { mouth: 'smile', eyes: 'happy', ...jf } });
};
sc('Decades drifted', 'street', [C(0, 7, 2, 0, 1.5, -22, 46), C(-6, 2.4, -10, 0, 1.6, -17)], t => {
  const x = lerp(-3, 1, ramp(t, at('Decades drifted'), 3.2));
  who(ELDER, x, -17, { ry: PI / 2, pose: walk(t, 3), face: { mouth: 'smile' } });
  who(JUNEOLD, x + 1.2, -17, { ry: PI / 2, pose: walk(t + 0.4, 3), face: { mouth: 'smile' } });
});
sc('You still vanished', 'dining', [C(0, 3.2, 6, 0, 1.9, -2), ON(DISH, 2.6, 0.7), CU(JUNEOLD, -0.2, 3)], t => {
  const d = t > at('usually when');
  oldPair(t, { mouth: d ? 'smirk' : 'smile', eyes: d ? 'normal' : 'happy' });
  ghost(ELDER, d ? 1 - 0.9 * ramp(t, at('mentioned washing') - 0.3, 0.8) : 1);
  if (d) show(DISH, -0.3, 1.42, -1.0);
});
sc('June grew silver', 'dining', [CU(JUNEOLD, -0.1, 2.8), wide[0], C(0, 2.8, 4.5, 0, 2, -2.5)], t => oldPair(t, { mouth: 'smile' }, { eyes: 'happy' }));
sc('One quiet afternoon', 'living', [wide[0], CU(GIRL, 0.1, 3), CU(ELDER, -0.3, 3.2), wide[1]], t => {
  const count = t > at('began counting');
  who(GIRL, 0, -0.6, { s: 0.66, pose: { aLx: -1.5, eLx: -1.9, aRx: -1.5, eRx: -1.9 }, face: { eyes: 'closed', mouth: count ? talk(t) : 'smile' } });
  who(ELDER, -2.0, -1.8, { ry: 0.6, face: { mouth: 'smile' } }); show(DRAPE2, 2.8, 0, -2.0);
});
sc('You could have', 'living', [CU(ELDER, -0.2, 3.4), C(2, 2.6, 5, 1.8, 1.6, -2)], t => {
  who(ELDER, 1.2, -1.6, { al: 1 - 0.6 * Math.sin(PI * ramp(t, at('You could have'), 3)), face: { eyes: 'closed', mouth: 'smirk' } });
  show(DRAPE2, 2.8, 0, -2.0); who(GIRL, -1.4, -0.4, { s: 0.66, ry: 0.4, pose: { aLx: -1.5, eLx: -1.9, aRx: -1.5, eRx: -1.9 }, face: { eyes: 'closed', mouth: talk(t) } });
});
const hiding = t => {
  show(DRAPE2, 2.6, 0, -1.6);
  who(ELDER, 1.8, -2.05, { pose: { hz: Math.sin(t) * 0.04 }, face: { eyes: 'happy', mouth: 'smile' } });
  ELDER.knees.forEach(k => k.rotation.set(0, 0, 0));
  [-0.3, 0.3].forEach((dx, i) => show(SHOES[i], 2.2 + dx, 0.12, -1.3));
};
const SHOES = [0, 1].map(() => item(mkBox(0.34, 0.20, 0.62, 0xf29ac0, 0, 0, 0, 0.1)));
sc('Instead you crouched', 'living', [C(2.2, 2.4, 4.5, 2.4, 1.4, -1.6), C(2.6, 2.0, 4.0, 2.1, 1.25, -1.6, 34), C(0, 3, 7, 1, 1.6, -2)], t => {
  hiding(t); ELDER.root.position.y = -0.45;
});
sc('Being invisible meant', 'living', [C(0, 3.2, 8, 0.6, 1.8, -2, 42), C(-2, 2.6, 6, 1.2, 1.6, -2)], t => {
  hiding(t); ELDER.root.position.y = -0.45;
  const q = ramp(t, at('Being invisible meant'), 3.5);
  who(GIRL, lerp(-2.4, 0.9, q), -0.7, { s: 0.66, ry: 0.9, pose: q < 1 ? walk(t, 8) : {}, face: { mouth: 'smile' } });
});
sc('It took you', 'living', [C(1.4, 2.6, 5, 1.6, 1.5, -1.4), CU(GIRL, -0.5, 3), C(0.5, 2.8, 6.5, 1.4, 1.7, -1.6)], t => {
  const found = t > at('best part was');
  if (found) {
    show(DRAPE2, 4.1, 0, -1.6);
    who(ELDER, 2.4, -1.4, { ry: -0.6, y: -0.2, pose: { aLx: -1.2, aRx: -1.2 }, face: { eyes: 'happy', mouth: 'grin' } });
    who(GIRL, 1.2, -0.9, { s: 0.66, ry: 0.9, pose: { aLz: 2.2, aRz: 2.2 }, face: { eyes: 'happy', mouth: 'laugh' } });
  } else {
    hiding(t); ELDER.root.position.y = -0.45;
    who(GIRL, 0.9, -0.7, { s: 0.66, ry: 0.9, pose: { aRx: -1.4 }, face: { eyes: 'wide', mouth: 'o' } });
  }
});

// ---------- shot list: every scene is cut into 2-4 s shots ----------
SC.sort((a, b) => a.t0 - b.t0);
const SHOTS = [];
SC.forEach((s, i) => {
  const t1 = i + 1 < SC.length ? SC[i + 1].t0 : END, n = Math.max(1, Math.ceil((t1 - s.t0) / 3.9)), d = (t1 - s.t0) / n;
  for (let j = 0; j < n; j++) SHOTS.push([s.t0 + j * d, s.t0 + (j + 1) * d, s, s.cams[j % s.cams.length]]);
});

function hideAll() {
  reset(); FX = null;
  [S_WORLD, S_KITCHEN, SCHOOL, CINEMA, LIBRARY, LIVING, FIELD].forEach(g => g.visible = false);
  STORY_CAST.forEach(a => { a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(1); a.pose(); ghost(a, 1); a.root.visible = false; });
  FREE.forEach(p => { p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
  SLIPPERS.flat().forEach(s => s.visible = false);
  nearLamps.forEach(o => o.visible = true);
  rim.color.set(0xffd9a0); kitchenDoorPivot.rotation.y = 0;
  setTimeOfDay(false, false);
}

function renderOne(t) {
  T = Math.max(0, Math.min(END, t));
  hideAll();
  const sh = SHOTS.find(s => T >= s[0] && T < s[1]) || SHOTS[SHOTS.length - 1];
  const k = clamp01((T - sh[0]) / Math.max(0.001, sh[1] - sh[0]));
  SETS[sh[2].set]();
  sh[2].fn(T);
  const c = sh[3]();
  c.pos.lerp(c.look, 0.07 * ease(k)); // gentle push-in
  applyCam(c);
  renderer.render(scene, camera);

  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, out.width, out.height);
  octx.drawImage(renderer.domElement, 0, 0, out.width, out.height);
  octx.setTransform(out.width / W, 0, 0, out.height / H, 0, 0);
  if (FX) FX();
  vignette();
  const fadeOut = clamp01((T - (END - 0.45)) / 0.45);
  if (fadeOut > 0) { octx.fillStyle = `rgba(0,0,0,${fadeOut})`; octx.fillRect(0, 0, W, H); }
  octx.setTransform(1, 0, 0, 1, 0, 0);
  return out.toDataURL('image/jpeg', 0.9);
}

window.DUR = END;
window.DURATION = END;
window.SHOTS = SHOTS.map(([a, b]) => [a, b]);
window.BOARD = window.SHOTS;
window.renderFrame = renderOne;
window.ready = false;
(async () => {
  try { await document.fonts.load('900 48px InterB'); await document.fonts.ready; } catch (e) {}
  window.ready = true;
})();
