// ==================== WHAT IF YOU COULD READ MINDS — shots.js (1920x1080) ====================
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
const CAST = [];
function person(o, extra) { const a = human(o); scene.add(a.root); CAST.push(a); if (extra) extra(a); return a; }
const longHair = c => a => addTo(a.head, CM(RB(0.92, 0.72, 0.34, 0.16), c, 0.028), 0, 0.30, -0.30);
const hairBun = c => a => addTo(a.head, CM(SPH(0.20, 14), c, 0.026), 0, 1.00, -0.18);
function specs(a) {
  for (const s of [-1, 1]) addTo(a.head, new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.026, 8, 22), basic(0x22194f)), s * 0.175, 0.48, 0.515);
  addTo(a.head, new THREE.Mesh(RB(0.1, 0.024, 0.024, 0.005), basic(0x22194f)), 0, 0.50, 0.52);
}
const HERO = person({ name: 'hero', shirt: 0xe64438, zipper: true, hairStyle: 'bald' });
const ELDER = person({ name: 'elder', shirt: 0xb8423a, vest: 0x8a5a3c, hairStyle: 'grandpa', hair: 0xe2e4ec, faceDef: { brow: 'grandpa' } });
const MOM = person({ name: 'mom', shirt: 0xf2bc44, pants: 0x5a4868, hairStyle: 'slick', hair: 0x6e3f2a }, longHair(0x6e3f2a));
const AUNT = person({ name: 'aunt', shirt: 0xfff6f8, pants: 0xf4e8ee, hairStyle: 'slick', hair: 0x4b3428 }, a => { hairBun(0x4b3428)(a); addTo(a.head, CM(RB(1.0, 0.8, 0.12, 0.06), 0xffffff, 0.02), 0, 0.45, -0.52); });
const GROOM = person({ name: 'groom', shirt: 0x2c3244, pants: 0x22263a, hairStyle: 'slick', hair: 0x2f2236 });
const TEACH = person({ name: 'teacher', shirt: 0xf4ecd6, vest: 0x5a8c60, hairStyle: 'slick', hair: 0x3a2a30 }, a => { hairBun(0x3a2a30)(a); specs(a); });
const DRIVER = person({ name: 'driver', shirt: 0x4a6a9c, vest: 0x2c3a5a, hairStyle: 'grandpa', hair: 0x8a7a70 });
const PRINCIPAL = person({ name: 'principal', shirt: 0x5a6478, vest: 0x3a4054, hairStyle: 'bald' }, a => {
  for (const s of [-1, 1]) { const m = addTo(a.head, CM(RB(0.24, 0.085, 0.07, 0.035), 0x3a2a24, 0.012), s * 0.11, 0.27, 0.50); m.rotation.z = -s * 0.28; }
});
const FRIEND = person({ name: 'friend', shirt: 0x4c9c68, zipper: true, hairStyle: 'slick', hair: 0x8a5a30 });
const NORA = person({ name: 'nora', shirt: 0x3f8c94, vest: 0xfff0d8, pants: 0x4a3c58, hairStyle: 'slick', hair: 0x2f2236 }, hairBun(0x2f2236));
const NORAOLD = person({ name: 'noraold', shirt: 0x3f8c94, vest: 0xfff0d8, pants: 0x4a3c58, hairStyle: 'slick', hair: 0xd6d8e2 }, a => { hairBun(0xd6d8e2)(a); specs(a); });
const NURSE = person({ name: 'nurse', shirt: 0x8cc8e8, pants: 0x5a8cb4, hairStyle: 'slick', hair: 0x6e3f2a }, longHair(0x6e3f2a));
const HARDWARE = person({ name: 'hardware', shirt: 0x9a6a3c, vest: 0x5a4030, hairStyle: 'grandpa', hair: 0xb8bac4, faceDef: { brow: 'grandpa' } });
const LANDLORD = person({ name: 'landlord', shirt: 0x6a4c8c, vest: 0x3a2a4c, hairStyle: 'slick', hair: 0x2f2236 }, specs);
const XS = [0x4c9be8, 0x68b47c, 0x9a6cc0, 0xd8704c, 0x5a6478, 0xc85878, 0xe8b83c, 0x3fa8a0, 0xb85c3c, 0x7080c8].map((c, i) =>
  person({ name: 'extra' + i, shirt: c, hairStyle: i % 4 === 3 ? 'bald' : 'slick', hair: [0x2f2236, 0x8a5a30, 0x4b3428, 0xc8883c][i % 4] }, i % 3 === 1 ? longHair([0x2f2236, 0x8a5a30, 0x4b3428, 0xc8883c][i % 4]) : null));

// ---------- props ----------
const FREE = [];
const item = (...parts) => { const g = new THREE.Group(); parts.forEach(p => g.add(p)); scene.add(g); g.visible = false; FREE.push(g); return g; };
const ball = (r, c, x = 0, y = 0, z = 0) => { const m = M(SPH(r, 14), c, 0); m.position.set(x, y, z); return m; };
const ring = (r, tube, c, x = 0, y = 0, z = 0) => { const m = M(new THREE.TorusGeometry(r, tube, 8, 24), c, 0); m.position.set(x, y, z); return m; };
const flat = (m, x, y, z) => { m.rotation.x = PI / 2; m.position.set(x, y, z); return m; };
const rollAt = (x, y, z, s = 1) => { const g = new THREE.Group(); g.add(mkCyl(0.19, 0.20, 0.13, 0xd99a4e)); g.add(flat(ring(0.13, 0.028, 0x9a5a28), 0, 0.075, 0)); g.add(flat(ring(0.06, 0.028, 0x9a5a28), 0, 0.078, 0)); g.position.set(x, y, z); g.scale.setScalar(s); return g; };
const COOKIES = item(mkCyl(0.55, 0.45, 0.06, 0xffffff), ...[[-0.22, 0], [0.2, 0.12], [0.08, -0.2]].map(([x, z]) => mkCyl(0.16, 0.16, 0.06, 0xc8883c, x, 0.07, z)));
const ONECOOKIE = item(mkCyl(0.17, 0.17, 0.06, 0xc8883c), ball(0.035, 0x5a3420, 0.05, 0.04, 0.03), ball(0.035, 0x5a3420, -0.07, 0.04, -0.02));
const TEACUP = item(mkCyl(0.15, 0.11, 0.24, 0x8cc8e8), ring(0.08, 0.024, 0x8cc8e8, 0.18, 0, 0));
const DOG = item(mkBox(1.0, 0.48, 0.46, 0xc8905a, 0, 0.56, 0, 0.2), ball(0.30, 0xc8905a, 0.58, 0.92, 0), ball(0.09, 0x22194f, 0.86, 0.90, 0), ball(0.045, 0x22194f, 0.78, 1.03, 0.17), ball(0.045, 0x22194f, 0.78, 1.03, -0.17),
  mkBox(0.14, 0.34, 0.12, 0x8a5a34, 0.48, 1.06, 0.27), mkBox(0.14, 0.34, 0.12, 0x8a5a34, 0.48, 1.06, -0.27), mkBox(0.1, 0.42, 0.1, 0x8a5a34, -0.55, 0.86, 0),
  ...[[-0.34, 0.16], [0.34, 0.16], [-0.34, -0.16], [0.34, -0.16]].map(([x, z]) => mkCyl(0.07, 0.07, 0.36, 0xc8905a, x, 0.18, z)));
const PAPER = item(mkBox(0.5, 0.66, 0.04, 0xfffaf0), mkBox(0.3, 0.03, 0.02, 0x8a96a8, 0, 0.14, 0.03, 0.005), mkBox(0.3, 0.03, 0.02, 0x8a96a8, 0, 0.02, 0.03, 0.005), ring(0.09, 0.022, 0xe64438, 0, -0.16, 0.03));
const ROLL = item(rollAt(0, 0, 0, 1.25));
const TOWEL = item(mkBox(0.6, 0.5, 0.09, 0xf4f8ff, 0, 0, 0, 0.05), mkBox(0.62, 0.09, 0.11, 0xe65c52, 0, -0.16, 0));
const CLOTH = item(mkBox(0.42, 0.08, 0.30, 0xf2bc44, 0, 0, 0, 0.03));
const TIN = item(mkCyl(0.22, 0.22, 0.42, 0xb8c0cc), mkCyl(0.225, 0.225, 0.2, 0x8a3c2c), flat(ring(0.22, 0.02, 0x6a7080), 0, 0.21, 0), ...[0, 1, 2].map(i => mkCyl(0.09, 0.09, 0.03, 0xf2c43c, i * 0.09 - 0.09, 0.23 + i * 0.02, 0)));
const SACKS = item(mkBox(0.9, 0.62, 0.55, 0xeadcb8, 0, 0.31, 0, 0.2), mkBox(0.9, 0.62, 0.55, 0xe2d0a8, 0.9, 0.31, 0, 0.2), mkBox(0.9, 0.55, 0.55, 0xf0e2c0, 0.45, 0.88, 0, 0.2));
const BENCH = item(mkBox(3.4, 0.16, 0.8, 0xa86c3e, 0, 0.77, 0), mkBox(3.4, 0.7, 0.12, 0xa86c3e, 0, 1.4, -0.38), ...[-1.5, 1.5].map(x => mkBox(0.16, 0.72, 0.6, 0x5a4030, x, 0.36, 0)));
const BUSSHELL = item(
  mkBox(8.3, 0.14, 2.5, 0x5a6478, 0, 0.45, 0),                                   // cabin floor
  ...[-1.22, 1.22].flatMap(z => [mkBox(8.4, 1.15, 0.12, 0xf2b83c, 0, 0.95, z, 0.05), mkBox(8.42, 0.12, 0.16, 0xffffff, 0, 1.55, z, 0.04)]), // side walls up to the window sill
  ...[-4.15, 4.15].map(x => mkBox(0.14, 1.15, 2.5, 0xf2b83c, x, 0.95, 0, 0.05)),
  mkBox(8.4, 0.16, 2.6, 0xf2b83c, 0, 3.6, 0, 0.07),                              // roof
  ...[-4.1, -1.4, 1.4, 4.1].flatMap(x => [-1.22, 1.22].map(z => mkBox(0.11, 1.95, 0.11, 0xf2b83c, x, 2.55, z, 0.04))),
  ...[[-2.6, 1.33], [0, 1.35], [3.0, 1.46]].flatMap(([x, top]) => [mkBox(0.95, 0.16, 0.8, 0x3f6ea8, x, top - 0.18, 0), mkBox(0.95, 1.1, 0.14, 0x3f6ea8, x, top + 0.3, -0.45), mkBox(0.2, top - 0.72, 0.3, 0x2c3244, x, (top + 0.2) / 2, 0)]),
  ...[-2.7, 2.7].map(x => flat(mkCyl(0.6, 0.6, 0.3, 0x262834), x, 0.45, 1.36)));

// ---------- sets ----------
const mkSet = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
function room(g, wall, floorC) {
  addTo(g, mkBox(16, 0.1, 13, floorC), 0, -0.05, -0.5);
  addTo(g, mkBox(16, 8, 0.3, wall), 0, 4, -6.4);
  addTo(g, mkBox(0.3, 8, 13, shadeHex(wall, -0.08)), -7.6, 4, -0.5);
  addTo(g, mkBox(0.3, 8, 13, shadeHex(wall, -0.08)), 7.6, 4, -0.5);
  addTo(g, mkBox(16, 0.3, 0.1, '#ffffff'), 0, 0.2, -6.2);
}
const art = (g, x, y, z, c1, c2, w = 1.1, h = 0.85) => addTo(g, mkCard(w, h, 220, 170, q => {
  q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 220, 170); q.fillStyle = c1; q.fillRect(12, 12, 196, 146);
  q.fillStyle = c2; q.beginPath(); q.arc(70, 66, 30, 0, 2 * PI); q.fill(); q.beginPath(); q.moveTo(12, 158); q.lineTo(100, 80); q.lineTo(208, 158); q.fill();
}), x, y, z);
const bulbs = (g, y, z) => { for (let i = 0; i < 24; i++) addTo(g, new THREE.Mesh(SPH(0.085, 8), basic([0xffd45c, 0xff7a66, 0x7ad0ff][i % 3])), -6.9 + i * 0.6, y - Math.abs(Math.sin(i * 0.8)) * 0.18, z); };
const plant = (g, x, z, s = 1) => { addTo(g, mkCyl(0.3 * s, 0.22 * s, 0.5 * s, 0xc8704c), x, 0.25 * s, z); for (let i = 0; i < 6; i++) addTo(g, ball(0.24 * s, i % 2 ? 0x4e9c58 : 0x68b86c), x + (hash(i) - 0.5) * 0.5 * s, (0.7 + hash(i + 2) * 0.5) * s, z + (hash(i + 4) - 0.5) * 0.4 * s); };
const shelfRow = (g, x, y, z, w, n, seed) => { addTo(g, mkBox(w, 0.1, 0.5, 0xc28e5c), x, y, z); for (let i = 0; i < n; i++) { const hh = 0.26 + hash(seed + i) * 0.3; addTo(g, mkBox(w / n * 0.62, hh, 0.3, [0xc8503c, 0x3f6ea8, 0x5a8c60, 0xf2bc44, 0x7e5cb8][(i + seed) % 5]), x - w / 2 + (i + 0.5) * w / n, y + 0.06 + hh / 2, z); } };

// classroom: busy walls, three rows of desks
const SCHOOL = mkSet(); room(SCHOOL, '#d8e8f2', '#c89b6e');
addTo(SCHOOL, mkBox(5.6, 2.6, 0.12, 0x8a5c34), 0, 3.6, -6.2); addTo(SCHOOL, mkBox(5.3, 2.35, 0.14, 0x2f5c4a), 0, 3.6, -6.17);
addTo(SCHOOL, mkCard(4.6, 1.9, 460, 190, q => { q.clearRect(0, 0, 460, 190); q.strokeStyle = 'rgba(255,255,255,.85)'; q.lineWidth = 5; q.beginPath(); q.arc(80, 90, 48, 0, 2 * PI); q.moveTo(180, 140); q.lineTo(240, 40); q.lineTo(300, 140); q.closePath(); q.rect(340, 52, 80, 80); q.stroke(); }, { transparent: true }), 0, 3.6, -6.08);
[[-6.3, 4.4, '#8cc8e8', '#f2bc44'], [-4.9, 3.3, '#f7b0c0', '#7e5cb8'], [-6.3, 2.3, '#b8e0a0', '#c8503c'], [4.5, 4.4, '#ffe0a0', '#3f6ea8']].forEach(([x, y, a, b]) => art(SCHOOL, x, y, -6.2, a, b));
addTo(SCHOOL, flat(mkCyl(0.55, 0.55, 0.1, 0xffffff), 0, 0, 0), 3.9, 5.6, -6.18); addTo(SCHOOL, mkBox(0.05, 0.38, 0.03, 0x22194f), 3.9, 5.76, -6.1); addTo(SCHOOL, mkBox(0.28, 0.05, 0.03, 0x22194f), 4.02, 5.6, -6.1);
addTo(SCHOOL, mkBox(2.0, 2.6, 0.5, 0x8a5c34), 6.2, 1.3, -5.95);
[0.55, 1.35, 2.15].forEach((y, i) => shelfRow(SCHOOL, 6.2, y, -5.6, 1.8, 7, i * 3));
addTo(SCHOOL, mkCyl(0.14, 0.24, 0.2, 0x8a5c34), 6.2, 2.7, -5.8); addTo(SCHOOL, ball(0.36, 0x4c9be8), 6.2, 3.1, -5.8);
bulbs(SCHOOL, 6.0, -6.15); plant(SCHOOL, -6.8, -5.4, 1.2);
const DESKS = [];
for (const [r, z] of [-2.6, -0.4, 1.8].entries()) for (const x of [-4.2, -1.4, 1.4, 4.2]) {
  DESKS.push([x, z - 0.72]);
  addTo(SCHOOL, mkBox(1.6, 0.12, 0.8, 0xc28e5c), x, 1.28, z);
  for (const s of [-0.68, 0.68]) addTo(SCHOOL, mkBox(0.1, 1.24, 0.6, 0x5a6478), x + s, 0.62, z);
  addTo(SCHOOL, mkBox(0.8, 0.14, 0.7, 0xa86c3e), x, 0.78, z - 0.72);
  addTo(SCHOOL, mkBox(0.44, 0.05, 0.32, [0xc8503c, 0x3f6ea8, 0x5a8c60, 0xf2bc44][(r + (x > 0 ? 1 : 0)) % 4]), x - 0.35, 1.37, z);
  addTo(SCHOOL, mkBox(0.05, 0.04, 0.34, 0xf2c43c), x + 0.3, 1.36, z);
  addTo(SCHOOL, mkBox(0.34, 0.46, 0.24, [0x7e5cb8, 0xe65c52, 0x3fa8a0][(r + Math.round(x + 5)) % 3], 0, 0, 0, 0.1), x + 0.95, 0.25, z - 0.3);
}

const WEDDING = mkSet(); room(WEDDING, '#f6dce4', '#d8b48c');
for (let i = 0; i <= 18; i++) { const a = PI * i / 18, x = Math.cos(a) * 2.4, y = 2.2 + Math.sin(a) * 2.2; addTo(WEDDING, ball(0.3, i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xf48caa : 0x68b86c), x, y, -4.9); }
for (const x of [-2.4, 2.4]) for (let i = 0; i < 6; i++) addTo(WEDDING, ball(0.24, i % 2 ? 0x68b86c : 0xf48caa), x, 0.3 + i * 0.36, -4.9);
addTo(WEDDING, mkBox(1.6, 0.04, 9, 0xc83c50), 0, 0.02, -0.4);
for (const x of [-5.6, -3.6, 3.6, 5.6]) for (const z of [-3.4, -1.2, 1.0]) { addTo(WEDDING, mkBox(0.9, 0.14, 0.8, 0xffffff), x, 0.78, z); addTo(WEDDING, mkBox(0.14, 0.72, 0.7, 0xc8a878), x, 0.36, z); }
bulbs(WEDDING, 6.0, -6.15); plant(WEDDING, -6.6, -5.4, 1.4); plant(WEDDING, 6.6, -5.4, 1.4);

const POST = mkSet(); room(POST, '#c8d8c4', '#a8805c');
for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = -5.2 + c * 1.3, y = 1.9 + r * 0.95; addTo(POST, mkBox(1.2, 0.85, 0.3, 0x8a5c34), x, y, -6.15); addTo(POST, mkBox(1.02, 0.68, 0.1, 0x5a3c24), x, y, -5.98); if (hash(r * 9 + c) > 0.3) addTo(POST, mkBox(0.7, 0.42, 0.08, 0xfffaf0), x, y - 0.1, -5.9); }
addTo(POST, mkBox(4.6, 1.3, 1.1, 0x9a6a3c), 0, 0.65, -1.8); addTo(POST, mkBox(4.8, 0.12, 1.3, 0xc28e5c), 0, 1.36, -1.8);
for (let i = 0; i < 9; i++) addTo(POST, mkBox(0.5, 0.05 + hash(i) * 0.1, 0.34, i % 3 ? 0xfffaf0 : 0xe8c888), -1.9 + i * 0.48, 1.47, -1.6 - hash(i + 3) * 0.3);
for (const [x, y, z, s] of [[-5.6, 0.5, -4.4, 1], [-4.5, 0.4, -4.2, 0.8], [-5.2, 1.35, -4.4, 0.7], [5.4, 0.55, -4.0, 1.1], [5.6, 1.5, -4.0, 0.7]]) { addTo(POST, mkBox(s, s, s, 0xc89458), x, y, z); addTo(POST, mkBox(s * 0.16, s * 1.02, s * 1.02, 0xe8d0a0), x, y, z); }
plant(POST, 6.6, -5.2, 1.2);

const BAKERY = mkSet(); room(BAKERY, '#f2d6a8', '#a8704c');
addTo(BAKERY, mkBox(4.4, 1.4, 1.0, 0x3f8c94), 1.4, 0.7, -2.2); addTo(BAKERY, mkBox(4.6, 0.14, 1.2, 0xe8c48c), 1.4, 1.47, -2.2);
for (let i = 0; i < 5; i++) BAKERY.add(rollAt(1.7 + i * 0.44, 1.62, -1.9, 0.9));
for (let i = 0; i < 5; i++) { addTo(BAKERY, mkBox(0.7, 0.55, 0.08, 0xffe8b8), -0.3 + i * 0.85, 0.72, -1.66); BAKERY.add(rollAt(-0.3 + i * 0.85, 0.62, -1.55, 0.8)); }
[2.6, 3.5, 4.4].forEach((y, r) => { addTo(BAKERY, mkBox(4.6, 0.1, 0.5, 0x8a5c34), -3.4, y, -6.0); for (let i = 0; i < 7; i++) addTo(BAKERY, mkBox(0.46, 0.26 + hash(r * 7 + i) * 0.14, 0.32, i % 2 ? 0xc8883c : 0xe0a860, 0, 0, 0, 0.12), -5.4 + i * 0.66, y + 0.2, -5.95); });
addTo(BAKERY, mkBox(2.6, 2.6, 0.7, 0x5a6478, 0, 0, 0, 0.14), 4.6, 1.3, -5.9); addTo(BAKERY, new THREE.Mesh(RB(1.7, 0.9, 0.06, 0.08), basic(0xff9a3c)), 4.6, 1.5, -5.53); addTo(BAKERY, mkCyl(0.3, 0.3, 3.4, 0x5a6478), 4.6, 4.2, -5.9);
art(BAKERY, 1.3, 4.4, -6.2, '#3f8c94', '#e8c48c', 2.0, 1.2);
for (const x of [-1.6, 1.4, 4.4]) { addTo(BAKERY, mkCyl(0.02, 0.02, 1.4, 0x2c3244), x, 5.9, -2.4); addTo(BAKERY, mkCyl(0.16, 0.42, 0.3, 0xe65c52), x, 5.1, -2.4); addTo(BAKERY, new THREE.Mesh(SPH(0.13, 10), basic(0xfff0b8)), x, 4.94, -2.4); }
for (const [x, z] of [[-5.2, -1.0], [5.6, 0.2]]) { addTo(BAKERY, mkCyl(0.8, 0.8, 0.1, 0xc28e5c), x, 1.2, z); addTo(BAKERY, mkCyl(0.1, 0.3, 1.2, 0x5a4030), x, 0.6, z); BAKERY.add(rollAt(x, 1.32, z)); addTo(BAKERY, mkCyl(0.12, 0.1, 0.2, 0xffffff), x + 0.4, 1.35, z); }
addTo(BAKERY, mkBox(0.8, 0.14, 0.7, 0x8a5c34), -5.2, 0.78, -1.75); addTo(BAKERY, mkBox(0.14, 0.72, 0.6, 0x5a4030), -5.2, 0.36, -1.75); plant(BAKERY, -6.8, -5.2, 1.3); plant(BAKERY, 6.9, -3.6, 1.0); bulbs(BAKERY, 6.2, -6.15);
const OVENDING = item(new THREE.Mesh(SPH(0.14, 10), basic(0xfff0a0)));

// street fronts (stand on the far pavement)
function facade(wallC, trim, shop) {
  const g = [mkBox(10, 5.6, 0.6, wallC, 0, 2.8, 0), mkBox(10.4, 0.4, 0.9, trim, 0, 5.75, 0), mkBox(1.6, 3.1, 0.14, trim, -2.6, 1.55, 0.36), mkBox(1.3, 2.85, 0.16, 0x8a5c34, -2.6, 1.45, 0.38), ball(0.09, 0xf2c43c, -2.15, 1.45, 0.52),
    mkBox(4.2, 2.3, 0.14, trim, 1.5, 2.1, 0.36), mkBox(3.9, 2.0, 0.16, 0xffdf9a, 1.5, 2.1, 0.38)];
  if (shop) { for (let i = 0; i < 9; i++) g.push(mkBox(0.82, 0.14, 1.2, i % 2 ? 0xffffff : 0xe65c52, -3.3 + i * 0.82, 3.75, 0.8)); for (let i = 0; i < 6; i++) g.push(rollAt(0.0 + i * 0.6, 1.35, 0.62, 1.1)); g.push(mkBox(2.2, 1.1, 0.2, trim, 0, 4.7, 0.35), flat(mkCyl(0.42, 0.42, 0.1, 0xd99a4e), 0, 4.7, 0.5), ring(0.26, 0.05, 0x9a5a28, 0, 4.7, 0.57), ring(0.11, 0.05, 0x9a5a28, 0, 4.7, 0.57)); }
  else g.push(mkBox(0.08, 2.0, 0.06, trim, 1.5, 2.1, 0.48), mkBox(3.9, 0.08, 0.06, trim, 1.5, 2.1, 0.48), mkBox(4.0, 0.3, 0.4, 0x6b472d, 1.5, 0.9, 0.55), ...[0, 1, 2, 3, 4, 5, 6].map(i => ball(0.2, i % 2 ? 0xf48caa : 0x68b86c, -0.3 + i * 0.6, 1.14, 0.6)));
  return item(...g);
}
const SHOPFRONT = facade(0xf2d6a8, 0x3f8c94, true);
const DOORFRONT = facade(0xb8d0e8, 0xffffff, false);
const NOTICE = item(mkBox(0.8, 0.95, 0.05, 0xfffaf0), mkBox(0.5, 0.42, 0.03, 0xe65c52, 0, 0.02, 0.04), mkBox(0.56, 0.07, 0.03, 0x22194f, 0, 0.02, 0.07), mkBox(0.1, 0.1, 0.04, 0xf2c43c, 0, 0.4, 0.04));

const PORCH = mkSet();
addTo(PORCH, mkBox(80, 0.1, 60, 0x6a9c58), 0, -0.08, -18);
addTo(PORCH, mkBox(11, 0.2, 6, 0xa8744c), 0, 0.02, -0.6);
for (let x = -5.4; x <= 5.4; x += 0.9) { addTo(PORCH, mkBox(0.14, 1.0, 0.14, 0xfff6e4), x, 0.6, -3.5); } addTo(PORCH, mkBox(11, 0.14, 0.2, 0xfff6e4), 0, 1.12, -3.5);
for (let i = 0; i < 16; i++) addTo(PORCH, make3DTree(0, 0, 0.8 + hash(i) * 0.6, i % 3 ? 'pine' : 'leafy', i), -26 + i * 3.5, 0, -14 - hash(i + 4) * 8);
for (let i = 0; i < 26; i++) addTo(PORCH, ball(0.14, [0xf48caa, 0xf2c43c, 0xffffff, 0x9a8cf0][i % 4]), -9 + hash(i) * 18, 0.12, -4.4 - hash(i + 7) * 5);
plant(PORCH, -4.6, -2.6, 1.3); plant(PORCH, 4.6, -2.6, 1.3);

// ---------- staging helpers ----------
const nearLamps = S_WORLD.children.filter(o => o.position.z === -13.4 && Math.abs(o.position.x) < 14 && o.children.length > 3);
const WD = WORDS.map(w => String(w[2]).toLowerCase().replace(/[^a-z]/g, ''));
function at(phrase) {
  const p = phrase.toLowerCase().split(/\s+/).map(x => x.replace(/[^a-z]/g, ''));
  for (let i = 0; i <= WD.length - p.length; i++) if (p.every((x, j) => WD[i + j] === x)) return WORDS[i][0];
  throw new Error('Phrase not found in data.js: ' + phrase);
}
const ramp = (t, a, d = 1) => ease((t - a) / d);
const seatY = s => 0.96 - 0.88 * s;
function who(a, x, z, { y = 0, ry = 0, s = 1, pose = {}, face = {} } = {}) { put(a, x, y, z, ry, s); a.pose(pose); a.face(face); return a; }
const sitAt = (a, x, z, o = {}) => who(a, x, z, { ...o, y: seatY(o.s ?? 1), pose: { sit: true, aLx: -0.5, aRx: -0.5, ...(o.pose || {}) } });
const talk = t => (Math.sin(t * 13) > 0 ? 'talk' : 'tiny');
const walk = p => ({ lL: Math.sin(p) * 0.5, lR: -Math.sin(p) * 0.5, aLx: -Math.sin(p) * 0.4, aRx: Math.sin(p) * 0.4 });
// walk from p0 to p1 ([x, z]) between ta and tb: the body faces the way it travels, then turns to `end`
function go(a, t, p0, p1, ta, tb, end = 0, o = {}) {
  const q = clamp01((t - ta) / (tb - ta)), moving = t > ta && q < 1, dx = p1[0] - p0[0], dz = p1[1] - p0[1], dir = Math.atan2(dx, dz);
  return who(a, lerp(p0[0], p1[0], q), lerp(p0[1], p1[1], q), { ...o, ry: q >= 1 ? end : dir, pose: moving ? walk(q * Math.hypot(dx, dz) * 4.2) : (o.pose || {}) });
}
const show = (p, x, y, z, ry = 0, s = 1) => put(p, x, y, z, ry, s);
const hold = (p, a, hand = 0, ox = 0, oy = 0, oz = 0.14) => holdUpright(p, a, hand, ox, oy, oz);
const C = (px, py, pz, lx, ly, lz, fov = 38) => () => cam([px, py, pz], [lx, ly, lz], fov);
const CU = (a, yaw = 0, d = 3.6, fov = 36) => () => { const h = wp(a.head); h.y += 0.45 * a.root.scale.y; return cam([h.x + Math.sin(yaw) * d, h.y + 0.3, h.z + Math.cos(yaw) * d], [h.x, h.y + 0.12, h.z], fov); };
const wide = [C(0, 3.3, 7.6, 0, 1.9, -2, 44), C(-2.8, 3.0, 6.2, 0.3, 1.8, -2.4, 42), C(2.8, 2.7, 6.0, -0.3, 1.8, -2.4, 42)];
const street = [C(0, 3.4, -7, 0, 2.1, -20, 46), C(-6, 2.8, -10, 0, 1.8, -19, 42), C(5.5, 2.5, -10.5, -0.5, 1.8, -19, 42)];

// ---------- thought bubbles (pictures only, no words) ----------
const ICON = {
  cookie: g => { g.fillStyle = '#c8883c'; g.beginPath(); g.arc(0, 0, 46, 0, 2 * PI); g.fill(); g.stroke(); g.fillStyle = '#5a3420'; [[-18, -14], [16, -8], [-6, 18], [22, 20]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 8, 0, 2 * PI); g.fill(); }); },
  heart: g => { g.fillStyle = '#ef5a6a'; g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-70, -10, -34, -60, 0, -22); g.bezierCurveTo(34, -60, 70, -10, 0, 40); g.fill(); g.stroke(); },
  sandwich: g => { [['#e8b86c', 14], ['#fff6c8', -4], ['#e8b86c', -22]].forEach(([c, y]) => { g.fillStyle = c; g.beginPath(); g.roundRect(-48, y, 96, 22, 9); g.fill(); g.stroke(); }); g.fillStyle = '#ffc83c'; g.beginPath(); g.arc(0, 7, 10, 0, 2 * PI); g.fill(); },
  knee: g => { g.fillStyle = '#fff6e4'; g.beginPath(); g.roundRect(-14, -46, 28, 40, 13); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-14, 8, 28, 40, 13); g.fill(); g.stroke(); g.strokeStyle = '#ef5a4a'; g.beginPath(); g.moveTo(-42, -8); g.lineTo(-22, 2); g.moveTo(42, -8); g.lineTo(22, 2); g.stroke(); },
  storm: g => { g.fillStyle = '#8a96a8'; [[-22, -8, 24], [6, -20, 30], [30, -4, 22]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); }); g.fillStyle = '#ffc83c'; g.beginPath(); g.moveTo(8, 6); g.lineTo(-12, 30); g.lineTo(2, 30); g.lineTo(-6, 52); g.lineTo(22, 22); g.lineTo(6, 22); g.closePath(); g.fill(); g.stroke(); },
  duck: g => { g.fillStyle = '#ffd23c'; g.beginPath(); g.ellipse(-6, 18, 42, 28, 0, 0, 2 * PI); g.fill(); g.stroke(); g.beginPath(); g.arc(20, -18, 24, 0, 2 * PI); g.fill(); g.stroke(); g.fillStyle = '#f07c2c'; g.beginPath(); g.moveTo(40, -22); g.lineTo(62, -14); g.lineTo(40, -8); g.fill(); g.fillStyle = '#22194f'; g.beginPath(); g.arc(26, -24, 4, 0, 2 * PI); g.fill(); },
  mushroom: g => { g.fillStyle = '#fff0d8'; g.beginPath(); g.roundRect(-18, -4, 36, 48, 14); g.fill(); g.stroke(); g.fillStyle = '#e65c52'; g.beginPath(); g.ellipse(0, -2, 50, 44, 0, PI, 2 * PI); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; [[-22, -18], [8, -30], [28, -12]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 8, 0, 2 * PI); g.fill(); }); },
  roll: g => { g.fillStyle = '#e0a458'; g.beginPath(); g.arc(0, 0, 46, 0, 2 * PI); g.fill(); g.stroke(); g.strokeStyle = '#9a5a28'; g.beginPath(); for (let a = 0; a < 15; a += 0.2) g.lineTo(Math.cos(a) * a * 2.6, Math.sin(a) * a * 2.6); g.stroke(); },
  flame: g => { g.fillStyle = '#ff7a2c'; g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(46, -6, 40, 44, 0, 46); g.bezierCurveTo(-42, 44, -44, 0, -16, -14); g.bezierCurveTo(-12, 8, 8, 0, 0, -50); g.fill(); g.stroke(); g.fillStyle = '#ffd23c'; g.beginPath(); g.ellipse(2, 24, 14, 20, 0, 0, 2 * PI); g.fill(); },
  moon: g => { g.fillStyle = '#5a6ad0'; g.beginPath(); g.arc(0, 0, 44, 0.5 * PI, 1.5 * PI); g.bezierCurveTo(34, -24, 34, 24, 0, 44); g.fill(); g.stroke(); g.fillStyle = '#ffc83c'; [[26, -26], [38, 6], [20, 30]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 2 * PI); g.fill(); }); },
  flower: g => { g.fillStyle = '#f48caa'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i * PI / 3) * 28, Math.sin(i * PI / 3) * 28, 18, 0, 2 * PI); g.fill(); g.stroke(); } g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(0, 0, 18, 0, 2 * PI); g.fill(); g.stroke(); },
  egg: g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 4, 48, 40, 0.3, 0, 2 * PI); g.fill(); g.stroke(); g.fillStyle = '#ffc83c'; g.beginPath(); g.arc(4, 4, 20, 0, 2 * PI); g.fill(); },
  dots: g => { g.fillStyle = '#22194f'; [-30, 0, 30].forEach(x => { g.beginPath(); g.arc(x, 0, 9, 0, 2 * PI); g.fill(); }); },
};
let BUB = [];
const think = (a, icon, dx = 0, scale = 1) => BUB.push([a, icon, dx, scale]);
function drawBubbles(t) {
  for (const [a, icon, dx, sc] of BUB) {
    const v = wp(a.head), m = wp(a.head); m.y += 0.45 * a.root.scale.y; m.project(camera);
    if (Math.abs(m.x) > 0.92 || Math.abs(m.y) > 0.95 || m.z > 1) continue;
    v.y += 1.0 * a.root.scale.y; v.project(camera);
    const r = H * 0.105 * sc, x = Math.max(r * 1.3, Math.min(W - r * 1.3, (v.x + 1) / 2 * W + r * (1.5 + dx))), y = Math.max(r * 1.15, Math.min(H - r * 2, (1 - v.y) / 2 * H - r * 0.5)) + Math.sin(t * 3 + dx) * 5;
    octx.save(); octx.lineWidth = 6; octx.strokeStyle = '#22194f'; octx.fillStyle = '#ffffff'; octx.lineCap = octx.lineJoin = 'round';
    [[-1.15, 1.18, 0.15], [-0.86, 0.90, 0.22]].forEach(([ox, oy, rr]) => { octx.beginPath(); octx.arc(x + ox * r, y + oy * r, rr * r, 0, 2 * PI); octx.fill(); octx.stroke(); });
    octx.beginPath(); octx.ellipse(x, y, r * 1.15, r * 0.95, 0, 0, 2 * PI); octx.fill(); octx.stroke();
    octx.translate(x, y); octx.scale(r / 70, r / 70); ICON[icon](octx); octx.restore();
  }
}

let FX = null;
const tint = (c, al) => () => { octx.save(); octx.globalAlpha = al; octx.globalCompositeOperation = 'multiply'; octx.fillStyle = c; octx.fillRect(0, 0, W, H); octx.restore(); };
const snow = t => () => { octx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 90; i++) { octx.beginPath(); octx.arc((hash(i) * W + Math.sin(t + i) * 20) % W, (hash(i + 5) * H + t * (30 + hash(i + 2) * 40)) % H, 2 + hash(i + 8) * 2, 0, 2 * PI); octx.fill(); } };
const streetOn = () => { S_WORLD.visible = true; nearLamps.forEach(o => o.visible = false); };
const SETS = {
  dining: () => { S_KITCHEN.visible = S_WORLD.visible = TABLESET.visible = true; },
  school: () => { SCHOOL.visible = true; },
  wedding: () => { WEDDING.visible = true; },
  post: () => { POST.visible = true; },
  bakery: () => { BAKERY.visible = true; rim.intensity = 9; rim.position.set(0, 4.5, 1); },
  street: streetOn,
  frost: () => { streetOn(); setFog(0xcfe0f2, 20, 120); FX = tint('#b8cdf0', 0.35); },
  porch: () => { PORCH.visible = true; setFog(0xffc8a0, 14, 90); FX = tint('#ffc8a0', 0.18); },
};

// ---------- STORYBOARD ----------
const SC = [];
const sc = (phrase, set, cams, fn) => SC.push({ t0: phrase ? at(phrase) : 0, set, cams, fn });
const kidS = 0.68;

// the last cookie
const home = (t, hp = {}, mp = {}) => {
  sitAt(MOM, 1.1, -2.55, mp);
  who(HERO, -1.0, 0.7, { s: kidS, ry: 0.55, ...hp });
  show(COOKIES, 0.1, 1.40, -1.0);
};
sc(null, 'dining', [wide[0], C(0, 2.8, 4.4, 0, 1.8, -1.4), CU(HERO, 0.3, 3)], t => {
  home(t, { face: { eyes: t > at('read minds') ? 'sparkle' : 'normal', mouth: 'smile' } }, { face: { mouth: 'smile', eyes: 'happy' } });
  show(DOG, -3.4, 0, 0.3, -0.3);
  if (t > at('the last cookie') - 1.2) show(ONECOOKIE, 1.1, 2.0, -1.9);
});
sc('Poor Waffles', 'dining', [CU(MOM, -0.15, 3.2), C(-1.5, 2.2, 4.2, -2, 1.1, 0), CU(HERO, 0.4, 3)], t => {
  home(t, { face: { eyes: 'wide' } }, { face: { mouth: talk(t), brow: 'sad' }, pose: { hy: -0.5 } });
  show(DOG, -2.8, 0, 0.3, -0.3);
});
sc('But inside her', 'dining', [CU(MOM, -0.1, 3.4), C(0, 3, 5, 0.4, 2.2, -2), CU(HERO, 0.3, 3.2), CU(MOM, 0.15, 3)], t => {
  home(t, { face: { eyes: 'wide', mouth: 'o' } }, { face: { eyes: 'happy', mouth: 'smirk' } });
  think(MOM, t > at('and I regret') ? 'heart' : 'cookie', -0.2, 1.15);
});
sc('You pointed at', 'dining', [C(0.6, 2.8, 4.8, 0, 1.8, -1.6), CU(HERO, 0.3, 3), CU(MOM, -0.15, 3)], t => {
  home(t, { pose: { aRx: -1.6 }, face: { mouth: talk(t), brow: 'arch' } }, { face: { eyes: 'wide', mouth: 'open', brow: 'up', sweat: true } });
});
sc('Your mother dropped', 'dining', [C(0.5, 2.6, 4.2, 0.6, 1.6, -1.4), CU(MOM, -0.1, 3)], t => {
  const q = clamp01((t - at('dropped her')) / 0.5);
  home(t, { face: { mouth: 'o' } }, { face: { eyes: 'wide', mouth: 'open', brow: 'up' }, pose: { aLx: -1.4, aRx: -1.4 } });
  show(TEACUP, 1.0, 2.0 - q * 0.55, -1.5);
});
sc('Waffles who had', 'dining', [C(-1.5, 2.2, 5, -2, 1.0, 0), C(-2.2, 1.7, 3.6, -2.4, 0.9, 0.3), wide[1]], t => {
  home(t, { face: { eyes: 'happy', mouth: 'grin' }, ry: -0.6 }, { face: { eyes: 'closed', mouth: 'frown' } });
  show(DOG, -2.6, t > at('wagged his') ? Math.abs(Math.sin(t * 8)) * 0.1 : 0, 0.5, -0.5);
});
// the household rule
sc('From that day', 'dining', [wide[0], CU(MOM, -0.1, 3.2), CU(HERO, 0.3, 3)], t => {
  home(t, { face: { mouth: 'flat' } }, { pose: { aRz: 1.5, eR: -1.3 }, face: { mouth: talk(t), brow: 'arch' } });
});
sc('You only answered', 'dining', [CU(HERO, 0.3, 3), C(0, 2.8, 4.8, 0, 1.9, -1.6), CU(MOM, -0.15, 3.4)], t => {
  home(t, { face: { mouth: 'tiny', eyes: 'closed' } }, { face: { mouth: t < at('It was a sensible') ? talk(t) : 'smile' } });
  if (t > at('actual mouths')) think(MOM, 'dots', -0.2);
});
const wedding = (t, hp = {}) => {
  who(AUNT, -0.75, -3.7, { ry: 0.6, face: { eyes: 'happy', mouth: 'smile', blush: true } });
  who(GROOM, 0.75, -3.7, { ry: -0.6, face: { mouth: 'smile' } });
  [-5.6, -3.6, 3.6, 5.6].forEach((x, i) => [-3.4, -1.2].forEach((z, j) => sitAt(XS[i * 2 + j], x, z, { ry: x < 0 ? 0.7 : -0.7, face: { mouth: 'smile', eyes: j ? 'happy' : 'normal' } })));
  who(HERO, 0, -0.6, { s: 0.72, ...hp });
};
sc('You broke it', 'wedding', [wide[0], C(0, 3.1, 5.2, 0, 1.8, -3), CU(HERO, 0, 3.2), CU(AUNT, 0.3, 3)], t => {
  const up = t > at('during the vows');
  wedding(t, { ry: up ? 0.2 : PI, pose: up ? { aRz: 2.7 } : {}, face: { mouth: up ? talk(t) : 'flat' } });
  if (up && t < at('and nobody')) think(GROOM, 'cookie');
  if (t > at('and nobody')) { AUNT.face({ eyes: 'wide', mouth: 'open' }); GROOM.face({ eyes: 'wide', mouth: 'o', sweat: true }); }
});
// school
const klass = (t, heroFace = {}, teach = {}) => {
  DESKS.forEach(([x, z], i) => { if (i === 5) return; const a = i < 10 ? XS[i > 5 ? i - 1 : i] : i === 10 ? FRIEND : NURSE; sitAt(a, x, z, { s: 0.72, pose: { hy: Math.sin(t * 0.8 + i) * 0.3, aLx: -0.9 }, face: { eyes: i % 4 === 0 ? 'sleepy' : 'normal', mouth: i % 3 ? 'flat' : 'smile' } }); });
  sitAt(HERO, -1.4, DESKS[5][1], { s: 0.72, face: heroFace });
  who(TEACH, 2.6, -4.6, { face: { mouth: 'flat' }, ...teach });
};
sc('School should have', 'school', [C(0, 4.6, 8, 0, 1.6, -2.4, 48), C(-4, 3.6, 5.5, 0, 1.8, -2.5, 46)], t => klass(t, { mouth: 'smile' }, { face: { mouth: talk(t) }, pose: { aRz: 1.9 } }));
sc('You knew every', 'school', [CU(TEACH, -0.1, 2.6), CU(HERO, 0.3, 2.6), C(3.5, 3.4, 4.5, 0, 2, -3.5, 44)], t => {
  klass(t, { eyes: 'happy', mouth: 'smirk' }, { pose: { aLx: -0.8, eLx: -1.3 } });
  if (t > at('as long as')) think(TEACH, 'egg', -0.3);
});
sc('Unfortunately your math', 'school', [CU(TEACH, -0.15, 2.8), wide[2], CU(HERO, 0.3, 2.6)], t => {
  klass(t, { eyes: 'wide', mouth: 'wavy' }, { face: { eyes: 'happy', mouth: 'smile' } });
  think(TEACH, 'sandwich', -0.3, 1.2);
});
sc('You failed two', 'school', [C(-0.2, 3.4, 1.4, -1.4, 1.8, -1.0), CU(HERO, 0.3, 2.6), C(0, 4.4, 7, 0, 1.6, -2, 46)], t => {
  klass(t, { eyes: 'closed', mouth: 'frown', brow: 'sad' }, { pose: { aRx: -1.3 } });
  show(PAPER, -1.4, 1.75, -0.75, 0, 0.8);
  if (t > at('class expert')) think(HERO, 'sandwich', -0.3);
});
// noisy people
const bus = (t, show_ = true) => {
  show(BUSSHELL, 0, 0.1, -19.5);
  who(DRIVER, 3.0, -19.4, { y: 0.75, s: 0.92, ry: 0.35, pose: { sit: true, aLx: -1.0, aRx: -1.0 }, face: { eyes: 'sleepy', mouth: 'frown' } });
  who(FRIEND, -2.6, -19.4, { y: 0.75, s: 0.75, pose: { sit: true }, face: { mouth: 'flat', brow: 'angry' } });
  who(HERO, 0.0, -19.4, { y: 0.75, s: 0.78, pose: { sit: true }, face: { eyes: 'wide', mouth: 'wavy' } });
};
sc('At eleven you', 'street', [C(0, 3.2, -9, 0, 2.2, -19, 44), CU(HERO, 0.1, 4), C(-5, 3, -10, 0, 2.2, -19, 42)], t => {
  bus(t);
  if (t > at('people are very')) { think(DRIVER, 'knee'); think(FRIEND, 'storm', -0.6); }
});
sc('The bus driver', 'street', [CU(DRIVER, 0.3, 4.2), C(1.5, 3, -11, 2.4, 2.6, -18, 40)], t => { bus(t); think(DRIVER, 'knee', -0.3, 1.2); });
sc('The girl beside', 'street', [CU(FRIEND, 0, 4)], t => { bus(t); think(FRIEND, 'storm', -0.2, 1.2); });
sc('The principal a', 'school', [CU(PRINCIPAL, 0, 3.2), wide[0], CU(PRINCIPAL, 0.3, 2.8), CU(HERO, -0.4, 2.8)], t => {
  klass(t, { eyes: 'wide', mouth: 'o' });
  who(PRINCIPAL, 0.2, -4.4, { pose: { aLx: -0.4, aRx: -0.4, hz: t > at('singing about') ? Math.sin(t * 6) * 0.12 : 0 }, face: { eyes: t > at('singing about') ? 'closed' : 'normal', mouth: 'frown', brow: 'angry' } });
  if (t > at('was silently')) think(PRINCIPAL, 'duck', 0, 1.25);
});
// the hard part
const pair = (t, hf = {}, ff = {}) => {
  who(HERO, -1.1, -17, { s: 0.9, ry: 0.7, face: hf });
  who(FRIEND, 1.1, -17, { s: 0.9, ry: -0.7, face: ff });
  [[XS[0], -6], [XS[1], 5.5]].forEach(([a, x], i) => go(a, t, [x, -20.5], [x + (i ? -8 : 8), -20.5], at('At fifteen'), at('At fifteen') + 16, 0));
};
sc('At fifteen', 'street', [C(0, 2.8, -10, 0, 1.8, -17, 40), CU(FRIEND, -0.3, 3.4)], t => pair(t, { mouth: 'smile' }, { mouth: 'smile' }));
sc('Your best friend', 'street', [CU(FRIEND, -0.35, 3.4), CU(HERO, 0.35, 3.4), C(0, 2.6, -11, 0, 2.2, -17, 40)], t => {
  pair(t, { mouth: t > at('looked like a') ? 'frown' : 'smile', eyes: t > at('looked like a') ? 'wide' : 'happy' }, { eyes: 'happy', mouth: talk(t) });
  if (t > at('He was thinking')) think(FRIEND, 'mushroom', -0.4, 1.2);
});
sc('He was not', 'street', [C(0, 2.8, -10.5, 0, 2, -17, 40), CU(FRIEND, -0.3, 3.6), CU(HERO, 0.3, 3.4)], t => {
  pair(t, { mouth: 'flat', brow: 'sad' }, { mouth: 'smile', eyes: 'happy' });
  think(FRIEND, t > at('He was being') && t < at('But you heard') ? 'heart' : 'mushroom', -0.4);
  if (t > at('But you heard')) think(FRIEND, 'heart', 1.4);
});
// agreeable
const party = (t, hf, laugh) => {
  who(HERO, 0, -1.6, { face: hf, pose: { aLx: -0.4 } });
  [[-2.6, -2.0, 0.8], [2.6, -2.0, -0.8], [-4.4, -0.6, 1.0], [4.4, -0.6, -1.0], [-1.7, -4.2, 0.2], [1.8, -4.2, -0.3]].forEach(([x, z, ry], i) => who(XS[i], x, z, { ry, y: laugh ? Math.abs(Math.sin(t * 9 + i)) * 0.07 : 0, face: laugh ? { eyes: 'happy', mouth: 'laugh' } : { eyes: 'happy', mouth: (i + Math.floor(t * 1.5)) % 3 ? 'smile' : 'talk' } }));
};
sc('So you got', 'wedding', [wide[0], CU(HERO, 0.1, 3.2)], t => party(t, { eyes: 'happy', mouth: 'smile' }, false));
sc('You knew what', 'wedding', [CU(XS[0], 0.6, 3.2), CU(HERO, -0.2, 3), wide[1]], t => { party(t, { mouth: talk(t), eyes: 'happy' }, false); think(XS[0], 'heart', -0.3); });
sc('You laughed half', 'wedding', [CU(HERO, 0, 3), wide[0]], t => party(t, { eyes: 'happy', mouth: 'laugh' }, t > at('the joke ended')));
sc('Everyone agreed', 'wedding', [wide[2], C(0, 3, 4, 0, 2, -2)], t => party(t, { mouth: 'smile' }, false));
sc('Not one of', 'wedding', [CU(HERO, 0, 3.4), C(0, 4.5, 7.5, 0, 1.4, -2, 46)], t => party(t, { eyes: 'closed', mouth: 'flat', brow: 'sad' }, false));
// the post office
const post = (t, hf = {}) => {
  who(HERO, -0.2, -3.0, { face: hf, pose: { aLx: -0.9 - Math.max(0, Math.sin(t * 3)) * 0.5, aRx: -0.9 } });
  show(PAPER, -0.2 + Math.sin(t * 3) * 0.35, 1.75, -2.2, 0, 0.5);
  who(XS[8], 4.4, -3.4, { ry: -0.6, pose: { aLx: -1.0 }, face: { eyes: 'sleepy' } });
};
sc('By twenty', 'post', [wide[0], C(-3, 2.8, 4, 0, 2, -3), CU(HERO, 0.2, 3.2)], t => post(t, { mouth: 'smile' }));
sc('because envelopes do', 'post', [C(0.8, 2.6, 2.4, -0.2, 1.7, -2.4), CU(HERO, -0.2, 3)], t => post(t, { eyes: 'happy', mouth: 'smile' }));
sc('At six each', 'frost', [C(0, 3.4, -7, 0, 2.4, -22, 48), C(-6, 2.8, -10, -1, 1.8, -20, 42), C(3, 2.6, -12, -1, 2, -21, 40)], t => {
  show(SHOPFRONT, 0, 0, -23.6);
  go(HERO, t, [-10, -19.5], [-2.6, -22.4], at('At six'), at('The woman behind') - 0.3, PI);
});
// Nora
const bakery = (t, { hf = {}, nf = {}, hp = {}, np = {}, nry = -0.5, hry = 1.0 } = {}) => {
  who(NORA, 0.7, -3.4, { ry: nry, face: nf, pose: np });
  who(HERO, -2.0, -2.0, { ry: hry, face: hf, pose: hp });
  sitAt(XS[9], -5.2, -1.75, { ry: 0.3, pose: { aRx: -1.0 }, face: { eyes: 'happy' } });
};
const bake = [C(-0.4, 3.0, 5.2, -0.3, 2.0, -3, 42), CU(NORA, 0.05, 3.2), CU(HERO, 0.55, 3.2)];
sc('The woman behind', 'bakery', [wide[0], CU(NORA, 0, 3.4)], t => bakery(t, { nf: { eyes: 'happy', mouth: 'smile' }, np: { aLx: -0.9 }, hf: { mouth: 'flat' } }));
sc('You ordered a', 'bakery', [bake[0], CU(HERO, 0.55, 3.2), CU(NORA, 0.1, 3.2)], t => {
  const quiet = t > at('and heard nothing');
  bakery(t, { hf: { mouth: quiet ? 'o' : talk(t), eyes: quiet ? 'wide' : 'normal' }, nf: { mouth: 'smile' } });
  show(ROLL, -0.3, 1.64, -1.95);
  if (t > at('waited for her') && quiet) think(NORA, 'dots');
});
sc('You tried again', 'bakery', [CU(HERO, 0.55, 2.8), C(-0.6, 2.6, 3, -0.6, 2.2, -2.8), CU(NORA, -0.1, 2.8), CU(HERO, 0.7, 2.4)], t => {
  const lean = t > at('You leaned');
  bakery(t, { hp: { tx: lean ? 0.3 : 0 }, hf: { eyes: t > at('You squinted') ? 'sleepy' : 'wide', brow: 'angry', mouth: 'flat' }, nf: { eyes: 'normal', brow: 'arch' } });
  if (t > at('Nothing but')) think(NORA, 'dots');
});
sc('Are you all', 'bakery', [CU(NORA, 0, 3), CU(HERO, 0.55, 3), bake[0]], t => {
  bakery(t, { nf: { mouth: talk(t), brow: 'arch' }, hf: { eyes: 'wide', mouth: 'o', sweat: true } });
});
sc('It was the', 'bakery', [CU(HERO, 0.5, 2.8), bake[0]], t => bakery(t, { hf: { eyes: 'sparkle', mouth: 'smile', blush: true }, nf: { mouth: 'smirk' } }));
sc('You came back', 'frost', [C(-3, 2.8, -10, -2, 2, -22, 42)], t => {
  show(SHOPFRONT, 0, 0, -23.6);
  go(HERO, t, [-9, -21.5], [-2.6, -22.6], at('You came back'), at('With Nora'), PI);
});
sc('With Nora you', 'bakery', [wide[1], CU(NORA, 0, 3), CU(HERO, 0.55, 3), bake[0]], t => {
  bakery(t, { nf: { eyes: t > at('to guess') ? 'closed' : 'normal', mouth: t > at('watch her') ? 'smirk' : 'smile' }, hf: { brow: 'arch' } });
  if (t > at('You had to guess')) think(HERO, 'dots', -0.6);
});
sc('You guessed that', 'bakery', [CU(NORA, 0.05, 3), CU(HERO, 0.55, 3)], t => {
  bakery(t, { nf: { eyes: 'sleepy', mouth: 'frown', brow: 'angry' }, hf: { mouth: talk(t), eyes: 'happy' } });
  think(HERO, 'flower', -0.6);
});
sc('You guessed she', 'bakery', [bake[0], CU(NORA, 0, 3), CU(HERO, 0.55, 3)], t => {
  const said = t > at('looked like something');
  bakery(t, { nf: { mouth: said ? talk(t) : 'flat', brow: 'arch' }, hf: said ? { eyes: 'wide', mouth: 'wavy' } : { eyes: 'happy', mouth: 'smile' }, hry: said ? 0.6 : 1.0 });
});
sc('It was wonderful', 'bakery', [CU(HERO, 0.5, 3), CU(NORA, 0, 3), wide[2], bake[0]], t => {
  const lol = t > at('When she laughed') && t < at('When she went');
  bakery(t, { nf: { eyes: lol ? 'happy' : 'closed', mouth: lol ? 'laugh' : 'smile' }, hf: { eyes: 'happy', mouth: 'smile' }, np: lol ? { hz: Math.sin(t * 8) * 0.08 } : {} });
});
sc('And slowly over', 'bakery', [wide[0], C(1.4, 2.6, 3, 1.4, 1.6, -2.2), CU(HERO, 0.55, 3), CU(NORA, 0, 3)], t => {
  bakery(t, { nf: { eyes: 'happy', mouth: 'smile' }, hf: { mouth: talk(t) } });
  const n = 1 + Math.floor(clamp01((t - at('And slowly')) / 6) * 4);
  for (let i = 0; i < n; i++) show([ROLL, ONECOOKIE, TIN, PAPER][i % 4], i ? -9 : -0.3, 1.64, -1.95);
});
sc('That you were', 'bakery', [CU(HERO, 0.55, 2.8), CU(NORA, 0, 2.8)], t => {
  const liked = t > at('That you liked'), egg = t > at('That you had never');
  bakery(t, { hf: { mouth: talk(t), blush: liked, eyes: egg ? 'closed' : 'normal' }, nf: liked && !egg ? { eyes: 'sparkle', mouth: 'o', blush: true } : { eyes: 'happy', mouth: egg ? 'laugh' : 'smile' } });
  think(HERO, egg ? 'sandwich' : liked ? 'heart' : 'moon', -0.6);
});
// the closing
const shopSign = (t, look) => {
  show(SHOPFRONT, 0, 0, -23.6);
  show(NOTICE, -2.6, 2.2, -23.05);
  who(HERO, -4.6, -21.6, { ry: 2.2, face: look });
};
sc('Then one November', 'street', [C(-2, 2.8, -11, -2.5, 2.2, -23, 40), C(-2.6, 2.4, -18, -2.6, 2.2, -23, 34), CU(HERO, -0.2, 3.6)], t => shopSign(t, { eyes: 'wide', mouth: 'o' }));
sc('The bakery would', 'street', [C(-3.6, 2.6, -16.5, -2.8, 2.2, -23, 36), C(0, 3.4, -9, -1, 2.4, -23, 44)], t => shopSign(t, { brow: 'sad', mouth: 'frown' }));
sc('So thats that', 'bakery', [bake[0], CU(NORA, 0.1, 3), CU(HERO, 0.55, 3.2)], t => {
  bakery(t, { nf: { mouth: talk(t), eyes: 'closed' }, np: { aRx: -1.1, aRz: Math.sin(t * 6) * 0.3 }, hf: { brow: 'sad' } });
  show(CLOTH, 0.9 + Math.sin(t * 6) * 0.3, 1.58, -2.4);
});
sc('For the first', 'bakery', [CU(HERO, 0.55, 3), CU(NORA, 0, 3), CU(HERO, 0.7, 2.3), bake[0]], t => {
  const water = t > at('your eyes watered');
  bakery(t, { hf: { eyes: 'wide', brow: 'angry', mouth: 'flat', tear: water }, hp: { tx: 0.2 }, nf: { eyes: 'normal', mouth: 'flat', brow: 'sad' } });
  if (t > at('Nothing You could') - 0.1) think(NORA, 'dots');
});
sc('You could hear', 'street', [CU(DRIVER, -1.2, 4), C(0, 3, -9, 0, 2, -18, 44), CU(DRIVER, -0.9, 3.4)], t => {
  go(DRIVER, t, [6, -17], [0.5, -17], at('You could hear'), at('You could hear') + 6, 0, { face: { mouth: 'wavy', brow: 'sad', sweat: true } });
  if (t < at('but from the')) think(DRIVER, 'flame', -0.3, 1.2);
});
sc('but from the', 'bakery', [CU(NORA, 0, 2.8), C(3.4, 2.4, 1.5, 4.4, 1.6, -5.6, 40)], t => {
  bakery(t, { nf: { eyes: 'closed', mouth: 'flat' }, hf: { brow: 'sad' } });
  think(NORA, 'dots');
});
sc('You could have', 'bakery', [CU(HERO, 0.55, 3), bake[0]], t => {
  bakery(t, { hp: { hx: t > at('Agreeable people') ? Math.sin(t * 7) * 0.12 : 0 }, hf: { mouth: 'smile', brow: 'sad' }, nf: { mouth: 'flat', eyes: 'closed' } });
});
sc('Instead you asked', 'bakery', [CU(HERO, 0.5, 2.8), CU(NORA, 0, 2.8), bake[0]], t => {
  bakery(t, { hf: { mouth: t < at('Yes she said') ? talk(t) : 'flat', brow: 'sad' }, nf: { mouth: t > at('Yes she said') ? talk(t) : 'o', eyes: 'closed' } });
});
sc('You waited It', 'bakery', [bake[0], C(3.6, 2.6, 0.5, 4.5, 1.6, -5.6, 38), CU(HERO, 0.55, 3), CU(NORA, 0, 2.6)], t => {
  bakery(t, { hf: { mouth: 'flat' }, nf: { mouth: 'flat', brow: 'sad', eyes: t > at('She did not') ? 'closed' : 'normal' }, np: { hx: 0.25 } });
  if (t > at('the oven timer') && Math.sin(t * 14) > 0) show(OVENDING, 4.6, 2.35, -5.4);
});
sc('No she whispered', 'bakery', [CU(NORA, 0, 2.6), CU(HERO, 0.55, 3), CU(NORA, 0.25, 2.4), wide[1]], t => {
  bakery(t, { nf: { mouth: talk(t), eyes: 'closed', brow: 'sad', tear: t > at('It was my') }, np: { hx: 0.22 }, hf: { brow: 'sad', mouth: 'frown' } });
});
sc('You had no', 'bakery', [CU(HERO, 0.55, 3), bake[0]], t => bakery(t, { hf: { eyes: 'wide', mouth: 'wavy' }, nf: { eyes: 'closed', tear: true, mouth: 'frown' } }));
sc('So you just', 'bakery', [C(-1, 2.8, 4.2, -0.6, 2.0, -2.6), CU(NORA, 0.4, 3), C(-0.7, 2.7, 4.0, -0.7, 2.0, -0.9, 36)], t => {
  who(NORA, -0.1, -0.9, { ry: -0.8, pose: { hx: 0.3 }, face: { eyes: 'closed', tear: true, mouth: 'frown' } });
  go(HERO, t, [-2.6, -0.9], [-1.3, -0.9], at('So you just'), at('So you just') + 1.6, 0.9, { pose: { aRx: -1.4, aLx: -1.1 }, face: { mouth: t > at("I'm here") || t > at('held a tea') ? 'smile' : talk(t), brow: 'sad' } });
  show(TOWEL, -0.6, 1.95, -0.45, 0, 0.8);
});
// listening to everyone
sc('Then you went', 'street', [C(0, 3.2, -8, -1, 2, -20, 46), CU(HERO, 0.4, 4)], t => {
  show(SHOPFRONT, 0, 0, -23.6);
  go(HERO, t, [-2.6, -22.6], [0, -17], at('Then you went'), at('Then you went') + 4.5, 0, { face: { brow: 'angry', mouth: 'flat' } });
});
const TOWN = [[DRIVER, -5.2, -18.2, 'roll'], [NURSE, -2.6, -19.6, 'heart'], [HARDWARE, 2.6, -19.6, 'cookie'], [XS[2], 5.2, -18.2, 'flower'], [XS[6], -7.6, -20, 'roll'], [XS[7], 7.6, -20, 'moon']];
const townfolk = (t, bubbles = 6) => TOWN.forEach(([a, x, z, ic], i) => { who(a, x, z, { ry: -x * 0.06, pose: { hx: 0.15 }, face: { mouth: 'flat', brow: 'sad' } }); if (i < bubbles) think(a, ic, x > 0 ? -2.6 : -0.6, 0.8); });
sc('You listened to', 'street', [CU(HERO, 0, 3.6), C(0, 4.2, -6, 0, 1.8, -19, 50)], t => {
  who(HERO, 0, -16, { face: { eyes: 'closed', mouth: 'flat' } });
  townfolk(t, Math.floor(clamp01((t - at('You listened')) / 2.2) * 6));
});
sc('The whole town', 'street', [C(0, 4, -6, 0, 2, -19, 50), C(-6, 3, -10, 0, 2, -19, 44)], t => { show(SHOPFRONT, 0, 0, -23.6); show(NOTICE, -2.6, 2.2, -23.05); townfolk(t); });
sc('The bus driver was', 'street', [CU(DRIVER, 0.3, 3.8), C(-3, 2.8, -10, -5, 2.6, -18, 40)], t => { townfolk(t, 0); think(DRIVER, 'roll', -0.3, 1.2); });
sc('A nurse was', 'street', [CU(NURSE, 0.15, 3.6), C(-2, 2.8, -11, -2.6, 2.4, -19.6, 36)], t => { townfolk(t, 0); NURSE.face({ mouth: 'smile', eyes: 'closed' }); think(NURSE, t > at('spoke to her') - 1.5 ? 'heart' : 'moon', -0.3, 1.2); });
sc('The hardware man', 'street', [CU(HARDWARE, -0.15, 3.6), C(2, 2.8, -11, 2.6, 2.4, -19.6, 36), CU(HARDWARE, -0.35, 3.2)], t => {
  townfolk(t, 0); HARDWARE.face({ eyes: 'closed', mouth: t > at('free cookie') ? 'smile' : 'frown', brow: 'sad', tear: t > at('the week his') });
  think(HARDWARE, t > at('the week his') ? 'flower' : 'cookie', -0.3, 1.2);
});
sc('None of them', 'street', [C(0, 3.6, -8, 0, 2, -19, 48), C(5, 2.8, -11, 0, 2, -19, 42)], t => townfolk(t, 0));
sc('Each one was', 'street', [CU(XS[2], -0.2, 3.6), CU(DRIVER, 0.25, 3.6)], t => townfolk(t));
// knocking on doors
const knocks = [['So you knocked', NURSE], ['You did not tell', DRIVER], ['You only asked', HARDWARE]];
knocks.forEach(([phrase, a], n) => sc(phrase, 'street', n === 1 ? [CU(a, 0.4, 3.6), C(0, 3, -12, -2, 2, -22, 42)] : [C(1, 2.8, -12, -1.8, 2, -22, 40), CU(a, 0.35, 3.6)], t => {
  show(DOORFRONT, 0, 0, -23.6);
  who(a, -2.7, -22.5, { ry: 0.5, face: { mouth: n === 2 ? 'o' : 'smile', eyes: n === 2 ? 'sparkle' : 'normal' } });
  const t0 = at(phrase);
  go(HERO, t, [2.5, -21.0], [-1.0, -21.4], t0 - 0.6, t0 + 1.2, -2.2, { pose: { aRx: -1.3 + Math.sin(t * 12) * 0.15 }, face: { mouth: talk(t) } });
}));
// Friday morning
const CROWD = [NURSE, HARDWARE, DRIVER, XS[0], XS[1], XS[2], XS[3], XS[6], XS[7], XS[8], XS[9], LANDLORD];
const crowd = (t, face = { mouth: 'smile', eyes: 'happy' }) => CROWD.forEach((a, i) => who(a, [-7.4, -5.9, -4.4, -0.4, 1.3, 3.0, -6.6, -5.0, 0.6, 2.3, 4.6, 5.9][i], [-21.4, -20.6, -21.6, -21.6, -20.7, -21.5, -19.3, -19.0, -19.0, -19.3, -20.6, -19.6][i], { ry: i < 3 || i === 6 || i === 7 ? 0.7 : -0.6, face }));
const front = (t, nf, hf = null) => {
  show(SHOPFRONT, 0, 0, -23.6);
  who(NORA, -2.6, -22.6, { ry: 0.15, face: nf });
  if (hf) who(HERO, -0.9, -22.2, { ry: -0.5, face: hf });
};
sc('On Friday at', 'frost', [C(-3, 2.6, -17, -2.6, 2.2, -23, 36), CU(NORA, 0.1, 3.4), C(0, 5.5, -7, 0, 1.6, -21, 50), CU(NORA, -0.2, 3)], t => {
  front(t, t > at('and found half') ? { eyes: 'wide', mouth: 'open', brow: 'up' } : { eyes: 'closed', brow: 'sad' });
  if (t > at('and found half') - 0.5) crowd(t);
  FX = () => { tint('#b8cdf0', 0.35)(); snow(t)(); };
});
sc('The bus had', 'frost', [C(3, 3.6, -8, 3, 1.8, -19, 46)], t => {
  front(t, { eyes: 'wide', mouth: 'o' }); show(BUSSHELL, 5.0, 0.1, -16.2, 0, 0.75); crowd(t);
});
sc('The nurse spoke', 'frost', [CU(NURSE, 0.5, 3.4), CU(NORA, 0.1, 3.2)], t => {
  front(t, { eyes: 'sparkle', mouth: 'o' }); crowd(t);
  who(NURSE, -3.6, -20.6, { ry: 0.3, face: { mouth: talk(t), eyes: 'happy' } });
});
sc('Then the hardware', 'frost', [CU(HARDWARE, 0.3, 3.4), C(-2, 2.6, -15, -2.4, 2.2, -22, 38)], t => {
  front(t, { eyes: 'sparkle', mouth: 'smile', tear: true });
  who(HARDWARE, -1.0, -20.8, { ry: -0.3, pose: { hx: 0.2 }, face: { mouth: Math.sin(t * 2.5) > 0 ? talk(t) : 'flat', brow: 'sad' } });
});
sc('Someone set an', 'bakery', [C(1.6, 3.0, 3.2, 0.4, 1.8, -2.2), CU(NORA, 0.1, 3.2), wide[0]], t => {
  bakery(t, { nf: { eyes: 'sparkle', mouth: 'o', tear: true }, hf: { mouth: 'smile', eyes: 'happy' } });
  show(TIN, 0.2, 1.75, -1.95, 0, 1.2);
  CROWD.slice(0, 5).forEach((a, i) => who(a, [-4.4, -3.3, 4.3, 5.4, 6.3][i], [-0.2, 0.8, -0.5, 0.5, -1.2][i], { ry: i < 2 ? 1.6 : -1.6, face: { mouth: 'smile' } }));
});
sc('It did not', 'bakery', [wide[2], CU(NORA, 0, 3.2)], t => bakery(t, { nf: { mouth: 'smile' }, hf: { mouth: 'smile' } }));
sc('But it paid', 'bakery', [wide[0], CU(LANDLORD, 0.2, 3), C(1, 2.8, 4, 1.2, 1.8, -1.5)], t => {
  bakery(t, { nf: { eyes: 'happy', mouth: 'smirk' }, hf: { mouth: 'grin' } });
  who(LANDLORD, 2.6, -0.6, { ry: -0.4, pose: { aRx: -1.2, eRx: -1.0 }, face: { eyes: t > at('extremely fond') ? 'closed' : 'happy', mouth: 'grin', blush: true } });
  hold(ROLL, LANDLORD, 1, 0, 0.1);
  if (t > at('had discovered')) think(LANDLORD, 'heart', -2.4);
});
sc('Nora looked at', 'bakery', [bake[0], CU(NORA, 0.05, 3), CU(HERO, 0.55, 3)], t => {
  bakery(t, { nf: { mouth: t > at('Did you do') ? talk(t) : 'flat', brow: 'arch' }, hf: { mouth: 'tiny' } });
  show(SACKS, -0.5, 1.54, -2.3, 0, 0.36);
});
sc('They did you', 'bakery', [CU(HERO, 0.55, 2.8), CU(NORA, 0, 2.8)], t => bakery(t, { hf: { mouth: talk(t), eyes: 'happy' }, nf: { eyes: 'sparkle', mouth: 'smile', blush: true } }));
// decades later
sc('Decades drifted by', 'street', [C(0, 5.5, -2, 0, 1.6, -19, 46)], t => {
  show(SHOPFRONT, 0, 0, -23.6);
  go(ELDER, t, [-7, -20], [-1, -20], at('Decades drifted') - 0.5, at('You grew older'), 0);
  go(NORAOLD, t, [-8.3, -20], [0.3, -20], at('Decades drifted') - 0.5, at('You grew older'), 0);
});
const couple = (t, nf = {}, hf = {}) => {
  show(BENCH, 0, 0, -1.6);
  who(ELDER, -0.8, -1.5, { y: 0.08, ry: 0.3, pose: { sit: true, aLx: -0.4, aRx: -0.4 }, face: { mouth: 'smile', ...hf } });
  who(NORAOLD, 0.8, -1.5, { y: 0.08, ry: -0.3, pose: { sit: true, aLx: -0.4, aRx: -0.4 }, face: { mouth: 'smile', eyes: 'happy', ...nf } });
};
const por = [C(0, 2.8, 5.4, 0, 1.8, -2, 42), CU(NORAOLD, -0.3, 3.2), CU(ELDER, 0.3, 3.2), C(3.2, 2.6, 4, -0.4, 1.7, -2.2, 42)];
sc('You grew older', 'porch', [por[0], por[1], por[2]], t => couple(t));
sc('You never found', 'porch', [por[2], por[3]], t => { couple(t, {}, { mouth: 'smirk', eyes: 'closed' }); if (t < at('You stopped')) think(ELDER, 'dots', -2.4); });
sc('One evening she', 'porch', [C(0, 2.2, 7, 0, 2.6, -6, 46), por[1], por[3]], t => couple(t, { mouth: 'smirk' }));
sc('You could have guessed', 'porch', [por[2], por[0]], t => couple(t, { mouth: 'smirk' }, { eyes: t > at('Instead you asked what') ? 'normal' : 'closed', mouth: t > at('Instead you asked what') ? talk(t) : 'flat' }));
sc('She brushed a', 'porch', [por[1], por[0]], t => {
  couple(t, { mouth: 'tiny' });
  NORAOLD.pose({ sit: true, aLx: -0.4, aRx: -1.5 + Math.sin(t * 9) * 0.15, eRx: -1.8 });
  show(ONECOOKIE, 0.95, t < at('brushed a') + 1.2 ? 2.0 - (t - at('brushed a')) * 0.7 : -5, -0.9, 0, 0.35);
});
sc('I ate the', 'porch', [por[1], CU(ELDER, 0.3, 2.8), por[0]], t => couple(t, { eyes: 'closed', mouth: talk(t) }, { eyes: t > at('I regret') ? 'happy' : 'wide', mouth: t > at('I regret') ? 'laugh' : 'o' }));
sc('You had spent', 'porch', [C(0, 3.0, 6.5, 0, 1.9, -3, 44), CU(ELDER, 0.2, 3)], t => couple(t, {}, { eyes: 'happy' }));
sc('It took you', 'porch', [C(0, 2.4, 5, 0, 1.9, -2, 40), C(0, 3.6, 9, 0, 2.4, -6, 46)], t => {
  couple(t, { eyes: 'happy', mouth: 'grin' }, { eyes: 'happy', mouth: 'grin' });
  if (t > at('to be told') - 0.8) think(ELDER, 'heart', -1.9);
});

// ---------- shot list: every scene is cut into shots of at most 3.9 s ----------
SC.sort((a, b) => a.t0 - b.t0);
const SHOTS = [];
SC.forEach((s, i) => {
  const t1 = i + 1 < SC.length ? SC[i + 1].t0 : END, n = Math.max(1, Math.ceil((t1 - s.t0) / 3.9)), d = (t1 - s.t0) / n;
  for (let j = 0; j < n; j++) SHOTS.push([s.t0 + j * d, s.t0 + (j + 1) * d, s, s.cams[j % s.cams.length]]);
});

function hideAll() {
  reset(); FX = null; BUB = [];
  [S_WORLD, S_KITCHEN, SCHOOL, WEDDING, POST, BAKERY, PORCH].forEach(g => g.visible = false);
  CAST.forEach(a => { a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(1); a.pose(); });
  FREE.forEach(p => { p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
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
  c.pos.lerp(c.look, 0.07 * ease(k));
  applyCam(c);
  renderer.render(scene, camera);

  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, out.width, out.height);
  octx.drawImage(renderer.domElement, 0, 0, out.width, out.height);
  octx.setTransform(out.width / W, 0, 0, out.height / H, 0, 0);
  if (FX) FX();
  vignette();
  camera.updateMatrixWorld();
  drawBubbles(T);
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
