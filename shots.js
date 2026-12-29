// ==================== INVINCIBLE (1920x1080 2.5D Cartoon-in-3D-Room) ====================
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
  c.pos.x += Math.sin(t * 71) * amp;
  c.pos.y += Math.cos(t * 63) * amp * 0.7;
  return c;
}
function setSkyBg(top, mid, bot, ambCol, ambInt, sunCol, sunInt, sunPos, exp = 1.15) {
  const tex = canvasTex(16, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, top); gr.addColorStop(0.45, mid); gr.addColorStop(0.55, bot); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  sky.material.map = tex; sky.material.needsUpdate = true;
  hemi.color.set(ambCol); hemi.groundColor.set(0x6d5c78); hemi.intensity = ambInt;
  sun.color.set(sunCol); sun.intensity = sunInt; sun.position.set(...sunPos); sun.target.position.set(0, 0, 0);
  renderer.toneMappingExposure = exp;
}
const BG_PRESETS = {
  bright: ['#5db5ff', '#a8dbff', '#f0f9ff', 0xffffff, 1.35, 0xfff8e8, 2.0, [14, 24, 18], 1.16],
  room:   ['#8fc4c8', '#bfe0e2', '#e8f4f2', 0xffffff, 1.48, 0xfff9f0, 1.6, [10, 18, 16], 1.18],
  warm:   ['#f2b382', '#fbd4a4', '#fff0d8', 0xfff3e0, 1.38, 0xffd39c, 1.9, [12, 16, 14], 1.16],
  canyon: ['#f29963', '#f8c494', '#ffedd0', 0xffe8cc, 1.30, 0xffc686, 2.2, [-16, 22, 12], 1.16],
  storm:  ['#252c4b', '#3f4a75', '#6874a0', 0xb6c5ff, 1.10, 0xd8e4ff, 1.4, [-12, 26, 14], 1.12],
  rain:   ['#3a4e6e', '#5a7396', '#8ca4c0', 0xd6e6ff, 1.18, 0xe8f2ff, 1.3, [10, 22, 12], 1.12],
  fire:   ['#3b1c24', '#8e3222', '#ef7638', 0xffc5a0, 1.12, 0xff9248, 1.9, [8, 16, 14], 1.14],
  night:  ['#161b36', '#28325e', '#46548a', 0xc4d2ff, 1.05, 0xdce6ff, 1.25, [10, 20, 18], 1.12],
  dawn:   ['#4d5c94', '#c27a92', '#ffd2aa', 0xffe4d8, 1.28, 0xffbe88, 1.95, [-14, 10, 16], 1.15],
};
const setMood = k => setSkyBg(...(BG_PRESETS[k] || BG_PRESETS.bright));

// Bouncy spring SFX pop (SFX words only — NO reaction pop-up text!)
function sfxPop(text, u, y = 165, fill = '#ffe038', rot = -0.07, maxPx = 112) {
  if (u < 0 || u > 1) return;
  const sc = u < 0.16 ? lerp(0, 1.34, u / 0.16)
           : u < 0.30 ? lerp(1.34, 0.96, (u - 0.16) / 0.14)
           : u < 0.42 ? lerp(0.96, 1.02, (u - 0.30) / 0.12)
           : u > 0.80 ? lerp(1.0, 0.0, (u - 0.80) / 0.20) : 1.0;
  const wob = Math.sin(u * 26) * 0.05 * Math.max(0, 1 - u * 1.4);
  const g = octx;
  g.save();
  g.translate(W / 2, y);
  g.rotate(rot + wob);
  g.scale(sc, sc);
  let px = maxPx;
  g.font = `900 ${px}px InterB, Arial Black, sans-serif`;
  while (g.measureText(text).width > W - 120 && px > 40) {
    px -= 4; g.font = `900 ${px}px InterB, Arial Black, sans-serif`;
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = Math.max(12, px * 0.22); g.strokeStyle = '#31215a';
  g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0);
  g.restore();
}
function drawRain(t, alpha = 0.42, n = 90) {
  const g = octx;
  g.save(); g.strokeStyle = `rgba(210,235,255,${alpha})`; g.lineWidth = 2.4; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = ((hash(i * 3.1) * W + t * 180) % W);
    const y = ((hash(i * 7.7) * H + t * 1350) % (H + 80)) - 40;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 36); g.stroke();
  }
  g.restore();
}
function softTint(rgba) {
  octx.fillStyle = rgba; octx.fillRect(0, 0, W, H);
}

// ---------- custom 2.5D cute cartoon cast ----------
const C_HERO_KID = human({ name: 'kid', skin: 0xfff8fa, shirt: 0x4b8ef5, pants: 0x434d7a, shoe: 0x3b4266, hair: 0x5c382a, hairStyle: 'messy' });
const C_BULLY = human({ name: 'bully', skin: 0xffe9dc, shirt: 0xf07a3c, pants: 0x4a455a, hair: 0x3e2a20, hairStyle: 'cap', capCol: 0xe64848 });
const C_TEEN = human({ name: 'teen', skin: 0xfff8fa, shirt: 0x3d82d6, hoodie: 0x2c60a8, pants: 0x3a4060, hair: 0x5c382a, hairStyle: 'messy' });
const C_TEEN_ZAP = human({ name: 'teenzap', skin: 0xfff8fa, shirt: 0x3d82d6, hoodie: 0x2c60a8, pants: 0x3a4060, hair: 0x5c382a, hairStyle: 'none' });
{
  // fluffy dandelion hair card for lightning scene!
  const dzTex = canvasTex(360, 320, (g, cw, ch) => {
    outlineShape(g, () => {
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * 2 * PI;
        const r = i % 2 === 0 ? 148 : 112;
        const x = cw / 2 + Math.cos(a) * r, y = ch / 2 + Math.sin(a) * r * 0.9;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
    }, '#5c382a', DEF_OUT, 12, () => {
      g.fillStyle = 'rgba(255,245,180,0.22)'; g.beginPath(); g.arc(cw * 0.38, ch * 0.35, 58, 0, 2 * PI); g.fill();
    });
  });
  C_TEEN_ZAP.head.add(cardMesh(dzTex, 1.95, 1.72, { y: 0.72, z: -0.02 }));
}
const C_HERO = human({ name: 'hero', skin: 0xfff8fa, shirt: 0x3d6fc8, sweater: true, pants: 0x313854, shoe: 0x282d46, hair: 0x5c382a, hairStyle: 'messy', longSleeve: true });
const C_HERO_TORN = human({ name: 'herotorn', skin: 0xf4eef2, shirt: 0x45536e, sweater: true, pants: 0x2e334a, shoe: 0x282d46, hair: 0x4f3024, hairStyle: 'messy', longSleeve: true });
const C_MOM = human({ name: 'mom', skin: 0xfff5f5, shirt: 0xc28be8, sweater: true, pants: 0x564d78, hair: 0x6e3f32, hairStyle: 'long', longSleeve: true });
const C_DAD = human({ name: 'dad', skin: 0xffefe6, shirt: 0x5c8f6e, sweater: true, pants: 0x43485e, hair: 0x382824, hairStyle: 'slick', glasses: 0xdca024, mustache: 0x382824, longSleeve: true });
const C_DOC = human({ name: 'doc', skin: 0xfff2ee, shirt: 0xf6f8fc, sweater: true, pants: 0x546888, hair: 0xe6e4f2, hairStyle: 'grandpa', glasses: 0xdca024, beard: 0xeae8f4, longSleeve: true });
const C_MAYA = human({ name: 'maya', skin: 0xffeef0, shirt: 0x3cb8b2, pants: 0x2f7d86, shoe: 0x31215a, hair: 0x2b2042, hairStyle: 'bun', longSleeve: true });
const C_MAYA_OLD = human({ name: 'mayaold', skin: 0xf8e9e8, shirt: 0xb68cb8, sweater: true, pants: 0x4c4c6a, hair: 0xd2d4e4, hairStyle: 'bun', glasses: 0xdca024, longSleeve: true });
const C_KELLER = human({ name: 'keller', skin: 0xf6edf4, shirt: 0x32344c, sweater: true, pants: 0x26283e, shoe: 0x1d1f32, hair: 0x868a9c, hairStyle: 'slick', glasses: 0xc0c8dc, longSleeve: true });
const C_SCI = human({ name: 'sci', skin: 0xfff4f0, shirt: 0xf4f6fc, pants: 0x4a556e, hair: 0x5e3b2e, hairStyle: 'messy', glasses: 0x8aa4c8, longSleeve: true });
const C_RICH = human({ name: 'rich', skin: 0xffeae0, shirt: 0x8f3448, pants: 0x2e2a3c, hair: 0x2d2432, hairStyle: 'slick', hat: 'top', sash: 0xf2c94c, longSleeve: true });
const C_COP = human({ name: 'cop', skin: 0xfff0ea, shirt: 0x33538c, pants: 0x273b66, hair: 0x3a2a24, hairStyle: 'cap', capCol: 0x284374, longSleeve: true });

function makeFirefighter(i) {
  const r = human({ name: 'ff' + i, skin: 0xffe8da, shirt: 0x2f3448, sash: 0xf5d038, pants: 0x282d40, hair: 0x2a1e18, hairStyle: 'cap', capCol: 0xd93f3b, longSleeve: true });
  return r;
}
const C_FF1 = makeFirefighter(1), C_FF2 = makeFirefighter(2), C_FF3 = makeFirefighter(3);

// Register all custom cast into scene
const CAST = [C_HERO_KID, C_BULLY, C_TEEN, C_TEEN_ZAP, C_HERO, C_HERO_TORN, C_MOM, C_DAD, C_DOC, C_MAYA, C_MAYA_OLD, C_KELLER, C_SCI, C_RICH, C_COP, C_FF1, C_FF2, C_FF3];
CAST.forEach(a => scene.add(a.root));

// ---------- reusable 3D prop helpers ----------
const matBox = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.06) => {
  const m = M(RB(w, h, d, r), c, 0); m.position.set(x, y, z); return m;
};
const tileFloor = (w, d, c1 = '#e8f0f4', c2 = '#cde0e8', rep = 10) => {
  const tex = canvasTex(256, 256, (g, cw, ch) => {
    g.fillStyle = c1; g.fillRect(0, 0, cw, ch);
    g.fillStyle = c2; g.fillRect(0, 0, cw / 2, ch / 2); g.fillRect(cw / 2, ch / 2, cw / 2, ch / 2);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep, rep);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }));
  m.rotation.x = -PI / 2; m.receiveShadow = true; return m;
};
const paneledWall = (w, h, topCol = 0x7cb6b8, botCol = 0xe8c4b0) => {
  const g = new THREE.Group();
  const top = matBox(w, h * 0.62, 0.25, topCol, 0, h * 0.69, 0, 0.02); g.add(top);
  const bot = matBox(w, h * 0.38, 0.28, botCol, 0, h * 0.19, 0.01, 0.02); g.add(bot);
  const rail = matBox(w + 0.04, 0.16, 0.34, 0xfff8f0, 0, h * 0.38, 0.02, 0.03); g.add(rail);
  return g;
};
function makeBicycle(folded = false) {
  const g = new THREE.Group();
  const col = 0x4b87d9;
  const wh = (x, y, rz = 0) => {
    const w = M(new THREE.TorusGeometry(0.45, 0.07, 10, 22), 0x31215a, 0);
    w.position.set(x, y, 0); w.rotation.y = rz; return w;
  };
  if (!folded) {
    g.add(wh(-0.72, 0.45), wh(0.72, 0.45));
    const f1 = matBox(1.3, 0.1, 0.1, col, 0, 0.75, 0); f1.rotation.z = 0.08; g.add(f1);
    const f2 = matBox(0.1, 0.9, 0.1, col, 0.58, 0.85, 0); f2.rotation.z = 0.2; g.add(f2);
    const hb = matBox(0.1, 0.1, 0.75, 0x31215a, 0.52, 1.32, 0); g.add(hb);
    const st = matBox(0.32, 0.09, 0.22, 0x31215a, -0.34, 1.05, 0); g.add(st);
  } else {
    g.add(wh(-0.22, 0.38, 0.6), wh(0.24, 0.42, -0.5));
    const f1 = matBox(0.75, 0.14, 0.14, col, 0, 0.58, 0.1); f1.rotation.set(0.3, 0.4, 0.9); g.add(f1);
    const f2 = matBox(0.68, 0.12, 0.12, 0x8ea4d0, 0.1, 0.7, -0.08); f2.rotation.set(-0.4, -0.2, -0.7); g.add(f2);
  }
  return g;
}
function makeNeedle(bent = false) {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 14), 0xdceeff, 0));
  const pl = M(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), 0x4ca6ef, 0); pl.position.y = 0.56; g.add(pl);
  if (!bent) {
    const tip = M(new THREE.CylinderGeometry(0.02, 0.03, 0.65, 10), 0xc4ccd8, 0); tip.position.y = -0.8; g.add(tip);
  } else {
    const s1 = M(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 10), 0xc4ccd8, 0); s1.position.set(0.06, -0.58, 0); s1.rotation.z = 0.5; g.add(s1);
    const s2 = M(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 10), 0xc4ccd8, 0); s2.position.set(-0.04, -0.76, 0); s2.rotation.z = -1.1; g.add(s2);
    const s3 = M(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 10), 0xc4ccd8, 0); s3.position.set(0.14, -0.92, 0); s3.rotation.z = 1.2; g.add(s3);
  }
  return g;
}
function makeEggCarton() {
  const g = new THREE.Group();
  g.add(matBox(0.75, 0.22, 0.42, 0xe8d8b8, 0, 0.11, 0, 0.04));
  for (let i = -1; i <= 1; i++) {
    const e = M(SPH(0.11, 12), 0xfffaf0, 0); e.scale.set(0.9, 1.15, 0.9); e.position.set(i * 0.22, 0.26, 0); g.add(e);
  }
  return g;
}
function makeMug(whole = true) {
  const g = new THREE.Group();
  if (whole) {
    const cup = M(new THREE.CylinderGeometry(0.22, 0.20, 0.44, 18), 0x5ba8f0, 0); cup.position.y = 0.22; g.add(cup);
    const hd = M(new THREE.TorusGeometry(0.13, 0.04, 8, 16, PI), 0x5ba8f0, 0); hd.rotation.z = -PI / 2; hd.position.set(0.2, 0.22, 0); g.add(hd);
  } else {
    for (let i = 0; i < 12; i++) {
      const a = hash(i + 3) * 2 * PI, r = 0.25 + hash(i + 9) * 0.85;
      const sh = M(RB(0.2 + hash(i) * 0.16, 0.05, 0.18 + hash(i + 2) * 0.14, 0.015), i % 3 ? 0x5ba8f0 : 0xffffff, 0);
      sh.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.7);
      sh.rotation.y = hash(i + 5) * 6; g.add(sh);
    }
  }
  return g;
}
function makeBadge() {
  const g = new THREE.Group();
  g.add(matBox(0.95, 0.62, 0.08, 0x222334, 0, 0.04, 0, 0.05));
  g.add(matBox(0.32, 0.36, 0.09, 0xd8aa38, -0.22, 0.05, 0.01, 0.04));
  g.add(matBox(0.42, 0.07, 0.09, 0xe8edf4, 0.2, 0.14, 0.01, 0.02));
  g.add(matBox(0.36, 0.06, 0.09, 0x9aa4bc, 0.18, -0.02, 0.01, 0.02));
  return g;
}
function makeBandage() {
  const g = new THREE.Group();
  g.add(matBox(0.72, 0.28, 0.05, 0x3da8ff, 0, 0, 0, 0.08));
  g.add(matBox(0.24, 0.24, 0.06, 0xd8f0ff, 0, 0, 0.005, 0.04));
  return g;
}

// ---------- 11 real 3D sets ----------
const SETS = {};
function regSet(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); return SETS[name] = g; }

// 1) HILL & BRICK WALL
const S_HILL = regSet('hill');
let hillWallIntact, hillWallBroken, hillBike, hillBikeFold;
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), toon(0x7ac868)); g.rotation.x = -PI / 2; g.receiveShadow = true; S_HILL.add(g);
  const road = matBox(8.5, 0.08, 52, 0x626a7d, 0, 0.04, -2, 0.02); S_HILL.add(road);
  for (let i = -8; i < 8; i++) S_HILL.add(matBox(0.28, 0.09, 1.8, 0xfff8d8, 0, 0.05, i * 3.2, 0.01));
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? -9 : 9, z = -14 + Math.floor(i / 2) * 11;
    const h = matBox(5.2, 4.4, 4.6, [0xf6b8a8, 0xaad8f4, 0xf6de8a][i % 3], x, 2.2, z, 0.14); S_HILL.add(h);
    const rf = matBox(5.6, 0.7, 5.0, 0xc8645c, x, 4.7, z, 0.1); S_HILL.add(rf);
  }
  const makeWall = broken => {
    const w = new THREE.Group(); w.position.set(0, 0, -9);
    for (let r = 0; r < 6; r++) for (let c = -4; c <= 4; c++) {
      if (broken && r < 4 && Math.abs(c) < 2) continue;
      const b = matBox(1.18, 0.62, 0.72, (r + c) % 2 ? 0xc85d4b : 0xb85242, c * 1.24 + (r % 2) * 0.3, 0.32 + r * 0.66, 0, 0.05);
      w.add(b);
    }
    if (broken) for (let i = 0; i < 16; i++) {
      const b = matBox(0.9, 0.48, 0.56, i % 2 ? 0xc85d4b : 0xb85242, (hash(i) - 0.5) * 4.8, 0.24, -1.6 - hash(i + 4) * 3.2, 0.05);
      b.rotation.set(hash(i + 2) * 0.3, hash(i + 3) * 3, 0); w.add(b);
    }
    return w;
  };
  hillWallIntact = makeWall(false); S_HILL.add(hillWallIntact);
  hillWallBroken = makeWall(true); S_HILL.add(hillWallBroken);
  hillBike = makeBicycle(false); S_HILL.add(hillBike);
  hillBikeFold = makeBicycle(true); S_HILL.add(hillBikeFold);
}

// 2) CLINIC / EXAM ROOM
const S_CLINIC = regSet('clinic');
let clinicNeedles, clinicScan;
{
  S_CLINIC.add(tileFloor(22, 18, '#f0f8fa', '#cce6ec', 10));
  const bw = paneledWall(22, 8.5, 0x7cb8b6, 0xe8c4b0); bw.position.set(0, 0, -6); S_CLINIC.add(bw);
  const lw = paneledWall(18, 8.5, 0x7cb8b6, 0xe8c4b0); lw.rotation.y = PI / 2; lw.position.set(-10, 0, 0); S_CLINIC.add(lw);
  const rw = paneledWall(18, 8.5, 0x7cb8b6, 0xe8c4b0); rw.rotation.y = -PI / 2; rw.position.set(10, 0, 0); S_CLINIC.add(rw);
  // exam bed
  S_CLINIC.add(matBox(4.2, 0.4, 2.0, 0xffffff, 0, 1.0, -2.5, 0.08));
  S_CLINIC.add(matBox(4.0, 0.7, 1.7, 0xb8ccd8, 0, 0.45, -2.5, 0.05));
  S_CLINIC.add(matBox(1.0, 0.25, 1.6, 0xd8f0ff, -1.5, 1.32, -2.5, 0.08));
  // poster + door + sign
  const sg = sign('CHECK-UP CLINIC', 5.2, 1.05, '#ffffff', '#31215a', 110); sg.position.set(-5.0, 5.2, -5.78); S_CLINIC.add(sg);
  clinicScan = sign('SCAN: 100% CLEAN', 4.6, 2.8, '#1e2c44', '#6ee8ff', 92); clinicScan.position.set(5.2, 4.4, -5.78); S_CLINIC.add(clinicScan);
  // needle tray
  const tray = matBox(2.4, 0.14, 1.4, 0xd8e4ee, 2.3, 1.3, 0.2, 0.04); S_CLINIC.add(tray);
  S_CLINIC.add(matBox(0.16, 1.26, 0.16, 0x8ea0b2, 2.3, 0.63, 0.2, 0.03));
  clinicNeedles = new THREE.Group(); clinicNeedles.position.set(2.3, 1.8, 0.2); S_CLINIC.add(clinicNeedles);
  // cute hanging star string lights
  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(SPH(0.14, 10), basic(0xfff4b0)); bulb.position.set(i * 1.9, 6.8 - Math.cos(i * 0.4) * 0.3, -5.5); S_CLINIC.add(bulb);
  }
}

// 3) COZY KITCHEN / HOME / CAFE
const S_HOME = regSet('home');
let homeMug, homeShards, homeNapkin, homeTable, homeBandage, homeKettle;
{
  S_HOME.add(tileFloor(22, 18, '#f8e6ce', '#ecd0aa', 8));
  const bw = paneledWall(22, 8.2, 0xf6de98, 0xe8b98c); bw.position.set(0, 0, -6); S_HOME.add(bw);
  const lw = paneledWall(18, 8.2, 0xf6de98, 0xe8b98c); lw.rotation.y = PI / 2; lw.position.set(-10, 0, 0); S_HOME.add(lw);
  const rw = paneledWall(18, 8.2, 0xf6de98, 0xe8b98c); rw.rotation.y = -PI / 2; rw.position.set(10, 0, 0); S_HOME.add(rw);
  // sunny window
  const win = matBox(4.8, 3.0, 0.16, 0x9edbff, 0, 4.7, -5.78, 0.08); S_HOME.add(win);
  S_HOME.add(matBox(5.1, 0.22, 0.28, 0xffffff, 0, 6.2, -5.74, 0.04));
  S_HOME.add(matBox(5.1, 0.22, 0.28, 0xffffff, 0, 3.2, -5.74, 0.04));
  S_HOME.add(matBox(0.2, 3.1, 0.24, 0xffffff, 0, 4.7, -5.74, 0.03));
  // kitchen counter + table
  S_HOME.add(matBox(9.0, 1.45, 1.6, 0xffffff, 0, 0.72, -4.7, 0.08));
  S_HOME.add(matBox(9.3, 0.16, 1.8, 0xc89a72, 0, 1.48, -4.7, 0.04));
  homeTable = new THREE.Group(); homeTable.position.set(0, 0, -0.2);
  homeTable.add(matBox(4.2, 0.2, 2.0, 0xc88a58, 0, 1.15, 0, 0.06));
  for (const sx of [-1.7, 1.7]) for (const sz of [-0.75, 0.75]) homeTable.add(matBox(0.2, 1.15, 0.2, 0x8e5c38, sx, 0.57, sz, 0.03));
  S_HOME.add(homeTable);
  homeMug = makeMug(true); S_HOME.add(homeMug);
  homeShards = makeMug(false); S_HOME.add(homeShards);
  homeBandage = makeBandage(); S_HOME.add(homeBandage);
  homeNapkin = sign('REDIRECT WEIGHT ->', 3.4, 2.0, '#fffbf0', '#31215a', 76); S_HOME.add(homeNapkin);
  homeKettle = new THREE.Group();
  const kb = M(SPH(0.45, 16), 0xd4dde8, 0); kb.scale.set(1.1, 0.85, 1.1); kb.position.y = 0.4; homeKettle.add(kb);
  const kh = M(new THREE.TorusGeometry(0.32, 0.06, 8, 16, PI), 0x31215a, 0); kh.position.y = 0.75; homeKettle.add(kh);
  const ks = M(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 10), 0xd4dde8, 0); ks.rotation.z = -0.9; ks.position.set(0.5, 0.5, 0); homeKettle.add(ks);
  S_HOME.add(homeKettle);
}

// 4) SCHOOL GYM
const S_GYM = regSet('gym');
let gymDoor, gymBall;
{
  S_GYM.add(tileFloor(26, 20, '#e8bc80', '#dfa964', 8));
  const bw = paneledWall(26, 9.5, 0xe8f0f6, 0x6ea8c8); bw.position.set(0, 0, -7); S_GYM.add(bw);
  const lw = paneledWall(20, 9.5, 0xe8f0f6, 0x6ea8c8); lw.rotation.y = PI / 2; lw.position.set(-12, 0, 0); S_GYM.add(lw);
  const rw = paneledWall(20, 9.5, 0xe8f0f6, 0x6ea8c8); rw.rotation.y = -PI / 2; rw.position.set(12, 0, 0); S_GYM.add(rw);
  // center line + hoop
  const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 18), basic(0xffffff)); ln.rotation.x = -PI / 2; ln.position.y = 0.02; S_GYM.add(ln);
  S_GYM.add(matBox(3.4, 2.2, 0.14, 0xffffff, 0, 6.2, -6.4, 0.04));
  const exSg = sign('EXIT', 2.4, 0.85, '#2ca85c', '#ffffff', 180); exSg.position.set(7.5, 5.1, -6.78); S_GYM.add(exSg);
  S_GYM.add(matBox(2.5, 4.4, 0.25, 0x31215a, 7.5, 2.2, -6.82, 0.04)); // dark doorway
  gymDoor = matBox(2.3, 4.2, 0.18, 0xb8c8d8, 7.5, 2.1, -6.68, 0.04); S_GYM.add(gymDoor);
  gymBall = M(SPH(0.42, 18), 0xec4848, 0); S_GYM.add(gymBall);
}

// 5) LIMESTONE CANYON
const S_CANYON = regSet('canyon');
let canyonCrater;
{
  const low = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), toon(0xd8a876)); low.rotation.x = -PI / 2; low.position.y = -0.02; low.receiveShadow = true; S_CANYON.add(low);
  // high cliff ledge on left
  S_CANYON.add(matBox(14, 10, 14, 0xd98f5c, -10.5, 5.0, -4, 0.2));
  S_CANYON.add(matBox(14.2, 1.2, 14.2, 0xe8b27c, -10.5, 10.2, -4, 0.18));
  // back layered cliffs
  S_CANYON.add(matBox(40, 16, 6, 0xc87a4e, 4, 8, -18, 0.25));
  S_CANYON.add(matBox(30, 11, 5, 0xde9a66, 12, 5.5, -14, 0.25));
  // cute impact crater
  canyonCrater = new THREE.Group(); canyonCrater.position.set(2.5, 0.05, -2.5);
  const ring = M(new THREE.TorusGeometry(1.75, 0.36, 10, 28), 0xc88e5c, 0); ring.rotation.x = PI / 2; canyonCrater.add(ring);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.65, 24), basic(0x8e5c3a)); hole.rotation.x = -PI / 2; hole.position.y = 0.02; canyonCrater.add(hole);
  S_CANYON.add(canyonCrater);
}

// 6) STORMY HILLTOP
const S_HILLTOP = regSet('hilltop');
let hilltopBolt, hilltopPhone;
{
  const g = M(SPH(26, 28), 0x4b7858, 0); g.scale.set(1.2, 0.35, 1.0); g.position.y = -8.6; S_HILLTOP.add(g);
  hilltopBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 22, 10), basic(0xfff59a)); hilltopBolt.position.set(0, 11.5, 0); S_HILLTOP.add(hilltopBolt);
  hilltopPhone = matBox(0.56, 0.92, 0.12, 0x26262e, 0, 1.5, 0, 0.06); S_HILLTOP.add(hilltopPhone);
}

// 7) RAINY CROSSWALK
const S_CROSS = regSet('cross');
let crossTruck, crossTruckDent, crossAmbu, crossEggs;
{
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), toon(0x465066)); rd.rotation.x = -PI / 2; rd.receiveShadow = true; S_CROSS.add(rd);
  for (let i = -3; i <= 3; i++) S_CROSS.add(matBox(0.95, 0.04, 5.2, 0xf2f4f8, i * 1.65, 0.03, 0, 0.01));
  S_CROSS.add(matBox(60, 0.3, 12, 0xa8b0c0, 0, 0.15, -10.5, 0.04)); // sidewalk
  for (let i = -2; i <= 2; i++) S_CROSS.add(matBox(7, 8, 5, [0x7c8ca8, 0xa88a96, 0x86a89c, 0xa89c80, 0x7084a4][i + 2], i * 8, 4, -14.5, 0.12));
  const makeTruck = dented => {
    const t = new THREE.Group();
    t.add(matBox(3.4, 2.5, 2.6, 0xf6c94c, -1.8, 1.65, 0, 0.14)); // box
    t.add(matBox(1.8, 1.9, 2.4, 0xffffff, 0.9, 1.35, 0, 0.12)); // cab
    t.add(matBox(0.3, 0.45, dented ? 1.8 : 2.5, dented ? 0x626c82 : 0x9aa4b8, dented ? 1.68 : 1.92, 0.65, 0, 0.06));
    if (dented) {
      const dent = matBox(0.45, 0.7, 0.95, 0x3a4256, 1.82, 0.72, 0, 0.08); dent.rotation.y = 0.25; t.add(dent);
    }
    for (const x of [-2.4, 0.8]) for (const z of [-1.25, 1.25]) {
      const w = M(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 16), 0x262632, 0); w.rotation.x = PI / 2; w.position.set(x, 0.46, z); t.add(w);
    }
    return t;
  };
  crossTruck = makeTruck(false); S_CROSS.add(crossTruck);
  crossTruckDent = makeTruck(true); S_CROSS.add(crossTruckDent);
  // ambulance
  crossAmbu = new THREE.Group();
  crossAmbu.add(matBox(4.8, 2.6, 2.5, 0xffffff, 0, 1.6, 0, 0.15));
  crossAmbu.add(matBox(4.84, 0.45, 2.52, 0xe84a4a, 0, 1.4, 0, 0.04));
  const beacon = new THREE.Mesh(SPH(0.28, 12), basic(0xff3b3b)); beacon.position.set(0.8, 3.05, 0); crossAmbu.add(beacon);
  for (const x of [-1.4, 1.4]) for (const z of [-1.25, 1.25]) {
    const w = M(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 16), 0x262632, 0); w.rotation.x = PI / 2; w.position.set(x, 0.44, z); crossAmbu.add(w);
  }
  S_CROSS.add(crossAmbu);
  crossEggs = makeEggCarton(); S_CROSS.add(crossEggs);
}

// 8) BURNING WAREHOUSE
const S_FIRE = regSet('fire');
let fireFlames, fireHeli;
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(70, 60), toon(0x46404a)); g.rotation.x = -PI / 2; g.receiveShadow = true; S_FIRE.add(g);
  S_FIRE.add(matBox(15, 9.5, 6, 0x704238, 0, 4.75, -7, 0.14));
  S_FIRE.add(matBox(3.4, 4.2, 0.4, 0x1a0c0a, 0, 2.1, -3.9, 0.06)); // doorway
  fireFlames = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const x = (hash(i + 1) - 0.5) * 14, y = 1.5 + hash(i + 2) * 8.2, z = -3.7 + (hash(i + 3) - 0.5) * 1.4;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.9 + hash(i + 4) * 1.1, 2.4 + hash(i + 5) * 2.4, 10), basic([0xff6a1a, 0xffa624, 0xffe45a][i % 3]));
    f.position.set(x, y, z); fireFlames.add(f);
  }
  S_FIRE.add(fireFlames);
  fireHeli = new THREE.Group();
  fireHeli.add(matBox(2.2, 1.0, 1.1, 0x2f3c5c, 0, 0, 0, 0.25));
  fireHeli.add(matBox(1.8, 0.25, 0.25, 0x2f3c5c, 1.9, 0.1, 0, 0.05));
  const rot = matBox(4.2, 0.08, 0.22, 0x1c2030, 0, 0.65, 0, 0.02); rot.name = 'rotor'; fireHeli.add(rot);
  const spot = new THREE.Mesh(SPH(0.28, 10), basic(0xfff5aa)); spot.position.set(-0.9, -0.45, 0); fireHeli.add(spot);
  S_FIRE.add(fireHeli);
}

// 9) GLASS MEETING ROOM
const S_OFFICE = regSet('office');
let officeBadge;
{
  S_OFFICE.add(tileFloor(22, 18, '#364460', '#2b3750', 8));
  // skyline backdrop behind glass window
  for (let i = -5; i <= 5; i++) {
    const h = 4 + hash(i + 12) * 10;
    S_OFFICE.add(matBox(2.0, h, 1.6, 0x1f2844, i * 2.4, h / 2 - 1, -11, 0.06));
    for (let y = 1; y < h - 1; y += 1.4) {
      const lit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), basic(hash(i * 10 + y) > 0.35 ? 0xffe49e : 0x5c7ca8));
      lit.position.set(i * 2.4 + (y % 2 ? -0.35 : 0.35), y, -10.16); S_OFFICE.add(lit);
    }
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(24, 9), basic(0x88b8ff, { transparent: true, opacity: 0.12 }));
  glass.position.set(0, 4.5, -5.8); S_OFFICE.add(glass);
  for (const x of [-8, -3, 3, 8]) S_OFFICE.add(matBox(0.26, 9, 0.26, 0x22263c, x, 4.5, -5.8, 0.02));
  // sleek table
  S_OFFICE.add(matBox(6.8, 0.22, 2.2, 0x1e2236, 0, 1.25, -0.5, 0.06));
  for (const x of [-2.8, 2.8]) S_OFFICE.add(matBox(0.32, 1.25, 1.4, 0x424a68, x, 0.62, -0.5, 0.04));
  officeBadge = makeBadge(); S_OFFICE.add(officeBadge);
}

// 10) STEEL FOUNDRY
const S_FOUNDRY = regSet('foundry');
let foundryGlass, foundryGlassBroken, foundryRemote, foundryCoins, foundryCables;
{
  S_FOUNDRY.add(tileFloor(28, 22, '#3c404e', '#323644', 10));
  const bw = paneledWall(28, 11, 0x524852, 0x3b3540); bw.position.set(0, 0, -8); S_FOUNDRY.add(bw);
  for (const x of [-9, -3, 3, 9]) S_FOUNDRY.add(matBox(0.8, 11, 0.8, 0x2c2d3c, x, 5.5, -5.5, 0.05));
  // upper catwalk
  S_FOUNDRY.add(matBox(22, 0.35, 3.2, 0x484d60, 0, 4.2, -5.2, 0.05));
  S_FOUNDRY.add(matBox(22, 0.14, 0.14, 0x727a92, 0, 5.3, -3.7, 0.02));
  // skylight
  foundryGlass = matBox(12, 0.15, 6, 0x9cd4ff, 0, 9.2, -1, 0.02); S_FOUNDRY.add(foundryGlass);
  foundryGlassBroken = new THREE.Group();
  for (let i = 0; i < 20; i++) {
    const s = M(RB(0.35, 0.06, 0.45, 0.01), 0xc2e6ff, 0);
    s.position.set((hash(i) - 0.5) * 6, 0.15 + hash(i + 5) * 5, (hash(i + 2) - 0.5) * 4);
    s.rotation.set(hash(i + 3) * 3, hash(i + 4) * 3, 0); foundryGlassBroken.add(s);
  }
  S_FOUNDRY.add(foundryGlassBroken);
  // coins & cables
  foundryCoins = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const c = M(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), 0xc8d2e2, 0);
    c.position.set((hash(i + 7) - 0.5) * 3.8, 0.05, (hash(i + 9) - 0.5) * 2.2); foundryCoins.add(c);
  }
  S_FOUNDRY.add(foundryCoins);
  foundryCables = new THREE.Group();
  for (const s of [-1, 1]) {
    const cb = matBox(2.2, 0.12, 0.12, 0x202230, s * 1.4, 1.3, 0.2, 0.03); cb.rotation.z = s * -0.45; foundryCables.add(cb);
  }
  S_FOUNDRY.add(foundryCables);
  foundryRemote = matBox(0.32, 0.56, 0.12, 0xd8e0ee, 0, 0, 0, 0.04);
  foundryRemote.add(new THREE.Mesh(SPH(0.06, 8), basic(0xff3b3b)));
  S_FOUNDRY.add(foundryRemote);
}

// 11) CONCRETE DAM & VALLEY TOWN
const S_DAM = regSet('dam');
let damWater, damGate, damGirder, damTown, damBlast;
{
  S_DAM.add(new THREE.Mesh(new THREE.PlaneGeometry(80, 60), toon(0x2d3848)).rotateX(-PI / 2));
  // massive dam wall
  S_DAM.add(matBox(26, 12, 3.6, 0x7c8698, 0, 6, -5, 0.14));
  S_DAM.add(matBox(26.4, 0.7, 4.2, 0x5c6678, 0, 12.2, -5, 0.1));
  // steel sluice gate
  damGate = matBox(5.2, 4.2, 0.55, 0x424d60, 0, 2.5, -2.9, 0.06); S_DAM.add(damGate);
  // rushing water column
  damWater = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 11), basic(0x88d4ff, { transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
  damWater.position.set(0, 5.2, -2.2); S_DAM.add(damWater);
  // sheared girder beam
  damGirder = matBox(4.8, 0.42, 0.42, 0x5e6a82, -2.8, 0.9, -1.6, 0.04); S_DAM.add(damGirder);
  // blast flash ball
  damBlast = new THREE.Mesh(SPH(2.8, 20), basic(0xffb844, { transparent: true, opacity: 0.9 })); damBlast.position.set(0, 2.6, -2.6); S_DAM.add(damBlast);
  // distant warm yellow glowing valley town lights
  damTown = new THREE.Group(); damTown.position.set(0, 0, 8);
  for (let i = 0; i < 20; i++) {
    const bx = (hash(i + 1) - 0.5) * 18, bz = hash(i + 2) * 8;
    damTown.add(matBox(1.4, 1.4, 1.4, 0x262d48, bx, 0.7, bz, 0.04));
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), basic(0xffdf6e));
    wl.position.set(bx, 0.85, bz + 0.72); damTown.add(wl);
  }
  const cSg = sign('CLINIC', 2.4, 0.75, '#ffffff', '#e04848', 150); cSg.position.set(2.2, 2.0, 10.6); damTown.add(cSg);
  S_DAM.add(damTown);
}

// ---------- hide everything cleanly before each shot ----------
function hideAll() {
  reset();
  town.visible = false;
  clock.visible = false;
  CAST.forEach(a => {
    a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(a.root.name === 'kid' ? 0.86 : 1);
    scene.add(a.root); a.pose(); a.face({});
  });
  Object.values(SETS).forEach(s => s.visible = false);
  // hide toggleable props
  hillWallIntact.visible = hillWallBroken.visible = hillBike.visible = hillBikeFold.visible = false;
  clinicNeedles.visible = clinicScan.visible = false;
  homeMug.visible = homeShards.visible = homeNapkin.visible = homeBandage.visible = homeKettle.visible = false;
  homeTable.visible = true;
  crossTruck.visible = crossTruckDent.visible = crossAmbu.visible = crossEggs.visible = false;
  fireFlames.visible = fireHeli.visible = false;
  officeBadge.visible = false;
  foundryGlass.visible = foundryGlassBroken.visible = foundryRemote.visible = foundryCoins.visible = foundryCables.visible = false;
  damWater.visible = damBlast.visible = damTown.visible = false;
  damGate.position.set(0, 2.5, -2.9); damGate.rotation.set(0, 0, 0);
  damGirder.position.set(-2.8, 0.9, -1.6); damGirder.rotation.set(0, 0, 0);
  gymDoor.position.set(7.5, 2.1, -6.68); gymDoor.rotation.set(0, 0, 0);
  gymBall.visible = false;
  canyonCrater.visible = false;
  hilltopBolt.visible = hilltopPhone.visible = false;
}
function showSet(s, moodKey = 'room') { s.visible = true; setMood(moodKey); }
function setNeedles(bent) {
  while (clinicNeedles.children.length) clinicNeedles.remove(clinicNeedles.children[0]);
  for (let i = -1; i <= 1; i++) {
    const nd = makeNeedle(bent); nd.position.set(i * 0.55, 0, 0); nd.rotation.z = bent ? (i * 0.3) : 0;
    clinicNeedles.add(nd);
  }
  clinicNeedles.visible = true;
}

// ---------- storyboarded shot list (synced straight to data.js!) ----------
const S = (t0, t1, fn) => [t0, t1, fn];
const SHOTS = [
  // === ACT 1: BIKE & BRICK WALL (0 - 31.23) ===
  S(0.00, 2.83, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; put(hillBike, 0, 0.05, lerp(8, 2, k), PI / 2); put(C_HERO_KID, 0, 0.25, lerp(8, 2, k), 0, 0.86); C_HERO_KID.face({ eyes: 'wide', mouth: 'o', brow: 'up' }); C_HERO_KID.pose({ aLz: 0.7, aRz: 0.7 }); return panCam([6.5, 2.6, 12], [4.5, 2.2, 8], [0, 1.4, 2], [0, 1.3, 0], k, 38); }),
  S(2.83, 6.40, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(11, 2, k); put(hillBike, 0, 0.05, z, PI / 2); put(C_HERO_KID, 0, 0.22, z, 0, 0.86); C_HERO_KID.face({ eyes: 'sparkle', mouth: 'laugh', brow: 'up' }); C_HERO_KID.pose({ aLz: 0.9, aRz: 0.9, tz: Math.sin(t * 10) * 0.06 }); return panCam([-5.2, 2.4, z + 5], [-3.8, 1.9, z + 3.5], [0, 1.2, z], [0, 1.2, z - 1], k, 40); }),
  S(6.40, 9.47, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(4, -3.5, k); put(hillBike, 0, 0.05, z, PI / 2); put(C_HERO_KID, 0, 0.22, z, 0, 0.86); C_HERO_KID.face({ eyes: 'happy', mouth: 'grin' }); return panCam([4.8, 1.6, z + 4.5], [3.6, 1.5, z + 3.0], [0, 1.2, z], [0, 1.2, -9], k, 40); }),
  S(9.47, 11.95, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; put(hillBike, 0, 0.05, -2.5, PI / 2); put(C_HERO_KID, 0, 0.22, -2.5, 0, 0.86); C_HERO_KID.face({ eyes: 'wide', mouth: 'o', brow: 'up', sweat: true }); return { cam: shakeCam(cam([2.8, 1.4, 0.4], [0, 1.1, -2.5], 34), 0.06 * Math.max(0, 1 - k * 2), t), ov: () => sfxPop('SNAP!', k, 155, '#ffe038') }; }),
  S(11.95, 15.20, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(-2.5, -7.8, k); put(hillBike, 0, 0.05, z, PI / 2); put(C_HERO_KID, 0, 0.22, z, 0, 0.86); C_HERO_KID.face({ eyes: 'closed', mouth: 'wavy', brow: 'sad' }); return panCam([0.8, 1.8, -0.5], [0.4, 1.6, -2.2], [0, 1.3, -9], [0, 1.3, -9], k, 38); }),
  S(15.20, 19.43, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 0.8, 0.04, -6.5, 0.4); put(C_HERO_KID, -0.6, 0, -6.2, 0, 0.86); C_HERO_KID.face({ eyes: 'wide', mouth: 'o' }); return { cam: shakeCam(cam([4.6, 2.2, 1.5], [0, 1.6, -7.5], 38), 0.26 * Math.max(0, 1 - k * 2.2), t), ov: () => { if (k < 0.22) flash((1 - k / 0.22) * 0.5); sfxPop('CRASH!', k, 165, '#ff6842', -0.09, 126); } }; }),
  S(19.43, 21.00, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 1.2, 0.04, -6.2, 0.5); return panCam([-4.8, 1.8, -0.8], [-3.8, 1.5, -1.6], [0, 1.6, -8.8], [0, 1.4, -8.8], k, 40); }),
  S(21.00, 24.42, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 0, 0.04, -5.8, k * 0.3); return panCam([2.6, 1.6, -2.5], [1.9, 1.1, -3.4], [0, 0.55, -5.8], [0, 0.55, -5.8], k, 32); }),
  S(24.42, 31.23, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 1.8, 0.04, -6.0, 0.4); put(C_HERO_KID, -0.2, 0, -5.6, Math.sin(k * PI) * 0.3, 0.86); C_HERO_KID.face({ eyes: 'normal', mouth: 'tiny', brow: 'up' }); C_HERO_KID.pose({ aLz: Math.sin(t * 9) * 0.25 + 0.2, aRz: Math.cos(t * 9) * 0.2 + 0.2 }); return panCam([0.8, 2.0, 1.8], [-0.4, 1.9, -0.6], [0, 1.5, -7.8], [0, 1.6, -8.4], k, 38); }),

  // === CLINIC & HOUSEHOLD RULE (31.23 - 66.49) ===
  S(31.23, 36.13, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(false); put(C_HERO_KID, -0.3, 0.72, -1.8, 0, 0.8); put(C_DOC, 1.8, 0, -1.2, -0.2); C_DOC.face({ eyes: 'half', brow: 'grandpa', mouth: 'flat' }); C_DOC.pose({ aRx: 0, aRz: 0.45 + Math.sin(t * 6) * 0.08 }); C_HERO_KID.face({ eyes: 'normal', mouth: 'smile' }); return panCam([-1.4, 2.8, 5.8], [0.4, 2.5, 4.4], [0.6, 2.0, -2.0], [0.8, 2.0, -1.8], k, 36); }),
  S(36.13, 39.22, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(true); return { cam: panCam([2.3, 2.2, 3.2], [2.3, 2.0, 2.1], [2.3, 1.7, 0.2], [2.3, 1.7, 0.2], k, 28), ov: () => sfxPop('BOING!', k, 160, '#ffe038', 0.08, 108) }; }),
  S(39.22, 41.13, (k, t) => { showSet(S_CLINIC, 'room'); put(C_MOM, -1.8, 0, -1.5, 0.15); C_MOM.face({ eyes: 'wide', mouth: 'o', brow: 'up' }); C_MOM.pose({ aLz: 1.5, aRz: 1.5 }); return fit(headBox(C_MOM), { yaw: 0.1, pitch: 0.04, zoom: 1.15 }); }),
  S(41.13, 45.20, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(true); put(C_DAD, -2.2, 0, -0.8, 0.15); put(C_DOC, 1.2, 0, -0.9, -0.15); C_DAD.face({ eyes: 'half', mouth: 'flat', brow: 'flat' }); C_DOC.face({ eyes: 'wide', mouth: 'o', sweat: true, brow: 'grandpa' }); return panCam([-0.4, 2.2, 5.4], [-0.8, 2.1, 4.2], [-0.5, 1.8, -0.8], [-0.7, 1.9, -0.8], k, 34); }),
  S(45.20, 49.03, (k, t) => { showSet(S_CLINIC, 'room'); put(C_DAD, -1.4, 0, -1.0, 0.08); put(C_HERO_KID, 0.7, 0.72, -1.4, -0.05, 0.78); C_DAD.face({ eyes: 'normal', mouth: 'smirk' }); C_HERO_KID.face({ eyes: 'happy', mouth: 'grin' }); return panCam([-0.2, 2.3, 5.2], [-0.4, 2.2, 4.2], [-0.3, 1.9, -1.2], [-0.3, 1.9, -1.2], k, 34); }),
  S(49.03, 53.64, (k, t) => { showSet(S_HOME, 'warm'); put(C_MOM, -1.8, 0, -1.6); put(C_DAD, 1.8, 0, -1.6); put(C_HERO_KID, 0, 0, -0.8, 0, 0.86); C_MOM.face({ brow: 'angry', eyes: 'normal', mouth: 'talk' }); C_DAD.face({ brow: 'flat', mouth: 'flat' }); C_HERO_KID.face({ eyes: 'normal', mouth: 'tiny' }); C_MOM.pose({ aRz: 0.75 }); return panCam([0, 2.8, 7.6], [0, 2.4, 6.0], [0, 1.9, -1.6], [0, 1.9, -1.4], k, 36); }),
  S(53.64, 60.44, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO_KID, -1.1, 0, 1.0, 0.1, 0.86); C_HERO_KID.face({ eyes: 'happy', mouth: 'o', brow: 'up' }); C_HERO_KID.pose({ tz: Math.sin(t * 7) * 0.12, aLz: 1.1, aRz: 1.1, y: Math.abs(Math.sin(t * 6)) * 0.12 }); return panCam([-2.2, 2.2, 6.2], [-0.2, 2.0, 5.0], [-0.4, 1.4, 0.4], [-0.6, 1.5, 0.6], k, 38); }),
  S(60.44, 66.49, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO_KID, 0, 0, -0.4, 0, 0.86); put(C_MOM, -2.0, 0, -1.5); put(C_DAD, 2.0, 0, -1.5); C_HERO_KID.face({ eyes: 'closed', mouth: 'smile', blush: true }); C_MOM.face({ eyes: 'happy', mouth: 'smile' }); C_DAD.face({ eyes: 'happy', mouth: 'smirk' }); return panCam([0, 2.3, 6.8], [0, 2.1, 5.6], [0, 1.7, -1.0], [0, 1.7, -1.0], k, 36); }),

  // === AGE 10: DODGEBALL (66.49 - 83.35) ===
  S(66.49, 72.61, (k, t) => { showSet(S_GYM, 'room'); gymBall.visible = true; put(C_BULLY, -4.5, 0, -0.5, 0.2); put(C_HERO_KID, 3.2, 0, -0.5, -0.2, 0.9); C_BULLY.face({ eyes: 'angry', mouth: 'grin', brow: 'angry' }); C_BULLY.pose({ aRz: 1.5 }); C_HERO_KID.face({ eyes: 'normal', mouth: 'tiny' }); const bx = lerp(-3.6, 2.6, Math.max(0, (k - 0.35) / 0.65)); gymBall.position.set(bx, 1.6, -0.4); return panCam([0, 3.2, 10.2], [0.5, 2.8, 8.6], [0, 1.8, -0.5], [0.6, 1.8, -0.5], k, 38); }),
  S(72.61, 76.20, (k, t) => { showSet(S_GYM, 'room'); gymBall.visible = true; put(C_HERO_KID, 2.8, 0, -0.4, -0.1, 0.9); C_HERO_KID.face({ eyes: 'wide', mouth: 'o' }); const bx = k < 0.2 ? 2.5 : lerp(2.5, 7.2, (k - 0.2) / 0.8); gymBall.position.set(bx, 1.6 + Math.sin(k * PI) * 0.4, lerp(-0.4, -6.2, k)); return { cam: shakeCam(cam([4.8, 2.2, 4.8], [4.5, 1.8, -2.5], 38), 0.1 * Math.max(0, 1 - k * 2.5), t), ov: () => sfxPop('BOING!', k, 150, '#ff8a30') }; }),
  S(76.20, 80.51, (k, t) => { showSet(S_GYM, 'room'); gymBall.visible = true; gymBall.position.set(7.5, 2.0, -5.8); gymDoor.position.set(7.5 + k * 0.9, 2.1 - k * 0.8, -6.68 + k * 2.8); gymDoor.rotation.set(k * 1.45, 0, k * 0.25); return { cam: shakeCam(cam([4.6, 2.4, 1.8], [7.5, 2.1, -6.4], 38), 0.22 * Math.max(0, 1 - k * 2.2), t), ov: () => sfxPop('CLANG!', k, 150, '#6ff4ff') }; }),
  S(80.51, 83.35, (k, t) => { showSet(S_GYM, 'room'); put(C_HERO_KID, 6.2, 0, -5.2, 0.2, 0.9); C_HERO_KID.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_HERO_KID.pose({ aLz: 0.7, aRz: 0.7 }); gymDoor.position.set(7.5, 2.1, -6.68); return panCam([4.2, 2.2, 0.8], [5.0, 2.1, -0.4], [6.8, 1.9, -6.2], [6.8, 1.9, -6.2], k, 36); }),

  // === AGE 14: TESTING LIMITS (83.35 - 115.89) ===
  S(83.35, 86.53, (k, t) => { showSet(S_HOME, 'warm'); put(C_TEEN, 0, 0, -1.0); C_TEEN.face({ eyes: 'sparkle', mouth: 'smirk', brow: 'up' }); return panCam([-1.4, 2.4, 5.2], [0.4, 2.2, 4.2], [0, 2.0, -1.0], [0, 2.0, -1.0], k, 34); }),
  S(86.53, 90.62, (k, t) => { showSet(S_HOME, 'warm'); homeKettle.visible = true; homeKettle.position.set(0, 1.48, -0.4); put(C_TEEN, 0, 0, -1.4); C_TEEN.face({ eyes: 'normal', mouth: 'smile' }); C_TEEN.pose({ aLz: 0.65, aRz: 0.65 }); return panCam([2.4, 2.3, 3.8], [1.6, 2.1, 2.8], [0, 1.8, -0.8], [0, 1.8, -0.8], k, 34); }),
  S(90.62, 96.37, (k, t) => { showSet(S_HOME, 'warm'); put(C_TEEN, 0, 0, -0.5); C_TEEN.face({ eyes: 'half', mouth: 'tiny' }); const nail = matBox(0.5, Math.max(0.03, 0.25 * (1 - k)), 0.08, 0x8e5638, 0, 0.03, -0.2, 0.02); S_HOME.add(nail); setTimeout(() => S_HOME.remove(nail), 0); return panCam([-2.2, 1.0, 2.6], [-1.6, 0.85, 1.8], [0, 0.45, -0.3], [0, 0.35, -0.3], k, 32); }),
  S(96.37, 103.70, (k, t) => { showSet(S_CANYON, 'canyon'); put(C_TEEN, lerp(-6.5, -2.5, k), 10.8, -2.8); C_TEEN.face({ eyes: 'normal', mouth: 'smile', brow: 'up' }); return panCam([-1.2, 14.5, 10], [-3.2, 12.6, 7.5], [-4.5, 10.5, -2.8], [-3.5, 10.0, -2.8], k, 42); }),
  S(103.70, 108.50, (k, t) => { showSet(S_CANYON, 'canyon'); canyonCrater.visible = k > 0.55; const y = k < 0.55 ? lerp(10.8, 0.0, k / 0.55) : 0.0; put(C_TEEN, 2.5, y, -2.5); C_TEEN.face({ eyes: 'wide', mouth: 'o' }); C_TEEN.pose({ aLz: 1.4, aRz: 1.4 }); return { cam: shakeCam(panCam([6.5, 6.2, 10.5], [5.8, 2.8, 7.2], [2.5, 4.0, -2.5], [2.5, 1.2, -2.5], k, 40), k > 0.52 && k < 0.72 ? 0.25 : 0, t), ov: () => { if (k > 0.52) sfxPop('BOOM!', (k - 0.52) / 0.48, 165, '#ffe038'); } }; }),
  S(108.50, 115.89, (k, t) => { showSet(S_CANYON, 'canyon'); canyonCrater.visible = true; put(C_TEEN, 2.5, 0, -2.5); C_TEEN.face({ eyes: 'happy', mouth: 'grin', blush: true }); C_TEEN.pose({ aLz: Math.sin(t * 8) * 0.25 + 0.3, aRz: Math.cos(t * 8) * 0.25 + 0.3 }); return panCam([4.6, 2.2, 3.6], [3.6, 2.0, 2.4], [2.5, 1.7, -2.5], [2.5, 1.8, -2.5], k, 34); }),

  // === AGE 17: LIGHTNING (115.89 - 148.17) ===
  S(115.89, 123.98, (k, t) => { showSet(S_HILLTOP, 'storm'); put(C_TEEN, 0, 0, 0); C_TEEN.face({ eyes: 'normal', mouth: 'o', brow: 'up' }); return { cam: panCam([-5.5, 2.8, 9.2], [-3.2, 2.4, 7.2], [0, 2.2, 0], [0, 2.5, 0], k, 40), ov: () => drawRain(t, 0.35, 80) }; }),
  S(123.98, 128.81, (k, t) => { showSet(S_HILLTOP, 'storm'); hilltopBolt.visible = k > 0.15 && k < 0.72; put(C_TEEN_ZAP, 0, 0, 0); C_TEEN_ZAP.face({ eyes: 'wide', mouth: 'o' }); C_TEEN_ZAP.pose({ aLz: 1.3, aRz: 1.3 }); return { cam: shakeCam(cam([0, 3.2, 9.2], [0, 2.8, 0], 40), hilltopBolt.visible ? 0.22 : 0, t), ov: () => { if (hilltopBolt.visible) flash(0.42 * (1 - k)); sfxPop('ZAP!', k, 155, '#fff56a', 0.08, 126); drawRain(t, 0.4, 90); } }; }),
  S(128.81, 134.91, (k, t) => { showSet(S_HILLTOP, 'storm'); put(C_TEEN_ZAP, 0, 0, 0); C_TEEN_ZAP.face({ eyes: 'half', mouth: 'wavy', sweat: true }); return { cam: panCam([1.8, 2.4, 5.2], [0.8, 2.2, 4.0], [0, 2.0, 0], [0, 2.1, 0], k, 34), ov: () => drawRain(t, 0.26, 60) }; }),
  S(134.91, 140.02, (k, t) => { showSet(S_HILLTOP, 'storm'); hilltopPhone.visible = true; hilltopPhone.position.set(0, 1.5, 0); hilltopPhone.rotation.y = k * 0.5; return panCam([0, 2.0, 4.2], [0, 1.8, 3.2], [0, 1.5, 0], [0, 1.5, 0], k, 30); }),
  S(140.02, 148.17, (k, t) => { showSet(S_HOME, 'warm'); put(C_TEEN, 0, 0, -1.2); C_TEEN.face({ eyes: 'closed', mouth: 'frown', brow: 'sad' }); C_TEEN.pose({ aLz: Math.sin(t * 7) * 0.2 + 0.5, aRz: 0.5 }); return panCam([2.8, 2.3, 4.8], [1.6, 2.1, 4.0], [0, 1.8, -1.2], [0, 1.8, -1.2], k, 34); }),

  // === AGE 22: LONELY GAP & CROSSWALK (148.17 - 202.35) ===
  S(148.17, 157.96, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO, 0, 0, -1.0); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([-2.8, 2.5, 6.2], [-1.0, 2.2, 4.8], [0, 1.9, -1.0], [0, 1.9, -1.0], k, 34); }),
  S(157.96, 168.93, (k, t) => { showSet(S_CLINIC, 'room'); put(EX[0], -2.6, 0, -1.2); put(EX[1], 0, 0, -1.2); put(EX[2], 2.6, 0, -1.2); EX[0].face({ eyes: 'closed', mouth: 'frown', bandage: true }); EX[1].face({ eyes: 'half', mouth: 'wavy', sweat: true }); EX[2].face({ eyes: 'wide', mouth: 'o' }); return panCam([-3.6, 2.6, 6.8], [3.2, 2.4, 6.4], [-1.2, 1.8, -1.2], [1.2, 1.8, -1.2], k, 36); }),
  S(168.93, 174.22, (k, t) => { showSet(S_OFFICE, 'night'); put(C_HERO, 0, 0, -1.4); C_HERO.face({ eyes: 'half', mouth: 'flat', blush: false }); return panCam([0, 2.4, 6.2], [0, 2.2, 4.6], [0, 2.0, -1.4], [0, 2.0, -1.4], k, 34); }),
  S(174.22, 182.73, (k, t) => { showSet(S_CROSS, 'rain'); crossTruck.visible = true; crossEggs.visible = true; put(C_HERO, 0, 0, 0.2); C_HERO.face({ eyes: 'wide', mouth: 'o' }); crossEggs.position.set(0.35, 1.15, 0.45); crossTruck.position.set(lerp(-10.5, -2.4, k), 0, 0.1); return { cam: panCam([6.5, 3.2, 8.8], [4.5, 2.6, 6.8], [-1.2, 1.5, 0.2], [0, 1.5, 0.2], k, 40), ov: () => drawRain(t, 0.42, 95) }; }),
  S(182.73, 185.00, (k, t) => { showSet(S_CROSS, 'rain'); crossTruckDent.visible = true; crossTruckDent.position.set(-2.2, 0, 0.1); put(C_HERO, 0.6, 0, 0.2); C_HERO.face({ eyes: 'normal', mouth: 'tiny' }); return { cam: shakeCam(cam([3.8, 2.0, 5.2], [-0.4, 1.2, 0.2], 36), 0.24 * Math.max(0, 1 - k * 2.2), t), ov: () => { sfxPop('CRUNCH!', k, 155, '#ff7a30', -0.06, 120); drawRain(t, 0.35, 75); } }; }),
  S(185.00, 191.82, (k, t) => { showSet(S_CROSS, 'rain'); crossTruckDent.visible = true; crossTruckDent.position.set(-3.2, 0, 0.1); crossEggs.visible = true; put(C_HERO, lerp(0.5, 2.2, k), 0, 0.2); crossEggs.position.set(ler(0.5, 2.2, k) + 0.3, 1.2, 0.55); C_HERO.face({ eyes: 'happy', mouth: 'smile' }); return { cam: panCam([3.5, 1.8, 4.6], [4.2, 1.6, 3.8], [1.4, 1.3, 0.2], [2.2, 1.3, 0.3], k, 34), ov: () => drawRain(t, 0.32, 70) }; }),
  S(191.82, 198.69, (k, t) => { showSet(S_CROSS, 'rain'); crossAmbu.visible = true; crossAmbu.position.set(5.4, 0, -2.5); crossEggs.visible = true; put(C_HERO, 1.5, 0, 0.2); crossEggs.position.set(1.85, 1.15, 0.5); put(C_MAYA, lerp(-1.2, 0.1, k), 0, 0.4); C_MAYA.face({ eyes: 'wide', mouth: 'talk', brow: 'up', sweat: true }); C_MAYA.pose({ aRz: 0.9 }); return { cam: panCam([-1.4, 2.2, 6.2], [0.8, 2.1, 5.4], [0.8, 1.7, 0.2], [1.2, 1.7, 0.2], k, 36), ov: () => drawRain(t, 0.32, 70) }; }),
  S(198.69, 202.35, (k, t) => { showSet(S_CROSS, 'rain'); crossAmbu.visible = true; crossAmbu.position.set(5.4, 0, -2.5); put(C_HERO, 1.5, 0, 0.2); put(C_MAYA, 0.1, 0, 0.4); C_HERO.face({ eyes: 'half', mouth: 'smile' }); C_MAYA.face({ eyes: 'angry', mouth: 'talk', brow: 'angry' }); return { cam: panCam([0.8, 2.1, 5.4], [1.4, 2.0, 4.6], [0.8, 1.8, 0.2], [0.8, 1.8, 0.2], k, 32), ov: () => drawRain(t, 0.28, 60) }; }),

  // === HOSPITAL SCAN & MAYA FRIENDSHIP (202.35 - 247.90) ===
  S(202.35, 210.12, (k, t) => { showSet(S_CLINIC, 'room'); clinicScan.visible = true; put(C_MAYA, 2.2, 0, -1.8, -0.15); put(C_HERO, -1.4, 0, -1.5, 0.15); C_MAYA.face({ eyes: 'happy', mouth: 'laugh', blush: true }); C_HERO.face({ eyes: 'normal', mouth: 'smirk' }); return panCam([0.8, 2.9, 6.2], [0.4, 2.7, 5.2], [1.2, 2.6, -3.2], [0.6, 2.2, -2.0], k, 38); }),
  S(210.12, 213.41, (k, t) => { showSet(S_CLINIC, 'room'); clinicScan.visible = true; put(C_MAYA, 0, 0, -1.4); C_MAYA.face({ eyes: 'wide', mouth: 'talk', brow: 'up' }); return fit(headBox(C_MAYA), { yaw: -0.08, pitch: 0.04, zoom: 1.15 }); }),
  S(213.41, 216.91, (k, t) => { showSet(S_CLINIC, 'room'); put(C_HERO, 0, 0, -1.4); C_HERO.face({ eyes: 'happy', mouth: 'grin', blush: true }); return fit(headBox(C_HERO), { yaw: 0.08, pitch: 0.04, zoom: 1.15 }); }),
  S(216.91, 229.07, (k, t) => { showSet(S_HOME, 'warm'); homeMug.visible = true; homeMug.position.set(-0.6, 1.25, -0.1); put(C_HERO, -1.4, 0, -0.9); put(C_MAYA, 1.4, 0, -0.9); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA.face({ eyes: 'sparkle', mouth: 'laugh', blush: true }); return panCam([-2.2, 2.5, 5.8], [2.2, 2.3, 5.6], [0, 1.8, -0.8], [0, 1.8, -0.8], k, 36); }),
  S(229.07, 235.14, (k, t) => { showSet(S_HOME, 'warm'); homeNapkin.visible = true; homeNapkin.position.set(0, 1.9, -0.2); homeNapkin.rotation.x = -0.25; put(C_HERO, -1.8, 0, -1.0); put(C_MAYA, 1.8, 0, -1.0); C_MAYA.face({ eyes: 'sparkle', mouth: 'talk' }); C_MAYA.pose({ aLz: 0.85 }); C_HERO.face({ eyes: 'normal', mouth: 'smile' }); return panCam([0, 2.6, 5.6], [0, 2.2, 4.4], [0, 1.8, -0.4], [0, 1.8, -0.4], k, 36); }),
  S(235.14, 245.08, (k, t) => { showSet(S_HOME, 'warm'); put(C_MAYA, 1.2, 0, -1.0); put(C_HERO, -1.2, 0, -1.0); C_MAYA.face({ eyes: 'normal', mouth: 'talk', brow: 'sad' }); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([1.6, 2.2, 4.4], [0.2, 2.1, 3.8], [0.4, 2.0, -1.0], [-0.4, 2.0, -1.0], k, 30); }),
  S(245.08, 247.90, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO, 0, 0, -1.0); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return fit(headBox(C_HERO), { yaw: 0.05, pitch: 0.03, zoom: 1.18 }); }),

  // === WAREHOUSE FIRE & PUBLIC REVEAL (247.90 - 293.71) ===
  S(247.90, 254.33, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; fireFlames.children.forEach((f, i) => f.scale.y = 0.8 + 0.35 * Math.sin(t * 11 + i)); return { cam: shakeCam(panCam([-5, 3.8, 12], [-2, 3.2, 9.5], [0, 3.2, -5.5], [0, 3.2, -5.5], k, 42), 0.14 * Math.max(0, 1 - k * 2), t), ov: () => sfxPop('BOOM!', k, 155, '#ff9a2e', -0.08, 126) }; }),
  S(254.33, 261.56, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; fireFlames.children.forEach((f, i) => f.scale.y = 0.85 + 0.4 * Math.sin(t * 13 + i)); put(C_FF1, -1.5, 0, -3.2); put(C_FF2, 1.5, 0, -3.2); C_FF1.face({ eyes: 'wide', mouth: 'o', sweat: true }); C_FF2.face({ eyes: 'wide', mouth: 'o', sweat: true }); return panCam([4.8, 2.8, 6.2], [2.4, 2.4, 4.8], [0, 2.4, -4.0], [0, 2.4, -3.6], k, 38); }),
  S(261.56, 269.96, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; fireHeli.visible = true; fireHeli.position.set(ler(-8, 6, k), 9.2, -2); fireHeli.getObjectByName('rotor').rotation.y = t * 24; put(C_HERO, 0, 0, lerp(-3.6, 2.0, k)); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([-4.5, 4.5, 11.2], [0.5, 2.8, 8.8], [0, 3.2, -2.5], [0, 2.0, 0.5], k, 40); }),
  S(269.96, 279.16, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; put(C_HERO_TORN, 0, 0, lerp(-1.5, 2.6, k)); put(C_FF1, -1.4, 0.9, lerp(-1.5, 2.6, k)); put(C_FF2, 1.4, 0.9, lerp(-1.5, 2.6, k)); put(C_FF3, 2.4, 0, lerp(-1.5, 2.6, k)); C_HERO_TORN.face({ eyes: 'normal', mouth: 'smile' }); C_HERO_TORN.pose({ aLz: 1.0, aRz: 1.0 }); C_FF1.face({ eyes: 'closed', mouth: 'o' }); C_FF2.face({ eyes: 'closed', mouth: 'o' }); C_FF3.face({ eyes: 'wide', mouth: 'o', sweat: true }); return panCam([0, 2.5, 9.6], [0, 2.3, 8.2], [0, 1.9, 0.5], [0, 1.9, 1.8], k, 38); }),
  S(279.16, 287.79, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(true); put(C_SCI, -1.8, 0, -1.2); put(C_HERO, 0.8, 0, -1.2); C_SCI.face({ eyes: 'wide', mouth: 'o', sweat: true }); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return panCam([-1.4, 2.4, 5.8], [0.2, 2.2, 4.6], [-0.4, 1.9, -1.2], [-0.2, 1.9, -1.2], k, 34); }),
  S(287.79, 293.71, (k, t) => { showSet(S_OFFICE, 'night'); put(C_RICH, -1.8, 0, -1.6); put(C_HERO, 1.6, 0, -1.6); C_RICH.face({ eyes: 'sparkle', mouth: 'grin' }); C_RICH.pose({ aLz: 1.1, aRz: 1.1 }); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return panCam([0, 2.6, 6.8], [0, 2.4, 5.4], [0, 2.0, -1.6], [0, 2.0, -1.6], k, 36); }),

  // === KELLER & THE GLASS MEETING ROOM (293.71 - 334.59) ===
  S(293.71, 301.17, (k, t) => { showSet(S_OFFICE, 'night'); put(C_KELLER, -2.0, 0, -1.8); put(C_HERO, 2.0, 0, -1.8); C_KELLER.face({ eyes: 'half', mouth: 'smirk' }); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([0, 3.2, 9.2], [0, 2.7, 7.2], [0, 2.2, -2.2], [0, 2.1, -1.8], k, 40); }),
  S(301.17, 307.72, (k, t) => { showSet(S_OFFICE, 'night'); officeBadge.visible = true; officeBadge.position.set(ler(-0.9, 0.2, k), 1.4, -0.5); return panCam([0, 2.4, 3.6], [0.1, 2.0, 2.2], [0, 1.35, -0.5], [0.15, 1.35, -0.5], k, 32); }),
  S(307.72, 310.83, (k, t) => { showSet(S_OFFICE, 'night'); put(C_HERO, 0, 0, -1.6); C_HERO.face({ eyes: 'normal', mouth: 'talk' }); return fit(headBox(C_HERO), { yaw: -0.06, pitch: 0.04, zoom: 1.15 }); }),
  S(310.83, 319.03, (k, t) => { showSet(S_OFFICE, 'night'); put(C_KELLER, 0, 0, -1.6); C_KELLER.face({ eyes: 'half', mouth: 'smirk', brow: 'flat' }); C_KELLER.pose({ aRz: 0.55 }); return fit(headBox(C_KELLER), { yaw: 0.08, pitch: 0.04, zoom: 1.15 }); }),
  S(319.03, 327.09, (k, t) => { showSet(S_HOME, 'warm'); put(C_MAYA, 0, 0, -1.0); C_MAYA.face({ eyes: 'happy', mouth: 'laugh', blush: true }); return { cam: panCam([0, 2.2, 4.6], [0, 2.1, 3.8], [0, 2.0, -1.0], [0, 2.0, -1.0], k, 32), ov: () => softTint('rgba(255,220,165,0.16)') }; }),
  S(327.09, 329.07, (k, t) => { showSet(S_OFFICE, 'night'); put(C_HERO, 0, 0, -1.6); C_HERO.face({ eyes: 'angry', mouth: 'flat', brow: 'angry' }); return fit(headBox(C_HERO), { yaw: -0.05, pitch: 0.02, zoom: 1.08 }); }),
  S(329.07, 334.59, (k, t) => { showSet(S_OFFICE, 'night'); officeBadge.visible = true; officeBadge.position.set(ler(0.2, -1.1, k), 1.4, -0.5); put(C_KELLER, -1.8, 0, -1.8); C_KELLER.face({ eyes: 'half', mouth: 'flat', brow: 'flat' }); return panCam([0, 2.5, 5.4], [-0.8, 2.3, 4.4], [-0.8, 1.8, -1.4], [-1.2, 1.8, -1.5], k, 34); }),

  // === STEEL FOUNDRY TRAP (334.59 - 397.28) ===
  S(334.59, 347.98, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlass.visible = true; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return { cam: panCam([-6.5, 3.8, 10.5], [-2.5, 2.8, 8.2], [0, 2.0, 0], [0, 2.0, 0], k, 40), ov: () => drawRain(t, 0.35, 80) }; }),
  S(347.98, 353.41, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlass.visible = true; foundryCoins.visible = true; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return { cam: shakeCam(cam([2.8, 1.5, 4.6], [0, 1.0, 0], 34), 0.1 * (1 - k * 0.6), t), ov: () => { sfxPop('PING!', k, 150, '#d8f0ff', 0.08, 108); } }; }),
  S(353.41, 356.83, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlass.visible = true; foundryCables.visible = true; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); foundryCables.position.y = k * 0.3; return { cam: shakeCam(cam([-3.2, 2.1, 5.2], [0, 1.8, 0], 36), 0.16 * (1 - k), t), ov: () => sfxPop('SNAP!', k, 150, '#ffe038') }; }),
  S(356.83, 365.11, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlassBroken.visible = true; foundryGlassBroken.position.y = -k * 2.2; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'blink', mouth: 'flat' }); return { cam: shakeCam(panCam([0, 2.2, 7.6], [0, 2.4, 6.2], [0, 3.6, -1], [0, 2.0, 0], k, 42), 0.2 * Math.max(0, 1 - k * 1.6), t), ov: () => { if (k < 0.2) flash(0.38 * (1 - k / 0.2)); sfxPop('CRASH!', k, 155, '#6ff4ff'); } }; }),
  S(365.11, 373.49, (k, t) => { showSet(S_FOUNDRY, 'night'); put(C_KELLER, 0, 4.35, -4.8); C_KELLER.face({ eyes: 'half', mouth: 'smirk' }); return panCam([-2.2, 5.8, 2.8], [0.4, 5.6, 1.4], [0, 6.0, -4.8], [0, 6.0, -4.8], k, 34); }),
  S(373.49, 376.04, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryRemote.visible = true; foundryRemote.position.set(0, 5.2, -3.5); return { cam: panCam([0, 5.2, -1.2], [0, 5.2, -1.8], [0, 5.2, -3.5], [0, 5.2, -3.5], k, 28), ov: () => sfxPop('CLICK!', k, 145, '#ff4848', -0.05, 96) }; }),
  S(376.04, 388.22, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damTown.visible = true; return { cam: shakeCam(panCam([8.5, 6.8, 16], [5.5, 5.2, 12.5], [0, 5.2, -4], [0, 4.2, -3], k, 42), 0.14 * Math.sin(k * PI), t), ov: () => { drawRain(t, 0.45, 110); sfxPop('CRACK!', k, 155, '#ff6842'); } }; }),
  S(388.22, 397.28, (k, t) => { showSet(S_DAM, 'storm'); damTown.visible = true; return { cam: panCam([-3.2, 4.2, 19.5], [1.6, 2.8, 15.5], [1.8, 1.2, 10.6], [2.2, 1.6, 10.6], k, 34), ov: () => drawRain(t, 0.35, 90) }; }),

  // === CLIMAX: THE DAM SPILLWAY (397.28 - 508.42) ===
  S(397.28, 404.29, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; put(C_HERO_TORN, lerp(-9, -1, k), 0, 2.8); C_HERO_TORN.face({ eyes: 'angry', mouth: 'open', brow: 'angry' }); C_HERO_TORN.pose({ lL: Math.sin(t * 16) * 0.6, lR: -Math.sin(t * 16) * 0.6, aLz: 0.7, aRz: 0.7 }); return { cam: panCam([-4.5, 2.6, 9.8], [1.5, 2.2, 7.6], [-2, 1.8, 1.8], [0, 1.8, 1.8], k, 40), ov: () => { drawRain(t, 0.48, 120); speed(W / 2, H / 2, 36, 'rgba(200,230,255,0.28)'); } }; }),
  S(404.29, 415.61, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damWater.scale.x = lerp(0.5, 1.5, k); damGate.rotation.z = k * 0.18; return { cam: shakeCam(panCam([6.8, 3.8, 8.2], [4.2, 2.8, 6.0], [0, 4.0, -3.2], [0, 3.2, -3.0], k, 42), 0.16, t), ov: () => { drawRain(t, 0.48, 120); sfxPop('ROAR!', k, 155, '#8ee0ff', -0.06, 122); } }; }),
  S(415.61, 428.01, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damGate.rotation.z = 0.14 - k * 0.04; put(C_HERO_TORN, 0, 0, -2.0); C_HERO_TORN.face({ eyes: 'angry', mouth: 'wavy', brow: 'angry' }); C_HERO_TORN.pose({ aLz: 1.55, aRz: 1.55, tx: -0.25 }); return { cam: shakeCam(panCam([-3.6, 2.4, 3.8], [2.4, 2.1, 3.2], [0, 1.9, -2.4], [0, 1.9, -2.4], k, 38), 0.15, t), ov: () => drawRain(t, 0.48, 120) }; }),
  S(428.01, 432.74, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; put(C_HERO_TORN, 0, 0, -2.0); C_HERO_TORN.face({ eyes: 'closed', mouth: 'wavy', brow: 'angry', sweat: true }); return { cam: shakeCam(fit(headBox(C_HERO_TORN), { yaw: 0.12, pitch: 0.04, zoom: 1.1 }), 0.12, t), ov: () => drawRain(t, 0.45, 100) }; }),
  S(432.74, 443.60, (k, t) => { showSet(S_HOME, 'warm'); homeNapkin.visible = true; homeNapkin.position.set(0, 2.0, 0); homeNapkin.rotation.x = 0; return { cam: panCam([0, 2.0, 5.2], [0, 2.0, 3.8], [0, 2.0, 0], [0, 2.0, 0], k, 32), ov: () => softTint('rgba(255,225,170,0.18)') }; }),
  S(443.60, 449.19, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damGirder.position.set(-2.4, 0.6, -1.2); damGirder.rotation.y = 0.25; return { cam: panCam([-5.2, 2.8, 3.4], [-3.8, 2.2, 2.2], [-2.2, 0.9, -1.4], [-2.2, 0.7, -1.4], k, 36), ov: () => drawRain(t, 0.4, 95) }; }),
  S(449.19, 457.10, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damGirder.position.set(ler(-2.4, 0, k), lerp(0.6, 1.4, k), -2.2); damGirder.rotation.z = lerp(0, 0.55, k); damGate.rotation.z = lerp(0.14, 0, k); put(C_HERO_TORN, lerp(-1.8, -0.6, k), 0, -1.5); C_HERO_TORN.face({ eyes: 'angry', mouth: 'open', brow: 'angry' }); C_HERO_TORN.pose({ aLz: 1.4, aRz: 1.4 }); return { cam: shakeCam(panCam([4.2, 2.4, 4.6], [2.8, 2.2, 3.8], [-0.4, 1.6, -2.2], [0, 1.8, -2.6], k, 38), 0.14, t), ov: () => { drawRain(t, 0.42, 100); sfxPop('CLANG!', Math.max(0, (k - 0.5) / 0.5), 155, '#ffe038'); } }; }),
  S(457.10, 468.02, (k, t) => { showSet(S_DAM, 'fire'); damBlast.visible = k < 0.72; damBlast.scale.setScalar(ler(0.5, 2.2, Math.min(1, k * 1.6))); put(C_HERO_TORN, 0, 0, -1.4); C_HERO_TORN.face({ eyes: 'closed', mouth: 'wavy', brow: 'angry' }); return { cam: shakeCam(cam([5.2, 2.6, 6.2], [0, 2.2, -2.2], 42), 0.28 * (1 - k * 0.6), t), ov: () => { if (k < 0.3) flash(0.55 * (1 - k / 0.3), '255,220,160'); sfxPop('KA-BOOM!', k, 155, '#ff8828', -0.07, 130); } }; }),
  S(468.02, 481.10, (k, t) => { showSet(S_DAM, 'night'); damTown.visible = true; return panCam([0, 7.6, 2.0], [0, 4.6, 5.2], [0, 1.2, 11.0], [0, 1.2, 11.5], k, 40); }),
  S(481.10, 490.10, (k, t) => { showSet(S_DAM, 'night'); put(C_HERO_TORN, 0, lerp(-0.6, 0.1, k), 1.8); C_HERO_TORN.face({ eyes: 'half', mouth: 'flat', blush: false }); return panCam([-3.0, 2.2, 6.2], [-1.8, 1.9, 5.0], [0, 1.6, 1.8], [0, 1.8, 1.8], k, 34); }),
  S(490.10, 500.78, (k, t) => { showSet(S_DAM, 'night'); put(C_HERO_TORN, 0, 0, 1.8); C_HERO_TORN.face({ eyes: 'wide', mouth: 'wavy', brow: 'sad' }); C_HERO_TORN.pose({ aLz: 0.9 + Math.sin(t * 28) * 0.06, aRz: 0.9 + Math.cos(t * 26) * 0.06 }); return panCam([0, 2.2, 4.8], [0, 2.1, 4.0], [0, 1.9, 1.8], [0, 1.9, 1.8], k, 30); }),
  S(500.78, 508.42, (k, t) => { showSet(S_DAM, 'night'); damTown.visible = true; put(C_HERO_TORN, 0, 0, 1.8); C_HERO_TORN.face({ eyes: 'closed', mouth: 'frown', brow: 'sad' }); return panCam([2.4, 2.4, 5.6], [1.4, 2.1, 4.8], [0, 1.8, 1.8], [0, 1.6, 4.0], k, 36); }),

  // === EPILOGUE: DAWN, DECADES & BLUE BANDAGE (508.42 - END) ===
  S(508.42, 518.30, (k, t) => { showSet(S_DAM, 'dawn'); put(C_KELLER, -0.8, 0, 1.4); put(C_COP, 1.2, 0, 1.4); C_KELLER.face({ eyes: 'wide', mouth: 'flat', brow: 'sad' }); C_COP.face({ eyes: 'normal', mouth: 'flat' }); C_COP.pose({ aRz: 0.55 }); return panCam([-2.2, 2.4, 6.2], [0.2, 2.2, 5.2], [0.1, 1.8, 1.4], [0.1, 1.8, 1.4], k, 36); }),
  S(518.30, 523.59, (k, t) => { showSet(S_OFFICE, 'dawn'); put(C_HERO, 0, 0, -1.2); C_HERO.face({ eyes: 'normal', mouth: 'smile' }); C_HERO.pose({ aLz: 0.65 }); return panCam([1.6, 2.4, 5.4], [0.2, 2.2, 4.6], [0, 1.9, -1.2], [0, 1.9, -1.2], k, 34); }),
  S(523.59, 533.08, (k, t) => { showSet(S_CROSS, 'dawn'); put(C_HERO, -0.8, 0, lerp(-1.5, 1.5, k)); put(C_MAYA, 0.8, 0, lerp(-1.5, 1.5, k)); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA.face({ eyes: 'happy', mouth: 'smile', blush: true }); return panCam([0, 2.6, 8.2], [0, 2.3, 6.8], [0, 1.8, 0], [0, 1.8, 1.2], k, 38); }),
  S(533.08, 544.46, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO, -1.3, 0, -1.0); put(C_MAYA_OLD, 1.3, 0, -1.0); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); return panCam([-1.8, 2.5, 6.2], [1.6, 2.3, 5.6], [0, 1.9, -1.0], [0, 1.9, -1.0], k, 36); }),
  S(544.46, 551.02, (k, t) => { showSet(S_HOME, 'warm'); homeMug.visible = true; homeMug.position.set(1.2, lerp(1.75, 0.15, Math.max(0, (k - 0.5) / 0.5)), -0.3); homeMug.rotation.z = Math.max(0, (k - 0.5) * 3.0); put(C_HERO, 0, 0, -1.4); C_HERO.face({ eyes: 'wide', mouth: 'o' }); return panCam([1.2, 2.2, 4.8], [1.2, 1.5, 3.6], [0.8, 1.3, -0.5], [1.2, 0.7, -0.3], k, 34); }),
  S(551.02, 555.18, (k, t) => { showSet(S_HOME, 'warm'); homeShards.visible = true; homeShards.position.set(1.2, 0.02, -0.3); return { cam: panCam([1.2, 2.2, 2.8], [1.2, 1.6, 2.0], [1.2, 0.1, -0.3], [1.2, 0.1, -0.3], k, 32), ov: () => sfxPop('CRASH!', k, 155, '#8ee0ff', 0.07, 108) }; }),
  S(555.18, 565.48, (k, t) => { showSet(S_HOME, 'warm'); homeShards.visible = true; homeShards.position.set(1.2, 0.02, -0.3); put(C_HERO, 0, lerp(-0.5, 0, Math.min(1, k * 1.4)), -0.6); C_HERO.face({ eyes: 'normal', mouth: 'tiny' }); C_HERO.pose({ aLz: 0.9, aRz: 0.9 }); return panCam([0, 2.1, 4.8], [0, 2.1, 3.8], [0, 1.6, -0.6], [0, 1.9, -0.6], k, 34); }),
  S(565.48, 573.55, (k, t) => { showSet(S_HOME, 'warm'); homeBandage.visible = true; homeBandage.position.set(0.4, 1.75, -0.5); homeBandage.rotation.z = 0.2; put(C_MAYA_OLD, 1.4, 0, -0.8); put(C_HERO, -1.0, 0, -0.8); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_HERO.face({ eyes: 'normal', mouth: 'smile' }); return panCam([0.4, 2.2, 4.8], [0.4, 2.0, 3.8], [0.4, 1.8, -0.8], [0.4, 1.8, -0.8], k, 32); }),
  S(573.55, 583.73, (k, t) => { showSet(S_HOME, 'warm'); homeBandage.visible = true; homeBandage.position.set(-0.2, 1.65, -0.4); put(C_MAYA_OLD, 0.9, 0, -0.9); put(C_HERO, -0.9, 0, -0.9); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_HERO.face({ eyes: 'sparkle', mouth: 'grin', blush: true }); C_HERO.pose({ aRz: 0.8 }); C_MAYA_OLD.pose({ aLz: 0.8 }); return panCam([0, 2.2, 4.6], [0, 2.1, 3.8], [0, 1.9, -0.9], [0, 1.9, -0.9], k, 32); }),
  S(583.73, 594.82, (k, t) => { showSet(S_HOME, 'warm'); homeBandage.visible = true; homeBandage.position.set(-0.3, 1.55, -0.4); put(C_HERO, -0.9, 0, -1.0); put(C_MAYA_OLD, 0.9, 0, -1.0); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); return panCam([0, 2.2, 4.4], [0, 3.1, 7.6], [0, 1.9, -1.0], [0, 2.1, -1.0], k, 36); }),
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

  // Full 1920x1080 2D overlay pass (scaled cleanly to out canvas)
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, out.width, out.height);
  octx.drawImage(renderer.domElement, 0, 0, out.width, out.height);
  octx.setTransform(out.width / W, 0, 0, out.height / H, 0, 0);

  if (res && res.ov) res.ov();
  vignette();

  // Gentle fade to black at very end
  const fadeOut = clamp01((T - (END - 0.55)) / 0.50);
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
