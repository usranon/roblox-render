// ---------- Wait-a-Sec / Freeze Town (Burmese, 27 shots, AUDIO_DUR + 1.0s) ----------
const END = AUDIO_DUR + 1.0, DUR = END;
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

// SFX / effect words only (no reaction pop-ups)
function sfxText(text, y, fill = '#3fe0ff', rot = -0.06, maxPx = 80) {
  const g = octx;
  let px = maxPx;
  const setF = () => { g.font = `900 ${px}px InterB, "Noto Sans Myanmar", Arial Black, sans-serif`; };
  setF();
  while (g.measureText(text).width > W - 100 && px > 30) { px -= 3; setF(); }
  impact(text, W / 2, y, px, fill, rot);
}

function freezeTint(alpha = 0.2) {
  octx.fillStyle = `rgba(120, 215, 255, ${alpha})`;
  octx.fillRect(0, 0, W, H);
}

// ---------- family & town cast (no mayor) ----------
const momRig = human({ name: 'mom', shirt: 0xe65c8a, pants: 0x304766, hair: 0x3a241a, hairStyle: 'bun', skin: 0xf1c27d });
const dadRig = human({ name: 'dad', shirt: 0x2e9e66, pants: 0x5c4738, hair: 0x3a2a20, hairStyle: 'slick', skin: 0xeab776 });
const broRig = human({ name: 'bro', shirt: 0xf4c430, pants: 0x355c9a, hair: 0x3c2618, hairStyle: 'messy', skin: 0xf1c27d });
const friendRig = human({ name: 'bestie', shirt: 0xe64a3b, pants: 0x2c3e50, hair: 0x1d1d26, hairStyle: 'slick', skin: 0xd49a6a });
const teachRig = human({ name: 'teacher', shirt: 0x7b52ab, pants: 0x2c3040, hair: 0x6b3a24, hairStyle: 'bun', skin: 0xf3c892 });
[momRig, dadRig, broRig, friendRig, teachRig].forEach(r => scene.add(r.root));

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
  rig.pose = (flap = 0.35) => { wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.z = flap * s; }); };
  scene.add(root); ACT.push(rig); return rig;
}
const birdA = makeSkyBird(0x38bdf8), birdB = makeSkyBird(0xf472b6), birdC = makeSkyBird(0xfacc15);

function makeCar(col = 0xef4444) {
  const g = new THREE.Group();
  const base = M(RB(2.4, 0.78, 4.4, 0.14), col, 0); base.position.y = 0.75; g.add(base);
  const top = M(RB(2.1, 0.78, 2.3, 0.14), col, 0); top.position.set(0, 1.45, -0.2); g.add(top);
  const glass = M(RB(2.16, 0.52, 2.0, 0.08), 0xbae6fd, 0); glass.position.set(0, 1.45, -0.2); g.add(glass);
  for (const sx of [-1.22, 1.22]) for (const sz of [-1.35, 1.35]) {
    const wh = M(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), 0x1f2937, 0);
    wh.rotation.z = PI / 2; wh.position.set(sx, 0.42, sz); g.add(wh);
  }
  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(SPH(0.18, 10), basic(0xfef08a)); hl.position.set(sx, 0.8, 2.2); g.add(hl);
  }
  return prop(g);
}
const carRed = makeCar(0xef4444), carBlue = makeCar(0x3b82f6);

const catCrown = prop(new THREE.Group());
{
  const band = M(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 16), 0xfacc15, 0); catCrown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 2 * PI;
    const pt = M(new THREE.ConeGeometry(0.065, 0.18, 8), 0xfacc15, 0);
    pt.position.set(Math.cos(a) * 0.18, 0.15, Math.sin(a) * 0.18); catCrown.add(pt);
    const gm = new THREE.Mesh(SPH(0.03, 8), basic(i % 2 ? 0xef4444 : 0x38bdf8));
    gm.position.set(Math.cos(a) * 0.22, 0.02, Math.sin(a) * 0.22); catCrown.add(gm);
  }
}

// ---------- TV canvas ----------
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
setTV('FINAL BOSS', 'HP 9999');

// ---------- props ----------
function makeCtrl() {
  const g = new THREE.Group();
  const bd = M(RB(0.56, 0.2, 0.34, 0.06), 0x1f2937, 0); g.add(bd);
  const b1 = M(SPH(0.055, 8), 0x38bdf8, 0); b1.position.set(0.16, 0.11, 0); g.add(b1);
  const b2 = M(SPH(0.055, 8), 0xf43f5e, 0); b2.position.set(-0.16, 0.11, 0); g.add(b2);
  return prop(g);
}
const ctrlA = makeCtrl(), ctrlB = makeCtrl();

const teaCup = prop(new THREE.Group());
{
  const cp = M(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 14), 0xf8fafc, 0); teaCup.add(cp);
  const liq = M(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 14), 0xd97706, 0); liq.position.y = 0.17; teaCup.add(liq);
}
const teaDrops = prop(new THREE.Group());
for (let i = 0; i < 6; i++) {
  const dr = M(SPH(0.08 + (i % 2) * 0.03, 10), 0xd97706, 0);
  dr.position.set(0.18 + i * 0.12, 0.28 + Math.sin(i * 0.8) * 0.24, 0.05);
  teaDrops.add(dr);
}
const riceBowl = prop(new THREE.Group());
{
  const bw = M(new THREE.CylinderGeometry(0.38, 0.22, 0.3, 16), 0xf8fafc, 0); riceBowl.add(bw);
  const rc = M(SPH(0.3, 12), 0xffffff, 0); rc.scale.set(1, 0.5, 1); rc.position.y = 0.15; riceBowl.add(rc);
}
const snackBag = prop(new THREE.Group());
{
  const bg = M(RB(0.55, 0.72, 0.26, 0.08), 0xfacc15, 0); snackBag.add(bg);
  const lb = M(RB(0.4, 0.26, 0.28, 0.03), 0xef4444, 0); lb.position.y = 0.05; snackBag.add(lb);
}
const frozenSteam = prop(new THREE.Group());
for (let i = 0; i < 8; i++) {
  const pf = M(SPH(0.2 + hash(i) * 0.18, 10), i % 2 ? 0xf8fafc : 0xe2e8f0, 0);
  pf.position.set((hash(i + 1) - 0.5) * 0.9, 0.35 + i * 0.22, (hash(i + 3) - 0.5) * 0.5);
  frozenSteam.add(pf);
}
const throne = prop(new THREE.Group());
{
  const base = M(RB(2.6, 0.65, 2.2, 0.14), 0xb91c1c, 0); base.position.y = 0.32; throne.add(base);
  const back = M(RB(2.6, 2.4, 0.45, 0.14), 0x991b1b, 0); back.position.set(0, 1.55, -0.88); throne.add(back);
  const trim = M(RB(2.8, 0.2, 0.52, 0.06), 0xfacc15, 0); trim.position.set(0, 2.75, -0.88); throne.add(trim);
  const cush = M(RB(2.0, 0.22, 1.7, 0.1), 0xfacc15, 0); cush.position.set(0, 0.72, 0.08); throne.add(cush);
}

// ---------- room & world sets ----------
const livingRoom = new THREE.Group(); scene.add(livingRoom);
const tvMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.55), basic(0xd8d8d8, { map: tvTex }));
{
  const fl = M(RB(15, 0.2, 13, 0.02), 0xc99c6d, 0); fl.position.set(0, -0.1, 0); livingRoom.add(fl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 5.8), toon(0x4b74b8)); rug.rotation.x = -PI / 2; rug.position.set(0, 0.01, 0.4); rug.receiveShadow = true; livingRoom.add(rug);
  const rugIn = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.8), toon(0x93b5e8)); rugIn.rotation.x = -PI / 2; rugIn.position.set(0, 0.015, 0.4); rugIn.receiveShadow = true; livingRoom.add(rugIn);
  const bw = M(RB(15, 7.2, 0.3, 0.02), 0xf3e8ce, 0); bw.position.set(0, 3.6, -5.4); livingRoom.add(bw);
  const lw = M(RB(0.3, 7.2, 13, 0.02), 0xe6dac0, 0); lw.position.set(-7.3, 3.6, 0); livingRoom.add(lw);
  const rw = M(RB(0.3, 7.2, 13, 0.02), 0xe6dac0, 0); rw.position.set(7.3, 3.6, 0); livingRoom.add(rw);
  const tvFrame = M(RB(4.8, 2.95, 0.24, 0.06), 0x1e2028, 0); tvFrame.position.set(0, 3.2, -5.18); livingRoom.add(tvFrame);
  tvMesh.position.set(0, 3.2, -5.04); livingRoom.add(tvMesh);
  const sf = M(RB(4.6, 0.72, 1.45, 0.14), 0x3b82f6, 0); sf.position.set(0, 0.42, -3.5); livingRoom.add(sf);
  const sb = M(RB(4.6, 1.08, 0.35, 0.12), 0x2563eb, 0); sb.position.set(0, 1.02, -4.08); livingRoom.add(sb);
  for (const s of [-1, 1]) { const sa = M(RB(0.4, 0.96, 1.45, 0.1), 0x2563eb, 0); sa.position.set(2.1 * s, 0.72, -3.5); livingRoom.add(sa); }
}

const kitchen = new THREE.Group(); scene.add(kitchen);
{
  const fl = M(RB(14, 0.2, 12, 0.02), 0xe5e7eb, 0); fl.position.set(0, -0.1, 0); kitchen.add(fl);
  const bw = M(RB(14, 6.8, 0.3, 0.02), 0xfef3c7, 0); bw.position.set(0, 3.4, -5.0); kitchen.add(bw);
  const lw = M(RB(0.3, 6.8, 12, 0.02), 0xfde68a, 0); lw.position.set(-6.8, 3.4, 0); kitchen.add(lw);
  const rw = M(RB(0.3, 6.8, 12, 0.02), 0xfde68a, 0); rw.position.set(6.8, 3.4, 0); kitchen.add(rw);
  const ctr = M(RB(5.2, 1.35, 1.6, 0.08), 0x9ca3af, 0); ctr.position.set(0, 0.68, -2.5); kitchen.add(ctr);
  const pot = M(new THREE.CylinderGeometry(0.68, 0.62, 0.65, 18), 0xef4444, 0); pot.position.set(0.3, 1.68, -2.4); kitchen.add(pot);
  const soup = M(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 18), 0xf59e0b, 0); soup.position.set(0.3, 1.98, -2.4); kitchen.add(soup);
}

const classroom = new THREE.Group(); scene.add(classroom);
{
  const fl = M(RB(14, 0.2, 12, 0.02), 0xc7beaa, 0); fl.position.set(0, -0.1, 0); classroom.add(fl);
  const bw = M(RB(14, 6.5, 0.3, 0.02), 0xc9e4d6, 0); bw.position.set(0, 3.25, -5.2); classroom.add(bw);
  const lw = M(RB(0.3, 6.5, 12, 0.02), 0xb8d9c8, 0); lw.position.set(-6.8, 3.25, 0); classroom.add(lw);
  const rw = M(RB(0.3, 6.5, 12, 0.02), 0xb8d9c8, 0); rw.position.set(6.8, 3.25, 0); classroom.add(rw);
  const cb = sign('NO WAIT!', 5.0, 2.0, '#224a38', '#f8fafc', 135); cb.position.set(0, 3.5, -5.0); classroom.add(cb);
}

const streetWorld = new THREE.Group(); scene.add(streetWorld);
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon(0x70c058)); grass.rotation.x = -PI / 2; grass.receiveShadow = true; streetWorld.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 80), toon(0x4b5563)); road.rotation.x = -PI / 2; road.position.y = 0.02; road.receiveShadow = true; streetWorld.add(road);
  for (let i = -3; i <= 3; i++) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 3.2), basic(0xfacc15));
    ln.rotation.x = -PI / 2; ln.position.set(0, 0.03, i * 6.5); streetWorld.add(ln);
  }
  const house = M(RB(7.5, 5.2, 6.5, 0.12), 0xf6e6c4, 0); house.position.set(-10.5, 2.6, -2); streetWorld.add(house);
  const rf = M(RB(8.4, 0.8, 7.4, 0.1), 0xc0392b, 0); rf.position.set(-10.5, 5.5, -2); streetWorld.add(rf);
  const house2 = M(RB(7.5, 5.8, 6.5, 0.12), 0xbae6fd, 0); house2.position.set(10.5, 2.9, -4); streetWorld.add(house2);
  const rf2 = M(RB(8.4, 0.8, 7.4, 0.1), 0x1d4ed8, 0); rf2.position.set(10.5, 6.1, -4); streetWorld.add(rf2);
}

function hideCustom() {
  town.visible = true;
  acad.visible = true;
  clock.visible = false;
  sky.visible = true;
  banner.visible = false;
  livingRoom.visible = false;
  kitchen.visible = false;
  classroom.visible = false;
  streetWorld.visible = false;
}

// ---------- 27 shots timed to Burmese data.js (51.34s + 1.0s = 52.34s) ----------
const SHOT_LIST = [
  // 1. ဒီမြို့မှာ ဘယ်သူမဆို / ခဏလေးလို့ ပြောလိုက်တိုင်း (0.00 - 2.24)
  { t0: 0.00, t1: 2.24, label: 'IN THIS TOWN', fn: (u, t, k) => {
    acad.visible = false;
    put(guy, 0, 0, 2.0, 0); guy.pose({ aLx: -0.6, aLz: 0.35 + Math.sin(t * 7) * 0.1 }); guy.face({ mouth: 'grin', brow: 'up' });
    put(EX[0], -1.6, 0, 1.4, 0.3); EX[0].face({ mouth: 'smile' });
    put(EX[2], 1.6, 0, 1.4, -0.3); EX[2].face({ mouth: 'smile' });
    return fit(boxOf([guy, EX[0], EX[2]]), { yaw: lerp(-0.14, 0.14, k), pitch: 0.12, zoom: 1.18, fov: 42 });
  } },

  // 2. တစ်မြို့လုံး ရုပ်ထုလို ရပ်သွားတယ်။ / ဘာမှ မလှုပ်နိုင်တော့ဘူး။ (2.24 - 5.01)
  { t0: 2.24, t1: 5.01, label: 'TOWN FREEZE', fn: (u, t, k) => {
    acad.visible = false;
    put(EX[0], -1.6, 0, 1.4, 0.35); EX[0].pose({ aLx: -1.4, aLz: 0.45, lL: -0.35 }); EX[0].face({ eyes: 'wide', mouth: 'o' });
    put(EX[1], 0, 0, 2.0, 0); EX[1].pose({ aRx: -1.6, aRz: 0.5, lR: -0.4 }); EX[1].face({ eyes: 'wide', mouth: 'open' });
    put(EX[2], 1.6, 0, 1.4, -0.35); EX[2].pose({ aLx: -1.2, aRx: -1.2 }); EX[2].face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([EX[0], EX[1], EX[2]]), { yaw: lerp(0.18, -0.14, k), pitch: 0.1, zoom: 1.18, fov: 42 });
  }, ov: (u) => { freezeTint(0.18); if (u < 0.14) flash(0.55 * (1 - u / 0.14), '180,235,255'); sfxText('FREEZE!', 155, '#3fe0ff', -0.05, 84); } },

  // 3. အမေက ဟင်းချက်ရင်း / ခဏလေးလို့ ပြောမိတယ်။ (5.01 - 6.78)
  { t0: 5.01, t1: 6.78, label: 'MOM COOKING', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(momRig, -0.8, 0, -1.2, 0.4); momRig.pose({ aLx: -0.9, aLz: 0.25, aRx: -0.4, aRz: 0.3 }); momRig.face({ mouth: 'open', brow: 'up' });
    return fit(ptsBox([[-1.8, 0.5, -3.2], [1.4, 3.3, -0.5]]), { yaw: lerp(-0.18, 0.12, k), pitch: 0.1, zoom: 1.18 });
  } },

  // 4. ဒန်! ဟင်းအိုးက မီးဖိုပေါ် / ဆူပွက်ပြီး ရပ်သွားတယ်။ (6.78 - 8.97)
  { t0: 6.78, t1: 8.97, label: 'POT FROZEN', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(momRig, -1.0, 0, -1.3, 0.5); momRig.pose({ aLx: -1.1, aLz: 0.35 }); momRig.face({ eyes: 'wide', mouth: 'o' });
    put(frozenSteam, 0.3, 2.0, -2.4, 0, 1.1);
    return fit(ptsBox([[-1.9, 0.8, -3.2], [1.4, 4.1, -0.8]]), { yaw: lerp(0.22, -0.08, k), pitch: 0.08, zoom: 1.18 });
  }, ov: (u) => { freezeTint(0.18); if (u < 0.12) flash(0.5 * (1 - u / 0.12), '180,235,255'); sfxText('CLANG!', 155, '#ffd21f', 0.05, 84); } },

  // 5. ဆရာမက စာသင်ရင်း / ခဏလေးလို့ အော်လိုက်တယ်။ (8.97 - 10.80)
  { t0: 8.97, t1: 10.80, label: 'TEACHER CALLS', fn: (u, t, k) => {
    town.visible = false; classroom.visible = true;
    put(teachRig, 0, 0, -1.4, 0); teachRig.pose({ aRx: -1.5, aRz: 0.35 }); teachRig.face({ mouth: 'open', brow: 'up' });
    return fit(boxOf([teachRig]), { yaw: lerp(-0.2, 0.12, k), pitch: 0.08, zoom: 1.28 });
  } },

  // 6. တစ်တန်းလုံး လက်မြှောက်ရင်း / ကျောက်ရုပ်တွေ ဖြစ်ကုန်တယ်။ (10.80 - 13.36)
  { t0: 10.80, t1: 13.36, label: 'CLASS FROZEN', fn: (u, t, k) => {
    town.visible = false; classroom.visible = true;
    put(teachRig, 0, 0, -2.2, 0); teachRig.pose({ aLx: -1.7, aRx: -1.7 }); teachRig.face({ eyes: 'wide', mouth: 'o' });
    [EX[0], EX[2], EX[4]].forEach((r, i) => {
      put(r, (i - 1) * 1.65, 0, -0.3, 0); r.pose({ aLx: -2.0, aRz: 0.3 }); r.face({ eyes: 'wide', mouth: 'o' });
    });
    return fit(boxOf([teachRig, EX[0], EX[2], EX[4]]), { yaw: lerp(0.18, -0.16, k), pitch: 0.12, zoom: 1.16, fov: 44 });
  }, ov: () => { freezeTint(0.2); sfxText('FREEZE!', 155, '#3fe0ff', -0.05, 82); } },

  // 7. အဖေက လက်ဖက်ရည် သောက်ရင်း / ခဏလေးလို့ ပြောလိုက်တော့ (13.36 - 15.65)
  { t0: 13.36, t1: 15.65, label: 'DAD TEA', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(dadRig, 0, 0, -0.8, 0.15); dadRig.pose({ aLx: -1.1, aLz: 0.2, tx: -0.1 });
    attach(teaCup, dadRig.hands[0], 0, 0.08, 0.22);
    dadRig.face({ mouth: 'open', brow: 'up' });
    return fit(boxOf([dadRig]), { yaw: lerp(-0.22, 0.1, k), pitch: 0.06, zoom: 1.24 });
  } },

  // 8. လက်ဖက်ရည်ခွက် လေထဲမှာ / တန်းလန်း ရပ်သွားတယ်။ (15.65 - 17.64)
  { t0: 15.65, t1: 17.64, label: 'TEA FROZEN', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(dadRig, -0.55, 0, -0.8, 0.35); dadRig.pose({ aLx: -1.3, aLz: 0.4, tx: -0.18 }); dadRig.face({ eyes: 'wide', mouth: 'o' });
    put(teaCup, 0.85, 2.35, -0.4, 0, 1.25); teaCup.rotation.z = -1.1;
    put(teaDrops, 1.0, 1.75, -0.4, 0, 1.15);
    return fit(boxOf([dadRig, teaCup, teaDrops]), { yaw: lerp(0.18, -0.1, k), pitch: 0.06, zoom: 1.22 });
  }, ov: (u) => { freezeTint(0.18); if (u < 0.12) flash(0.5 * (1 - u / 0.12), '180,235,255'); sfxText('ZAP!', 155, '#ffd21f', 0.06, 86); } },

  // 9. ဒါနဲ့ လူတွေက အဲ့ဒီစကားကို / ကြောက်လို့ မပြောရဲကြဘူး။ (17.64 - 19.98)
  { t0: 17.64, t1: 19.98, label: 'SCARED TOWN', fn: (u, t, k) => {
    acad.visible = false;
    [EX[0], EX[1], EX[2]].forEach((r, i) => {
      put(r, (i - 1) * 1.65, 0, 1.8, (i - 1) * -0.2);
      r.pose({ aLx: -1.25, aRx: -1.25, aLz: 0.1, aRz: 0.1 }); r.face({ eyes: 'wide', mouth: 'flat', sweat: true });
    });
    return fit(boxOf([EX[0], EX[1], EX[2]]), { yaw: lerp(-0.18, 0.18, k), pitch: 0.1, zoom: 1.18 });
  } },

  // 10. ဒါပေမယ့် ဒီနေ့ည / ငါ့ဘော်ဒါနဲ့ ဂိမ်းဆော့နေတယ်။ (19.98 - 22.07)
  { t0: 19.98, t1: 22.07, label: 'GAMING NIGHT', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; mood('atk'); setTV('FINAL BOSS', 'HP 9999', '#1e2948', '#ffd21f');
    put(guy, -0.95, 0, -1.8, 0.15); guy.pose({ aLx: -0.95, aRx: -0.95, tx: 0.15 }); attach(ctrlA, guy.hands[0], 0.22, 0.08, 0.24); guy.face({ brow: 'angry', mouth: 'grin' });
    put(friendRig, 0.95, 0, -1.8, -0.15); friendRig.pose({ aLx: -0.95, aRx: -0.95, tx: 0.15 }); attach(ctrlB, friendRig.hands[0], 0.22, 0.08, 0.24); friendRig.face({ brow: 'angry', mouth: 'grin' });
    return fit(ptsBox([[-2.6, 0.3, -5.2], [2.6, 4.9, -1.0]]), { yaw: lerp(-0.16, 0.16, k), pitch: 0.1, zoom: 1.12 });
  } },

  // 11. ဖိုင်နယ်ဘော့စ်ကို နိုင်တော့မယ်။ (22.07 - 23.58)
  { t0: 22.07, t1: 23.58, label: 'ALMOST WIN', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true; mood('atk'); setTV('BOSS 1 HP!', 'HIT IT!', '#7f1d1d', '#fde047');
    put(guy, -0.85, 0, -1.4, 0.1); guy.pose({ aLx: -1.1, aRx: -1.1 }); guy.face({ eyes: 'wide', mouth: 'laugh' });
    put(friendRig, 0.85, 0, -1.4, -0.1); friendRig.pose({ aLx: -1.1, aRx: -1.1 }); friendRig.face({ eyes: 'wide', mouth: 'laugh' });
    return fit(boxOf([guy, friendRig]), { yaw: lerp(0.18, -0.14, k), pitch: 0.06, zoom: 1.2 });
  } },

  // 12. အဲ့ဒီအချိန် အမေက / ထမင်းစားဖို့ လာခေါ်တယ်။ (23.58 - 25.46)
  { t0: 23.58, t1: 25.46, label: 'MOM DINNER', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(momRig, 0, 0, -0.6, 0); momRig.pose({ aLx: -0.9, aLz: 0.25, aRx: -0.3, aRz: 0.4 });
    attach(riceBowl, momRig.hands[0], 0, 0.1, 0.25); momRig.face({ brow: 'angry', mouth: 'open' });
    return fit(boxOf([momRig]), { yaw: lerp(-0.22, 0.12, k), pitch: 0.06, zoom: 1.25 });
  } },

  // 13. ငါက အသည်းအသန် ဂိမ်းဆော့ရင်း / ခဏလေး! လို့ အော်လိုက်တယ်။ (25.46 - 27.86)
  { t0: 25.46, t1: 27.86, label: 'YELL WAIT', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, 0, 0, -0.8, 0.1); guy.pose({ aLx: -1.5, aRx: -0.8, aLz: 0.5, aRz: 0.4 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(headBox(guy), { yaw: lerp(0.22, -0.12, k), pitch: 0.04, zoom: 1.38 });
  } },

  // 14. ဇတ်! အမေ ရပ်သွားတယ်။ (27.86 - 28.70)
  { t0: 27.86, t1: 28.70, label: 'MOM FROZEN', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(momRig, 0, 0, -0.6, 0); momRig.pose({ aLx: -1.2, aLz: 0.3, lL: -0.4 });
    attach(riceBowl, momRig.hands[0], 0, 0.1, 0.25); momRig.face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([momRig]), { yaw: lerp(-0.18, 0.12, k), pitch: 0.06, zoom: 1.24 });
  }, ov: (u) => { freezeTint(0.22); if (u < 0.14) flash(0.6 * (1 - u / 0.14), '180,235,255'); speed(W / 2, H * 0.35, 32); sfxText('FREEZE!', 155, '#3fe0ff', -0.05, 86); } },

  // 15. ညီလေးက ထပ်လာခေါ်တော့ / ခဏလေး! လို့ ထပ်အော်တယ်။ (28.70 - 30.68)
  { t0: 28.70, t1: 30.68, label: 'BRO CALLS', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(broRig, -0.95, 0, -0.5, 0.4, 0.85); broRig.pose({ aRx: -1.1, aRz: 0.4 }); broRig.face({ mouth: 'open', brow: 'up' });
    put(guy, 0.95, 0, -0.5, -0.45); guy.pose({ aLx: -1.4, aLz: 0.4 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(boxOf([broRig, guy]), { yaw: lerp(0.2, -0.1, k), pitch: 0.08, zoom: 1.2 });
  } },

  // 16. ဇတ်! ညီလေးပါ ရပ်သွားတယ်။ (30.68 - 31.72)
  { t0: 30.68, t1: 31.72, label: 'BRO FROZEN', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(broRig, 0, 0.25, -0.5, 0.2, 0.88); broRig.pose({ aLz: 0.8, aRz: 0.8, lL: -0.6, lR: 0.4 }); broRig.face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([broRig]), { yaw: lerp(-0.2, 0.14, k), pitch: 0.06, zoom: 1.28 });
  }, ov: (u) => { freezeTint(0.22); if (u < 0.14) flash(0.6 * (1 - u / 0.14), '180,235,255'); sfxText('ZAP!', 155, '#ffd21f', 0.06, 86); } },

  // 17. အဖေကပါ စိတ်ဆိုးပြီး ဝင်လာတော့ (31.72 - 33.13)
  { t0: 31.72, t1: 33.13, label: 'ANGRY DAD', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(dadRig, 0, 0, -0.6, 0); dadRig.pose({ aLz: 0.6, aRz: 0.6, tx: 0.12 }); dadRig.face({ brow: 'angry', mouth: 'frown' });
    return fit(boxOf([dadRig]), { yaw: lerp(0.22, -0.1, k), pitch: 0.04, zoom: 1.24 });
  } },

  // 18. ခဏလေး၊ ခဏလေး၊ ခဏလေးလို့ / ဆက်တိုက် အော်မိလိုက်တယ်။ (33.13 - 35.27)
  { t0: 33.13, t1: 35.27, label: 'SPAM YELL', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, 0, 0, -0.8, Math.sin(t * 24) * 0.06);
    guy.pose({ aLx: -2.2, aRx: -2.2, aLz: 0.45, aRz: 0.45 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(headBox(guy), { yaw: lerp(-0.16, 0.16, k), pitch: 0.02, zoom: 1.32, roll: Math.sin(t * 16) * 0.1 });
  }, ov: (u) => { if (u < 0.15) flash(0.65 * (1 - u / 0.15), '180,235,255'); speed(W / 2, H * 0.35, 40); sfxText('BOOM!', 155, '#ff4d4d', -0.06, 90); } },

  // 19. ဟာ! အိမ်အပြင်က လူတွေရော / လမ်းပေါ်က ကားတွေရော (35.27 - 37.26)
  { t0: 35.27, t1: 37.26, label: 'STREET FROZEN', fn: (u, t, k) => {
    town.visible = false; streetWorld.visible = true; mood('day');
    put(carRed, -2.8, 0, 1.5, 0, 1.0);
    put(carBlue, 2.8, 0, -2.5, PI, 1.0);
    put(EX[0], -5.8, 0, 3.2, 0.8); EX[0].pose({ lL: -0.45, aRx: -0.8 }); EX[0].face({ eyes: 'wide', mouth: 'o' });
    put(EX[2], 5.6, 0, 1.2, -0.8); EX[2].pose({ aLx: -1.4 }); EX[2].face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([carRed, carBlue, EX[0], EX[2]]), { yaw: lerp(-0.22, 0.2, k), pitch: 0.22, zoom: 1.15, fov: 48 });
  }, ov: () => { freezeTint(0.18); sfxText('WHOOSH!', 155, '#3fe0ff', 0.05, 80); } },

  // 20. မိုးပေါ်က ငှက်တွေပါ / လေထဲမှာ ရပ်ကုန်ပြီ။ (37.26 - 39.08)
  { t0: 37.26, t1: 39.08, label: 'BIRDS FROZEN', fn: (u, t, k) => {
    town.visible = false; streetWorld.visible = true; mood('day');
    // Completely frozen motionless birds mid-flap!
    put(birdA, -1.8, 8.2, 0, 0.8, 1.75); birdA.pose(0.45);
    put(birdB, 0.2, 9.4, -1.0, -0.7, 1.75); birdB.pose(-0.35);
    put(birdC, 2.1, 7.9, 0.4, -0.9, 1.75); birdC.pose(0.5);
    return fit(boxOf([birdA, birdB, birdC]), { yaw: lerp(0.24, -0.18, k), pitch: -0.02, zoom: 1.25 });
  }, ov: () => freezeTint(0.16) },

  // 21. ငါ့ဘော်ဒါတောင် လက်ထဲ ခလုတ်ကိုင်ရင်း / မလှုပ်နိုင်တော့ဘူး။ (39.08 - 41.74)
  { t0: 39.08, t1: 41.74, label: 'FRIEND FROZEN', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(friendRig, -0.95, 0, -1.2, 0.25); friendRig.pose({ aLx: -1.0, aRx: -1.0 }); attach(ctrlB, friendRig.hands[0], 0.22, 0.08, 0.24); friendRig.face({ eyes: 'wide', mouth: 'o' });
    put(guy, 0.95, 0, -1.0, -0.75); guy.pose({ aLx: -1.2, aLz: 0.3 + Math.sin(t * 9) * 0.14 }); guy.face({ brow: 'up', mouth: 'wavy', sweat: true });
    return fit(boxOf([friendRig, guy]), { yaw: lerp(-0.18, 0.14, k), pitch: 0.08, zoom: 1.2 });
  } },

  // 22. ဒါပေမယ့် တစ်ကောင်ပဲ မရပ်ဘူး။ (41.74 - 43.05)
  { t0: 41.74, t1: 43.05, label: 'ONE MOVES', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(cat, 0, 0.02, -0.8, 0.2, 1.55); cat.pose({ wing: 0.25 + Math.sin(t * 8) * 0.12, hx: -0.15 }); cat.face({ eyes: 'normal', mouth: 'smile' });
    return fit(boxOf([cat]), { yaw: lerp(0.24, -0.1, k), pitch: 0.12, zoom: 1.45 });
  } },

  // 23. ငါတို့အိမ်က ကြောင်လေးပဲ။ (43.05 - 44.20)
  { t0: 43.05, t1: 44.20, label: 'THE CAT', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(cat, 0, 0.02, -0.8, 0, 1.75); cat.pose({ wing: 0.2 }); cat.face({ eyes: 'happy', mouth: 'grin' });
    put(friendRig, -1.8, 0, -2.0, 0.4); friendRig.pose({ aLx: -1.1, aRx: -1.1 }); friendRig.face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([cat, friendRig]), { yaw: lerp(-0.2, 0.14, k), pitch: 0.1, zoom: 1.22 });
  } },

  // 24. ကြောင်လေးက ဘာမှ မဖြစ်ဘဲ / ဆိုဖာပေါ် တက်ထိုင်လိုက်တယ်။ (44.20 - 46.60)
  { t0: 44.20, t1: 46.60, label: 'CAT ON SOFA', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    const hop = Math.sin(ss(0, 0.6, k) * PI) * 1.1;
    put(cat, 0, lerp(0.02, 0.82, ss(0, 0.6, k)) + hop, lerp(-1.2, -3.4, ss(0, 0.6, k)), 0, 1.8);
    cat.pose({ wing: 0.35 + Math.sin(t * 10) * 0.2 }); cat.face({ eyes: 'happy', mouth: 'laugh' });
    return fit(ptsBox([[-2.2, 0, -4.4], [2.2, 3.4, -1.0]]), { yaw: lerp(0.2, -0.14, k), pitch: 0.12, zoom: 1.15 });
  }, ov: () => sfxText('BOING!', 155, '#ffd21f', -0.05, 84) },

  // 25. မုန့်တွေ အကုန် ယူစားပြီး (46.60 - 47.74)
  { t0: 46.60, t1: 47.74, label: 'CAT SNACKS', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(cat, -0.45, 0.82, -3.4, 0.2, 1.85); cat.pose({ wing: 0.22 }); cat.face({ eyes: 'happy', mouth: 'laugh' });
    put(snackBag, 0.7, 1.15, -3.3, -0.25, 1.15);
    return fit(boxOf([cat, snackBag]), { yaw: lerp(-0.22, 0.14, k), pitch: 0.1, zoom: 1.38 });
  } },

  // 26. သရဖူပါ ဆောင်းလိုက်တယ်။ (47.74 - 48.79)
  { t0: 47.74, t1: 48.79, label: 'CROWN CAT', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    const sc = 1.95;
    put(cat, 0, 0.82, -3.4, 0, sc); cat.pose({ wing: 0.2 }); cat.face({ brow: 'angry', mouth: 'grin' });
    const cy = lerp(4.2, 0.82 + 0.90 * sc, ss(0, 0.55, k));
    put(catCrown, 0, cy, -3.4 + 0.12 * sc, t * 1.5, sc * 0.92);
    return fit(boxOf([cat, catCrown]), { yaw: lerp(0.18, -0.1, k), pitch: 0.08, zoom: 1.4 });
  }, ov: (u) => { if (u > 0.35 && u < 0.55) flash(0.45 * (1 - (u - 0.35) / 0.2)); sfxText('DING!', 155, '#facc15', 0.05, 86); } },

  // 27. အခုတော့ ကြောင်လေးကပဲ တစ်မြို့လုံးကို အုပ်ချုပ်နေရပြီ။ (48.79 - END)
  { t0: 48.79, t1: END, label: 'CAT RULES TOWN', fn: (u, t, k) => {
    acad.visible = false; mood('gold');
    put(throne, 0, 0, -1.2, 0, 1.15);
    const sc = 2.4;
    put(cat, 0, 0.95, -0.8, 0, sc); cat.pose({ wing: 0.25 + Math.sin(t * 4) * 0.1 }); cat.face({ brow: 'angry', mouth: 'grin' });
    put(catCrown, 0, 0.95 + 0.90 * sc, -0.8 + 0.12 * sc, 0, sc * 0.92);
    put(guy, -2.5, 0, 1.2, 0.85); guy.pose({ aLx: -1.3, aRx: -1.3 }); guy.face({ eyes: 'wide', mouth: 'o' });
    put(momRig, 2.5, 0, 1.2, -0.85); momRig.pose({ aLx: -1.2, aRx: -1.2 }); momRig.face({ eyes: 'wide', mouth: 'o' });
    put(dadRig, -3.5, 0, -0.8, 1.1); dadRig.pose({ aLx: -1.4 }); dadRig.face({ eyes: 'wide', mouth: 'o' });
    put(friendRig, 3.5, 0, -0.8, -1.1); friendRig.pose({ aRx: -1.4 }); friendRig.face({ eyes: 'wide', mouth: 'o' });
    return fit(boxOf([throne, cat, catCrown, guy, momRig]), { yaw: lerp(-0.2, 0.2, k), pitch: 0.12, zoom: lerp(1.16, 1.32, k), fov: 46 });
  } },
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
Promise.all([
  document.fonts.load('900 96px InterB'),
  document.fonts.load('700 54px "Noto Sans Myanmar"')
]).catch(() => {}).finally(() => { window.ready = true; });
