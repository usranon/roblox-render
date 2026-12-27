// ---------- Flying Slipper (Burmese, 24 shots, AUDIO_DUR + 1.0s) ----------
const END = AUDIO_DUR + 1.0, DUR = END;
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

function bigLabel(text, y, fill = '#ffd21f', rot = -0.05, maxPx = 74) {
  const g = octx;
  const isMM = /[\u1000-\u109F]/.test(text);
  let px = isMM ? Math.min(maxPx, 60) : maxPx;
  const fam = isMM ? '"Noto Sans Myanmar", InterB, sans-serif' : 'InterB, "Noto Sans Myanmar", Arial Black, sans-serif';
  const wt = isMM ? 700 : 900;
  const setF = () => { g.font = `${wt} ${px}px ${fam}`; };
  setF();
  while (g.measureText(text).width > W - 100 && px > 28) { px -= 3; setF(); }
  g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `${wt} ${px}px ${fam}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = Math.max(10, Math.round(px * 0.24)); g.strokeStyle = '#121218';
  g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore();
}

// ---------- family cast (no mayor) ----------
const momRig = human({ name: 'mom', shirt: 0xe65c8a, pants: 0x304766, hair: 0x3a241a, hairStyle: 'bun', skin: 0xf1c27d });
const dadRig = human({ name: 'dad', shirt: 0x2e9e66, pants: 0x5c4738, hair: 0x3a2a20, hairStyle: 'slick', skin: 0xeab776 });
const broRig = human({ name: 'bro', shirt: 0xf4c430, pants: 0x355c9a, hair: 0x3c2618, hairStyle: 'messy', skin: 0xf1c27d });
[momRig, dadRig, broRig].forEach(r => scene.add(r.root));

// ---------- flip-flop / slipper builder ----------
function makeSlipper(col = 0xef4444, sc = 1) {
  const g = new THREE.Group();
  const sole = M(RB(0.56, 0.14, 1.18, 0.06), 0xf8fafc, 0); g.add(sole);
  const top = M(RB(0.5, 0.06, 1.08, 0.04), col, 0); top.position.y = 0.08; g.add(top);
  for (const s of [-1, 1]) {
    const strap = M(RB(0.11, 0.08, 0.56, 0.03), col, 0);
    strap.position.set(0.14 * s, 0.2, 0.05);
    strap.rotation.set(0.28, -0.45 * s, 0);
    g.add(strap);
  }
  const post = M(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), col, 0);
  post.position.set(0, 0.18, 0.28); g.add(post);
  g.scale.setScalar(sc);
  return g;
}
const slipRed = prop(makeSlipper(0xef4444, 1.45));
const slipBlue = prop(makeSlipper(0x3b82f6, 1.45));
const slipYellow = prop(makeSlipper(0xfacc15, 1.45));

// Slipper storm / rain group
const slipCols = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xec4899, 0xf97316];
const slipRain = prop(new THREE.Group());
for (let i = 0; i < 28; i++) {
  const sl = makeSlipper(slipCols[i % slipCols.length], 0.95 + hash(i) * 0.45);
  sl.position.set((hash(i + 1) - 0.5) * 9.5, (hash(i + 2) - 0.5) * 8, (hash(i + 3) - 0.5) * 5);
  sl.rotation.set(hash(i + 4) * 6, hash(i + 5) * 6, hash(i + 6) * 6);
  slipRain.add(sl);
}

// Giant mountain of slippers on roof / yard
const slipPile = prop(new THREE.Group());
for (let i = 0; i < 36; i++) {
  const ring = hash(i + 20);
  const a = hash(i + 10) * 2 * PI;
  const r = ring * 3.8;
  const y = (1 - ring) * 2.8 + hash(i + 30) * 0.4;
  const sl = makeSlipper(slipCols[i % slipCols.length], 1.15 + hash(i + 40) * 0.35);
  sl.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.72);
  sl.rotation.set(hash(i) * 5, hash(i + 2) * 5, hash(i + 3) * 5);
  slipPile.add(sl);
}

const riceBowl = prop(new THREE.Group());
{
  const bw = M(new THREE.CylinderGeometry(0.4, 0.24, 0.32, 16), 0xf8fafc, 0); riceBowl.add(bw);
  const rc = M(SPH(0.32, 12), 0xffffff, 0); rc.scale.set(1, 0.5, 1); rc.position.y = 0.16; riceBowl.add(rc);
}

// ---------- indoor living room ----------
const livingRoom = new THREE.Group(); scene.add(livingRoom);
{
  const fl = M(RB(15, 0.2, 13, 0.02), 0xc99c6d, 0); fl.position.set(0, -0.1, 0); livingRoom.add(fl);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 5.6), toon(0xd97757)); rug.rotation.x = -PI / 2; rug.position.set(0, 0.01, 0.4); rug.receiveShadow = true; livingRoom.add(rug);
  const rugIn = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.6), toon(0xf6c6a8)); rugIn.rotation.x = -PI / 2; rugIn.position.set(0, 0.015, 0.4); rugIn.receiveShadow = true; livingRoom.add(rugIn);
  const bw = M(RB(15, 7.0, 0.3, 0.02), 0xf4e8c8, 0); bw.position.set(0, 3.5, -5.6); livingRoom.add(bw);
  const lw = M(RB(0.3, 7.0, 13, 0.02), 0xe9dbb9, 0); lw.position.set(-7.3, 3.5, 0); livingRoom.add(lw);
  const rw = M(RB(0.3, 7.0, 13, 0.02), 0xe9dbb9, 0); rw.position.set(7.3, 3.5, 0); livingRoom.add(rw);
  // window
  const wf = M(RB(3.2, 2.4, 0.16, 0.04), 0xffffff, 0); wf.position.set(3.2, 3.6, -5.42); livingRoom.add(wf);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.9), basic(0x88ccff)); ws.position.set(3.2, 3.6, -5.32); livingRoom.add(ws);
  // sofa
  const sf = M(RB(4.2, 0.72, 1.35, 0.14), 0x4b74b8, 0); sf.position.set(-0.2, 0.42, -4.1); livingRoom.add(sf);
  const sb = M(RB(4.2, 1.08, 0.35, 0.12), 0x3b5fa0, 0); sb.position.set(-0.2, 1.02, -4.65); livingRoom.add(sb);
  for (const s of [-1, 1]) { const sa = M(RB(0.36, 0.96, 1.35, 0.1), 0x3b5fa0, 0); sa.position.set(-0.2 + 2.0 * s, 0.72, -4.1); livingRoom.add(sa); }
}

// ---------- house + yard ----------
const houseWorld = new THREE.Group(); scene.add(houseWorld);
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon(0x70c058)); grass.rotation.x = -PI / 2; grass.receiveShadow = true; houseWorld.add(grass);
  const body = M(RB(12, 4.6, 8.2, 0.1), 0xf6e6c4, 0); body.position.set(0, 2.3, -2.5); houseWorld.add(body);
  const door = M(RB(1.7, 2.8, 0.16, 0.04), 0x8b4513, 0); door.position.set(0, 1.4, 1.62); houseWorld.add(door);
  for (const sx of [-3.4, 3.4]) { const win = M(RB(1.8, 1.5, 0.14, 0.04), 0x7dd3fc, 0); win.position.set(sx, 2.5, 1.62); houseWorld.add(win); }
  const rL = M(RB(13.4, 0.65, 5.8, 0.08), 0xc0392b, 0); rL.position.set(0, 5.1, -0.4); rL.rotation.x = 0.44; houseWorld.add(rL);
  const rR = M(RB(13.4, 0.65, 5.8, 0.08), 0xa93226, 0); rR.position.set(0, 5.1, -4.6); rR.rotation.x = -0.44; houseWorld.add(rR);
  const rg = M(RB(13.6, 0.48, 0.6, 0.06), 0x8a2c22, 0); rg.position.set(0, 6.4, -2.5); houseWorld.add(rg);
  for (const [x, y, z, s] of [[-9, 10, -10, 2.0], [9, 11, -12, 2.2], [0, 13, -14, 2.3]]) {
    const cg = new THREE.Group();
    for (const [cx, cy, r] of [[0, 0, 1.1], [-1.0, -0.1, 0.8], [1.0, -0.1, 0.85]]) {
      const cm = M(SPH(r, 12), 0xffffff, 0); cm.castShadow = false; cm.position.set(cx, cy, 0); cg.add(cm);
    }
    cg.position.set(x, y, z); cg.scale.setScalar(s); houseWorld.add(cg);
  }
}

// ---------- Giant falling SHOE SHOP ----------
const shoeShop = prop(new THREE.Group());
{
  const body = M(RB(7.2, 4.6, 4.6, 0.14), 0x38bdf8, 0); body.position.y = 2.3; shoeShop.add(body);
  const roof = M(RB(7.8, 0.7, 5.2, 0.12), 0x1d4ed8, 0); roof.position.y = 4.95; shoeShop.add(roof);
  const aw = M(RB(7.4, 0.3, 1.6, 0.08), 0xef4444, 0); aw.position.set(0, 3.05, 2.95); aw.rotation.x = 0.32; shoeShop.add(aw);
  const dr = M(RB(1.6, 2.5, 0.18, 0.04), 0x7c2d12, 0); dr.position.set(0, 1.25, 2.32); shoeShop.add(dr);
  for (const sx of [-2.1, 2.1]) {
    const w = M(RB(1.8, 1.6, 0.14, 0.04), 0xfef3c7, 0); w.position.set(sx, 1.8, 2.32); shoeShop.add(w);
    const ds = makeSlipper(sx < 0 ? 0xef4444 : 0x22c55e, 0.9); ds.position.set(sx, 1.5, 2.5); ds.rotation.set(PI / 2 - 0.2, 0, 0); shoeShop.add(ds);
  }
  const sg = sign('SHOE SHOP', 6.4, 1.35, '#ffd21f', '#1d4ed8', 135); sg.position.set(0, 4.15, 2.36); shoeShop.add(sg);
  const topShoe = makeSlipper(0xfacc15, 1.8); topShoe.position.set(0, 5.65, 0.3); topShoe.rotation.set(0, 0.5, 0.15); shoeShop.add(topShoe);
}

const shopDebris = prop(new THREE.Group());
for (let i = 0; i < 16; i++) {
  const a = i / 16 * 2 * PI;
  const puff = M(SPH(0.75 + hash(i) * 0.5, 10), i % 2 ? 0xf8fafc : 0xd6d3d1, 0);
  puff.position.set(Math.cos(a) * (3.2 + hash(i + 2) * 1.4), 0.5 + hash(i + 4) * 0.9, Math.sin(a) * 2.2);
  shopDebris.add(puff);
}

function hideCustom() {
  town.visible = true;
  acad.visible = true;
  clock.visible = false;
  sky.visible = true;
  banner.visible = false;
  livingRoom.visible = false;
  houseWorld.visible = false;
}

// ---------- 24 shots timed to Burmese data.js (42.00s + 1.0s = 43.00s) ----------
const SHOT_LIST = [
  // 1. ဒီမြို့မှာ အမေ့ကို အကြောင်းမရှိဘဲ / အမေလို့ ခေါ်မိတိုင်း (0.00 - 2.64)
  { t0: 0.00, t1: 2.64, label: 'IN THIS TOWN', fn: (u, t, k) => {
    acad.visible = false;
    put(guy, -0.95, 0, 2.0, 0.15); guy.pose({ aLx: -0.6, aLz: 0.4 + Math.sin(t * 7) * 0.12 }); guy.face({ mouth: 'grin', brow: 'up' });
    put(broRig, 0.95, 0, 2.0, -0.15, 0.85); broRig.pose({ aRx: -0.8, aRz: 0.35 }); broRig.face({ mouth: 'open' });
    return fit(boxOf([guy, broRig]), { yaw: lerp(-0.14, 0.14, k), pitch: 0.12, zoom: 1.2, fov: 42 });
  }, ov: () => bigLabel('NO CALLING MOM!', 148, '#ffd21f', -0.04, 62) },

  // 2. မိုးပေါ်ကနေ ဖိနပ်တစ်ဖက် ပျံလာတယ်။ (2.64 - 4.23)
  { t0: 2.64, t1: 4.23, label: 'FLYING SLIPPER', fn: (u, t, k) => {
    acad.visible = false;
    put(guy, -0.9, 0, 2.0, 0.25); guy.pose({ aLz: 0.8, aRz: 0.8, hx: -0.35 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(slipRed, lerp(2.2, 0.35, ss(0, 0.9, k)), lerp(4.8, 1.85, ss(0, 0.9, k)), 2.2, k * 5, 1.5);
    slipRed.rotation.z = k * 8;
    return fit(boxOf([guy, slipRed]), { yaw: lerp(0.24, -0.05, k), pitch: 0.08, zoom: 1.2 });
  }, ov: () => { speed(W / 2, H * 0.35, 24, 'rgba(255,255,255,0.4)'); bigLabel('WHOOSH!!', 148, '#3fe0ff', 0.05, 76); } },

  // 3. ဘယ်ကနေ လာမှန်း ဘယ်သူမှ မသိဘူး။ (4.23 - 5.60)
  { t0: 4.23, t1: 5.60, label: 'WHERE FROM', fn: (u, t, k) => {
    acad.visible = false;
    put(EX[0], -1.0, 0, 1.9, 0.2); EX[0].pose({ aLz: 0.55, aRz: 0.55, hx: -0.45 }); EX[0].face({ brow: 'up', mouth: 'o' });
    put(EX[2], 1.0, 0, 1.9, -0.2); EX[2].pose({ aLz: 0.55, aRz: 0.55, hx: -0.45 }); EX[2].face({ eyes: 'wide', mouth: 'flat' });
    return fit(boxOf([EX[0], EX[2]]), { yaw: lerp(-0.2, 0.16, k), pitch: 0.08, zoom: 1.2 });
  }, ov: () => bigLabel('FROM WHERE?!', 148, '#ffd21f', -0.04, 68) },

  // 4. တစ်ရက် ညီလေးက ဗိုက်ဆာလို့ / အမေလို့ လှမ်းခေါ်လိုက်တယ်။ (5.60 - 8.08)
  { t0: 5.60, t1: 8.08, label: 'BRO CALLS MOM', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(broRig, 0, 0, -0.8, 0, 0.88);
    broRig.pose({ aLx: -0.9, aRx: -0.9, aLz: 0.45, aRz: 0.45, hx: -0.15 }); broRig.face({ mouth: 'laugh', eyes: 'wide' });
    return fit(boxOf([broRig]), { yaw: lerp(-0.2, 0.15, k), pitch: 0.08, zoom: 1.25 });
  }, ov: () => bigLabel('အမေ!!', 150, '#ffd21f', 0.04, 64) },

  // 5. ဝှစ်! ဖိနပ်တစ်ဖက် မျက်နှာနား ပျံဖြတ်သွားတယ်။ (8.08 - 10.14)
  { t0: 8.08, t1: 10.14, label: 'WHOOSH BY FACE', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(broRig, -0.3, 0, -0.8, 0.15, 0.88);
    broRig.pose({ aLz: 0.9, aRz: 0.9, tx: -0.2 }); broRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(slipBlue, lerp(3.4, -2.6, ss(0, 0.95, k)), 2.25, 0.3, k * 7, 1.35);
    slipBlue.rotation.z = k * 9;
    return fit(ptsBox([[-1.6, 0.6, -1.5], [1.6, 3.2, 0.8]]), { yaw: lerp(0.18, -0.12, k), pitch: 0.06, zoom: 1.15, roll: -0.08 });
  }, ov: (u) => { if (u < 0.12) flash(0.45 * (1 - u / 0.12)); speed(W / 2, H * 0.35, 32); bigLabel('WHOOSH!!', 150, '#3fe0ff', -0.06, 80); } },

  // 6. နောက်တစ်ရက် အဖေက ထမင်းစားချင်လို့ / အမေလို့ အော်ခေါ်လိုက်တယ်။ (10.14 - 13.00)
  { t0: 10.14, t1: 13.00, label: 'DAD CALLS MOM', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(dadRig, 0, 0, -0.8, 0);
    dadRig.pose({ aLx: -1.0, aLz: 0.3, aRx: -0.6, aRz: 0.4 });
    attach(riceBowl, dadRig.hands[0], 0, 0.1, 0.25);
    dadRig.face({ mouth: 'open', brow: 'up' });
    return fit(boxOf([dadRig]), { yaw: lerp(0.22, -0.14, k), pitch: 0.08, zoom: 1.24 });
  }, ov: () => bigLabel('အမေ!!', 150, '#6ee06e', -0.04, 64) },

  // 7. ဘုန်း! ခေါင်းပေါ် တည့်တည့် ကျလာတယ်။ (13.00 - 14.58)
  { t0: 13.00, t1: 14.58, label: 'BONK DAD', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(dadRig, 0, 0, -0.8, 0);
    dadRig.pose({ aLz: 0.85, aRz: 0.85, tx: 0.12 * ss(0, 0.3, k) });
    dadRig.face({ eyes: 'wide', mouth: 'wavy', sweat: true, bandage: k > 0.3 });
    put(slipRed, 0, lerp(4.8, 2.95, ss(0, 0.28, k)), -0.75, 0.4, 1.45);
    slipRed.rotation.x = 0.25;
    return fit(ptsBox([[-1.5, 0.6, -1.6], [1.5, 3.9, 0.2]]), { yaw: lerp(-0.2, 0.1, k), pitch: 0.06, zoom: 1.15, roll: (hash(Math.floor(t * 18)) - 0.5) * 0.08 });
  }, ov: (u) => { if (u < 0.15) flash(0.65 * (1 - u / 0.15)); speed(W / 2, H * 0.35, 36); bigLabel('BONK!!', 152, '#ff4d4d', -0.06, 86); } },

  // 8. ဒီနေ့တော့ ငါ့ဖုန်း ပျောက်သွားလို့ / အိမ်လုံးကျွတ် လိုက်ရှာနေတယ်။ (14.58 - 17.59)
  { t0: 14.58, t1: 17.59, label: 'LOST PHONE', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, lerp(-1.2, 1.1, k), 0, -1.2, Math.sin(t * 5) * 0.8);
    guy.pose({ aLx: -0.7, aRx: -0.4, hx: 0.35 }); guy.face({ brow: 'angry', mouth: 'wavy', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(-0.22, 0.22, k), pitch: 0.12, zoom: 1.32 });
  }, ov: () => bigLabel('WHERE PHONE?', 150, '#ffd21f', 0.04, 68) },

  // 9. စိတ်လောပြီး အမေ၊ အမေ၊ အမေလို့ (17.59 - 18.86)
  { t0: 17.59, t1: 18.86, label: 'YELL MOM 3X', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, 0, 0, -0.8, 0);
    guy.pose({ aLx: -2.0, aRx: -2.0, aLz: 0.45, aRz: 0.45, hx: -0.3 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(headBox(guy), { yaw: lerp(-0.18, 0.18, k), pitch: 0.04, zoom: 1.38, roll: Math.sin(t * 18) * 0.06 });
  }, ov: () => { speed(W / 2, H * 0.35, 34); bigLabel('အမေ! အမေ! အမေ!', 148, '#ff4d4d', -0.05, 58); } },

  // 10. ဆက်တိုက် အော်ခေါ်မိလိုက်တယ်။ (18.86 - 20.23)
  { t0: 18.86, t1: 20.23, label: 'KEEP YELLING', fn: (u, t, k) => {
    town.visible = false; livingRoom.visible = true;
    put(guy, 0, 0, -0.8, 0);
    guy.pose({ aLx: -1.8, aRx: -1.8, aLz: 0.65, aRz: 0.65 }); guy.face({ eyes: 'wide', mouth: 'open', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.26, -0.14, k), pitch: 0.04, zoom: 1.25 });
  }, ov: () => bigLabel('OH NO...', 150, '#ffd21f', 0.04, 78) },

  // 11. ဟာ၊ မိုးပေါ်မှာ ဖိနပ်မုန်တိုင်း တိုက်လာပြီ။ (20.23 - 22.24)
  { t0: 20.23, t1: 22.24, label: 'SLIPPER STORM', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('atk');
    put(guy, 0, 0, 5.2, 0); guy.pose({ aLz: 0.9, aRz: 0.9, hx: -0.55 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(slipRain, 0, 7.6, 1.5, t * 2.2, 1.15);
    return fit(ptsBox([[-4.5, 0, 0], [4.5, 11.2, 6.2]]), { yaw: lerp(-0.22, 0.2, k), pitch: 0.08, zoom: 1.12, fov: 46 });
  }, ov: () => bigLabel('SLIPPER STORM!', 148, '#ffd21f', -0.05, 64) },

  // 12. အနီရောင်၊ အပြာရောင်၊ ညှပ်ဖိနပ်တွေ (22.24 - 23.77)
  { t0: 22.24, t1: 23.77, label: 'COLORFUL SHOES', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(slipRed, -1.5, 5.5 + Math.sin(t * 6) * 0.4, 3.0, t * 2, 1.75); slipRed.rotation.x = t * 1.6;
    put(slipBlue, 0.1, 6.2 + Math.cos(t * 6) * 0.4, 2.2, -t * 2, 1.75); slipBlue.rotation.z = t * 1.8;
    put(slipYellow, 1.6, 5.2 + Math.sin(t * 5) * 0.4, 3.2, t * 2.4, 1.75); slipYellow.rotation.x = -t * 1.5;
    return fit(boxOf([slipRed, slipBlue, slipYellow]), { yaw: lerp(0.22, -0.18, k), pitch: 0.08, zoom: 1.25 });
  }, ov: () => bigLabel('FLIP-FLOPS!!', 148, '#3fe0ff', 0.04, 72) },

  // 13. မိုးရွာသလို အဆက်မပြတ် ပြုတ်ကျလာတယ်။ (23.77 - 25.46)
  { t0: 23.77, t1: 25.46, label: 'SHOE RAIN', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(guy, -1.2, 0, 5.2, 0.25); guy.pose({ aLx: -2.0, aRx: -2.0 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    put(broRig, 1.2, 0, 5.2, -0.25, 0.85); broRig.pose({ aLx: -2.0, aRx: -2.0 }); broRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(slipRain, 0, lerp(6.8, 3.2, k), 4.0, t * 1.2, 1.0);
    return fit(ptsBox([[-3.5, 0, 2], [3.5, 7.6, 6.5]]), { yaw: lerp(-0.18, 0.16, k), pitch: 0.1, zoom: 1.15 });
  }, ov: () => { speed(W / 2, H * 0.38, 28, 'rgba(255,255,255,0.4)'); bigLabel('SHOE RAIN!!', 148, '#ff8a30', -0.05, 74); } },

  // 14. အိမ်ခေါင်မိုးပေါ်မှာ ဖိနပ်တောင်ကြီး ဖြစ်သွားတယ်။ (25.46 - 27.84)
  { t0: 25.46, t1: 27.84, label: 'ROOF MOUNTAIN', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(slipPile, 0, 5.2, -1.8, k * 0.2, 1.35);
    return fit(ptsBox([[-5.5, 1.2, -5.0], [5.5, 10.6, 2.2]]), { yaw: lerp(0.28, -0.18, k), pitch: 0.14, zoom: 1.12, fov: 46 });
  }, ov: () => bigLabel('MOUNTAIN!!', 148, '#ffd21f', 0.04, 76) },

  // 15. အမေလည်း လန့်ပြီး ထွက်ကြည့်တော့ (27.84 - 29.32)
  { t0: 27.84, t1: 29.32, label: 'MOM SHOCKED', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(momRig, 0, 0, 3.0, 0); momRig.pose({ aLz: 0.75, aRz: 0.75, hx: -0.35 }); momRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(slipPile, 0, 5.2, -1.8, 0, 1.35);
    return fit(headBox(momRig), { yaw: lerp(-0.2, 0.14, k), pitch: 0.04, zoom: 1.4 });
  }, ov: () => bigLabel('WHOA?!', 150, '#ff6b81', -0.05, 80) },

  // 16. တစ်အိမ်လုံး ဖိနပ်တွေနဲ့ ပြည့်နေပြီ။ (29.32 - 31.01)
  { t0: 29.32, t1: 31.01, label: 'FULL OF SHOES', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(slipPile, 0, 0.05, 3.2, 0, 1.2);
    put(momRig, -2.4, 0, 5.2, 0.45); momRig.face({ eyes: 'wide', mouth: 'o' });
    put(dadRig, 2.4, 0, 5.2, -0.45); dadRig.face({ eyes: 'wide', mouth: 'wavy' });
    put(guy, -0.9, 0, 6.4, 0.15); guy.face({ sweat: true, mouth: 'grin' });
    return fit(boxOf([slipPile, momRig, dadRig, guy]), { yaw: lerp(-0.24, 0.18, k), pitch: 0.22, zoom: 1.15, fov: 46 });
  }, ov: () => bigLabel('SO MANY!', 148, '#3fe0ff', 0.04, 78) },

  // 17. ဒါနဲ့ ငါတို့ အကြံတစ်ခု ရလိုက်တယ်။ (31.01 - 32.54)
  { t0: 31.01, t1: 32.54, label: 'IDEA', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(guy, 0, 0, 5.2, 0); guy.pose({ aLx: -1.6, aLz: 0.35 }); guy.face({ eyes: 'happy', mouth: 'grin' });
    return fit(headBox(guy), { yaw: lerp(0.22, -0.1, k), pitch: 0.04, zoom: 1.38 });
  }, ov: () => bigLabel('IDEA!!', 150, '#ffd21f', -0.05, 84) },

  // 18. အမေလို့ မခေါ်ဘဲ / မေမေကြီးလို့ ပြောင်းခေါ်ကြည့်မယ်။ (32.54 - 34.92)
  { t0: 32.54, t1: 34.92, label: 'MAY MAY GYI', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(guy, 0, 0, 5.2, 0); guy.face({ eyes: 'happy', mouth: 'grin' });
    put(broRig, -1.5, 0, 5.4, 0.35, 0.85); broRig.face({ eyes: 'happy', mouth: 'smile' });
    put(dadRig, 1.5, 0, 5.4, -0.35); dadRig.face({ eyes: 'happy', mouth: 'grin' });
    return fit(boxOf([guy, broRig, dadRig]), { yaw: lerp(-0.2, 0.2, k), pitch: 0.1, zoom: 1.18 });
  }, ov: () => bigLabel('မေမေကြီး?', 148, '#3fe0ff', 0.04, 62) },

  // 19. အားလုံး ပြိုင်တူ အော်လိုက်တယ်။ (34.92 - 36.35)
  { t0: 34.92, t1: 36.35, label: 'SHOUT TOGETHER', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    [guy, broRig, dadRig].forEach((r, i) => {
      put(r, (i - 1) * 1.55, 0, 5.2, 0, i === 1 ? 0.85 : 1);
      r.pose({ aLx: -2.2, aRx: -2.2, hx: -0.35 }); r.face({ eyes: 'wide', mouth: 'laugh' });
    });
    return fit(boxOf([guy, broRig, dadRig]), { yaw: lerp(0.18, -0.18, k), pitch: 0.08, zoom: 1.18 });
  }, ov: () => bigLabel('3... 2... 1!', 148, '#ffd21f', -0.04, 76) },

  // 20. မေမေကြီးရေ! (36.35 - 36.88)
  { t0: 36.35, t1: 36.88, label: 'BIG YELL', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(guy, 0, 0, 5.2, 0); guy.pose({ aLx: -2.3, aRx: -2.3, hx: -0.4 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    return fit(headBox(guy), { yaw: lerp(-0.15, 0.15, k), pitch: 0.02, zoom: 1.32 });
  }, ov: () => { speed(W / 2, H * 0.35, 38); bigLabel('မေမေကြီးရေ!!', 148, '#ff4d4d', 0.05, 60); } },

  // 21. ဘုန်း! ဖိနပ်ဆိုင်ကြီး တစ်ခုလုံး (36.88 - 38.36)
  { t0: 36.88, t1: 38.36, label: 'SHOP FALLS', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(shoeShop, 0, lerp(11.5, 4.0, ss(0, 0.9, k)), 3.2, 0.08 * Math.sin(t * 10), 1.0);
    put(guy, -2.5, 0, 7.6, 0.4); guy.pose({ aLz: 0.9, aRz: 0.9, hx: -0.5 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(ptsBox([[-4.5, 0, 1], [4.5, 13.5, 8.2]]), { yaw: lerp(-0.22, 0.14, k), pitch: 0.08, zoom: 1.15, fov: 46 });
  }, ov: (u) => { if (u < 0.14) flash(0.65 * (1 - u / 0.14)); speed(W / 2, H * 0.35, 34); bigLabel('BOOM!!', 150, '#ffd21f', -0.06, 86); } },

  // 22. ကောင်းကင်ကနေ ပြုတ်ကျလာတယ်။ (38.36 - 39.62)
  { t0: 38.36, t1: 39.62, label: 'CRASH LAND', fn: (u, t, k) => {
    town.visible = false; houseWorld.visible = true; mood('day');
    put(shoeShop, 0, 0, 3.2, 0, 1.0);
    put(shopDebris, 0, 0, 4.2, 0, lerp(0.7, 1.45, k));
    put(momRig, -3.2, 0, 7.8, 0.45); momRig.pose({ aLz: 0.9, aRz: 0.9 }); momRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(guy, 3.0, 0, 7.8, -0.45); guy.pose({ aLz: 0.9, aRz: 0.9 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(boxOf([shoeShop, momRig, guy]), { yaw: lerp(0.18, -0.1, k), pitch: 0.12, zoom: 1.15, roll: (hash(Math.floor(t * 20)) - 0.5) * 0.06, fov: 46 });
  }, ov: (u) => { if (u < 0.16) flash(0.7 * (1 - u / 0.16)); bigLabel('CRASH!!', 150, '#ff4d4d', 0.05, 84); } },

  // 23. အခုတော့ ငါတို့ တစ်မြို့လုံး (39.62 - 40.94)
  { t0: 39.62, t1: 40.94, label: 'TOWN SHOPS', fn: (u, t, k) => {
    acad.visible = false; mood('gold');
    put(shoeShop, 0, 0, -2.5, 0, 0.95);
    [EX[0], EX[1], EX[2]].forEach((r, i) => {
      put(r, (i - 1) * 1.9, 0, 2.2, PI);
      r.pose({ aLx: -0.6, aLz: 0.3 }); r.face({ eyes: 'happy', mouth: 'smile' });
    });
    return fit(boxOf([shoeShop, EX[0], EX[2]]), { yaw: lerp(-0.22, 0.2, k), pitch: 0.12, zoom: 1.16, fov: 46 });
  }, ov: () => bigLabel('OPEN NOW!', 148, '#ffd21f', -0.04, 74) },

  // 24. ဖိနပ်ရောင်းစားနေရပြီ။ (40.94 - END)
  { t0: 40.94, t1: END, label: 'SELLING SHOES', fn: (u, t, k) => {
    acad.visible = false; mood('gold');
    put(shoeShop, 0, 0, -2.4, 0, 0.95);
    put(momRig, -1.6, 0, 2.2, 0.15); momRig.pose({ aLx: -1.1, aLz: 0.35 }); momRig.face({ eyes: 'happy', mouth: 'grin' });
    attach(slipRed, momRig.hands[0], 0, 0.15, 0.25);
    put(guy, 0, 0, 2.4, 0); guy.pose({ aLx: -1.2, aRx: -1.2, aLz: 0.4, aRz: 0.4 }); guy.face({ eyes: 'happy', mouth: 'laugh' });
    put(dadRig, 1.6, 0, 2.2, -0.15); dadRig.pose({ aRx: -1.1, aRz: 0.35 }); dadRig.face({ eyes: 'happy', mouth: 'grin' });
    attach(slipBlue, dadRig.hands[1], 0, 0.15, 0.25);
    return fit(boxOf([shoeShop, momRig, guy, dadRig]), { yaw: lerp(-0.18, 0.18, k), pitch: 0.1, zoom: lerp(1.14, 1.28, k), fov: 46 });
  }, ov: () => bigLabel('SOLD!!', 148, '#6ee06e', 0.04, 84) },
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
