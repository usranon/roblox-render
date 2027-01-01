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

  // ---- add new scenes and props below this line ----

  return L;
};
