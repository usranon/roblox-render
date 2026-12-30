// ==================== TOMORROW'S TOAST — FULL 3D WORLD UPGRADE (1920x1080) ====================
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

// leaf-painted volumetric foliage material (gives real organic texture on 3D trees!)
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

// ---------- volumetric 3D sculpted tree builders (ZERO flat cards!) ----------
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
    // 2 angled branches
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
    // Style 0: Classic Two-Story Colonial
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
    // Style 1: Cozy Red-Brick Cottage with steep gable & dormer
    const w = 7.4, ht = 4.2, dp = 6.2;
    const b = M(RB(w, ht, dp, 0.06), 0xffffff, 0, BRICKS[idx % BRICKS.length]); b.position.y = ht / 2; h.add(b);
    const roofG = new THREE.ConeGeometry(w * 0.78, 3.6, 4);
    const rf = M(roofG, 0x5c463c, 0); rf.rotation.y = PI / 4; rf.scale.set(1.1, 1, dp / w * 1.15); rf.position.y = ht + 1.7; h.add(rf);
    // attic dormer
    h.add(mkBox(1.7, 1.4, 1.6, 0xf2ece0, 0, ht + 1.1, dp / 2 - 1.1, 0.04));
    addWin(0, ht + 1.15, dp / 2 - 0.27, 0.9, 0.85, false);
    h.add(mkBox(1.1, 2.6, 1.1, 0x8e4c3e, -2.2, ht + 1.8, -0.5, 0.04));
    h.add(mkBox(1.3, 2.3, 0.16, 0x6b4428, 0, 1.2, dp / 2 + 0.05, 0.03));
    for (const wx of [-2.2, 2.2]) { addWin(wx, 2.1, dp / 2 + 0.04, 1.3, 1.2); h.add(mkBox(1.4, 0.3, 0.32, 0x6b4a30, wx, 1.38, dp / 2 + 0.18, 0.03)); }
  } else if (style === 2) {
    // Style 2: Modern Flat-Roof Townhouse (two-tone stucco + cedar accent!)
    const w = 7.6, ht = 6.6, dp = 6.0;
    const b = M(RB(w, ht, dp, 0.04), 0xffffff, 0, STUCCO[idx % STUCCO.length]); b.position.y = ht / 2; h.add(b);
    h.add(mkBox(w * 0.36, ht, 0.16, 0xb88050, w * 0.32, ht / 2, dp / 2 + 0.02, 0.02)); // cedar wood cladding
    h.add(mkBox(w + 0.8, 0.34, dp + 1.1, 0x3a404e, 0, ht + 0.14, 0.3, 0.04)); // cantilevered flat roof
    h.add(mkBox(w * 0.95, 0.22, 1.5, 0x4a5262, 0, 3.25, dp / 2 + 0.7, 0.03)); // canopy overhang
    h.add(mkBox(1.3, 2.5, 0.14, 0x2f3542, 2.2, 1.3, dp / 2 + 0.06, 0.02));
    addWin(-1.6, 1.8, dp / 2 + 0.04, 3.2, 2.0, false);
    addWin(-1.2, 4.9, dp / 2 + 0.04, 3.8, 1.65, false);
  } else if (style === 3) {
    // Style 3: Single-Story Bungalow + Attached Garage & Driveway!
    const w = 9.2, ht = 3.8, dp = 6.0;
    const b = M(RB(w, ht, dp, 0.06), 0xffffff, 0, SIDINGS[(idx + 2) % SIDINGS.length]); b.position.y = ht / 2; h.add(b);
    const rf = M(new THREE.ConeGeometry(w * 0.72, 2.5, 4), rCol, 0); rf.rotation.y = PI / 4; rf.scale.set(1.12, 1, dp / w * 1.15); rf.position.y = ht + 1.2; h.add(rf);
    // white paneled garage door + paved driveway
    h.add(mkBox(3.1, 2.65, 0.12, 0xf6f6f2, 2.5, 1.35, dp / 2 + 0.04, 0.03));
    for (let gy = 0.65; gy < 2.5; gy += 0.62) h.add(mkBox(2.9, 0.05, 0.15, 0xc8ccd6, 2.5, gy, dp / 2 + 0.05, 0.01));
    h.add(mkBox(3.2, 0.05, 5.2, 0xb6b8be, 2.5, 0.03, dp / 2 + 2.6, 0.01)); // driveway!
    h.add(mkBox(1.2, 2.25, 0.14, dCol, -1.2, 1.2, dp / 2 + 0.04, 0.03));
    addWin(-3.1, 2.0, dp / 2 + 0.04, 1.6, 1.2);
  } else {
    // Style 4: Tall Narrow Victorian Townhome w/ round attic window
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

  // varied yard shrubs, fences & mailbox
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

// night glowing lamps + ground light pools!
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

// ---------- SHARED 400-METER NEIGHBORHOOD WORLD (front row + 2nd row + forest + skyline!) ----------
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

  // Front row of 5 distinct house styles down BOTH sides of the 400m street!
  let hi = 0;
  for (let x = -180; x <= 180; x += 15) {
    hi++;
    S_WORLD.add(makeHouse(x, -31.5, 0, hi));
    if (Math.abs(x) > 12) S_WORLD.add(makeHouse(x, -4.8, PI, hi + 17));
  }

  // SECOND ROW of varied houses behind BOTH sides so there is ALWAYS neighborhood depth!
  let bi = 100;
  for (let x = -165; x <= 165; x += 22) {
    bi++;
    S_WORLD.add(makeHouse(x + 6, -54.0 - hash(bi) * 6, 0, bi));
    S_WORLD.add(makeHouse(x - 4, 16.0 + hash(bi + 3) * 5, PI, bi + 40));
  }

  // Dense volumetric 3D woodland treeline behind BOTH rows!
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

  // Distant town skyline + water tower + apartment blocks + layered rolling hills!
  const skyCols = [0x9eb2c8, 0xb0bed0, 0x8ea4bc, 0xc2ccd8];
  for (let i = -8; i <= 8; i++) {
    const bw = 9 + hash(i + 20) * 10, bh = 12 + hash(i + 30) * 18;
    const bld = M(new THREE.BoxGeometry(bw, bh, 8), skyCols[Math.abs(i) % 4], 0);
    bld.position.set(i * 22 + hash(i) * 6, bh / 2 - 1, -92 - hash(i + 5) * 20); S_WORLD.add(bld);
  }
  // charming water tower silhouette in distance
  const wt = new THREE.Group(); wt.position.set(-28, 0, -82);
  for (const sx of [-1.4, 1.4]) for (const sz of [-1.4, 1.4]) wt.add(mkCyl(0.18, 0.24, 14, 0x627084, sx, 7, sz, 6));
  wt.add(mkCyl(3.4, 3.2, 5.2, 0xc6d4e2, 0, 16.5, 0, 14));
  wt.add(M(new THREE.ConeGeometry(3.8, 2.6, 14), 0x7c8ea2, 0)); wt.children[wt.children.length - 1].position.y = 20.4;
  S_WORLD.add(wt);
  for (let i = -6; i <= 6; i++) {
    const hl = M(SPH(32 + hash(i + 8) * 14, 18), i % 2 ? 0x609658 : 0x72a862, 0);
    hl.scale.set(1.9, 0.62, 0.8); hl.position.set(i * 44, -6.0, -112 - hash(i) * 20); S_WORLD.add(hl);
  }

  // parked cars along 400m street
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

  // glowing street lamps + painted GROUND pools + connecting overhead power lines!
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

  // bench cleanly positioned away from lamp poles
  streetBench.position.set(6.4, 0.14, -12.8);
  streetBench.add(mkBox(2.9, 0.16, 0.72, 0xa86f42, 0, 0.82, 0, 0.04));
  streetBench.add(mkBox(2.9, 0.56, 0.12, 0xa86f42, 0, 1.32, -0.32, 0.04));
  for (const sx of [-1.2, 1.2]) for (const sz of [-0.26, 0.26]) streetBench.add(mkBox(0.12, 0.82, 0.12, 0x2d3244, sx, 0.41, sz, 0.02));
  S_WORLD.add(streetBench);

  // footpath + finished front porch & lush backyard behind doorway!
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
  // backyard garden shed + lush trees right behind doorway view!
  porch.add(mkBox(2.8, 2.6, 2.4, 0x9ea8b8, 6.6, 1.3, 1.4, 0.04));
  const sr = M(new THREE.ConeGeometry(2.3, 1.3, 4), 0x8e4c3e, 0); sr.rotation.y = PI / 4; sr.position.set(6.6, 3.2, 1.4); porch.add(sr);
  porch.add(make3DTree(6.8, -2.5, 1.05, 'green', 9));
  porch.add(make3DTree(10.5, 0.2, 1.15, 'pink', 4));
  S_WORLD.add(porch);
}

// ---------- COZY HERO KITCHEN ----------
const S_KITCHEN = new THREE.Group(); scene.add(S_KITCHEN);
const kitchenDoorPivot = new THREE.Group();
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
  S_KITCHEN.add(tb);
  const addChair = (x, z, ry) => {
    const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry;
    ch.add(mkBox(0.86, 0.14, 0.82, 0xc2864a, 0, 0.78, 0, 0.03));
    for (const sx of [-0.34, 0.34]) for (const sz of [-0.32, 0.32]) ch.add(mkBox(0.1, 0.78, 0.1, 0x8a582e, sx, 0.39, sz, 0.02));
    ch.add(mkBox(0.86, 0.14, 0.1, 0xc2864a, 0, 1.62, -0.36, 0.02));
    for (const bx of [-0.26, 0, 0.26]) ch.add(mkBox(0.08, 0.82, 0.08, 0xb07640, bx, 1.2, -0.36, 0.02));
    S_KITCHEN.add(ch);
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

  S_KITCHEN.add(mkCyl(0.45, 0.28, 0.22, 0xe8b86a, 1.78, 1.46, -1.35, 14));
  for (const [fx, fz, fc] of [[1.65, -1.3, 0xe64a3b], [1.89, -1.32, 0xf2942c], [1.77, -1.44, 0xf6c94c]]) {
    const fr = M(SPH(0.14, 10), fc, 0); fr.position.set(fx, 1.62, fz); S_KITCHEN.add(fr);
  }
  S_KITCHEN.add(mkBox(0.44, 0.68, 0.22, 0xf2bc44, -2.14, 1.69, -1.35, 0.03));
  S_KITCHEN.add(mkBox(0.26, 0.52, 0.26, 0xf4f8ff, -1.74, 1.61, -1.42, 0.03));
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

// ---------- EXACT theZia Ai LIT CAST ----------
const BOY = human({ name: 'boy', skin: 0xffffff, shirt: 0xe64438, zipper: true, pants: 0x3b4868, shoe: 0x313a58, hairStyle: 'bald', scarf: 0x4ca6ef, small: true });
const GRANDPA = human({ name: 'grandpa', skin: 0xffffff, shirt: 0xf4ecd6, vest: 0x5a8c60, pants: 0x4c4854, shoe: 0x3a3234, hair: 0xe2e4ec, hairStyle: 'grandpa', beard: 0xf4f4f8, scarf: 0x4ca6ef, faceDef: { brow: 'grandpa', eyes: 'normal', mouth: 'flat', my: 158 } });
const NEIGHBOR = human({ name: 'neighbor', skin: 0xffffff, shirt: 0x7e5cb8, pants: 0x4a4864, shoe: 0x34324c, hairStyle: 'headscarf', scarfCol: 0x2a8f7a });
const HERO_CAST = [BOY, GRANDPA, NEIGHBOR];
HERO_CAST.forEach(a => scene.add(a.root));

// ---------- CRISP FLAT-2D OUTLINED PROPS ----------
const PUPPY = mkCard(1.06, 0.92, 260, 230, (g) => {
  outlineShape(g, () => { g.beginPath(); g.ellipse(66, 128, 28, 16, -0.6, 0, 2 * PI); }, '#c88648', DEF_OUT, 10);
  outlineShape(g, () => { g.beginPath(); g.ellipse(130, 148, 72, 54, 0, 0, 2 * PI); }, '#d99a5c', DEF_OUT, 11);
  for (const lx of [98, 162]) outlineShape(g, () => { g.beginPath(); g.roundRect(lx - 14, 174, 28, 42, 14); }, '#c88648', DEF_OUT, 10);
  outlineShape(g, () => { g.beginPath(); g.ellipse(148, 88, 56, 48, 0, 0, 2 * PI); }, '#e8ab6c', DEF_OUT, 11);
  for (const [ex, rot] of [[96, 0.35], [198, -0.35]]) outlineShape(g, () => { g.beginPath(); g.ellipse(ex, 92, 20, 38, rot, 0, 2 * PI); }, '#9a5d32', DEF_OUT, 10);
  g.fillStyle = DEF_OUT; g.beginPath(); g.arc(132, 82, 7.5, 0, 2 * PI); g.arc(166, 82, 7.5, 0, 2 * PI); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(130, 80, 2.5, 0, 2 * PI); g.arc(164, 80, 2.5, 0, 2 * PI); g.fill();
  g.fillStyle = '#3b2420'; g.beginPath(); g.ellipse(149, 98, 9, 6.5, 0, 0, 2 * PI); g.fill();
  g.fillStyle = '#ff7da4'; g.beginPath(); g.ellipse(149, 112, 8, 9, 0, 0, 2 * PI); g.fill();
}, { lit: true });
scene.add(PUPPY);

const TOASTER = new THREE.Group();
const TOASTER_BODY = mkCard(1.08, 0.88, 280, 230, (g, w) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(26, 46, 228, 162, [44, 44, 24, 24]); }, '#62a8d8', DEF_OUT, 12, () => {
    g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(40, 56, 42, 146); g.fillStyle = 'rgba(34,25,79,0.14)'; g.fillRect(0, 178, w, 40);
  });
  outlineShape(g, () => { g.beginPath(); g.roundRect(66, 42, 148, 22, 10); }, '#2e324a', DEF_OUT, 8);
  outlineShape(g, () => { g.beginPath(); g.roundRect(46, 202, 42, 18, 8); }, '#2e324a', DEF_OUT, 7);
  outlineShape(g, () => { g.beginPath(); g.roundRect(192, 202, 42, 18, 8); }, '#2e324a', DEF_OUT, 7);
}, { lit: true });
const TOASTER_LEVER = mkCard(0.24, 0.16, 80, 54, (g) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(8, 12, 64, 30, 15); }, '#e6483b', DEF_OUT, 8);
}, { lit: true });
TOASTER.add(TOASTER_BODY, TOASTER_LEVER); scene.add(TOASTER);

function makeToast(line1, line2 = '') {
  return mkCard(0.98, 1.00, 380, 390, (g, w, h) => {
    outlineShape(g, () => {
      g.beginPath(); g.moveTo(52, 122); g.quadraticCurveTo(26, 36, 190, 38);
      g.quadraticCurveTo(354, 36, 328, 122); g.lineTo(314, 352); g.quadraticCurveTo(190, 366, 66, 352); g.closePath();
    }, '#eab870', '#8c5428', 18, () => { g.strokeStyle = 'rgba(130,78,30,0.18)'; g.lineWidth = 22; g.strokeRect(48, 56, w - 96, h - 104); });
    if (line1) {
      g.fillStyle = '#4a2810'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 32px InterB, Arial Black, sans-serif';
      g.fillText(line1, w / 2, line2 ? 174 : 196); if (line2) g.fillText(line2, w / 2, 222);
    }
  }, { lit: true });
}
const TOAST_TUE = makeToast('BRING TWO', 'SCARVES.');
const TOAST_WED = makeToast('TAKE THE', 'LONG WAY.');
const TOAST_BLANK = makeToast('');
[TOAST_TUE, TOAST_WED, TOAST_BLANK].forEach(t => scene.add(t));

const CEREAL = mkCard(0.96, 0.62, 260, 170, (g) => {
  outlineShape(g, () => { g.beginPath(); g.arc(130, 82, 92, 0, PI); g.closePath(); }, '#3f7ec8', DEF_OUT, 11);
  outlineShape(g, () => { g.beginPath(); g.ellipse(130, 82, 94, 34, 0, 0, 2 * PI); }, '#fff7e6', DEF_OUT, 10);
  for (let i = 0; i < 8; i++) { g.fillStyle = '#f2bc44'; g.strokeStyle = DEF_OUT; g.lineWidth = 4; g.beginPath(); g.arc(82 + i * 14, 80 + (i % 2 ? 7 : -6), 9, 0, 2 * PI); g.fill(); g.stroke(); }
}, { lit: true });
scene.add(CEREAL);
const SPOON = mkCard(0.52, 0.18, 150, 54, (g) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(10, 18, 96, 16, 8); g.ellipse(112, 26, 26, 15, 0, 0, 2 * PI); }, '#d8e2ee', DEF_OUT, 7);
}, { lit: true });
scene.add(SPOON);
const WAFFLES = mkCard(1.06, 0.72, 300, 210, (g) => {
  outlineShape(g, () => { g.beginPath(); g.ellipse(150, 146, 128, 38, 0, 0, 2 * PI); }, '#ffffff', DEF_OUT, 11);
  for (let i = 0; i < 2; i++) {
    const wy = 116 - i * 32;
    outlineShape(g, () => { g.beginPath(); g.ellipse(150, wy, 92, 30, 0, 0, 2 * PI); }, '#f0b650', DEF_OUT, 10, () => {
      g.strokeStyle = '#c88224'; g.lineWidth = 6; for (let x = 76; x <= 224; x += 26) { g.beginPath(); g.moveTo(x, wy - 28); g.lineTo(x, wy + 28); g.stroke(); }
    });
  }
  outlineShape(g, () => { g.beginPath(); g.roundRect(128, 56, 44, 24, 6); }, '#ffe878', DEF_OUT, 8);
}, { lit: true });
scene.add(WAFFLES);
const SCARF_PROP = mkCard(0.72, 0.50, 220, 160, (g) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(24, 34, 172, 54, 26); }, '#4ca6ef', DEF_OUT, 10, () => { g.fillStyle = '#fff'; g.fillRect(62, 34, 20, 54); g.fillRect(136, 34, 20, 54); });
  outlineShape(g, () => { g.beginPath(); g.roundRect(116, 70, 48, 72, 20); }, '#3c8fd6', DEF_OUT, 10);
}, { lit: true });
scene.add(SCARF_PROP);

function drawSteam(cx, cy, t, n = 4, col = 'rgba(255,255,255,0.52)') {
  const g = octx; g.save(); g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = ((t * 0.9 + i * 0.28) % 1); g.globalAlpha = Math.sin(ph * PI) * 0.72;
    const x = cx + (i - (n - 1) / 2) * 22 + Math.sin(t * 4 + i) * 7, y = cy - ph * 68;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 14, x, y - 28); g.stroke();
  }
  g.restore();
}
function drawColdPuff(p3, t) {
  const [x, y] = proj(p3); const ph = (t * 1.1) % 1;
  octx.save(); octx.globalAlpha = Math.sin(ph * PI) * 0.65; octx.fillStyle = '#eaf4ff';
  octx.beginPath(); octx.arc(x + ph * 34, y - ph * 14, 10 + ph * 14, 0, 2 * PI); octx.fill(); octx.restore();
}

// ---------- reset & snappy storyboard (ALL props upright & hugged cleanly!) ----------
function hideAll() {
  reset();
  S_WORLD.visible = true; S_KITCHEN.visible = true;
  HERO_CAST.forEach(a => { a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(a.root.name === 'boy' ? 0.88 : 1); scene.add(a.root); a.pose(); a.face({}); a.scarf.visible = false; });
  [PUPPY, TOASTER, TOAST_TUE, TOAST_WED, TOAST_BLANK, CEREAL, SPOON, WAFFLES, SCARF_PROP].forEach(p => { scene.add(p); p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
  TOASTER_LEVER.position.set(0.46, 0.04, 0.02);
  kitchenDoorPivot.rotation.y = 0;
  setTimeOfDay(false, false);
}

const S = (t0, t1, fn) => [t0, t1, fn];
const SHOTS = [
  S(0.00, 2.30, (k) => {
    put(TOASTER, 0.0, 1.80, -1.2); put(BOY, -1.2, 0.28, -2.0, 0, 0.88);
    BOY.pose({ sit: true }); BOY.face({ eyes: 'normal', mouth: 'flat' });
    return panCam([0.4, 2.9, 5.2], [0.0, 2.55, 3.9], [0, 2.6, -6.5], [0, 2.25, -4.0], k, 42);
  }),
  S(2.30, 3.60, (k) => {
    put(TOASTER, 0.0, 1.80, -1.2); TOASTER_LEVER.position.set(0.46, lerp(0.06, -0.18, ease(k)), 0.02);
    return panCam([0.1, 2.3, 2.2], [0.1, 2.3, 1.7], [0.1, 2.0, -1.2], [0.1, 2.0, -1.2], k, 32);
  }),
  S(3.60, 5.61, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.2); TOASTER_LEVER.position.set(0.46, 0.06, 0.02);
    const bounce = k < 0.25 ? lerp(1.9, 2.62, k / 0.25) : k < 0.45 ? lerp(2.62, 2.50, (k - 0.25) / 0.2) : 2.52;
    put(TOAST_TUE, 0.0, bounce, -1.26);
    return { cam: panCam([0.0, 2.4, 1.85], [0.0, 2.48, 1.32], [0.0, 2.2, -1.2], [0.0, 2.42, -1.2], k, 34), ov: () => drawSteam(W / 2, H * 0.30, t, 4) };
  }),
  // Eating cereal — SPOON held upright clearly right above bowl!
  S(5.61, 9.11, (k, t) => {
    put(CEREAL, 0.36, 1.58, -0.78); put(BOY, -0.18, 0.32, -1.72, 0, 0.88);
    BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'flat' });
    const eat = Math.sin(t * 4.5) * 0.14;
    BOY.pose({ sit: true, aLz: 0.26, eL: -1.1 + eat, aRz: 0.14 });
    put(SPOON, 0.24, 1.86 + Math.sin(t * 4.5) * 0.06, -0.72, 0); SPOON.rotation.z = -0.25;
    return panCam([0.0, 2.5, 3.1], [0.0, 2.4, 2.35], [0.0, 2.15, -1.65], [0.0, 2.15, -1.65], k, 34);
  }),
  S(9.11, 11.40, (k) => {
    put(TOASTER, 0.65, 1.80, -1.1); put(TOAST_TUE, 0.65, 2.52, -1.16);
    put(BOY, -0.85, 0.32, -1.72, 0, 0.88); BOY.pose({ sit: true }); BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'arch' });
    return panCam([-0.3, 2.6, 3.6], [0.2, 2.5, 2.7], [0.0, 2.25, -1.4], [0.35, 2.35, -1.2], k, 36);
  }),
  S(11.40, 13.86, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_TUE, 0.0, 2.52, -1.16);
    return { cam: panCam([0.0, 2.5, 1.75], [0.0, 2.55, 1.28], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32), ov: () => drawSteam(W / 2, H * 0.25, t, 3) };
  }),
  // 400m sunlit street showing 5 distinct house styles, volumetric 3D trees, back row + skyline!
  S(13.86, 16.81, (k) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    return panCam([-14, 3.8, -16], [4, 4.2, -15], [16, 5.4, -28], [18, 5.8, -28], k, 46);
  }),
  // Boy sighs holding upright spare scarf clearly above table!
  S(16.81, 20.25, (k) => {
    put(BOY, 0.0, 0.34, -1.65, 0, 0.88); BOY.scarf.visible = true;
    BOY.face({ eyes: 'closed', mouth: 'flat', brow: 'sad' });
    BOY.pose({ sit: true, aRz: 0.34, eR: -0.95, aLz: 0.18 });
    put(SCARF_PROP, -0.45, 1.72, -1.15);
    return panCam([-0.2, 2.45, 3.2], [0.1, 2.35, 2.45], [0.0, 2.1, -1.5], [0.0, 2.1, -1.5], k, 34);
  }),
  // Night 400m street with warm glowing street lamps + ground light pools!
  S(20.25, 24.72, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true, true);
    const bx = lerp(-9.0, 1.5, k);
    put(BOY, bx, 0.14, -12.6, 0.10, 0.84); BOY.scarf.visible = true;
    BOY.pose({ lL: Math.sin(t * 8) * 0.35, lR: -Math.sin(t * 8) * 0.35, aLz: 0.22 + Math.sin(t * 8) * 0.2, aRz: 0.22 - Math.sin(t * 8) * 0.2, eL: -0.2, eR: -0.2, y: Math.abs(Math.sin(t * 8)) * 0.04 });
    return panCam([bx - 5.2, 2.8, -18.5], [bx - 3.2, 2.5, -18.0], [bx + 3.2, 2.2, -13.5], [bx + 4.8, 2.1, -13.2], k, 42);
  }),
  // Grandpa shivering on bench (bent-knee seated, zero pole behind head!)
  S(24.72, 27.79, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true, true);
    put(GRANDPA, 6.4, 0.26, -12.68); GRANDPA.scarf.visible = false;
    GRANDPA.face({ eyes: 'closed', mouth: 'wavy', brow: 'grandpa' });
    GRANDPA.pose({ sit: true, aLz: 0.22, eL: -1.35 + Math.sin(t * 28) * 0.05, aRz: 0.22, eR: -1.35 + Math.cos(t * 26) * 0.05, tz: Math.sin(t * 24) * 0.025 });
    return { cam: panCam([4.8, 2.4, -7.2], [5.7, 2.2, -8.4], [6.4, 1.85, -12.6], [6.4, 1.95, -12.6], k, 36), ov: () => drawColdPuff(new V3(6.6, 2.05, -12.5), t) };
  }),
  // Handing spare scarf UPRIGHT between Boy and Grandpa!
  S(27.79, 30.09, (k) => {
    S_KITCHEN.visible = false; setTimeOfDay(true, true);
    put(BOY, 4.95, 0.14, -12.3, 0, 0.84); BOY.scarf.visible = true;
    put(GRANDPA, 6.4, 0.26, -12.68); GRANDPA.scarf.visible = k > 0.50;
    BOY.face({ eyes: 'happy', mouth: 'smile' }); GRANDPA.face({ eyes: 'happy', mouth: 'smile', brow: 'grandpa' });
    BOY.pose({ aLz: 0.85, eL: -0.22, aRz: 0.16 }); GRANDPA.pose({ sit: true, aRz: 0.45, eR: -0.55 });
    if (k <= 0.50) put(SCARF_PROP, lerp(5.4, 6.0, k / 0.5), 1.48, -12.1);
    return panCam([5.5, 2.3, -7.4], [5.7, 2.2, -8.2], [5.7, 1.85, -12.5], [5.7, 1.85, -12.5], k, 36);
  }),
  S(30.09, 34.41, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_WED, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.5))), -1.16);
    return { cam: panCam([0.0, 2.5, 1.85], [0.0, 2.52, 1.28], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32), ov: () => drawSteam(W / 2, H * 0.26, t, 3) };
  }),
  S(34.41, 37.82, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    const bx = lerp(-24, -6, k);
    put(BOY, bx, 0.14, -12.4, 0, 0.84);
    BOY.pose({ lL: Math.sin(t * 9) * 0.35, lR: -Math.sin(t * 9) * 0.35, aLz: 0.22 + Math.sin(t * 9) * 0.18, aRz: 0.22 - Math.sin(t * 9) * 0.18, y: Math.abs(Math.sin(t * 9)) * 0.04 });
    return panCam([bx + 4.8, 2.8, -19.2], [bx + 5.8, 2.5, -18.4], [bx, 1.7, -12.4], [bx + 1.5, 1.7, -12.4], k, 42);
  }),
  // Boy catches Puppy and HUGS IT UPRIGHT right in front of his chest!
  S(37.82, 41.34, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    put(BOY, 6.2, 0.14, -12.2, 0, 0.84);
    if (k < 0.45) {
      const px = lerp(9.0, 6.7, k / 0.45);
      put(PUPPY, px, 0.52 + Math.abs(Math.sin(t * 16)) * 0.14, -12.05);
      BOY.face({ eyes: 'wide', mouth: 'o' }); BOY.pose({ aLz: 0.75, eL: -0.25, aRz: 0.75, eR: -0.25 });
    } else {
      BOY.face({ eyes: 'happy', mouth: 'smile', blush: true });
      BOY.pose({ aLz: 0.26, eL: -1.25, aRz: 0.26, eR: -1.25 });
      put(PUPPY, 6.2, 1.16, -12.02);
    }
    return panCam([7.0, 2.1, -6.8], [6.4, 2.0, -7.8], [6.8, 1.3, -12.2], [6.2, 1.45, -12.2], k, 36);
  }),
  S(41.34, 45.12, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_BLANK, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.5))), -1.16);
    return { cam: panCam([0.0, 2.5, 1.85], [0.0, 2.52, 1.28], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32), ov: () => drawSteam(W / 2, H * 0.28, t, 3) };
  }),
  S(45.12, 48.51, (k, t) => {
    put(TOASTER, 0.42, 1.80, -1.25); put(TOAST_BLANK, 0.42, 2.52, -1.31);
    put(BOY, -0.58, 0.32, -1.48, 0, 0.88);
    BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'flat' });
    const tap = Math.max(0, Math.sin(t * 10)) * 0.22;
    BOY.pose({ sit: true, aLz: 1.18 - tap, eL: -0.18, aRz: 0.16 });
    return panCam([0.0, 2.5, 3.2], [0.0, 2.4, 2.5], [0.0, 2.2, -1.3], [0.0, 2.2, -1.3], k, 34);
  }),
  S(48.51, 51.00, (k, t) => {
    kitchenDoorPivot.rotation.y = 0;
    return shakeCam(cam([2.2, 2.4, -1.2], [6.8, 2.3, -1.8], 36), 0.09 * Math.max(0, Math.sin(t * 22)), t);
  }),
  // Open doorway -> Neighbor hugging UPRIGHT Puppy w/ shed & lush 3D trees behind!
  S(51.00, 53.59, (k) => {
    kitchenDoorPivot.rotation.y = -ease(Math.min(1, k * 2.4)) * 1.45;
    put(NEIGHBOR, 7.9, 0.24, -1.8, -PI / 2);
    NEIGHBOR.face({ eyes: 'happy', mouth: 'smile', blush: true });
    NEIGHBOR.pose({ aLz: 0.24, eL: -1.22, aRz: 0.24, eR: -1.22 });
    put(PUPPY, 7.56, 1.38, -1.8, -PI / 2);
    return panCam([2.2, 2.45, -1.4], [3.3, 2.35, -1.5], [8.2, 2.0, -1.8], [8.2, 2.0, -1.8], k, 38);
  }),
  // Open doorway -> Grandpa hugging UPRIGHT plate of warm golden Waffles!
  S(53.59, 56.33, (k, t) => {
    kitchenDoorPivot.rotation.y = -1.45;
    put(GRANDPA, 7.9, 0.24, -1.8, -PI / 2); GRANDPA.scarf.visible = true;
    GRANDPA.face({ eyes: 'happy', mouth: 'grin', brow: 'grandpa', blush: true });
    GRANDPA.pose({ aLz: 0.24, eL: -1.22, aRz: 0.24, eR: -1.22 });
    put(WAFFLES, 7.52, 1.62, -1.8, -PI / 2);
    return { cam: panCam([2.4, 2.4, -1.4], [3.5, 2.35, -1.5], [8.2, 2.0, -1.8], [8.2, 2.0, -1.8], k, 36), ov: () => drawSteam(W * 0.50, H * 0.52, t, 3) };
  }),
  S(56.33, 58.60, (k) => {
    put(BOY, 0.0, 0.32, -1.65, 0, 0.88);
    BOY.face({ eyes: 'happy', mouth: 'smile', blush: true, brow: 'up' });
    return fit(headBox(BOY), { yaw: 0.04, pitch: 0.02, zoom: 1.28 });
  }),
  // Finale — ALL upright props, hugged gently, ZERO poles behind heads, rich 3D world behind!
  S(58.60, END, (k) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    put(GRANDPA, 4.1, 0.14, -12.6); GRANDPA.scarf.visible = true;
    GRANDPA.face({ eyes: 'happy', mouth: 'smile', brow: 'grandpa', blush: true });
    GRANDPA.pose({ aLz: 0.24, eL: -1.22, aRz: 0.24, eR: -1.22 });
    put(WAFFLES, 4.1, 1.52, -12.42);
    put(BOY, 5.25, 0.14, -12.35, 0, 0.84);
    BOY.face({ eyes: 'happy', mouth: 'smile', blush: true });
    put(NEIGHBOR, 6.6, 0.26, -12.68);
    NEIGHBOR.face({ eyes: 'happy', mouth: 'smile', blush: true });
    NEIGHBOR.pose({ sit: true, aLz: 0.24, eL: -1.22, aRz: 0.24, eR: -1.22 });
    put(PUPPY, 6.6, 1.18, -12.50);
    return panCam([5.35, 2.2, -6.4], [5.35, 3.0, -3.4], [5.35, 1.85, -12.6], [5.35, 2.2, -14.8], k, 40);
  }),
];

// ---------- main render pipeline ----------
function renderOne(t) {
  T = Math.max(0, Math.min(END, t));
  hideAll();
  let s = SHOTS[SHOTS.length - 1];
  for (let i = 0; i < SHOTS.length; i++) {
    if (T >= SHOTS[i][0] && T < SHOTS[i][1]) { s = SHOTS[i]; break; }
  }
  const k = clamp01((T - s[0]) / Math.max(0.001, s[1] - s[0]));
  const res = s[2](k, T);
  const cObj = res && res.cam ? res.cam : res;
  applyCam(cObj);
  renderer.render(scene, camera);

  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, out.width, out.height);
  octx.drawImage(renderer.domElement, 0, 0, out.width, out.height);
  octx.setTransform(out.width / W, 0, 0, out.height / H, 0, 0);
  if (res && res.ov) res.ov();
  vignette();

  const fadeOut = clamp01((T - (END - 0.5)) / 0.45);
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
  try {
    await document.fonts.load('900 48px InterB');
    await document.fonts.ready;
  } catch (e) {}
  window.ready = true;
})();
