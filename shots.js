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
  bright: ['#2373d9', '#69b4f5', '#d9efff', 0xdcecff, 1.15, 0xffffff, 2.3, [-18, 28, 14], 1.05],
  room:   ['#8fc4c8', '#bfe0e2', '#e8f4f2', 0xffffff, 1.48, 0xfff9f0, 1.6, [10, 18, 16], 1.18],
  warm:   ['#f2b382', '#fbd4a4', '#fff0d8', 0xfff3e0, 1.38, 0xffd39c, 1.9, [12, 16, 14], 1.16],
  canyon: ['#f29963', '#f8c494', '#ffedd0', 0xffe8cc, 1.30, 0xffc686, 2.2, [-16, 22, 12], 1.16],
  storm:  ['#252c4b', '#3f4a75', '#6874a0', 0xb6c5ff, 1.10, 0xd8e4ff, 1.4, [-12, 26, 14], 1.12],
  rain:   ['#3a4e6e', '#5a7396', '#8ca4c0', 0xd6e6ff, 1.18, 0xe8f2ff, 1.3, [10, 22, 12], 1.12],
  fire:   ['#3b1c24', '#8e3222', '#ef7638', 0xffc5a0, 1.12, 0xff9248, 1.9, [8, 16, 14], 1.14],
  night:  ['#161b36', '#28325e', '#46548a', 0xc4d2ff, 1.05, 0xdce6ff, 1.25, [10, 20, 18], 1.12],
  dawn:   ['#4d5c94', '#c27a92', '#ffd2aa', 0xffe4d8, 1.28, 0xffbe88, 1.95, [-14, 10, 16], 1.15],
};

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

// ---------- true 3D cast (real volumes, lit and shadowed) ----------
const std = (color, roughness = 0.65, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
function part(parent, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const ball = (r, a = 0, b = PI * 2, c = 0, d = PI) => new THREE.SphereGeometry(r, 32, 24, a, b, c, d);
const tube = (r1, r2, h) => new THREE.CylinderGeometry(r1, r2, h, 20);
const arc = (r, t, a = PI) => new THREE.TorusGeometry(r, t, 8, 24, a);

// cel shading + indigo ink outline
const INK = 0x1b1448;
const celRamp = new THREE.DataTexture(new Uint8Array([168, 172, 182, 204, 232, 248, 255, 255]), 8, 1, THREE.RedFormat);
celRamp.minFilter = celRamp.magFilter = THREE.LinearFilter; celRamp.needsUpdate = true;
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
inkMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntransformed += normalize(normal) * 0.028 * clamp(-(modelViewMatrix * vec4(position, 1.0)).z / 5.0, 1.0, 2.4) / vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));');
};
const rimU = { value: new THREE.Color(0.25, 0.18, 0.1) };
const celMat = (color, r, extra = {}) => {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: celRamp, ...extra });
  m.onBeforeCompile = sh => {
    sh.uniforms.rimCol = rimU;
    sh.fragmentShader = 'uniform vec3 rimCol;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      gl_FragColor.rgb *= mix(vec3(0.78, 0.74, 0.93), vec3(1.0), smoothstep(-0.65, 0.15, normal.x * 0.6 + normal.y));
      gl_FragColor.rgb += rimCol * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);`);
  };
  return m;
};
const inks = {};
function inkFor(c) {
  const hsl = {}; c.getHSL(hsl);
  const col = hsl.l > 0.7 ? new THREE.Color(INK) : c.clone().multiplyScalar(0.22).lerp(new THREE.Color(INK), 0.35);
  const key = col.getHexString();
  if (!inks[key]) { inks[key] = inkMat.clone(); inks[key].color.copy(col); inks[key].onBeforeCompile = inkMat.onBeforeCompile; }
  return inks[key];
}
function ink(group) {
  const list = [];
  group.traverse(m => {
    if (!m.isMesh || !m.material.isMeshToonMaterial || m.material.transparent) return;
    m.geometry.computeBoundingSphere();
    if (m.geometry.boundingSphere.radius > 0.075 && !m.userData.noInk) list.push(m);
  });
  list.forEach(m => m.add(new THREE.Mesh(m.geometry, inkFor(m.material.color))));
}

// sculpted one-piece hair with a shaped hairline and strand lines
function sculptHair(head, style, mat, color) {
  const std = celMat;
  const R = 0.56, line = std(new THREE.Color(color).offsetHSL(0, 0, 0.14), 1);
  const limit = az => {
    const c = Math.cos(az), front = Math.pow(Math.max(0, c), 4);
    if (style === 'long') return PI * (0.82 - 0.52 * front + 0.05 * front * Math.sin(az * 2));
    let v = 0.6 - 0.32 * front + 0.09 * Math.max(0, -c);
    if (style === 'messy') v += 0.045 * front * Math.abs(Math.sin(az * 7));
    if (style === 'slick') v += 0.035 * front * Math.sin(az * 3);
    return PI * v;
  };
  const at = (az, v, grow = 1) => {
    const t = v * limit(az), flare = style === 'long' ? 1 + 0.16 * Math.pow(v, 3) : 1;
    const r = R * 1.09 * grow;
    return new V3(Math.sin(t) * Math.sin(az) * r * flare, 0.58 + Math.cos(t) * r, Math.sin(t) * Math.cos(az) * r * flare - 0.01);
  };
  const geo = new THREE.SphereGeometry(1, 72, 24), uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const p = at(uv.getX(i) * PI * 2 - PI, 1 - uv.getY(i));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  part(head, geo, mat);
  for (let i = 0; i < 18; i++) {
    const az = -PI + (i + 0.5) / 18 * PI * 2;
    const pts = [0.18, 0.4, 0.6, 0.8, 0.95].map((v, j) => at(az + 0.28 * Math.sin(j * 0.8), v, 1.008));
    part(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.007, 5), line).userData.noInk = true;
  }
  if (style === 'messy') [[-0.2, 0.3], [0.02, 0.36], [0.23, 0.28]].forEach(([x, z], i) => {
    const lock = part(head, new THREE.ConeGeometry(0.15, 0.42, 20), mat, x, 1.18 + (i % 2) * 0.05, z - 0.1, 1, 1, 0.6);
    lock.rotation.set(0.5, 0, -0.55 - i * 0.12);
  });
  if (style === 'bun') {
    part(head, ball(0.25), mat, 0, 1.24, -0.12, 1.1, 0.9, 1);
    [0.1, 0.17].forEach(r => part(head, arc(r, 0.008, PI * 1.5), line, 0, 1.25, 0.12).userData.noInk = true);
    part(head, tube(0.018, 0.018, 0.75), std(0x8a4a2a), 0, 1.3, -0.1).rotation.z = 1.25;
  }
}

// layered clothing: inner shirt, lapels, collar, pockets and stitching
function dress(body, o, shirt) {
  const std = celMat;
  const inner = std(0xf4e6cc, 1), seam = std(0xf7f0e4, 1), gold = std(0xe0a840, 1);
  const flat = (w, h, m, x, y, z, rz = 0) => { const p = part(body, RB(w, h, 0.035, 0.012), m, x, y, z); p.rotation.z = rz; p.userData.noInk = h < 0.2; return p; };
  if (o.hoodie) {
    flat(0.42, 0.22, shirt, 0, 1.22, 0.29);
    for (let i = 0; i < 9; i++) [1.31, 1.13].forEach(y => flat(0.028, 0.008, seam, -0.18 + i * 0.045, y, 0.312));
    for (let i = 0; i < 12; i++) flat(0.012, 0.03, gold, 0, 1.36 + i * 0.038, 0.292);
    [-0.07, 0.07].forEach(x => flat(0.04, 0.06, seam, x, 1.47, 0.3));
    [-0.07, 0.07].forEach(x => flat(0.022, 0.28, seam, x, 1.63, 0.29));
    part(body, arc(0.24, 0.085, PI * 2), shirt, 0, 1.82, -0.06).rotation.x = PI / 2 - 0.25;
    return;
  }
  const v = new THREE.Shape(); v.moveTo(-0.15, 0); v.lineTo(0.15, 0); v.lineTo(0, -0.44); v.closePath();
  part(body, new THREE.ExtrudeGeometry(v, { depth: 0.03, bevelEnabled: false }), inner, 0, 1.84, 0.255);
  [-1, 1].forEach(s => {
    flat(0.1, 0.48, shirt, s * 0.115, 1.62, 0.295, s * 0.32);
    flat(0.17, 0.08, inner, s * 0.1, 1.83, 0.25, -s * 0.45);
    flat(0.17, 0.045, shirt, s * 0.2, 1.3, 0.285);
    for (let i = 0; i < 5; i++) flat(0.008, 0.035, seam, s * 0.045, 1.36 - i * 0.08, 0.29);
  });
  [1.32, 1.17].forEach(y => part(body, ball(0.033), gold, 0, y, 0.295));
}

function human3D(o) {
  if (o.mc) o = { ...o, hoodie: o.hoodie || o.shirt, hairStyle: 'none', sweater: false, longSleeve: true };
  const std = celMat;
  const height = 2.75;
  const root = new THREE.Group(); root.name = o.name;
  const body = new THREE.Group(); body.scale.setScalar(height / 3.05); root.add(body);
  const skin = std(0xf7f3ff, 1, { emissive: 0x524c6c }), shirt = std(o.hoodie || o.shirt, 0.8), pants = std(o.pants, 0.85);
  const shoe = std(o.shoe || 0x2b2b35, 0.45), hair = std(o.hair, 0.5), dark = std(0x221a2c, 0.3), white = std(0xffffff, 0.25);

  const limb = (x, y, len, r, mat, endMat, isLeg) => {
    const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p);
    part(p, ball(r * 1.15), mat);
    part(p, tube(r * 1.1, r * 0.85, len), mat, 0, -len / 2, 0);
    part(p, ball(r * 0.85), mat, 0, -len, 0);
    if (isLeg) part(p, ball(0.17), endMat, 0, -len - 0.03, 0.09, 1, 0.65, 1.55);

    return p;
  };
  const leg = x => {
    const p = limb(x, 1.01, 0.43, 0.15, pants, pants, false); p.children.pop();
    const knee = new THREE.Group(); knee.position.y = -0.43; p.add(knee);
    part(knee, tube(0.14, 0.12, 0.43), pants, 0, -0.215, 0); part(knee, ball(0.17), shoe, 0, -0.46, 0.09, 1, 0.65, 1.55);
    p.userData.knee = knee; return p;
  };
  const legL = leg(-0.2), legR = leg(0.2);
  part(body, tube(0.34, 0.39, 0.66), shirt, 0, 1.36, 0, 1, 1, 0.72);
  part(body, ball(0.34), shirt, 0, 1.69, 0, 1, 0.5, 0.72);
  part(body, ball(0.39), pants, 0, 1.04, 0, 1, 0.45, 0.72);
  part(body, arc(0.14, 0.035, PI * 2), std(0xffffff, 0.8), 0, 1.84, 0).rotation.x = PI / 2;
  part(body, tube(0.11, 0.12, 0.16), skin, 0, 1.88, 0);
  dress(body, o, shirt);
  if (o.sash) part(body, new THREE.BoxGeometry(0.09, 0.85, 0.05), std(o.sash, 0.4), 0, 1.4, 0.285).rotation.z = 0.65;

  const sleeveEnd = o.longSleeve || o.sweater || o.hoodie;
  const arm = side => {
    const p = new THREE.Group(); p.position.set(side * 0.43, 1.66, 0); body.add(p);
    part(p, ball(0.15), shirt); part(p, tube(0.14, 0.12, 0.32), shirt, 0, -0.16, 0);
    const elbow = new THREE.Group(); elbow.position.y = -0.32; p.add(elbow);
    part(elbow, ball(0.12), shirt); part(elbow, tube(0.12, 0.13, 0.24), sleeveEnd ? shirt : skin, 0, -0.12, 0);
    part(elbow, arc(0.115, 0.032, PI * 2), shirt, 0, -0.24, 0).rotation.x = PI / 2;
    if (o.hoodie) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; part(elbow, ball(0.012), basic(0xeef2ff), Math.cos(a) * 0.135, -0.19, Math.sin(a) * 0.135); }
    const hand = new THREE.Group(); hand.position.y = -0.34; hand.scale.setScalar(1.28); hand.rotation.y = -side * 0.35; elbow.add(hand);
    part(hand, ball(0.1), skin, 0, 0, 0, 1, 1.1, 0.75);
    [-0.069, -0.023, 0.023, 0.069].forEach((x, i) => {
      const fg = new THREE.Group(); fg.position.set(x, -0.075, 0); fg.rotation.z = x * 1.6; hand.add(fg);
      const len = i === 0 || i === 3 ? 0.075 : 0.095;
      part(fg, tube(0.029, 0.027, len), skin, 0, -len / 2, 0);
      const tip = new THREE.Group(); tip.position.y = -len; tip.rotation.x = -0.45; fg.add(tip);
      part(tip, ball(0.028), skin); part(tip, tube(0.027, 0.025, 0.06), skin, 0, -0.03, 0); part(tip, ball(0.025), skin, 0, -0.06, 0);
    });
    part(hand, ball(0.04), skin, -side * 0.11, -0.04, 0.02, 1, 1.9, 1).rotation.z = -side * 0.55;
    p.userData.elbow = elbow; return p;
  };
  const armL = arm(-1), armR = arm(1);

  const head = new THREE.Group(); head.position.y = 1.86; head.scale.setScalar(1.04); body.add(head);
  const R = 0.56;
  part(head, ball(R), skin, 0, 0.56, 0, 1, o.mc ? 1 : 0.98, o.mc ? 1 : 0.94);
  if (!o.mc) [-1, 1].forEach(s => part(head, ball(0.11), skin, s * 0.55, 0.52, 0, 0.55, 1, 0.8));
  if (!o.mc) part(head, ball(0.055), skin, 0, 0.45, 0.53);

  const eyes = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * 0.2, 0.57, 0.47); head.add(g);
    const open = new THREE.Group(); g.add(open);
    part(open, ball(0.085), basic(INK), 0, 0, 0.04, 1, 1.35, 0.5);
    part(open, ball(0.028), basic(0xffffff), 0.026, 0.047, 0.083);
    part(open, ball(0.013), basic(0xffffff), -0.026, -0.044, 0.085);
    const lid = part(open, ball(0.098, 0, PI * 2, 0, PI / 2), skin, 0, 0, 0.035, 1.05, 1.4, 0.8);
    lid.userData.noInk = true;
    part(lid, arc(0.098, 0.016), basic(INK)).rotation.x = PI / 2;
    const shut = part(g, arc(0.11, 0.022), basic(INK), 0, 0, 0.07);
    const brow = part(head, arc(0.15, 0.027, PI * 0.5), basic(INK), s * 0.21, 0.66, 0.53);
    brow.geometry.rotateZ(PI / 4); brow.geometry.translate(0, -0.13, 0);
    const blush = part(head, ball(0.085), std(0xff8f9c, 0.8, { transparent: true, opacity: 0.6 }), s * 0.33, 0.39, 0.414, 1, 0.6, 0.25);
    return { s, g, open, lid, shut, brow, blush };
  });

  const lip = basic(INK);
  const mouths = {
    smile: part(head, arc(0.11, 0.02), lip, 0, 0.33, 0.5),
    frown: part(head, arc(0.1, 0.02), lip, 0, 0.23, 0.495),
    flat: part(head, new THREE.BoxGeometry(0.17, 0.03, 0.04), lip, 0, 0.28, 0.505),
    o: part(head, ball(0.072), dark, 0, 0.27, 0.485, 1, 1.15, 0.5),
    grin: part(head, ball(0.13, 0, PI * 2, PI / 2, PI / 2), dark, 0, 0.32, 0.48, 1.1, 0.9, 0.5),
    wavy: new THREE.Group(),
  };
  mouths.smile.rotation.z = PI;
  head.add(mouths.wavy);
  for (let i = 0; i < 4; i++) part(mouths.wavy, arc(0.033, 0.015), lip, -0.099 + i * 0.066, 0.28, 0.505).rotation.z = i % 2 ? PI : 0;

  // hair, hats, glasses, facial hair
  const cap = (mat, r = R * 1.07, cut = 0.42) => { const c = part(head, ball(r, 0, PI * 2, 0, PI * cut), mat, 0, 0.58, -0.02); c.rotation.x = -0.38; return c; };
  const style = o.hairStyle;
  if (['messy', 'slick', 'long', 'bun'].includes(style)) sculptHair(head, style, hair, o.hair);
  if (style === 'grandpa') [-1, 1].forEach(s => part(head, ball(0.23), hair, s * 0.47, 0.72, -0.12));
  if (style === 'cap') { const c = std(o.capCol, 0.6); cap(c, R * 1.09, 0.38); part(head, tube(0.3, 0.3, 0.05), c, 0, 0.91, 0.46, 1.15, 1, 0.9); }
  if (o.hat === 'top') { const c = std(0x1c1a26, 0.35); part(head, tube(0.52, 0.52, 0.06), c, 0, 1.06, 0); part(head, tube(0.33, 0.33, 0.5), c, 0, 1.33, 0); }
  if (o.glasses) {
    const g = std(o.glasses, 0.25, { metalness: 0.7 });
    [-1, 1].forEach(s => part(head, arc(0.15, 0.018, PI * 2), g, s * 0.2, 0.57, 0.58));
    part(head, new THREE.BoxGeometry(0.11, 0.02, 0.02), g, 0, 0.6, 0.59);
  }
  if (o.mustache) [-1, 1].forEach(s => part(head, ball(0.09), std(o.mustache), s * 0.075, 0.37, 0.52, 1.3, 0.55, 0.6).rotation.z = -s * 0.3);
  if (o.beard) part(head, ball(0.3), std(o.beard, 0.9), 0, 0.02, 0.33, 1.15, 0.85, 0.7);

  const sweat = part(head, ball(0.07), std(0x8fd4ff, 0.1), 0.45, 0.8, 0.37, 0.8, 1.35, 0.6);
  const bandage = part(head, new THREE.BoxGeometry(0.25, 0.1, 0.04), std(0x3da8ff), -0.29, 0.84, 0.47);
  bandage.rotation.set(-0.3, -0.45, 0.4);

  function face(f = {}) {
    const e = f.eyes || 'normal', br = f.brow || (e === 'angry' ? 'angry' : 'normal');
    eyes.forEach(p => {
      const closed = e === 'closed' || e === 'blink' || e === 'happy';
      p.open.visible = !closed; p.shut.visible = closed;
      p.shut.rotation.z = e === 'happy' ? 0 : PI;
      p.g.scale.setScalar(e === 'wide' || e === 'sparkle' ? 1.18 : 1);
      p.lid.visible = e === 'half' || e === 'angry';
      p.lid.rotation.set(e === 'half' ? 0.2 : e === 'angry' ? 0.1 : -0.35, 0, e === 'angry' ? p.s * 0.35 : 0);
      p.brow.position.y = br === 'up' ? 0.85 : br === 'angry' ? 0.75 : 0.8;
      p.brow.rotation.z = br === 'angry' ? p.s * 0.38 : br === 'sad' ? -p.s * 0.32 : 0;
      p.blush.visible = !!f.blush;
    });
    const key = { wavy: 'frown', laugh: 'grin', open: 'grin', talk: 'o', tiny: 'flat', smirk: 'smile' }[f.mouth] || f.mouth || 'smile';
    Object.entries(mouths).forEach(([n, m]) => m.visible = n === key);
    mouths.smile.rotation.z = f.mouth === 'smirk' ? PI + 0.25 : PI;
    mouths.flat.scale.x = f.mouth === 'tiny' ? 0.55 : 1;
    sweat.visible = !!f.sweat;
  }
  let last = {};
  function pose(p = {}) {
    last = p;
    armL.rotation.set(p.aLx || 0, 0, -(p.aLz ?? 0.1));
    armR.rotation.set(p.aRx || 0, 0, p.aRz ?? 0.1);
    [armL, armR].forEach(a => a.userData.elbow.rotation.x = p.ik ? 0 : -0.25);
    [legL, legR].forEach((l, i) => {
      l.rotation.x = (i ? p.lR : p.lL) || 0; l.userData.knee.rotation.x = 0;
      if (p.ik) { const [dy, dz] = p.ik[i], d = Math.min(0.859, Math.hypot(dy, dz)), b = Math.acos(d / 0.86); l.rotation.x = -(Math.atan2(dz, dy) + b) - (p.tx || 0); l.userData.knee.rotation.x = 2 * b; }
    });
    body.rotation.set(p.tx || 0, 0, p.tz || 0);
    body.position.set(0, (p.y || 0) + (p.ik ? 1.01 * (1 - Math.cos(p.tx || 0)) : 0), p.ik ? -1.01 * Math.sin(p.tx || 0) : 0);
    bandage.visible = !!p.bandage;
  }
  ink(body);
  face(); pose();
  function move(t, walking, phase) {
    const w = Math.sin, riding = !!last.ik, talk = Math.max(0, w(t * 0.9)) ** 3;
    head.rotation.set(w(t * 2.1) * 0.05 + talk * w(t * 9) * 0.04, w(t * 0.75) * 0.22, w(t * 1.3) * 0.06);
    body.scale.y = body.scale.x * (1 + w(t * 2.4) * 0.012);
    if (riding) return;
    body.rotation.z = (last.tz || 0) + w(t * 1.1) * 0.035;
    const swing = walking ? w(phase) * 0.6 : 0, lift = Math.max(0, w(t * 1.7)) ** 2;
    armL.rotation.x = (last.aLx || 0) - swing + w(t * 1.6) * 0.07;
    armR.rotation.x = (last.aRx || 0) + swing - lift * talk * 0.5;
    armL.rotation.z = -(last.aLz ?? 0.1) - w(t * 2.4) * 0.05;
    armR.rotation.z = (last.aRz ?? 0.1) + w(t * 2.4) * 0.05 + talk * 0.2;
    armL.userData.elbow.rotation.x = -0.25 - Math.max(0, w(t * 1.2 + 2)) * 0.3;
    armR.userData.elbow.rotation.x = -0.25 - talk * (0.9 + w(t * 6) * 0.25);
    if (walking) [legL, legR].forEach((l, i) => { const a = (i ? -1 : 1) * w(phase); l.rotation.x = a * 0.6; l.userData.knee.rotation.x = Math.max(0, -a) * 0.8; });
    body.position.y = (last.y || 0) + (walking ? Math.abs(w(phase)) * 0.06 : 0);
    if (t % 3.7 < 0.12) eyes.forEach(p => { if (p.open.visible) p.open.scale.y = 0.12; }); else eyes.forEach(p => p.open.scale.y = 1);
  }
  return { root, head, face, pose, animate: move };
}

const C_HERO_KID = human3D({ mc: true, name: 'kid', skin: 0xfff8fa, shirt: 0x4b8ef5, pants: 0x434d7a, shoe: 0x3b4266, hair: 0x5c382a, hairStyle: 'messy' });
const C_BULLY = human3D({ name: 'bully', skin: 0xffe9dc, shirt: 0xf07a3c, pants: 0x4a455a, hair: 0x3e2a20, hairStyle: 'cap', capCol: 0xe64848 });
const C_TEEN = human3D({ mc: true, name: 'teen', skin: 0xfff8fa, shirt: 0x3d82d6, hoodie: 0x2c60a8, pants: 0x3a4060, hair: 0x5c382a, hairStyle: 'messy' });
const C_TEEN_ZAP = human3D({ mc: true, name: 'teenzap', skin: 0xfff8fa, shirt: 0x3d82d6, hoodie: 0x2c60a8, pants: 0x3a4060, hair: 0x5c382a, hairStyle: 'none' });
const C_HERO = human3D({ mc: true, name: 'hero', skin: 0xfff8fa, shirt: 0x3d6fc8, sweater: true, pants: 0x313854, shoe: 0x282d46, hair: 0x5c382a, hairStyle: 'messy', longSleeve: true });
const C_HERO_TORN = human3D({ mc: true, name: 'herotorn', skin: 0xf4eef2, shirt: 0x45536e, sweater: true, pants: 0x2e334a, shoe: 0x282d46, hair: 0x4f3024, hairStyle: 'messy', longSleeve: true });
const C_MOM = human3D({ name: 'mom', skin: 0xfff5f5, shirt: 0xc28be8, sweater: true, pants: 0x564d78, hair: 0x6e3f32, hairStyle: 'long', longSleeve: true });
const C_DAD = human3D({ name: 'dad', skin: 0xffefe6, shirt: 0x5c8f6e, sweater: true, pants: 0x43485e, hair: 0x382824, hairStyle: 'slick', glasses: 0xdca024, mustache: 0x382824, longSleeve: true });
const C_DOC = human3D({ name: 'doc', skin: 0xfff2ee, shirt: 0xf6f8fc, sweater: true, pants: 0x546888, hair: 0xe6e4f2, hairStyle: 'grandpa', glasses: 0xdca024, beard: 0xeae8f4, longSleeve: true });
const C_MAYA = human3D({ name: 'maya', skin: 0xffeef0, shirt: 0x3cb8b2, pants: 0x2f7d86, shoe: 0x31215a, hair: 0x2b2042, hairStyle: 'bun', longSleeve: true });
const C_MAYA_OLD = human3D({ name: 'mayaold', skin: 0xf8e9e8, shirt: 0xb68cb8, sweater: true, pants: 0x4c4c6a, hair: 0xd2d4e4, hairStyle: 'bun', glasses: 0xdca024, longSleeve: true });
const C_KELLER = human3D({ name: 'keller', skin: 0xf6edf4, shirt: 0x32344c, sweater: true, pants: 0x26283e, shoe: 0x1d1f32, hair: 0x868a9c, hairStyle: 'slick', glasses: 0xc0c8dc, longSleeve: true });
const C_SCI = human3D({ name: 'sci', skin: 0xfff4f0, shirt: 0xf4f6fc, pants: 0x4a556e, hair: 0x5e3b2e, hairStyle: 'messy', glasses: 0x8aa4c8, longSleeve: true });
const C_RICH = human3D({ name: 'rich', skin: 0xffeae0, shirt: 0x8f3448, pants: 0x2e2a3c, hair: 0x2d2432, hairStyle: 'slick', hat: 'top', sash: 0xf2c94c, longSleeve: true });
const C_COP = human3D({ name: 'cop', skin: 0xfff0ea, shirt: 0x33538c, pants: 0x273b66, hair: 0x3a2a24, hairStyle: 'cap', capCol: 0x284374, longSleeve: true });

function makeFirefighter(i) {
  return human3D({ name: 'ff' + i, skin: 0xffe8da, shirt: 0x2f3448, sash: 0xf5d038, pants: 0x282d40, hair: 0x2a1e18, hairStyle: 'cap', capCol: 0xd93f3b, longSleeve: true });
}
const C_FF1 = makeFirefighter(1), C_FF2 = makeFirefighter(2), C_FF3 = makeFirefighter(3);

const C_EX0 = human3D({ name: 'ex0', skin: 0xf6dcd0, shirt: 0xf4cf64, pants: 0x3c4058, hair: 0x4a2c20, hairStyle: 'long' });
const C_EX1 = human3D({ name: 'ex1', skin: 0xf6dcd0, shirt: 0xa46cc8, pants: 0x3c4058, hair: 0x4a2c20, hairStyle: 'bun' });
const C_EX2 = human3D({ name: 'ex2', skin: 0xf6dcd0, shirt: 0x4cd088, pants: 0x3c4058, hair: 0x4a2c20, hairStyle: 'messy' });
const CAST = [C_HERO_KID, C_BULLY, C_TEEN, C_TEEN_ZAP, C_HERO, C_HERO_TORN, C_MOM, C_DAD, C_DOC, C_MAYA, C_MAYA_OLD, C_KELLER, C_SCI, C_RICH, C_COP, C_FF1, C_FF2, C_FF3, C_EX0, C_EX1, C_EX2];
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

// ---------- realistic outdoor world ----------
// Scale: a 3-unit character is about 1.75 m, so 400 m of street is about 690 units
const STREET_LEN = 690;
const glowWin = new THREE.MeshStandardMaterial({ color: 0x9fc8e8, roughness: 0.12, metalness: 0.35, emissive: 0xffc46a, emissiveIntensity: 0 });
const glowBulb = new THREE.MeshStandardMaterial({ color: 0xfff6df, emissive: 0xffd27a, emissiveIntensity: 0.15 });
const radial = rgb => canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.25, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.clearRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const haloMat = new THREE.SpriteMaterial({ map: radial('255,210,130'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const poolMat = new THREE.MeshBasicMaterial({ map: radial('255,200,120'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
const nightOnly = [], dayOnly = [];

function addLamp(parent, x, z, withLight = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const iron = std(0x2b2f36, 0.45, { metalness: 0.6 }), dir = x < 0 ? 1 : -1;
  part(g, tube(0.16, 0.22, 0.35), iron, 0, 0.17, 0);
  part(g, tube(0.07, 0.1, 5.2), iron, 0, 2.7, 0);
  part(g, new THREE.BoxGeometry(1.0, 0.09, 0.09), iron, dir * 0.5, 5.25, 0);
  part(g, tube(0.14, 0.3, 0.22), iron, dir, 5.18, 0);
  part(g, ball(0.17), glowBulb, dir, 5.02, 0);
  const halo = new THREE.Sprite(haloMat); halo.position.set(dir, 5.0, 0); halo.scale.set(2.6, 2.6, 1); g.add(halo);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), poolMat); pool.rotation.x = -PI / 2; pool.position.set(dir, 0.14, 0); g.add(pool);
  nightOnly.push(halo, pool);
  if (withLight) { const l = new THREE.PointLight(0xffc477, 8, 16, 1); l.position.set(dir, 4.8, 0); g.add(l); nightOnly.push(l); }
}

function makeHouse(wallCol, roofCol) {
  const g = new THREE.Group();
  const wall = std(wallCol, 0.9), roof = std(roofCol, 0.75), trim = std(0xf7f5ef, 0.6), wood = std(0x6b4330, 0.6);
  const box = (w, h, d, m, x, y, z) => part(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  box(5.4, 0.4, 4.8, std(0x8d8a86, 0.95), 0, 0.2, 0);
  box(5.2, 4.0, 4.6, wall, 0, 2.4, 0);
  const tri = new THREE.Shape(); tri.moveTo(-2.6, 0); tri.lineTo(2.6, 0); tri.lineTo(0, 1.9); tri.closePath();
  part(g, new THREE.ExtrudeGeometry(tri, { depth: 4.6, bevelEnabled: false }), wall, 0, 4.4, -2.3);
  [-1, 1].forEach(s => {
    box(3.55, 0.18, 5.1, roof, s * 1.45, 5.38, 0).rotation.z = -s * 0.63;
    box(0.14, 0.14, 5.1, trim, s * 2.88, 4.34, 0);
  });
  box(0.55, 1.6, 0.55, std(0x9a5444, 0.9), 1.4, 5.9, -0.9);
  box(0.7, 0.14, 0.7, trim, 1.4, 6.74, -0.9);
  box(1.15, 2.2, 0.1, trim, 0, 1.5, 2.33);
  box(0.95, 2.05, 0.12, wood, 0, 1.45, 2.35);
  part(g, ball(0.06), std(0xd9b24a, 0.3, { metalness: 0.8 }), 0.3, 1.45, 2.45);
  box(1.7, 0.12, 0.8, roof, 0, 2.75, 2.65);
  box(1.6, 0.18, 0.7, trim, 0, 0.35, 2.65);
  [[-1.65, 1.7], [1.65, 1.7], [-1.65, 3.55], [1.65, 3.55], [0, 3.55]].forEach(([x, y]) => {
    box(1.16, 1.12, 0.08, trim, x, y, 2.32);
    box(0.98, 0.94, 0.1, glowWin, x, y, 2.33);
    box(0.06, 0.94, 0.12, trim, x, y, 2.34);
    box(0.98, 0.06, 0.12, trim, x, y, 2.34);
    box(1.3, 0.1, 0.24, trim, x, y - 0.6, 2.4);
  });
  return g;
}

function buildStreet(set) {
  const flat = (w, d, col, x, y, z = 0, h = 0.08) => { const m = part(set, new THREE.BoxGeometry(w, h, d), std(col, 0.95), x, y, z); m.castShadow = false; return m; };
  flat(700, STREET_LEN + 140, 0xffffff, 0, -0.06).material = std(0xffffff, 1, { map: grain('#6c8a4c', ['#5b7940', '#7e9856', '#8a9a5e', '#55703c'], 90, 110) });
  flat(8.5, STREET_LEN, 0xffffff, 0, 0.04).material = std(0xffffff, 0.85, { map: grain('#55575c', ['#43454a', '#696b70', '#7b7c80', '#3a3c41'], 2, 160) });
  [-1, 1].forEach(s => { flat(2.2, STREET_LEN, 0xb9b7b1, s * 5.55, 0.07); flat(0.22, STREET_LEN, 0xdcdad3, s * 4.35, 0.09, 0, 0.14); });
  for (let z = -STREET_LEN / 2 + 2; z < STREET_LEN / 2; z += 3.4) flat(0.22, 1.8, 0xf4f2e8, 0, 0.09, z, 0.01);
  const walls = [0xe9dcc3, 0xd8c3b0, 0xc3d3dc, 0xead9a8, 0xd5ddc8], roofs = [0x8c3f36, 0x45505e, 0x6d4a3a];
  let n = 0;
  for (let z = -STREET_LEN / 2 + 8; z < STREET_LEN / 2; z += 11) [-1, 1].forEach(s => {
    const shop = n % 5 === 3, house = shop ? makeShop(walls[n % 5], roofs[n % 3], n) : makeHouse(walls[(n * 3) % 5], roofs[(n * 7) % 3]);
    if (!shop) {
      house.scale.set(0.88 + hash(n) * 0.25, 0.85 + hash(n + 1) * 0.4, 1);
      if (n % 3 === 0) { bx3(house, 2.6, 2.4, 3.6, walls[(n + 2) % 5], 3.8, 1.2, -0.3); bx3(house, 2.9, 0.22, 3.9, roofs[n % 3], 3.8, 2.5, -0.3); bx3(house, 2.1, 1.8, 0.1, 0x8d9096, 3.8, 0.95, 1.52); }
      if (n % 3 === 1) { bx3(house, 1.5, 1.2, 1.4, walls[n % 5], -1.2, 5.6, 1.3); bx3(house, 1.8, 0.16, 1.7, roofs[n % 3], -1.2, 6.3, 1.3); part(house, new THREE.BoxGeometry(0.8, 0.7, 0.06), glowWin, -1.2, 5.65, 2.03); }
      bx3(house, 1.2, 0.04, 3.4, 0xaaa59a, 0, 0.04, 4.4);
      for (let k = 0; k < 10; k++) part(house, ball(0.3 + hash(n + k) * 0.25), std([0x46683a, 0x5b7c44][k % 2], 1), (k < 5 ? -2.6 : 1.1) + (k % 5) * 0.38, 0.3, 2.85);
    }
    n++;
    house.position.set(s * 12.5, 0, z); house.rotation.y = -s * PI / 2; set.add(house);
    if (Math.abs(z) > 60) house.traverse(m => m.castShadow = false);
  });
  for (let z = -STREET_LEN / 2 + 10, i = 0; z < STREET_LEN / 2; z += 22, i++) addLamp(set, (i % 2 ? 1 : -1) * 5.9, z, Math.abs(z + 4) < 24);
}

// white sun disc
const sunDisc = new THREE.Group(); sunDisc.position.set(-110, 75, -380); scene.add(sunDisc);
sunDisc.add(new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false })));
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial('255,255,245'), transparent: true, depthWrite: false, fog: false }));
sunGlow.scale.set(70, 70, 1); sunDisc.add(sunGlow);

// long view distance, sky pushed behind the street, soft shadows
camera.far = 1500; camera.updateProjectionMatrix();
sky.material.fog = false; sky.frustumCulled = false;
if (sky.geometry.type === 'SphereGeometry') {
  sky.geometry.computeBoundingSphere();
  sky.scale.setScalar(900 / sky.geometry.boundingSphere.radius);
}
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
sun.shadow.camera.updateProjectionMatrix();

const setMood = k => {
  setSkyBg(...(BG_PRESETS[k] || BG_PRESETS.bright));
  const night = ['night', 'storm', 'rain', 'dawn'].includes(k), day = !night && k !== 'fire';
  nightOnly.forEach(o => o.visible = night);
  dayOnly.forEach(o => o.visible = day);
  glowBulb.emissiveIntensity = night ? 2.2 : 0.15;
  glowWin.emissiveIntensity = night ? 0.9 : 0;
  sunDisc.visible = k === 'bright';
  if (day) hemi.groundColor.set(0x8c8c90);
  scene.fog = k === 'bright' ? new THREE.Fog(0xc3d3e0, 90, 520) : null;
  const dark = ['night', 'storm', 'rain'].includes(k);
  rimU.value.setRGB(...(dark ? [0.4, 0.65, 1.25] : [0.22, 0.15, 0.08]));
  if (day) { sun.color.set(0xffdfb4); sun.intensity = 2.6; hemi.intensity = 1.35; hemi.color.set(0xd9d4ff); hemi.groundColor.set(0x76658f); sun.position.set(-14, 17, 13); }
};

// ---------- realistic bicycle, vehicles and set dressing ----------
const bx3 = (p, w, h, d, c, x, y, z, rough = 0.7, r = 0.05) => part(p, RB(w, h, d, r), std(c, rough), x, y, z);
const cy3 = (p, r, h, c, x, y, z, rough = 0.6) => part(p, tube(r, r, h), std(c, rough), x, y, z);
function rod(p, a, b, r, mat) {
  const va = new V3(...a), d = new V3(...b).sub(va), m = part(p, tube(r, r, d.length()), mat);
  m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return m;
}
function realBike() {
  const g = new THREE.Group(), paint = std(0x1f6fd0, 0.25, { metalness: 0.5 }), steel = std(0xc9ced6, 0.3, { metalness: 0.85 }), rubber = std(0x17171b, 0.9);
  g.userData.wheels = [-0.85, 0.85].map(x => {
    const w = new THREE.Group(); w.position.set(x, 0.55, 0); g.add(w);
    part(w, arc(0.5, 0.06, PI * 2), rubber); part(w, arc(0.43, 0.022, PI * 2), steel);
    for (let i = 0; i < 8; i++) part(w, tube(0.007, 0.007, 0.86), steel).rotation.z = i * PI / 8;
    part(g, arc(0.59, 0.03, PI * 0.7), paint, x, 0.55, 0).rotation.z = PI * 0.15;
    return w;
  });
  const bb = [-0.1, 0.55, 0], seat = [-0.32, 1.08, 0], neck = [0.55, 1.15, 0];
  [[bb, seat], [seat, neck], [bb, neck], [bb, [-0.85, 0.55, 0]], [seat, [-0.85, 0.55, 0]], [neck, [0.85, 0.55, 0]], [neck, [0.45, 1.45, 0]]].forEach(([a, b]) => rod(g, a, b, 0.04, paint));
  bx3(g, 0.36, 0.08, 0.18, 0x222226, -0.33, 1.14, 0);
  rod(g, [0.45, 1.45, -0.34], [0.45, 1.45, 0.34], 0.03, steel);
  [-0.34, 0.34].forEach(z => cy3(g, 0.05, 0.16, 0x17171b, 0.45, 1.45, z).rotation.x = PI / 2);
  part(g, arc(0.15, 0.022, PI * 2), steel, -0.1, 0.55, 0.09);
  g.userData.cranks = [1, -1].map(s => ({ s, arm: part(g, new THREE.BoxGeometry(0.22, 0.045, 0.035), steel), pedal: bx3(g, 0.18, 0.06, 0.16, 0x222226, 0, 0, 0) }));
  return g;
}
// bike travels toward -z; rider faces the same way and pedals
function ride(rider, z, extra = {}) {
  const spin = -z / 0.5, phi = z / 0.9;
  put(hillBike, 0, 0.05, z, PI / 2); put(rider, 0, 0.45, z + 0.3, PI, 0.86);
  hillBike.userData.wheels.forEach(w => w.rotation.z = -spin);
  const legs = hillBike.userData.cranks.map(c => {
    const a = phi + (c.s > 0 ? 0 : PI), x = -0.1 + 0.22 * Math.cos(a), y = 0.55 + 0.22 * Math.sin(a);
    c.arm.position.set((x - 0.1) / 2, (y + 0.55) / 2, c.s * 0.13); c.arm.rotation.z = a; c.pedal.position.set(x, y, c.s * 0.21);
    return [(1.26 - y - 0.17) / 0.8, (x + 0.3) / 0.8];
  });
  rider.pose({ tx: 0.35, aLx: -1.42, aRx: -1.42, aLz: 0.02, aRz: 0.02, ik: legs, ...extra });
}

function wheel(p, x, z, r = 0.5) {
  const w = new THREE.Group(); w.position.set(x, r, z); p.add(w);
  part(w, arc(r * 0.74, r * 0.27, PI * 2), std(0x141418, 0.92));
  part(w, tube(r * 0.55, r * 0.55, 0.22), std(0xcfd4dc, 0.3, { metalness: 0.85 })).rotation.x = PI / 2;
  part(w, tube(r * 0.18, r * 0.18, 0.28), std(0x555a66, 0.4, { metalness: 0.7 })).rotation.x = PI / 2;
  part(p, arc(r * 1.12, 0.07), std(0x25272e, 0.8), x, r, z);
}
function shell(p, pts, width, mat) {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  return part(p, new THREE.ExtrudeGeometry(s, { depth: width - 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4 }), mat, 0, 0, -(width - 0.16) / 2);
}
function vehicle(kind, dented) {
  const t = new THREE.Group(), amb = kind === 'amb', f = amb ? 2.4 : 1.85;
  const paint = std(0xf4f5f7, 0.22, { metalness: 0.3 }), glass = std(0x1d2c3d, 0.05, { metalness: 0.8 }), dk = std(0x2a2d35, 0.7);
  shell(t, [[0, 0.55], [f, 0.55], [f, 1.35], [f - 0.45, 1.55], [f - 0.85, 2.35], [0, 2.35]], 2.4, paint);
  shell(t, [[f - 0.5, 1.6], [f - 0.84, 2.22], [f - 1.45, 2.22], [f - 1.45, 1.6]], 2.48, glass);
  if (amb) {
    bx3(t, 2.5, 2.25, 2.5, 0xf4f5f7, -1.2, 1.72, 0, 0.25, 0.16); bx3(t, 2.4 + f, 0.3, 2.54, 0xd8302f, (f - 2.4) / 2, 1.35, 0);
    [[0xff2b2b, 0.55], [0x2b6bff, -0.55]].forEach(([c, z]) => part(t, RB(0.35, 0.2, 0.5, 0.08), basic(c), 0.4, 2.55, z));
    [-1.27, 1.27].forEach(z => { bx3(t, 0.7, 0.2, 0.02, 0xd8302f, -1.2, 2.1, z); bx3(t, 0.2, 0.7, 0.02, 0xd8302f, -1.2, 2.1, z); });
  } else {
    bx3(t, 3.4, 2.4, 2.55, 0xe7b33a, -1.8, 1.85, 0, 0.45, 0.12);
    for (let x = -3.2; x < -0.3; x += 0.55) [-1.29, 1.29].forEach(z => bx3(t, 0.05, 2.2, 0.03, 0xc7922a, x, 1.85, z));
  }
  bx3(t, 5.2, 0.22, 2.0, 0x2a2d35, amb ? 0 : -0.8, 0.55, 0);
  const bumper = bx3(t, 0.25, 0.32, 2.5, 0x3a3e48, f + 0.08, 0.62, 0, 0.4);
  bx3(t, 0.08, 0.45, 1.2, 0x25272e, f + 0.08, 1.08, 0);
  [-0.88, 0.88].forEach(z => part(t, ball(0.17), std(0xfff6d0, 0.1, { emissive: 0xffdd88, emissiveIntensity: 0.6 }), f + 0.05, 1.08, z, 0.5, 1, 1));
  [-1.42, 1.42].forEach(z => { bx3(t, 0.14, 0.45, 0.2, 0x2a2d35, f - 0.45, 1.75, z); part(t, new THREE.BoxGeometry(0.03, 1.5, 0.02), dk, f - 1.55, 1.45, z * 0.87); });
  (amb ? [-1.5, 1.45] : [-2.6, 0.95]).forEach(x => [-1.2, 1.2].forEach(z => wheel(t, x, z)));
  if (dented) { bumper.rotation.y = 0.16; [[0.3, 1.2, 0.5], [0.22, 0.95, 0.15], [0.26, 1.4, 0.2]].forEach(([r, y, z]) => part(t, new THREE.IcosahedronGeometry(r, 0), dk, f, y, z, 0.5, 1, 1)); }
  return t;
}

const plankTex = (base, rep) => {
  const t = canvasTex(512, 512, g => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(80,40,10,${hash(i) * 0.14})`; g.fillRect(i * 64, 0, 64, 512);
      g.fillStyle = 'rgba(60,30,10,0.35)'; g.fillRect(i * 64, 0, 2, 512); g.fillRect(i * 64, hash(i + 5) * 500, 64, 2);
      for (let j = 0; j < 30; j++) { g.fillStyle = 'rgba(100,55,20,0.12)'; g.fillRect(i * 64 + hash(i * 40 + j) * 60, hash(i + j * 9) * 512, 1.5, 30 + hash(j) * 50); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
};
function floorOver(set, w, d, base) {
  const m = part(set, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: plankTex(base, 3), roughness: 0.45 }), 0, 0.008, 0);
  m.rotation.x = -PI / 2; m.castShadow = false;
}
function plant(s, x, z, k = 1) {
  cy3(s, 0.32 * k, 0.6 * k, 0xb5653f, x, 0.3 * k, z, 0.9);
  for (let i = 0; i < 16; i++) part(s, ball(0.24 * k), std(i % 2 ? 0x3f7d3a : 0x57984a, 0.8), x + (hash(i) - 0.5) * 0.7 * k, (0.8 + hash(i + 3) * 1.1) * k, z + (hash(i + 7) - 0.5) * 0.5 * k, 0.55, 1.3, 0.3).rotation.z = (hash(i + 1) - 0.5) * 1.6;
}
function picture(s, x, y, z, w = 1.3, h = 1.0, c = 0x7fb2cf) { bx3(s, w, h, 0.08, 0x4a3426, x, y, z); bx3(s, w - 0.16, h - 0.16, 0.1, c, x, y, z); bx3(s, w - 0.16, h * 0.28, 0.11, 0x6f9a5a, x, y - h * 0.24, z); }
function cabinet(s, x, y, z, w, h, c) {
  bx3(s, w, h, 0.9, c, x, y, z);
  [-1, 1].forEach(k => { bx3(s, w / 2 - 0.12, h - 0.18, 0.06, c, x + k * w / 4, y, z + 0.46, 0.4); bx3(s, 0.06, 0.34, 0.07, 0xb9bec8, x + k * 0.14, y, z + 0.52, 0.3); });
}
function shelf(s, x, z) {
  bx3(s, 2.4, 3.8, 0.5, 0x7a5236, x, 1.9, z);
  for (let r = 0; r < 4; r++) { bx3(s, 2.25, 0.08, 0.7, 0x9a6b47, x, 0.3 + r * 0.9, z + 0.08); for (let i = 0; i < 10; i++) bx3(s, 0.15, 0.45 + hash(r * 11 + i) * 0.28, 0.4, [0x9c3d3d, 0x3d5f8c, 0x4f7a52, 0xc9a54a][(r + i) % 4], x - 0.96 + i * 0.21, 0.62 + r * 0.9, z + 0.25); }
}
// ---------- dense, varied neighbourhood ----------
function grain(base, dots, rx, ry) {
  const t = canvasTex(256, 256, g => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(hash(i) * 256, hash(i + 9000) * 256, 1 + hash(i + 3) * 2, 1 + hash(i + 5) * 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
function inst(set, geo, mat, list, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, col, ry = 0], i) => {
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (col !== undefined) m.setColorAt(i, c.set(col));
  });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; set.add(m); return m;
}
function car(set, x, z, col, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(1.05); set.add(g);
  const paint = std(col, 0.2, { metalness: 0.55 }), glass = std(0x1b2a3a, 0.05, { metalness: 0.85 });
  shell(g, [[-2.1, 0.45], [2.1, 0.45], [2.15, 1.05], [1.2, 1.25], [-1.55, 1.3], [-2.1, 1.1]], 1.9, paint);
  shell(g, [[-1.45, 1.3], [-0.95, 2.05], [0.45, 2.05], [1.2, 1.28]], 1.72, paint);
  [[[-1.3, 1.4], [-0.9, 1.93], [-0.28, 1.93], [-0.28, 1.4]], [[-0.14, 1.4], [-0.14, 1.93], [0.4, 1.93], [0.95, 1.4]]].forEach(p => shell(g, p, 1.84, glass));
  [-1.35, 1.35].forEach(wx => [-0.93, 0.93].forEach(wz => wheel(g, wx, wz, 0.42)));
  [-0.6, 0.6].forEach(wz => { part(g, RB(0.08, 0.18, 0.4, 0.03), std(0xfff4d0, 0.1), 2.2, 0.9, wz); part(g, RB(0.08, 0.18, 0.4, 0.03), std(0xb02a25, 0.2), -2.15, 0.95, wz); });
}
function leafGeo() {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.22 * Math.sin(v.x * 9) * Math.sin(v.y * 11 + 1) * Math.sin(v.z * 10 + 2)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function streetDetail(set) {
  const trunks = [], leaves = [], blocks = [], tops = [], wins = [], tufts = [], posts = [];
  const tree = (x, z, h, i) => {
    trunks.push([x, h * 0.3, z, 1, h * 0.6, 1]);
    for (let j = 0; j < 8; j++) leaves.push([x + (hash(i + j) - 0.5) * h * 0.34, h * (0.58 + hash(i + j + 30) * 0.38), z + (hash(i + j + 60) - 0.5) * h * 0.34, h * 0.15, h * 0.13, h * 0.15, [0x45663a, 0x557844, 0x3b5a36, 0x6a8448][(i + (j % 2)) % 4]]);
  };
  for (let z = -340, i = 0; z < 340; z += 7.5, i++) [-1, 1].forEach(s => {
    const n = i * 2 + (s > 0 ? 1 : 0);
    tree(s * (8 + hash(n) * 0.6), z + hash(n + 1) * 3, 6.5 + hash(n + 2) * 3.5, n * 11);
    tree(s * (19 + hash(n + 3) * 5), z + 3, 8 + hash(n + 4) * 6, n * 13);
    const h = 4 + hash(n + 5) * 5, x = s * (29 + hash(n + 6) * 6);
    blocks.push([x, h / 2, z, 6, h, 6, [0xc9b9a0, 0xa9b3b8, 0xb89585, 0xd6cfc0][n % 4]]);
    tops.push([x, h + 1.2, z, 4.6, 2.4, 4.6, [0x7a4a40, 0x4c5560, 0x6b5545][n % 3], PI / 4]);
    for (let y = 1.4; y < h - 0.6; y += 1.8) for (let k = -1; k <= 1; k++) wins.push([x - s * 3.03, y, z + k * 1.7, 0.08, 0.9, 0.8]);
    if (i % 2 === 0) { const th = 10 + hash(n + 7) * 22; blocks.push([s * (58 + hash(n + 8) * 30), th / 2, z, 9, th, 11, [0x8796a8, 0x9aa7b5, 0xa89d96][n % 3]]); }
    tree(s * (45 + hash(n + 9) * 8), z + 1, 9 + hash(n + 10) * 5, n * 17);
  });
  for (let i = 0; i < 1800; i++) { const s = i % 2 ? 1 : -1; tufts.push([s * (6.9 + hash(i) * 8), 0.12, (hash(i + 2) - 0.5) * 220, 0.1, 0.22 + hash(i + 3) * 0.2, 0.1, [0x55753f, 0x6d8c48, 0x7f9650][i % 3]]); }
  for (let z = -110; z < 110; z += 0.8) if ((z + 110) % 11 > 2) [-1, 1].forEach(s => posts.push([s * 7.2, 0.55, z, 0.08, 1.1, 0.14]));
  const white = std(0xffffff, 0.95);
  inst(set, tube(0.17, 0.32, 1), std(0x5d4637, 1), trunks, true);
  inst(set, leafGeo(), white, leaves, false);
  inst(set, new THREE.BoxGeometry(1, 1, 1), white, blocks);
  inst(set, new THREE.ConeGeometry(1, 1, 4), white, tops);
  inst(set, new THREE.BoxGeometry(1, 1, 1), glowWin, wins);
  inst(set, new THREE.ConeGeometry(1, 1, 5), white, tufts);
  inst(set, new THREE.BoxGeometry(1, 1, 1), std(0xe4ded2, 0.8), posts);
  [-1, 1].forEach(s => [0.4, 0.85].forEach(y => bx3(set, 0.06, 0.09, 220, 0xe4ded2, s * 7.2, y, 0)));
  // hills on the horizon
  const hills = [];
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; hills.push([s * (125 + hash(i) * 40), -4, -360 + i * 29, 45, 16 + hash(i + 1) * 20, 45, [0x6f8a6a, 0x7d93a0, 0x5f7c62][i % 3]]); }
  for (let i = 0; i < 9; i++) hills.push([-200 + i * 50, -5, i % 2 ? 400 : -400, 45, 20 + hash(i + 40) * 18, 40, 0x728c86]);
  inst(set, ball(1), white, hills);
  // road wear, parked cars and street furniture (kept clear of the ride cameras)
  for (let i = 0; i < 90; i++) { const m = bx3(set, 0.04, 0.004, 0.6 + hash(i) * 2, 0x2b2d32, (hash(i + 1) - 0.5) * 7.6, 0.086, (hash(i + 2) - 0.5) * 160, 1, 0.002); m.rotation.y = (hash(i + 3) - 0.5) * 1.2; }
  for (let z = -100; z < 100; z += 23) { cy3(set, 0.55, 0.02, 0x35383f, 1.7, 0.09, z, 0.5); for (let k = -3; k <= 3; k++) bx3(set, 0.55, 0.01, 2.6, 0xd9d6cc, k * 1.1, 0.09, z + 8 + (z > -30 && z < 20 ? 40 : 0), 0.9, 0.004); }
  [-86, -64, -45, -27, 21, 33, 52, 71, 95].forEach((z, i) => car(set, (i % 2 ? 1 : -1) * 3.15, z, [0x8c2f2a, 0xd9dbdd, 0x2f3f55, 0x6d7276, 0x2f5a4c][i % 5], PI / 2));
  for (let z = -105, i = 0; z < 110; z += 30, i++) {
    cy3(set, 0.13, 10, 0x4d3b2c, -6.9, 5, z, 1); bx3(set, 1.8, 0.14, 0.14, 0x4d3b2c, -6.9, 9.6, z);
    [-7.6, -6.2].forEach(x => bx3(set, 0.03, 0.03, 30, 0x222428, x, 9.65, z + 15));
  }
  for (let z = -94, i = 0; z < 100; z += 17, i++) {
    const s = i % 2 ? 1 : -1;
    if (Math.abs(z) < 14) continue;
    cy3(set, 0.2, 0.65, 0xb03a30, s * 5, 0.45, z, 0.4); part(set, ball(0.22), std(0xb03a30, 0.4), s * 5, 0.8, z);
    bx3(set, 0.8, 1.3, 0.8, i % 3 ? 0x3d5c46 : 0x35506e, s * 6.2, 0.8, z + 4);
    cy3(set, 0.05, 2.8, 0x8d9299, -s * 4.9, 1.4, z + 7); bx3(set, 0.08, 0.8, 0.8, 0x2f64a8, -s * 4.9, 3.0, z + 7);
  }
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial('255,255,255'), transparent: true, opacity: 0.75, depthWrite: false, fog: false }));
    c.position.set((hash(i) - 0.5) * 520, 50 + hash(i + 1) * 60, (i % 2 ? 1 : -1) * (280 + hash(i + 2) * 100)); c.scale.set(90 + hash(i + 3) * 60, 24, 1); set.add(c); dayOnly.push(c);
  }
}
// corner shop so the row of houses is not all one design
function makeShop(wallCol, accent, i) {
  const g = new THREE.Group(), box = (w, h, d, c, x, y, z) => bx3(g, w, h, d, c, x, y, z, 0.8);
  box(6, 6.4, 4.4, wallCol, 0, 3.2, 0); box(6.3, 0.35, 4.7, 0xd8d2c4, 0, 6.5, 0); box(1.6, 0.8, 1.6, 0x8d9096, 1.5, 7.0, -0.5);
  part(g, new THREE.BoxGeometry(5.2, 2.2, 0.1), glowWin, 0, 1.35, 2.22);
  for (let x = -2.6; x <= 2.6; x += 1.3) box(0.1, 2.3, 0.14, 0x2f3238, x, 1.35, 2.25);
  for (let k = 0; k < 11; k++) box(0.5, 0.1, 1.2, k % 2 ? accent : 0xf0ebdf, -2.5 + k * 0.5, 2.8, 2.7);
  const sg = sign(['BAKERY', 'MARKET', 'BOOKS', 'CAFE'][i % 4], 3.6, 0.7, '#2f3b46', '#f3ead6', 110); sg.position.set(0, 3.5, 2.28); g.add(sg);
  [-2, 0, 2].forEach(x => { box(1.2, 1.3, 0.08, 0xe9e4d8, x, 4.9, 2.22); part(g, new THREE.BoxGeometry(1.0, 1.1, 0.1), glowWin, x, 4.9, 2.24); box(1.3, 0.3, 0.4, 0x6b4a34, x, 4.1, 2.35); for (let k = 0; k < 4; k++) part(g, ball(0.17), std(k % 2 ? 0x4c7a3c : 0xb5546a, 0.9), x - 0.45 + k * 0.3, 4.3, 2.4); });
  return g;
}
// shop fronts behind the crosswalk
function cityDetail(set) {
  for (let i = -3; i <= 3; i++) {
    const h = makeShop([0xa9755f, 0x9aa3a0, 0xc2a878, 0x8b95a8][(i + 3) % 4], [0x8c3f36, 0x2f5a4c, 0x35506e][(i + 3) % 3], i + 3);
    h.position.set(i * 6.4, 0.2, -11.6); h.scale.y = 1 + hash(i + 8) * 0.45; set.add(h);
  }
  for (let i = -8; i <= 8; i++) { const h = 9 + hash(i + 20) * 14; bx3(set, 4.6, h, 3, [0x56627a, 0x6b6f84, 0x4d5a70][(i + 8) % 3], i * 5, h / 2, -20); for (let y = 2; y < h - 1; y += 1.6) for (let k = -1; k <= 1; k++) part(set, new THREE.PlaneGeometry(0.7, 0.8), glowWin, i * 5 + k * 1.3, y, -18.45); }
  [-13, 12].forEach((x, i) => car(set, x, -6.6, [0x2f3f55, 0x8c2f2a][i], 0));
  [-7.5, 7.5].forEach(x => { cy3(set, 0.3, 1.1, 0x3d5c46, x, 0.8, -6); plant(set, x + 1.3, -7.4, 1.4); });
}

// ---------- 11 real 3D sets ----------
const SETS = {};
function regSet(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); return SETS[name] = g; }

// 1) HILL & BRICK WALL
const S_HILL = regSet('hill');
let hillWallIntact, hillWallBroken, hillBike, hillBikeFold;
{
  buildStreet(S_HILL);
  streetDetail(S_HILL);
  const makeWall = broken => {
    const w = new THREE.Group(); w.position.set(0, 0, -9);
    for (let r = 0; r < 13; r++) for (let c = -9; c <= 9; c++) {
      if (broken && r < 8 && Math.abs(c) < 4) continue;
      w.add(matBox(0.57, 0.27, 0.4, [0xa4594b, 0x96503f, 0xad6656][(r * 3 + c + 30) % 3], c * 0.6 + (r % 2) * 0.28, 0.15 + r * 0.3, 0, 0.02));
    }
    if (broken) for (let i = 0; i < 60; i++) {
      const b = matBox(0.54, 0.25, 0.36, i % 2 ? 0xa4594b : 0x96503f, (hash(i) - 0.5) * 4.8, 0.13, -0.8 - hash(i + 4) * 4, 0.02);
      b.rotation.set(hash(i + 2) * 0.3, hash(i + 3) * 3, 0); w.add(b);
    }
    return w;
  };
  hillWallIntact = makeWall(false); S_HILL.add(hillWallIntact);
  hillWallBroken = makeWall(true); S_HILL.add(hillWallBroken);
  hillBike = realBike(); S_HILL.add(hillBike);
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
  S_CLINIC.add(matBox(4.2, 0.4, 2.0, 0xffffff, 0, 1.0, -2.5, 0.08));
  S_CLINIC.add(matBox(4.0, 0.7, 1.7, 0xb8ccd8, 0, 0.45, -2.5, 0.05));
  S_CLINIC.add(matBox(1.0, 0.25, 1.6, 0xd8f0ff, -1.5, 1.32, -2.5, 0.08));
  const sg = sign('CHECK-UP CLINIC', 5.2, 1.05, '#ffffff', '#31215a', 110); sg.position.set(-5.0, 5.2, -5.78); S_CLINIC.add(sg);
  clinicScan = sign('SCAN: 100% CLEAN', 4.6, 2.8, '#1e2c44', '#6ee8ff', 92); clinicScan.position.set(5.2, 4.4, -5.78); S_CLINIC.add(clinicScan);
  const tray = matBox(2.4, 0.14, 1.4, 0xd8e4ee, 2.3, 1.3, 0.2, 0.04); S_CLINIC.add(tray);
  S_CLINIC.add(matBox(0.16, 1.26, 0.16, 0x8ea0b2, 2.3, 0.63, 0.2, 0.03));
  clinicNeedles = new THREE.Group(); clinicNeedles.position.set(2.3, 1.8, 0.2); S_CLINIC.add(clinicNeedles);
  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(SPH(0.14, 10), basic(0xfff4b0)); bulb.position.set(i * 1.9, 6.8 - Math.cos(i * 0.4) * 0.3, -5.5); S_CLINIC.add(bulb);
  }
}

// 3) COZY KITCHEN / HOME / CAFE
const S_HOME = regSet('home');
let homeMug, homeShards, homeNapkin, homeTable, homeBandage, homeKettle, homeNail;
{
  S_HOME.add(tileFloor(22, 18, '#f8e6ce', '#ecd0aa', 8));
  const bw = paneledWall(22, 8.2, 0xf6de98, 0xe8b98c); bw.position.set(0, 0, -6); S_HOME.add(bw);
  const lw = paneledWall(18, 8.2, 0xf6de98, 0xe8b98c); lw.rotation.y = PI / 2; lw.position.set(-10, 0, 0); S_HOME.add(lw);
  const rw = paneledWall(18, 8.2, 0xf6de98, 0xe8b98c); rw.rotation.y = -PI / 2; rw.position.set(10, 0, 0); S_HOME.add(rw);
  const win = matBox(4.8, 3.0, 0.16, 0x9edbff, 0, 4.7, -5.78, 0.08); S_HOME.add(win);
  S_HOME.add(matBox(5.1, 0.22, 0.28, 0xffffff, 0, 6.2, -5.74, 0.04));
  S_HOME.add(matBox(5.1, 0.22, 0.28, 0xffffff, 0, 3.2, -5.74, 0.04));
  S_HOME.add(matBox(0.2, 3.1, 0.24, 0xffffff, 0, 4.7, -5.74, 0.03));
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
  homeNail = matBox(0.5, 0.26, 0.08, 0x8e5638, 0, 0.13, -0.2, 0.02); S_HOME.add(homeNail);
}

// 4) SCHOOL GYM
const S_GYM = regSet('gym');
let gymDoor, gymBall;
{
  S_GYM.add(tileFloor(26, 20, '#e8bc80', '#dfa964', 8));
  const bw = paneledWall(26, 9.5, 0xe8f0f6, 0x6ea8c8); bw.position.set(0, 0, -7); S_GYM.add(bw);
  const lw = paneledWall(20, 9.5, 0xe8f0f6, 0x6ea8c8); lw.rotation.y = PI / 2; lw.position.set(-12, 0, 0); S_GYM.add(lw);
  const rw = paneledWall(20, 9.5, 0xe8f0f6, 0x6ea8c8); rw.rotation.y = -PI / 2; rw.position.set(12, 0, 0); S_GYM.add(rw);
  const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 18), basic(0xffffff)); ln.rotation.x = -PI / 2; ln.position.y = 0.02; S_GYM.add(ln);
  S_GYM.add(matBox(3.4, 2.2, 0.14, 0xffffff, 0, 6.2, -6.4, 0.04));
  const exSg = sign('EXIT', 2.4, 0.85, '#2ca85c', '#ffffff', 180); exSg.position.set(7.5, 5.1, -6.78); S_GYM.add(exSg);
  S_GYM.add(matBox(2.5, 4.4, 0.25, 0x31215a, 7.5, 2.2, -6.82, 0.04));
  gymDoor = matBox(2.3, 4.2, 0.18, 0xb8c8d8, 7.5, 2.1, -6.68, 0.04); S_GYM.add(gymDoor);
  gymBall = M(SPH(0.42, 18), 0xec4848, 0); S_GYM.add(gymBall);
}

// 5) LIMESTONE CANYON
const S_CANYON = regSet('canyon');
let canyonCrater;
{
  const low = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), toon(0xd8a876)); low.rotation.x = -PI / 2; low.position.y = -0.02; low.receiveShadow = true; S_CANYON.add(low);
  S_CANYON.add(matBox(14, 10, 14, 0xd98f5c, -10.5, 5.0, -4, 0.2));
  S_CANYON.add(matBox(14.2, 1.2, 14.2, 0xe8b27c, -10.5, 10.2, -4, 0.18));
  S_CANYON.add(matBox(40, 16, 6, 0xc87a4e, 4, 8, -18, 0.25));
  S_CANYON.add(matBox(30, 11, 5, 0xde9a66, 12, 5.5, -14, 0.25));
  canyonCrater = new THREE.Group(); canyonCrater.position.set(2.5, 0.05, -2.5);
  const ring = M(new THREE.TorusGeometry(1.75, 0.36, 10, 28), 0xc88e5c, 0); ring.rotation.x = PI / 2; canyonCrater.add(ring);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.65, 24), basic(0x8e5c3a)); hole.rotation.x = -PI / 2; hole.position.y = 0.02; canyonCrater.add(hole);
  S_CANYON.add(canyonCrater);
}

// 6) STORMY HILLTOP
const fx = [];
// jagged bolt with branches and ground glow
const boltGroup = new THREE.Group();
{
  const core = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), aura = new THREE.MeshBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const zig = (g, pts, r) => pts.slice(1).forEach((b, i) => { rod(g, pts[i], b, r, core); rod(g, pts[i], b, r * 3.5, aura); });
  for (let v = 0; v < 4; v++) {
    const g = new THREE.Group(), main = [];
    for (let i = 0; i <= 14; i++) main.push([1.1 + (i ? (hash(v * 31 + i) - 0.5) * 1.3 : 0), i * 1.1, -1.3]);
    zig(g, main, 0.05);
    [4, 7, 10].forEach((n, j) => { let p = main[n]; const br = [p], s = (j + v) % 2 ? 1 : -1; for (let i = 1; i < 5; i++) { p = [p[0] + s * (0.35 + hash(v + n + i) * 0.6), p[1] - hash(v + i + 8) * 0.8, p[2]]; br.push(p); } zig(g, br, 0.022); });
    boltGroup.add(g);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial('190,215,255'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(1.1, 0.4, -1.2); glow.scale.set(6, 3, 1); boltGroup.add(glow);
  const l = new THREE.PointLight(0xbcd4ff, 30, 22, 1); l.position.set(1.1, 2.5, 0); boltGroup.add(l);
  fx.push(t => { const v = Math.floor(t * 14) % 4; for (let i = 0; i < 4; i++) boltGroup.children[i].visible = i === v; });
}

const S_HILLTOP = regSet('hilltop');
let hilltopBolt, hilltopPhone;
{
  const g = M(SPH(26, 28), 0x4b7858, 0); g.scale.set(1.2, 0.35, 1.0); g.position.y = -8.6; S_HILLTOP.add(g);
  hilltopBolt = boltGroup; S_HILLTOP.add(hilltopBolt);
  hilltopPhone = matBox(0.56, 0.92, 0.12, 0x26262e, 0, 1.5, 0, 0.06); S_HILLTOP.add(hilltopPhone);
}

// 7) RAINY CROSSWALK
const S_CROSS = regSet('cross');
let crossTruck, crossTruckDent, crossAmbu, crossEggs;
{
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(60, 18), toon(0x465066)); rd.rotation.x = -PI / 2; rd.receiveShadow = true; S_CROSS.add(rd);
  for (let i = -3; i <= 3; i++) S_CROSS.add(matBox(0.95, 0.04, 5.2, 0xf2f4f8, i * 1.65, 0.03, 0, 0.01));
  S_CROSS.add(matBox(60, 0.3, 12, 0xa8b0c0, 0, 0.15, -10.5, 0.04));
  for (let i = -2; i <= 2; i++) S_CROSS.add(matBox(7, 8, 5, [0x7c8ca8, 0xa88a96, 0x86a89c, 0xa89c80, 0x7084a4][i + 2], i * 8, 4, -14.5, 0.12));
  crossTruck = vehicle('truck', false); crossTruckDent = vehicle('truck', true); crossAmbu = vehicle('amb');
  S_CROSS.add(crossTruck, crossTruckDent, crossAmbu);
  crossEggs = makeEggCarton(); S_CROSS.add(crossEggs);
}

[-9, 9].forEach(x => [-6, 6].forEach(z => addLamp(S_CROSS, x, z - 1, z < 0)));

cityDetail(S_CROSS);

// 8) BURNING WAREHOUSE
const S_FIRE = regSet('fire');
let fireFlames, fireHeli;
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(70, 60), toon(0x46404a)); g.rotation.x = -PI / 2; g.receiveShadow = true; S_FIRE.add(g);
  S_FIRE.add(matBox(15, 9.5, 6, 0x704238, 0, 4.75, -7, 0.14));
  S_FIRE.add(matBox(3.4, 4.2, 0.4, 0x1a0c0a, 0, 2.1, -3.9, 0.06));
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
  S_FOUNDRY.add(matBox(22, 0.35, 3.2, 0x484d60, 0, 4.2, -5.2, 0.05));
  S_FOUNDRY.add(matBox(22, 0.14, 0.14, 0x727a92, 0, 5.3, -3.7, 0.02));
  foundryGlass = matBox(12, 0.15, 6, 0x9cd4ff, 0, 9.2, -1, 0.02); S_FOUNDRY.add(foundryGlass);
  foundryGlassBroken = new THREE.Group();
  for (let i = 0; i < 20; i++) {
    const s = M(RB(0.35, 0.06, 0.45, 0.01), 0xc2e6ff, 0);
    s.position.set((hash(i) - 0.5) * 6, 0.15 + hash(i + 5) * 5, (hash(i + 2) - 0.5) * 4);
    s.rotation.set(hash(i + 3) * 3, hash(i + 4) * 3, 0); foundryGlassBroken.add(s);
  }
  S_FOUNDRY.add(foundryGlassBroken);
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
  S_DAM.add(matBox(26, 12, 3.6, 0x7c8698, 0, 6, -5, 0.14));
  S_DAM.add(matBox(26.4, 0.7, 4.2, 0x5c6678, 0, 12.2, -5, 0.1));
  damGate = matBox(5.2, 4.2, 0.55, 0x424d60, 0, 2.5, -2.9, 0.06); S_DAM.add(damGate);
  damWater = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 11), basic(0x88d4ff, { transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
  damWater.position.set(0, 5.2, -2.2); S_DAM.add(damWater);
  damGirder = matBox(4.8, 0.42, 0.42, 0x5e6a82, -2.8, 0.9, -1.6, 0.04); S_DAM.add(damGirder);
  damBlast = new THREE.Mesh(SPH(2.8, 20), basic(0xffb844, { transparent: true, opacity: 0.9 })); damBlast.position.set(0, 2.6, -2.6); S_DAM.add(damBlast);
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

// ---------- furnish the sets ----------
{
  const c = S_CLINIC;
  cabinet(c, -7.6, 1.2, -5.3, 3, 2.4, 0xe9eef2); cabinet(c, 7.6, 1.2, -5.3, 3, 2.4, 0xe9eef2);
  for (let i = 0; i < 6; i++) cy3(c, 0.14, 0.5, [0x5aa9d6, 0xe8e8e8, 0xc98a4a][i % 3], -8.6 + i * 0.42, 2.65, -5.2, 0.2);
  cy3(c, 0.04, 3.6, 0xaab2bc, -3.1, 1.8, -3.4); bx3(c, 0.4, 0.6, 0.15, 0xcfeaf5, -3.1, 3.4, -3.4);
  cy3(c, 0.06, 2.2, 0x8a929c, 3.2, 1.1, -4.6); bx3(c, 1.3, 0.9, 0.15, 0x252a33, 3.2, 2.5, -4.6); bx3(c, 1.1, 0.7, 0.17, 0x1f6f66, 3.2, 2.5, -4.6);
  picture(c, -0.2, 4.6, -5.75, 1.6, 2.0, 0xf3e9da); picture(c, 1.9, 4.6, -5.75);
  for (let i = 0; i < 9; i++) cy3(c, 0.2, 6, i % 2 ? 0x8fc3c9 : 0x7fb4bb, -9.6 + (i % 2) * 0.15, 3, -4.6 + i * 0.34, 0.9);
  plant(c, 9, -4.6, 1.3); cabinet(c, -0.2, 0.7, -5.4, 2.2, 1.4, 0xd5dde4);
  const h = S_HOME; floorOver(h, 22, 18, '#c89464');
  [-4.3, 4.3].forEach(x => cabinet(h, x, 5.3, -5.4, 2.8, 2.0, 0xd9b48a));
  bx3(h, 2.2, 4.8, 1.5, 0xdfe3e8, -7, 2.4, -5.1, 0.25, 0.12); bx3(h, 0.1, 1.4, 0.1, 0x8f969f, -6.2, 3.2, -4.3, 0.3);
  shelf(h, 7.2, -5.5); picture(h, 7.2, 5.2, -5.75, 1.8, 1.3); plant(h, 9, -3.6, 1.3);
  [-2.75, 2.75].forEach(x => { for (let i = 0; i < 4; i++) cy3(h, 0.13, 3.4, 0xc4605a, x + i * 0.14 * Math.sign(x), 4.6, -5.55 + (i % 2) * 0.1, 0.95); });
  for (let i = 0; i < 4; i++) cy3(h, 0.2, 0.55 + (i % 2) * 0.2, [0xf0e6d2, 0xb7693f, 0x6d8f74, 0xf0e6d2][i], -3.9 + i * 0.55, 1.85 + (i % 2) * 0.1, -4.6, 0.3);
  [0, 1, 2, 3, 4].forEach(i => part(h, ball(0.17), std(i % 2 ? 0xd8452f : 0xe9a13a, 0.4), 3 + i * 0.22, 1.75 + (i % 2) * 0.15, -4.5));
  const rug = cy3(h, 3.4, 0.02, 0x9a4a45, 0, 0.02, -0.4, 1); rug.scale.z = 0.65;
  const y = S_GYM; floorOver(y, 26, 20, '#d9a866');
  for (let r = 0; r < 4; r++) bx3(y, 1.2, 0.5 + r * 0.6, 12, r % 2 ? 0x9a6b47 : 0xb8845a, -8.2 - r * 0.9, (0.5 + r * 0.6) / 2, -0.5);
  bx3(y, 2.6, 1.7, 0.15, 0xf4f4f4, -5, 5.4, -6.7); part(y, arc(0.55, 0.05, PI * 2), std(0xe0602a), -5, 4.8, -6.05).rotation.x = PI / 2;
  for (let i = 0; i < 9; i++) cy3(y, 0.06, 4.6, 0xb8845a, 1 + i * 0.45, 2.3, -6.7);
  for (let i = 0; i < 5; i++) part(y, ball(0.34), std(0xd9702e, 0.8), -3 + i * 0.7, 0.34, -6.2);
  const o = S_OFFICE;
  bx3(o, 1.1, 0.06, 0.75, 0x9aa0aa, 1.6, 1.4, -0.5); cy3(o, 0.1, 0.3, 0xf0f0f0, -1.7, 1.5, -0.2); shelf(o, -7.5, -5); plant(o, 7, -4.5, 1.5);
  const f = S_FOUNDRY;
  [2.6, 7].forEach(h2 => cy3(f, 0.25, 26, 0x8a5a3a, 0, h2, -7.6, 0.4).rotation.z = PI / 2);
  [-8, -6.9, 7, 8.2].forEach((x, i) => { cy3(f, 0.55, 1.6, i % 2 ? 0x3f6a5a : 0xa4572f, x, 0.8, -3.8); [0.45, 1.15].forEach(h2 => cy3(f, 0.58, 0.08, 0x2a2d35, x, h2, -3.8)); });
  for (let i = 0; i < 24; i++) bx3(f, 0.45, 0.02, 0.5, i % 2 ? 0x222222 : 0xe0b020, -5.4 + i * 0.47, 0.02, -3.2);
  for (let i = 0; i < 40; i++) {
    const x = (hash(i + 20) - 0.5) * 30, z = -3 - hash(i + 60) * 9;
    if (Math.abs(x - 2.5) > 3) part(S_CANYON, new THREE.IcosahedronGeometry(0.2 + hash(i) * 0.6, 1), std(0xb9774a, 0.95), x, 0.2, z, 1.2, 0.7, 1);
    if (Math.abs(x) > 2.5) part(S_HILLTOP, new THREE.ConeGeometry(0.2, 0.7, 6), std(0x3f6b42, 0.9), x * 0.6, 0.15, z * 0.7);
    part(S_FIRE, new THREE.IcosahedronGeometry(0.15 + hash(i + 2) * 0.3, 0), std(0x3a2a26, 0.95), x, 0.15, z + 7 + (i % 2) * 2.5);
  }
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
  hillWallIntact.visible = hillWallBroken.visible = hillBike.visible = hillBikeFold.visible = false;
  clinicNeedles.visible = clinicScan.visible = false;
  homeMug.visible = homeShards.visible = homeNapkin.visible = homeBandage.visible = homeKettle.visible = homeNail.visible = false;
  homeNail.scale.set(1, 1, 1); homeNail.position.set(0, 0.13, -0.2);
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
  S(0.00, 2.83, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(8, 2, k); ride(C_HERO_KID, z); C_HERO_KID.face({ eyes: 'wide', mouth: 'o', brow: 'up' }); return panCam([6, 2.6, z - 6], [4.5, 2.3, z - 5], [0, 1.5, z], [0, 1.5, z], k, 38); }),
  S(2.83, 6.40, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(11, 2, k); ride(C_HERO_KID, z); C_HERO_KID.face({ eyes: 'sparkle', mouth: 'laugh', brow: 'up' }); return panCam([5.2, 2.4, z - 5], [4, 2.0, z - 4], [0, 1.4, z], [0, 1.4, z], k, 38); }),
  S(6.40, 9.47, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(4, -3.5, k); ride(C_HERO_KID, z); C_HERO_KID.face({ eyes: 'happy', mouth: 'grin' }); return panCam([4.6, 1.8, z - 4.6], [3.8, 1.7, z - 3.8], [0, 1.4, z], [0, 1.4, z], k, 40); }),
  S(9.47, 11.95, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = -2.5; ride(C_HERO_KID, z); C_HERO_KID.face({ eyes: 'wide', mouth: 'o', brow: 'up', sweat: true }); return shakeCam(cam([3.6, 2.0, -6.4], [0, 1.45, -2.4], 36), 0.06 * Math.max(0, 1 - k * 2), t); }),
  S(11.95, 15.20, (k, t) => { showSet(S_HILL, 'bright'); hillWallIntact.visible = true; hillBike.visible = true; const z = lerp(-2.5, -6.6, k); ride(C_HERO_KID, z); C_HERO_KID.face({ eyes: 'closed', mouth: 'wavy', brow: 'sad' }); return panCam([5.2, 2.2, z - 2.2], [4.4, 2.0, z - 2.2], [0, 1.45, z], [0, 1.45, z], k, 40); }),
  S(15.20, 19.43, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 0.8, 0.04, -6.5, 0.4); put(C_HERO_KID, -0.6, 0, -6.2, 0, 0.86); C_HERO_KID.face({ eyes: 'wide', mouth: 'o' }); return { cam: shakeCam(cam([4.6, 2.2, 1.5], [0, 1.6, -7.5], 38), 0.26 * Math.max(0, 1 - k * 2.2), t), ov: () => { if (k < 0.22) flash((1 - k / 0.22) * 0.5); } }; }),
  S(19.43, 21.00, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 1.2, 0.04, -6.2, 0.5); return panCam([-4.8, 1.8, -0.8], [-3.8, 1.5, -1.6], [0, 1.6, -8.8], [0, 1.4, -8.8], k, 40); }),
  S(21.00, 24.42, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 0, 0.04, -5.8, k * 0.3); return panCam([2.6, 1.6, -2.5], [1.9, 1.1, -3.4], [0, 0.55, -5.8], [0, 0.55, -5.8], k, 32); }),
  S(24.42, 31.23, (k, t) => { showSet(S_HILL, 'bright'); hillWallBroken.visible = true; hillBikeFold.visible = true; put(hillBikeFold, 1.8, 0.04, -6.0, 0.4); put(C_HERO_KID, -0.2, 0, -5.6, Math.sin(k * PI) * 0.3, 0.86); C_HERO_KID.face({ eyes: 'normal', mouth: 'tiny', brow: 'up' }); C_HERO_KID.pose({ aLz: Math.sin(t * 9) * 0.25 + 0.2, aRz: Math.cos(t * 9) * 0.2 + 0.2 }); return panCam([0.8, 2.0, 1.8], [-0.4, 1.9, -0.6], [0, 1.5, -7.8], [0, 1.6, -8.4], k, 38); }),

  // === CLINIC & HOUSEHOLD RULE (31.23 - 66.49) ===
  S(31.23, 36.13, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(false); put(C_HERO_KID, -0.3, 0.72, -1.8, 0, 0.8); put(C_DOC, 1.8, 0, -1.2, -0.2); C_DOC.face({ eyes: 'half', brow: 'grandpa', mouth: 'flat' }); C_DOC.pose({ aRx: 0, aRz: 0.45 + Math.sin(t * 6) * 0.08 }); C_HERO_KID.face({ eyes: 'normal', mouth: 'smile' }); return panCam([-1.4, 2.8, 5.8], [0.4, 2.5, 4.4], [0.6, 2.0, -2.0], [0.8, 2.0, -1.8], k, 36); }),
  S(36.13, 39.22, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(true); return { cam: panCam([2.3, 2.2, 3.2], [2.3, 2.0, 2.1], [2.3, 1.7, 0.2], [2.3, 1.7, 0.2], k, 28), ov: null }; }),
  S(39.22, 41.13, (k, t) => { showSet(S_CLINIC, 'room'); put(C_MOM, -1.8, 0, -1.5, 0.15); C_MOM.face({ eyes: 'wide', mouth: 'o', brow: 'up' }); C_MOM.pose({ aLz: 1.5, aRz: 1.5 }); return fit(headBox(C_MOM), { yaw: 0.1, pitch: 0.04, zoom: 1.15 }); }),
  S(41.13, 45.20, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(true); put(C_DAD, -2.2, 0, -0.8, 0.15); put(C_DOC, 1.2, 0, -0.9, -0.15); C_DAD.face({ eyes: 'half', mouth: 'flat', brow: 'flat' }); C_DOC.face({ eyes: 'wide', mouth: 'o', sweat: true, brow: 'grandpa' }); return panCam([-0.4, 2.2, 5.4], [-0.8, 2.1, 4.2], [-0.5, 1.8, -0.8], [-0.7, 1.9, -0.8], k, 34); }),
  S(45.20, 49.03, (k, t) => { showSet(S_CLINIC, 'room'); put(C_DAD, -1.4, 0, -1.0, 0.08); put(C_HERO_KID, 0.7, 0.72, -1.4, -0.05, 0.78); C_DAD.face({ eyes: 'normal', mouth: 'smirk' }); C_HERO_KID.face({ eyes: 'happy', mouth: 'grin' }); return panCam([-0.2, 2.3, 5.2], [-0.4, 2.2, 4.2], [-0.3, 1.9, -1.2], [-0.3, 1.9, -1.2], k, 34); }),
  S(49.03, 53.64, (k, t) => { showSet(S_HOME, 'warm'); put(C_MOM, -1.8, 0, -1.6); put(C_DAD, 1.8, 0, -1.6); put(C_HERO_KID, 0, 0, -0.8, 0, 0.86); C_MOM.face({ brow: 'angry', eyes: 'normal', mouth: 'talk' }); C_DAD.face({ brow: 'flat', mouth: 'flat' }); C_HERO_KID.face({ eyes: 'normal', mouth: 'tiny' }); C_MOM.pose({ aRz: 0.75 }); return panCam([0, 2.8, 7.6], [0, 2.4, 6.0], [0, 1.9, -1.6], [0, 1.9, -1.4], k, 36); }),
  S(53.64, 60.44, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO_KID, -1.1, 0, 1.0, 0.1, 0.86); C_HERO_KID.face({ eyes: 'happy', mouth: 'o', brow: 'up' }); C_HERO_KID.pose({ tz: Math.sin(t * 7) * 0.12, aLz: 1.1, aRz: 1.1, y: Math.abs(Math.sin(t * 6)) * 0.12 }); return panCam([-2.2, 2.2, 6.2], [-0.2, 2.0, 5.0], [-0.4, 1.4, 0.4], [-0.6, 1.5, 0.6], k, 38); }),
  S(60.44, 66.49, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO_KID, 0, 0, -0.4, 0, 0.86); put(C_MOM, -2.0, 0, -1.5); put(C_DAD, 2.0, 0, -1.5); C_HERO_KID.face({ eyes: 'closed', mouth: 'smile', blush: true }); C_MOM.face({ eyes: 'happy', mouth: 'smile' }); C_DAD.face({ eyes: 'happy', mouth: 'smirk' }); return panCam([0, 2.3, 6.8], [0, 2.1, 5.6], [0, 1.7, -1.0], [0, 1.7, -1.0], k, 36); }),

  // === AGE 10: DODGEBALL (66.49 - 83.35) ===
  S(66.49, 72.61, (k, t) => { showSet(S_GYM, 'room'); gymBall.visible = true; put(C_BULLY, -4.5, 0, -0.5, 0.2); put(C_HERO_KID, 3.2, 0, -0.5, -0.2, 0.9); C_BULLY.face({ eyes: 'angry', mouth: 'grin', brow: 'angry' }); C_BULLY.pose({ aRz: 1.5 }); C_HERO_KID.face({ eyes: 'normal', mouth: 'tiny' }); const bx = lerp(-3.6, 2.6, Math.max(0, (k - 0.35) / 0.65)); gymBall.position.set(bx, 1.6, -0.4); return panCam([0, 3.2, 10.2], [0.5, 2.8, 8.6], [0, 1.8, -0.5], [0.6, 1.8, -0.5], k, 38); }),
  S(72.61, 76.20, (k, t) => { showSet(S_GYM, 'room'); gymBall.visible = true; put(C_HERO_KID, 2.8, 0, -0.4, -0.1, 0.9); C_HERO_KID.face({ eyes: 'wide', mouth: 'o' }); const bx = k < 0.2 ? 2.5 : lerp(2.5, 7.2, (k - 0.2) / 0.8); gymBall.position.set(bx, 1.6 + Math.sin(k * PI) * 0.4, lerp(-0.4, -6.2, k)); return { cam: shakeCam(cam([4.8, 2.2, 4.8], [4.5, 1.8, -2.5], 38), 0.1 * Math.max(0, 1 - k * 2.5), t), ov: null }; }),
  S(76.20, 80.51, (k, t) => { showSet(S_GYM, 'room'); gymBall.visible = true; gymBall.position.set(7.5, 2.0, -5.8); gymDoor.position.set(7.5 + k * 0.9, 2.1 - k * 0.8, -6.68 + k * 2.8); gymDoor.rotation.set(k * 1.45, 0, k * 0.25); return { cam: shakeCam(cam([4.6, 2.4, 1.8], [7.5, 2.1, -6.4], 38), 0.22 * Math.max(0, 1 - k * 2.2), t), ov: null }; }),
  S(80.51, 83.35, (k, t) => { showSet(S_GYM, 'room'); put(C_HERO_KID, 6.2, 0, -5.2, 0.2, 0.9); C_HERO_KID.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_HERO_KID.pose({ aLz: 0.7, aRz: 0.7 }); gymDoor.position.set(7.5, 2.1, -6.68); return panCam([4.2, 2.2, 0.8], [5.0, 2.1, -0.4], [6.8, 1.9, -6.2], [6.8, 1.9, -6.2], k, 36); }),

  // === AGE 14: TESTING LIMITS (83.35 - 115.89) ===
  S(83.35, 86.53, (k, t) => { showSet(S_HOME, 'warm'); put(C_TEEN, 0, 0, -1.0); C_TEEN.face({ eyes: 'sparkle', mouth: 'smirk', brow: 'up' }); return panCam([-1.4, 2.4, 5.2], [0.4, 2.2, 4.2], [0, 2.0, -1.0], [0, 2.0, -1.0], k, 34); }),
  S(86.53, 90.62, (k, t) => { showSet(S_HOME, 'warm'); homeKettle.visible = true; homeKettle.position.set(0, 1.48, -0.4); put(C_TEEN, 0, 0, -1.4); C_TEEN.face({ eyes: 'normal', mouth: 'smile' }); C_TEEN.pose({ aLz: 0.65, aRz: 0.65 }); return panCam([2.4, 2.3, 3.8], [1.6, 2.1, 2.8], [0, 1.8, -0.8], [0, 1.8, -0.8], k, 34); }),
  S(90.62, 96.37, (k, t) => { showSet(S_HOME, 'warm'); homeNail.visible = true; const sy = Math.max(0.14, 1 - k * 0.86); homeNail.scale.set(1 + k * 0.4, sy, 1); homeNail.position.set(0, 0.13 * sy, -0.2); put(C_TEEN, 0, 0, -0.5); C_TEEN.face({ eyes: 'half', mouth: 'tiny' }); return panCam([-2.2, 1.0, 2.6], [-1.6, 0.85, 1.8], [0, 0.45, -0.3], [0, 0.35, -0.3], k, 32); }),
  S(96.37, 103.70, (k, t) => { showSet(S_CANYON, 'canyon'); put(C_TEEN, lerp(-6.5, -2.5, k), 10.8, -2.8); C_TEEN.face({ eyes: 'normal', mouth: 'smile', brow: 'up' }); return panCam([-1.2, 14.5, 10], [-3.2, 12.6, 7.5], [-4.5, 10.5, -2.8], [-3.5, 10.0, -2.8], k, 42); }),
  S(103.70, 108.50, (k, t) => { showSet(S_CANYON, 'canyon'); canyonCrater.visible = k > 0.55; const y = k < 0.55 ? lerp(10.8, 0.0, k / 0.55) : 0.0; put(C_TEEN, 2.5, y, -2.5); C_TEEN.face({ eyes: 'wide', mouth: 'o' }); C_TEEN.pose({ aLz: 1.4, aRz: 1.4 }); return { cam: shakeCam(panCam([6.5, 6.2, 10.5], [5.8, 2.8, 7.2], [2.5, 4.0, -2.5], [2.5, 1.2, -2.5], k, 40), k > 0.52 && k < 0.72 ? 0.25 : 0, t), ov: null }; }),
  S(108.50, 115.89, (k, t) => { showSet(S_CANYON, 'canyon'); canyonCrater.visible = true; put(C_TEEN, 2.5, 0, -2.5); C_TEEN.face({ eyes: 'happy', mouth: 'grin', blush: true }); C_TEEN.pose({ aLz: Math.sin(t * 8) * 0.25 + 0.3, aRz: Math.cos(t * 8) * 0.25 + 0.3 }); return panCam([4.6, 2.2, 3.6], [3.6, 2.0, 2.4], [2.5, 1.7, -2.5], [2.5, 1.8, -2.5], k, 34); }),

  // === AGE 17: LIGHTNING (115.89 - 148.17) ===
  S(115.89, 123.98, (k, t) => { showSet(S_HILLTOP, 'storm'); put(C_TEEN, 0, 0, 0); C_TEEN.face({ eyes: 'normal', mouth: 'o', brow: 'up' }); return { cam: panCam([-5.5, 2.8, 9.2], [-3.2, 2.4, 7.2], [0, 2.2, 0], [0, 2.5, 0], k, 40), ov: () => drawRain(t, 0.35, 80) }; }),
  S(123.98, 128.81, (k, t) => { showSet(S_HILLTOP, 'storm'); hilltopBolt.visible = k > 0.15 && k < 0.72; put(C_TEEN_ZAP, 0, 0, 0); C_TEEN_ZAP.face({ eyes: 'wide', mouth: 'o' }); C_TEEN_ZAP.pose({ aLz: 1.3, aRz: 1.3 }); return { cam: shakeCam(cam([0, 3.2, 9.2], [0, 2.8, 0], 40), hilltopBolt.visible ? 0.22 : 0, t), ov: () => { if (hilltopBolt.visible) flash(0.42 * (1 - k)); drawRain(t, 0.4, 90); } }; }),
  S(128.81, 134.91, (k, t) => { showSet(S_HILLTOP, 'storm'); put(C_TEEN_ZAP, 0, 0, 0); C_TEEN_ZAP.face({ eyes: 'half', mouth: 'wavy', sweat: true }); return { cam: panCam([1.8, 2.4, 5.2], [0.8, 2.2, 4.0], [0, 2.0, 0], [0, 2.1, 0], k, 34), ov: () => drawRain(t, 0.26, 60) }; }),
  S(134.91, 140.02, (k, t) => { showSet(S_HILLTOP, 'storm'); hilltopPhone.visible = true; hilltopPhone.position.set(0, 1.5, 0); hilltopPhone.rotation.y = k * 0.5; return panCam([0, 2.0, 4.2], [0, 1.8, 3.2], [0, 1.5, 0], [0, 1.5, 0], k, 30); }),
  S(140.02, 148.17, (k, t) => { showSet(S_HOME, 'warm'); put(C_TEEN, 0, 0, -1.2); C_TEEN.face({ eyes: 'closed', mouth: 'frown', brow: 'sad' }); C_TEEN.pose({ aLz: Math.sin(t * 7) * 0.2 + 0.5, aRz: 0.5 }); return panCam([2.8, 2.3, 4.8], [1.6, 2.1, 4.0], [0, 1.8, -1.2], [0, 1.8, -1.2], k, 34); }),

  // === AGE 22: LONELY GAP & CROSSWALK (148.17 - 202.35) ===
  S(148.17, 157.96, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO, 0, 0, -1.0); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([-2.8, 2.5, 6.2], [-1.0, 2.2, 4.8], [0, 1.9, -1.0], [0, 1.9, -1.0], k, 34); }),
  S(157.96, 168.93, (k, t) => { showSet(S_CLINIC, 'room'); put(C_EX0, -2.6, 0, -1.2); put(C_EX1, 0, 0, -1.2); put(C_EX2, 2.6, 0, -1.2); C_EX0.face({ eyes: 'closed', mouth: 'frown', bandage: true }); C_EX1.face({ eyes: 'half', mouth: 'wavy', sweat: true }); C_EX2.face({ eyes: 'wide', mouth: 'o' }); return panCam([-3.6, 2.6, 6.8], [3.2, 2.4, 6.4], [-1.2, 1.8, -1.2], [1.2, 1.8, -1.2], k, 36); }),
  S(168.93, 174.22, (k, t) => { showSet(S_OFFICE, 'night'); put(C_HERO, 0, 0, -1.4); C_HERO.face({ eyes: 'half', mouth: 'flat', blush: false }); return panCam([0, 2.4, 6.2], [0, 2.2, 4.6], [0, 2.0, -1.4], [0, 2.0, -1.4], k, 34); }),
  S(174.22, 182.73, (k, t) => { showSet(S_CROSS, 'rain'); crossTruck.visible = true; crossEggs.visible = true; put(C_HERO, 0, 0, 0.2); C_HERO.face({ eyes: 'wide', mouth: 'o' }); crossEggs.position.set(0.35, 1.15, 0.45); crossTruck.position.set(lerp(-10.5, -2.4, k), 0, 0.1); return { cam: panCam([6.5, 3.2, 8.8], [4.5, 2.6, 6.8], [-1.2, 1.5, 0.2], [0, 1.5, 0.2], k, 40), ov: () => drawRain(t, 0.42, 95) }; }),
  S(182.73, 185.00, (k, t) => { showSet(S_CROSS, 'rain'); crossTruckDent.visible = true; crossTruckDent.position.set(-2.2, 0, 0.1); put(C_HERO, 0.6, 0, 0.2); C_HERO.face({ eyes: 'normal', mouth: 'tiny' }); return { cam: shakeCam(cam([3.8, 2.0, 5.2], [-0.4, 1.2, 0.2], 36), 0.24 * Math.max(0, 1 - k * 2.2), t), ov: () => { drawRain(t, 0.35, 75); } }; }),
  S(185.00, 191.82, (k, t) => { showSet(S_CROSS, 'rain'); crossTruckDent.visible = true; crossTruckDent.position.set(-3.2, 0, 0.1); crossEggs.visible = true; const hx = lerp(0.5, 2.2, k); put(C_HERO, hx, 0, 0.2); crossEggs.position.set(hx + 0.3, 1.2, 0.55); C_HERO.face({ eyes: 'happy', mouth: 'smile' }); return { cam: panCam([3.6, 2.0, 5.0], [4.4, 1.9, 4.3], [1.4, 1.5, 0.2], [2.2, 1.55, 0.3], k, 36), ov: () => drawRain(t, 0.32, 70) }; }),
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
  S(247.90, 254.33, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; fireFlames.children.forEach((f, i) => f.scale.y = 0.8 + 0.35 * Math.sin(t * 11 + i)); return { cam: shakeCam(panCam([-5, 3.8, 12], [-2, 3.2, 9.5], [0, 3.2, -5.5], [0, 3.2, -5.5], k, 42), 0.14 * Math.max(0, 1 - k * 2), t), ov: null }; }),
  S(254.33, 261.56, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; fireFlames.children.forEach((f, i) => f.scale.y = 0.85 + 0.4 * Math.sin(t * 13 + i)); put(C_FF1, -1.5, 0, -3.2); put(C_FF2, 1.5, 0, -3.2); C_FF1.face({ eyes: 'wide', mouth: 'o', sweat: true }); C_FF2.face({ eyes: 'wide', mouth: 'o', sweat: true }); return panCam([4.8, 2.8, 6.2], [2.4, 2.4, 4.8], [0, 2.4, -4.0], [0, 2.4, -3.6], k, 38); }),
  S(261.56, 269.96, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; fireHeli.visible = true; fireHeli.position.set(lerp(-8, 6, k), 9.2, -2); fireHeli.getObjectByName('rotor').rotation.y = t * 24; put(C_HERO, 0, 0, lerp(-3.6, 2.0, k)); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([-4.5, 4.5, 11.2], [0.5, 2.8, 8.8], [0, 3.2, -2.5], [0, 2.0, 0.5], k, 40); }),
  S(269.96, 279.16, (k, t) => { showSet(S_FIRE, 'fire'); fireFlames.visible = true; const rz = lerp(-1.5, 2.6, k); put(C_HERO_TORN, 0, 0, rz); put(C_FF1, -1.4, 0.9, rz); put(C_FF2, 1.4, 0.9, rz); put(C_FF3, 2.4, 0, rz); C_HERO_TORN.face({ eyes: 'normal', mouth: 'smile' }); C_HERO_TORN.pose({ aLz: 1.0, aRz: 1.0 }); C_FF1.face({ eyes: 'closed', mouth: 'o' }); C_FF2.face({ eyes: 'closed', mouth: 'o' }); C_FF3.face({ eyes: 'wide', mouth: 'o', sweat: true }); return panCam([0, 2.5, 9.6], [0, 2.3, 8.2], [0, 1.9, 0.5], [0, 1.9, 1.8], k, 38); }),
  S(279.16, 287.79, (k, t) => { showSet(S_CLINIC, 'room'); setNeedles(true); put(C_SCI, -1.8, 0, -1.2); put(C_HERO, 0.8, 0, -1.2); C_SCI.face({ eyes: 'wide', mouth: 'o', sweat: true }); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return panCam([-1.4, 2.4, 5.8], [0.2, 2.2, 4.6], [-0.4, 1.9, -1.2], [-0.2, 1.9, -1.2], k, 34); }),
  S(287.79, 293.71, (k, t) => { showSet(S_OFFICE, 'night'); put(C_RICH, -1.8, 0, -1.6); put(C_HERO, 1.6, 0, -1.6); C_RICH.face({ eyes: 'sparkle', mouth: 'grin' }); C_RICH.pose({ aLz: 1.1, aRz: 1.1 }); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return panCam([0, 2.6, 6.8], [0, 2.4, 5.4], [0, 2.0, -1.6], [0, 2.0, -1.6], k, 36); }),

  // === KELLER & THE GLASS MEETING ROOM (293.71 - 334.59) ===
  S(293.71, 301.17, (k, t) => { showSet(S_OFFICE, 'night'); put(C_KELLER, -2.0, 0, -1.8); put(C_HERO, 2.0, 0, -1.8); C_KELLER.face({ eyes: 'half', mouth: 'smirk' }); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return panCam([0, 3.2, 9.2], [0, 2.7, 7.2], [0, 2.2, -2.2], [0, 2.1, -1.8], k, 40); }),
  S(301.17, 307.72, (k, t) => { showSet(S_OFFICE, 'night'); officeBadge.visible = true; officeBadge.position.set(lerp(-0.9, 0.2, k), 1.4, -0.5); return panCam([0, 2.4, 3.6], [0.1, 2.0, 2.2], [0, 1.35, -0.5], [0.15, 1.35, -0.5], k, 32); }),
  S(307.72, 310.83, (k, t) => { showSet(S_OFFICE, 'night'); put(C_HERO, 0, 0, -1.6); C_HERO.face({ eyes: 'normal', mouth: 'talk' }); return fit(headBox(C_HERO), { yaw: -0.06, pitch: 0.04, zoom: 1.15 }); }),
  S(310.83, 319.03, (k, t) => { showSet(S_OFFICE, 'night'); put(C_KELLER, 0, 0, -1.6); C_KELLER.face({ eyes: 'half', mouth: 'smirk', brow: 'flat' }); C_KELLER.pose({ aRz: 0.55 }); return fit(headBox(C_KELLER), { yaw: 0.08, pitch: 0.04, zoom: 1.15 }); }),
  S(319.03, 327.09, (k, t) => { showSet(S_HOME, 'warm'); put(C_MAYA, 0, 0, -1.0); C_MAYA.face({ eyes: 'happy', mouth: 'laugh', blush: true }); return { cam: panCam([0, 2.2, 4.6], [0, 2.1, 3.8], [0, 2.0, -1.0], [0, 2.0, -1.0], k, 32), ov: () => softTint('rgba(255,220,165,0.16)') }; }),
  S(327.09, 329.07, (k, t) => { showSet(S_OFFICE, 'night'); put(C_HERO, 0, 0, -1.6); C_HERO.face({ eyes: 'angry', mouth: 'flat', brow: 'angry' }); return fit(headBox(C_HERO), { yaw: -0.05, pitch: 0.02, zoom: 1.08 }); }),
  S(329.07, 334.59, (k, t) => { showSet(S_OFFICE, 'night'); officeBadge.visible = true; officeBadge.position.set(lerp(0.2, -1.1, k), 1.4, -0.5); put(C_KELLER, -1.8, 0, -1.8); C_KELLER.face({ eyes: 'half', mouth: 'flat', brow: 'flat' }); return panCam([0, 2.5, 5.4], [-0.8, 2.3, 4.4], [-0.8, 1.8, -1.4], [-1.2, 1.8, -1.5], k, 34); }),

  // === STEEL FOUNDRY TRAP (334.59 - 397.28) ===
  S(334.59, 347.98, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlass.visible = true; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); return { cam: panCam([-6.5, 3.8, 10.5], [-2.5, 2.8, 8.2], [0, 2.0, 0], [0, 2.0, 0], k, 40), ov: () => drawRain(t, 0.35, 80) }; }),
  S(347.98, 353.41, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlass.visible = true; foundryCoins.visible = true; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'half', mouth: 'flat' }); return { cam: shakeCam(cam([2.8, 1.5, 4.6], [0, 1.0, 0], 34), 0.1 * (1 - k * 0.6), t), ov: null }; }),
  S(353.41, 356.83, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlass.visible = true; foundryCables.visible = true; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'normal', mouth: 'flat' }); foundryCables.position.y = k * 0.3; return { cam: shakeCam(cam([-3.2, 2.1, 5.2], [0, 1.8, 0], 36), 0.16 * (1 - k), t), ov: null }; }),
  S(356.83, 365.11, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryGlassBroken.visible = true; foundryGlassBroken.position.y = -k * 2.2; put(C_HERO, 0, 0, 0); C_HERO.face({ eyes: 'blink', mouth: 'flat' }); return { cam: shakeCam(panCam([0, 2.2, 7.6], [0, 2.4, 6.2], [0, 3.6, -1], [0, 2.0, 0], k, 42), 0.2 * Math.max(0, 1 - k * 1.6), t), ov: () => { if (k < 0.2) flash(0.38 * (1 - k / 0.2)); } }; }),
  S(365.11, 373.49, (k, t) => { showSet(S_FOUNDRY, 'night'); put(C_KELLER, 0, 4.35, -4.8); C_KELLER.face({ eyes: 'half', mouth: 'smirk' }); return panCam([-2.2, 5.8, 2.8], [0.4, 5.6, 1.4], [0, 6.0, -4.8], [0, 6.0, -4.8], k, 34); }),
  S(373.49, 376.04, (k, t) => { showSet(S_FOUNDRY, 'night'); foundryRemote.visible = true; foundryRemote.position.set(0, 5.2, -3.5); return { cam: panCam([0, 5.2, -1.2], [0, 5.2, -1.8], [0, 5.2, -3.5], [0, 5.2, -3.5], k, 28), ov: null }; }),
  S(376.04, 388.22, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damTown.visible = true; return { cam: shakeCam(panCam([8.5, 6.8, 16], [5.5, 5.2, 12.5], [0, 5.2, -4], [0, 4.2, -3], k, 42), 0.14 * Math.sin(k * PI), t), ov: () => { drawRain(t, 0.45, 110); } }; }),
  S(388.22, 397.28, (k, t) => { showSet(S_DAM, 'storm'); damTown.visible = true; return { cam: panCam([-3.2, 4.2, 19.5], [1.6, 2.8, 15.5], [1.8, 1.2, 10.6], [2.2, 1.6, 10.6], k, 34), ov: () => drawRain(t, 0.35, 90) }; }),

  // === CLIMAX: THE DAM SPILLWAY (397.28 - 508.42) ===
  S(397.28, 404.29, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; put(C_HERO_TORN, lerp(-9, -1, k), 0, 2.8); C_HERO_TORN.face({ eyes: 'angry', mouth: 'open', brow: 'angry' }); C_HERO_TORN.pose({ lL: Math.sin(t * 16) * 0.6, lR: -Math.sin(t * 16) * 0.6, aLz: 0.7, aRz: 0.7 }); return { cam: panCam([-4.5, 2.6, 9.8], [1.5, 2.2, 7.6], [-2, 1.8, 1.8], [0, 1.8, 1.8], k, 40), ov: () => { drawRain(t, 0.48, 120); speed(W / 2, H / 2, 36, 'rgba(200,230,255,0.28)'); } }; }),
  S(404.29, 415.61, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damWater.scale.x = lerp(0.5, 1.5, k); damGate.rotation.z = k * 0.18; return { cam: shakeCam(panCam([6.8, 3.8, 8.2], [4.2, 2.8, 6.0], [0, 4.0, -3.2], [0, 3.2, -3.0], k, 42), 0.16, t), ov: () => { drawRain(t, 0.48, 120); } }; }),
  S(415.61, 428.01, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damGate.rotation.z = 0.14 - k * 0.04; put(C_HERO_TORN, 0, 0, -2.0); C_HERO_TORN.face({ eyes: 'angry', mouth: 'wavy', brow: 'angry' }); C_HERO_TORN.pose({ aLz: 1.55, aRz: 1.55, tx: -0.25 }); return { cam: shakeCam(panCam([-3.6, 2.4, 3.8], [2.4, 2.1, 3.2], [0, 1.9, -2.4], [0, 1.9, -2.4], k, 38), 0.15, t), ov: () => drawRain(t, 0.48, 120) }; }),
  S(428.01, 432.74, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; put(C_HERO_TORN, 0, 0, -2.0); C_HERO_TORN.face({ eyes: 'closed', mouth: 'wavy', brow: 'angry', sweat: true }); return { cam: shakeCam(fit(headBox(C_HERO_TORN), { yaw: 0.12, pitch: 0.04, zoom: 1.1 }), 0.12, t), ov: () => drawRain(t, 0.45, 100) }; }),
  S(432.74, 443.60, (k, t) => { showSet(S_HOME, 'warm'); homeNapkin.visible = true; homeNapkin.position.set(0, 2.0, 0); homeNapkin.rotation.x = 0; return { cam: panCam([0, 2.0, 5.2], [0, 2.0, 3.8], [0, 2.0, 0], [0, 2.0, 0], k, 32), ov: () => softTint('rgba(255,225,170,0.18)') }; }),
  S(443.60, 449.19, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damGirder.position.set(-2.4, 0.6, -1.2); damGirder.rotation.y = 0.25; return { cam: panCam([-5.2, 2.8, 3.4], [-3.8, 2.2, 2.2], [-2.2, 0.9, -1.4], [-2.2, 0.7, -1.4], k, 36), ov: () => drawRain(t, 0.4, 95) }; }),
  S(449.19, 457.10, (k, t) => { showSet(S_DAM, 'storm'); damWater.visible = true; damGirder.position.set(lerp(-2.4, 0, k), lerp(0.6, 1.4, k), -2.2); damGirder.rotation.z = lerp(0, 0.55, k); damGate.rotation.z = lerp(0.14, 0, k); put(C_HERO_TORN, lerp(-1.8, -0.6, k), 0, -1.5); C_HERO_TORN.face({ eyes: 'angry', mouth: 'open', brow: 'angry' }); C_HERO_TORN.pose({ aLz: 1.4, aRz: 1.4 }); return { cam: shakeCam(panCam([4.2, 2.4, 4.6], [2.8, 2.2, 3.8], [-0.4, 1.6, -2.2], [0, 1.8, -2.6], k, 38), 0.14, t), ov: () => { drawRain(t, 0.42, 100); } }; }),
  S(457.10, 468.02, (k, t) => { showSet(S_DAM, 'fire'); damBlast.visible = k < 0.72; damBlast.scale.setScalar(lerp(0.5, 2.2, Math.min(1, k * 1.6))); put(C_HERO_TORN, 0, 0, -1.4); C_HERO_TORN.face({ eyes: 'closed', mouth: 'wavy', brow: 'angry' }); return { cam: shakeCam(cam([5.2, 2.6, 6.2], [0, 2.2, -2.2], 42), 0.28 * (1 - k * 0.6), t), ov: () => { if (k < 0.3) flash(0.55 * (1 - k / 0.3), '255,220,160'); } }; }),
  S(468.02, 481.10, (k, t) => { showSet(S_DAM, 'night'); damTown.visible = true; return panCam([0, 7.6, 2.0], [0, 4.6, 5.2], [0, 1.2, 11.0], [0, 1.2, 11.5], k, 40); }),
  S(481.10, 490.10, (k, t) => { showSet(S_DAM, 'night'); put(C_HERO_TORN, 0, lerp(-0.6, 0.1, k), 1.8); C_HERO_TORN.face({ eyes: 'half', mouth: 'flat', blush: false }); return panCam([-3.0, 2.2, 6.2], [-1.8, 1.9, 5.0], [0, 1.6, 1.8], [0, 1.8, 1.8], k, 34); }),
  S(490.10, 500.78, (k, t) => { showSet(S_DAM, 'night'); put(C_HERO_TORN, 0, 0, 1.8); C_HERO_TORN.face({ eyes: 'wide', mouth: 'wavy', brow: 'sad' }); C_HERO_TORN.pose({ aLz: 0.9 + Math.sin(t * 28) * 0.06, aRz: 0.9 + Math.cos(t * 26) * 0.06 }); return panCam([0, 2.2, 4.8], [0, 2.1, 4.0], [0, 1.9, 1.8], [0, 1.9, 1.8], k, 30); }),
  S(500.78, 508.42, (k, t) => { showSet(S_DAM, 'night'); damTown.visible = true; put(C_HERO_TORN, 0, 0, 1.8); C_HERO_TORN.face({ eyes: 'closed', mouth: 'frown', brow: 'sad' }); return panCam([2.4, 2.4, 5.6], [1.4, 2.1, 4.8], [0, 1.8, 1.8], [0, 1.6, 4.0], k, 36); }),

  // === EPILOGUE: DAWN, DECADES & BLUE BANDAGE (508.42 - END) ===
  S(508.42, 518.30, (k, t) => { showSet(S_DAM, 'dawn'); put(C_KELLER, -0.8, 0, 1.4); put(C_COP, 1.2, 0, 1.4); C_KELLER.face({ eyes: 'wide', mouth: 'flat', brow: 'sad' }); C_COP.face({ eyes: 'normal', mouth: 'flat' }); C_COP.pose({ aRz: 0.55 }); return panCam([-2.2, 2.4, 6.2], [0.2, 2.2, 5.2], [0.1, 1.8, 1.4], [0.1, 1.8, 1.4], k, 36); }),
  S(518.30, 523.59, (k, t) => { showSet(S_OFFICE, 'dawn'); put(C_HERO, 0, 0, -1.2); C_HERO.face({ eyes: 'normal', mouth: 'smile' }); C_HERO.pose({ aLz: 0.65 }); return panCam([1.6, 2.4, 5.4], [0.2, 2.2, 4.6], [0, 1.9, -1.2], [0, 1.9, -1.2], k, 34); }),
  S(523.59, 533.08, (k, t) => { showSet(S_CROSS, 'dawn'); const hz = lerp(-1.5, 1.5, k); put(C_HERO, -0.8, 0, hz); put(C_MAYA, 0.8, 0, hz); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA.face({ eyes: 'happy', mouth: 'smile', blush: true }); return panCam([0, 2.6, 8.2], [0, 2.3, 6.8], [0, 1.8, 0], [0, 1.8, 1.2], k, 38); }),
  S(533.08, 544.46, (k, t) => { showSet(S_HOME, 'warm'); put(C_HERO, -1.3, 0, -1.0); put(C_MAYA_OLD, 1.3, 0, -1.0); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); return panCam([-1.8, 2.5, 6.2], [1.6, 2.3, 5.6], [0, 1.9, -1.0], [0, 1.9, -1.0], k, 36); }),
  S(544.46, 551.02, (k, t) => { showSet(S_HOME, 'warm'); homeMug.visible = true; homeMug.position.set(1.2, lerp(1.75, 0.15, Math.max(0, (k - 0.5) / 0.5)), -0.3); homeMug.rotation.z = Math.max(0, (k - 0.5) * 3.0); put(C_HERO, 0, 0, -1.4); C_HERO.face({ eyes: 'wide', mouth: 'o' }); return panCam([1.2, 2.2, 4.8], [1.2, 1.5, 3.6], [0.8, 1.3, -0.5], [1.2, 0.7, -0.3], k, 34); }),
  S(551.02, 555.18, (k, t) => { showSet(S_HOME, 'warm'); homeShards.visible = true; homeShards.position.set(1.2, 0.02, -0.3); return { cam: panCam([1.2, 2.2, 2.8], [1.2, 1.6, 2.0], [1.2, 0.1, -0.3], [1.2, 0.1, -0.3], k, 32), ov: null }; }),
  S(555.18, 565.48, (k, t) => { showSet(S_HOME, 'warm'); homeShards.visible = true; homeShards.position.set(1.2, 0.02, -0.3); put(C_HERO, 0, lerp(-0.5, 0, Math.min(1, k * 1.4)), -0.6); C_HERO.face({ eyes: 'normal', mouth: 'tiny' }); C_HERO.pose({ aLz: 0.9, aRz: 0.9 }); return panCam([0, 2.1, 4.8], [0, 2.1, 3.8], [0, 1.6, -0.6], [0, 1.9, -0.6], k, 34); }),
  S(565.48, 573.55, (k, t) => { showSet(S_HOME, 'warm'); homeBandage.visible = true; homeBandage.position.set(0.4, 1.75, -0.5); homeBandage.rotation.z = 0.2; put(C_MAYA_OLD, 1.4, 0, -0.8); put(C_HERO, -1.0, 0, -0.8); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_HERO.face({ eyes: 'normal', mouth: 'smile' }); return panCam([0.4, 2.2, 4.8], [0.4, 2.0, 3.8], [0.4, 1.8, -0.8], [0.4, 1.8, -0.8], k, 32); }),
  S(573.55, 583.73, (k, t) => { showSet(S_HOME, 'warm'); homeBandage.visible = true; homeBandage.position.set(-0.2, 1.65, -0.4); put(C_MAYA_OLD, 0.9, 0, -0.9); put(C_HERO, -0.9, 0, -0.9); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_HERO.face({ eyes: 'sparkle', mouth: 'grin', blush: true }); C_HERO.pose({ aRz: 0.8 }); C_MAYA_OLD.pose({ aLz: 0.8 }); return panCam([0, 2.2, 4.6], [0, 2.1, 3.8], [0, 1.9, -0.9], [0, 1.9, -0.9], k, 32); }),
  S(583.73, 594.82, (k, t) => { showSet(S_HOME, 'warm'); homeBandage.visible = true; homeBandage.position.set(-0.3, 1.55, -0.4); put(C_HERO, -0.9, 0, -1.0); put(C_MAYA_OLD, 0.9, 0, -1.0); C_HERO.face({ eyes: 'happy', mouth: 'smile', blush: true }); C_MAYA_OLD.face({ eyes: 'happy', mouth: 'smile', blush: true }); return panCam([0, 2.2, 4.4], [0, 3.1, 7.6], [0, 1.9, -1.0], [0, 2.1, -1.0], k, 36); }),
];

// ---------- living characters, real lightning and fire, extra set detail ----------
const lastPos = new Map();
function animate(a, t) {
  if (!a.root.visible) return;
  const seed = [...a.root.name].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const prev = lastPos.get(a), x = a.root.position.x, z = a.root.position.z;
  const speed = prev && t > prev.t && t - prev.t < 0.2 ? Math.hypot(x - prev.x, z - prev.z) / (t - prev.t) : 0;
  lastPos.set(a, { x, z, t });
  a.animate(t + seed * 0.37, speed > 0.25 && speed < 12, (x + z) * 3.6);
}

// layered flickering flames and drifting smoke in place of solid cones
function realFire(set) {
  const cones = [];
  set.traverse(o => { if (o.isMesh && o.geometry.type === 'ConeGeometry' && o.material.isMeshBasicMaterial) cones.push(o); });
  const mats = ['255,90,20', '255,150,30', '255,220,110'].map(c => new THREE.SpriteMaterial({ map: radial(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const smoke = new THREE.SpriteMaterial({ map: radial('40,34,34'), transparent: true, opacity: 0.7, depthWrite: false });
  cones.forEach((c, i) => {
    c.visible = false;
    const base = c.position, flames = [...Array(7)].map((_, j) => { const s = new THREE.Sprite(mats[j % 3]); c.parent.add(s); return s; });
    const puff = new THREE.Sprite(smoke); c.parent.add(puff);
    fx.push(t => {
      flames.forEach((s, j) => { const u = (t * (0.9 + j * 0.07) + hash(i * 9 + j)) % 1; s.position.set(base.x + Math.sin(t * 5 + j + i) * 0.25, base.y - 1 + u * 3, base.z + j * 0.04); s.scale.set((1.9 - u * 1.4), (2.6 - u * 1.6), 1); });
      const u = (t * 0.25 + hash(i)) % 1; puff.position.set(base.x + u * 1.5, base.y + 1.5 + u * 5, base.z - 0.5); puff.scale.setScalar(1.5 + u * 3.5);
    });
  });
}

// clutter and nature
function scatter(set, n, spread, zNear, zFar, make) {
  for (let i = 0; i < n; i++) { const x = (hash(i + 300) - 0.5) * spread, z = zFar + hash(i + 700) * (zNear - zFar); if (Math.abs(x) > 2.8 || z < -3) make(x, z, i); }
}
function meadow(set, cols) {
  const blades = [], stones = [], blooms = [];
  scatter(set, 2200, 34, 6, -16, (x, z, i) => blades.push([x, 0.14, z, 0.035, 0.22 + hash(i) * 0.3, 0.035, cols[i % cols.length]]));
  scatter(set, 140, 30, 5, -15, (x, z, i) => stones.push([x, 0.07, z, 0.1 + hash(i) * 0.3, 0.08 + hash(i + 1) * 0.16, 0.12 + hash(i + 2) * 0.2, i % 2 ? 0x8b867d : 0x6f6a63, hash(i) * 3]));
  scatter(set, 220, 30, 5, -14, (x, z, i) => blooms.push([x, 0.3, z, 0.05, 0.05, 0.05, [0xf2e6a0, 0xe8e8f0, 0xc58ab8][i % 3]]));
  const w = std(0xffffff, 1);
  inst(set, new THREE.ConeGeometry(1, 1, 4), w, blades); inst(set, new THREE.IcosahedronGeometry(1, 1), w, stones); inst(set, ball(1), w, blooms);
}
meadow(S_HILLTOP, [0x3f6b42, 0x547d4a, 0x6b8a4c]);
meadow(S_CANYON, [0xa98b4e, 0x8c7b46, 0xbfa466]);
for (let i = 0; i < 22; i++) part(S_HILLTOP, new THREE.ConeGeometry(5 + hash(i) * 6, 6 + hash(i + 1) * 9, 7), std(i % 2 ? 0x4a5f78 : 0x3c5068, 1), -75 + i * 7, 1, -42 - hash(i + 2) * 18);
[-8, -5.5, 6, 9].forEach((x, i) => { cy3(S_CANYON, 0.22, 1.8 + (i % 2), 0x55753f, x, 1.1, -5.5, 0.9); cy3(S_CANYON, 0.12, 0.8, 0x55753f, x + 0.45, 1.5, -5.5, 0.9); bx3(S_CANYON, 0.5, 0.16, 0.16, 0x55753f, x + 0.25, 1.15, -5.5); });
// dam: panel seams, rivets, railings and rubble
for (let x = -9; x <= 9; x += 1.5) { cy3(S_DAM, 0.05, 1.1, 0x8d96a3, x, 0.55, -3.4, 0.4); bx3(S_DAM, 1.5, 0.07, 0.07, 0x8d96a3, x + 0.75, 1.1, -3.4, 0.4); }
scatter(S_DAM, 90, 22, 4, -5, (x, z, i) => part(S_DAM, new THREE.IcosahedronGeometry(0.06 + hash(i) * 0.2, 0), std(0x3a4358, 1), x, 0.08, z));
// foundry and office clutter
for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (4.5 + hash(i) * 5), z = -4 - hash(i + 1) * 2.5, s = 0.7 + hash(i + 2) * 0.7; bx3(S_FOUNDRY, s, s, s, 0x7a5a38, x, s / 2, z, 0.95); bx3(S_FOUNDRY, s + 0.04, 0.09, s + 0.04, 0x4a3624, x, s / 2, z); }
for (let x = -9; x <= 9; x += 1.1) cy3(S_FOUNDRY, 0.03, 3 + hash(x + 20), 0x55585f, x, 6.5, -6.5, 0.4);
for (let i = 0; i < 14; i++) bx3(S_OFFICE, 0.5, 0.02, 0.36, i % 3 ? 0xe9e6da : 0x8fa6bc, -2.4 + hash(i) * 4.8, 1.38 + i * 0.002, -0.9 + hash(i + 4) * 0.5).rotation.y = hash(i + 2);
// rooms: shelves of small things, clock, sockets, ceiling beam
[[S_CLINIC, -5.7], [S_HOME, -5.7], [S_GYM, -6.66]].forEach(([set, z], n) => {
  bx3(set, 22, 0.25, 0.5, 0xd9d2c2, 0, 6.7, z + 0.2);
  cy3(set, 0.45, 0.08, 0x33353c, 3.6, 5.5, z + 0.06).rotation.x = PI / 2; cy3(set, 0.38, 0.1, 0xf4f1e8, 3.6, 5.5, z + 0.07).rotation.x = PI / 2;
  bx3(set, 0.04, 0.28, 0.03, 0x222222, 3.6, 5.62, z + 0.14); bx3(set, 0.2, 0.04, 0.03, 0x222222, 3.69, 5.5, z + 0.14);
  [-6.4, -1.6, 4.4, 8.4].forEach(x => bx3(set, 0.3, 0.2, 0.05, 0xf0ede4, x, 0.6, z + 0.1));
  bx3(set, 2.6, 0.08, 0.4, 0x8a6444, 7.4, 3.5, z + 0.2);
  for (let i = 0; i < 9; i++) { const h = 0.25 + hash(i + n * 20) * 0.35; i % 3 ? bx3(set, 0.13, h, 0.3, [0x8c3f36, 0x35506e, 0x4f7a52, 0xc9a54a][i % 4], 6.3 + i * 0.27, 3.54 + h / 2, z + 0.2) : cy3(set, 0.1, h, 0xc7d8df, 6.3 + i * 0.27, 3.54 + h / 2, z + 0.2, 0.2); }
});
realFire(S_FIRE);

// ---------- cinematic post: floor reflections, depth of field, bloom, off-axis camera ----------
const rtOpt = { type: THREE.HalfFloatType };
const mainRT = new THREE.WebGLRenderTarget(W * 1.5, H * 1.5, { ...rtOpt, samples: 4, depthTexture: new THREE.DepthTexture(W * 1.5, H * 1.5) });
const mirRT = new THREE.WebGLRenderTarget(W / 2, H / 2, rtOpt);
const mirCam = new THREE.PerspectiveCamera(), mirMat4 = new THREE.Matrix4(), floorClip = [new THREE.Plane(new V3(0, 1, 0), -0.02)];
const reflMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { map: { value: mirRT.texture }, m: { value: mirMat4 } },
  vertexShader: 'uniform mat4 m; varying vec4 v; void main(){ vec4 w = modelMatrix * vec4(position,1.); v = m * w; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform sampler2D map; varying vec4 v; void main(){ vec2 u = v.xy / v.w; vec3 c = vec3(0.); for(int i=-2;i<=2;i++) c += texture2D(map, u + vec2(float(i)*.0015, float(i)*.003)).rgb; gl_FragColor = vec4(c/5., .17); }'
});
[S_HOME, S_GYM, S_CLINIC, S_OFFICE].forEach(set => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), reflMat); p.rotation.x = -PI / 2; p.position.y = 0.015; set.add(p);
});

const postMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: mainRT.texture }, dep: { value: mainRT.depthTexture }, focus: { value: 6 }, px: { value: new THREE.Vector2(1 / (W * 1.5), 1 / (H * 1.5)) } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D tex, dep; uniform float focus; uniform vec2 px; varying vec2 v;
    float blurAt(vec2 u){ float d = texture2D(dep, u).r; float z = (0.05 * 1500.) / (1500. - d * (1500. - 0.05));
      return clamp((z - focus * 1.3) / (focus * 1.4), 0., 1.) * 7.; }
    void main(){
      float r = blurAt(v); vec3 sum = texture2D(tex, v).rgb, glow = vec3(0.); float n = 1.;
      for(int i = 0; i < 32; i++){
        float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 32.); vec2 o = vec2(cos(a), sin(a)) * q;
        vec2 u = v + o * r * px; float w = step(q * r, blurAt(u) + 1.);
        sum += texture2D(tex, u).rgb * w; n += w;
        glow += max(texture2D(tex, v + o * 26. * px).rgb - .9, 0.) * (1. - q);
      }
      gl_FragColor = vec4(sum / n + glow * .07, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function drawFrame(c) {
  const flip = v => new V3(v.x, -v.y, v.z), fwd = camera.getWorldDirection(new V3());
  mirCam.position.copy(flip(camera.position));
  mirCam.up.copy(flip(new V3(0, 1, 0).applyQuaternion(camera.quaternion)));
  mirCam.lookAt(mirCam.position.clone().add(flip(fwd))); mirCam.updateMatrixWorld();
  mirCam.projectionMatrix.copy(camera.projectionMatrix); mirCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  mirMat4.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
  reflMat.visible = false; renderer.clippingPlanes = floorClip; renderer.setRenderTarget(mirRT); renderer.render(scene, mirCam);
  reflMat.visible = true; renderer.clippingPlanes = []; renderer.setRenderTarget(mainRT); renderer.render(scene, camera);
  postMat.uniforms.focus.value = camera.position.distanceTo(c.look);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

// swing head-on shots to a three-quarter view; drop some high cameras to a lower angle
function offAxis(c, i) {
  const d = c.pos.clone().sub(c.look), flat = Math.hypot(d.x, d.z);
  if (d.z <= 0 || Math.abs(d.x) / flat > 0.2) return c;
  d.applyAxisAngle(new V3(0, 1, 0), i % 2 ? 0.27 : -0.27);
  if (i % 5 === 0 && d.y > 0.4) d.y *= 0.4;
  return { ...c, pos: c.look.clone().add(d) };
}

// muted environment colours so the cast stands out
{
  const done = new Set(), hsl = {};
  Object.values(SETS).forEach(set => set.traverse(o => {
    const m = o.material;
    if (!m || !m.color || done.has(m)) return;
    done.add(m); m.color.getHSL(hsl); m.color.setHSL(hsl.h, hsl.s * 0.7, hsl.l);
  }));
}

// wall architecture: wainscot, rails, skirting, switch, vent, notice board
[[S_CLINIC, -5.77, 0x9fb8ad], [S_HOME, -5.77, 0xb9a58c], [S_GYM, -6.74, 0x8ea3b5]].forEach(([set, z, c]) => {
  bx3(set, 22, 2.3, 0.04, c, 0, 1.15, z);
  bx3(set, 22, 0.14, 0.12, 0xeee8da, 0, 2.34, z); bx3(set, 22, 0.28, 0.14, 0xd9d2c2, 0, 0.14, z);
  for (let x = -10.5; x <= 10.5; x += 1.5) bx3(set, 0.05, 1.9, 0.07, 0xeee8da, x, 1.25, z);
  bx3(set, 0.24, 0.34, 0.08, 0xf2efe8, 5.7, 3.0, z + 0.04); bx3(set, 0.07, 0.13, 0.1, 0x9a968c, 5.7, 3.0, z + 0.05);
  for (let i = 0; i < 6; i++) bx3(set, 1.2, 0.05, 0.08, 0x8d9096, -5.8, 6.0 + i * 0.1, z + 0.05);
  bx3(set, 2.1, 1.3, 0.08, 0x9b7a53, -3.2, 3.7, z + 0.03);
  for (let i = 0; i < 5; i++) bx3(set, 0.34, 0.45, 0.1, [0xf3f0e6, 0xd8e3ea, 0xeeddb4][i % 3], -3.95 + i * 0.38, 3.7 + (i % 2 ? 0.18 : -0.16), z + 0.04);
});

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
  const shot = offAxis(cObj, SHOTS.indexOf(s));
  CAST.forEach(a => animate(a, T));
  fx.forEach(f => f(T));
  applyCam(shot);
  drawFrame(shot);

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
