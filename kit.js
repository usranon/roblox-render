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
    // @doc L.shell({wall,floor,sky:[top,bottom],winX,night}): room with a window; returns a set (back wall z -3.5, keep |x| under 7)
    L.shell = ({ wall = '#8cd8d0', floor = '#d89058', sky = ['#6cc0ff', '#fff0d0'], winX = -3, night = false } = {}) => {
      const T = L.tools, g = T.newSet();
      const fl = T.paving(20, 13, 10, 7, c => { c.fillStyle = floor; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(70,30,60,.16)'; for (let y = 0; y < 256; y += 64) { c.fillRect(0, y, 256, 4); c.fillRect((y * 2) % 256, y, 4, 64); } });
      fl.position.set(0, 0, 1); g.add(fl);
      T.box(g, 18, 9, 0.3, wall, 0, 4.5, -3.65, 0);
      for (const s of [-1, 1]) T.box(g, 0.3, 9, 12, wall, s * 8.6, 4.5, 2, 0);
      T.box(g, 18, 0.24, 0.12, '#fff4e4', 0, 0.12, -3.45, 0.012);
      T.card(g, 3, 2.4, 384, 300, c => {
        const gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, 384, 300);
        c.fillStyle = '#fff'; if (night) for (let i = 0; i < 40; i++) c.fillRect(T.rnd(i, 1) * 384, T.rnd(i, 2) * 220, 4, 4);
      }, winX, 3.1, -3.47);
      for (const [w, h, x, y] of [[3.3, 0.16, 0, 1.22], [3.3, 0.16, 0, -1.22], [0.16, 2.5, -1.57, 0], [0.16, 2.5, 1.57, 0], [0.08, 2.4, 0, 0], [3, 0.08, 0, 0]]) T.box(g, w, h, 0.14, '#fff4e4', winX + x, 3.1 + y, -3.4, 0.01);
      for (const s of [-1, 1]) T.box(g, 0.6, 2.9, 0.16, night ? '#5a3c90' : '#f0587c', winX + s * 1.95, 3.05, -3.3, 0.018, 0.07);
      g.userData.sun = !night; g.userData.sunPos = [3, 12, 10];
      return g;
    };
  }
  // @end shell

  // @kit bedroom
  {
    // @doc L.bedroom(): sunrise bedroom, sun climbs in the window; sit on the bed at x 0, z -0.4
    L.bedroom = () => {
      const T = L.tools, g = L.shell({ wall: '#f4b8a8', sky: ['#7c78d8', '#ffc070'], winX: -2.8 });
      const sun = T.ball(g, 0.32, '#fff0a0', -2.8, 2.3, -3.44, 0);
      g.userData.tick = t => { sun.position.y = 2.2 + Math.min(1.1, t * 0.18); };
      T.box(g, 3.4, 0.42, 1.9, '#a8683c', 0, 0.22, -0.9, 0.022);
      T.box(g, 3.3, 0.24, 1.8, '#5c88e8', 0, 0.5, -0.9, 0.022, 0.11);
      T.box(g, 0.24, 1.6, 2.0, '#a8683c', 1.8, 0.8, -0.9, 0.022);
      T.box(g, 0.8, 0.22, 1.2, '#ffffff', 1.25, 0.72, -0.9, 0.018, 0.1);
      T.box(g, 1.0, 1.0, 0.8, '#c88450', 3.3, 0.5, -2.9, 0.022);
      T.cyl(g, 0.06, 0.08, 0.5, '#3c3468', 3.3, 1.25, -2.9); T.cyl(g, 0.22, 0.42, 0.45, '#ffd860', 3.3, 1.65, -2.9);
      ['#f03c46', '#40a8d8', '#52bf68'].forEach((c, i) => { T.box(g, 0.9, 1.2, 0.05, '#fff4e4', 1 + i * 1.15, 3.4 + (i % 2) * 0.3, -3.45, 0.012); T.ball(g, 0.25, c, 1 + i * 1.15, 3.4 + (i % 2) * 0.3, -3.4, 0).scale.set(1, 1, 0.1); });
      return g;
    };
  }
  // @end bedroom

  // @kit kitchen
  {
    // @doc L.kitchen(): morning kitchen with counter, fridge, clock; put L.P.table and chairs at z 0
    L.kitchen = () => {
      const T = L.tools, g = L.shell({ wall: '#9cdcc8', winX: -2.6 });
      T.box(g, 5.2, 1.1, 0.8, '#f0a050', -3.2, 0.55, -3.1, 0.022); T.box(g, 5.4, 0.12, 0.95, '#fff4e4', -3.2, 1.16, -3.05);
      for (let i = 0; i < 4; i++) { T.box(g, 1.1, 0.85, 0.06, '#ffc070', -5.1 + i * 1.27, 0.55, -2.68, 0.012); T.ball(g, 0.06, '#fff4e4', -4.7 + i * 1.27, 0.7, -2.62, 0.008); }
      T.box(g, 1.6, 3.4, 0.9, '#e8f0ff', 4.6, 1.7, -3.0, 0.025, 0.12); T.box(g, 1.5, 0.05, 0.05, '#7c84a8', 4.6, 2.3, -2.53, 0); T.box(g, 0.08, 0.7, 0.08, '#7c84a8', 4.0, 2.75, -2.5, 0.008);
      T.cyl(g, 0.55, 0.55, 0.1, '#ffffff', 1.2, 3.9, -3.43, 0.022).rotation.x = Math.PI / 2;
      T.box(g, 0.05, 0.36, 0.03, '#2a1c78', 1.2, 4.06, -3.34, 0); T.box(g, 0.28, 0.05, 0.03, '#2a1c78', 1.32, 3.9, -3.34, 0);
      for (let i = 0; i < 5; i++) { T.cyl(g, 0.18, 0.18, 0.4, ['#f03c46', '#ffc83c', '#5c88e8'][i % 3], -5.2 + i * 0.6, 1.44, -3.2); }
      return g;
    };
  }
  // @end kitchen

  // @kit classroom
  {
    // @doc L.classroom(): classroom with blackboard and posters; use L.desk() for pupils
    L.classroom = () => {
      const T = L.tools, g = L.shell({ wall: '#ffd884', floor: '#c07c50', winX: -5.2 });
      T.box(g, 5.6, 2.7, 0.12, '#a8683c', 0.4, 3.1, -3.45, 0.022);
      T.card(g, 5.3, 2.4, 768, 348, c => { c.fillStyle = '#24705c'; c.fillRect(0, 0, 768, 348); c.fillStyle = '#fff'; c.font = 'bold 70px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('7 × 8 = ?', 384, 120); c.fillText('12 + 30 = ?', 384, 240); }, 0.4, 3.1, -3.37);
      ['#f03c46', '#40a8d8', '#8c5ce0', '#52bf68'].forEach((c, i) => T.box(g, 0.8, 1.0, 0.05, c, 4.5 + (i % 2) * 1.0, 2.6 + Math.floor(i / 2) * 1.25, -3.45, 0.012));
      T.cyl(g, 0.45, 0.45, 0.1, '#ffffff', -2.9, 4.4, -3.43, 0.022).rotation.x = Math.PI / 2;
      return g;
    };
    L.desk = (c = '#e8a058') => L.tools.prop(g => { const T = L.tools; T.box(g, 1.3, 0.1, 0.8, c, 0, 0.97, 0); T.box(g, 1.2, 0.34, 0.06, c, 0, 0.74, 0.36); for (const x of [-0.55, 0.55]) T.cyl(g, 0.045, 0.045, 0.94, '#5a4a88', x, 0.47, 0); }, 1.4);
  }
  // @end classroom

  // @kit sunsetpark
  {
    // @doc L.sunsetPark(): evening park with path, pond and trees; characters near z 0
    L.sunsetPark = () => {
      const T = L.tools, g = T.newSet(), ticks = [];
      T.card(g, 90, 40, 900, 400, c => { const gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#5c68d0'); gr.addColorStop(0.65, '#ff9cb0'); gr.addColorStop(1, '#ffd890'); c.fillStyle = gr; c.fillRect(0, 0, 900, 400); c.fillStyle = '#ffe8a0'; c.beginPath(); c.arc(520, 255, 34, 0, 7); c.fill(); }, 0, 11, -18);
      const lay = (w, d, y, z, col) => { const m = T.paving(w, d, w / 3, d / 3, c => T.speckle(c, col[0], col[1], col[2])); m.position.set(0, y, z); g.add(m); };
      lay(80, 40, -0.03, -4, ['#58b468', '#4aa45c', '#6cc474']); lay(80, 2.8, -0.01, 0.4, ['#f0d0a8', '#e0bc94', '#fce0bc']);
      T.cyl(g, 3.2, 3.2, 0.06, '#48b8e0', 5.2, 0.02, -4.2, 0.03).scale.z = 0.6;
      [[-9, -6], [-5, -8], [-1, -7], [3, -10], [9, -7], [-13, -9], [13, -9]].forEach(([x, z], i) => ticks.push(T.leafTree(g, x, z, 1 + T.rnd(i, 2) * 0.35, i + 3)));
      for (let i = 0; i < 60; i++) T.ball(g, 0.07, ['#ff6c90', '#ffd23c', '#ffffff'][i % 3], -12 + T.rnd(i, 4) * 24, 0.08, -2.2 - T.rnd(i, 5) * 2.5, 0);
      g.userData.sun = true; g.userData.sunPos = [-12, 8, 8]; g.userData.tick = t => ticks.forEach(f => f(t));
      return g;
    };
  }
  // @end sunsetpark

  // @kit porch
  {
    // @doc L.porch(): your front door at night with a warm doorway and moon; characters at z 0
    L.porch = () => {
      const T = L.tools, g = T.newSet();
      T.card(g, 70, 30, 700, 300, c => { const gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#181850'); gr.addColorStop(1, '#4c4c9c'); c.fillStyle = gr; c.fillRect(0, 0, 700, 300); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) c.fillRect(T.rnd(i, 1) * 700, T.rnd(i, 2) * 220, 2, 2); c.beginPath(); c.arc(455, 100, 17, 0, 7); c.fill(); }, 0, 9, -12);
      const fl = T.paving(40, 20, 20, 10, c => T.speckle(c, '#6c6490', '#605884', '#7870a0')); fl.position.set(0, -0.02, 0); g.add(fl);
      T.box(g, 8, 6, 0.5, '#7c6cb0', -1, 3, -2.6, 0.03); T.box(g, 8.8, 0.35, 1.2, '#503c78', -1, 6.1, -2.4, 0.03);
      T.box(g, 2.2, 3.7, 0.12, '#fff0dc', -1.6, 1.85, -2.3, 0.022); T.box(g, 1.9, 3.5, 0.1, '#ffd878', -1.6, 1.75, -2.22, 0);
      for (const x of [-4, 1.3]) { T.box(g, 1.4, 1.5, 0.1, '#fff0dc', x, 2.5, -2.3, 0.018); T.box(g, 1.15, 1.25, 0.06, '#f8c868', x, 2.5, -2.22, 0); T.box(g, 0.07, 1.25, 0.04, '#fff0dc', x, 2.5, -2.17, 0); }
      T.ball(g, 0.2, '#fff4b0', 0.05, 3.5, -2.1, 0.016); T.box(g, 2.6, 0.16, 1.1, '#a89cc8', -1.6, 0.08, -1.8);
      for (let i = 0; i < 14; i++) T.ball(g, 0.4 + T.rnd(i, 3) * 0.2, i % 2 ? '#2c6c68' : '#38807c', 3.4 + i * 0.5, 0.3, -2.4 + (i % 3) * 0.2, 0.018);
      return g;
    };
  }
  // @end porch

  // @kit nursery
  {
    // @doc L.nursery(): quiet night nursery with crib, shelves and warm lamp; L.rockingChair() goes at x 0, z 0
    L.nursery = () => {
      const T = L.tools, g = L.shell({ wall: '#6c68b4', floor: '#8c5c70', sky: ['#141448', '#48489c'], winX: -3, night: true });
      for (const y of [0.4, 1.35]) T.box(g, 1.9, 0.1, 1.0, '#fff0dc', 3.6, y, -2.8, 0.016);
      for (let i = 0; i < 11; i++) T.box(g, 0.08, 1.0, 0.08, '#fff0dc', 2.7 + i * 0.18, 0.88, -2.32, 0.008);
      for (const y of [2.7, 3.7]) { T.box(g, 2.4, 0.1, 0.5, '#d89870', 2.4, y, -3.25); for (let i = 0; i < 4; i++) T.ball(g, 0.22, ['#ff8ca8', '#ffd860', '#70d8c0', '#a890f0'][(i + Math.round(y)) % 4], 1.6 + i * 0.55, y + 0.27, -3.2, 0.014); }
      T.cyl(g, 0.05, 0.08, 2.2, '#3c3468', -5, 1.1, -2.4); T.cyl(g, 0.3, 0.55, 0.55, '#ffd878', -5, 2.4, -2.4);
      return g;
    };
    L.rockingChair = (c = '#c8784c') => L.tools.prop(g => { const T = L.tools;
      T.box(g, 0.9, 0.12, 0.74, c, 0, 0.56, 0); T.box(g, 0.9, 1.25, 0.1, c, 0, 1.25, -0.4);
      for (const x of [-0.42, 0.42]) { for (const z of [-0.28, 0.28]) T.cyl(g, 0.045, 0.045, 0.46, c, x, 0.3, z); T.box(g, 0.1, 0.08, 1.3, '#8c4c30', x, 0.06, 0); T.box(g, 0.12, 0.08, 0.66, c, x * 1.15, 0.98, 0); }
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

  return L;
};
