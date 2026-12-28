// ---------- Loud Chips (Burmese, 32 shots, AUDIO_DUR + 1.0s) ----------
const END = AUDIO_DUR + 1.0, DUR = END;
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

// Bouncy pop-up animation for SFX words only (auto Burmese/English font)
function sfxPop(text, u, y = 165, fill = '#ffd21f', rot = -0.05, maxPx = 76) {
  const g = octx;
  const isMM = /[\u1000-\u109F]/.test(text);
  let px = isMM ? Math.min(maxPx, 68) : maxPx;
  const fam = isMM ? '"Noto Sans Myanmar", InterB, sans-serif' : 'InterB, "Noto Sans Myanmar", Arial Black, sans-serif';
  const wt = isMM ? 700 : 900;
  const setF = () => { g.font = `${wt} ${px}px ${fam}`; };
  setF();
  while (g.measureText(text).width > W - 100 && px > 30) { px -= 3; setF(); }
  let sc = 1;
  if (u < 0.12) sc = 1.32 * ss(0, 0.12, u);
  else if (u < 0.24) sc = lerp(1.32, 1.0, ss(0.12, 0.24, u));
  else sc = 1 + Math.sin((u - 0.24) * 14) * 0.04;
  const tilt = rot + Math.sin(u * 12) * (u < 0.3 ? 0.08 : 0.025);
  g.save();
  g.translate(W / 2, y);
  g.rotate(tilt);
  g.scale(sc, sc);
  g.font = `${wt} ${px}px ${fam}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = Math.max(12, Math.round(px * 0.26));
  g.strokeStyle = '#121218';
  g.strokeText(text, 0, 0);
  g.fillStyle = fill;
  g.fillText(text, 0, 0);
  g.restore();
}

function nightTint(alpha = 0.22) {
  octx.fillStyle = `rgba(18, 28, 62, ${alpha})`;
  octx.fillRect(0, 0, W, H);
}

function soundRings(cx, cy, u, col = 'rgba(255,220,80,0.65)') {
  const g = octx;
  g.save(); g.strokeStyle = col; g.lineWidth = 8;
  for (let i = 0; i < 3; i++) {
    const p = (u * 2.1 + i * 0.33) % 1;
    g.globalAlpha = (1 - p) * 0.85;
    g.beginPath(); g.arc(cx, cy, 40 + p * 300, 0, 2 * PI); g.stroke();
  }
  g.restore();
}

// ---------- family & neighborhood cast (no mayor) ----------
const broRig = human({ name: 'bro', shirt: 0xf4c430, pants: 0x355c9a, hair: 0x3c2618, hairStyle: 'messy', skin: 0xf1c27d });
const sisRig = human({ name: 'sis', shirt: 0xa855f7, pants: 0x334155, hair: 0x261812, hairStyle: 'long', skin: 0xf3c892 });
const dadRig = human({ name: 'dad', shirt: 0x2e9e66, pants: 0x5c4738, hair: 0x3a2a20, hairStyle: 'slick', skin: 0xeab776 });
const uncleRig = human({ name: 'uncle', shirt: 0xd97706, pants: 0x374151, hair: 0x6b7280, hairStyle: 'slick', skin: 0xe8b578 });
[broRig, sisRig, dadRig, uncleRig].forEach(r => scene.add(r.root));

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

function makeDog(col = 0xb4783e) {
  const g = new THREE.Group();
  const bd = M(RB(0.65, 0.55, 1.05, 0.1), col, 0); bd.position.y = 0.6; g.add(bd);
  const hd = M(RB(0.62, 0.56, 0.62, 0.12), col, 0); hd.position.set(0, 1.05, 0.55); g.add(hd);
  const sn = M(RB(0.32, 0.22, 0.3, 0.06), 0xf3d4b0, 0); sn.position.set(0, 0.96, 0.9); g.add(sn);
  const ns = M(SPH(0.08, 8), 0x1a1a22, 0); ns.position.set(0, 1.02, 1.06); g.add(ns);
  for (const s of [-1, 1]) {
    const er = M(RB(0.14, 0.36, 0.22, 0.04), 0x7c4d25, 0); er.position.set(0.32 * s, 1.15, 0.5); er.rotation.z = 0.25 * s; g.add(er);
    const ey = M(SPH(0.07, 8), 0x111111, 0); ey.position.set(0.16 * s, 1.16, 0.86); g.add(ey);
  }
  for (const sx of [-0.2, 0.2]) for (const sz of [-0.34, 0.34]) {
    const lg = M(RB(0.18, 0.42, 0.18, 0.04), col, 0); lg.position.set(sx, 0.21, sz); g.add(lg);
  }
  const tl = M(RB(0.12, 0.42, 0.12, 0.04), col, 0); tl.position.set(0, 0.92, -0.58); tl.rotation.x = -0.55; g.add(tl);
  return prop(g);
}
const dogA = makeDog(0xb4783e), dogB = makeDog(0xf5f5f4), dogC = makeDog(0x52525b);

// ---------- props ----------
const speakerProp = prop(new THREE.Group());
{
  const bx = M(RB(1.4, 2.2, 1.1, 0.1), 0x1f2937, 0); bx.position.y = 1.1; speakerProp.add(bx);
  for (const [y, r] of [[1.6, 0.36], [0.75, 0.48]]) {
    const c = M(new THREE.CylinderGeometry(r, r, 0.14, 20), 0x374151, 0); c.rotation.x = PI / 2; c.position.set(0, y, 0.55); speakerProp.add(c);
    const cr = M(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.16, 16), 0xfacc15, 0); cr.rotation.x = PI / 2; cr.position.set(0, y, 0.57); speakerProp.add(cr);
  }
}
const candyProp = prop(new THREE.Group());
{
  const b = M(SPH(0.28, 12), 0xec4899, 0); candyProp.add(b);
  for (const s of [-1, 1]) { const w = M(new THREE.ConeGeometry(0.18, 0.3, 8), 0xf9a8d4, 0); w.rotation.z = s * PI / 2; w.position.x = 0.38 * s; candyProp.add(w); }
}
const iceBowl = prop(new THREE.Group());
{
  const bw = M(new THREE.CylinderGeometry(0.42, 0.24, 0.32, 16), 0xbae6fd, 0); iceBowl.add(bw);
  const sc = M(SPH(0.32, 12), 0xf9a8d4, 0); sc.position.y = 0.2; iceBowl.add(sc);
  const sp = M(RB(0.08, 0.52, 0.04, 0.015), 0xd1d5db, 0); sp.position.set(0.24, 0.35, 0); sp.rotation.z = -0.5; iceBowl.add(sp);
}
const chipBag = prop(new THREE.Group());
{
  const bg = M(RB(0.68, 0.92, 0.3, 0.1), 0xfacc15, 0); chipBag.add(bg);
  const lb = M(RB(0.54, 0.36, 0.32, 0.04), 0xef4444, 0); lb.position.y = 0.06; chipBag.add(lb);
  const tp = M(RB(0.7, 0.14, 0.26, 0.03), 0xef4444, 0); tp.position.y = 0.48; chipBag.add(tp);
}
const chipPiece = prop(M(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14), 0xf59e0b, 0));

function makeNoodleBowl() {
  const g = new THREE.Group();
  const bw = M(new THREE.CylinderGeometry(0.46, 0.26, 0.36, 18), 0xef4444, 0); g.add(bw);
  const br = M(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), 0xfbbf24, 0); br.position.y = 0.16; g.add(br);
  for (let i = 0; i < 4; i++) {
    const ch = M(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), 0x92400e, 0);
    ch.position.set(0.18 + (i % 2) * 0.08, 0.32, -0.05 + Math.floor(i / 2) * 0.1);
    ch.rotation.z = -0.6; g.add(ch);
  }
  return prop(g);
}
const noodleBowlA = makeNoodleBowl(), noodleBowlB = makeNoodleBowl();

const winShards = prop(new THREE.Group());
for (let i = 0; i < 16; i++) {
  const sh = M(RB(0.32 + hash(i) * 0.35, 0.24 + hash(i + 2) * 0.3, 0.06, 0.015), 0xbae6fd, 0);
  sh.position.set((hash(i + 1) - 0.5) * 3.8, 1.8 + (hash(i + 3) - 0.5) * 2.2, (hash(i + 5) - 0.5) * 2.2);
  sh.rotation.set(hash(i) * 5, hash(i + 2) * 5, hash(i + 4) * 5);
  winShards.add(sh);
}
const steamPuffs = prop(new THREE.Group());
for (let i = 0; i < 6; i++) {
  const pf = M(SPH(0.18 + hash(i) * 0.12, 10), 0xf8fafc, 0);
  pf.position.set((hash(i + 1) - 0.5) * 0.85, 0.25 + i * 0.24, 0);
  steamPuffs.add(pf);
}

// ---------- kitchen set ----------
const kitchen = new THREE.Group(); scene.add(kitchen);
const ceilingBulb = new THREE.Group();
const potProp = prop(new THREE.Group());
{
  const pt = M(new THREE.CylinderGeometry(0.68, 0.62, 0.68, 18), 0xef4444, 0); pt.position.y = 0.34; potProp.add(pt);
  const nd = M(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 16), 0xfbbf24, 0); nd.position.y = 0.66; potProp.add(nd);
}
{
  const fl = M(RB(15, 0.2, 13, 0.02), 0xd6d3d1, 0); fl.position.set(0, -0.1, 0); kitchen.add(fl);
  const bw = M(RB(15, 7.2, 0.3, 0.02), 0xfef3c7, 0); bw.position.set(0, 3.6, -5.2); kitchen.add(bw);
  const lw = M(RB(0.3, 7.2, 13, 0.02), 0xfde68a, 0); lw.position.set(-7.3, 3.6, 0); kitchen.add(lw);
  const rw = M(RB(0.3, 7.2, 13, 0.02), 0xfde68a, 0); rw.position.set(7.3, 3.6, 0); kitchen.add(rw);
  const wf = M(RB(3.0, 2.2, 0.16, 0.04), 0xffffff, 0); wf.position.set(3.4, 3.8, -5.02); kitchen.add(wf);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.75), basic(0x1e3a5f)); ws.position.set(3.4, 3.8, -4.92); kitchen.add(ws);
  const fr = M(RB(2.3, 4.8, 1.8, 0.12), 0xf8fafc, 0); fr.position.set(-3.2, 2.4, -4.0); kitchen.add(fr);
  const h1 = M(RB(0.12, 0.9, 0.14, 0.03), 0x9ca3af, 0); h1.position.set(-2.35, 3.5, -3.05); kitchen.add(h1);
  const h2 = M(RB(0.12, 1.2, 0.14, 0.03), 0x9ca3af, 0); h2.position.set(-2.35, 1.8, -3.05); kitchen.add(h2);
  const ctr = M(RB(4.6, 1.45, 1.6, 0.08), 0x92400e, 0); ctr.position.set(0.4, 0.72, -4.0); kitchen.add(ctr);
  const cab = M(RB(3.8, 2.1, 1.2, 0.08), 0xb45309, 0); cab.position.set(0.4, 3.9, -4.2); kitchen.add(cab);
  const cord = M(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), 0x1f2937, 0); cord.position.y = -0.9; ceilingBulb.add(cord);
  const blb = new THREE.Mesh(SPH(0.42, 14), basic(0xfef08a)); blb.position.y = -1.85; ceilingBulb.add(blb);
  ceilingBulb.position.set(0, 6.4, -1.0);
  kitchen.add(ceilingBulb);
}

// ---------- street world (with front + side windows) ----------
const streetWorld = new THREE.Group(); scene.add(streetWorld);
const litWins = [];
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon(0x4b7f48)); grass.rotation.x = -PI / 2; grass.receiveShadow = true; streetWorld.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11, 80), toon(0x374151)); road.rotation.x = -PI / 2; road.position.y = 0.02; road.receiveShadow = true; streetWorld.add(road);
  const hDefs = [[-8.5, -3.5, 0xf6e6c4, 0xb91c1c], [8.5, -3.5, 0xbae6fd, 0x1d4ed8], [-8.5, -13, 0xfde68a, 0x9a3412], [8.5, -13, 0xfbcfe8, 0x9d174d]];
  hDefs.forEach(([x, z, wall, rf]) => {
    const b = M(RB(6.6, 4.8, 6.2, 0.12), wall, 0); b.position.set(x, 2.4, z); streetWorld.add(b);
    const r = M(RB(7.4, 0.8, 7.0, 0.1), rf, 0); r.position.set(x, 5.1, z); streetWorld.add(r);
    const faceX = x < 0 ? x + 3.34 : x - 3.34;
    for (const wz of [z - 1.3, z + 1.3]) {
      const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.5), basic(0x1e293b));
      wn.rotation.y = x < 0 ? PI / 2 : -PI / 2; wn.position.set(faceX, 2.6, wz); streetWorld.add(wn); litWins.push(wn);
    }
    // front (+Z) windows so wide shots clearly glow!
    for (const wx of [x - 1.5, x + 1.5]) {
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), basic(0x1e293b));
      wf.position.set(wx, 2.6, z + 3.14); streetWorld.add(wf); litWins.push(wf);
    }
  });
}

// ---------- splitting clouds set ----------
const cloudWorld = new THREE.Group(); scene.add(cloudWorld);
const cloudL = new THREE.Group(), cloudR = new THREE.Group();
{
  for (const [cg, ox] of [[cloudL, -1.5], [cloudR, 1.5]]) {
    for (const [x, y, r] of [[0, 0, 1.8], [-1.3, -0.2, 1.2], [1.2, -0.1, 1.25], [0, 0.9, 1.3]]) {
      const m = M(SPH(r, 14), 0xffffff, 0); m.castShadow = false; m.position.set(x, y, 0); cg.add(m);
    }
    cg.position.set(ox, 8.2, -2.0); cloudWorld.add(cg);
  }
}

function hideCustom() {
  town.visible = true;
  acad.visible = true;
  clock.visible = false;
  sky.visible = true;
  banner.visible = false;
  kitchen.visible = false;
  streetWorld.visible = false;
  cloudWorld.visible = false;
  ceilingBulb.rotation.z = 0;
  litWins.forEach(w => w.material.color.setHex(0x1e293b));
}

// ---------- 32 shots timed to Burmese data.js (87.54s + 1.0s = 88.54s) ----------
const SHOT_LIST = [
  // 1. ဒီမြို့မှာ ညဘက် မုန့်ခိုးစားမိတိုင်း / ခြေသံနဲ့ အသံက / စပီကာကြီးလို ကျယ်လာတယ်။ (0.00 - 3.34)
  { t0: 0.00, t1: 3.34, label: 'RULE SPEAKER', fn: (u, t, k) => {
    acad.visible = false; mood('day');
    put(guy, -0.8, 0, 2.0, 0.15); guy.pose({ aLx: -0.9, aLz: 0.25 }); attach(chipBag, guy.hands[0], 0, 0.12, 0.22); guy.face({ mouth: 'grin', brow: 'up' });
    put(speakerProp, 1.15, 0, 1.6, -0.25, 1.05 + Math.sin(t * 14) * 0.04);
    return fit(boxOf([guy, speakerProp]), { yaw: lerp(-0.16, 0.14, k), pitch: 0.12, zoom: 1.18, fov: 42 });
  }, ov: (u) => { nightTint(0.2); soundRings(450, 560, u); } },

  // 2. တစ်ချက် လှမ်းလိုက်တာနဲ့ / ငလျင်လှုပ်သလို တုန်သွားတယ်။ (3.34 - 5.88)
  { t0: 3.34, t1: 5.88, label: 'EARTHQUAKE STEP', fn: (u, t, k) => {
    acad.visible = false; mood('day');
    put(guy, 0, 0, 2.0, 0); guy.pose({ lL: -0.55, aLz: 0.7, aRz: 0.7 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.22, -0.14, k), pitch: 0.06, zoom: 1.3, roll: (hash(Math.floor(t * 20)) - 0.5) * 0.06 });
  }, ov: (u) => { nightTint(0.2); shakeLines(); sfxPop('ဒုန်း!', u, 165, '#ffd21f', -0.05, 76); } },

  // 3. တစ်ည ညီလေးက သကြားလုံး / တစ်လုံး ခိုးစားမိတယ်။ (5.88 - 7.78)
  { t0: 5.88, t1: 7.78, label: 'BRO CANDY', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(broRig, 0, 0, -0.8, 0.1, 0.88); broRig.pose({ aLx: -1.15, aLz: 0.15 });
    attach(candyProp, broRig.hands[0], 0, 0.1, 0.22); broRig.face({ eyes: 'happy', mouth: 'grin' });
    return fit(boxOf([broRig]), { yaw: lerp(-0.22, 0.12, k), pitch: 0.08, zoom: 1.28 });
  }, ov: () => nightTint(0.2) },

  // 4. ကြွပ်! လို့ တစ်ချက် ဝါးလိုက်တာ / အိမ်က ပြတင်းပေါက်တွေ ကွဲကုန်တယ်။ (7.78 - 10.52)
  { t0: 7.78, t1: 10.52, label: 'WINDOW SHATTER', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(broRig, -0.8, 0, -0.8, 0.25, 0.88); broRig.pose({ aLz: 0.85, aRz: 0.85 }); broRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    put(winShards, 1.4, 0.6, -2.5 + k * 2.2, k * 1.4, 1.15);
    return fit(ptsBox([[-2.2, 0.4, -3.5], [3.2, 4.4, 0.2]]), { yaw: lerp(0.18, -0.1, k), pitch: 0.08, zoom: 1.14, roll: -0.06 });
  }, ov: (u) => { nightTint(0.18); if (u < 0.14) flash(0.55 * (1 - u / 0.14)); speed(W / 2, H * 0.36, 30); sfxPop('ကြွပ်!', u, 165, '#3fe0ff', 0.05, 76); } },

  // 5. နောက်တစ်ည အစ်မက ရေခဲမုန့် / ခိုးယူစားမိတယ်။ (10.52 - 12.36)
  { t0: 10.52, t1: 12.36, label: 'SIS ICE CREAM', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(sisRig, 0, 0, -0.8, -0.15); sisRig.pose({ aLx: -1.0, aRx: -0.85 });
    attach(iceBowl, sisRig.hands[0], 0, 0.1, 0.24); sisRig.face({ eyes: 'happy', mouth: 'smile' });
    return fit(boxOf([sisRig]), { yaw: lerp(0.22, -0.1, k), pitch: 0.08, zoom: 1.26 });
  }, ov: () => nightTint(0.2) },

  // 6. ဇွန်းလေး ပန်းကန်နဲ့ ထိလိုက်တာ (12.36 - 13.71)
  { t0: 12.36, t1: 13.71, label: 'SPOON CLINK', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(sisRig, 0, 0, -0.8, 0); sisRig.pose({ aLx: -1.05, aRx: -1.05 });
    attach(iceBowl, sisRig.hands[0], 0, 0.1, 0.24); sisRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(headBox(sisRig), { yaw: lerp(-0.18, 0.14, k), pitch: 0.04, zoom: 1.4 });
  }, ov: (u) => { nightTint(0.18); soundRings(W / 2, H * 0.45, u, 'rgba(120,220,255,0.75)'); sfxPop('ဒင်!', u, 165, '#3fe0ff', -0.05, 76); } },

  // 7. တစ်လမ်းလုံးက ခွေးတွေ ဟောင်ကုန်တယ်။ (13.71 - 15.25)
  { t0: 13.71, t1: 15.25, label: 'DOGS BARK', fn: (u, t, k) => {
    town.visible = false; streetWorld.visible = true; mood('day');
    put(dogA, -1.7, 0, -1.5, 0.2, 1.35); dogA.rotation.x = -0.25 + Math.sin(t * 14) * 0.12;
    put(dogB, 0, 0, -0.5, 0, 1.45); dogB.rotation.x = -0.28 + Math.cos(t * 14) * 0.12;
    put(dogC, 1.7, 0, -1.5, -0.2, 1.35); dogC.rotation.x = -0.25 + Math.sin(t * 15) * 0.12;
    return fit(boxOf([dogA, dogB, dogC]), { yaw: lerp(-0.18, 0.18, k), pitch: 0.14, zoom: 1.24 });
  }, ov: (u) => { nightTint(0.24); sfxPop('ဝုတ်!', u, 165, '#ffd21f', 0.05, 78); } },

  // 8. ဒါနဲ့ လူတွေက ... ရေတောင် မသောက်ရဲကြဘူး။ (15.25 - 18.14)
  { t0: 15.25, t1: 18.14, label: 'SCARED TOWN', fn: (u, t, k) => {
    acad.visible = false; mood('day');
    [EX[0], EX[1], EX[2]].forEach((r, i) => {
      put(r, (i - 1) * 1.65, 0, 1.8, (i - 1) * -0.2);
      r.pose({ aLx: -1.25, aRx: -1.25, aLz: 0.12, aRz: 0.12 }); r.face({ eyes: 'wide', mouth: 'flat', sweat: true });
    });
    return fit(boxOf([EX[0], EX[1], EX[2]]), { yaw: lerp(0.18, -0.18, k), pitch: 0.1, zoom: 1.18 });
  }, ov: () => nightTint(0.2) },

  // 9. ဒါပေမယ့် ဒီနေ့ည ... ငါ ဗိုက်အရမ်း ဆာလာတယ်။ (18.14 - 20.83)
  { t0: 18.14, t1: 20.83, label: 'MIDNIGHT HUNGRY', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -0.8, 0); guy.pose({ aLx: -0.75, aRx: -0.75, aLz: -0.15, aRz: -0.15, tx: 0.14 }); guy.face({ brow: 'sad', mouth: 'wavy', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(-0.2, 0.14, k), pitch: 0.08, zoom: 1.25 });
  }, ov: () => nightTint(0.26) },

  // 10. ဗိုက်ထဲကနေ အသံတွေ မြည်နေပြီ။ (20.83 - 22.08)
  { t0: 20.83, t1: 22.08, label: 'TUMMY GRUMBLE', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -0.8, 0); guy.pose({ aLx: -0.85, aRx: -0.85, aLz: -0.2, aRz: -0.2, tx: 0.18 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.18, -0.12, k), pitch: 0.06, zoom: 1.32 });
  }, ov: (u) => { nightTint(0.24); soundRings(W / 2, H * 0.5, u); } },

  // 11. မီးဖိုချောင်ထဲမှာ အာလူးကြော်ထုပ် ... သတိရသွားတယ်။ (22.08 - 25.02)
  { t0: 22.08, t1: 25.02, label: 'CHIPS DREAM', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(chipBag, 0, 2.2 + Math.sin(t * 4) * 0.15, -1.2, Math.sin(t * 2.5) * 0.35, 2.0);
    return fit(boxOf([chipBag]), { yaw: lerp(-0.2, 0.2, k), pitch: 0.08, zoom: 1.45 });
  } },

  // 12. ငါ ခြေဖျားထောက်ပြီး / တိတ်တိတ်လေး ဆင်းလာတယ်။ (25.02 - 27.11)
  { t0: 25.02, t1: 27.11, label: 'TIPTOE', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    const wk = Math.sin(t * 5) * 0.35;
    put(guy, lerp(-2.2, 0.4, k), 0, -1.4, 1.35); guy.pose({ lL: wk, lR: -wk, aLx: -0.6, aRx: -0.4 }); guy.face({ eyes: 'half', mouth: 'flat', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.18, -0.06, k), pitch: 0.1, zoom: 1.32 });
  }, ov: () => nightTint(0.26) },

  // 13. ဘယ်သူမှ မနိုးအောင် / အသက်တောင် အောင့်ထားတယ်။ (27.11 - 29.01)
  { t0: 27.11, t1: 29.01, label: 'HOLD BREATH', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -1.2, 0); guy.pose({ aLx: -1.1, aRx: -1.1, aLz: 0.2, aRz: 0.2 }); guy.face({ eyes: 'wide', mouth: 'flat', blush: true, sweat: true });
    return fit(headBox(guy), { yaw: lerp(-0.18, 0.16, k), pitch: 0.04, zoom: 1.4 });
  }, ov: () => nightTint(0.24) },

  // 14. ရေခဲသေတ္တာဘေးက ဗီရိုကို / ဖြည်းဖြည်းလေး ဖွင့်လိုက်တယ်။ (29.01 - 31.40)
  { t0: 29.01, t1: 31.40, label: 'OPEN CABINET', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0.3, 0, -2.5, PI - 0.15); guy.pose({ aLx: -1.7, aRx: -1.5 });
    return fit(ptsBox([[-3.8, 0, -4.8], [2.4, 5.2, -1.4]]), { yaw: lerp(0.22, -0.1, k), pitch: 0.1, zoom: 1.15 });
  }, ov: () => nightTint(0.24) },

  // 15. အာလူးကြော်ထုပ်လေး တွေ့ပြီ။ / စိတ်ထဲမှာ အရမ်း ပျော်သွားတယ်။ (31.40 - 34.29)
  { t0: 31.40, t1: 34.29, label: 'FOUND CHIPS', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -1.0, 0); guy.pose({ aLx: -1.55, aRx: -1.55, aLz: 0.25, aRz: 0.25 });
    put(chipBag, 0, 2.55 + Math.sin(t * 6) * 0.06, -0.45, 0, 1.0); guy.face({ eyes: 'happy', mouth: 'laugh', blush: true });
    return fit(boxOf([guy, chipBag]), { yaw: lerp(-0.2, 0.14, k), pitch: 0.06, zoom: 1.24 });
  }, ov: () => nightTint(0.14) },

  // 16. ဒီတစ်ထုပ်လေးပဲ ... မုန့်ထုပ်ကို ဖြည်းဖြည်းလေး ဆွဲဖွင့်လိုက်တယ်။ (34.29 - 38.83)
  { t0: 34.29, t1: 38.83, label: 'SLOWLY OPEN', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    const jit = Math.sin(t * 28) * 0.03 * k;
    put(guy, jit, 0, -1.0, 0); guy.pose({ aLx: -1.0, aRx: -1.0, aLz: 0.08 + k * 0.15, aRz: 0.08 + k * 0.15 });
    put(chipBag, 0, 1.55, -0.35, 0, 1.0 + k * 0.12); guy.face({ eyes: 'wide', mouth: 'flat', sweat: true });
    return fit(boxOf([guy, chipBag]), { yaw: lerp(0.18, -0.1, k), pitch: 0.06, zoom: 1.3 });
  }, ov: () => nightTint(0.2) },

  // 17. ဖောက်! လို့ မြည်လိုက်တာ / ဗုံးပေါက်သလို အကျယ်ကြီး မြည်သွားတယ်။ (38.83 - 41.88)
  { t0: 38.83, t1: 41.88, label: 'BAG POP BOOM', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, -0.35, 0, -1.0, 0.15); guy.pose({ aLz: 1.15, aRz: 1.15, tx: -0.22 }); guy.face({ eyes: 'wide', mouth: 'laugh', sweat: true });
    put(chipBag, 1.15, 2.25 + k * 0.75, -0.35, k * 4, 1.15);
    return fit(boxOf([guy, chipBag]), { yaw: lerp(-0.22, 0.14, k), pitch: 0.06, zoom: 1.24, roll: (hash(Math.floor(t * 22)) - 0.5) * 0.1 });
  }, ov: (u) => { if (u < 0.2) flash(0.8 * (1 - u / 0.2)); soundRings(W / 2, H * 0.4, u, 'rgba(255,210,40,0.85)'); speed(W / 2, H * 0.36, 40); sfxPop('ဖောက်!', u, 165, '#ff4d4d', -0.06, 80); } },

  // 18. ငါ လန့်ပြီး ခြေတစ်လှမ်း ဆုတ်လိုက်တာ / ဒုန်း! ကြမ်းပြင်ကြီး တုန်သွားတယ်။ (41.88 - 45.13)
  { t0: 41.88, t1: 45.13, label: 'STEP BACK SHAKE', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, lerp(-1.2, 0.2, ss(0, 0.4, k)), 0); guy.pose({ aLz: 0.9, aRz: 0.9, lL: -0.4 }); guy.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.24, -0.14, k), pitch: 0.1, zoom: 1.28, roll: (hash(Math.floor(t * 20)) - 0.5) * 0.08 });
  }, ov: (u) => { nightTint(0.18); shakeLines(); sfxPop('ဒုန်း!', u, 165, '#ffd21f', 0.05, 78); } },

  // 19. အာလူးကြော် တစ်ချပ် ကောက်ဝါးမိတော့ / ဂွပ်! လို့ မြည်လိုက်တာ (45.13 - 48.04)
  { t0: 45.13, t1: 48.04, label: 'GIANT CRUNCH', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -1.0, 0); guy.pose({ aLx: -1.45, aLz: 0.12 });
    attach(chipPiece, guy.hands[0], 0, 0.08, 0.14); guy.face({ eyes: 'wide', mouth: 'open', sweat: true });
    return fit(headBox(guy), { yaw: lerp(-0.18, 0.14, k), pitch: 0.04, zoom: 1.38, roll: (hash(Math.floor(t * 20)) - 0.5) * 0.06 });
  }, ov: (u) => { if (u < 0.14) flash(0.55 * (1 - u / 0.14)); soundRings(W / 2, H * 0.42, u, 'rgba(255,200,50,0.8)'); sfxPop('ဂွပ်!', u, 165, '#ff8a30', -0.05, 78); } },

  // 20. မိုးပေါ်က တိမ်တွေပါ ကွဲထွက်သွားတယ်။ (48.04 - 49.76)
  { t0: 48.04, t1: 49.76, label: 'CLOUDS SPLIT', fn: (u, t, k) => {
    town.visible = false; cloudWorld.visible = true; mood('day');
    cloudL.position.x = lerp(-1.2, -5.2, ss(0, 1, k));
    cloudR.position.x = lerp(1.2, 5.2, ss(0, 1, k));
    return fit(ptsBox([[-5.5, 6.2, -3], [5.5, 10.6, -1]]), { yaw: lerp(-0.12, 0.12, k), pitch: 0.02, zoom: 1.15 });
  }, ov: (u) => { nightTint(0.2); soundRings(W / 2, H * 0.36, u, 'rgba(255,255,255,0.7)'); sfxPop('ဝှစ်!', u, 165, '#3fe0ff', 0.05, 78); } },

  // 21. အိမ်နီးချင်း ဦးလေးက မီးဖွင့်ပြီး / ငလျင်လားလို့ အော်မေးတယ်။ (49.76 - 52.42)
  { t0: 49.76, t1: 52.42, label: 'UNCLE WAKES', fn: (u, t, k) => {
    town.visible = false; streetWorld.visible = true; mood('day');
    litWins[0].material.color.setHex(0xfef08a); litWins[1].material.color.setHex(0xfef08a);
    litWins[2].material.color.setHex(0xfef08a); litWins[3].material.color.setHex(0xfef08a);
    put(uncleRig, -4.4, 0, -2.2, 0.72); uncleRig.pose({ aLx: -1.6, aRx: -1.4 }); uncleRig.face({ eyes: 'wide', mouth: 'laugh' });
    return fit(ptsBox([[-6.5, 0, -5.5], [-2.4, 4.4, 0.4]]), { yaw: lerp(-0.22, 0.02, k), pitch: 0.08, zoom: 1.18 });
  }, ov: () => nightTint(0.14) },

  // 22. တစ်လမ်းလုံးက အိမ်တွေ / မီးတွေ အကုန် လင်းကုန်ပြီ။ (52.42 - 54.45)
  { t0: 52.42, t1: 54.45, label: 'STREET LIGHTS ON', fn: (u, t, k) => {
    town.visible = false; streetWorld.visible = true; mood('day');
    litWins.forEach((w, i) => w.material.color.setHex(k > i * 0.04 ? 0xfef08a : 0x1e293b));
    return fit(ptsBox([[-10.2, 0, -14], [10.2, 5.8, 0.5]]), { yaw: lerp(-0.18, 0.18, k), pitch: 0.24, zoom: 1.1, fov: 50 });
  }, ov: () => nightTint(0.2) },

  // 23. မိုးပေါ်က ငှက်တွေပါ လန့်ပြီး / ပျံပြေးကုန်ကြတယ်။ (54.45 - 56.76)
  { t0: 54.45, t1: 56.76, label: 'BIRDS FLEE', fn: (u, t, k) => {
    town.visible = false; streetWorld.visible = true; mood('day');
    const fx = lerp(-2.8, 3.6, k);
    put(birdA, fx, 8.6, 0, 1.45, 1.6); birdA.pose(Math.sin(t * 24) * 0.6);
    put(birdB, fx - 1.2, 9.6, -0.8, 1.45, 1.6); birdB.pose(Math.cos(t * 25) * 0.6);
    put(birdC, fx + 0.8, 7.8, 0.4, 1.45, 1.6); birdC.pose(Math.sin(t * 26) * 0.6);
    return fit(ptsBox([[-3.5, 6.8, -1.5], [3.5, 10.6, 1.5]]), { yaw: lerp(0.18, -0.12, k), pitch: -0.02, zoom: 1.18 });
  }, ov: (u) => { nightTint(0.22); sfxPop('ဝှစ်!', u, 165, '#3fe0ff', -0.05, 76); } },

  // 24. ငါလည်း ကြောက်ပြီး မုန့်ထုပ်ကို / နောက်မှာ ဝှက်ထားလိုက်တယ်။ (56.76 - 59.30)
  { t0: 56.76, t1: 59.30, label: 'HIDE CHIPS', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -1.0, 0); guy.pose({ aLx: 0.55, aRx: 0.55, aLz: 0.2, aRz: 0.2 });
    put(chipBag, 0.25, 1.35, -1.55, 0.2, 0.9); guy.face({ mouth: 'grin', sweat: true, brow: 'up' });
    return fit(boxOf([guy]), { yaw: lerp(-0.24, 0.22, k), pitch: 0.08, zoom: 1.28 });
  }, ov: () => nightTint(0.2) },

  // 25. အဲ့ဒီအချိန် လှေကားပေါ်ကနေ ... ဒုန်း! ဒုန်း! ဒုန်း! (59.30 - 63.46)
  { t0: 59.30, t1: 63.46, label: 'HEAVY FOOTSTEPS', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -0.6, -0.35); guy.pose({ aLz: 0.4, aRz: 0.4 }); guy.face({ eyes: 'wide', mouth: 'wavy', sweat: true });
    return fit(boxOf([guy]), { yaw: lerp(0.2, -0.14, k), pitch: 0.06, zoom: 1.3, roll: (hash(Math.floor(t * 16)) - 0.5) * 0.06 });
  }, ov: (u) => { nightTint(0.22); shakeLines(); sfxPop('ဒုန်း!', u, 165, '#ff4d4d', -0.05, 80); } },

  // 26. အဖေ ဆင်းလာပြီ။ / မျက်နှာကြီးက နီရဲနေတယ်။ (63.46 - 65.51)
  { t0: 63.46, t1: 65.51, label: 'ANGRY DAD', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(dadRig, 0, 0, -1.0, 0); dadRig.pose({ aLz: 0.65, aRz: 0.65, tx: 0.14 }); dadRig.face({ brow: 'angry', mouth: 'frown', blush: true });
    return fit(headBox(dadRig), { yaw: lerp(-0.18, 0.14, k), pitch: 0.02, zoom: 1.34 });
  }, ov: () => nightTint(0.1) },

  // 27. မီးဖိုချောင် မီးကို ဖွင့်လိုက်ပြီး ... ငါ့ကို စိုက်ကြည့်ပြီး မေးတယ်။ (65.51 - 70.56)
  { t0: 65.51, t1: 70.56, label: 'LIGHTS ON', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(dadRig, -0.95, 0, -1.1, 0.45); dadRig.pose({ aLz: 0.6, aRz: 0.6 }); dadRig.face({ brow: 'angry', mouth: 'open' });
    put(guy, 0.95, 0, -0.9, -0.45); guy.pose({ aLx: 0.45, aRx: 0.45 }); guy.face({ eyes: 'wide', mouth: 'wavy', sweat: true });
    return fit(boxOf([dadRig, guy]), { yaw: lerp(-0.2, 0.12, k), pitch: 0.08, zoom: 1.2 });
  }, ov: (u) => { if (u < 0.16) flash(0.6 * (1 - u / 0.16)); } },

  // 28. ငါ ချွေးတွေ ပြန်ပြီး ... အမှောင်ထဲကနေ အသံအကြီးကြီး ထွက်လာတယ်။ (70.56 - 74.81)
  { t0: 70.56, t1: 74.81, label: 'ABOUT TO LIE', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(guy, 0, 0, -0.9, 0); guy.pose({ aLx: -0.7, aRx: -0.7, aLz: 0.5, aRz: 0.5 }); guy.face({ eyes: 'wide', mouth: 'grin', sweat: true, brow: 'up' });
    return fit(headBox(guy), { yaw: lerp(0.2, -0.12, k), pitch: 0.04, zoom: 1.38 });
  } },

  // 29. ဂရူးးးး! လို့ မြည်လိုက်တာ / အိမ်က မီးလုံးတွေပါ ခါသွားတယ်။ (74.81 - 77.33)
  { t0: 74.81, t1: 77.33, label: 'DAD RUMBLE', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    ceilingBulb.rotation.z = Math.sin(t * 16) * 0.48;
    put(dadRig, -0.2, 0, -1.0, 0.1); dadRig.pose({ aLx: -0.9, aRx: -0.9, aLz: -0.15, aRz: -0.15 }); dadRig.face({ eyes: 'wide', mouth: 'o', sweat: true });
    return fit(ptsBox([[-2.2, 0.6, -2.0], [2.2, 5.4, 0.2]]), { yaw: lerp(-0.18, 0.14, k), pitch: 0.06, zoom: 1.15, roll: Math.sin(t * 22) * 0.05 });
  }, ov: (u) => { soundRings(W / 2, H * 0.48, u, 'rgba(255,140,40,0.85)'); sfxPop('ဂရူးးး!', u, 165, '#ff8a30', -0.05, 80); } },

  // 30. အဖေ့ဗိုက်က ထွက်လာတဲ့ / ဗိုက်ဆာသံကြီး ဖြစ်နေတယ်။ (77.33 - 79.37)
  { t0: 77.33, t1: 79.37, label: 'DAD HUNGRY', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(dadRig, 0, 0, -1.0, 0); dadRig.pose({ aLx: -0.85, aRx: -0.85, aLz: -0.15, aRz: -0.15, hz: 0.1 }); dadRig.face({ mouth: 'grin', blush: true, sweat: true });
    return fit(headBox(dadRig), { yaw: lerp(0.22, -0.1, k), pitch: 0.04, zoom: 1.4 });
  } },

  // 31. ငါရော အဖေရော ပြုံးလိုက်ကြတယ်။ / ခေါက်ဆွဲပြုတ် အိုးတစ်လုံး တည်လိုက်တယ်။ (79.37 - 84.95)
  { t0: 79.37, t1: 84.95, label: 'COOK NOODLES', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true;
    put(potProp, 0, 1.45, -3.5, 0, 1.15);
    put(steamPuffs, 0, 2.25 + Math.sin(t * 5) * 0.15, -3.5, t * 0.6, 1.0);
    put(dadRig, -1.2, 0, -1.6, 0.35); dadRig.pose({ aLx: -0.9, aLz: 0.35 }); dadRig.face({ eyes: 'happy', mouth: 'grin' });
    put(guy, 1.2, 0, -1.6, -0.35); guy.pose({ aRx: -0.9, aRz: 0.35 }); guy.face({ eyes: 'happy', mouth: 'laugh' });
    return fit(boxOf([dadRig, guy, potProp, steamPuffs]), { yaw: lerp(-0.2, 0.18, k), pitch: 0.1, zoom: 1.18 });
  } },

  // 32. အခုတော့ ညဘက်တိုင်း အဖေနဲ့ ငါ အတူတူ ခေါက်ဆွဲပြုတ် စားနေရပြီ။ (84.95 - END)
  { t0: 84.95, t1: END, label: 'EAT TOGETHER', fn: (u, t, k) => {
    town.visible = false; kitchen.visible = true; mood('gold');
    put(dadRig, -0.95, 0, -1.2, 0.25); dadRig.pose({ aLx: -1.1, aLz: 0.2 }); attach(noodleBowlA, dadRig.hands[0], 0, 0.1, 0.26); dadRig.face({ eyes: 'happy', mouth: 'laugh' });
    put(guy, 0.95, 0, -1.2, -0.25); guy.pose({ aRx: -1.1, aRz: 0.2 }); attach(noodleBowlB, guy.hands[1], 0, 0.1, 0.26); guy.face({ eyes: 'happy', mouth: 'laugh' });
    return fit(boxOf([dadRig, guy]), { yaw: lerp(-0.18, 0.18, k), pitch: 0.08, zoom: lerp(1.16, 1.3, k) });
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
