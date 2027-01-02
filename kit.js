// ==================== KIT: your reusable scenes and props ====================
// Loaded between engine.js and shots.js. Add new items inside KIT, never delete old ones.
// shots.js starts with:  const L = KIT(LOOK.init());
const KIT = L => {
  const T = L.tools;   // building blocks: T.newSet, T.prop, T.box, T.ball, T.cyl, T.torus ...

  // sunglasses for any character: const shades = L.shades(hero);  shades.visible = true / false
  L.shades = actor => {
    const g = new THREE.Group();
    const dark = new THREE.MeshBasicMaterial({ color: '#1c1450' }), shine = new THREE.MeshBasicMaterial({ color: '#8fc0ff' });
    const add = (w, h, d, mat, x, y, z, ry = 0, rz = 0) => { const m = new THREE.Mesh(RB(w, h, d, Math.min(h, d) * 0.45), mat); m.position.set(x, y, z); m.rotation.set(0, ry, rz); g.add(m); };
    for (const s of [-1, 1]) { add(0.36, 0.22, 0.05, dark, s * 0.225, 0.02, 0.665, s * 0.24); add(0.09, 0.025, 0.012, shine, s * 0.225 - 0.07, 0.075, 0.7, s * 0.24, 0.5); }
    add(0.14, 0.035, 0.035, dark, 0, 0.07, 0.68);
    g.visible = false; actor.head.add(g);
    return g;
  };

  // standing surfboard: const board = L.surfboard();  board.at(x, z, ry)
  L.surfboard = (color = '#ffd23c', stripe = '#f03c46') => T.prop(g => {
    const ink = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ color: '#2a1c78', side: THREE.BackSide }));
    ink.scale.set(0.345, 1.175, 0.085); ink.position.y = 1.18; g.add(ink);
    T.ball(g, 1, color, 0, 1.18, 0, 0).scale.set(0.32, 1.15, 0.065);
    T.box(g, 0.075, 1.9, 0.02, stripe, 0, 1.18, 0.068, 0, 0.008);
  }, 0.5);

  // ---- add new scenes and props below this line ----

  // @kit shell
  {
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
  }
  // @end shell

  // @kit bedroom
  {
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
  }
  // @end bedroom

  // @kit kitchen
  {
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
  }
  // @end kitchen

  // @kit classroom
  {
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
  }
  // @end classroom

  // @kit sunsetpark
  {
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
  }
  // @end sunsetpark

  // @kit porch
  {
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
  }
  // @end porch

  // @kit nursery
  {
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
  }
  // @end nursery

  // @kit yawn
  {
    // @doc const y = L.yawn(actor); y(0..1) opens a yawning mouth (call every frame)
    L.yawn = actor => {
      const g = new THREE.Group(); g.position.set(0, -0.23, 0.655); actor.head.add(g);
      const disc = (r, c, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, y, z); g.add(m); };
      disc(0.135, '#2a1c78', 0, 0); disc(0.105, '#7c2048', 0, 0.004); disc(0.06, '#f0708c', -0.05, 0.008);
      return k => { g.visible = k > 0.05; g.scale.set(0.55 + k * 0.4, k * 1.15, 1); };
    };
  }
  // @end yawn

  // @kit cat
  {
    // @doc const cat = L.cat(color); kitty.at(x,z,ry,y); cat.tip(angle) to topple it
    L.cat = (c = '#f0a050') => { const T = L.tools; let body; const p = T.prop(g => {
      body = new THREE.Group(); g.add(body);
      T.ball(body, 0.3, c, 0, 0.26, 0, 0.018).scale.set(1.2, 0.85, 0.9); T.ball(body, 0.23, c, 0.26, 0.6, 0.05, 0.018);
      for (const s of [-1, 1]) { T.cyl(body, 0.005, 0.09, 0.17, c, 0.26 + s * 0.13, 0.82, 0.05, 0.014); T.box(body, 0.08, 0.018, 0.02, '#2a1c78', 0.26 + s * 0.09, 0.63, 0.28, 0, 0.006); }
      T.ball(body, 0.03, '#f06c88', 0.26, 0.55, 0.28, 0); T.torus(body, 0.22, 0.055, c, -0.4, 0.35, 0, 0.012);
    }); p.tip = a => { body.rotation.z = a; }; return p; };
  }
  // @end cat

  // @kit duck
  {
    // @doc const duck = L.duck(); duck.at(x,z,ry); duck.tip(angle) to doze off
    L.duck = () => { const T = L.tools; let body; const p = T.prop(g => {
      body = new THREE.Group(); g.add(body);
      T.ball(body, 0.28, '#ffffff', 0, 0.25, 0, 0.018).scale.set(1.25, 0.85, 0.95); T.ball(body, 0.18, '#ffffff', 0.24, 0.57, 0, 0.018);
      T.box(body, 0.22, 0.07, 0.17, '#ffa028', 0.45, 0.54, 0, 0.012, 0.03); T.ball(body, 0.028, '#2a1c78', 0.31, 0.63, 0.16, 0);
    }, 0.7); p.tip = a => { body.rotation.z = a; }; return p; };
  }
  // @end duck

  // @kit baby
  {
    // @doc const baby = L.baby(); baby.at(x,z,ry,y): sleeping bundle with closed eyes
    L.baby = () => L.tools.prop(g => { const T = L.tools;
      T.ball(g, 0.25, '#78c8f0', -0.08, 0, 0, 0.018).scale.set(1.45, 0.85, 0.85); T.ball(g, 0.23, '#ffffff', 0.27, 0.08, 0.06, 0.018);
      for (const s of [-1, 1]) T.box(g, 0.08, 0.018, 0.02, '#2a1c78', 0.27 + s * 0.08, 0.09, 0.285, 0, 0.006);
      T.ball(g, 0.03, '#f06c88', 0.27, 0.0, 0.29, 0);
    });
  }
  // @end baby

  // @kit decor
  {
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
  }
  // @end decor

  // @kit snoozeBed
  {
    // @doc L.snoozeBed(): adult wooden platform bed with headboard, duvet, pillows, and side alarm table; use .at(x,z,ry,y,s)
    L.snoozeBed = () => {
      const T = L.tools;
      return T.prop(p => {
        const wood = '#7b5236';
        const woodDark = '#563723';
        const sheet = '#e9e4dc';
        const duvet = '#355070';
        const duvetFold = '#46668c';
        const brass = '#d9a441';

        // Platform frame & legs
        T.box(p, 1.72, 0.16, 2.02, wood, 0, 0.24, 0, 0.02, 0.03);
        for (const lx of [-0.74, 0.74]) {
          for (const lz of [-0.88, 0.88]) {
            T.box(p, 0.1, 0.18, 0.1, woodDark, lx, 0.09, lz, 0.015, 0.02);
          }
        }

        // Slatted headboard
        T.box(p, 1.76, 0.92, 0.12, woodDark, 0, 0.74, -0.98, 0.02, 0.03);
        T.box(p, 1.62, 0.76, 0.06, wood, 0, 0.75, -0.93, 0, 0.02);

        // Mattress, duvet, folded top sheet & pillows
        T.box(p, 1.6, 0.22, 1.9, sheet, 0, 0.42, 0.01, 0.02, 0.04);
        T.box(p, 1.64, 0.17, 1.28, duvet, 0, 0.48, 0.34, 0.02, 0.05);
        T.box(p, 1.65, 0.1, 0.28, duvetFold, 0, 0.55, -0.16, 0.015, 0.04);
        T.box(p, 0.62, 0.15, 0.38, sheet, -0.36, 0.58, -0.64, 0.015, 0.05);
        T.box(p, 0.62, 0.15, 0.38, sheet, 0.36, 0.58, -0.64, 0.015, 0.05);

        // Compact bedside table + analog alarm clock
        T.box(p, 0.44, 0.46, 0.42, wood, 1.12, 0.23, -0.74, 0.015, 0.02);
        T.box(p, 0.48, 0.05, 0.46, woodDark, 1.12, 0.48, -0.74, 0.015, 0.01);
        T.box(p, 0.2, 0.2, 0.12, '#c84b31', 1.12, 0.6, -0.74, 0.015, 0.04);
        const dial = T.cyl(p, 0.072, 0.072, 0.02, '#f4f1ea', 1.12, 0.6, -0.675, 0);
        if (dial && dial.rotation) dial.rotation.x = Math.PI / 2;
        T.cyl(p, 0.045, 0.045, 0.03, brass, 1.04, 0.72, -0.74, 0.012);
        T.cyl(p, 0.045, 0.045, 0.03, brass, 1.2, 0.72, -0.74, 0.012);
      }, 2.4);
    };
  }
  // @end snoozeBed

  // @kit phone
  {
    // @doc L.phone(): sleek dark smartphone with glowing screen for hand props; use with .holdProp(...) or .at(x,z,ry,y,s)
    L.phone = () => {
      const T = L.tools;
      return T.prop(p => {
        T.box(p, 0.16, 0.28, 0.025, '#252438', 0, 0.14, 0, 0.01, 0.02);
        T.box(p, 0.132, 0.24, 0.008, '#7cc0ff', 0, 0.14, 0.014, 0, 0.012);
        T.box(p, 0.04, 0.012, 0.006, '#252438', 0, 0.24, 0.018, 0, 0.004);
      }, 0);
    };
  }
  // @end phone

  // @kit paperBag
  {
    // @doc L.paperBag(): kraft bakery/grocery bag with baguette and orange peeking out; use .at(x,z,ry,y,s) or holdProp with upright:true
    L.paperBag = () => {
      const T = L.tools;
      return T.prop(p => {
        T.box(p, 0.34, 0.44, 0.22, '#c89660', 0, 0.22, 0, 0.016, 0.03);
        T.box(p, 0.35, 0.08, 0.23, '#b5824d', 0, 0.42, 0, 0.012, 0.015);
        const loaf = T.cyl(p, 0.055, 0.055, 0.42, '#d99342', -0.08, 0.52, -0.01, 0.012);
        if (loaf && loaf.rotation) loaf.rotation.z = 0.24;
        T.ball(p, 0.075, '#f08224', 0.09, 0.48, 0.02, 0.01);
      }, 0.5);
    };
  }
  // @end paperBag

  // @kit umbrella
  {
    // @doc L.umbrella(color, open): adult umbrella closed or open; use .at(x,z,ry,y,s) or holdProp
    L.umbrella = (color = '#2b4c6f', open = false) => {
      const T = L.tools;
      return T.prop(p => {
        T.cyl(p, 0.022, 0.022, 0.95, '#3b3248', 0, 0.48, 0, 0.008);
        const hook = T.torus(p, 0.06, 0.02, '#6c422c', -0.06, 0.04, 0, 0.008);
        if (hook && hook.rotation) hook.rotation.z = Math.PI * 0.5;
        if (open) {
          T.cyl(p, 0.04, 0.78, 0.34, color, 0, 0.96, 0, 0.018);
          T.cyl(p, 0.02, 0.028, 0.14, '#3b3248', 0, 1.18, 0, 0.008);
        } else {
          T.cyl(p, 0.022, 0.085, 0.7, color, 0, 0.62, 0, 0.014);
        }
      }, open ? 1.4 : 0);
    };
  }
  // @end umbrella

  // @kit phoneInsert
  {
    // @doc const ph = L.phoneInsert(); ph.at(x,z,ry,y,s); ph.draw(t, mode) where mode is 'scroll'|'locked'|'smile'|'shake'|'unlocked' (close-up phone screen + gripping hand & swiping thumb, picture-only)
    L.phoneInsert = () => {
      const T = L.tools;
      const cv = document.createElement('canvas');
      cv.width = 320;
      cv.height = 576;
      const tx = new THREE.CanvasTexture(cv);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 4;

      let thumbGroup = null;
      let lastKey = '';

      const paint = (t, mode) => {
        const g = cv.getContext('2d');
        const ink = '#22185c';
        const w = 320, h = 576;
        const isScroll = mode === 'scroll' || mode === 'unlocked';
        const shift = isScroll ? ((t * 150) % 210) : 0;

        g.fillStyle = mode === 'unlocked' ? '#162b2d' : '#1b1d34';
        g.fillRect(0, 0, w, h);

        const cardColors = ['#ff8566', '#5eb8ff', '#ffd166', '#8de0a8', '#c69cff'];
        for (let i = -1; i < 4; i++) {
          const cy = 62 + i * 210 - shift;
          g.fillStyle = '#272a47';
          g.beginPath();
          g.roundRect(22, cy, w - 44, 186, 20);
          g.fill();
          g.fillStyle = cardColors[((i % cardColors.length) + cardColors.length) % cardColors.length];
          g.beginPath();
          g.roundRect(36, cy + 14, w - 72, 118, 14);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.45)';
          g.beginPath();
          g.arc(92, cy + 56, 20, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(34,24,92,0.22)';
          g.beginPath();
          g.moveTo(36, cy + 132);
          g.lineTo(132, cy + 72);
          g.lineTo(222, cy + 132);
          g.closePath();
          g.fill();
          g.fillStyle = '#4e5480';
          g.beginPath();
          g.roundRect(36, cy + 146, 128, 12, 6);
          g.roundRect(36, cy + 164, 86, 10, 5);
          g.fill();
          g.fillStyle = '#ff6b8a';
          g.beginPath();
          g.arc(w - 52, cy + 158, 10, 0, Math.PI * 2);
          g.fill();
        }

        g.fillStyle = '#121324';
        g.beginPath();
        g.roundRect(108, 14, 104, 22, 11);
        g.fill();

        if (mode === 'locked' || mode === 'smile' || mode === 'shake') {
          g.fillStyle = mode === 'shake' ? 'rgba(130,28,48,0.58)' : 'rgba(18,16,42,0.68)';
          g.fillRect(0, 0, w, h);

          const shakeX = mode === 'shake' ? Math.sin(t * 48) * 14 : 0;
          const cx = w / 2 + shakeX;
          const cy = h / 2 - 20;

          g.fillStyle = mode === 'shake' ? '#ff596e' : '#ffcf5c';
          g.strokeStyle = ink;
          g.lineWidth = 8;
          g.beginPath();
          g.arc(cx, cy, 78, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          if (mode === 'smile') {
            const blink = (t % 1.1) < 0.14;
            g.strokeStyle = g.fillStyle = ink;
            g.lineCap = 'round';
            g.lineWidth = 10;
            for (const s of [-1, 1]) {
              if (blink) {
                g.beginPath();
                g.moveTo(cx + s * 28 - 10, cy - 14);
                g.lineTo(cx + s * 28 + 10, cy - 14);
                g.stroke();
              } else {
                g.beginPath();
                g.arc(cx + s * 28, cy - 14, 9, 0, Math.PI * 2);
                g.fill();
              }
            }
            g.beginPath();
            g.arc(cx, cy + 4, 34, Math.PI * 0.18, Math.PI * 0.82);
            g.stroke();
          } else {
            g.strokeStyle = ink;
            g.lineWidth = 12;
            g.beginPath();
            g.arc(cx, cy - 16, 22, Math.PI, 0);
            g.stroke();
            g.fillStyle = ink;
            g.beginPath();
            g.roundRect(cx - 32, cy - 14, 64, 52, 12);
            g.fill();
            g.fillStyle = mode === 'shake' ? '#ff596e' : '#ffcf5c';
            g.beginPath();
            g.arc(cx, cy + 8, 8, 0, Math.PI * 2);
            g.fill();
            g.fillRect(cx - 3, cy + 12, 6, 14);
          }
        } else if (mode === 'unlocked') {
          g.fillStyle = '#38d399';
          g.strokeStyle = ink;
          g.lineWidth = 6;
          g.beginPath();
          g.arc(w - 54, 58, 22, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.strokeStyle = ink;
          g.lineWidth = 6;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(w - 64, 58);
          g.lineTo(w - 56, 66);
          g.lineTo(w - 43, 50);
          g.stroke();
        }
        tx.needsUpdate = true;
      };

      const p = T.prop(g => {
        T.box(g, 0.78, 1.38, 0.08, '#232238', 0, 0.69, 0, 0.022, 0.06);
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.66, 1.2),
          new THREE.MeshBasicMaterial({ map: tx })
        );
        screen.position.set(0, 0.69, 0.044);
        g.add(screen);

        T.box(g, 0.03, 0.16, 0.04, '#393856', 0.4, 0.88, 0, 0.008, 0.01);

        // Gripping fingers on the left edge
        for (const fy of [0.60, 0.73, 0.86]) {
          T.box(g, 0.1, 0.12, 0.1, '#faf8ff', -0.4, fy, 0.05, 0.014, 0.045);
        }

        // Palm, cuff & hoodie forearm extending cleanly off bottom-right
        T.box(g, 0.24, 0.42, 0.16, '#faf8ff', 0.42, 0.34, 0.02, 0.018, 0.09);
        const cuff = T.box(g, 0.28, 0.09, 0.2, '#b52831', 0.46, 0.15, 0.02, 0.014, 0.04);
        if (cuff && cuff.rotation) cuff.rotation.z = 0.3;
        const arm = T.box(g, 0.26, 0.56, 0.19, '#e23b44', 0.56, -0.05, 0.02, 0.02, 0.08);
        if (arm && arm.rotation) arm.rotation.z = 0.36;

        // Thumb pivoted right at the palm joint
        thumbGroup = new THREE.Group();
        thumbGroup.position.set(0.42, 0.28, 0.09);
        T.box(thumbGroup, 0.15, 0.50, 0.11, '#faf8ff', 0, 0.23, 0, 0.016, 0.07);
        T.box(thumbGroup, 0.1, 0.1, 0.025, '#e6dff5', 0, 0.41, 0.05, 0, 0.02);
        g.add(thumbGroup);
      }, 0);

      p.draw = (t, mode = 'scroll') => {
        const step = Math.floor(t * 24);
        const key = mode + ':' + step;
        if (key !== lastKey) {
          lastKey = key;
          paint(t, mode);
        }
        if (thumbGroup) {
          if (mode === 'scroll' || mode === 'unlocked') {
            const u = (t * 1.65) % 1;
            thumbGroup.rotation.set(-0.08, 0, 1.02 - u * 0.5);
          } else if (mode === 'shake') {
            thumbGroup.rotation.set(-0.06, 0, 1.08 + Math.sin(t * 36) * 0.06);
          } else {
            thumbGroup.rotation.set(-0.04, 0, 1.08);
          }
        }
      };
      return p;
    };
  }
  // @end phoneInsert

  // @kit pottedPlant
  {
    // @doc const p = L.pottedPlant(potColor); p.at(x,z,ry,y,s): small desk plant in a pot, about 0.65 tall
    L.pottedPlant = (pot = '#c4633f') => {
      const T = L.tools;
      return T.prop(g => {
        T.cyl(g, 0.17, 0.13, 0.26, pot, 0, 0.13, 0, 0.014);
        T.cyl(g, 0.19, 0.19, 0.05, pot, 0, 0.27, 0, 0.012);
        T.cyl(g, 0.018, 0.022, 0.24, '#3f6b3a', 0, 0.4, 0, 0.008);
        for (const [x, y, rz] of [[-0.11, 0.44, 0.5], [0.11, 0.5, -0.5], [0, 0.57, 0]]) {
          const m = T.ball(g, 0.1, '#4f9a58', x, y, 0, 0.012);
          if (m && m.scale) { m.scale.set(1, 0.55, 0.6); m.rotation.z = rz; }
        }
      }, 0);
    };
  }
  // @end pottedPlant

  // @kit weather
  {
    // @doc L.weather(set): returns w(t,{cloud,rain,hail,fog,flash,sun,x,z}) for outdoor sets; values 0 to 1; call every frame.
    L.weather = function (set) {
      const root = new THREE.Group(); set.add(root);
      const h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
      const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
      const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); root.add(m); return m; };
      const rainGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.35, 4), hailGeo = new THREE.SphereGeometry(0.045, 6, 4);
      const cloudGeo = new THREE.SphereGeometry(1, 12, 8);
      const drops = [], ice = [], clouds = [], mist = [], bolt = [];
      const rm = flat('#a9c4ee', 0.65), hm = flat('#f2f6ff', 1), cm = flat('#4b4f6e', 0.92), fm = flat('#cfd3e0', 0.22);
      for (let i = 0; i < 260; i++) drops.push(add(rainGeo, rm));
      for (let i = 0; i < 90; i++) ice.push(add(hailGeo, hm));
      for (let i = 0; i < 22; i++) clouds.push(add(cloudGeo, cm));
      for (let i = 0; i < 10; i++) mist.push(add(cloudGeo, fm));
      for (let i = 0; i < 7; i++) bolt.push(add(new THREE.BoxGeometry(0.09, 0.9, 0.05), flat('#fff6c2', 1)));
      const sunBall = add(cloudGeo, flat('#ffd76a', 1));
      return (t, o = {}) => {
        const { cloud = 0, rain = 0, hail = 0, fog = 0, flash = 0, sun = 0, x = 0, z = 0 } = o;
        const fall = (list, amount, speed, k) => list.forEach((m, i) => {
          m.visible = i < list.length * amount;
          const y = 6 - ((t * speed + h(i, k) * 6) % 6);
          m.position.set(x + (h(i, k + 1) - 0.5) * 12, y, z + (h(i, k + 2) - 0.5) * 8);
        });
        fall(drops, rain, 8, 1); fall(ice, hail, 6, 5);
        clouds.forEach((m, i) => {
          m.visible = i < clouds.length * cloud;
          m.position.set(x + (h(i, 9) - 0.5) * 18 + Math.sin(t * 0.2 + i) * 0.4, 6.3 + h(i, 10) * 1.2, z - 2 - h(i, 11) * 5);
          m.scale.set(1.6 + h(i, 12), 0.6, 1);
        });
        mist.forEach((m, i) => {
          m.visible = i < mist.length * fog;
          m.position.set(x + (h(i, 13) - 0.5) * 12 + Math.sin(t * 0.3 + i), 0.5 + h(i, 14), z - 1 - h(i, 15) * 3);
          m.scale.set(1.8, 0.5, 0.8);
        });
        const on = flash > 0 && ((t * 0.8) % 1) < 0.14 * flash;
        const bx = x + (h(Math.floor(t * 0.8), 3) - 0.5) * 7;
        bolt.forEach((m, i) => {
          m.visible = on;
          m.position.set(bx + (i % 2 ? 0.22 : -0.22), 6 - i * 0.75, z - 3);
          m.rotation.z = i % 2 ? 0.55 : -0.55;
        });
        sunBall.visible = sun > 0;
        sunBall.position.set(x + 4, 5.5, z - 6); sunBall.scale.setScalar(0.7 * sun);
      };
    };
  }
  // @end weather

  // @kit easel
  {
    // @doc L.easel(color): wooden easel with a painting; use .at(x,z,ry).
    L.easel = function (color = '#2f5d9e') {
      const T = L.tools;
      return L.prop(p => {
        [-0.42, 0.42].forEach(x => T.box(p, 0.07, 1.7, 0.07, '#8a5a34', x, 0.85, 0, 0.015));
        T.box(p, 0.07, 1.6, 0.07, '#734a2b', 0, 0.8, -0.35, 0.01);
        T.box(p, 1.05, 0.8, 0.07, '#f1e7d4', 0, 1.25, 0.06, 0.02);
        T.box(p, 0.9, 0.65, 0.02, color, 0, 1.25, 0.11, 0);
        T.box(p, 0.32, 0.36, 0.02, '#f3c96b', 0.1, 1.3, 0.13, 0.01);
      });
    };
  }
  // @end easel

  // @kit keyRing
  {
    // @doc L.keyRing(): brass house key ring with dark navy leather fob; use .at(x,z,ry,y,s) or holdProp
    L.keyRing = () => {
      const T = L.tools;
      return T.prop(p => {
        T.torus(p, 0.085, 0.015, '#d4a644', 0, 0.02, 0, 0.012);
        const fob = T.box(p, 0.095, 0.022, 0.16, '#283655', -0.09, 0.016, 0.10, 0.012, 0.015);
        fob.rotation.y = 0.45;
        T.ball(p, 0.018, '#f0d88c', -0.07, 0.03, 0.055, 0);
        const k1 = T.box(p, 0.042, 0.012, 0.19, '#e0b84f', 0.055, 0.016, 0.11, 0.01, 0.004);
        k1.rotation.y = -0.35;
        T.box(p, 0.018, 0.012, 0.025, '#e0b84f', 0.095, 0.016, 0.175, 0.008, 0);
        const k2 = T.box(p, 0.036, 0.012, 0.165, '#c4c9d4', 0.005, 0.014, 0.135, 0.01, 0.004);
        k2.rotation.y = 0.08;
        T.box(p, 0.018, 0.012, 0.024, '#c4c9d4', 0.025, 0.014, 0.19, 0.008, 0);
        const k3 = T.box(p, 0.034, 0.012, 0.145, '#b88635', -0.045, 0.014, 0.115, 0.01, 0.004);
        k3.rotation.y = 0.42;
      }, 0.14);
    };
  }
  // @end keyRing

  // @kit croissant
  {
    // @doc L.croissant(): flaky golden crescent pastry; use .at(x,z,ry,y,s) or holdProp
    L.croissant = () => {
      const T = L.tools;
      return T.prop(p => {
        const cols = ['#c47a32', '#d98f3f', '#e5a452', '#d98f3f', '#bf742c'];
        const offs = [
          [-0.14, 0.04, 0.048, -0.58],
          [-0.07, 0.005, 0.064, -0.28],
          [0.0, -0.01, 0.074, 0.0],
          [0.07, 0.005, 0.064, 0.28],
          [0.14, 0.04, 0.048, 0.58]
        ];
        offs.forEach(([ox, oz, r, ry], i) => {
          const s = T.ball(p, r, cols[i], ox, r * 0.85, oz, 0.014);
          s.scale.set(1.05, 0.82, 1.35);
          s.rotation.y = ry;
        });
        T.ball(p, 0.032, '#a85f20', -0.185, 0.03, 0.085, 0.01);
        T.ball(p, 0.032, '#a85f20', 0.185, 0.03, 0.085, 0.01);
      }, 0.18);
    };
  }
  // @end croissant

  // @kit kettle
  {
    // @doc L.kettle(): brushed steel stovetop kettle with walnut handle and subtle steam; call .steam(t) each frame
    L.kettle = () => {
      const T = L.tools;
      const g = T.prop(p => {
        T.cyl(p, 0.145, 0.19, 0.21, '#b8c2cc', 0, 0.105, 0, 0.018);
        T.cyl(p, 0.105, 0.145, 0.06, '#d0d8e0', 0, 0.23, 0, 0.016);
        T.cyl(p, 0.085, 0.085, 0.02, '#4f3a2c', 0, 0.27, 0, 0.012);
        T.ball(p, 0.026, '#3b2b20', 0, 0.295, 0, 0.012);
        const arch = T.torus(p, 0.145, 0.018, '#2b303a', 0, 0.295, 0, 0.01);
        arch.rotation.y = Math.PI / 2;
        T.box(p, 0.044, 0.036, 0.14, '#5a3c29', 0, 0.435, 0, 0.012, 0.012);
        const spout = T.cyl(p, 0.02, 0.038, 0.18, '#c7d0d8', 0, 0.16, 0.17, 0.014);
        spout.rotation.x = 0.85;
        T.ball(p, 0.02, '#b8443e', 0, 0.235, 0.245, 0.01);
      }, 0.22);
      const puffs = [];
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xf6f8fb, transparent: true, opacity: 0.42, depthWrite: false })
        );
        g.add(m);
        puffs.push(m);
      }
      g.steam = t => {
        puffs.forEach((m, i) => {
          const ph = (t * 0.72 + i * 0.33) % 1;
          m.position.set(Math.sin(t * 2.2 + i * 2) * 0.035 * ph, 0.25 + ph * 0.42, 0.24 + ph * 0.08);
          const s = 0.65 + ph * 1.45;
          m.scale.set(s, s, s);
          m.material.opacity = (1 - ph) * 0.45;
        });
      };
      return g;
    };
  }
  // @end kettle

  // @kit cardboardBox
  {
    // @doc L.cardboardBox(): weathered corrugated delivery box with open flaps for porch or storage; .at(x,z,ry,y,s)
    L.cardboardBox = () => {
      const T = L.tools;
      return T.prop(p => {
        // inner dark cavity
        T.box(p, 0.68, 0.42, 0.56, '#231c18', 0, 0.22, -0.02, 0, 0);
        // outer walls
        T.box(p, 0.74, 0.04, 0.62, '#997149', 0, 0.02, 0, 0.015, 0);
        T.box(p, 0.04, 0.48, 0.62, '#ad8256', -0.35, 0.24, 0, 0.015, 0);
        T.box(p, 0.04, 0.48, 0.62, '#9e764d', 0.35, 0.24, 0, 0.015, 0);
        T.box(p, 0.74, 0.48, 0.04, '#8d6640', 0, 0.24, -0.29, 0.015, 0);
        T.box(p, 0.74, 0.04, 0.62, '#b58b5e', 0, 0.48, 0, 0.015, 0);
        // tape seam on top
        T.box(p, 0.75, 0.008, 0.09, '#d6c196', 0, 0.504, 0, 0, 0);
        // side open flaps
        const lf = T.box(p, 0.03, 0.44, 0.24, '#b88d60', -0.43, 0.24, 0.38, 0.014, 0);
        lf.rotation.y = -0.62;
        const rf = T.box(p, 0.03, 0.44, 0.24, '#a67d53', 0.43, 0.24, 0.38, 0.014, 0);
        rf.rotation.y = 0.58;
        // damp dark rim at bottom
        T.box(p, 0.748, 0.085, 0.628, '#664a2e', 0, 0.045, 0, 0, 0);
        // shipping sticker
        T.box(p, 0.16, 0.11, 0.012, '#e6dfd1', -0.374, 0.31, 0.08, 0.006, 0);
      }, 0.45);
    };
  }
  // @end cardboardBox

  // @kit fernPot
  {
    // @doc L.fernPot(): terracotta planter filled with arching deep-green fern fronds; .at(x,z,ry,y,s)
    L.fernPot = () => {
      const T = L.tools;
      return T.prop(p => {
        T.cyl(p, 0.24, 0.17, 0.32, '#b56343', 0, 0.16, 0, 0.016);
        T.cyl(p, 0.265, 0.25, 0.065, '#c46f4c', 0, 0.32, 0, 0.016);
        T.cyl(p, 0.22, 0.22, 0.03, '#3c2a1e', 0, 0.34, 0, 0);
        const greens = ['#2f6b47', '#3a7d52', '#4c8f5e', '#26593b'];
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI * 2 + (i % 2) * 0.18;
          const tilt = 0.45 + (i % 3) * 0.22;
          const len = 0.34 + (i % 2) * 0.14;
          const holder = new THREE.Group();
          holder.position.set(0, 0.34, 0);
          holder.rotation.y = a;
          const frond = T.box(holder, 0.11, 0.025, len, greens[i % 4], 0, 0.12, len * 0.48, 0.012, 0.02);
          frond.rotation.x = -tilt;
          const tip = T.box(holder, 0.065, 0.018, len * 0.55, greens[(i + 1) % 4], 0, 0.22 - tilt * 0.15, len * 0.92, 0.01, 0.015);
          tip.rotation.x = -tilt + 0.32;
          p.add(holder);
        }
      }, 0.28);
    };
  }
  // @end fernPot

  // @kit doormat
  {
    // @doc L.doormat(): woven coir entry mat with dark navy border trim; .at(x,z,ry,y,s)
    L.doormat = () => {
      const T = L.tools;
      return T.prop(p => {
        T.box(p, 1.08, 0.026, 0.62, '#2d3344', 0, 0.013, 0, 0.012, 0.01);
        T.box(p, 0.96, 0.032, 0.50, '#a37f53', 0, 0.016, 0, 0, 0.008);
        for (let i = -3; i <= 3; i++) {
          T.box(p, 0.88, 0.035, 0.012, '#7d5f3c', 0, 0.017, i * 0.062, 0, 0);
        }
      }, 0);
    };
  }
  // @end doormat

  // @kit milkCrate
  {
    // @doc L.milkCrate(): slate-navy utility crate with rolled newspaper; .at(x,z,ry,y,s)
    L.milkCrate = () => {
      const T = L.tools;
      return T.prop(p => {
        T.box(p, 0.44, 0.34, 0.36, '#364459', 0, 0.17, 0, 0.016, 0.015);
        for (let i = 0; i < 3; i++) {
          T.box(p, 0.36, 0.045, 0.372, '#232c3b', 0, 0.09 + i * 0.085, 0, 0, 0);
        }
        const paper = T.cyl(p, 0.045, 0.045, 0.32, '#dcd5c7', -0.06, 0.36, 0.03, 0.01);
        paper.rotation.z = 0.55;
        paper.rotation.x = 0.25;
        T.cyl(p, 0.09, 0.07, 0.18, '#a65e41', 0.1, 0.41, -0.04, 0.012);
      }, 0.28);
    };
  }
  // @end milkCrate

  // @kit waterCan
  {
    // @doc L.waterCan(): muted sage metal garden watering can; .at(x,z,ry,y,s)
    L.waterCan = () => {
      const T = L.tools;
      return T.prop(p => {
        T.cyl(p, 0.12, 0.135, 0.26, '#5f7f6b', 0, 0.13, 0, 0.015);
        const spout = T.cyl(p, 0.018, 0.032, 0.28, '#5f7f6b', 0, 0.18, 0.18, 0.012);
        spout.rotation.x = 0.88;
        const rose = T.cyl(p, 0.042, 0.022, 0.04, '#b8a06a', 0, 0.275, 0.285, 0.012);
        rose.rotation.x = 0.88;
        const h = T.torus(p, 0.11, 0.016, '#486151', 0, 0.15, -0.11, 0.01);
        h.rotation.y = Math.PI / 2;
      }, 0.2);
    };
  }
  // @end waterCan

  // @kit trashBin
  {
    // @doc L.trashBin(): matte charcoal wheeled outdoor bin with ribbed lid; .at(x,z,ry,y,s)
    L.trashBin = () => {
      const T = L.tools;
      return T.prop(p => {
        T.box(p, 0.62, 0.88, 0.62, '#3a414d', 0, 0.48, 0, 0.018, 0.03);
        T.box(p, 0.66, 0.09, 0.66, '#2a303a', 0, 0.94, 0, 0.018, 0.025);
        T.box(p, 0.46, 0.035, 0.06, '#525b6b', 0, 0.99, -0.05, 0.01, 0);
        T.cyl(p, 0.11, 0.11, 0.07, '#1d2129', -0.32, 0.11, -0.22, 0.012).rotation.z = Math.PI / 2;
        T.cyl(p, 0.11, 0.11, 0.07, '#1d2129', 0.32, 0.11, -0.22, 0.012).rotation.z = Math.PI / 2;
      }, 0.38);
    };
  }
  // @end trashBin

  // @kit ceramicDish
  {
    // @doc L.ceramicDish(): shallow glazed cream catch-all dish for keys or trinkets; .at(x,z,ry,y,s)
    L.ceramicDish = () => {
      const T = L.tools;
      return T.prop(p => {
        T.cyl(p, 0.24, 0.16, 0.048, '#e6dfd1', 0, 0.024, 0, 0.014);
        T.cyl(p, 0.20, 0.15, 0.038, '#536e82', 0, 0.036, 0, 0);
        T.torus(p, 0.23, 0.012, '#c89b60', 0, 0.048, 0, 0.008).rotation.x = Math.PI / 2;
      }, 0.22);
    };
  }
  // @end ceramicDish

  // @kit towelFold
  {
    // @doc L.towelFold(): folded warm cream linen towel with woven stripe trim; .at(x,z,ry,y,s)
    L.towelFold = () => {
      const T = L.tools;
      return T.prop(p => {
        T.box(p, 0.88, 0.06, 0.68, '#ddd4c3', 0, 0.03, 0, 0.015, 0.025);
        T.box(p, 0.89, 0.022, 0.09, '#b85c48', 0, 0.035, 0.2, 0, 0);
        T.box(p, 0.89, 0.022, 0.04, '#3e5369', 0, 0.035, 0.12, 0, 0);
      }, 0.3);
    };
  }
  // @end towelFold

  // @kit stickyNote
  {
    // @doc L.stickyNote(): warm cream reminder note card with minimal key icon doodle; .at(x,z,ry,y,s)
    L.stickyNote = () => {
      const T = L.tools;
      return T.prop(p => {
        const c = T.card(p, 0.24, 0.24, 128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#f2da83';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#dec05c';
          ctx.fillRect(0, 0, w, 18);
          ctx.strokeStyle = '#22185c';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(46, 56, 16, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(60, 68);
          ctx.lineTo(96, 98);
          ctx.moveTo(80, 85);
          ctx.lineTo(72, 95);
          ctx.moveTo(90, 93);
          ctx.lineTo(82, 103);
          ctx.stroke();
        }, 0, 0.008, 0);
        c.rotation.x = -Math.PI / 2;
      }, 0);
    };
  }
  // @end stickyNote

  // @kit lightBeam
  {
    // @doc L.lightBeam(): soft translucent warm flashlight cone pointing along +z from origin; .at(x,z,ry,y,s)
    L.lightBeam = () => {
      const T = L.tools;
      return T.prop(p => {
        const geo = new THREE.ConeGeometry(0.95, 3.0, 20, 1, true);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffeeb0,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const cone = new THREE.Mesh(geo, mat);
        cone.rotation.x = Math.PI / 2;
        cone.position.set(0, 0, 1.5);
        p.add(cone);
        const core = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 2.75, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xfff7d6,
            transparent: true,
            opacity: 0.16,
            depthWrite: false,
            side: THREE.DoubleSide
          })
        );
        core.rotation.x = Math.PI / 2;
        core.position.set(0, 0, 1.4);
        p.add(core);
      }, 0);
    };
  }
  // @end lightBeam

  return L;
};
