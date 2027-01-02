const L = KIT(LOOK.init());
{ // block scope: no name clashes with the engine
const T = L.tools, C = L.cam;
const room = L.shell({ wall: '#3b3f6b', floor: '#5a4038', sky: ['#0b0e2a', '#27305c'], night: true, city: true, winX: 2.6, winW: 2 });
const me = L.mc(), cat = L.cat('#e08a46');
const mk = b => T.prop(b, 0);
const bed = mk(g => {
  T.box(g, 3.4, 0.3, 1.7, '#e9e4dc', 0, 1.0, 0, 0.02, 0.1);
  T.box(g, 0.2, 1.7, 1.7, '#6e4a34', -1.8, 0.85, 0, 0.02, 0.05);
  T.box(g, 0.8, 0.22, 1.2, '#ffffff', -1.15, 1.22, 0, 0.018, 0.1);
  for (const x of [-1.6, 1.6]) for (const z of [-0.75, 0.75]) T.box(g, 0.16, 0.85, 0.16, '#6e4a34', x, 0.43, z, 0.014, 0.03);
  T.box(g, 3.2, 0.85, 0.05, '#0d0b1e', 0, 0.43, -0.8, 0, 0);
});
const flap = mk(g => { T.box(g, 2.2, 0.55, 0.08, '#355070', 0, -0.25, 0, 0.016, 0.03); });
const cover = mk(g => { T.box(g, 2.1, 0.5, 1.75, '#355070', 0, 0, 0, 0.02, 0.2); });
const foot = mk(g => { T.box(g, 0.3, 0.55, 0.3, '#2b3160', 0, 0.35, 0, 0.018, 0.12); T.box(g, 0.28, 0.24, 0.52, '#ffffff', 0, 0, 0.12, 0.018, 0.11); });
const eyes = mk(g => { for (const x of [-0.17, 0.17]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe45c' })); m.position.x = x; g.add(m); T.box(g, 0.025, 0.12, 0.02, '#22185c', x, 0, 0.085, 0, 0); } });
const pan = mk(g => { T.cyl(g, 0.36, 0.3, 0.1, '#33344a', 0, 0.62, 0, 0.018); T.box(g, 0.09, 0.55, 0.07, '#26273a', 0, 0.28, 0, 0.012, 0.02); });

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = v => Math.min(1, Math.max(0, v));
const mix = (a, b, k) => a + (b - a) * cl(k);
const hand = (a = me, side = 'right') => { a.root.updateMatrixWorld(true); return a.hands[side].localToWorld(V(0, 0.09, 0)); };
const holdPan = () => { const h = hand(); pan.at(h.x, h.z + 0.1, 0, h.y - 0.15); };
const base = () => bed.at(0, -0.4);
const pose = (t, x, z, ry, l, r, mood, o = {}, st = {}) => { me.put(x, z, ry); me.stance(st); me.gesture(t, l, r, st.walk || 0); me.face(mood, t, o); };
const lie = (t, mood) => { // head on the pillow, feet to the right
  me.put(1.25, -0.4, Math.PI / 2); me.root.rotation.order = 'YXZ'; me.root.rotation.x = -Math.PI / 2; me.root.position.y = 1.62;
  me.stance({}); me.gesture(t, 'rest', 'rest'); me.face(mood, t, {}); cover.at(0.35, -0.4, 0, 1.75);
};
const still = (p, l, f = 38, r = 0) => C.still(p, l, f, r);
const push = (p, l, f = 38, n = 0.07, r = 0) => C.push(p, l, f, n, r);
const slide = (p0, l0, p1, l1, f = 38) => C.pan(p0, l0, p1, l1, f);
const soft = c => { c.blur = 9; return c; };
const face = (yaw, roll = 0, p = 0) => soft(C.close(me, { yaw, size: 1.9, roll, push: p }));
const sit = { sit: 1, seat: 1.15 };

// [first words, fallback, action(t, u), camera]
const S = [
 ['You are twenty', 0, (t, u) => { base(); const k = cl((u - 1) / 0.8), d = Math.min(u, 1) * 2.2; pose(t, 4.4 - d - k * 1.8, mix(1.1, 0.2, k), -Math.PI / 2, 'fist', 'fist', 'nervous', {}, k > 0 ? {} : { walk: d }); me.root.position.y = Math.sin(k * Math.PI) * 0.9 + k * 1.15; }, slide([3.4, 2.4, 6], [2.4, 1.7, 0.4], [0.2, 2.6, 6], [0, 1.9, 0], 44)],
 ['Because something lives', 0.05, () => { base(); eyes.at(0.2, -0.5, 0, 0.42); }, push([0.5, 0.75, 3.8], [0.2, 0.45, -0.5], 30, 0.14)],
 ['There is only', 0.1, t => { base(); pose(t, 0, 0.2, 0, 'rest', 'point', 'think', {}, sit); }, face(0.3)],
 ['Never let your', 0.14, t => { base(); pose(t, 0, 0.2, 0, 'rest', 'rest', 'nervous', { look: 0.2 }, sit); }, slide([0.4, 3.2, 4.6], [0, 2.7, 0], [0.8, 1.6, 4.4], [0, 0.6, 0.6], 36)],
 ['Tonight one foot', 0.22, (t, u) => { base(); lie(t, 'sleepy'); foot.at(0.7, 0.6, 0, mix(1.55, 0.75, u / 1.2)); }, still([0.6, 2.2, 4.8], [0.1, 1.3, 0], 38, -0.1)],
 ['Something touches your', 0.28, (t, u) => { base(); foot.at(0.7, 0.6, 0, 0.75); eyes.at(mix(-0.3, 0.55, u / 1.1), 0.25, 0.3, 0.55); }, push([1.9, 1.1, 3.4], [0.6, 0.65, 0.4], 30, 0.12)],
 ['You do not', 0.33, t => { base(); lie(t, 'bored'); }, still([-0.9, 4.4, 1.2], [-0.9, 1.5, -0.4], 32)],
 ['You scream a', 0.37, (t, u) => { base(); pose(t, Math.sin(u * 40) * 0.04, 0.2, 0, 'fist', 'fist', 'shock', {}, sit); }, face(-0.2, 0.15, 0.09)],
 ['Then you grab', 0.41, (t, u) => { base(); pose(t, 2.2, 0.7, -0.3, 'rest', 'hold', 'grit', {}, { lean: 0.1 }); if (u > 0.5) holdPan(); else pan.at(2.7, 1.2, 0, 0.2); }, slide([4.6, 2.2, 4.6], [2.7, 1.1, 1], [3.4, 2.6, 5.2], [2.2, 1.8, 0.7], 38)],
 ['It is a', 0.47, t => { base(); pose(t, 2.2, 0.7, 0, 'hips', 'hold', 'smug'); holdPan(); }, still([2.4, 1.0, 5.2], [2.2, 1.9, 0.7], 40)],
 ['You creep closer', 0.52, (t, u) => { base(); const d = u * 0.7; pose(t, 3.2 - d, 1.4, -Math.PI / 2, 'rest', 'hold', 'nervous', { sweat: 1 }, { walk: d }); holdPan(); }, C.follow(me, [-1, 2.1, 5.6], { lookOffset: [0, 1.5, 0], fov: 38 })],
 ['The floor creaks', 0.57, t => { base(); pose(t, 2, 1.4, -0.8, 'rest', 'hold', 'shock', { look: -0.3 }); holdPan(); }, slide([-2.5, 0.8, 4.4], [-1.5, 0.3, 0], [2.2, 0.8, 4.6], [1.9, 0.6, 1], 36)],
 ['You kneel beside', 0.61, (t, u) => { base(); pose(t, 1.2, 1.2, -2.5, 'rest', 'hold', 'nervous', {}, { lean: mix(0, 0.5, u) }); me.root.position.y = -mix(0, 0.45, u); holdPan(); eyes.at(0, -0.4, 0, 0.42); }, still([4.4, 2.2, 3.4], [0.4, 1.1, 0.4], 38)],
 ['Two yellow eyes', 0.66, (t, u) => { base(); eyes.at(0, -0.3, 0, 0.42, 1 + cl(u) * 0.35); }, push([0, 0.6, 3], [0, 0.42, -0.3], 30, 0.2)],
 ['The eyes blink', 0.71, (t, u) => { base(); if (!(u > 0.5 && u < 0.75)) eyes.at(0, -0.3, 0, 0.42, 1.35); }, still([-0.9, 0.9, 2.8], [0, 0.45, -0.3], 30)],
 ['Out walks a', 0.75, (t, u) => { base(); cat.at(mix(0, 1.4, u / 1.5), mix(-0.4, 1.3, u / 1.5), 0.7, Math.abs(Math.sin(u * 9)) * 0.05); }, slide([-0.8, 1.3, 4.6], [0, 0.4, 0], [1.8, 1.3, 4.8], [1.4, 0.4, 1.2], 34)],
 ['It looks more', 0.8, (t, u) => { base(); cat.at(1.4, 1.3, Math.sin(u * 30) * 0.05, 0); }, push([2, 0.9, 3.6], [1.4, 0.4, 1.3], 30, 0.1, 0.07)],
 ['So you put', 0.84, (t, u) => { base(); cat.at(1.4, 1.3, -0.6, 0); const k = cl(u / 1.1); pose(t, 2.6, 1.2, -1.2, 'rest', 'hold', 'calm', {}, { lean: Math.sin(k * 1.57) * 0.55 }); const h = hand(); pan.at(h.x, h.z, 0, mix(h.y - 0.15, -0.55, k)); }, slide([2.8, 2.8, 5.8], [2.1, 1.6, 1.2], [2.8, 1.6, 5.4], [2.1, 0.7, 1.2], 38)],
 ['and the cat', 0.89, (t, u) => { base(); pose(t, 0.4, 0.2, 0, 'hold', 'hold', 'happy', {}, sit); const k = cl(u / 1.1); cat.at(mix(1.8, 0.45, k), mix(1.5, 0.7, k), -0.4, mix(0, 1.45, k) + Math.sin(k * Math.PI) * 0.8); }, still([1.6, 2.4, 5.4], [0.5, 1.7, 0.3], 40)],
 ['Then the empty', 0.94, (t, u) => { base(); cat.at(-0.9, -0.1, 0.3, 1.15); eyes.at(0.5, -0.3, 0, 0.42, cl(u / 0.8) * 1.4 + 0.01); }, slide([0.2, 2.4, 4.8], [-0.6, 1.5, -0.2], [0.6, 0.8, 3.8], [0.5, 0.45, -0.3], 34)]
];
const starts = S.map(s => L.at(s[0], s[1]));
L.film(S.map((s, i) => { const t0 = i ? starts[i] : 0; return { t: t0, set: room, act: t => s[2](t, t - t0), cams: [s[3]] }; }), { maxShot: 60 });
}
