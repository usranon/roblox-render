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

  return L;
};
