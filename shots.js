// ==================== THE DANGEROUS YAWN (about 1 minute) ====================
const L = KIT(LOOK.init());

// @kit decor
// @doc L.decor: room details for adult spaces: books, frame, plant, rug, floorLamp (parent, x, y, z, ...)
L.decor = {
  books(g, x, y, z, w, seed = 1) { const T = L.tools, col = ['#b83c4c', '#2c5c88', '#d89830', '#3c7c5c', '#6c4888', '#e8dcc8', '#30344c'];
    for (let px = x - w / 2, i = 0; px < x + w / 2; i++) { const bw = 0.07 + T.rnd(i, seed) * 0.07, h = 0.34 + T.rnd(i, seed + 3) * 0.18; T.box(g, bw, h, 0.26, col[(i * 3 + seed) % col.length], px + bw / 2, y + h / 2, z, 0.006, 0.01); px += bw + 0.012; } },
  frame(g, x, y, z, w, h, seed = 1) { const T = L.tools; T.box(g, w + 0.12, h + 0.12, 0.07, '#30284c', x, y, z, 0.01, 0.02);
    T.card(g, w, h, 256, Math.round(256 * h / w), c => { const H = 256 * h / w, pal = [['#f4e4cc', '#c85c4c', '#2c5c78'], ['#dce8e4', '#3c7c6c', '#e0a040'], ['#283458', '#e87c60', '#f0d8a0']][seed % 3];
      c.fillStyle = pal[0]; c.fillRect(0, 0, 256, H); c.fillStyle = pal[2]; c.beginPath(); c.moveTo(0, H); c.lineTo(90, H * 0.35); c.lineTo(170, H); c.fill(); c.fillStyle = pal[1]; c.beginPath(); c.arc(180, H * 0.32, Math.min(46, H * 0.18), 0, 7); c.fill(); c.beginPath(); c.moveTo(80, H); c.lineTo(190, H * 0.55); c.lineTo(256, H); c.fill(); }, x, y, z + 0.045); },
  plant(g, x, y, z, s = 1, seed = 1) { const T = L.tools; T.cyl(g, 0.22 * s, 0.16 * s, 0.4 * s, '#d8d0c8', x, y + 0.2 * s, z, 0.012);
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + seed, r = (0.1 + T.rnd(i, seed) * 0.24) * s, m = T.ball(g, 0.14 * s, i % 2 ? '#2c7c54' : '#48a068', x + Math.cos(a) * r, y + (0.55 + T.rnd(i, seed + 5) * 0.75) * s, z + Math.sin(a) * r * 0.6, 0.008); m.scale.set(0.6, 1.5, 0.3); m.rotation.z = -Math.cos(a) * 0.6; } },
  rug(g, x, z, w, d, a = '#8c3c58', b = '#e0b890') { const T = L.tools; T.box(g, w, 0.025, d, a, x, 0.018, z, 0, 0.008); T.box(g, w - 0.4, 0.008, d - 0.35, b, x, 0.034, z, 0, 0.003); T.box(g, w - 0.8, 0.008, d - 0.65, a, x, 0.04, z, 0, 0.003); },
  floorLamp(g, x, z) { const T = L.tools; T.cyl(g, 0.26, 0.3, 0.07, '#30284c', x, 0.04, z); T.cyl(g, 0.035, 0.035, 2.5, '#30284c', x, 1.3, z, 0.008); T.cyl(g, 0.28, 0.46, 0.5, '#ffe0a0', x, 2.7, z, 0.016); },
};
// @end

// @kit shell
// @doc L.shell({wall,floor,sky:[top,bottom],winX,winW,night,city,panel}): detailed room with window and skyline; returns a set (back wall z -3.5, keep |x| under 7)
L.shell = ({ wall = '#5c8c94', floor = '#a86c48', sky = ['#6cb4f0', '#fce8cc'], winX = -3, winW = 3.4, night = false, city = true, panel = null } = {}) => {
  const T = L.tools, g = T.newSet();
  const fl = T.paving(20, 13, 8, 6, c => { c.fillStyle = floor; c.fillRect(0, 0, 256, 256); for (let y = 0, r = 0; y < 256; y += 32, r++) { c.fillStyle = r % 3 ? 'rgba(255,220,180,.07)' : 'rgba(50,20,40,.10)'; c.fillRect(0, y, 256, 32); c.fillStyle = 'rgba(50,20,40,.28)'; c.fillRect(0, y, 256, 2); c.fillRect((r * 97) % 256, y, 2, 32); } });
  fl.position.set(0, 0, 1); g.add(fl);
  T.box(g, 18, 9, 0.3, wall, 0, 4.5, -3.65, 0);
  for (const s of [-1, 1]) T.box(g, 0.3, 9, 12, wall, s * 8.6, 4.5, 2, 0);
  T.card(g, 17.4, 6, 1024, 354, c => { const gr = c.createLinearGradient(0, 0, 0, 354); gr.addColorStop(0, 'rgba(20,10,50,.28)'); gr.addColorStop(0.35, 'rgba(20,10,50,0)'); gr.addColorStop(0.85, 'rgba(255,240,210,0)'); gr.addColorStop(1, 'rgba(20,10,50,.20)'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 354); }, 0, 3, -3.49);
  if (panel) { T.box(g, 17.4, 1.15, 0.08, panel, 0, 0.58, -3.46, 0); T.box(g, 17.4, 0.08, 0.14, '#f0e8dc', 0, 1.18, -3.44, 0.006); for (let x = -8; x <= 8; x += 1.1) T.box(g, 0.04, 0.9, 0.03, '#f0e8dc', x, 0.6, -3.41, 0, 0.008); }
  T.box(g, 18, 0.2, 0.1, '#f0e8dc', 0, 0.1, -3.4, 0.008);
  const H = 2.6, cy = 2.95;
  T.card(g, winW, H, 512, Math.round(512 * H / winW), c => {
    const ch = 512 * H / winW, gr = c.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, 512, ch);
    if (night) { c.fillStyle = '#fff'; for (let i = 0; i < 50; i++) c.fillRect(T.rnd(i, 1) * 512, T.rnd(i, 2) * ch * 0.5, 3, 3); }
    if (city) for (let i = 0; i < 12; i++) { const bx = i * 46 - 10, bh = ch * (0.18 + T.rnd(i, 4) * 0.34); c.fillStyle = night ? '#101034' : i % 2 ? '#6c6ca8' : '#8484bc'; c.fillRect(bx, ch - bh, 42, bh); c.fillStyle = night ? '#ffd878' : '#c8d8f4'; for (let y = ch - bh + 10; y < ch - 8; y += 18) for (let q = 7; q < 36; q += 14) if (T.rnd(i + q, y) > (night ? 0.6 : 0.3)) c.fillRect(bx + q, y, 6, 8); }
  }, winX, cy, -3.47);
  const bar = (w, h, x, y) => T.box(g, w, h, 0.14, '#f0e8dc', winX + x, cy + y, -3.38, 0.01, 0.025);
  bar(winW + 0.24, 0.12, 0, H / 2); bar(winW + 0.4, 0.16, 0, -H / 2); for (const s of [-1, 0, 1]) bar(0.08, H, s * winW / 2, 0); bar(winW, 0.06, 0, 0.35);
  g.userData.sun = !night; g.userData.sunPos = [3, 12, 10];
  return g;
};
// @end

// @kit bedroom
// @doc L.bedroom(): adult bedroom at sunrise with bed, wardrobe, desk, shelves; sit on the bed at x 0, z -0.4
L.bedroom = () => {
  const T = L.tools, D = L.decor, g = L.shell({ wall: '#3c6c7c', sky: ['#5c60b8', '#ffb468'], winX: -2.6, winW: 3.6 });
  const sun = T.ball(g, 0.26, '#fff0a0', -2.2, 1.9, -3.44, 0); g.userData.tick = t => { sun.position.y = 1.9 + Math.min(1.3, t * 0.2); };
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) T.cyl(g, 0.11, 0.13, 3.1, '#c86c54', -2.6 + s * (2.0 + i * 0.16), 2.8, -3.3 + (i % 2) * 0.06, 0.008);
  T.box(g, 5.0, 0.08, 0.12, '#30284c', -2.6, 4.4, -3.3, 0.008);
  D.rug(g, 0, 0.5, 5.6, 3.2, '#a84c50', '#e8c8a0');
  T.box(g, 3.9, 0.36, 2.1, '#6c4434', 0, 0.19, -1.1, 0.022); T.box(g, 3.8, 0.28, 2.0, '#e8e4ec', 0, 0.5, -1.1, 0.02, 0.12);
  T.box(g, 2.5, 0.2, 2.06, '#30406c', -0.65, 0.62, -1.08, 0.018, 0.09); T.box(g, 0.5, 0.22, 2.08, '#d89840', -1.2, 0.63, -1.08, 0.014, 0.09);
  T.box(g, 0.2, 1.55, 2.2, '#6c4434', 2.04, 0.78, -1.1, 0.022); for (const z of [-1.6, -0.65]) T.box(g, 0.34, 0.5, 0.8, '#ffffff', 1.72, 0.88, z, 0.016, 0.15);
  T.box(g, 0.9, 0.7, 0.7, '#8c5c44', 2.8, 0.35, -2.9, 0.018); T.box(g, 0.6, 0.04, 0.03, '#e8c078', 2.8, 0.5, -2.53, 0); T.cyl(g, 0.05, 0.1, 0.4, '#30284c', 2.8, 0.9, -2.9); T.cyl(g, 0.2, 0.34, 0.36, '#ffe0a0', 2.8, 1.23, -2.9);
  T.box(g, 2.1, 4.2, 0.9, '#8c5c44', 5.0, 2.1, -3.0, 0.024); for (const s of [-1, 1]) { T.box(g, 0.96, 3.9, 0.05, '#a8745c', 5.0 + s * 0.51, 2.1, -2.53, 0.008); T.box(g, 0.05, 0.55, 0.07, '#e8c078', 5.0 + s * 0.1, 2.1, -2.48, 0.006); }
  D.frame(g, 0.75, 3.5, -3.45, 0.9, 1.2, 0); D.frame(g, 1.9, 3.7, -3.45, 0.7, 0.9, 2);
  for (const y of [2.35, 3.2]) { T.box(g, 1.5, 0.07, 0.4, '#8c5c44', 3.2, y, -3.3, 0.01); D.books(g, 3.05, y + 0.04, -3.28, 0.9, Math.round(y * 3)); } T.ball(g, 0.14, '#e8c078', 3.75, 3.4, -3.3, 0.01);
  T.box(g, 2.2, 0.09, 0.8, '#c89870', -5.9, 1.1, -3.0); for (const x of [-6.9, -4.9]) T.box(g, 0.08, 1.06, 0.7, '#30284c', x, 0.54, -3.0, 0.01);
  T.box(g, 1.1, 0.7, 0.07, '#20203c', -5.9, 1.7, -3.1, 0.012); T.box(g, 1.0, 0.6, 0.02, '#4c8cc8', -5.9, 1.7, -3.05, 0, 0.006); T.box(g, 0.08, 0.3, 0.08, '#20203c', -5.9, 1.25, -3.1); T.box(g, 0.8, 0.04, 0.26, '#d8d8e4', -5.9, 1.17, -2.75, 0.008, 0.012);
  D.plant(g, -4.8, 0, -2.7, 1.3, 2); D.floorLamp(g, 6.8, -2.6);
  for (const [x, c] of [[-2.4, '#f03c46'], [-2.05, '#f03c46']]) T.box(g, 0.24, 0.16, 0.44, c, x, 0.1, 0.1, 0.01, 0.08);
  return g;
};
// @end

// @kit kitchen
// @doc L.kitchen(): adult kitchen with tiles, cabinets, stove, fridge and pendant lamps; put L.P.table and chairs at z 0
L.kitchen = () => {
  const T = L.tools, D = L.decor, g = L.shell({ wall: '#d8c4a8', floor: '#8c5844', winX: -5.4, winW: 2.4 });
  T.card(g, 7.6, 1.5, 760, 150, c => { c.fillStyle = '#e8eef0'; c.fillRect(0, 0, 760, 150); for (let y = 0, r = 0; y < 150; y += 30, r++) for (let x = (r % 2) * -30; x < 760; x += 60) { c.fillStyle = (x + y) % 7 ? '#3c7c80' : '#4c9094'; c.fillRect(x + 2, y + 2, 56, 26); } }, 0, 1.95, -3.42);
  T.box(g, 8, 1.1, 0.8, '#30485c', 0, 0.55, -3.05, 0.022); T.box(g, 8.2, 0.12, 0.95, '#e8dcd0', 0, 1.16, -3.0);
  for (let i = 0; i < 7; i++) { T.box(g, 1.04, 0.86, 0.05, '#3c586c', -3.42 + i * 1.14, 0.54, -2.64, 0.008); T.box(g, 0.34, 0.045, 0.05, '#e8c078', -3.42 + i * 1.14, 0.86, -2.59, 0.005); }
  for (const x of [-3.1, -1.75, 1.75, 3.1]) { T.box(g, 1.3, 1.3, 0.6, '#30485c', x, 3.55, -3.2, 0.018); T.box(g, 1.18, 1.18, 0.04, '#3c586c', x, 3.55, -2.88, 0.006); T.box(g, 0.045, 0.34, 0.05, '#e8c078', x + 0.44, 3.2, -2.83, 0.005); }
  T.box(g, 1.7, 0.4, 0.75, '#c8ccd8', 0, 3.15, -3.1, 0.018); T.box(g, 0.6, 1.2, 0.4, '#c8ccd8', 0, 3.9, -3.25, 0.014);
  T.box(g, 1.4, 0.06, 0.7, '#20203c', 0, 1.24, -3.0, 0.008); T.cyl(g, 0.3, 0.26, 0.34, '#b83c4c', -0.3, 1.45, -3.0); T.cyl(g, 0.31, 0.31, 0.05, '#30284c', -0.3, 1.65, -3.0);
  T.box(g, 0.5, 0.7, 0.45, '#20203c', 2.6, 1.57, -3.0, 0.014); T.cyl(g, 0.11, 0.09, 0.2, '#ffffff', 2.6, 1.35, -2.72);
  for (let i = 0; i < 4; i++) { T.cyl(g, 0.15, 0.15, 0.36, ['#c8883c', '#e8dcc8', '#7c4c34', '#48a068'][i], -3.3 + i * 0.4, 1.4, -3.1); T.cyl(g, 0.16, 0.16, 0.06, '#a8745c', -3.3 + i * 0.4, 1.61, -3.1); }
  T.box(g, 2.2, 0.08, 0.4, '#8c5c44', -2.4, 2.4, -3.3); for (let i = 0; i < 6; i++) T.cyl(g, 0.12, 0.09, 0.2, ['#e8e4ec', '#b83c4c', '#30406c'][i % 3], -3.3 + i * 0.36, 2.55, -3.28, 0.008);
  T.box(g, 1.7, 3.9, 0.95, '#c8d0dc', 5.4, 1.95, -2.95, 0.026, 0.1); T.box(g, 1.62, 0.05, 0.05, '#4c5470', 5.4, 2.5, -2.46, 0); for (const y of [2.0, 3.0]) T.box(g, 0.07, 0.65, 0.08, '#4c5470', 4.75, y, -2.43, 0.006); for (let i = 0; i < 4; i++) T.box(g, 0.24, 0.28, 0.02, ['#ffd860', '#ffffff', '#ff8ca8', '#70c8e0'][i], 5.2 + (i % 2) * 0.45, 2.85 + Math.floor(i / 2) * 0.45, -2.46, 0, 0.005);
  for (const x of [-1.6, 1.6]) { T.cyl(g, 0.015, 0.015, 2.2, '#30284c', x, 5.6, -0.4, 0); T.cyl(g, 0.12, 0.45, 0.36, '#d89840', x, 4.4, -0.4, 0.018); }
  D.plant(g, -7.2, 0, -2.6, 1.5, 4); D.plant(g, 3.5, 1.2, -3.1, 0.5, 6); D.frame(g, 7.2, 3.3, -3.45, 0.8, 1.1, 1);
  return g;
};
// @end

// @kit classroom
// @doc L.classroom(): high-school classroom with whiteboard, charts, lockers, teacher desk; use L.desk() for students
L.classroom = () => {
  const T = L.tools, D = L.decor, g = L.shell({ wall: '#c8ccd4', floor: '#8c847c', winX: -5.9, winW: 2.5, panel: '#4c6478' });
  T.box(g, 6.2, 2.5, 0.1, '#8c94a8', -0.5, 2.9, -3.44, 0.018);
  T.card(g, 5.96, 2.28, 1200, 460, c => { c.fillStyle = '#fbfcff'; c.fillRect(0, 0, 1200, 460); c.strokeStyle = c.fillStyle = '#28345c'; c.lineWidth = 4;
    c.font = 'bold 54px Arial, sans-serif'; c.fillText('Quadratic equations', 40, 70); c.font = '46px Arial, sans-serif'; c.fillText('ax² + bx + c = 0', 40, 160); c.fillText('x = (−b ± √(b² − 4ac)) / 2a', 40, 250); c.fillText('f(x) = x² − 4x + 3', 40, 340); c.fillStyle = '#b8283c'; c.fillText('roots: x = 1, x = 3', 40, 420);
    c.beginPath(); c.moveTo(780, 360); c.lineTo(1160, 360); c.moveTo(840, 60); c.lineTo(840, 420); c.stroke(); c.strokeStyle = '#b8283c'; c.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 30 - 1, x = 970 + u * 150, y = 400 - u * u * 300; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }, -0.5, 2.9, -3.37);
  T.box(g, 6.2, 0.07, 0.18, '#8c94a8', -0.5, 1.62, -3.35); for (let i = 0; i < 3; i++) T.box(g, 0.22, 0.05, 0.05, ['#b8283c', '#28345c', '#2c7c54'][i], -2 + i * 0.35, 1.69, -3.3, 0.005, 0.015);
  T.box(g, 2.3, 1.45, 0.05, '#e8e4dc', 4.3, 3.25, -3.45, 0.012);
  T.card(g, 2.15, 1.3, 540, 326, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 540, 326); c.fillStyle = '#28345c'; c.font = 'bold 30px Arial, sans-serif'; c.fillText('PERIODIC TABLE', 150, 40); for (let r = 0; r < 7; r++) for (let q = 0; q < 18; q++) { if (r === 0 && q > 0 && q < 17) continue; if (r < 3 && q > 1 && q < 12) continue; c.fillStyle = q < 2 ? '#e87060' : q < 12 ? '#e8b848' : q < 17 ? '#48a8a0' : '#8c6cc0'; c.fillRect(8 + q * 29, 60 + r * 36, 26, 33); } }, 4.3, 3.25, -3.4);
  for (let i = 0; i < 5; i++) { const x = 5.6 + i * 0.56; T.box(g, 0.54, 2.5, 0.6, i % 2 ? '#3c6488' : '#447098', x, 1.25, -3.15, 0.016); for (const y of [2.15, 2.03, 1.91]) T.box(g, 0.3, 0.035, 0.03, '#20304c', x, y, -2.83, 0, 0.008); T.box(g, 0.05, 0.16, 0.05, '#d8dce8', x + 0.17, 1.35, -2.82, 0.005); }
  T.cyl(g, 0.4, 0.4, 0.08, '#ffffff', -0.5, 4.75, -3.43, 0.022).rotation.x = Math.PI / 2; T.box(g, 0.04, 0.27, 0.02, '#20204c', -0.5, 4.87, -3.36, 0); T.box(g, 0.2, 0.04, 0.02, '#20204c', -0.41, 4.75, -3.36, 0);
  for (const x of [-4, 0, 4]) T.box(g, 2.2, 0.12, 0.7, '#f8fcff', x, 6, -1.5, 0.012);
  D.books(g, -6.4, 1.27, -3.15, 1.1, 5); D.plant(g, -4.5, 0, -2.9, 1.0, 7);
  return g;
};
L.desk = (c = '#c89868') => L.tools.prop(g => { const T = L.tools; T.box(g, 1.4, 0.08, 0.82, c, 0, 0.98, 0); T.box(g, 1.26, 0.26, 0.05, '#4c5470', 0, 0.78, 0.36); for (const x of [-0.62, 0.62]) { T.cyl(g, 0.035, 0.035, 0.95, '#4c5470', x, 0.48, 0.1, 0.008); T.box(g, 0.08, 0.05, 0.75, '#4c5470', x, 0.04, 0, 0.008); }
  T.box(g, 0.42, 0.03, 0.3, '#ffffff', -0.28, 1.035, 0.02, 0.006, 0.01); T.box(g, 0.38, 0.09, 0.28, '#2c5c88', 0.36, 1.07, 0.02, 0.008, 0.012); T.box(g, 0.36, 0.07, 0.26, '#b83c4c', 0.34, 1.15, 0.02, 0.008, 0.012); }, 1.5);
// @end

// @kit sunsetpark
// @doc L.sunsetPark(): evening city park with skyline, lamps, railing, pond and trees; characters near z 0
L.sunsetPark = () => {
  const T = L.tools, g = T.newSet(), ticks = [];
  T.card(g, 90, 40, 1800, 800, c => { const gr = c.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, '#3c4894'); gr.addColorStop(0.65, '#e87c90'); gr.addColorStop(1, '#ffc070'); c.fillStyle = gr; c.fillRect(0, 0, 1800, 800);
    for (let i = 0; i < 38; i++) { const x = i * 48, h = 60 + T.rnd(i, 1) * 170; c.fillStyle = i % 2 ? '#5c4c84' : '#70588c'; c.fillRect(x, 640 - h, 44, h + 160); c.fillStyle = '#ffd890'; for (let y = 652 - h; y < 590; y += 22) for (let q = 7; q < 38; q += 14) if (T.rnd(i + q, y) > 0.55) c.fillRect(x + q, y, 6, 10); } }, 0, 10, -20);
  const lay = (w, d, y, z, col) => { const m = T.paving(w, d, w / 3, d / 3, c => T.speckle(c, col[0], col[1], col[2])); m.position.set(0, y, z); g.add(m); };
  lay(80, 40, -0.03, -4, ['#3c8454', '#34784c', '#48905c']); lay(80, 2.9, -0.01, 0.5, ['#b8a4a0', '#a89490', '#c8b4b0']);
  T.cyl(g, 3.2, 3.2, 0.06, '#5c8cc0', 5.4, 0.02, -4.4, 0.03).scale.z = 0.6;
  [[-9, -6], [-5.5, -8], [-1, -7.5], [3, -10], [9, -7], [-13, -9], [13, -9]].forEach(([x, z], i) => ticks.push(T.leafTree(g, x, z, 1.15 + T.rnd(i, 2) * 0.35, i + 3)));
  for (let x = -20; x <= 20; x += 0.9) T.cyl(g, 0.03, 0.03, 0.85, '#30284c', x, 0.43, -5, 0.006); T.box(g, 41, 0.07, 0.09, '#30284c', 0, 0.86, -5, 0.006);
  for (const x of [-6, 1.2, 8]) { T.cyl(g, 0.06, 0.09, 3.6, '#30284c', x, 1.8, -2, 0.012); T.ball(g, 0.24, '#ffe8a8', x, 3.75, -2, 0.014); T.cyl(g, 0.05, 0.3, 0.16, '#30284c', x, 4.0, -2); }
  T.cyl(g, 0.34, 0.3, 0.9, '#3c5c58', -5, 0.45, -1.6); T.cyl(g, 0.37, 0.37, 0.1, '#30284c', -5, 0.95, -1.6);
  g.userData.sun = true; g.userData.sunPos = [-12, 8, 8]; g.userData.tick = t => ticks.forEach(f => f(t));
  return g;
};
// @end

// @kit porch
// @doc L.porch(): brick house front door at night with steps, windows, mailbox and street lamp; characters at z 0
L.porch = () => {
  const T = L.tools, D = L.decor, g = T.newSet();
  T.card(g, 70, 30, 1400, 600, c => { const gr = c.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, '#101038'); gr.addColorStop(1, '#3c3c80'); c.fillStyle = gr; c.fillRect(0, 0, 1400, 600); c.fillStyle = '#fff'; for (let i = 0; i < 140; i++) c.fillRect(T.rnd(i, 1) * 1400, T.rnd(i, 2) * 400, 3, 3);
    for (let i = 0; i < 16; i++) { const x = i * 92, h = 100 + T.rnd(i, 3) * 100; c.fillStyle = '#1c1c48'; c.fillRect(x, 500 - h, 80, h + 100); c.beginPath(); c.moveTo(x - 8, 500 - h); c.lineTo(x + 40, 460 - h); c.lineTo(x + 88, 500 - h); c.fill(); c.fillStyle = '#ffd070'; if (i % 3) c.fillRect(x + 16, 520 - h, 18, 22); if (i % 2) c.fillRect(x + 48, 550 - h, 18, 22); } }, 0, 9, -14);
  const fl = T.paving(40, 20, 20, 10, c => T.speckle(c, '#5c546c', '#50485c', '#68607c')); fl.position.set(0, -0.02, 0); g.add(fl);
  T.box(g, 10.5, 6.2, 0.5, '#8c4c54', -1, 3.1, -2.6, 0.03);
  T.card(g, 10.4, 6.1, 1040, 610, c => { c.fillStyle = 'rgba(40,10,30,.35)'; for (let y = 0, r = 0; y < 610; y += 24, r++) { c.fillRect(0, y, 1040, 3); for (let x = (r % 2) * 30; x < 1040; x += 60) c.fillRect(x, y, 3, 24); } }, -1, 3.1, -2.33);
  T.box(g, 11.3, 0.4, 1.3, '#30284c', -1, 6.35, -2.4, 0.03); T.box(g, 2.9, 0.18, 1.4, '#30284c', -1.6, 4.25, -1.9, 0.02);
  T.box(g, 2.2, 3.8, 0.12, '#e8dcd0', -1.6, 1.9, -2.3, 0.022); T.box(g, 1.9, 3.6, 0.1, '#ffcc70', -1.6, 1.8, -2.22, 0);
  T.box(g, 0.75, 3.5, 0.12, '#2c5c64', -2.4, 1.78, -2.0, 0.018).rotation.y = 0.9;
  for (const x of [-4.4, 1.5]) { T.box(g, 1.7, 1.9, 0.1, '#e8dcd0', x, 2.5, -2.28, 0.018); T.box(g, 1.44, 1.64, 0.06, '#f0b860', x, 2.5, -2.2, 0); for (const s of [-1, 1]) T.box(g, 0.36, 1.64, 0.04, '#b85c60', x + s * 0.54, 2.5, -2.16, 0); T.box(g, 0.07, 1.64, 0.04, '#e8dcd0', x, 2.5, -2.13, 0); T.box(g, 1.44, 0.07, 0.04, '#e8dcd0', x, 2.7, -2.13, 0); T.box(g, 1.8, 0.14, 0.3, '#e8dcd0', x, 1.5, -2.15); }
  for (const s of [-1, 1]) { T.box(g, 0.2, 0.34, 0.16, '#30284c', -1.6 + s * 1.4, 2.9, -2.22); T.ball(g, 0.12, '#fff0b0', -1.6 + s * 1.4, 2.86, -2.08, 0.008); D.plant(g, -1.6 + s * 1.45, 0, -1.7, 0.9, s + 3); }
  T.box(g, 3.0, 0.16, 1.2, '#8c8098', -1.6, 0.08, -1.8); D.rug(g, -1.6, -1.3, 1.3, 0.5, '#6c4434', '#a8745c');
  T.cyl(g, 0.05, 0.05, 1.1, '#30284c', 3.5, 0.55, -1.2); T.box(g, 0.55, 0.42, 0.8, '#3c6488', 3.5, 1.3, -1.2, 0.018, 0.18); T.box(g, 0.05, 0.3, 0.1, '#e8384c', 3.8, 1.5, -1.2, 0.005);
  for (let i = 0; i < 14; i++) T.ball(g, 0.42 + T.rnd(i, 3) * 0.2, i % 2 ? '#245054' : '#2c6064', 4.4 + i * 0.5, 0.3, -2.4 + (i % 3) * 0.2, 0.018);
  T.cyl(g, 0.07, 0.1, 5, '#20203c', -7.2, 2.5, -1.4); T.box(g, 0.9, 0.1, 0.1, '#20203c', -6.8, 5, -1.4); T.ball(g, 0.26, '#ffe8a8', -6.4, 4.85, -1.4, 0.012);
  return g;
};
// @end

// @kit nursery
// @doc L.nursery(): a parent's warm living room at night with sofa, bookcase, crib; L.rockingChair() goes at x 0, z 0
L.nursery = () => {
  const T = L.tools, D = L.decor, g = L.shell({ wall: '#4c5474', floor: '#845444', sky: ['#101038', '#343478'], winX: -2.9, winW: 2.8, night: true, panel: '#343c5c' });
  D.rug(g, 0.8, 0.2, 6, 3.4, '#6c3c54', '#c89878');
  T.box(g, 2.8, 0.5, 1.0, '#2c6c68', -5.6, 0.4, -2.8, 0.022, 0.14); T.box(g, 2.8, 0.9, 0.35, '#2c6c68', -5.6, 0.95, -3.15, 0.022, 0.16); for (const s of [-1, 1]) T.box(g, 0.35, 0.75, 1.0, '#347c74', -5.6 + s * 1.5, 0.6, -2.8, 0.018, 0.14); T.box(g, 0.6, 0.55, 0.22, '#d89840', -6.1, 0.9, -2.85, 0.014, 0.1);
  T.box(g, 2.2, 3.8, 0.5, '#6c4434', 5.4, 1.9, -3.2, 0.022); for (const y of [0.35, 1.2, 2.05, 2.9]) { T.box(g, 2.0, 0.66, 0.04, '#4c2c2c', 5.4, y + 0.34, -2.93, 0); D.books(g, 5.15, y, -2.85, 1.3, Math.round(y * 4)); T.ball(g, 0.14, '#d8d0c8', 6.15, y + 0.15, -2.85, 0.008); }
  for (const y of [0.45, 1.3]) T.box(g, 1.7, 0.09, 0.9, '#e8dcd0', 3.2, y, -2.8, 0.014); for (let i = 0; i < 10; i++) T.box(g, 0.07, 1.0, 0.07, '#e8dcd0', 2.4 + i * 0.178, 0.85, -2.37, 0.006); T.box(g, 1.5, 0.24, 0.75, '#a8c0d8', 3.2, 0.62, -2.8, 0.012, 0.1);
  D.frame(g, 0.2, 3.3, -3.45, 1.1, 0.85, 2); D.frame(g, 1.55, 3.55, -3.45, 0.6, 0.8, 0); D.frame(g, 1.55, 2.55, -3.45, 0.6, 0.6, 1);
  D.floorLamp(g, -0.9, -2.8); D.plant(g, -7.2, 0, -1.8, 1.5, 9); D.plant(g, 7.1, 0, -2.4, 1.2, 11);
  T.box(g, 0.8, 0.08, 0.6, '#8c5c44', 4.0, 0.75, -0.9); T.cyl(g, 0.05, 0.07, 0.7, '#6c4434', 4.0, 0.38, -0.9); T.cyl(g, 0.1, 0.08, 0.2, '#e8e4ec', 3.85, 0.9, -0.9); T.cyl(g, 0.07, 0.07, 0.3, '#a8d8f0', 4.15, 0.95, -0.9);
  return g;
};
L.rockingChair = (c = '#a8684c') => L.tools.prop(g => { const T = L.tools;
  T.box(g, 0.95, 0.14, 0.76, '#d8c4a8', 0, 0.55, 0, 0.018, 0.06); T.box(g, 0.95, 1.35, 0.12, c, 0, 1.3, -0.42); T.box(g, 0.75, 0.9, 0.06, '#d8c4a8', 0, 1.3, -0.34, 0.012);
  for (const x of [-0.45, 0.45]) { for (const z of [-0.28, 0.28]) T.cyl(g, 0.045, 0.045, 0.46, c, x, 0.3, z); T.box(g, 0.1, 0.08, 1.35, '#6c4434', x, 0.06, 0); T.box(g, 0.12, 0.08, 0.7, c, x * 1.15, 0.98, 0); }
}, 1.2);
// @end

// @kit yawn
// @doc const y = L.yawn(actor); y(0..1) opens a yawning mouth (call every frame)
L.yawn = actor => {
  const g = new THREE.Group(); g.position.set(0, -0.23, 0.655); actor.head.add(g);
  const disc = (r, c, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, y, z); g.add(m); };
  disc(0.135, '#2a1c78', 0, 0); disc(0.105, '#7c2048', 0, 0.004); disc(0.06, '#f0708c', -0.05, 0.008);
  return k => { g.visible = k > 0.05; g.scale.set(0.55 + k * 0.4, k * 1.15, 1); };
};
// @end

// @kit cat
// @doc const cat = L.cat(color); kitty.at(x,z,ry,y); cat.tip(angle) to topple it
L.cat = (c = '#f0a050') => { const T = L.tools; let body; const p = T.prop(g => {
  body = new THREE.Group(); g.add(body);
  T.ball(body, 0.3, c, 0, 0.26, 0, 0.018).scale.set(1.2, 0.85, 0.9); T.ball(body, 0.23, c, 0.26, 0.6, 0.05, 0.018);
  for (const s of [-1, 1]) { T.cyl(body, 0.005, 0.09, 0.17, c, 0.26 + s * 0.13, 0.82, 0.05, 0.014); T.box(body, 0.08, 0.018, 0.02, '#2a1c78', 0.26 + s * 0.09, 0.63, 0.28, 0, 0.006); }
  T.ball(body, 0.03, '#f06c88', 0.26, 0.55, 0.28, 0); T.torus(body, 0.22, 0.055, c, -0.4, 0.35, 0, 0.012);
}); p.tip = a => { body.rotation.z = a; }; return p; };
// @end

// @kit duck
// @doc const duck = L.duck(); duck.at(x,z,ry); duck.tip(angle) to doze off
L.duck = () => { const T = L.tools; let body; const p = T.prop(g => {
  body = new THREE.Group(); g.add(body);
  T.ball(body, 0.28, '#ffffff', 0, 0.25, 0, 0.018).scale.set(1.25, 0.85, 0.95); T.ball(body, 0.18, '#ffffff', 0.24, 0.57, 0, 0.018);
  T.box(body, 0.22, 0.07, 0.17, '#ffa028', 0.45, 0.54, 0, 0.012, 0.03); T.ball(body, 0.028, '#2a1c78', 0.31, 0.63, 0.16, 0);
}, 0.7); p.tip = a => { body.rotation.z = a; }; return p; };
// @end

// @kit baby
// @doc const baby = L.baby(); baby.at(x,z,ry,y): sleeping bundle with closed eyes
L.baby = () => L.tools.prop(g => { const T = L.tools;
  T.ball(g, 0.25, '#78c8f0', -0.08, 0, 0, 0.018).scale.set(1.45, 0.85, 0.85); T.ball(g, 0.23, '#ffffff', 0.27, 0.08, 0.06, 0.018);
  for (const s of [-1, 1]) T.box(g, 0.08, 0.018, 0.02, '#2a1c78', 0.27 + s * 0.08, 0.09, 0.285, 0, 0.006);
  T.ball(g, 0.03, '#f06c88', 0.27, 0.0, 0.29, 0);
});
// @end

// ---------- this video only ----------
const bedroom = L.bedroom(), kitchen = L.kitchen(), school = L.classroom(), park = L.sunsetPark(), porch = L.porch(), nursery = L.nursery();
const hero = L.mc();
const mum = L.actor({ top: '#8c5ce0', bottom: '#2c2c48', outfit: 'cardigan', hair: 'bun', hairColor: '#6b3a26', lashes: true });
const dad = L.actor({ top: '#3c8c94', bottom: '#30344c', outfit: 'tee', hair: 'short', hairColor: '#3a2440', glasses: true });
const teacher = L.actor({ top: '#e8486c', bottom: '#3c3468', outfit: 'dress', hair: 'bun', hairColor: '#3a2440', glasses: true, lashes: true });
const jogger = L.actor({ top: '#52bf68', bottom: '#30344c', outfit: 'tee', hair: 'short', hairColor: '#b8682c' });
const man = L.actor({ top: '#5a6ca8', bottom: '#2c2c48', outfit: 'suit', hair: 'old', hairColor: '#c8c4d8' });
const neighbor = L.actor({ top: '#ffb03c', bottom: '#5c4c8c', outfit: 'cardigan', hair: 'long', hairColor: '#2c2040', lashes: true });
const kids = L.crowd(6);

const cast = [hero, mum, dad, teacher, jogger, man, neighbor, ...kids];
const yawns = new Map(cast.map(a => [a, L.yawn(a)]));
const table = L.P.table('#8c5c44', 6.7), chairs = [0, 1, 2].map(() => L.P.chair('#e8486c')), catChair = L.P.chair('#ffc83c');
const cup = L.P.cup(), plate = L.P.plate(), cup2 = L.P.cup('#f03c46'), kitty = L.cat();
const desks = [0, 1, 2, 3, 4, 5, 6, 7].map(() => L.desk()), seats = [0, 1, 2, 3, 4, 5, 6, 7].map(() => L.P.chair('#3c5c7c'));
const benchA = L.P.bench(), ducks = [L.duck(), L.duck(), L.duck()], rocker = L.rockingChair(), baby = L.baby();

const K = 1;   // the main character is about 20
const seg = (t, a, d) => Math.max(0, Math.min(1, (t - a) / d));
const yawnAt = (t, a, d = 1.8) => Math.sin(Math.PI * seg(t, a, d));
function yawn(a, k) { yawns.get(a)(k); }
// everyone starts each frame awake, upright and with a ground shadow
function wakeAll() { cast.forEach(a => { yawns.get(a)(0); a.root.children.forEach(c => { if (c.isMesh) c.visible = true; }); }); }
function asleep(a, t, tilt = 0.22) { a.face('sleepy', t, { tilt: tilt + Math.sin(t * 1.6) * 0.03 }); }

const at = (p, f) => L.at(p, f);
const cue = {
  breakfast: at('you yawned at', 0.09), mother: at('your mother', 0.12), father: at('your father', 0.14), cat: at('the cat', 0.16),
  school: at('at school', 0.2), lunch: at('by lunch', 0.24), tried: at('you tried', 0.33), pinch: at('you pinched', 0.37), avoid: at('you avoided', 0.39),
  park: at('then one evening', 0.43), jogger: at('a jogger', 0.48), hug: at('a man hugged', 0.51), ducks: at('even the ducks', 0.54), curse: at('for years', 0.57),
  knock: at('then one night', 0.61), please: at('she looked', 0.71), sat: at('so you sat', 0.75), open: at('and opened', 0.82), baby: at('three seconds', 0.86), mom: at('so was his', 0.91), all: at('and for once', 0.94),
};

// ---------- bedroom ----------
function bored(t) { hero.put(0, -0.35, 0, K).stance({ sit: true }).gesture(t, 'rest', 'rest').face(t > 2.5 ? 'bored' : 'sleepy', t, { look: t > 3 ? -0.6 : 0 }); yawn(hero, yawnAt(t, 3.6)); }
function careful(t) {
  hero.put(0, 0.5, 0, K).stance();
  if (t < cue.pinch) hero.gesture(t, 'hips', 'hips').face('calm', t, { talk: true });
  else if (t < cue.avoid) hero.gesture(t, 'cross', 'cross').face('shock', t);
  else hero.gesture(t, 'cross').face('side', t, { look: 0.8 });
}
// ---------- kitchen ----------
function breakfast(t) {
  table.at(0, 0.75); cup.at(-0.9, 0.9, 0, 1.02); plate.at(0.1, 0.9, 0, 1.02); cup2.at(1.5, 0.9, 0, 1.02);
  [[hero, 0, K], [mum, -2.75, 1], [dad, 2.75, 1]].forEach(([a, x, s], i) => { chairs[i].at(x, -0.02); a.put(x, 0, 0, s).stance({ sit: true }).gesture(t, 'rest', 'rest').face('calm', t); });
  catChair.at(4.2, 0.5, -0.4);
  const fall = seg(t, cue.cat + 0.5, 0.45);
  kitty.at(4.2 + fall * 0.35, 0.55 + fall * 0.5, -0.4, 0.62 * (1 - fall * fall)); kitty.tip(-fall * 1.9);
  const y = yawnAt(t, cue.breakfast + 0.3), ym = yawnAt(t, cue.mother + 0.1), yd = yawnAt(t, cue.father + 0.1);
  yawn(hero, y); yawn(mum, ym); yawn(dad, yd);
  if (y > 0.05) hero.face('sleepy', t); if (ym > 0.05) mum.face('sleepy', t); if (yd > 0.05) dad.face('sleepy', t);
}
// ---------- school ----------
const pupils = [[-2.5, 0.7], [2.5, 0.7], [-1.4, -1.5], [1.4, -1.5], [4.3, -1.3], [6.1, 0.9]];
function lesson(t) {
  const down = t > cue.lunch;
  desks[0].at(0, 1.35); seats[0].at(0, 0.58); hero.put(0, 0.6, 0, K).stance({ sit: true }).gesture(t, 'rest').face(down ? 'side' : 'bored', t, { look: down ? 0.9 : 0 });
  kids.forEach((p, i) => {
    const [x, z] = pupils[i]; desks[i + 1].at(x, z + 0.75); seats[i + 1].at(x, z - 0.02);
    p.put(x, z, 0).stance({ sit: true, lean: down ? 0.22 : 0 }).gesture(t, 'rest');
    if (down) { asleep(p, t, i % 2 ? 0.3 : -0.3); yawn(p, i === 2 ? yawnAt(t, cue.lunch, 2) : 0); } else p.face('calm', t);
  });
  desks[7].at(-3.9, 0.4); seats[7].at(-3.9, -0.37);
  teacher.put(-3.9, -0.35, 0.25).stance({ sit: true, lean: down ? 0.35 : 0 }).gesture(t, down ? 'rest' : 'point', 'rest');
  if (down) asleep(teacher, t, 0.4); else teacher.face('calm', t, { talk: true });
  const y = yawnAt(t, cue.school + 0.9); yawn(hero, y); if (y > 0.05) hero.face('sleepy', t);
}
// ---------- park ----------
function lie(a, x, z, k, t) {
  a.put(x, z, 0).stance().gesture(t, 'rest', 'rest');
  if (k > 0) { a.root.rotation.z = Math.PI / 2 * k; a.root.position.y = 0.66 * k; a.root.children.forEach(c => { if (c.isMesh) c.visible = k < 0.2; }); asleep(a, t, 0); } else a.face('happy', t);
}
function evening(t) {
  benchA.at(-3.2, -1.48);
  const y = yawnAt(t, cue.park + 1.1, 2.2);
  hero.put(-0.6, 0.5, 0.1, 0.9).stance().gesture(t, y > 0.4 ? 'cheer' : 'rest').face(y > 0.05 ? 'sleepy' : t > cue.curse ? 'sad' : t > cue.jogger ? 'nervous' : 'calm', t, { look: t > cue.jogger && t < cue.curse ? 0.8 : 0 });
  yawn(hero, y);
  const j = seg(t, cue.jogger + 0.5, 0.8);
  if (t < cue.jogger) jogger.walkTo(t, [4.8, 0.2], [3.3, 0.2], cue.park, cue.jogger, -0.4); else lie(jogger, 3.3, 0.2, j, t);
  const h = t > cue.hug;
  man.put(-3.2, -1.5, 0.15).stance({ sit: true, lean: h ? 0.25 : 0 }).gesture(t, h ? 'hold' : 'rest', h ? 'hold' : 'rest');
  if (h) asleep(man, t, 0.4); else man.face('calm', t);
  ducks.forEach((d, i) => { const k = seg(t, cue.ducks + 0.3 + i * 0.3, 0.5); d.at(1.5 + i * 0.85, 2.3 - (i % 2) * 0.3, i % 2 ? Math.PI : 0); d.tip((i % 2 ? 1 : -1) * k * 0.7); });
}
// ---------- porch ----------
function door(t) {
  const ask = t > cue.please;
  hero.put(-0.95, 0, 0.75).stance().gesture(t, ask ? 'point' : 'rest', 'rest').face(ask ? 'shock' : 'bored', t, { look: 0.7 });
  neighbor.put(1.05, 0, -0.75).stance().gesture(t, 'hold').face(ask ? 'sad' : 'nervous', t, { talk: ask && t < cue.please + 1.8, look: -0.7 });
  baby.at(0.8, 0.5, -0.5, 1.32);
}
// ---------- nursery ----------
function lullaby(t) {
  const sleepy = t > cue.baby, all = t > cue.all;
  rocker.at(0, -0.02); hero.put(0, 0, 0).stance({ sit: true, lean: Math.sin(t * 2) * 0.04 }).gesture(t, 'rest', t < cue.open ? 'think' : 'rest');
  const y = yawnAt(t, cue.open + 0.1, 2.4); yawn(hero, y);
  if (all) asleep(hero, t, -0.25); else hero.face(y > 0.05 || sleepy ? 'sleepy' : 'think', t);
  chairs[0].at(2.1, -0.02); neighbor.put(2.1, 0, -0.3).stance({ sit: true, lean: t > cue.mom ? 0.15 : 0 }).gesture(t, 'hold');
  if (t > cue.mom) asleep(neighbor, t, 0.35); else neighbor.face('nervous', t, { look: -0.6 });
  baby.at(1.95, 0.55, -0.25, 1.32 + Math.sin(t * 2) * 0.015);
}

const C = L.cam, blur = (c, n = 5) => Object.assign(c, { blur: n });
const close = (a, size = 2.6, yaw = 0.15) => blur(C.close(a, { size, yaw }));
const shot = (t, set, act, ...cams) => ({ t, set, act: q => { wakeAll(); act(q); }, cams });
// same as shot, but leaves out the people who would be cut off by this camera
const solo = (t, set, act, out, ...cams) => shot(t, set, q => { act(q); out.forEach(a => { if (a === baby) baby.at(0, 0, 0, -50); else a.root.visible = false; }); }, ...cams);
const kitchenWide = C.at([0.5, 2.7, 9], [0.4, 1.4, 0], 36), classWide = C.at([0.4, 3.4, 9.8], [-0.5, 1.4, -0.2], 38), parkWide = C.at([0.4, 2.6, 10], [0, 1.4, 0], 38);
const nurseryWide = C.at([0.8, 2.4, 7.6], [0.9, 1.45, 0], 35);

L.film([
  shot(0, bedroom, bored, C.at([-0.8, 2.3, 7.6], [-0.4, 1.7, -0.8], 38), close(hero, 2.7)),
  solo(cue.breakfast, kitchen, breakfast, [mum, dad], close(hero, 2.7)),
  solo(cue.mother, kitchen, breakfast, [hero], close(mum, 2.7, 0.2)),
  solo(cue.father, kitchen, breakfast, [hero], close(dad, 2.7, -0.2)),
  solo(cue.cat, kitchen, breakfast, [hero], C.at([3.9, 2.1, 6], [3.5, 1.2, 0.2], 36)),
  shot(cue.school, school, lesson, classWide, close(hero, 2.7)),
  solo(cue.lunch, school, lesson, [hero], C.at([-3.3, 2.5, 5.2], [-3.9, 1.6, -0.3], 36)),
  shot(cue.lunch + 2.4, school, lesson, classWide),
  shot(cue.tried, bedroom, careful, close(hero, 2.7), C.at([0.6, 2.2, 6.2], [0, 1.7, 0.4], 34)),
  shot(cue.park, park, evening, parkWide, close(hero, 3)),
  solo(cue.jogger, park, evening, [man], C.at([2.4, 1.8, 7.4], [2.2, 1.0, 0.3], 36)),
  solo(cue.hug, park, evening, [hero], C.at([-2.6, 2.1, 4.6], [-3.1, 1.6, -1.4], 36)),
  solo(cue.ducks, park, evening, [hero], C.at([2.3, 1.8, 7], [2.3, 0.6, 2.1], 34)),
  solo(cue.curse, park, evening, [jogger, man], close(hero, 2.8)),
  shot(cue.knock, porch, door, C.at([0.2, 2.2, 7.4], [0, 1.8, -0.5], 36), C.at([-0.6, 2.1, 6.4], [0.1, 1.7, 0], 34)),
  solo(cue.please, porch, door, [hero], close(neighbor, 2.6, -0.2)),
  solo(cue.please + 2, porch, door, [neighbor, baby], close(hero, 2.6, 0.25)),
  shot(cue.sat, nursery, lullaby, nurseryWide),
  solo(cue.open, nursery, lullaby, [neighbor, baby], close(hero, 2.4)),
  solo(cue.baby, nursery, lullaby, [hero], C.at([1.5, 2.2, 4.8], [1.95, 1.75, 0.2], 32)),
  solo(cue.mom, nursery, lullaby, [hero], C.at([1.4, 2.3, 4.5], [2.1, 2.0, -0.2], 34)),
  shot(cue.all, nursery, lullaby, nurseryWide),
]);
