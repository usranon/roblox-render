// ---------- Don't Say "Bro" (28 shots, AUDIO_DUR + 1.0s) ----------
const END = AUDIO_DUR + 1.0, DUR = END;
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

function bigLabel(text, y, fill = '#ffd21f', rot = -0.05, maxPx = 74) {
  const g = octx;
  let px = maxPx;
  const setF = () => { g.font = `900 ${px}px InterB, Arial Black, sans-serif`; };
  setF();
  while (g.measureText(text).width > W - 100 && px > 28) { px -= 3; setF(); }
  impact(text, W / 2, y, px, fill, rot);
}

// ---------- extra cast (fresh characters, no mayor) ----------
const friendRig = human({ name: 'bestie', shirt: 0xe64a3b, pants: 0x2c3e50, hair: 0x1d1d26, hairStyle: 'slick', skin: 0xd49a6a });
const coachRig = human({ name: 'coach', shirt: 0x1f8f54, pants: 0x2b2f3a, hair: 0x3c2618, hairStyle: 'cap', capCol: 0x17693e, skin: 0xf1c27d });
const momRig = human({ name: 'mom', shirt: 0xe65c8a, pants: 0x304766, hair: 0x3a241a, hairStyle: 'bun', skin: 0xf1c27d });
const teachRig = human({ name: 'teacher', shirt: 0x7b52ab, pants: 0x2c3040, hair: 0x6b3a24, hairStyle: 'bun', skin: 0xf3c892 });
[friendRig, coachRig, momRig, teachRig].forEach(r => scene.add(r.root));

function makeSkyBird(col = 0x38bdf8) {
  const root = new THREE.Group();
  const body = M(SPH(0.26, 14), col, 0); body.scale.set(1, 0.85, 1.3); root.add(body);
  const bel = M(SPH(0.19, 12), 0xffffff, 0); bel.position.set(0, -0.06, 0.06); root.add(bel);
  const beak = M(new THREE.ConeGeometry(0.08, 0.22, 10), 0xffb31a, 0); beak.rotation.x = PI / 2; beak.position.set(0, 0.02, 0.35); root.add(beak);
  eyes3(root, 0.11, 0.09, 0.22, 0.06);
  const wings = [];
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.19 * s, 0.05, 0);
    const w = M(RB(0.58, 0.06, 0.26, 0.025), col, 0); w.position.set(0.27 * s, 0, 0); p.add(w);
    root.add(p); wings.push(p);
  }
  const rig = { root, wings, kind: 'bird' };
  rig.pose = (flap = 0.3) => { wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.z = flap * s; }); };
  scene.add(root); ACT.push(rig); return rig;
}
const birdA = makeSkyBird(0x38bdf8), birdB = makeSkyBird(0xf472b6), birdC = makeSkyBird(0xfacc15);

// ---------- dynamic TV canvas ----------
const tvCanvas = document.createElement('canvas'); tvCanvas.width = 512; tvCanvas.height = 300;
const tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace;
function setTV(line1, line2 = '', bg = '#1e2948', fg = '#ffd21f') {
  const g = tvCanvas.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 300);
  g.strokeStyle = '#60a5fa'; g.lineWidth = 12; g.strokeRect(10, 10, 492, 280);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = fg; g.font = '900 72px InterB, Arial Black, sans-serif';
  g.fillText(line1, 256, line2 ? 120 : 152);
  if (line2) { g.fillStyle = '#ffffff'; g.font = '900 48px InterB, Arial Black, sans-serif'; g.fillText(line2, 256, 208); }
  tvTex.needsUpdate = true;
}
setTV('FINAL BOSS', 'LEVEL 99');

// ---------- rooms & worlds ----------
const livingRoom = new THREE.Group(); scene.add(livingRoom);
const fanBlades = new THREE.Group();
const tvMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.55), basic(0xd8d8d8, { map: tvTex }));
{
  const fl = M(RB(15, 0.2, 13, 0.02), 0xc99c6d, 0); fl.position.set(0, -0.1, 0); livingRoom.add(fl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 5.8), toon(0x4b74b8)); rug.rotation.x = -PI / 2; rug.position.set(0, 0.01, 0.4); rug.receiveShadow = true; livingRoom.add(rug);
  const rugIn = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.8), toon(0x93b5e8)); rugIn.rotation.x = -PI / 2; rugIn.position.set(0, 0.015, 0.4); rugIn.receiveShadow = true; livingRoom.add(rugIn);
  const bw = M(RB(15, 7.6, 0.3, 0.02), 0xf3e8ce, 0); bw.position.set(0, 3.8, -5.4); livingRoom.add(bw);
  const lw = M(RB(0.3, 7.6, 13, 0.02), 0xe6dac0, 0); lw.position.set(-7.3, 3.8, 0); livingRoom.add(lw);
  const rw = M(RB(0.3, 7.6, 13, 0.02), 0xe6dac0, 0); rw.position.set(7.3, 3.8, 0); livingRoom.add(rw);
  const ceil = M(RB(15, 0.3, 13, 0.02), 0xfaf7ef, 0); ceil.position.set(0, 7.55, 0); livingRoom.add(ceil);
  // TV on back wall
  const tvFrame = M(RB(4.8, 2.95, 0.24, 0.06), 0x1e2028, 0); tvFrame.position.set(0, 3.1, -5.18); livingRoom.add(tvFrame);
  tvMesh.position.set(0, 3.1, -5.04); livingRoom.add(tvMesh);
  // Couch below TV
  const sf = M(RB(4.6, 0.72, 1.4, 0.14), 0x4b5563, 0); sf.position.set(0, 0.42, -3.7); livingRoom.add(sf);
  const sb = M(RB(4.6, 1.05, 0.35, 0.12), 0x374151, 0); sb.position.set(0, 1.0, -4.25); livingRoom.add(sb);
  for (const s of [-1, 1]) { const sa = M(RB(0.4, 0.95, 1.4, 0.1), 0x374151, 0); sa.position.set(2.1 * s, 0.72, -3.7); livingRoom.add(sa); }
  // Ceiling fan
  const rod = M(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 12), 0x4b5563, 0); rod.position.set(0, 7.15, -0.3); livingRoom.add(rod);
  const hub = M(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), 0xd1d5db, 0); fanBlades.add(hub);
  for (let i = 0; i < 4; i++) {
    const bl = M(RB(2.4, 0.06, 0.38, 0.02), 0x8b5a2b, 0);
    const a = i * PI / 2;
    bl.position.set(Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35);
    bl.rotation.y = -a;
    fanBlades.add(bl);
  }
  fanBlades.position.set(0, 6.82, -0.3);
  livingRoom.add(fanBlades);
}

const classroom = new THREE.Group(); scene.add(classroom);
{
  const fl = M(RB(14, 0.2, 12, 0.02), 0xc7beaa, 0); fl.position.set(0, -0.1, 0); classroom.add(fl);
  const bw = M(RB(14, 6.5, 0.3, 0.02), 0xc9e4d6, 0); bw.position.set(0, 3.25, -5.2); classroom.add(bw);
  const lw = M(RB(0.3, 6.5, 12, 0.02), 0xb8d9c8, 0); lw.position.set(-6.8, 3.25, 0); classroom.add(lw);
  const rw = M(RB(0.3, 6.5, 12, 0.02), 0xb8d9c8, 0); rw.position.set(6.8, 3.25, 0); classroom.add(rw);
  const cb = sign('NO "BRO"!', 5.2, 2.1, '#224a38', '#f8fafc', 170); cb.position.set(0, 3.3, -5.0); classroom.add(cb);
  const dsk = M(RB(2.8, 1.15, 1.2, 0.08), 0x8f5d32, 0); dsk.position.set(0, 0.58, -2.0); classroom.add(dsk);
}

const roofWorld = new THREE.Group(); scene.add(roofWorld);
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon(0x6ebd56)); grass.rotation.x = -PI / 2; grass.position.y = 0; grass.receiveShadow = true; roofWorld.add(grass);
  const body = M(RB(13, 4.6, 8.6, 0.1), 0xf3e4c3, 0); body.position.set(0, 2.3, 0); roofWorld.add(body);
  const door = M(RB(1.7, 2.8, 0.16, 0.04), 0x8b4513, 0); door.position.set(0, 1.4, 4.32); roofWorld.add(door);
  for (const sx of [-3.6, 3.6]) {
    const win = M(RB(1.8, 1.5, 0.14, 0.04), 0x7dd3fc, 0); win.position.set(sx, 2.5, 4.32); roofWorld.add(win);
  }
  const roofL = M(RB(14.6, 0.65, 6.2, 0.08), 0xc0392b, 0); roofL.position.set(0, 5.2, 2.2); roofL.rotation.x = 0.44; roofWorld.add(roofL);
  const roofR = M(RB(14.6, 0.65, 6.2, 0.08), 0xa93226, 0); roofR.position.set(0, 5.2, -2.2); roofR.rotation.x = -0.44; roofWorld.add(roofR);
  const ridge = M(RB(14.8, 0.5, 0.65, 0.06), 0x8a2c22, 0); ridge.position.set(0, 6.55, 0); roofWorld.add(ridge);
  // Dark holes where giants bust through
  for (const hx of [-1.85, 1.85]) {
    const hl = new THREE.Mesh(new THREE.CircleGeometry(1.45, 20), basic(0x181a24)); hl.rotation.x = -PI / 2 + 0.44; hl.position.set(hx, 5.6, 1.65); roofWorld.add(hl);
  }
  // Fluffy clouds
  for (const [x, y, z, s] of [[-9, 10, -10, 2.0], [9, 11, -12, 2.2], [-2, 13, -14, 2.4]]) {
    const cg = new THREE.Group();
    for (const [cx, cy, r] of [[0, 0, 1.1], [-1.0, -0.1, 0.8], [1.0, -0.1, 0.85]]) {
      const cm = M(SPH(r, 12), 0xffffff, 0); cm.castShadow = false; cm.position.set(cx, cy, 0); cg.add(cm);
    }
    cg.position.set(x, y, z); cg.scale.setScalar(s); roofWorld.add(cg);
  }
}

const cageWorld = new THREE.Group(); scene.add(cageWorld);
const cageWheel = new THREE.Group();
{
  const bedding = M(RB(14, 0.25, 12, 0.04), 0xf0cf78, 0); bedding.position.set(0, -0.12, 0); cageWorld.add(bedding);
  const wallBg = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), toon(0xdbeafe)); wallBg.position.set(0, 5.5, -5.8); cageWorld.add(wallBg);
  // Metallic cage bars
  for (let i = -6; i <= 6; i++) {
    const bar = M(new THREE.CylinderGeometry(0.08, 0.08, 9, 10), 0x9ca3af, 0);
    bar.position.set(i * 1.05, 4.5, -4.4);
    cageWorld.add(bar);
  }
  for (const hy of [2.2, 4.8, 7.2]) {
    const hb = M(RB(13.6, 0.14, 0.14, 0.03), 0x6b7280, 0);
    hb.position.set(0, hy, -4.4);
    cageWorld.add(hb);
  }
  // Hamster wheel
  const rimW = M(new THREE.TorusGeometry(2.1, 0.18, 12, 28), 0xec4899, 0); cageWheel.add(rimW);
  for (let i = 0; i < 6; i++) {
    const sp = M(RB(4.1, 0.12, 0.12, 0.02), 0xf9a8d4, 0); sp.rotation.z = i * PI / 6; cageWheel.add(sp);
  }
  cageWheel.position.set(3.2, 2.3, -3.5);
  cageWorld.add(cageWheel);
}

// ---------- custom props ----------
function makeController() {
  const g = new THREE.Group();
  const body = M(RB(0.56, 0.2, 0.34, 0.06), 0x1f2937, 0); g.add(body);
  const b1 = M(SPH(0.055, 8), 0x38bdf8, 0); b1.position.set(0.16, 0.11, 0); g.add(b1);
  const b2 = M(SPH(0.055, 8), 0xf43f5e, 0); b2.position.set(-0.16, 0.11, 0); g.add(b2);
  return prop(g);
}
const ctrlA = makeController(), ctrlB = makeController();

const roofDebris = prop(new THREE.Group());
for (let i = 0; i < 16; i++) {
  const a = i / 16 * 2 * PI;
  const r = 1.6 + hash(i) * 1.6;
  const ch = M(RB(0.5 + hash(i + 1) * 0.4, 0.18, 0.35 + hash(i + 2) * 0.3, 0.03), i % 2 ? 0xc0392b : 0xa67c52, 0);
  ch.position.set(Math.cos(a) * r, (hash(i + 5) - 0.3) * 2.4, Math.sin(a) * r * 0.7);
  ch.rotation.set(hash(i) * 4, hash(i + 3) * 4, hash(i + 7) * 4);
  roofDebris.add(ch);
}

const giantShoe = prop(new THREE.Group());
{
  const sole = M(RB(4.4, 0.45, 1.9, 0.14), 0xf8fafc, 0); sole.position.set(0, 0.22, 0); giantShoe.add(sole);
  const toe = M(RB(4.1, 1.0, 1.75, 0.25), 0xef4444, 0); toe.position.set(0.1, 0.85, 0); giantShoe.add(toe);
  const cuff = M(RB(1.9, 1.2, 1.7, 0.22), 0xef4444, 0); cuff.position.set(-1.1, 1.55, 0); giantShoe.add(cuff);
  const lace = M(RB(1.1, 0.12, 1.2, 0.03), 0xffffff, 0); lace.position.set(0.3, 1.38, 0); giantShoe.add(lace);
}

const floorRoom = new THREE.Group(); scene.add(floorRoom);
{
  const fl = M(RB(16, 0.2, 14, 0.02), 0xc99c6d, 0); fl.position.set(0, -0.1, 0); floorRoom.add(fl);
  const bw = M(RB(16, 8, 0.3, 0.02), 0xf3e8ce, 0); bw.position.set(0, 4, -5.5); floorRoom.add(bw);
  const sofaLeg = M(RB(1.4, 4.2, 1.4, 0.1), 0x374151, 0); sofaLeg.position.set(-3.2, 2.1, -2.5); floorRoom.add(sofaLeg);
  const sofaBot = M(RB(7.5, 2.8, 3.8, 0.22), 0x4b5563, 0); sofaBot.position.set(-2.6, 5.2, -3.0); floorRoom.add(sofaBot);
}

function hideCustom() {
  town.visible = true;
  acad.visible = true;
  sky.visible = true;
  banner.visible = false;
  livingRoom.visible = false;
  classroom.visible = false;
  roofWorld.visible = false;
  cageWorld.visible = false;
  floorRoom.visible = false;
}

// ---------- 28 shots timed precisely to data.js ----------
const SHOT_LIST = [
  // 1. In this town, every time you say bro, (0.00 - 1.65)
  { t0: 0.00, t1: 1.65, label: 'NO BRO', fn: (u, t, k) => {
    acad.visible = false;
    put(guy, -0.9, 0, 2.0, 0.2); guy.pose({ aLx: -0.5, aLz: 0.35 + Math.sin(t * 9) * 0.1, aRz: 0.25 }); guy.face({ mouth: 'grin', brow: 'up' });
    put(friendRig, 0.9, 0, 2.0, -0.2); friendRig.pose({ aRx: -0.5, aRz: 0.35 }); friendRig.face({ mouth: 'smile' });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(-0.12, 0.12, k), pitch: 0.12, zoom: 1.18, fov: 42 });
  }, ov: () => bigLabel('DON’T SAY "BRO"!', 152, '#ffd21f', -0.04, 66) },

  // 2. you grow one inch taller. (1.65 - 3.04)
  { t0: 1.65, t1: 3.04, label: 'GROW TALLER', fn: (u, t, k) => {
    acad.visible = false;
    const sc = lerp(1.0, 1.48, ss(0, 0.85, k));
    put(EX[1], 0.4, 0, 1.6, -0.15, sc); EX[1].pose({ aLz: 0.7, aRz: 0.7 }); EX[1].face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(guy, -1.65, 0, 2.0, 0.65); guy.pose({ hx: -0.45 }); guy.face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([EX[1], guy]), { yaw: lerp(0.28, 0.08, k), pitch: 0.08, zoom: 1.18, fov: 42 });
  }, ov: () => bigLabel('+1 INCH!', 155, '#3fe0ff', 0.05, 76) },

  // 3. So everyone talks like a robot. (3.04 - 4.70)
  { t0: 3.04, t1: 4.70, label: 'ROBOTS', fn: (u, t, k) => {
    acad.visible = false;
    const rArm = Math.floor(t * 5) % 2 ? -1.4 : -0.6;
    [EX[0], EX[2], EX[4]].forEach((r, i) => {
      put(r, (i - 1) * 1.65, 0, 1.6 - (i % 2) * 0.4, 0);
      r.pose({ aLx: rArm, aRx: -rArm - 1.8 });
      r.face({ eyes: 'half', mouth: 'flat', brow: 'flat' });
    });
    return fit(boxOf([EX[0], EX[2], EX[4]]), { yaw: lerp(-0.16, 0.16, k), pitch: 0.12, zoom: 1.18 });
  }, ov: () => bigLabel('BEEP BOOP!', 155, '#ffd21f', -0.04, 72) },

  // 4. My coach calls us players. (4.70 - 5.86)
  { t0: 4.70, t1: 5.86, label: 'COACH', fn: (u, t, k) => {
    acad.visible = false;
    put(coachRig, 0, 0, 1.8, 0); coachRig.pose({ aLx: -1.1, aLz: 0.45, aRz: 0.35 }); coachRig.face({ eyes: 'happy', mouth: 'grin' });
    put(guy, -1.6, 0, 2.2, 0.55); guy.face({ mouth: 'smile' });
    return fit(boxOf([coachRig, guy]), { yaw: lerp(-0.22, 0.1, k), pitch: 0.08, zoom: 1.2 });
  }, ov: () => bigLabel('"PLAYERS!"', 155, '#6ee06e', 0.04, 74) },

  // 5. My teacher calls us students. (5.86 - 7.20)
  { t0: 5.86, t1: 7.20, label: 'TEACHER', fn: (u, t, k) => {
    town.visible = false; classroom.visible = true;
    put(teachRig, 0, 0, -0.2, 0); teachRig.pose({ aRx: -1.1, aRz: 0.5, aLz: 0.25 }); teachRig.face({ mouth: 'smile', brow: 'up' });
    return fit(boxOf([teachRig]), { yaw: lerp(0.24, -0.08, k), pitch: 0.08, zoom: 1.32 });
  }, ov: () => bigLabel('"STUDENTS!"', 118, '#3fe0ff', -0.04, 72) },

  // 6. Yesterday, my best friend came over to beat the final video game boss. (7.20 - 9.80)
  { t0: 7.20, t1: 9.80, label: 'FINAL BOSS', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('FINAL BOSS', 'HP 9999', '#1e2948', '#ffd21f');
    put(guy, -0.95, 0, -2.1, 0.15); guy.pose({ aLx: -0.95, aRx: -0.95, tx: 0.16 }); attach(ctrlA, guy.hands[0], 0.22, 0.08, 0.24); guy.face({ brow: 'angry', mouth: 'flat' });
    put(friendRig, 0.95, 0, -2.1, -0.15); friendRig.pose({ aLx: -0.95, aRx: -0.95, tx: 0.16 }); attach(ctrlB, friendRig.hands[0], 0.22, 0.08, 0.24); friendRig.face({ brow: 'angry', mouth: 'grin' });
    return fit(ptsBox([[-2.6, 0.3, -5.2], [2.6, 4.9, -1.2]]), { yaw: lerp(-0.18, 0.14, k), pitch: 0.1, zoom: 1.12 });
  }, ov: () => bigLabel('FINAL BOSS!', 152, '#ffd21f', -0.04, 74) },

  // 7. We promised we would not say the word. (9.80 - 11.80)
  { t0: 9.80, t1: 11.80, label: 'PROMISE', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('FINAL BOSS', 'HP 9999');
    put(guy, -0.85, 0, -1.5, 0.45); guy.pose({ aLx: -1.1, aLz: 0.25 }); guy.face({ brow: 'flat', mouth: 'flat' });
    put(friendRig, 0.85, 0, -1.5, -0.45); friendRig.pose({ aRx: -1.1, aRz: 0.25 }); friendRig.face({ brow: 'flat', mouth: 'flat' });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(0.18, -0.12, k), pitch: 0.08, zoom: 1.16 });
  }, ov: () => bigLabel('PROMISE!', 152, '#3fe0ff', 0.04, 76) },

  // 8. Not even once. (11.80 - 12.94)
  { t0: 11.80, t1: 12.94, label: 'NOT ONCE', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, 0, 0, -1.2, 0); guy.face({ brow: 'angry', mouth: 'flat' });
    return fit(headBox(guy), { yaw: lerp(-0.18, 0.12, k), pitch: 0.04, zoom: 1.38 });
  }, ov: () => bigLabel('NOT ONCE!', 152, '#ff6b81', -0.04, 78) },

  // 9. Then I missed a jump. (12.94 - 13.80)
  { t0: 12.94, t1: 13.80, label: 'MISSED JUMP', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('MISS!!', 'OOF!', '#7f1d1d', '#fde047');
    put(guy, -0.9, 0, -2.0, 0.1); guy.pose({ aLz: 0.75, aRz: 0.75 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(ptsBox([[-2.5, 1.0, -5.2], [2.4, 4.9, -1.2]]), { yaw: lerp(0.16, -0.05, k), pitch: 0.08, zoom: 1.08 });
  }, ov: () => bigLabel('MISS!!', 152, '#ff4d4d', 0.05, 84) },

  // 10. He laughed and yelled, bro, you fell! (13.80 - 15.50)
  { t0: 13.80, t1: 15.50, label: 'BRO YOU FELL', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(friendRig, 0, 0, -1.2, 0.1); friendRig.pose({ aLx: -1.1, aLz: 0.35, aRz: 0.45 }); friendRig.face({ eyes: 'happy', mouth: 'laugh' });
    return fit(headBox(friendRig), { yaw: lerp(-0.2, 0.12, k), pitch: 0.04, zoom: 1.42 });
  }, ov: () => bigLabel('"BRO, YOU FELL!"', 152, '#ffd21f', -0.05, 66) },

  // 11. Boom. One inch taller. (15.50 - 16.40)
  { t0: 15.50, t1: 16.40, label: 'BOOM +1', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('FINAL BOSS', 'HP 9999');
    put(guy, -1.0, 0, -1.5, 0.25); guy.face({ eyes: 'wide', mouth: 'o' });
    put(friendRig, 0.95, 0, -1.5, -0.2, lerp(1.0, 1.24, ss(0, 0.5, k))); friendRig.pose({ aLz: 0.8, aRz: 0.8 }); friendRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(0.18, -0.06, k), pitch: 0.06, zoom: 1.18 });
  }, ov: (u) => { if (u < 0.12) flash(0.45 * (1 - u / 0.12)); bigLabel('BOOM! +1"', 152, '#3fe0ff', 0.05, 76); } },

  // 12. I fired back, bro, stop laughing! (16.40 - 18.20)
  { t0: 16.40, t1: 18.20, label: 'STOP LAUGHING', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, 0, 0, -1.2, -0.1); guy.pose({ aRx: -1.1, aRz: 0.4, aLz: 0.3 }); guy.face({ brow: 'angry', mouth: 'open' });
    return fit(headBox(guy), { yaw: lerp(0.22, -0.1, k), pitch: 0.04, zoom: 1.4 });
  }, ov: () => bigLabel('"BRO, STOP!"', 152, '#ff6b81', 0.04, 72) },

  // 13. Boom. Another inch. (18.20 - 19.38)
  { t0: 18.20, t1: 19.38, label: 'ANOTHER INCH', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('FINAL BOSS', 'HP 9999');
    put(guy, -1.0, 0, -1.5, 0.2, lerp(1.0, 1.28, ss(0, 0.5, k))); guy.pose({ aLz: 0.7, aRz: 0.7 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(friendRig, 1.0, 0, -1.5, -0.2, 1.26); friendRig.face({ eyes: 'wide', mouth: 'flat' });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(-0.2, 0.08, k), pitch: 0.06, zoom: 1.18 });
  }, ov: (u) => { if (u < 0.12) flash(0.45 * (1 - u / 0.12)); bigLabel('BOOM! +2"', 152, '#ffd21f', -0.05, 76); } },

  // 14. Then the boss hit us both at once. We totally forgot the rule. (19.38 - 21.75)
  { t0: 19.38, t1: 21.75, label: 'BOSS HIT', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('DANGER!', 'BIG HIT!', '#991b1b', '#ffffff');
    const sh = Math.sin(t * 28) * 0.08;
    put(guy, -1.05 + sh, 0, -2.0, 0.15, 1.26); guy.pose({ aLz: 0.9, aRz: 0.9, tx: -0.2 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    put(friendRig, 1.05 - sh, 0, -2.0, -0.15, 1.26); friendRig.pose({ aLz: 0.9, aRz: 0.9, tx: -0.2 }); friendRig.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(ptsBox([[-2.6, 0.4, -5.2], [2.6, 4.9, -1.0]]), { yaw: lerp(-0.14, 0.14, k), pitch: 0.08, zoom: 1.1, roll: sh * 0.7 });
  }, ov: (u) => { if (u < 0.14) flash(0.55 * (1 - u / 0.14)); speed(W / 2, H * 0.35, 32); bigLabel('BIG HIT!!', 152, '#ff4d4d', -0.05, 80); } },

  // 15. Bro, watch out! (21.75 - 22.70)
  { t0: 21.75, t1: 22.70, label: 'BRO WATCH OUT', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('DANGER!', 'WATCH OUT!', '#991b1b', '#fde047');
    put(guy, -0.6, 0, -1.6, 0.1, lerp(1.26, 1.48, k)); guy.pose({ aLx: -1.3, aLz: 0.6, aRz: 0.5 }); guy.face({ eyes: 'wide', mouth: 'open', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.24, -0.06, k), pitch: 0.06, zoom: 1.22 });
  }, ov: () => bigLabel('BRO! #1', 152, '#ffd21f', 0.05, 78) },

  // 16. Bro, heal me! (22.70 - 23.30)
  { t0: 22.70, t1: 23.30, label: 'BRO HEAL ME', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(friendRig, 0.5, 0, -1.6, -0.1, lerp(1.28, 1.56, k)); friendRig.pose({ aLx: -1.4, aRx: -1.4, aLz: 0.45, aRz: 0.45 }); friendRig.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(boxOf([friendRig]), { yaw: lerp(-0.28, 0.08, k), pitch: 0.04, zoom: 1.22 });
  }, ov: () => bigLabel('BRO! #2', 152, '#3fe0ff', -0.05, 78) },

  // 17. Bro, jump! (23.30 - 23.82)
  { t0: 23.30, t1: 23.82, label: 'BRO JUMP', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    const sc = lerp(1.5, 1.72, k);
    put(guy, -1.25, 0.35 * Math.sin(k * PI), -1.4, 0.2, sc); guy.pose({ aLz: 1.0, aRz: 1.0 }); guy.face({ eyes: 'wide', mouth: 'open' });
    put(friendRig, 1.25, 0.35 * Math.sin(k * PI), -1.4, -0.2, sc); friendRig.pose({ aLz: 1.0, aRz: 1.0 }); friendRig.face({ eyes: 'wide', mouth: 'open' });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(0.16, -0.16, k), pitch: 0.06, zoom: 1.15 });
  }, ov: () => bigLabel('BRO! #3', 152, '#ff8a30', 0.05, 78) },

  // 18. Bro, bro, bro! (23.82 - 24.68)
  { t0: 23.82, t1: 24.68, label: 'BRO BRO BRO', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    const sc = lerp(1.72, 2.25, k);
    put(guy, -1.45, 0, -1.2, 0.15, sc); guy.pose({ aLx: -2.0, aRx: -2.0 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    put(friendRig, 1.45, 0, -1.2, -0.15, sc); friendRig.pose({ aLx: -2.0, aRx: -2.0 }); friendRig.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(-0.18, 0.18, k), pitch: 0.04, zoom: 1.15, roll: Math.sin(t * 20) * 0.08 });
  }, ov: (u) => { if (u < 0.12) flash(0.5 * (1 - u / 0.12)); speed(W / 2, H * 0.35, 38); bigLabel('BRO BRO BRO!', 152, '#ff4d4d', -0.06, 68); } },

  // 19. Suddenly we shot past the ceiling fan. (24.68 - 26.50)
  { t0: 24.68, t1: 26.50, label: 'CEILING FAN', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    fanBlades.rotation.y = t * 14;
    const sc = lerp(1.9, 2.45, ss(0, 1, k));
    put(guy, -1.7, 0, -0.6, 0.12, sc); guy.pose({ aLx: -2.3, aRx: -2.3 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(friendRig, 1.7, 0, -0.6, -0.12, sc); friendRig.pose({ aLx: -2.3, aRx: -2.3 }); friendRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(ptsBox([[-3.5, 3.0, -1.5], [3.5, 7.6, 1.0]]), { yaw: lerp(0.18, -0.1, k), pitch: 0.02, zoom: 1.12 });
  }, ov: () => { speed(W / 2, H * 0.35, 28, 'rgba(255,255,255,0.45)'); bigLabel('WHOOSH!!', 152, '#3fe0ff', 0.05, 80); } },

  // 20. Our heads smashed through the roof. (26.50 - 28.00)
  { t0: 26.50, t1: 28.00, label: 'SMASH ROOF', fn: (u, t, k) => {
    town.visible = false; roofWorld.visible = true; mood('day');
    const sc = lerp(2.2, 2.8, ss(0, 0.7, k));
    put(guy, -1.85, 0.2, 1.5, 0.1, sc); guy.pose({ aLz: 0.9, aRz: 0.9 }); guy.face({ eyes: 'wide', mouth: 'open', sweat: true });
    put(friendRig, 1.85, 0.2, 1.5, -0.1, sc); friendRig.pose({ aLz: 0.9, aRz: 0.9 }); friendRig.face({ eyes: 'wide', mouth: 'open', sweat: true });
    put(roofDebris, 0, 6.4 + k * 0.8, 1.5, k * 1.4, 1.15);
    return fit(ptsBox([[-3.8, 4.4, 0], [3.8, 9.6, 3.2]]), { yaw: lerp(-0.22, 0.1, k), pitch: 0.08, zoom: 1.14, roll: Math.sin(t * 24) * 0.05 });
  }, ov: (u) => { if (u < 0.16) flash(0.7 * (1 - u / 0.16)); speed(W / 2, H * 0.35, 36); bigLabel('SMASH!!', 155, '#ffd21f', -0.06, 86); } },

  // 21. Birds stared at us in pure shock. (28.00 - 29.62)
  { t0: 28.00, t1: 29.62, label: 'BIRDS SHOCK', fn: (u, t, k) => {
    town.visible = false; roofWorld.visible = true; mood('day');
    put(guy, -1.85, 0.2, 1.5, 0.1, 2.75); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(friendRig, 1.85, 0.2, 1.5, -0.1, 2.75); friendRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(birdA, 0.0, 7.5 + Math.sin(t * 4) * 0.12, 5.2, 1.35, 1.6); birdA.pose(Math.sin(t * 14) * 0.45);
    put(birdB, 1.65, 8.85 + Math.cos(t * 4) * 0.12, 5.0, -1.35, 1.55); birdB.pose(Math.cos(t * 15) * 0.45);
    put(birdC, -1.65, 8.85 + Math.sin(t * 3) * 0.12, 5.0, 1.35, 1.55); birdC.pose(Math.sin(t * 16) * 0.45);
    return fit(ptsBox([[-3.5, 5.2, 0.8], [3.5, 9.6, 5.8]]), { yaw: lerp(0.28, -0.12, k), pitch: 0.08, zoom: 1.16 });
  }, ov: () => bigLabel('PURE SHOCK!', 152, '#3fe0ff', 0.04, 72) },

  // 22. Mom ran outside screaming at two giants stuck in the house. (29.62 - 32.40)
  { t0: 29.62, t1: 32.40, label: 'MOM SCREAMS', fn: (u, t, k) => {
    town.visible = false; roofWorld.visible = true; mood('day');
    put(guy, -1.85, 0.2, 1.5, 0.1, 2.75); guy.pose({ aLz: 0.7, aRz: 0.7 }); guy.face({ eyes: 'wide', mouth: 'wavy', sweat: true });
    put(friendRig, 1.85, 0.2, 1.5, -0.1, 2.75); friendRig.pose({ aLz: 0.7, aRz: 0.7 }); friendRig.face({ eyes: 'wide', mouth: 'wavy', sweat: true });
    put(momRig, 0, 0, 8.6, PI, 0.95); momRig.pose({ aLx: -2.2, aRx: -2.2, hx: -0.55 }); momRig.face({ eyes: 'wide', mouth: 'laugh', brow: 'angry' });
    return fit(boxOf([momRig, guy, friendRig]), { yaw: lerp(0.24, -0.06, k), pitch: 0.14, zoom: 1.14, fov: 46 });
  }, ov: () => bigLabel('GIANTS!!', 152, '#ff6b81', -0.05, 82) },

  // 23. So we had a genius idea. (32.40 - 33.52)
  { t0: 32.40, t1: 33.52, label: 'GENIUS IDEA', fn: (u, t, k) => {
    town.visible = false; roofWorld.visible = true; mood('day');
    put(guy, -1.85, 0.2, 1.5, 0.35, 2.75); guy.face({ eyes: 'happy', mouth: 'grin' });
    put(friendRig, 1.85, 0.2, 1.5, -0.35, 2.75); friendRig.face({ eyes: 'happy', mouth: 'grin' });
    return fit(ptsBox([[-3.4, 5.8, 0.5], [3.4, 9.2, 3.0]]), { yaw: lerp(-0.18, 0.12, k), pitch: 0.06, zoom: 1.16 });
  }, ov: () => bigLabel('IDEA!!', 152, '#ffd21f', 0.05, 84) },

  // 24. If bro makes us grow, maybe sir makes us shrink. (33.52 - 35.70)
  { t0: 33.52, t1: 35.70, label: 'MAYBE SIR', fn: (u, t, k) => {
    town.visible = false; roofWorld.visible = true; mood('day');
    put(guy, -1.85, 0.2, 1.5, 0.25, 2.75); guy.pose({ aLx: -1.1, aRx: -1.1, aLz: 0.3, aRz: 0.3 }); guy.face({ mouth: 'smile', brow: 'up' });
    put(friendRig, 1.85, 0.2, 1.5, -0.25, 2.75); friendRig.pose({ aLx: -1.1, aRx: -1.1, aLz: 0.3, aRz: 0.3 }); friendRig.face({ mouth: 'smile', brow: 'up' });
    return fit(ptsBox([[-3.4, 5.8, 0.5], [3.4, 9.2, 3.0]]), { yaw: lerp(0.26, -0.1, k), pitch: 0.08, zoom: 1.18 });
  }, ov: () => bigLabel('TRY "SIR"!', 152, '#3fe0ff', -0.04, 76) },

  // 25. We yelled, sorry, sir! Excuse me, sir! Nice game, sir! (35.70 - 38.30)
  { t0: 35.70, t1: 38.30, label: 'SORRY SIR', fn: (u, t, k) => {
    town.visible = false; roofWorld.visible = true; mood('day');
    const sc = lerp(2.75, 1.65, ss(0, 1, k));
    put(guy, -1.85, 1.6, 1.5, 0.1, sc); guy.pose({ aLx: -1.6, aRx: -1.6, aLz: 0.4, aRz: 0.4 }); guy.face({ eyes: 'wide', mouth: 'open' });
    put(friendRig, 1.85, 1.6, 1.5, -0.1, sc); friendRig.pose({ aLx: -1.6, aRx: -1.6, aLz: 0.4, aRz: 0.4 }); friendRig.face({ eyes: 'wide', mouth: 'open' });
    return fit(ptsBox([[-3.5, 4.4, 0.5], [3.5, 9.0, 2.8]]), { yaw: lerp(-0.2, 0.18, k), pitch: 0.12, zoom: 1.16 });
  }, ov: () => bigLabel('SORRY, SIR!', 152, '#6ee06e', 0.05, 74) },

  // 26. Sir, sir, sir! Boom! (38.30 - 39.25)
  { t0: 38.30, t1: 39.25, label: 'SIR BOOM', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; setTV('SHRINK!', 'OH NO!', '#1e2948', '#3fe0ff');
    const sc = lerp(1.15, 0.35, ss(0, 0.9, k));
    put(guy, -1.0, 0, -1.4, 0.1, sc); guy.pose({ aLz: 1.0, aRz: 1.0 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(friendRig, 1.0, 0, -1.4, -0.1, sc); friendRig.pose({ aLz: 1.0, aRz: 1.0 }); friendRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(ptsBox([[-2.2, 0, -2.5], [2.2, 3.6, -0.2]]), { yaw: lerp(0.18, -0.18, k), pitch: 0.1, zoom: 1.16 });
  }, ov: (u) => { if (u < 0.14) flash(0.65 * (1 - u / 0.14)); speed(W / 2, H * 0.4, 34); bigLabel('SIR SIR SIR!', 152, '#ffd21f', -0.06, 72); } },

  // 27. We shrunk down through the floor, smaller than the couch, smaller than a shoe. (39.25 - 41.92)
  { t0: 39.25, t1: 41.92, label: 'SO TINY', fn: (u, t, k) => {
    town.visible = false; floorRoom.visible = true;
    put(giantShoe, 1.35, 0, -0.5, -0.45, 1.0);
    put(guy, -1.45, 0, 1.1, 0.55, 0.28); guy.pose({ aLz: 0.7, aRz: 0.7, hx: -0.4 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(friendRig, -0.65, 0, 1.2, 0.35, 0.28); friendRig.pose({ aLz: 0.7, aRz: 0.7, hx: -0.4 }); friendRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(boxOf([giantShoe, guy, friendRig]), { yaw: lerp(-0.18, 0.16, k), pitch: 0.1, zoom: 1.18, fov: 44 });
  }, ov: () => bigLabel('SO TINY!', 152, '#3fe0ff', 0.04, 78) },

  // 28. Now we live inside the hamster cage, and our hamster is the boss. (41.92 - END)
  { t0: 41.92, t1: END, label: 'HAMSTER BOSS', fn: (u, t, k) => {
    town.visible = false; cageWorld.visible = true; mood('gold');
    cageWheel.rotation.z = t * 1.4;
    // Giant boss hamster towering over the tiny boys
    put(ham, 0, 0, -0.6, 0, 8.6);
    ham.pose({ hy: Math.sin(t * 2) * 0.15 });
    ham.face({ eyes: 'normal', brow: 'angry', mouth: 'grin' });
    put(guy, -1.85, 0, 1.5, 0.65, 0.48); guy.pose({ aLx: -1.8, aRx: -1.8, hx: -0.4 }); guy.face({ eyes: 'wide', mouth: 'wavy', sweat: true });
    put(friendRig, 1.85, 0, 1.5, -0.65, 0.48); friendRig.pose({ aLx: -1.8, aRx: -1.8, hx: -0.4 }); friendRig.face({ eyes: 'wide', mouth: 'wavy', sweat: true });
    return fit(boxOf([ham, guy, friendRig]), { yaw: lerp(-0.22, 0.22, k), pitch: 0.1, zoom: lerp(1.16, 1.3, k) });
  }, ov: () => bigLabel('NEW BOSS!', 152, '#ffd21f', -0.04, 80) },
];

function renderOne(t) {
  T = t;
  reset();
  hideCustom();
  const s = SHOT_LIST.find(x => t >= x.t0 && t < x.t1) || SHOT_LIST[SHOT_LIST.length - 1];
  const u = Math.max(0, t - s.t0);
  const dur = Math.max(0.001, s.t1 - s.t0);
  const k = Math.min(1, u / dur);
  const c = s.fn(u, t, k, dur);
  if (c) applyCam(c);
  renderer.render(scene, camera);
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, out.width, out.height);
  octx.drawImage(renderer.domElement, 0, 0, out.width, out.height);
  octx.setTransform(out.width / W, 0, 0, out.height / H, 0, 0);
  vignette();
  if (s.ov) s.ov(u, t, k, dur);
  caption(t);
  if (t > END - 0.15) flash(Math.min(1, (t - (END - 0.15)) / 0.15), '0,0,0');
  octx.setTransform(1, 0, 0, 1, 0, 0);
  return out.toDataURL('image/jpeg', 0.93);
}

window.DUR = DUR;
window.DURATION = DUR;
window.SHOTS = SHOT_LIST.map(s => [s.t0, s.t1]);
window.BOARD = SHOT_LIST.map(s => ({ t: +(s.t0 + (s.t1 - s.t0) * 0.5).toFixed(2), label: s.label }));
window.renderFrame = renderOne;
window.ready = false;
document.fonts.load('900 96px InterB').catch(() => {}).finally(() => { window.ready = true; });
