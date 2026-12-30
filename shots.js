// ==================== TOMORROW'S TOAST — STUDIO UPGRADE (1920x1080 theZia Ai Style) ====================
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
const mkCyl = (rt, rb, h, c, x = 0, y = 0, z = 0, seg = 14) => {
  const m = M(new THREE.CylinderGeometry(rt, rb, h, seg), c, 0); m.position.set(x, y, z); return m;
};
const mkCard = (w, h, cw, ch, draw, opts = {}) => cardMesh(canvasTex(cw, ch, draw), w, h, opts);

// ---------- rich procedural textures ----------
const roadTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#58606f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    const l = 72 + hash(i) * 32;
    g.fillStyle = `rgb(${l},${l + 3},${l + 8})`;
    g.fillRect(hash(i + 3) * w, hash(i + 7) * h, 2, 2);
  }
  g.fillStyle = '#f2f4f8'; g.fillRect(0, 12, w, 6); g.fillRect(0, h - 18, w, 6);
  for (let x = 20; x < w; x += 84) g.fillRect(x, h / 2 - 4, 42, 8);
});
roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(42, 1);

const grassTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#74b656'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 650; i++) {
    g.fillStyle = i % 3 === 0 ? '#60a244' : i % 3 === 1 ? '#86c664' : '#94d072';
    g.fillRect(hash(i) * w, hash(i + 5) * h, 3, 7);
  }
  // tiny wildflowers!
  for (let i = 0; i < 26; i++) {
    g.fillStyle = ['#fff8d2', '#ffbfd4', '#d8f0ff'][i % 3];
    g.beginPath(); g.arc(hash(i * 9) * w, hash(i * 5) * h, 2.5, 0, 2 * PI); g.fill();
  }
});
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(58, 16);

const woodTableTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#cf9254'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) {
    g.fillStyle = y % 16 ? 'rgba(145,88,36,0.12)' : 'rgba(255,224,180,0.10)';
    g.fillRect(0, y, w, 4);
  }
  g.strokeStyle = 'rgba(120,68,28,0.22)'; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const yy = i * 16;
    g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 4, w * 0.7, yy - 4, w, yy); g.stroke();
  }
});

const sidingTex = baseCol => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = baseCol; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 22) {
    g.fillStyle = 'rgba(34,25,79,0.08)'; g.fillRect(0, y + 19, w, 3);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, w, 2);
  }
});
const SIDINGS = ['#f2e8d4', '#dce6f0', '#f4dcd0', '#e0ead8', '#ece4f2', '#f6e6be'].map(c => new THREE.MeshStandardMaterial({ map: sidingTex(c), roughness: 0.85 }));

const woodFloorTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c89b6e'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) {
    g.fillStyle = y % 64 ? '#be8e60' : '#d2a274'; g.fillRect(0, y, w, 30);
    g.fillStyle = '#92663e'; g.fillRect(0, y + 30, w, 2);
    g.fillRect(((y / 32) * 73) % w, y, 2, 30);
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
  for (let y = 0; y < h; y += 32) {
    const off = (y / 32) % 2 ? 32 : 0;
    for (let x = -32; x < w; x += 64) g.strokeRect(x + off, y, 64, 32);
  }
});
backTileTex.wrapS = backTileTex.wrapT = THREE.RepeatWrapping; backTileTex.repeat.set(4, 1.5);

// illustrated leafy & cherry-blossom canopy textures (NO smooth blobs!)
function makeCanopyTex(main, light, dark, blossom = false) {
  return canvasTex(320, 290, (g, w, h) => {
    const puffs = [[160, 140, 88], [98, 160, 62], [222, 160, 64], [122, 92, 58], [202, 96, 56], [160, 74, 52], [116, 198, 52], [204, 196, 50]];
    g.lineCap = 'round'; g.lineJoin = 'round';
    // deep indigo outline silhouette
    g.fillStyle = DEF_OUT;
    puffs.forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r + 9, 0, 2 * PI); g.fill(); });
    // base shadow fill
    g.fillStyle = dark;
    puffs.forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); });
    // mid foliage
    g.fillStyle = main;
    puffs.forEach(([x, y, r]) => { g.beginPath(); g.arc(x - 4, y - 6, r * 0.88, 0, 2 * PI); g.fill(); });
    // bright sunlit leaf highlights & petals
    g.fillStyle = light;
    for (let i = 0; i < 42; i++) {
      const a = hash(i * 3.1) * 2 * PI, d = hash(i * 7.2) * 95;
      g.beginPath(); g.ellipse(158 + Math.cos(a) * d, 132 + Math.sin(a) * d * 0.78, blossom ? 8 : 11, blossom ? 5 : 6, a, 0, 2 * PI); g.fill();
    }
    if (blossom) {
      g.fillStyle = '#fff5f8';
      for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(82 + hash(i) * 156, 62 + hash(i + 5) * 135, 3.8, 0, 2 * PI); g.fill(); }
    }
  });
}
const TREE_GREEN_TEX = makeCanopyTex('#5da84e', '#88d06c', '#3c7a38', false);
const TREE_PINK_TEX = makeCanopyTex('#ebadc2', '#ffd8e6', '#c47b96', true);
const PINE_TEX = canvasTex(260, 340, (g, w, h) => {
  const tiers = [[130, 28, 72, 128], [130, 88, 96, 198], [130, 152, 118, 282]];
  tiers.forEach(([cx, ty, hw, by], i) => {
    outlineShape(g, () => { g.beginPath(); g.moveTo(cx, ty); g.lineTo(cx + hw, by); g.quadraticCurveTo(cx, by + 18, cx - hw, by); g.closePath(); }, i % 2 ? '#3f8454' : '#4a9260', DEF_OUT, 11, () => {
      g.fillStyle = 'rgba(255,255,220,0.16)'; g.beginPath(); g.moveTo(cx, ty); g.lineTo(cx - hw * 0.25, by); g.lineTo(cx - hw, by); g.closePath(); g.fill();
    });
  });
});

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
  const cl = new THREE.Group();
  cl.position.set(-140 + i * 24 + hash(i) * 8, 36 + hash(i + 4) * 24, -120 - hash(i + 9) * 55);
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

// night glowing lamp halos + GROUND light pools!
const lampGlowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,222,135,0.95)'); gr.addColorStop(0.32, 'rgba(255,195,95,0.38)'); gr.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const lampPoolTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,220,130,0.42)'); gr.addColorStop(0.6, 'rgba(255,205,105,0.16)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const lampLights = [new THREE.PointLight(0xffd27a, 0, 24, 1.5), new THREE.PointLight(0xffd27a, 0, 24, 1.5)];
lampLights[0].position.set(1.5, 4.6, -13); lampLights[1].position.set(15.5, 4.6, -13);
scene.add(lampLights[0], lampLights[1]);

const lampBulbs = [], lampHalos = [], lampPools = [], houseWinMats = [];
const sunRays = new THREE.Group();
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
    lampHalos.forEach(h => h.visible = false);
    lampPools.forEach(p => p.visible = false);
    houseWinMats.forEach(m => m.color.set(0x94c4ec));
    if (useFog) setFog(0xcde8ff, 46, 210); else setFog(null);
  } else {
    hemi.color.set(0x88a4e0); hemi.groundColor.set(0x3a405c); hemi.intensity = 1.05;
    sun.color.set(0xc8daf8); sun.intensity = 0.85; sun.position.set(-20, 26, 18);
    renderer.toneMappingExposure = 1.18;
    lampLights.forEach(l => l.intensity = 20);
    lampBulbs.forEach(b => b.material.color.set(0xffe8a0));
    lampHalos.forEach(h => h.visible = true);
    lampPools.forEach(p => p.visible = true);
    houseWinMats.forEach(m => m.color.set(0xffdc88));
    if (useFog) setFog(0x233362, 42, 195); else setFog(null);
  }
}

// ---------- SHARED 400-METER STREET (x = -200 to +200) ----------
const S_WORLD = new THREE.Group(); scene.add(S_WORLD);
const streetBench = new THREE.Group();
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(460, 140), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }));
  grass.rotation.x = -PI / 2; grass.position.set(0, -0.02, -26); grass.receiveShadow = true; S_WORLD.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 9.0), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82 }));
  road.rotation.x = -PI / 2; road.position.set(0, 0.01, -18.5); road.receiveShadow = true; S_WORLD.add(road);

  const swMat = new THREE.MeshStandardMaterial({ color: 0xd4d2cc, roughness: 0.88 });
  for (const sz of [-12.6, -24.4]) {
    const sw = M(new THREE.BoxGeometry(400, 0.16, 2.8), 0xd4d2cc, 0, swMat);
    sw.position.set(0, 0.06, sz); sw.receiveShadow = true; S_WORLD.add(sw);
  }

  // soft distant rolling green hills across the horizon (no empty flat edge!)
  for (let i = -5; i <= 5; i++) {
    const hl = M(SPH(26 + hash(i + 8) * 14, 18), i % 2 ? 0x6ea662 : 0x7cb468, 0);
    hl.scale.set(1.8, 0.55, 0.7); hl.position.set(i * 42, -5.5, -72 - hash(i) * 16); S_WORLD.add(hl);
  }

  const roofCols = [0xb65a4c, 0x5c6e88, 0x8e6448, 0x6a7866, 0xa85e54];
  const makeHouse = (x, z, ry, idx) => {
    const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry;
    const w = 7.4 + hash(idx) * 2.2, ht = 4.6 + hash(idx + 2) * 1.4, dp = 6.2;
    const body = M(RB(w, ht, dp, 0.06), 0xffffff, 0, SIDINGS[idx % SIDINGS.length]); body.position.y = ht / 2; h.add(body);
    // roof with realistic overhang
    const rf = M(new THREE.ConeGeometry(w * 0.78, 3.0, 4), roofCols[idx % roofCols.length], 0);
    rf.rotation.y = PI / 4; rf.position.y = ht + 1.38; rf.scale.set(1.12, 1, dp / w * 1.12); h.add(rf);
    h.add(mkBox(0.95, 2.4, 0.95, 0xa45e52, w * 0.25, ht + 1.5, -0.8, 0.04));
    // porch deck, roof awning & columns
    h.add(mkBox(3.4, 0.24, 2.1, 0xc2b29f, 0, 0.12, dp / 2 + 0.95, 0.03));
    h.add(mkBox(3.6, 0.18, 2.2, roofCols[idx % roofCols.length], 0, 2.95, dp / 2 + 0.95, 0.03));
    for (const px of [-1.5, 1.5]) h.add(mkCyl(0.08, 0.09, 2.75, 0xffffff, px, 1.5, dp / 2 + 1.85, 8));
    h.add(mkBox(1.25, 2.35, 0.14, roofCols[(idx + 1) % roofCols.length], 0, 1.3, dp / 2 + 0.04, 0.03));
    // windows + shutters (glow warmly at night!)
    const wMat = basic(0x94c4ec); houseWinMats.push(wMat);
    for (const wx of [-w * 0.3, w * 0.3]) {
      const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.3), wMat);
      wn.position.set(wx, 2.6, dp / 2 + 0.03); h.add(wn);
      h.add(mkBox(1.62, 0.12, 0.18, 0xffffff, wx, 1.92, dp / 2 + 0.06, 0.02));
      h.add(mkBox(0.10, 1.32, 0.14, 0xffffff, wx, 2.6, dp / 2 + 0.06, 0.02));
      h.add(mkBox(0.28, 1.34, 0.08, roofCols[(idx + 2) % roofCols.length], wx - 0.88, 2.6, dp / 2 + 0.05, 0.02));
      h.add(mkBox(0.28, 1.34, 0.08, roofCols[(idx + 2) % roofCols.length], wx + 0.88, 2.6, dp / 2 + 0.05, 0.02));
    }
    // hedge bushes & wooden fence + mailbox + driveway
    for (const bx of [-w * 0.34, w * 0.34]) {
      const bsh = M(SPH(0.68, 10), 0x569648, 0); bsh.scale.set(1.5, 0.78, 0.9); bsh.position.set(bx, 0.42, dp / 2 + 0.55); h.add(bsh);
    }
    for (let fx = -w / 2; fx <= w / 2; fx += 0.9) {
      if (Math.abs(fx) < 1.2) continue;
      h.add(mkBox(0.16, 0.85, 0.1, 0xf2ede4, fx, 0.42, dp / 2 + 3.0, 0.02));
    }
    h.add(mkBox(w, 0.10, 0.08, 0xf2ede4, 0, 0.65, dp / 2 + 3.0, 0.02));
    h.add(mkBox(0.12, 1.1, 0.12, 0x6e543a, 1.8, 0.55, dp / 2 + 3.3, 0.02));
    h.add(mkBox(0.55, 0.36, 0.34, 0x3b68c8, 1.8, 1.15, dp / 2 + 3.3, 0.06));
    S_WORLD.add(h);
  };
  let hi = 0;
  for (let x = -180; x <= 180; x += 15) {
    hi++;
    makeHouse(x, -31.5, 0, hi);
    if (Math.abs(x) > 12) makeHouse(x, -4.8, PI, hi + 17);
  }

  // cute parked cars scattered along the 400m street!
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

  // detailed illustrated leafy & cherry-blossom trees (NO smooth blobs!)
  const makeTree = (x, z, s, type) => {
    const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(s);
    tr.add(mkCyl(0.20, 0.30, 2.3, 0x7a5438, 0, 1.15, 0, 10));
    const tex = type === 'pine' ? PINE_TEX : type === 'pink' ? TREE_PINK_TEX : TREE_GREEN_TEX;
    const c = cardMesh(tex, type === 'pine' ? 3.5 : 4.2, type === 'pine' ? 4.6 : 3.8, { y: type === 'pine' ? 3.1 : 3.4 });
    tr.add(c);
    S_WORLD.add(tr);
  };
  for (let x = -188; x <= 188; x += 14) {
    // offset slightly near x=0 so window sees crisp tree beside neighbor house, never blocking center!
    const tType = hash(x * 3.1) > 0.70 ? 'pink' : hash(x + 5) > 0.58 ? 'pine' : 'green';
    makeTree(x + (Math.abs(x) < 10 ? 9.5 : 6.0), -26.8, 0.92 + hash(x) * 0.32, tType);
    if (Math.abs(x + 5) > 9.5) makeTree(x + 5, -10.5, 0.88 + hash(x + 2) * 0.3, hash(x + 9) > 0.65 ? 'pine' : 'green');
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
      // warm ground light pool on sidewalk/road!
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.4), basic(0xffffff, { map: lampPoolTex, transparent: true, depthWrite: false }));
      pool.rotation.x = -PI / 2; pool.position.set(0, 0.16, lz < -18 ? 0.8 : -0.8); pool.visible = false; lp.add(pool); lampPools.push(pool);
      S_WORLD.add(lp);
    }
    if (x < 180) {
      const wire = mkCyl(0.02, 0.02, 14.0, 0x2a2d3a, x + 7, 4.32, -13.4, 4); wire.rotation.z = PI / 2; S_WORLD.add(wire);
    }
  }

  // wooden street bench positioned cleanly away from lamp poles!
  streetBench.position.set(6.4, 0.14, -12.8);
  streetBench.add(mkBox(2.9, 0.16, 0.72, 0xa86f42, 0, 0.82, 0, 0.04));
  streetBench.add(mkBox(2.9, 0.56, 0.12, 0xa86f42, 0, 1.32, -0.32, 0.04));
  for (const sx of [-1.2, 1.2]) for (const sz of [-0.26, 0.26]) streetBench.add(mkBox(0.12, 0.82, 0.12, 0x2d3244, sx, 0.41, sz, 0.02));
  S_WORLD.add(streetBench);

  // footpath to hero house + front porch right outside right-wall doorway (x = 6.9..10.5)!
  S_WORLD.add(mkBox(2.2, 0.08, 6.2, 0xd8d2c6, 0, 0.02, -9.2, 0.02));
  const porch = new THREE.Group(); porch.position.set(8.6, 0, -1.8);
  porch.add(mkBox(3.6, 0.24, 4.6, 0xc8b8a2, 0, 0.12, 0, 0.03)); // deck
  porch.add(mkBox(3.8, 0.22, 4.8, 0xb65a4c, 0, 4.45, 0, 0.04)); // roof
  porch.add(mkBox(1.1, 0.06, 1.6, 0x9e6a42, -0.7, 0.26, 0, 0.02)); // doormat
  for (const pz of [-2.0, 2.0]) {
    porch.add(mkCyl(0.10, 0.10, 4.2, 0xffffff, 1.55, 2.25, pz, 8));
  }
  porch.add(mkBox(0.10, 1.0, 4.2, 0xf2ece2, 1.55, 0.72, 0, 0.02)); // railing
  // cozy porch plants + white yard fence behind Neighbor/Grandpa!
  for (const pz of [-1.5, 1.5]) {
    porch.add(mkCyl(0.26, 0.18, 0.44, 0xc86e44, 0.7, 0.46, pz, 10));
    const lf = cardMesh(TREE_GREEN_TEX, 1.1, 1.0, { x: 0.7, y: 1.08, z: pz }); porch.add(lf);
  }
  for (let fz = -4.2; fz <= 3.2; fz += 0.9) porch.add(mkBox(0.14, 1.15, 0.12, 0xf6f2e8, 3.8, 0.58, fz, 0.02));
  porch.add(mkBox(0.10, 0.10, 7.6, 0xf6f2e8, 3.8, 0.85, -0.5, 0.02));
  S_WORLD.add(porch);
}

// ---------- COZY HERO KITCHEN (pleated curtains, patterned rug, wood grain, outlined shelf props, sun shafts!) ----------
const S_KITCHEN = new THREE.Group(); scene.add(S_KITCHEN);
const kitchenDoorPivot = new THREE.Group();
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.78 }));
  floor.rotation.x = -PI / 2; floor.position.set(0, 0.02, -1.5); floor.receiveShadow = true; S_KITCHEN.add(floor);
  // cozy concentric patterned rug under dining table!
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
  // Soft pleated tied-back orange curtains (matching theZia Ai PDF!)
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
      // tie ribbon
      g.fillStyle = '#fff4d4'; g.fillRect(side > 0 ? 14 : 62, ch * 0.54, 104, 18);
    });
    return cardMesh(tex, 1.35, 3.7, { x: side * 2.55, y: 3.92, z: -5.80 });
  };
  S_KITCHEN.add(makeCurtain(-1), makeCurtain(1));
  // diagonal golden sunlight shafts pouring through window onto the table!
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

  // crisp outlined shelf props (harmonized with theZia Ai 2D characters!)
  const shelfRowTex = (seed) => canvasTex(600, 140, (g, w, h) => {
    for (let i = 0; i < 6; i++) {
      const ix = 54 + i * 96, pick = (i + seed) % 5;
      if (pick === 0) {
        for (let p = 0; p < 3; p++) outlineShape(g, () => { g.beginPath(); g.ellipse(ix, 118 - p * 12, 34, 10, 0, 0, 2 * PI); }, p % 2 ? '#fff' : '#f4e6c6', DEF_OUT, 5);
      } else if (pick === 1) {
        outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 22, 54, 44, 72, 10); }, ['#e66a4e', '#62a866', '#f2b844'][i % 3], DEF_OUT, 6);
        outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 24, 40, 48, 18, 6); }, '#8a5c34', DEF_OUT, 5);
        g.fillStyle = '#fff9ee'; g.fillRect(ix - 14, 78, 28, 20);
      } else if (pick === 2) {
        outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 30, 62, 60, 62, 10); }, '#d94e3b', DEF_OUT, 6);
        outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 32, 50, 64, 14, 7); }, '#4a4a5e', DEF_OUT, 5);
      } else if (pick === 3) {
        outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 20, 74, 38, 50, 8); }, ['#4c9be8', '#f4d24c', '#90d0b8'][i % 3], DEF_OUT, 6);
        g.strokeStyle = DEF_OUT; g.lineWidth = 6; g.beginPath(); g.arc(ix + 20, 98, 12, -PI / 2, PI / 2); g.stroke();
      } else {
        outlineShape(g, () => { g.beginPath(); g.roundRect(ix - 24, 38, 48, 86, 6); }, ['#f29e4c', '#5c84d0', '#88b86a'][i % 3], DEF_OUT, 6);
        g.fillStyle = '#fff5dc'; g.fillRect(ix - 16, 62, 32, 24);
      }
    }
  });
  [[-4.7, 3.3, 1], [-4.7, 4.45, 2], [4.7, 3.3, 3], [4.7, 4.45, 4]].forEach(([sx, sy, sd]) => {
    S_KITCHEN.add(mkBox(3.4, 0.14, 0.62, 0xc28e5c, sx, sy, -5.75, 0.03));
    S_KITCHEN.add(cardMesh(shelfRowTex(sd), 3.3, 0.78, { x: sx, y: sy + 0.44, z: -5.68 }));
  });

  // wood-grain dining table + woven placemats + slatted chairs!
  const tb = new THREE.Group(); tb.position.set(0, 0, -1.2);
  tb.add(mkBox(4.8, 0.22, 2.3, 0xffffff, 0, 1.24, 0, 0.06, new THREE.MeshStandardMaterial({ map: woodTableTex, roughness: 0.72 })));
  for (const px of [-1.2, 0.8]) {
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), basic(0xfff4da));
    pm.rotation.x = -PI / 2; pm.position.set(px, 1.36, 0.22); tb.add(pm);
  }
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

  // leafy outlined potted plants
  const addPlant = (x, y, z, s = 1) => {
    const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s);
    p.add(mkCyl(0.24, 0.17, 0.38, 0xc86e44, 0, 0.19, 0, 10));
    p.add(cardMesh(TREE_GREEN_TEX, 1.05, 0.95, { y: 0.72 }));
    S_KITCHEN.add(p);
  };
  addPlant(-2.2, 2.62, -6.02, 0.66); addPlant(2.2, 2.62, -6.02, 0.60);
  addPlant(-5.9, 0.02, -3.5, 1.45); addPlant(5.6, 0.02, -4.4, 1.30);
  addPlant(-5.8, 1.63, -5.1, 0.72); addPlant(5.2, 1.63, -5.1, 0.78);

  const frame1 = sign('HOME', 1.4, 1.0, '#fff9ee', '#4e7c58', 150); frame1.position.set(-4.7, 5.7, -6.04); S_KITCHEN.add(frame1);
  const frame2 = sign('EAT GOOD', 1.6, 0.9, '#fff9ee', '#c8603c', 125); frame2.position.set(4.7, 5.7, -6.04); S_KITCHEN.add(frame2);

  // crisp table clutter positioned cleanly clear of Boy!
  S_KITCHEN.add(mkCyl(0.45, 0.28, 0.22, 0xe8b86a, 1.78, 1.46, -1.35, 14));
  for (const [fx, fz, fc] of [[1.65, -1.3, 0xe64a3b], [1.89, -1.32, 0xf2942c], [1.77, -1.44, 0xf6c94c]]) {
    const fr = M(SPH(0.14, 10), fc, 0); fr.position.set(fx, 1.62, fz); S_KITCHEN.add(fr);
  }
  S_KITCHEN.add(mkBox(0.44, 0.68, 0.22, 0xf2bc44, -2.02, 1.69, -1.35, 0.03));
  S_KITCHEN.add(mkBox(0.26, 0.52, 0.26, 0xf4f8ff, -1.62, 1.61, -1.42, 0.03));
  S_KITCHEN.add(mkBox(0.9, 0.52, 0.58, 0xf2d8ae, 3.2, 1.88, -5.18, 0.08));
  S_KITCHEN.add(mkCyl(0.26, 0.30, 0.36, 0xd84c3e, -3.5, 1.81, -5.18, 12));
  // front door
  kitchenDoorPivot.position.set(6.78, 0, -2.85);
  const dLeaf = mkBox(0.16, 4.28, 2.12, 0xa86c3e, 0, 2.14, 1.06, 0.04); kitchenDoorPivot.add(dLeaf);
  const dKnob = M(SPH(0.09, 10), 0xe6be54, 0); dKnob.position.set(-0.14, 1.9, 1.75); kitchenDoorPivot.add(dKnob);
  S_KITCHEN.add(kitchenDoorPivot);
  // hanging utensils rack + stove front + counter jars
  const rail = mkCyl(0.03, 0.03, 2.2, 0x3b3538, -1.8, 2.55, -5.9, 8); rail.rotation.z = PI / 2; S_KITCHEN.add(rail);
  for (let i = 0; i < 4; i++) S_KITCHEN.add(mkBox(0.08, 0.45, 0.06, 0x8a6440, -2.5 + i * 0.46, 2.25, -5.9, 0.02));
  for (let i = 0; i < 8; i++) S_KITCHEN.add(mkCyl(0.10, 0.10, 0.28 + hash(i) * 0.16, [0xfff2d2, 0xe8b468, 0xd85c48, 0x76b876][i % 4], 0.4 + i * 0.34, 1.78, -5.45, 8));
  S_KITCHEN.add(mkBox(2.0, 1.5, 0.1, 0xdfe4ee, -3.5, 0.76, -4.64, 0.03));
  S_KITCHEN.add(mkBox(1.5, 0.85, 0.12, 0x2e3444, -3.5, 0.78, -4.62, 0.03));
}

// ---------- EXACT theZia Ai CAST ----------
const BOY = human({ name: 'boy', skin: 0xffffff, shirt: 0xe64438, zipper: true, pants: 0x3b4868, shoe: 0x313a58, hairStyle: 'bald', scarf: 0x4ca6ef, small: true });
const GRANDPA = human({ name: 'grandpa', skin: 0xffffff, shirt: 0xf4ecd6, vest: 0x5a8c60, pants: 0x4c4854, shoe: 0x3a3234, hair: 0xe2e4ec, hairStyle: 'grandpa', beard: 0xf4f4f8, scarf: 0x4ca6ef, faceDef: { brow: 'grandpa', eyes: 'normal', mouth: 'flat', my: 158 } });
const NEIGHBOR = human({ name: 'neighbor', skin: 0xffffff, shirt: 0x7e5cb8, pants: 0x4a4864, shoe: 0x34324c, hairStyle: 'headscarf', scarfCol: 0x2a8f7a });
const HERO_CAST = [BOY, GRANDPA, NEIGHBOR];
HERO_CAST.forEach(a => scene.add(a.root));

// ---------- CRISP FLAT-2D OUTLINED PROPS ----------
function makePuppy(wag = 0) {
  return mkCard(1.08, 0.94, 260, 230, (g, w, h) => {
    outlineShape(g, () => { g.beginPath(); g.ellipse(66, 128 - wag * 14, 28, 16, -0.6 + wag * 0.4, 0, 2 * PI); }, '#c88648', DEF_OUT, 10);
    outlineShape(g, () => { g.beginPath(); g.ellipse(130, 148, 72, 54, 0, 0, 2 * PI); }, '#d99a5c', DEF_OUT, 11);
    for (const [lx, off] of [[98, wag * 10], [162, -wag * 10]]) outlineShape(g, () => { g.beginPath(); g.roundRect(lx - 14, 174 + off, 28, 42, 14); }, '#c88648', DEF_OUT, 10);
    outlineShape(g, () => { g.beginPath(); g.ellipse(148, 88, 56, 48, 0, 0, 2 * PI); }, '#e8ab6c', DEF_OUT, 11);
    for (const [ex, rot] of [[96, 0.35], [198, -0.35]]) outlineShape(g, () => { g.beginPath(); g.ellipse(ex, 92, 20, 38, rot, 0, 2 * PI); }, '#9a5d32', DEF_OUT, 10);
    g.fillStyle = DEF_OUT;
    g.beginPath(); g.arc(132, 82, 7.5, 0, 2 * PI); g.arc(166, 82, 7.5, 0, 2 * PI); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(130, 80, 2.5, 0, 2 * PI); g.arc(164, 80, 2.5, 0, 2 * PI); g.fill();
    g.fillStyle = '#3b2420'; g.beginPath(); g.ellipse(149, 98, 9, 6.5, 0, 0, 2 * PI); g.fill();
    g.fillStyle = '#ff7da4'; g.beginPath(); g.ellipse(149, 112, 8, 9, 0, 0, 2 * PI); g.fill();
  });
}
const PUPPY = makePuppy(0); scene.add(PUPPY);

// toaster body + animated lever!
const TOASTER = new THREE.Group();
const TOASTER_BODY = mkCard(1.08, 0.88, 280, 230, (g, w, h) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(26, 46, 228, 162, [44, 44, 24, 24]); }, '#62a8d8', DEF_OUT, 12, () => {
    g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(40, 56, 42, 146);
    g.fillStyle = 'rgba(34,25,79,0.14)'; g.fillRect(0, 178, w, 40);
  });
  outlineShape(g, () => { g.beginPath(); g.roundRect(66, 42, 148, 22, 10); }, '#2e324a', DEF_OUT, 8);
  outlineShape(g, () => { g.beginPath(); g.roundRect(46, 202, 42, 18, 8); }, '#2e324a', DEF_OUT, 7);
  outlineShape(g, () => { g.beginPath(); g.roundRect(192, 202, 42, 18, 8); }, '#2e324a', DEF_OUT, 7);
});
const TOASTER_LEVER = mkCard(0.24, 0.16, 80, 54, (g) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(8, 12, 64, 30, 15); }, '#e6483b', DEF_OUT, 8);
});
TOASTER.add(TOASTER_BODY, TOASTER_LEVER); scene.add(TOASTER);

function makeToast(line1, line2 = '') {
  return mkCard(0.98, 1.00, 380, 390, (g, w, h) => {
    outlineShape(g, () => {
      g.beginPath(); g.moveTo(52, 122); g.quadraticCurveTo(26, 36, 190, 38);
      g.quadraticCurveTo(354, 36, 328, 122); g.lineTo(314, 352);
      g.quadraticCurveTo(190, 366, 66, 352); g.closePath();
    }, '#eab870', '#8c5428', 18, () => {
      g.strokeStyle = 'rgba(130,78,30,0.18)'; g.lineWidth = 22; g.strokeRect(48, 56, w - 96, h - 104);
    });
    if (line1) {
      g.fillStyle = '#4a2810'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 32px InterB, Arial Black, sans-serif';
      g.fillText(line1, w / 2, line2 ? 174 : 196);
      if (line2) g.fillText(line2, w / 2, 222);
    }
  });
}
const TOAST_TUE = makeToast('BRING TWO', 'SCARVES.');
const TOAST_WED = makeToast('TAKE THE', 'LONG WAY.');
const TOAST_BLANK = makeToast('');
[TOAST_TUE, TOAST_WED, TOAST_BLANK].forEach(t => scene.add(t));

const CEREAL = mkCard(0.96, 0.62, 260, 170, (g) => {
  outlineShape(g, () => { g.beginPath(); g.arc(130, 82, 92, 0, PI); g.closePath(); }, '#3f7ec8', DEF_OUT, 11);
  outlineShape(g, () => { g.beginPath(); g.ellipse(130, 82, 94, 34, 0, 0, 2 * PI); }, '#fff7e6', DEF_OUT, 10);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = '#f2bc44'; g.strokeStyle = DEF_OUT; g.lineWidth = 4;
    g.beginPath(); g.arc(82 + i * 14, 80 + (i % 2 ? 7 : -6), 9, 0, 2 * PI); g.fill(); g.stroke();
  }
});
scene.add(CEREAL);
const SPOON = mkCard(0.46, 0.16, 140, 50, (g) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(10, 16, 94, 16, 8); g.ellipse(106, 24, 24, 14, 0, 0, 2 * PI); }, '#d8e2ee', DEF_OUT, 7);
});
scene.add(SPOON);

const WAFFLES = mkCard(1.06, 0.72, 300, 210, (g) => {
  outlineShape(g, () => { g.beginPath(); g.ellipse(150, 146, 128, 38, 0, 0, 2 * PI); }, '#ffffff', DEF_OUT, 11);
  for (let i = 0; i < 2; i++) {
    const wy = 116 - i * 32;
    outlineShape(g, () => { g.beginPath(); g.ellipse(150, wy, 92, 30, 0, 0, 2 * PI); }, '#f0b650', DEF_OUT, 10, () => {
      g.strokeStyle = '#c88224'; g.lineWidth = 6;
      for (let x = 76; x <= 224; x += 26) { g.beginPath(); g.moveTo(x, wy - 28); g.lineTo(x, wy + 28); g.stroke(); }
    });
  }
  outlineShape(g, () => { g.beginPath(); g.roundRect(128, 56, 44, 24, 6); }, '#ffe878', DEF_OUT, 8);
});
scene.add(WAFFLES);

const SCARF_PROP = mkCard(0.68, 0.48, 220, 160, (g) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(24, 34, 172, 54, 26); }, '#4ca6ef', DEF_OUT, 10, () => {
    g.fillStyle = '#fff'; g.fillRect(62, 34, 20, 54); g.fillRect(136, 34, 20, 54);
  });
  outlineShape(g, () => { g.beginPath(); g.roundRect(116, 70, 48, 72, 20); }, '#3c8fd6', DEF_OUT, 10);
});
scene.add(SCARF_PROP);

// subtle rising steam / cold breath puff helper (2D screen-space polish!)
function drawSteam(cx, cy, t, n = 4, col = 'rgba(255,255,255,0.52)') {
  const g = octx; g.save(); g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = ((t * 0.9 + i * 0.28) % 1);
    g.globalAlpha = Math.sin(ph * PI) * 0.72;
    const x = cx + (i - (n - 1) / 2) * 22 + Math.sin(t * 4 + i) * 7;
    const y = cy - ph * 68;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 14, x, y - 28); g.stroke();
  }
  g.restore();
}
function drawColdPuff(p3, t) {
  const [x, y] = proj(p3); const ph = (t * 1.1) % 1;
  octx.save(); octx.globalAlpha = Math.sin(ph * PI) * 0.65;
  octx.fillStyle = '#eaf4ff';
  octx.beginPath(); octx.arc(x + ph * 34, y - ph * 14, 10 + ph * 14, 0, 2 * PI); octx.fill();
  octx.restore();
}

// ---------- reset & snappy 25-shot storyboard ----------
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
  // 0.00 - 5.61: Cozy kitchen wide -> toaster lever clicks down -> toast pops with steam!
  S(0.00, 2.30, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.2); put(BOY, -1.2, 0.28, -2.0, 0, 0.88);
    BOY.pose({ sit: true }); BOY.face({ eyes: 'normal', mouth: 'flat' });
    return panCam([0.4, 2.9, 5.2], [0.0, 2.55, 3.9], [0, 2.6, -6.5], [0, 2.25, -4.0], k, 42);
  }),
  S(2.30, 3.60, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.2); TOASTER_LEVER.position.set(0.46, lerp(0.06, -0.18, ease(k)), 0.02);
    return panCam([0.1, 2.3, 2.2], [0.1, 2.3, 1.7], [0.1, 2.0, -1.2], [0.1, 2.0, -1.2], k, 32);
  }),
  S(3.60, 5.61, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.2); TOASTER_LEVER.position.set(0.46, 0.06, 0.02);
    const bounce = k < 0.25 ? lerp(1.9, 2.62, k / 0.25) : k < 0.45 ? lerp(2.62, 2.50, (k - 0.25) / 0.2) : 2.52;
    put(TOAST_TUE, 0.0, bounce, -1.26);
    return { cam: panCam([0.0, 2.4, 1.85], [0.0, 2.48, 1.32], [0.0, 2.2, -1.2], [0.0, 2.42, -1.2], k, 34), ov: () => drawSteam(W / 2, H * 0.30, t, 4) };
  }),

  // 5.61 - 9.11: Deadpan eleven-year-old eating cereal (SPOON attached in bent hand!)
  S(5.61, 9.11, (k, t) => {
    put(CEREAL, 0.45, 1.56, -0.78); put(BOY, -0.15, 0.32, -1.72, 0, 0.88);
    BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'flat' });
    const eat = Math.sin(t * 4.5) * 0.14;
    BOY.pose({ sit: true, aLz: 0.45, eL: 1.05 + eat, aRz: 0.25 });
    attach(SPOON, BOY.hands[0], 0.16, 0.02, 0.02);
    return panCam([0.0, 2.5, 3.1], [0.0, 2.4, 2.35], [0.0, 2.15, -1.65], [0.0, 2.15, -1.65], k, 34);
  }),

  // 9.11 - 13.86: Tuesday toast reads "BRING TWO SCARVES."
  S(9.11, 11.40, (k, t) => {
    put(TOASTER, 0.65, 1.80, -1.1); put(TOAST_TUE, 0.65, 2.52, -1.16);
    put(BOY, -0.85, 0.32, -1.72, 0, 0.88); BOY.pose({ sit: true }); BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'arch' });
    return panCam([-0.3, 2.6, 3.6], [0.2, 2.5, 2.7], [0.0, 2.25, -1.4], [0.35, 2.35, -1.2], k, 36);
  }),
  S(11.40, 13.86, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_TUE, 0.0, 2.52, -1.16);
    return { cam: panCam([0.0, 2.5, 1.75], [0.0, 2.55, 1.28], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32), ov: () => drawSteam(W / 2, H * 0.25, t, 3) };
  }),

  // 13.86 - 16.81: White sun + bright blue sky over detailed 400m street with atmospheric haze!
  S(13.86, 16.81, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    return panCam([-14, 3.4, -16], [4, 3.8, -15], [16, 6.0, -26], [18, 6.4, -26], k, 46);
  }),

  // 16.81 - 20.25: Boy sighs & holds spare scarf cleanly in his bent right hand!
  S(16.81, 20.25, (k, t) => {
    put(BOY, 0.0, 0.32, -1.65, 0, 0.88); BOY.scarf.visible = true;
    BOY.face({ eyes: 'closed', mouth: 'flat', brow: 'sad' });
    BOY.pose({ sit: true, aRz: 0.42, eR: 0.95, aLz: 0.22 });
    attach(SCARF_PROP, BOY.hands[1], 0.0, -0.05, 0.02);
    return panCam([-0.3, 2.45, 3.2], [0.2, 2.35, 2.45], [0.0, 2.1, -1.5], [0.1, 2.1, -1.5], k, 34);
  }),

  // 20.25 - 24.72: Night on the 400m street beneath glowing street lamps + ground light pools!
  S(20.25, 24.72, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true, true);
    const bx = lerp(-9.0, 1.5, k);
    put(BOY, bx, 0.14, -12.6, 0.10, 0.84); BOY.scarf.visible = true;
    BOY.pose({ lL: Math.sin(t * 8) * 0.35, lR: -Math.sin(t * 8) * 0.35, aLz: 0.22 + Math.sin(t * 8) * 0.2, aRz: 0.22 - Math.sin(t * 8) * 0.2, eL: 0.25, eR: 0.25, y: Math.abs(Math.sin(t * 8)) * 0.04 });
    return panCam([bx - 5.2, 2.8, -18.5], [bx - 3.2, 2.5, -18.0], [bx + 3.2, 2.2, -13.5], [bx + 4.8, 2.1, -13.2], k, 42);
  }),

  // 24.72 - 27.79: Grandpa shivering seated cleanly ON bench with cold breath puffs!
  S(24.72, 27.79, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true, true);
    put(GRANDPA, 6.4, 0.26, -12.68); GRANDPA.scarf.visible = false;
    GRANDPA.face({ eyes: 'closed', mouth: 'wavy', brow: 'grandpa' });
    GRANDPA.pose({ sit: true, aLz: 0.32, eL: 1.4 + Math.sin(t * 28) * 0.06, aRz: 0.32, eR: 1.4 + Math.cos(t * 26) * 0.06, tz: Math.sin(t * 24) * 0.025 });
    return { cam: panCam([4.8, 2.4, -7.2], [5.7, 2.2, -8.4], [6.4, 1.85, -12.6], [6.4, 1.95, -12.6], k, 36), ov: () => drawColdPuff(new V3(6.6, 2.05, -12.5), t) };
  }),

  // 27.79 - 30.09: Boy hands Grandpa the spare scarf (clean hand-to-hand!)
  S(27.79, 30.09, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true, true);
    put(BOY, 4.95, 0.14, -12.3, 0, 0.84); BOY.scarf.visible = true;
    put(GRANDPA, 6.4, 0.26, -12.68); GRANDPA.scarf.visible = k > 0.50;
    BOY.face({ eyes: 'happy', mouth: 'smile' }); GRANDPA.face({ eyes: 'happy', mouth: 'smile', brow: 'grandpa' });
    BOY.pose({ aLz: 0.95, eL: 0.25, aRz: 0.2 }); GRANDPA.pose({ sit: true, aRz: 0.55, eR: 0.55 });
    if (k <= 0.50) attach(SCARF_PROP, BOY.hands[0], 0.06, 0.0, 0.03);
    return panCam([5.5, 2.3, -7.4], [5.7, 2.2, -8.2], [5.7, 1.85, -12.5], [5.7, 1.85, -12.5], k, 36);
  }),

  // 30.09 - 34.41: Wednesday toast "TAKE THE LONG WAY."
  S(30.09, 34.41, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1);
    put(TOAST_WED, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.5))), -1.16);
    return { cam: panCam([0.0, 2.5, 1.85], [0.0, 2.52, 1.28], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32), ov: () => drawSteam(W / 2, H * 0.26, t, 3) };
  }),

  // 34.41 - 37.82: Boy walks down the sunlit 400m street (clear open road view — NO poles blocking!)
  S(34.41, 37.82, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    const bx = lerp(-24, -6, k);
    put(BOY, bx, 0.14, -12.4, 0, 0.84);
    BOY.pose({ lL: Math.sin(t * 9) * 0.35, lR: -Math.sin(t * 9) * 0.35, aLz: 0.22 + Math.sin(t * 9) * 0.18, aRz: 0.22 - Math.sin(t * 9) * 0.18, y: Math.abs(Math.sin(t * 9)) * 0.04 });
    return panCam([bx + 4.8, 2.8, -19.2], [bx + 5.8, 2.5, -18.4], [bx, 1.7, -12.4], [bx + 1.5, 1.7, -12.4], k, 42);
  }),

  // 37.82 - 41.34: Boy catches running puppy safely right before the road! (clean spot — NO lamp pole!)
  S(37.82, 41.34, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    put(BOY, 6.2, 0.14, -12.2, 0, 0.84);
    if (k < 0.48) {
      const px = lerp(9.0, 6.65, k / 0.48);
      put(PUPPY, px, 0.52 + Math.abs(Math.sin(t * 16)) * 0.14, -12.1);
      PUPPY.rotation.z = Math.sin(t * 16) * 0.08;
      BOY.face({ eyes: 'wide', mouth: 'o' }); BOY.pose({ aLz: 0.85, eL: 0.35, aRz: 0.85, eR: 0.35 });
    } else {
      BOY.face({ eyes: 'happy', mouth: 'smile', blush: true });
      BOY.pose({ aLz: 0.36, eL: 1.25, aRz: 0.36, eR: 1.25 });
      attach(PUPPY, BOY.hands[0], 0.35, -0.04, 0.08);
    }
    return panCam([7.0, 2.1, -6.8], [6.4, 2.0, -7.8], [6.8, 1.3, -12.2], [6.2, 1.45, -12.2], k, 36);
  }),

  // 41.34 - 45.12: Thursday — toast pops up BLANK
  S(41.34, 45.12, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_BLANK, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.5))), -1.16);
    return { cam: panCam([0.0, 2.5, 1.85], [0.0, 2.52, 1.28], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32), ov: () => drawSteam(W / 2, H * 0.28, t, 3) };
  }),

  // 45.12 - 48.51: Boy ACTUALLY reaches out with bent arm & taps the toaster!
  S(45.12, 48.51, (k, t) => {
    put(TOASTER, 0.42, 1.80, -1.25); put(TOAST_BLANK, 0.42, 2.52, -1.31);
    put(BOY, -0.58, 0.32, -1.48, 0, 0.88);
    BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'flat' });
    const tap = Math.max(0, Math.sin(t * 10)) * 0.22;
    BOY.pose({ sit: true, aLz: 1.25 - tap, eL: 0.42, aRz: 0.20 });
    return panCam([0.0, 2.5, 3.2], [0.0, 2.4, 2.5], [0.0, 2.2, -1.3], [0.0, 2.2, -1.3], k, 34);
  }),

  // 48.51 - 51.00: Someone knocks at the wooden front door!
  S(48.51, 51.00, (k, t) => {
    kitchenDoorPivot.rotation.y = 0;
    return shakeCam(cam([2.2, 2.4, -1.2], [6.8, 2.3, -1.8], 36), 0.09 * Math.max(0, Math.sin(t * 22)), t);
  }),

  // 51.00 - 53.59: Real open doorway -> Neighbor on finished front porch cradling happy Puppy!
  S(51.00, 53.59, (k, t) => {
    kitchenDoorPivot.rotation.y = -ease(Math.min(1, k * 2.4)) * 1.45;
    put(NEIGHBOR, 7.9, 0.24, -1.8, -PI / 2);
    NEIGHBOR.face({ eyes: 'happy', mouth: 'smile', blush: true });
    NEIGHBOR.pose({ aLz: 0.35, eL: 1.15, aRz: 0.35, eR: 1.15 });
    attach(PUPPY, NEIGHBOR.hands[0], 0.35, -0.02, 0.06);
    return panCam([2.2, 2.45, -1.4], [3.3, 2.35, -1.5], [8.2, 2.0, -1.8], [8.2, 2.0, -1.8], k, 38);
  }),

  // 53.59 - 56.33: Real open doorway -> Grandpa on porch holding warm golden Waffles cleanly!
  S(53.59, 56.33, (k, t) => {
    kitchenDoorPivot.rotation.y = -1.45;
    put(GRANDPA, 7.9, 0.24, -1.8, -PI / 2); GRANDPA.scarf.visible = true;
    GRANDPA.face({ eyes: 'happy', mouth: 'grin', brow: 'grandpa', blush: true });
    GRANDPA.pose({ aLz: 0.35, eL: 1.25, aRz: 0.35, eR: 1.25 });
    attach(WAFFLES, GRANDPA.hands[0], 0.34, 0.06, 0.08);
    return { cam: panCam([2.4, 2.4, -1.4], [3.5, 2.35, -1.5], [8.2, 2.0, -1.8], [8.2, 2.0, -1.8], k, 36), ov: () => drawSteam(W * 0.50, H * 0.52, t, 3) };
  }),

  // 56.33 - 58.60: Boy breaks into a genuine warm smile
  S(56.33, 58.60, (k, t) => {
    put(BOY, 0.0, 0.32, -1.65, 0, 0.88);
    BOY.face({ eyes: 'happy', mouth: 'smile', blush: true, brow: 'up' });
    return fit(headBox(BOY), { yaw: 0.04, pitch: 0.02, zoom: 1.28 });
  }),

  // 58.60 - END: Heartwarming finale — zero poles behind anyone, seated Neighbor on bench!
  S(58.60, END, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false, true);
    put(GRANDPA, 4.1, 0.14, -12.6); GRANDPA.scarf.visible = true;
    GRANDPA.face({ eyes: 'happy', mouth: 'smile', brow: 'grandpa', blush: true });
    GRANDPA.pose({ aLz: 0.35, eL: 1.25, aRz: 0.35, eR: 1.25 });
    attach(WAFFLES, GRANDPA.hands[0], 0.34, 0.06, 0.08);
    put(BOY, 5.25, 0.14, -12.35, 0, 0.84);
    BOY.face({ eyes: 'happy', mouth: 'smile', blush: true });
    put(NEIGHBOR, 6.6, 0.26, -12.68);
    NEIGHBOR.face({ eyes: 'happy', mouth: 'smile', blush: true });
    NEIGHBOR.pose({ sit: true, aLz: 0.35, eL: 1.15, aRz: 0.35, eR: 1.15 });
    attach(PUPPY, NEIGHBOR.hands[0], 0.34, -0.02, 0.06);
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
