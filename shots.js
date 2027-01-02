const L = KIT(LOOK.init());
{ // block scope: no name clashes with the engine or renderer
const T = L.tools;
const bed = L.bedroom(), kit = L.kitchen(), coast = L.coast(), town = L.town();
{
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256;
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#3fa6ff'); g.addColorStop(0.55, '#cfe6ff'); c.fillStyle = g; c.fillRect(0, 0, 8, 256);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  town.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide })));
}
const BX = coast.userData.shops['BAKERY'].x;
const me = L.mc();
const baker = L.actor({ outfit: 'apron', top: '#b7643c', bottom: '#33304a', hair: 'short', hairColor: '#2b1a16' });
const table = L.P.table('#8c5838', 2.2), chair = L.P.chair('#3c4a64'), cat = L.cat('#e08a46');
const mk = build => T.prop(build, 0);
const pan = mk(g => { T.cyl(g, 0.34, 0.28, 0.1, '#33344a', 0, 0.05, 0, 0.016); T.box(g, 0.1, 0.06, 0.5, '#26273a', 0, 0.08, -0.55, 0.012, 0.02); });
const cake = mk(g => { T.cyl(g, 0.27, 0.27, 0.07, '#e7a94f', 0, 0.035, 0, 0.012); T.box(g, 0.12, 0.04, 0.12, '#fff0a8', 0, 0.09, 0, 0.008, 0.01); });
const bowl = mk(g => { T.cyl(g, 0.32, 0.2, 0.24, '#5f86c9', 0, 0.12, 0, 0.016); T.cyl(g, 0.28, 0.28, 0.02, '#ffd75e', 0, 0.245, 0, 0); });
const egg = mk(g => { const m = T.ball(g, 0.11, '#fff6e8', 0, 0, 0, 0.012); if (m && m.scale) m.scale.set(1, 1.25, 1); });
const shell = mk(g => { for (const x of [-0.09, 0.08]) T.box(g, 0.12, 0.05, 0.1, '#fff6e8', x, 0, x, 0.01, 0.02); });
const spoon = mk(g => { T.box(g, 0.05, 0.5, 0.05, '#c99a62', 0, 0.25, 0, 0.01, 0.02); T.ball(g, 0.08, '#c99a62', 0, 0, 0, 0.01); });
const towel = mk(g => { T.box(g, 0.5, 0.36, 0.03, '#f1e6d2', 0, 0, 0, 0.012, 0.02); T.box(g, 0.5, 0.06, 0.035, '#b52831', 0, -0.1, 0, 0, 0.01); });
const keys = mk(g => { T.torus(g, 0.1, 0.022, '#e0ac3c', 0, 0, 0, 0.008); for (const x of [-0.05, 0.06]) T.box(g, 0.04, 0.2, 0.02, '#c9ced8', x, -0.18, 0, 0.007, 0.008); });
const plate = mk(g => { T.cyl(g, 0.38, 0.32, 0.05, '#f7f4ee', 0, 0.025, 0, 0.012); });
const roof = mk(g => { T.box(g, 5, 0.2, 2.4, '#e9dcc6', 0, 0.1, 0, 0.016, 0.02); });
const puffs = Array.from({ length: 6 }, () => mk(g => { T.ball(g, 0.12, '#c9c9d6', 0, 0, 0, 0); }));

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// place a prop on a hand after the pose is set
const inHand = (p, a = me, dx = 0, dy = 0, dz = 0.12, side = 'right') => {
  a.root.updateMatrixWorld(true);
  const h = a.hands[side].localToWorld(V(0, 0.09, 0));
  p.at(h.x + dx, h.z + dz, 0, h.y + dy);
};
const pose = (t, x, z, ry, l, r, mood, o = {}, st = {}) => {
  me.put(x, z, ry); me.stance(st); me.gesture(t, l, r, st.walk || 0); me.face(mood, t, o);
};
const at = (p, l, f = 40) => L.cam.at(p, l, f);
const close = (a, yaw, size = 1.9) => { const c = L.cam.close(a, { size, yaw, rise: 0.03 }); c.blur = 10; return c; };
const macro = (x, y, z, blur = 10) => { const c = at([x + 0.8, y + 1.1, z + 2.2], [x, y, z], 34); c.blur = blur; return c; };
const K = -0.95; // standing spot behind the table, clear of it
const counter = () => table.at(0, 0, 0);
const cl = v => Math.min(1, Math.max(0, v));

// one entry per spoken phrase: [anchor, fallback, set, action(t, u), camera]
const S = [
 ['You wake up', 0, bed, (t, u) => { const k = cl((u - 0.7) / 0.5); pose(t, 0, -0.4 + k * 0.7, 0, 'fist', 'fist', 'grin', {}, k < 1 ? { sit: 1 - k, seat: 0.6 } : {}); }, at([2.6, 2.2, 4.4], [0, 1.6, -0.2], 42)],
 ['You march into', 0.04, kit, (t, u) => { const d = u * 1.6; counter(); pose(t, -3 + d, 1.3, Math.PI / 2, 'fist', 'fist', 'happy', {}, { walk: d }); }, at([0.5, 1.6, 6.2], [-1, 1.6, 1], 44)],
 ['You crack one', 0.08, kit, (t, u) => { counter(); bowl.at(0.25, 0, 0, 1.02); pose(t, -0.1, K, 0.15, 'rest', 'hold', 'think', { look: 0.3 }, { lean: 0.06 }); egg.at(0.25, 0, 0, u < 0.6 ? 1.85 : Math.max(1.25, 1.85 - (u - 0.6) * 2)); }, at([1.9, 2.4, 3.2], [0.1, 1.6, -0.2], 40)],
 ['Half the shell', 0.12, kit, (t, u) => { counter(); bowl.at(0.25, 0, 0, 1.02); shell.at(0.25, 0, u, Math.max(1.28, 2 - u * 1.4)); }, macro(0.25, 1.25, 0)],
 ['You fish it', 0.16, kit, (t, u) => { counter(); bowl.at(0.35, 0, 0, 1.02); pose(t, -0.15, K, 0.35, 'hips', 'point', 'smug', { tilt: -0.1 }, { lean: 0.14 }); if (u > 0.7) inHand(shell, me, 0, 0.08); else shell.at(0.35, 0, 0, 1.28); }, at([-2, 2.3, 3.2], [0.1, 1.7, -0.3], 38)],
 ['You stir like', 0.2, kit, (t, u) => { counter(); bowl.at(0.25, 0, 0, 1.02); spoon.at(0.25 + Math.cos(u * 11) * 0.12, Math.sin(u * 11) * 0.12, 0, 1.3); pose(t, -0.1, K, 0.15, 'rest', 'hold', 'grin', { tilt: Math.sin(u * 11) * 0.08 }); }, at([0.3, 2.9, 3.4], [0.1, 1.5, -0.3], 40)],
 ['You have not', 0.25, kit, t => { counter(); pose(t, -0.1, K, 0, 'rest', 'rest', 'side', { look: 0.4 }); }, close(me, 0.35)],
 ['The pan begins', 0.28, kit, (t, u) => { counter(); pan.at(0.2, 0, 0.6, 1.02); puffs.forEach((p, i) => { const k = (u * 0.8 + i / 6) % 1; p.at(0.2 + Math.sin(i * 2 + u) * 0.18, 0, 0, 1.2 + k * 1.1, 0.5 + k); }); }, macro(0.2, 1.5, 0, 8)],
 ['You wave it', 0.32, kit, (t, u) => { counter(); pan.at(0.6, 0, 0.6, 1.02); pose(t, -0.3, K, 0.3, 'hips', 'hold', 'grit', { sweat: 1 }, { lean: Math.sin(u * 12) * 0.08 }); inHand(towel, me, Math.sin(u * 12) * 0.35, 0); towel.rotation.z = Math.sin(u * 12) * 0.6; puffs.forEach((p, i) => p.at(0.7 + i * 0.25 + u * 0.5, 0, 0, 1.6 + (i % 3) * 0.3, 0.8)); }, at([2.4, 1.9, 3.6], [0, 1.8, -0.4], 42)],
 ['The batter hits', 0.37, kit, (t, u) => { counter(); pan.at(0.2, 0, 0.6, 1.02); bowl.at(0.2, -0.15, 0, 1.75 - cl(u) * 0.1); bowl.rotation.x = cl(u * 2) * 1.1; cake.at(0.2, 0, 0, 1.13, 0.2 + cl(u - 0.3) * 0.8); }, macro(0.2, 1.4, 0)],
 ['You count to', 0.42, kit, (t, u) => { counter(); pan.at(0.4, 0, 0, 1.02); cake.at(0.4, 0, 0, 1.12); pose(t, -0.45, K, 0.3, 'hips', 'think', 'think', { tilt: Math.floor(u * 3) % 2 ? 0.12 : -0.12 }); }, close(me, -0.35)],
 ['Then you flip', 0.46, kit, (t, u) => { counter(); pose(t, -0.2, K, 0.2, 'fist', 'hold', 'grit', {}, { lean: u < 0.3 ? 0.18 : -0.12 }); inHand(pan, me, 0, 0, 0.45); cake.at(0.05, -0.1, u * 9, 1.6 + Math.max(0, u - 0.25) * 3.2); cake.rotation.x = u * 9; }, at([1.8, 1.0, 4.2], [0, 2.3, -0.4], 46)],
 ['It does not', 0.5, kit, (t, u) => { counter(); pose(t, -0.2, K, 0, 'rest', 'hold', 'nervous', { tilt: -0.15 - cl(u) * 0.1, sweat: 1 }); inHand(pan, me, 0, 0, 0.45); }, at([0, 2.2, 4.6], [-0.1, 2.2, -0.6], 40)],
 ['You stare at', 0.54, kit, t => { counter(); pose(t, -0.2, K, 0, 'rest', 'rest', 'shock', { tilt: -0.25 }); }, at([0.4, 4.6, 2.2], [-0.2, 2.2, -0.9], 34)],
 ['The ceiling stares', 0.58, kit, (t, u) => { roof.at(0, -0.6, 0, 3.9); cake.at(-0.2 + Math.sin(u * 2) * 0.05, -0.4, 0, 3.78, 1.6); cake.rotation.z = Math.sin(u * 5) * 0.12; }, at([0.6, 1.9, 2.4], [-0.2, 3.7, -0.5], 34)],
 ['Your cat arrives', 0.62, kit, (t, u) => { counter(); const k = cl(u / 1.2); cat.at(1.1 - k * 0.5, 0.05, -1.57, 1.02 + Math.abs(Math.sin(k * 9)) * 0.12); pose(t, -0.6, K, 0.5, 'rest', 'rest', 'nervous', { look: 0.4 }); }, at([2.4, 2.0, 3.0], [0.2, 1.6, -0.2], 40)],
 ['You offer it', 0.67, kit, (t, u) => { counter(); cat.at(0.65, 0.05, -1.2, 1.02); pose(t, -0.25, K, 0.8, 'rest', 'hold', 'happy', {}, { lean: 0.05 + cl(u) * 0.15 }); inHand(plate, me, 0.15, 0, 0.15); }, at([-1.6, 2.2, 3.4], [0.2, 1.6, -0.2], 40)],
 ['The cat leaves', 0.71, kit, (t, u) => { counter(); cat.at(0.65 + u * 1.1, 0.05, 1.57, 1.02 + Math.abs(Math.sin(u * 9)) * 0.1); pose(t, -0.4, K, 0.7, 'rest', 'hold', 'bored'); inHand(plate, me, 0.1, 0); }, at([0.8, 1.7, 4.4], [0.4, 1.6, 0], 42)],
 ['So you grab', 0.74, kit, (t, u) => { counter(); table.at(0, 0, 0); keys.at(1.6, 1.0, 0, 1.6 + cl(u - 0.5)); pose(t, 1.5, 0.8, 0.2, 'rest', 'fist', 'grit'); if (u > 0.5) inHand(keys, me, 0, 0.1); }, at([2.8, 2.0, 4.6], [1.4, 1.8, 0.6], 38)],
 ['and walk to', 0.78, coast, (t, u) => { const d = u * 1.5; pose(t, BX - 3 + d, -11.4, Math.PI / 2, 'fist', 'fist', 'happy', {}, { walk: d }); }, at([BX - 0.6, 1.4, -8.7], [BX - 1.4, 1.8, -11.6], 52)],
 ['You buy one', 0.82, coast, (t, u) => { pose(t, BX - 1.4, -11.8, 1.1, 'rest', 'hold', 'grin'); baker.put(BX + 1.4, -11.8, -1.1); baker.stance({}); baker.gesture(t, 'rest', 'hold'); baker.face('happy', t, {}); const k = cl(u / 1.2); plate.at(BX + 0.7 - k * 1.4, -11.4, 0, 1.6); cake.at(BX + 0.7 - k * 1.4, -11.4, 0, 1.65); }, at([BX + 1.2, 2.3, -8.7], [BX, 1.75, -11.8], 52)],
 ['You carry it', 0.87, town, (t, u) => { const d = u * 1.2; pose(t, -1.5 + d, -3.4, Math.PI / 2, 'fist', 'hold', 'smug', { tilt: -0.08 }, { walk: d }); inHand(plate, me, 0.1, 0.25, 0.1); inHand(cake, me, 0.1, 0.3, 0.1); }, at([2.2, 1.0, 1.8], [-0.3, 1.9, -3.4], 44)],
 ['You sit down', 0.91, kit, (t, u) => { table.at(0, 0, 0); chair.at(-1.65, 0, Math.PI / 2); plate.at(-0.55, 0, 0, 1.02); cake.at(-0.55, 0, 0, 1.08); pose(t, -1.65, 0, Math.PI / 2, 'hold', 'hold', 'smug', { tilt: Math.sin(u * 3) * 0.08 }, { sit: 1, seat: 0.6 }); }, at([0.6, 2.2, 4.4], [-0.8, 1.6, 0], 40)],
 ['and the one', 0.95, kit, (t, u) => { table.at(0, 0, 0); chair.at(-1.65, 0, Math.PI / 2); plate.at(-0.55, 0, 0, 1.02); const hit = u > 0.8; pose(t, -1.65, 0, Math.PI / 2, 'hold', 'hold', hit ? 'shock' : 'smug', {}, { sit: 1, seat: 0.6, lean: hit ? 0.12 : 0 }); me.root.updateMatrixWorld(true); const h = me.head.getWorldPosition(V(0, 0, 0)); cake.at(h.x, h.z, 0, hit ? h.y + 0.64 : h.y + 0.64 + (0.8 - u) * 3, 1.5); }, at([0.2, 2.4, 4.6], [-1.4, 2.2, 0], 40)]
];
const starts = S.map(s => L.at(s[0], s[1]));
L.film(S.map((s, i) => {
  const t0 = i ? starts[i] : 0;
  return { t: t0, set: s[2], act: t => s[3](t, t - t0), cams: [s[4]] };
}), { maxShot: 60 });
}
