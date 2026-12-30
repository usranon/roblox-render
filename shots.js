// ==================== TOMORROW'S TOAST (1920x1080 theZia Ai Style) ====================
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
const mkCard = (w, h, cw, ch, draw, opts = {}) => {
  const tex = canvasTex(cw, ch, draw);
  return cardMesh(tex, w, h, opts);
};

// ---------- textures ----------
const roadTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#5a616e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    const l = 76 + hash(i) * 28;
    g.fillStyle = `rgb(${l},${l + 3},${l + 9})`;
    g.fillRect(hash(i + 3) * w, hash(i + 7) * h, 2, 2);
  }
  g.fillStyle = '#f2f4f8';
  g.fillRect(0, 12, w, 6); g.fillRect(0, h - 18, w, 6);
  for (let x = 20; x < w; x += 84) g.fillRect(x, h / 2 - 4, 42, 8);
});
roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(42, 1);

const grassTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#79b85c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = i % 2 ? '#68a64c' : '#8ac86a';
    g.fillRect(hash(i) * w, hash(i + 5) * h, 3, 6);
  }
});
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(60, 16);

const woodFloorTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c89b6e'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) {
    g.fillStyle = y % 64 ? '#c09062' : '#cf9f72'; g.fillRect(0, y, w, 30);
    g.fillStyle = '#9a6e46'; g.fillRect(0, y + 30, w, 2);
    const sx = ((y / 32) * 73) % w; g.fillRect(sx, y, 2, 30);
  }
});
woodFloorTex.wrapS = woodFloorTex.wrapT = THREE.RepeatWrapping; woodFloorTex.repeat.set(5, 4);

const stripeWallTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f8f0d2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#eedfb0';
  for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
});
stripeWallTex.wrapS = stripeWallTex.wrapT = THREE.RepeatWrapping; stripeWallTex.repeat.set(4, 2);

const backTileTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#f2ede2'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d4c9b8'; g.lineWidth = 3;
  for (let y = 0; y < h; y += 32) {
    const off = (y / 32) % 2 ? 32 : 0;
    for (let x = -32; x < w; x += 64) g.strokeRect(x + off, y, 64, 32);
  }
});
backTileTex.wrapS = backTileTex.wrapT = THREE.RepeatWrapping; backTileTex.repeat.set(4, 1.5);

// ---------- sky, white sun, clouds, moon & stars ----------
const SKY_DAY = canvasTex(16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#3684e6'); gr.addColorStop(0.36, '#7bc0fb'); gr.addColorStop(0.52, '#d6f0ff'); gr.addColorStop(1, '#eaf7ff');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const SKY_NIGHT = canvasTex(16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0f1838'); gr.addColorStop(0.40, '#1e2f60'); gr.addColorStop(0.56, '#394f86'); gr.addColorStop(1, '#26345c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const skyDayObjs = new THREE.Group(); scene.add(skyDayObjs);
const whiteSun = new THREE.Mesh(SPH(9, 28), basic(0xffffff)); whiteSun.position.set(32, 62, -165); skyDayObjs.add(whiteSun);
const sunHaloTex = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const sunHalo = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), basic(0xffffff, { map: sunHaloTex, transparent: true, depthWrite: false }));
sunHalo.position.set(32, 62, -164); skyDayObjs.add(sunHalo);
for (let i = 0; i < 14; i++) {
  const cl = new THREE.Group();
  cl.position.set(-140 + i * 24 + hash(i) * 8, 38 + hash(i + 4) * 24, -120 - hash(i + 9) * 55);
  for (let j = 0; j < 4; j++) {
    const p = new THREE.Mesh(SPH(4.5 + hash(i + j) * 3.5, 12), basic(0xffffff, { transparent: true, opacity: 0.92 }));
    p.scale.set(1.5, 0.72, 0.9); p.position.set((j - 1.5) * 4.5, (j % 2) * 1.4, 0); cl.add(p);
  }
  skyDayObjs.add(cl);
}

const skyNightObjs = new THREE.Group(); skyNightObjs.visible = false; scene.add(skyNightObjs);
const moon = new THREE.Mesh(SPH(5.2, 20), basic(0xf4f6ff)); moon.position.set(-48, 56, -155); skyNightObjs.add(moon);
{
  const sGeo = new THREE.BufferGeometry();
  const sPts = [];
  for (let i = 0; i < 160; i++) {
    const a = hash(i * 2.1) * PI, b = (hash(i * 3.7) * 0.42 + 0.08) * PI;
    sPts.push(Math.cos(a) * Math.sin(b) * 220, Math.cos(b) * 140 + 18, -Math.sin(a) * Math.sin(b) * 190);
  }
  sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPts, 3));
  skyNightObjs.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false })));
}

// Configure soft gray shadows!
sun.shadow.radius = 4;
const lampGlowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,222,135,0.95)'); gr.addColorStop(0.35, 'rgba(255,195,95,0.40)'); gr.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const lampLights = [new THREE.PointLight(0xffd27a, 0, 22, 1.5), new THREE.PointLight(0xffd27a, 0, 22, 1.5)];
lampLights[0].position.set(-4, 4.6, -13); lampLights[1].position.set(10, 4.6, -13);
scene.add(lampLights[0], lampLights[1]);

const lampBulbs = [], lampHalos = [], houseWinMats = [];
function setTimeOfDay(isNight) {
  sky.material.map = isNight ? SKY_NIGHT : SKY_DAY; sky.material.needsUpdate = true;
  skyDayObjs.visible = !isNight; skyNightObjs.visible = isNight;
  if (!isNight) {
    hemi.color.set(0xeef6ff); hemi.groundColor.set(0x969ca8); hemi.intensity = 1.25;
    sun.color.set(0xffffff); sun.intensity = 2.3; sun.position.set(22, 34, 24);
    renderer.toneMappingExposure = 1.12;
    lampLights.forEach(l => l.intensity = 0);
    lampBulbs.forEach(b => b.material.color.set(0xdfe8f0));
    lampHalos.forEach(h => h.visible = false);
    houseWinMats.forEach(m => m.color.set(0x94c4ec));
  } else {
    hemi.color.set(0x88a4e0); hemi.groundColor.set(0x3a405c); hemi.intensity = 1.05;
    sun.color.set(0xc8daf8); sun.intensity = 0.85; sun.position.set(-20, 26, 18);
    renderer.toneMappingExposure = 1.18;
    lampLights.forEach(l => l.intensity = 18);
    lampBulbs.forEach(b => b.material.color.set(0xffe8a0));
    lampHalos.forEach(h => h.visible = true);
    houseWinMats.forEach(m => m.color.set(0xffdc88));
  }
}

// ---------- SHARED 400-METER STREET (x = -200 to +200) ----------
const S_WORLD = new THREE.Group(); scene.add(S_WORLD);
const streetBench = new THREE.Group();
{
  // infinite-feeling grass base + 400m asphalt road + sidewalks + curbs
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(460, 140), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }));
  grass.rotation.x = -PI / 2; grass.position.set(0, -0.02, -26); grass.receiveShadow = true; S_WORLD.add(grass);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 9.0), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82 }));
  road.rotation.x = -PI / 2; road.position.set(0, 0.01, -18.5); road.receiveShadow = true; S_WORLD.add(road);

  const swMat = new THREE.MeshStandardMaterial({ color: 0xd4d2cc, roughness: 0.88 });
  for (const sz of [-12.6, -24.4]) {
    const sw = M(new THREE.BoxGeometry(400, 0.16, 2.8), 0xd4d2cc, 0, swMat);
    sw.position.set(0, 0.06, sz); sw.receiveShadow = true; S_WORLD.add(sw);
  }

  // houses lined down both sides of the 400m street (skip x around 0 on south side where our hero kitchen sits!)
  const wallCols = [0xf2e8d4, 0xd8e4ee, 0xf2d8cc, 0xdde8d4, 0xe8dff0, 0xf4e4b8];
  const roofCols = [0xb65a4c, 0x5c6e88, 0x8e6448, 0x6a7866, 0xa85e54];
  const makeHouse = (x, z, ry, idx) => {
    const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry;
    const w = 7.4 + hash(idx) * 2.2, ht = 4.6 + hash(idx + 2) * 1.4, dp = 6.2;
    h.add(mkBox(w, ht, dp, wallCols[idx % wallCols.length], 0, ht / 2, 0, 0.08));
    // pitched roof
    const rf = M(new THREE.ConeGeometry(w * 0.72, 2.8, 4), roofCols[idx % roofCols.length], 0);
    rf.rotation.y = PI / 4; rf.position.y = ht + 1.3; rf.scale.set(1.08, 1, dp / w * 1.08); h.add(rf);
    // chimney
    h.add(mkBox(0.9, 2.2, 0.9, 0xa45e52, w * 0.25, ht + 1.4, -0.8, 0.04));
    // porch + door + steps
    h.add(mkBox(2.6, 0.24, 1.8, 0xb8a898, 0, 0.12, dp / 2 + 0.8, 0.03));
    h.add(mkBox(1.25, 2.35, 0.14, roofCols[(idx + 1) % roofCols.length], 0, 1.3, dp / 2 + 0.04, 0.03));
    // windows that glow warm amber at night!
    const wMat = basic(0x94c4ec); houseWinMats.push(wMat);
    for (const wx of [-w * 0.3, w * 0.3]) {
      const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.3), wMat);
      wn.position.set(wx, 2.6, dp / 2 + 0.03); h.add(wn);
      h.add(mkBox(1.62, 0.12, 0.18, 0xffffff, wx, 1.92, dp / 2 + 0.06, 0.02));
      h.add(mkBox(0.10, 1.32, 0.14, 0xffffff, wx, 2.6, dp / 2 + 0.06, 0.02));
    }
    // little wooden fence + mailbox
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
    makeHouse(x, -31.5, 0, hi); // north side (seen directly through kitchen window!)
    if (Math.abs(x) > 10) makeHouse(x, -4.8, PI, hi + 17); // south side leaving gap for hero kitchen house!
  }

  // layered detailed trees & pines along the whole 400m street
  const makeTree = (x, z, s, isPine) => {
    const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(s);
    tr.add(mkCyl(0.24, 0.34, 2.4, 0x7a5438, 0, 1.2, 0, 10));
    if (isPine) {
      for (let i = 0; i < 3; i++) {
        const cn = M(new THREE.ConeGeometry(1.7 - i * 0.38, 2.2, 10), i % 2 ? 0x3f7c54 : 0x4b8c60, 0);
        cn.position.y = 2.8 + i * 1.15; tr.add(cn);
      }
    } else {
      const col = hash(x * 3.1) > 0.72 ? 0xecbac8 : 0x66aa52;
      tr.add(M(SPH(1.45, 14), col, 0)); tr.children[1].position.y = 3.2;
      const b1 = M(SPH(1.05, 12), shadeHex(col, 0.14), 0); b1.position.set(0.85, 3.8, 0.25); tr.add(b1);
      const b2 = M(SPH(0.95, 12), shadeHex(col, -0.10), 0); b2.position.set(-0.75, 3.6, -0.2); tr.add(b2);
    }
    S_WORLD.add(tr);
  };
  for (let x = -188; x <= 188; x += 14) {
    makeTree(x + 6, -26.8, 0.9 + hash(x) * 0.35, hash(x + 5) > 0.65);
    if (Math.abs(x + 5) > 7.5) makeTree(x + 5, -10.5, 0.85 + hash(x + 2) * 0.3, hash(x + 9) > 0.65);
  }

  // rows of glowing street lamps all down the 400m street!
  for (let x = -180; x <= 180; x += 14) {
    for (const lz of [-13.4, -23.6]) {
      const lp = new THREE.Group(); lp.position.set(x, 0, lz);
      lp.add(mkCyl(0.08, 0.13, 4.4, 0x2c3244, 0, 2.2, 0, 8));
      lp.add(mkBox(0.55, 0.10, 0.14, 0x2c3244, 0, 4.4, lz < -18 ? 0.25 : -0.25, 0.02));
      const bulb = new THREE.Mesh(SPH(0.28, 12), basic(0xdfe8f0));
      bulb.position.set(0, 4.35, lz < -18 ? 0.48 : -0.48); lp.add(bulb); lampBulbs.push(bulb);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), basic(0xffffff, { map: lampGlowTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      halo.position.copy(bulb.position); halo.visible = false; lp.add(halo); lampHalos.push(halo);
      S_WORLD.add(lp);
    }
  }

  // wooden street bench (Grandpa sits here at night!)
  streetBench.position.set(2.5, 0.14, -12.8);
  streetBench.add(mkBox(2.8, 0.16, 0.72, 0xa86f42, 0, 0.82, 0, 0.04));
  streetBench.add(mkBox(2.8, 0.56, 0.12, 0xa86f42, 0, 1.32, -0.32, 0.04));
  for (const sx of [-1.15, 1.15]) for (const sz of [-0.26, 0.26]) streetBench.add(mkBox(0.12, 0.82, 0.12, 0x2d3244, sx, 0.41, sz, 0.02));
  S_WORLD.add(streetBench);

  // sidewalk footpath from hero house front door to the street
  S_WORLD.add(mkBox(2.2, 0.08, 6.2, 0xd8d2c6, 0, 0.02, -9.2, 0.02));
}

// ---------- COZY HERO KITCHEN (packed with 200+ objects! Real open window -> 400m street!) ----------
const S_KITCHEN = new THREE.Group(); scene.add(S_KITCHEN);
const kitchenDoorPivot = new THREE.Group();
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.78 }));
  floor.rotation.x = -PI / 2; floor.position.set(0, 0.02, -1.5); floor.receiveShadow = true; S_KITCHEN.add(floor);

  const wMat = new THREE.MeshStandardMaterial({ map: stripeWallTex, roughness: 0.90 });
  const tileMat = new THREE.MeshStandardMaterial({ map: backTileTex, roughness: 0.75 });
  // Back wall (z = -6.2) with REAL OPEN 5.2x3.0 window looking straight out onto the 400m street!
  const addWall = (w, h, x, y, z, mat = wMat) => { const b = M(new THREE.BoxGeometry(w, h, 0.26), 0xffffff, 0, mat); b.position.set(x, y, z); S_KITCHEN.add(b); };
  addWall(4.4, 7.6, -4.8, 3.8, -6.2); // left of window
  addWall(4.4, 7.6, 4.8, 3.8, -6.2);  // right of window
  addWall(5.2, 2.5, 0, 1.25, -6.2);   // below window
  addWall(5.2, 2.1, 0, 6.55, -6.2);   // above window
  // Window frame, mullions, sill & sheer + golden-orange draped curtains!
  S_KITCHEN.add(mkBox(5.6, 0.22, 0.42, 0xffffff, 0, 2.52, -6.12, 0.04));
  S_KITCHEN.add(mkBox(5.6, 0.22, 0.36, 0xffffff, 0, 5.52, -6.12, 0.04));
  S_KITCHEN.add(mkBox(0.20, 3.1, 0.36, 0xffffff, -2.6, 4.02, -6.12, 0.03));
  S_KITCHEN.add(mkBox(0.20, 3.1, 0.36, 0xffffff, 2.6, 4.02, -6.12, 0.03));
  S_KITCHEN.add(mkBox(0.08, 3.0, 0.14, 0xffffff, 0, 4.02, -6.12, 0.02));
  S_KITCHEN.add(mkBox(5.2, 0.08, 0.14, 0xffffff, 0, 4.02, -6.12, 0.02));
  // curtain rod + sheer white + warm orange drapes
  S_KITCHEN.add(mkCyl(0.05, 0.05, 6.8, 0x8a5c34, 0, 5.82, -5.85, 10));
  S_KITCHEN.children[S_KITCHEN.children.length - 1].rotation.z = PI / 2;
  for (const s of [-1, 1]) {
    const sh = M(new THREE.BoxGeometry(0.95, 3.3, 0.06), 0xfffdf6, 0, basic(0xfffdf6, { transparent: true, opacity: 0.58 }));
    sh.position.set(s * 2.05, 4.05, -5.92); S_KITCHEN.add(sh);
    S_KITCHEN.add(mkBox(0.85, 3.6, 0.16, 0xe8922c, s * 2.72, 3.95, -5.82, 0.08));
  }
  // side walls
  const lw = M(new THREE.BoxGeometry(0.26, 7.6, 10.5), 0xffffff, 0, wMat); lw.position.set(-6.9, 3.8, -1.2); S_KITCHEN.add(lw);
  const rw = M(new THREE.BoxGeometry(0.26, 7.6, 10.5), 0xffffff, 0, wMat); rw.position.set(6.9, 3.8, -1.2); S_KITCHEN.add(rw);
  // ceiling + warm hanging lamp
  S_KITCHEN.add(mkBox(14.2, 0.2, 10.5, 0xfaf2e2, 0, 7.6, -1.2, 0.02));
  S_KITCHEN.add(mkCyl(0.04, 0.04, 1.8, 0x3b3538, 0, 6.6, -1.2, 8));
  S_KITCHEN.add(M(new THREE.ConeGeometry(0.75, 0.52, 16), 0xf6c466, 0));
  S_KITCHEN.children[S_KITCHEN.children.length - 1].position.set(0, 5.6, -1.2);

  // Tile backsplash + teal lower cabinets + drawers + brass knobs + sink
  const bs = M(new THREE.BoxGeometry(12.8, 1.35, 0.10), 0xffffff, 0, tileMat); bs.position.set(0, 2.15, -6.02); S_KITCHEN.add(bs);
  S_KITCHEN.add(mkBox(12.8, 1.5, 1.35, 0x72b6a4, 0, 0.76, -5.35, 0.05)); // teal base cabinets
  S_KITCHEN.add(mkBox(13.0, 0.14, 1.52, 0xf2e4cc, 0, 1.56, -5.32, 0.03)); // cream countertop
  for (let i = -5; i <= 5; i++) {
    const cx = i * 1.1;
    S_KITCHEN.add(mkBox(0.95, 0.88, 0.08, 0x5ea290, cx, 0.58, -4.65, 0.03));
    S_KITCHEN.add(mkBox(0.95, 0.34, 0.08, 0x5ea290, cx, 1.24, -4.65, 0.03));
    S_KITCHEN.add(M(SPH(0.045, 8), 0xe6be54, 0)); S_KITCHEN.children[S_KITCHEN.children.length - 1].position.set(cx, 1.24, -4.58);
    S_KITCHEN.add(M(SPH(0.045, 8), 0xe6be54, 0)); S_KITCHEN.children[S_KITCHEN.children.length - 1].position.set(cx + 0.32, 0.82, -4.58);
  }
  // faucet & sink
  S_KITCHEN.add(mkBox(1.5, 0.08, 0.9, 0xb8c4d0, -1.8, 1.63, -5.25, 0.02));
  S_KITCHEN.add(mkCyl(0.05, 0.06, 0.45, 0xd8e0ea, -1.8, 1.85, -5.65, 8));

  // HUNDREDS OF COZY HOUSE OBJECTS: floating shelves packed with plates, bowls, jars, bottles, pots, mugs!
  for (const [sx, sy, sw] of [[-4.7, 3.3, 3.2], [-4.7, 4.45, 3.2], [4.7, 3.3, 3.2], [4.7, 4.45, 3.2]]) {
    S_KITCHEN.add(mkBox(sw, 0.14, 0.62, 0xc28e5c, sx, sy, -5.75, 0.03));
    for (let i = 0; i < 6; i++) {
      const ix = sx - sw / 2 + 0.32 + i * 0.50;
      const pick = (i + Math.round(sy * 3)) % 5;
      if (pick === 0) { // stack of plates
        for (let p = 0; p < 3; p++) S_KITCHEN.add(mkCyl(0.18, 0.14, 0.05, p % 2 ? 0xffffff : 0xf4e4c4, ix, sy + 0.09 + p * 0.06, -5.72, 12));
      } else if (pick === 1) { // spice jar
        S_KITCHEN.add(mkCyl(0.11, 0.11, 0.28, [0xe66a4e, 0x62a866, 0xf2b844][i % 3], ix, sy + 0.21, -5.72, 10));
        S_KITCHEN.add(mkCyl(0.12, 0.12, 0.07, 0x8a5c34, ix, sy + 0.38, -5.72, 10));
      } else if (pick === 2) { // enamel pot
        S_KITCHEN.add(mkCyl(0.17, 0.16, 0.24, 0xd94e3b, ix, sy + 0.19, -5.72, 12));
        S_KITCHEN.add(mkCyl(0.18, 0.18, 0.05, 0x22194f, ix, sy + 0.33, -5.72, 12));
      } else if (pick === 3) { // coffee mugs
        S_KITCHEN.add(mkCyl(0.10, 0.09, 0.20, [0x4c9be8, 0xf4d24c, 0x90d0b8][i % 3], ix, sy + 0.17, -5.72, 10));
      } else { // pantry box
        S_KITCHEN.add(mkBox(0.26, 0.34, 0.18, [0xf29e4c, 0x5c84d0, 0x88b86a][i % 3], ix, sy + 0.24, -5.72, 0.03));
      }
    }
  }
  // Potted leafy plants on windowsill, counter & corners!
  const addPlant = (x, y, z, s = 1) => {
    const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s);
    p.add(mkCyl(0.24, 0.17, 0.38, 0xc86e44, 0, 0.19, 0, 10));
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 2 * PI;
      const lf = M(SPH(0.19, 10), i % 2 ? 0x4ca252 : 0x66be5e, 0);
      lf.scale.set(0.7, 1.35, 0.5); lf.position.set(Math.cos(a) * 0.16, 0.52 + hash(i) * 0.16, Math.sin(a) * 0.16);
      lf.rotation.z = Math.cos(a) * 0.45; p.add(lf);
    }
    S_KITCHEN.add(p);
  };
  addPlant(-2.2, 2.62, -6.02, 0.72); addPlant(2.2, 2.62, -6.02, 0.65);
  addPlant(-5.9, 0.02, -3.5, 1.55); addPlant(5.6, 0.02, -3.2, 1.35);
  addPlant(-5.8, 1.63, -5.1, 0.8); addPlant(5.2, 1.63, -5.1, 0.85);
  // Framed art + clock on walls
  const frame1 = sign('HOME', 1.4, 1.0, '#fff9ee', '#4e7c58', 150); frame1.position.set(-4.7, 5.7, -6.04); S_KITCHEN.add(frame1);
  const frame2 = sign('EAT GOOD', 1.6, 0.9, '#fff9ee', '#c8603c', 125); frame2.position.set(4.7, 5.7, -6.04); S_KITCHEN.add(frame2);
  // Solid wood dining table + slatted chairs
  const tb = new THREE.Group(); tb.position.set(0, 0, -1.2);
  tb.add(mkBox(4.8, 0.22, 2.3, 0xd49656, 0, 1.24, 0, 0.06));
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
  // Table & counter everyday objects (fruit bowl, cereal box, milk, kettle, breadbox, utensils)
  S_KITCHEN.add(mkCyl(0.45, 0.28, 0.22, 0xe8b86a, 1.55, 1.46, -1.35, 14));
  for (const [fx, fz, fc] of [[1.42, -1.3, 0xe64a3b], [1.66, -1.32, 0xf2942c], [1.54, -1.44, 0xf6c94c]]) {
    const fr = M(SPH(0.14, 10), fc, 0); fr.position.set(fx, 1.62, fz); S_KITCHEN.add(fr);
  }
  S_KITCHEN.add(mkBox(0.46, 0.72, 0.24, 0xf2bc44, -1.55, 1.71, -1.35, 0.03)); // cereal box
  S_KITCHEN.add(mkBox(0.28, 0.56, 0.28, 0xf4f8ff, -1.1, 1.63, -1.45, 0.03)); // milk carton
  S_KITCHEN.add(mkBox(0.9, 0.52, 0.58, 0xf2d8ae, 3.2, 1.88, -5.18, 0.08)); // breadbox
  // Red stove kettle on counter
  S_KITCHEN.add(mkCyl(0.26, 0.30, 0.36, 0xd84c3e, -3.5, 1.81, -5.18, 12));
  // Real wooden front door on right wall (swings open!)
  S_KITCHEN.add(mkBox(0.32, 4.4, 2.2, 0x22194f, 6.82, 2.2, -1.8, 0.02));
  kitchenDoorPivot.position.set(6.72, 0, -2.85);
  const dLeaf = mkBox(0.18, 4.2, 2.1, 0xa86c3e, 0, 2.1, 1.05, 0.04); kitchenDoorPivot.add(dLeaf);
  const dWin = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1.0), basic(0xb4dcff)); dWin.position.set(-0.1, 2.8, 1.05); kitchenDoorPivot.add(dWin);
  const dKnob = M(SPH(0.09, 10), 0xe6be54, 0); dKnob.position.set(-0.14, 1.9, 1.75); kitchenDoorPivot.add(dKnob);
  S_KITCHEN.add(kitchenDoorPivot);
  // hanging pot/utensil rail
  S_KITCHEN.add(mkCyl(0.03, 0.03, 2.2, 0x3b3538, -1.8, 2.55, -5.9, 8));
  S_KITCHEN.children[S_KITCHEN.children.length - 1].rotation.z = PI / 2;
  for (let i = 0; i < 4; i++) S_KITCHEN.add(mkBox(0.08, 0.45, 0.06, 0x8a6440, -2.5 + i * 0.46, 2.25, -5.9, 0.02));
  // small cozy hanging vines
  for (const vx of [-5.8, 5.8]) for (let i = 0; i < 5; i++) {
    const lf = M(SPH(0.18, 8), 0x5aa650, 0); lf.position.set(vx + Math.sin(i) * 0.14, 4.2 - i * 0.3, -5.5); S_KITCHEN.add(lf);
  }
  // countertop jars row
  for (let i = 0; i < 8; i++) {
    S_KITCHEN.add(mkCyl(0.10, 0.10, 0.28 + hash(i) * 0.16, [0xfff2d2, 0xe8b468, 0xd85c48, 0x76b876][i % 4], 0.4 + i * 0.34, 1.78, -5.45, 8));
  }
  // cozy oven front
  S_KITCHEN.add(mkBox(2.0, 1.5, 0.1, 0xdfe4ee, -3.5, 0.76, -4.64, 0.03));
  S_KITCHEN.add(mkBox(1.5, 0.85, 0.12, 0x2e3444, -3.5, 0.78, -4.62, 0.03));
}

// ---------- EXACT theZia Ai CAST ----------
const BOY = human({ name: 'boy', skin: 0xffffff, shirt: 0xe64438, zipper: true, pants: 0x3b4868, shoe: 0x313a58, hairStyle: 'bald', scarf: 0x4ca6ef, small: true });
const GRANDPA = human({ name: 'grandpa', skin: 0xffffff, shirt: 0xf4ecd6, vest: 0x5a8c60, pants: 0x4c4854, shoe: 0x3a3234, hair: 0xe2e4ec, hairStyle: 'grandpa', beard: 0xf4f4f8, scarf: 0x4ca6ef, faceDef: { brow: 'grandpa', eyes: 'normal', mouth: 'flat' } });
const NEIGHBOR = human({ name: 'neighbor', skin: 0xffffff, shirt: 0x7e5cb8, pants: 0x4a4864, shoe: 0x34324c, hairStyle: 'headscarf', scarfCol: 0x2a8f7a });
const HERO_CAST = [BOY, GRANDPA, NEIGHBOR];
HERO_CAST.forEach(a => scene.add(a.root));

// ---------- CRISP FLAT-2D OUTLINED PROPS ----------
const PUPPY = mkCard(1.05, 0.92, 260, 230, (g, w, h) => {
  outlineShape(g, () => { g.beginPath(); g.ellipse(130, 148, 72, 54, 0, 0, 2 * PI); }, '#d99a5c', DEF_OUT, 11); // body
  outlineShape(g, () => { g.beginPath(); g.ellipse(66, 130, 26, 16, -0.6, 0, 2 * PI); }, '#c88648', DEF_OUT, 10); // tail
  for (const lx of [98, 162]) outlineShape(g, () => { g.beginPath(); g.roundRect(lx - 14, 174, 28, 42, 14); }, '#c88648', DEF_OUT, 10);
  outlineShape(g, () => { g.beginPath(); g.ellipse(148, 88, 56, 48, 0, 0, 2 * PI); }, '#e8ab6c', DEF_OUT, 11); // head
  for (const [ex, rot] of [[96, 0.35], [198, -0.35]]) outlineShape(g, () => { g.beginPath(); g.ellipse(ex, 92, 20, 38, rot, 0, 2 * PI); }, '#9a5d32', DEF_OUT, 10);
  g.fillStyle = DEF_OUT;
  g.beginPath(); g.arc(132, 82, 7.5, 0, 2 * PI); g.arc(166, 82, 7.5, 0, 2 * PI); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(130, 80, 2.5, 0, 2 * PI); g.arc(164, 80, 2.5, 0, 2 * PI); g.fill();
  g.fillStyle = '#3b2420'; g.beginPath(); g.ellipse(149, 98, 9, 6.5, 0, 0, 2 * PI); g.fill();
  g.fillStyle = '#ff7da4'; g.beginPath(); g.ellipse(149, 112, 8, 9, 0, 0, 2 * PI); g.fill();
});
scene.add(PUPPY);

const TOASTER = mkCard(1.08, 0.88, 280, 230, (g, w, h) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(26, 46, 228, 162, [44, 44, 24, 24]); }, '#62a8d8', DEF_OUT, 12, () => {
    g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(40, 56, 42, 146);
    g.fillStyle = 'rgba(34,25,79,0.14)'; g.fillRect(0, 178, w, 40);
  });
  outlineShape(g, () => { g.beginPath(); g.roundRect(66, 42, 148, 22, 10); }, '#2e324a', DEF_OUT, 8);
  outlineShape(g, () => { g.beginPath(); g.roundRect(226, 98, 36, 24, 12); }, '#e6483b', DEF_OUT, 9);
  outlineShape(g, () => { g.beginPath(); g.roundRect(46, 202, 42, 18, 8); }, '#2e324a', DEF_OUT, 7);
  outlineShape(g, () => { g.beginPath(); g.roundRect(192, 202, 42, 18, 8); }, '#2e324a', DEF_OUT, 7);
});
scene.add(TOASTER);

function makeToast(line1, line2 = '') {
  return mkCard(0.92, 0.96, 360, 380, (g, w, h) => {
    outlineShape(g, () => {
      g.beginPath(); g.moveTo(64, 126); g.quadraticCurveTo(36, 40, 180, 42);
      g.quadraticCurveTo(324, 40, 296, 126); g.lineTo(286, 344);
      g.quadraticCurveTo(180, 358, 74, 344); g.closePath();
    }, '#eab870', '#8c5428', 18, () => {
      g.strokeStyle = 'rgba(130,78,30,0.22)'; g.lineWidth = 24; g.strokeRect(42, 54, w - 84, h - 98);
    });
    if (line1) {
      g.fillStyle = '#4a2810'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 44px InterB, Arial Black, sans-serif';
      g.fillText(line1, w / 2, line2 ? 172 : 196);
      if (line2) g.fillText(line2, w / 2, 228);
    }
  });
}
const TOAST_TUE = makeToast('BRING TWO', 'SCARVES.');
const TOAST_WED = makeToast('TAKE THE', 'LONG WAY.');
const TOAST_BLANK = makeToast('');
[TOAST_TUE, TOAST_WED, TOAST_BLANK].forEach(t => scene.add(t));

const CEREAL = mkCard(0.96, 0.62, 260, 170, (g, w, h) => {
  outlineShape(g, () => { g.beginPath(); g.arc(130, 82, 92, 0, PI); g.closePath(); }, '#3f7ec8', DEF_OUT, 11);
  outlineShape(g, () => { g.beginPath(); g.ellipse(130, 82, 94, 34, 0, 0, 2 * PI); }, '#fff7e6', DEF_OUT, 10);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = '#f2bc44'; g.strokeStyle = DEF_OUT; g.lineWidth = 4;
    g.beginPath(); g.arc(82 + i * 14, 80 + (i % 2 ? 7 : -6), 9, 0, 2 * PI); g.fill(); g.stroke();
  }
  outlineShape(g, () => { g.beginPath(); g.roundRect(156, 22, 68, 16, 8); }, '#c8d2de', DEF_OUT, 7);
});
scene.add(CEREAL);

const WAFFLES = mkCard(1.06, 0.72, 300, 210, (g, w, h) => {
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

const SCARF_PROP = mkCard(0.76, 0.56, 220, 160, (g, w, h) => {
  outlineShape(g, () => { g.beginPath(); g.roundRect(24, 34, 172, 54, 26); }, '#4ca6ef', DEF_OUT, 10, () => {
    g.fillStyle = '#fff'; g.fillRect(62, 34, 20, 54); g.fillRect(136, 34, 20, 54);
  });
  outlineShape(g, () => { g.beginPath(); g.roundRect(116, 70, 48, 72, 20); }, '#3c8fd6', DEF_OUT, 10);
});
scene.add(SCARF_PROP);

// ---------- reset & shot list ----------
function hideAll() {
  reset();
  S_WORLD.visible = true; S_KITCHEN.visible = true;
  HERO_CAST.forEach(a => { a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(a.root.name === 'boy' ? 0.84 : 1); a.pose(); a.face({}); a.scarf.visible = false; });
  [PUPPY, TOASTER, TOAST_TUE, TOAST_WED, TOAST_BLANK, CEREAL, WAFFLES, SCARF_PROP].forEach(p => { p.visible = false; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); });
  kitchenDoorPivot.rotation.y = 0;
  setTimeOfDay(false);
}

const S = (t0, t1, fn) => [t0, t1, fn];
const SHOTS = [
  // 0.00 - 5.61: Establishing cozy kitchen (window shows REAL 400m street + white sun!) + toaster prints tip
  S(0.00, 2.80, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.2); put(BOY, -1.5, 0.02, -2.0, 0, 0.84);
    BOY.face({ eyes: 'normal', mouth: 'flat' });
    return panCam([0.4, 2.9, 5.2], [0.0, 2.5, 3.8], [0, 2.6, -6.5], [0, 2.2, -4.0], k, 42);
  }),
  S(2.80, 5.61, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.2); put(TOAST_TUE, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.2))), -1.26);
    return panCam([0.0, 2.35, 1.9], [0.0, 2.45, 1.25], [0.0, 2.15, -1.2], [0.0, 2.35, -1.2], k, 34);
  }),

  // 5.61 - 9.11: Deadpan eleven-year-old eating cereal
  S(5.61, 9.11, (k, t) => {
    put(CEREAL, 0.0, 1.66, -0.78); put(BOY, 0.0, 0.02, -1.65, 0, 0.84);
    BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'flat' });
    BOY.pose({ aLz: 0.25 + Math.sin(t * 5) * 0.08, aRz: 0.45 });
    return panCam([0.0, 2.5, 2.9], [0.0, 2.4, 2.15], [0.0, 2.15, -1.65], [0.0, 2.15, -1.65], k, 34);
  }),

  // 9.11 - 13.86: Tuesday toast reads "BRING TWO SCARVES."
  S(9.11, 11.40, (k, t) => {
    put(TOASTER, 0.65, 1.80, -1.1); put(TOAST_TUE, 0.65, 2.52, -1.16);
    put(BOY, -0.95, 0.02, -1.65, 0, 0.84); BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'arch' });
    return panCam([-0.4, 2.6, 3.6], [0.2, 2.5, 2.6], [0.0, 2.25, -1.4], [0.4, 2.35, -1.2], k, 36);
  }),
  S(11.40, 13.86, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_TUE, 0.0, 2.52, -1.16);
    return panCam([0.0, 2.5, 1.65], [0.0, 2.55, 1.1], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32);
  }),

  // 13.86 - 16.81: White sun + bright blue sky over 400m street!
  S(13.86, 16.81, (k, t) => {
    S_KITCHEN.visible = false;
    return panCam([-14, 3.2, -16], [4, 3.6, -15], [16, 6.2, -26], [18, 6.5, -26], k, 46);
  }),

  // 16.81 - 20.25: Boy sighs & packs both scarves
  S(16.81, 20.25, (k, t) => {
    put(BOY, 0.0, 0.02, -1.55, 0, 0.84); BOY.scarf.visible = true;
    put(SCARF_PROP, 0.45, 1.62, -1.25);
    BOY.face({ eyes: 'closed', mouth: 'flat', brow: 'sad' }); BOY.pose({ aRz: 0.72, aLz: 0.2 });
    return panCam([-0.4, 2.45, 3.0], [0.2, 2.35, 2.25], [0.0, 2.05, -1.5], [0.1, 2.05, -1.5], k, 34);
  }),

  // 20.25 - 24.72: Night on the 400m street beneath glowing street lamps!
  S(20.25, 24.72, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true);
    const bx = lerp(-8.5, 0.5, k);
    put(BOY, bx, 0.14, -12.6, PI / 2 * 0.1, 0.84); BOY.scarf.visible = true;
    BOY.pose({ lL: Math.sin(t * 8) * 0.35, lR: -Math.sin(t * 8) * 0.35, aLz: Math.sin(t * 8) * 0.25 + 0.1, aRz: -Math.sin(t * 8) * 0.25 + 0.1 });
    return panCam([bx - 5.5, 2.9, -5.2], [bx - 3.5, 2.6, -6.2], [bx + 3.0, 2.4, -14.5], [bx + 4.5, 2.2, -14.2], k, 42);
  }),

  // 24.72 - 27.79: Grandpa shivering on the bench under glowing street lamp
  S(24.72, 27.79, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true);
    put(GRANDPA, 2.5, 0.26, -12.8); GRANDPA.scarf.visible = false;
    GRANDPA.face({ eyes: 'closed', mouth: 'wavy', brow: 'grandpa' });
    GRANDPA.pose({ aLz: 0.6 + Math.sin(t * 28) * 0.06, aRz: 0.6 + Math.cos(t * 26) * 0.06, tx: 0.06, tz: Math.sin(t * 24) * 0.03 });
    return panCam([0.8, 2.4, -7.2], [1.8, 2.2, -8.4], [2.5, 1.9, -12.8], [2.5, 2.0, -12.8], k, 36);
  }),

  // 27.79 - 30.09: Boy hands Grandpa the spare scarf
  S(27.79, 30.09, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(true);
    put(BOY, 1.0, 0.14, -12.3, 0, 0.84); BOY.scarf.visible = true;
    put(GRANDPA, 2.5, 0.26, -12.8); GRANDPA.scarf.visible = k > 0.45;
    if (k <= 0.45) put(SCARF_PROP, lerp(1.3, 2.3, k / 0.45), 1.55, -12.2);
    BOY.face({ eyes: 'happy', mouth: 'smile' }); GRANDPA.face({ eyes: 'happy', mouth: 'smile', brow: 'grandpa' });
    BOY.pose({ aRz: 0.9 }); GRANDPA.pose({ aLz: 0.6 });
    return panCam([1.6, 2.3, -7.4], [1.8, 2.2, -8.2], [1.8, 1.9, -12.5], [1.8, 1.9, -12.5], k, 36);
  }),

  // 30.09 - 34.41: Wednesday toast "TAKE THE LONG WAY."
  S(30.09, 34.41, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_WED, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.5))), -1.16);
    return panCam([0.0, 2.5, 1.75], [0.0, 2.52, 1.15], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32);
  }),

  // 34.41 - 37.82: Boy walks far down the sunlit 400m street past houses & trees
  S(34.41, 37.82, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false);
    const bx = lerp(-24, -6, k);
    put(BOY, bx, 0.14, -12.6, 0, 0.84); BOY.pose({ lL: Math.sin(t * 9) * 0.35, lR: -Math.sin(t * 9) * 0.35 });
    return panCam([bx + 4.5, 3.0, -4.5], [bx + 5.5, 2.6, -5.8], [bx, 1.8, -12.6], [bx + 2.0, 1.8, -13.5], k, 42);
  }),

  // 37.82 - 41.34: Catches neighbor's puppy safely before the road!
  S(37.82, 41.34, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false);
    put(BOY, 0.0, 0.14, -12.6, 0, 0.84);
    const px = k < 0.45 ? lerp(2.8, 0.55, k / 0.45) : 0.42;
    const py = k < 0.45 ? 0.48 : 1.05;
    put(PUPPY, px, py, -12.25);
    BOY.face({ eyes: k < 0.45 ? 'wide' : 'happy', mouth: k < 0.45 ? 'o' : 'smile' });
    BOY.pose({ aLz: 0.7, aRz: 0.7 });
    return panCam([0.8, 2.1, -7.2], [0.2, 2.0, -8.2], [0.6, 1.3, -12.5], [0.2, 1.4, -12.5], k, 36);
  }),

  // 41.34 - 45.12: Thursday — toast pops up BLANK
  S(41.34, 45.12, (k, t) => {
    put(TOASTER, 0.0, 1.80, -1.1); put(TOAST_BLANK, 0.0, lerp(1.9, 2.52, ease(Math.min(1, k * 2.5))), -1.16);
    return panCam([0.0, 2.5, 1.75], [0.0, 2.52, 1.15], [0.0, 2.48, -1.16], [0.0, 2.5, -1.16], k, 32);
  }),

  // 45.12 - 48.51: Boy gently taps toaster — nothing.
  S(45.12, 48.51, (k, t) => {
    put(TOASTER, 0.6, 1.80, -1.1); put(TOAST_BLANK, 0.6, 2.52, -1.16);
    put(BOY, -0.75, 0.02, -1.55, 0, 0.84);
    BOY.face({ eyes: 'normal', mouth: 'flat', brow: 'flat' });
    BOY.pose({ aRz: 0.65 + Math.sin(t * 14) * 0.14 });
    return panCam([0.0, 2.5, 3.2], [0.0, 2.4, 2.4], [0.0, 2.2, -1.4], [-0.1, 2.2, -1.4], k, 34);
  }),

  // 48.51 - 51.00: Someone knocks at the wooden front door!
  S(48.51, 51.00, (k, t) => {
    kitchenDoorPivot.rotation.y = 0;
    return shakeCam(cam([2.2, 2.4, -1.2], [6.8, 2.3, -1.8], 36), 0.09 * Math.max(0, Math.sin(t * 22)), t);
  }),

  // 51.00 - 53.59: Neighbor stands outside with her happy puppy!
  S(51.00, 53.59, (k, t) => {
    kitchenDoorPivot.rotation.y = -ease(Math.min(1, k * 2.2)) * 1.15;
    put(NEIGHBOR, 7.6, 0.02, -1.9, -PI / 2 * 0.15);
    put(PUPPY, 7.3, 1.05, -1.45);
    NEIGHBOR.face({ eyes: 'happy', mouth: 'smile', blush: true });
    return panCam([2.4, 2.4, -1.0], [3.6, 2.3, -1.2], [7.4, 2.0, -1.8], [7.4, 2.0, -1.8], k, 36);
  }),

  // 53.59 - 56.33: Grandpa holds warm golden waffles (wearing the spare scarf!)
  S(53.59, 56.33, (k, t) => {
    kitchenDoorPivot.rotation.y = -1.15;
    put(GRANDPA, 7.5, 0.02, -1.9); GRANDPA.scarf.visible = true;
    put(WAFFLES, 7.05, 1.55, -1.55);
    GRANDPA.face({ eyes: 'happy', mouth: 'grin', brow: 'grandpa', blush: true });
    GRANDPA.pose({ aLz: 0.7, aRz: 0.7 });
    return panCam([2.8, 2.3, -0.8], [3.9, 2.25, -1.0], [7.3, 2.0, -1.8], [7.3, 2.0, -1.8], k, 34);
  }),

  // 56.33 - 58.60: Boy breaks into a genuine warm smile
  S(56.33, 58.60, (k, t) => {
    put(BOY, 0.0, 0.02, -1.55, 0, 0.84);
    BOY.face({ eyes: 'happy', mouth: 'smile', blush: true, brow: 'up' });
    return fit(headBox(BOY), { yaw: 0.04, pitch: 0.02, zoom: 1.25 });
  }),

  // 58.60 - END: Cozy warm pullback — everyone together in front of the sunlit 400m street!
  S(58.60, END, (k, t) => {
    S_KITCHEN.visible = false; setTimeOfDay(false);
    put(BOY, -0.2, 0.14, -12.6, 0, 0.84);
    put(GRANDPA, -1.65, 0.14, -12.8); GRANDPA.scarf.visible = true;
    put(NEIGHBOR, 1.4, 0.14, -12.8);
    put(PUPPY, 1.1, 1.05, -12.4);
    put(WAFFLES, -1.1, 1.55, -12.4);
    BOY.face({ eyes: 'happy', mouth: 'smile', blush: true });
    GRANDPA.face({ eyes: 'happy', mouth: 'smile', brow: 'grandpa', blush: true });
    NEIGHBOR.face({ eyes: 'happy', mouth: 'smile', blush: true });
    return panCam([0, 2.2, -6.5], [0, 3.6, -1.2], [0, 1.85, -12.8], [0, 2.8, -16.0], k, 40);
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
  const cObj = s[2](k, T);
  applyCam(cObj);
  renderer.render(scene, camera);

  // Clean 1920x1080 overlay pass (NO captions, NO SFX words!)
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, out.width, out.height);
  octx.drawImage(renderer.domElement, 0, 0, out.width, out.height);
  octx.setTransform(out.width / W, 0, 0, out.height / H, 0, 0);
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
