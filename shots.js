// ==================== LOOK TEST (15 s) — shots.js : new faces, limbs, hands, hair, light, blur, camera ====================
const END = AUDIO_DUR + 1.0;
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * clamp01(k);
const v3 = (x, y, z) => new V3(x, y, z);

renderer.toneMapping = THREE.NoToneMapping;           // keeps colours saturated
const fgR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
fgR.setSize(W * 1.5, H * 1.5); fgR.setPixelRatio(1); fgR.outputColorSpace = THREE.SRGBColorSpace; fgR.setClearColor(0x000000, 0);

const stage = new THREE.Scene();
const BG = new THREE.Group(), FG = new THREE.Group(); stage.add(BG, FG);
stage.add(new THREE.HemisphereLight(0xffffff, 0x9c86d8, 1.75));
const key = new THREE.DirectionalLight(0xfff0d8, 1.5); key.position.set(3, 5, 6); stage.add(key);
const back = new THREE.DirectionalLight(0x7fd4ff, 2.2); back.position.set(-5, 3, -3); stage.add(back);

// ---------- materials ----------
const INK = '#2a1c78';
const toonC = {}; const tn = c => toonC[c] ??= new THREE.MeshToonMaterial({ color: c, gradientMap: grad, emissive: c, emissiveIntensity: 0.14 });
const inkC = {}; function ink(th) {
  if (inkC[th]) return inkC[th];
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ink' + th; return inkC[th] = m;
}
function part(parent, geo, c, x = 0, y = 0, z = 0, th = 0.022) {
  const m = new THREE.Mesh(geo, tn(c)); m.position.set(x, y, z);
  if (th) m.add(new THREE.Mesh(geo, ink(th)));
  parent.add(m); return m;
}
const ball = (p, r, c, x, y, z, th) => part(p, new THREE.SphereGeometry(r, 24, 18), c, x, y, z, th);
const box = (p, w, h, d, c, x, y, z, th = 0, r = 0.04) => part(p, RB(w, h, d, r), c, x, y, z, th);

// ---------- faces (canvas on a curved patch) ----------
function drawMood(g, mood, blink, look, lashes) {
  g.clearRect(0, 0, 512, 448); g.lineCap = g.lineJoin = 'round';
  const M0 = { smug: [0.52, 0, 6, 'smirk'], calm: [1, 0, 0, 'none'], side: [0.45, 14, 14, 'flat'], bored: [0.4, 6, 6, 'flat'], shock: [1.15, -26, -26, 'o'], nervous: [0.85, -20, -20, 'wavy'], grin: [0, -8, -8, 'grin'] }[mood];
  const [open, browIn, browOut, mouth] = M0, lid = blink ? 0 : open;
  for (const s of [-1, 1]) {
    const x = 256 + s * 108, y = 196;
    g.strokeStyle = INK; g.fillStyle = INK;
    if (lid <= 0.05) { g.lineWidth = 17; g.beginPath(); g.arc(x, mood === 'calm' || mood === 'grin' ? y + 22 : y - 22, 46, mood === 'calm' || mood === 'grin' ? PI * 1.17 : PI * 0.17, mood === 'calm' || mood === 'grin' ? PI * 1.83 : PI * 0.83); g.stroke(); }
    else {
      const top = y + 46 - 92 * Math.min(1, lid);
      g.save(); g.beginPath(); g.rect(x - 90, top, 180, 200); g.clip();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 54, 50 * Math.max(1, lid), 0, 0, 2 * PI); g.fill(); g.lineWidth = 9; g.stroke();
      const r = mood === 'shock' ? 15 : 33, ix = x + look * 20;
      g.fillStyle = INK; g.beginPath(); g.arc(ix, y + 6, r, 0, 2 * PI); g.fill();
      g.fillStyle = '#7a5cf0'; g.beginPath(); g.arc(ix, y + 6 + r * 0.3, r * 0.55, 0, PI); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - r * 0.35, y + 6 - r * 0.25, r * 0.26, 0, 2 * PI); g.fill();
      g.restore();
      if (lid < 1.05) { g.lineWidth = 19; g.beginPath(); g.moveTo(x - 62, top + 6); g.quadraticCurveTo(x, top - 4, x + 62, top + 6); g.stroke(); }
      if (lashes) { g.lineWidth = 11; g.beginPath(); g.moveTo(x + s * 56, top + 6); g.lineTo(x + s * 82, top - 14); g.stroke(); }
    }
    g.lineWidth = 23; g.beginPath(); g.moveTo(x - s * 50, 100 + browIn); g.quadraticCurveTo(x, 80 + (browIn + browOut) / 2, x + s * 56, 100 + browOut); g.stroke();
  }
  g.lineWidth = 13; g.strokeStyle = INK; g.fillStyle = INK; g.beginPath();
  if (mouth === 'smirk') { g.moveTo(222, 336); g.quadraticCurveTo(276, 356, 312, 310); g.stroke(); }
  else if (mouth === 'flat') { g.moveTo(228, 338); g.lineTo(290, 330); g.stroke(); }
  else if (mouth === 'none') { g.moveTo(232, 328); g.quadraticCurveTo(256, 342, 280, 328); g.stroke(); }
  else if (mouth === 'o') { g.ellipse(256, 344, 22, 30, 0, 0, 2 * PI); g.fill(); }
  else if (mouth === 'wavy') { g.moveTo(200, 342); for (let i = 1; i <= 8; i++) g.lineTo(200 + i * 14, 342 + (i % 2 ? -11 : 9)); g.stroke(); }
  else { g.moveTo(196, 316); g.quadraticCurveTo(256, 410, 320, 316); g.closePath(); g.fill(); g.stroke(); }
}

// ---------- character: smooth tapered limbs, real fingers ----------
const UP = v3(0, 1, 0);
function makeLimb(parent, r0, r1, c) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), tn(c)), o = new THREE.Mesh(m.geometry, ink(0.022)); m.add(o); parent.add(m);
  return (a, b, d) => {
    const curve = new THREE.QuadraticBezierCurve3(a, b.clone().multiplyScalar(2).sub(a.clone().add(d).multiplyScalar(0.5)), d);
    const g = new THREE.TubeGeometry(curve, 18, 1, 14), p = g.attributes.position, q = v3(0, 0, 0);
    for (let i = 0; i <= 18; i++) {
      const cen = curve.getPointAt(i / 18), r = r0 + (r1 - r0) * (i / 18);
      for (let j = 0; j <= 14; j++) { const k = i * 15 + j; q.fromBufferAttribute(p, k).sub(cen).multiplyScalar(r).add(cen); p.setXYZ(k, q.x, q.y, q.z); }
    }
    m.geometry.dispose(); m.geometry = o.geometry = g;
  };
}
function makeHand(parent, side, cuff) {
  const h = new THREE.Group(); parent.add(h);
  part(h, new THREE.TorusGeometry(0.085, 0.032, 10, 20), cuff, 0, -0.01, 0, 0.012).rotation.x = PI / 2;
  ball(h, 0.11, '#ffffff', 0, 0.09, 0).scale.set(1, 1.05, 0.62);
  const fingers = [-0.075, -0.025, 0.025, 0.075].map(x => { const f = new THREE.Group(); f.position.set(x, 0.16, 0); h.add(f); part(f, new THREE.CapsuleGeometry(0.027, 0.09, 4, 10), '#ffffff', 0, 0.065, 0, 0.016); return f; });
  const th = new THREE.Group(); th.position.set(-side * 0.09, 0.06, 0.02); h.add(th); part(th, new THREE.CapsuleGeometry(0.033, 0.07, 4, 10), '#ffffff', 0, 0.055, 0, 0.016);
  h.shape = s => {
    fingers.forEach((f, i) => { const out = s === 'open' || (s === 'point' && i === (side > 0 ? 0 : 3)); f.rotation.set(out ? 0 : 2.3, 0, out ? (1.5 - i) * 0.17 : 0); });
    th.rotation.z = s === 'open' ? side * 0.9 : side * 0.3;
  };
  return h;
}
function makeChar({ shirt, pants, shoe, mom = false }) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); FG.add(root);
  const prof = [[0, 0.88], [0.31, 0.9], [0.35, 1.02], [0.29, 1.34], [0.35, 1.64], [0.27, 1.82], [0, 1.9]].map(([x, y]) => new THREE.Vector2(x, y));
  part(body, new THREE.LatheGeometry(prof, 32), shirt).scale.z = 0.74;
  for (const s of [-1, 1]) {
    makeLimb(body, 0.15, 0.085, pants)(v3(s * 0.15, 0.98, 0), v3(s * 0.17, 0.55, 0.03), v3(s * 0.18, 0.14, 0));
    ball(body, 0.15, shoe, s * 0.18, 0.1, 0.07).scale.set(0.95, 0.66, 1.4);
  }
  if (mom) {
    [1.62, 1.46, 1.3, 1.14].forEach(y => ball(body, 0.032, '#ffd23c', 0, y, y > 1.5 ? 0.265 : 0.245, 0.01));
    part(body, new THREE.TorusGeometry(0.19, 0.045, 10, 24), '#ffffff', 0, 1.82, 0.02, 0.012).rotation.x = PI / 2;
  } else {
    box(body, 0.028, 0.74, 0.02, '#ffffff', 0, 1.36, 0.275);
    box(body, 0.42, 0.2, 0.06, '#c8283c', 0, 1.1, 0.25, 0.012, 0.03);
    for (const s of [-1, 1]) { part(body, new THREE.CylinderGeometry(0.013, 0.013, 0.34, 8), '#ffffff', s * 0.09, 1.62, 0.29, 0); ball(body, 0.028, '#ffffff', s * 0.09, 1.44, 0.29, 0.008); }
    part(body, new THREE.TorusGeometry(0.27, 0.11, 12, 28), shirt, 0, 1.83, -0.1).rotation.x = PI / 2 - 0.35;
    part(body, new THREE.TorusGeometry(0.34, 0.04, 8, 28), '#ffd23c', 0, 0.94, 0, 0.012).rotation.x = PI / 2;
  }
  head.position.set(0, 2.42, 0); body.add(head);
  ball(head, 0.63, '#ffffff', 0, 0, 0, 0.028);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 448;
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.634, 48, 32, PI / 2 - 1.05, 2.1, PI / 2 - 0.86, 1.84), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })));
  if (mom) {
    const hairC = '#6b3a26';
    const cap = part(head, new THREE.SphereGeometry(0.66, 36, 18, 0, 2 * PI, 0, 1.12), hairC); cap.rotation.x = -0.42;
    part(head, new THREE.SphereGeometry(0.655, 36, 18, PI * 1.05, PI * 0.9, 0.6, 1.55), hairC, 0, 0, 0, 0);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.25 * Math.sqrt(i / 26); ball(head, 0.105, i % 2 ? hairC : '#7c4630', Math.cos(a) * r, 0.74 + (0.25 - r) * 0.7, -0.18 + Math.sin(a) * r, 0.014); }
    part(head, new THREE.TorusGeometry(0.25, 0.065, 10, 28), '#ffc83c', 0, 0.64, -0.17, 0.014).rotation.x = PI / 2 - 0.25;
    for (const s of [-1, 1]) makeLimb(head, 0.05, 0.012, hairC)(v3(s * 0.52, 0.38, 0.3), v3(s * 0.68, 0.02, 0.22), v3(s * 0.58, -0.36, 0.24));
  }
  const arms = [-1, 1].map(s => ({ s, draw: makeLimb(body, 0.125, 0.075, shirt), hand: makeHand(body, s, mom ? '#ffffff' : '#ffd23c') }));
  return {
    root, head,
    arm(i, elbow, hand, shape = 'fist') {
      const a = arms[i], e = v3(...elbow), h = v3(...hand);
      a.draw(v3(a.s * 0.3, 1.7, 0), e, h); a.hand.position.copy(h); a.hand.quaternion.setFromUnitVectors(UP, h.clone().sub(e).normalize()); a.hand.shape(shape);
    },
    face(mood, t, look = 0) {
      const blink = (t % 2.7) < 0.11 && mood !== 'shock', k = mood + blink + look + mom;
      if (k !== this.last) { this.last = k; drawMood(cv.getContext('2d'), mood, blink, look, mom); tx.needsUpdate = true; }
    },
  };
}
const HERO = makeChar({ shirt: '#f03c46', pants: '#3448a8', shoe: '#ffffff' });
const MUM = makeChar({ shirt: '#ffb21e', pants: '#6a3cb4', shoe: '#e8506e', mom: true });
const SHADE = makeChar({ shirt: '#f03c46', pants: '#3448a8', shoe: '#ffffff' });
const flatShade = new THREE.MeshBasicMaterial({ color: '#c9622e' });
function shadowify() { SHADE.root.traverse(o => { if (o.isMesh) o.material = flatShade; }); }

// ---------- set: one warm study wall ----------
const tex = (w, h, draw) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true });
function plane(p, w, h, mat, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); p.add(m); return m; }
plane(BG, 16, 9, tex(1024, 576, g => {
  const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, '#ffc45c'); gr.addColorStop(1, '#ff9a4c'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
  g.fillStyle = 'rgba(255,255,255,.16)'; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 24, 576);
}), 0, 4.2, -2.6);
const floor = plane(BG, 16, 9, tex(1024, 576, g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#b9653a' : '#c87444'; g.fillRect(i * 64, 0, 64, 576); g.fillStyle = 'rgba(60,20,40,.25)'; g.fillRect(i * 64, (i * 137) % 576, 64, 4); g.fillRect(i * 64, 0, 3, 576); } }), 0, 0, 1.9); floor.rotation.x = -PI / 2;
plane(BG, 2.6, 1.9, tex(520, 380, g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 520, 380); const gr = g.createLinearGradient(0, 0, 0, 380); gr.addColorStop(0, '#2c3c9c'); gr.addColorStop(1, '#8a6ad8'); g.fillStyle = gr; g.fillRect(22, 22, 476, 336);
  g.fillStyle = '#fff6b8'; g.beginPath(); g.arc(380, 110, 46, 0, 2 * PI); g.fill(); for (let i = 0; i < 30; i++) g.fillRect(40 + (i * 97) % 440, 40 + (i * 53) % 220, 5, 5);
  g.fillStyle = '#231c62'; for (let i = 0; i < 7; i++) g.fillRect(30 + i * 68, 260 - (i * 41) % 80, 56, 100 + (i * 41) % 80);
  g.fillStyle = '#fff'; g.fillRect(250, 22, 20, 336); g.fillRect(22, 180, 476, 18);
}), 1.7, 3.35, -2.55);
for (const [x, c] of [[1.7 - 1.6, '#e8486c'], [1.7 + 1.6, '#e8486c']]) for (let i = 0; i < 4; i++) part(BG, new THREE.CylinderGeometry(0.09, 0.13, 2.4, 14), c, x + (i - 1.5) * 0.13, 3.25, -2.42 + (i % 2) * 0.06, 0.012);
box(BG, 1.5, 0.1, 0.5, '#8a4a2c', -3.1, 1.95, -2.3, 0.014);
const jar = new THREE.Group(); jar.position.set(-3.1, 2.34, -2.2); BG.add(jar);
part(jar, new THREE.CylinderGeometry(0.3, 0.27, 0.66, 28), '#6ad4e8'); part(jar, new THREE.CylinderGeometry(0.33, 0.33, 0.1, 28), '#e8486c', 0, 0.37, 0); ball(jar, 0.08, '#e8486c', 0, 0.48, 0);
[[-0.08, 0.08], [0.1, -0.08], [-0.06, -0.2]].forEach(([x, y]) => { const c = part(jar, new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), '#c8782c', x, y, 0.3, 0.012); c.rotation.x = PI / 2; });
for (let i = 0; i < 9; i++) box(BG, 0.16, 0.5 + hash(i) * 0.3, 0.34, ['#e8486c', '#3c8ce8', '#4cbc7c', '#ffd23c'][i % 4], 3.3 + i * 0.19, 2.2 + (0.5 + hash(i) * 0.3) / 2, -2.4, 0.012);
box(BG, 1.9, 0.1, 0.45, '#8a4a2c', 4.05, 2.15, -2.4, 0.014);
box(FG, 2.3, 0.13, 0.9, '#3c8ce8', 0, 1.02, 0.85, 0.02, 0.05); for (const x of [-1, 1]) box(FG, 0.13, 1.0, 0.7, '#2c64b8', x, 0.5, 0.85, 0.02);
box(FG, 0.34, 0.05, 0.46, '#ffffff', -0.19, 1.12, 0.85, 0.01).rotation.y = 0.06; box(FG, 0.34, 0.05, 0.46, '#ffffff', 0.17, 1.12, 0.85, 0.01).rotation.y = -0.06;
const blob = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, depthWrite: false, color: 0x000000, opacity: 0.5 })); m.rotation.x = -PI / 2; FG.add(m); return m; };
const blobH = blob(), blobM = blob();
const sweat = [0, 1, 2].map(() => ball(FG, 0.06, '#9ae0ff', 0, 0, 0, 0.012));

// ---------- timing (snaps to the narration when data.js has the words) ----------
const WD = WORDS.map(w => String(w[2]).toLowerCase().replace(/[^a-z]/g, ''));
function at(phrase, frac) {
  const p = phrase.split(' ');
  for (let i = 0; i <= WD.length - p.length; i++) if (p.every((x, j) => WD[i + j] === x)) return WORDS[i][0];
  return frac * AUDIO_DUR;
}
const T1 = at('unfortunately your', 0.2), T2 = at('she looked', 0.4), T3 = at('then she', 0.53), T4 = at('you froze', 0.65), T5 = at('the shadow did', 0.71), T6 = at('it pointed', 0.8);

// ---------- acting ----------
function act(t) {
  const frozen = t >= T4, dance = t >= T1, point = ease((t - T6) / 0.35), momIn = ease((t - T1 - 0.5) / 1.0);
  const breathe = frozen ? 0 : Math.sin(t * 3) * 0.012;
  HERO.root.position.set(0, breathe, 0); HERO.head.rotation.set(frozen ? 0 : 0.08, t > T6 + 0.9 ? -0.35 : 0, frozen ? 0 : Math.sin(t * 1.7) * 0.05);
  const w = frozen ? 0 : Math.sin(t * 9) * 0.03;
  HERO.arm(0, [-0.6, 1.34, 0.25], [-0.28, 1.26 + w, 0.74], 'open'); HERO.arm(1, [0.6, 1.34, 0.25], [0.28, 1.26 - w, 0.74], frozen ? 'open' : 'fist');
  HERO.face(t >= T6 + 0.9 ? 'nervous' : frozen ? 'shock' : t > T1 + 0.8 ? 'calm' : 'smug', t);
  MUM.root.visible = blobM.visible = t >= T1 + 0.5;
  MUM.root.position.set(lerp(4.6, 2.05, momIn), momIn < 1 ? Math.abs(Math.sin(momIn * 12)) * 0.05 : 0, 0.55); MUM.root.rotation.y = t >= T3 ? -0.62 : -1.05;
  MUM.head.rotation.set(0, t >= T3 ? -0.1 : -0.05, t >= T3 ? 0.09 : 0);
  MUM.arm(0, [-0.62, 1.3, 0.05], [-0.34, 1.12, 0.28], 'fist'); MUM.arm(1, [0.62, 1.3, 0.05], [0.34, 1.12, 0.28], 'fist');
  MUM.face(t >= T3 ? 'bored' : 'side', t, t >= T3 ? -0.3 : -1);
  const d = dance ? t * 8 : 0, s = Math.sin(d), c = Math.cos(d);
  SHADE.root.position.set(-1.75 + (dance ? s * 0.14 : 0), 0.12 + (dance ? Math.abs(s) * 0.18 : 0), -2.45); SHADE.root.scale.set(1.12, 1.12, 0.04); SHADE.root.rotation.z = dance ? s * 0.13 : 0;
  SHADE.head.rotation.z = dance ? -s * 0.25 : 0;
  if (point > 0) SHADE.arm(0, [lerp(-0.7, -0.8, point), lerp(1.9, 1.86, point), 0], [lerp(-0.8, -0.95, point), lerp(2.4, 1.95, point), 0], 'point');
  else SHADE.arm(0, dance ? [-0.72, 1.75 + s * 0.3, 0] : [-0.55, 1.35, 0], dance ? [-0.8, 2.3 + c * 0.4, 0] : [-0.45, 1.0, 0], 'open');
  SHADE.arm(1, dance ? [0.72, 1.75 - s * 0.3, 0] : [0.55, 1.35, 0], dance ? [0.82, 2.3 - c * 0.4, 0] : [0.45, 1.0, 0], 'open');
  blobH.position.set(0, 0.02, 0); blobM.position.set(MUM.root.position.x, 0.02, 0.55);
  sweat.forEach((m, i) => { m.visible = frozen && t < T6 + 2; const q = ((t - T4) * 0.9 + i * 0.33) % 1; m.position.set((i - 1) * 0.5 + (i === 1 ? 0.62 : 0), 3.05 - q * 0.5, 0.45); m.scale.set(0.8, 1.35, 0.8); });
}

// ---------- camera: [start, position, look, fov, background blur px] ----------
const SHOTS_DEF = [
  [0, [0.2, 2.5, 7.6], [-0.3, 1.9, 0], 32, 0],
  [T1 * 0.5, [0.5, 2.45, 3.9], [0, 2.3, 0], 31, 9],
  [T1, [-1.2, 2.3, 7.2], [-1.0, 2.0, -1], 32, 0],
  [(T1 + T2) / 2, [0.9, 1.3, 5.6], [-1.0, 2.1, -1.5], 36, 2],
  [T2, [2.0, 2.45, 3.6], [2.0, 2.4, 0.5], 29, 10],
  [(T2 + T3) / 2, [-0.9, 2.2, 2.6], [-1.8, 2.2, -2.4], 36, 0],         // what she sees
  [T3, [0.9, 2.42, 2.9], [2.0, 2.45, 0.55], 24, 12],
  [T4, [0.15, 2.38, 2.9], [0, 2.42, 0], 26, 12],
  [T5, [-0.7, 1.0, 6.2], [-1.2, 2.2, -1.2], 36, 0],
  [T6, [-2.0, 2.3, 4.6], [-2.4, 2.2, -2], 34, 0],
  [T6 + 0.9, [-2.9, 2.45, 0.9], [-3.1, 2.3, -2.3], 32, 0],            // cookie jar
  [T6 + 1.8, [0.6, 2.5, 6.0], [0.2, 2.05, 0], 33, 3],
];
const SHOTS = SHOTS_DEF.map((s, i) => [s[0], i + 1 < SHOTS_DEF.length ? SHOTS_DEF[i + 1][0] : END, ...s.slice(1)]).filter(s => s[1] - s[0] > 0.2);

function renderOne(t) {
  T = Math.max(0, Math.min(END, t));
  act(T);
  shadowify();                                        // the shadow is a flat copy of the hero
  const sh = SHOTS.find(s => T >= s[0] && T < s[1]) || SHOTS[SHOTS.length - 1];
  const [a, b, pos, look, fov, blur] = sh, k = ease((T - a) / (b - a));
  const c = cam(pos, look, fov); c.pos.lerp(c.look, 0.06 * k); applyCam(c);

  octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, out.width, out.height);
  BG.visible = true; FG.visible = false; renderer.render(stage, camera);
  octx.filter = blur ? `blur(${blur}px)` : 'none';
  const pad = blur ? 24 : 0;               // overscan only hides the soft edge of a blur
  octx.drawImage(renderer.domElement, -pad, -pad * 9 / 16, out.width + pad * 2, out.height + pad * 9 / 8);
  octx.filter = 'none';
  // the wall shadow stays in front of the blurred set but behind the people
  BG.visible = false; FG.visible = true; fgR.render(stage, camera);
  octx.drawImage(fgR.domElement, 0, 0, out.width, out.height);
  // soft glow
  octx.globalCompositeOperation = 'screen'; octx.globalAlpha = 0.16; octx.filter = 'blur(18px)';
  octx.drawImage(out, 0, 0);
  octx.filter = 'none'; octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  const fade = clamp01((T - (END - 0.45)) / 0.45);
  if (fade > 0) { octx.fillStyle = `rgba(0,0,0,${fade})`; octx.fillRect(0, 0, out.width, out.height); }
  return out.toDataURL('image/jpeg', 0.92);
}

window.DUR = END;
window.DURATION = END;
window.SHOTS = SHOTS.map(([a, b]) => [a, b]);
window.BOARD = window.SHOTS;
window.renderFrame = renderOne;
window.ready = false;
(async () => { try { await document.fonts.ready; } catch (e) {} window.ready = true; })();
