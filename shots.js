// ==================== CITY + BEACH TEST (about 10 s) ====================
const L = LOOK.init();
const coastSet = L.coast();

const hero = L.mc();
const walkers = L.crowd(5);

// sunglasses for the last beat
const shades = new THREE.Group();
const dark = new THREE.MeshBasicMaterial({ color: '#1c1450' }), shine = new THREE.MeshBasicMaterial({ color: '#8fc0ff' });
for (const s of [-1, 1]) {
  const lens = new THREE.Mesh(RB(0.36, 0.22, 0.05, 0.024), dark); lens.position.set(s * 0.225, 0.02, 0.665); lens.rotation.y = s * 0.24; shades.add(lens);
  const glint = new THREE.Mesh(RB(0.09, 0.025, 0.012, 0.005), shine); glint.position.set(s * 0.225 - 0.07, 0.075, 0.7); glint.rotation.set(0, s * 0.24, 0.5); shades.add(glint);
}
const bridge = new THREE.Mesh(RB(0.14, 0.035, 0.035, 0.01), dark); bridge.position.set(0, 0.07, 0.68); shades.add(bridge);
shades.visible = false; hero.head.add(shades);

const T2 = L.at('the towers', 0.3), T3 = L.at('the sea', 0.48), T4 = L.at('and somehow', 0.66), T5 = L.at('look important', 0.84);

// other people on the promenade: [start x, z, direction]
const lanes = [[-10, -1.9, 1], [-1, -2.2, -1], [-11, 2.9, 1], [2.5, -2.6, -1], [-3.5, -2.4, -1]];
function people(t) {
  walkers.forEach((p, i) => {
    const [x, z, d] = lanes[i];
    p.put(x + d * t * 0.9, z, d * Math.PI / 2).stance({ walk: t * 6 + i }).face('calm', t);
  });
}
// 1: arriving, city on one side and sea on the other
function arrive(t) {
  shades.visible = false; people(t);
  hero.walkTo(t, [-2.4, 0.5], [1.4, 0.5], -0.3, T2 + 0.4);
  hero.face('happy', t, { look: 0.4 });
}
// 2: low angle, you look up at the towers
function towers(t) {
  shades.visible = false;
  hero.put(0, -0.4, 0.15).stance().gesture(t, 'rest', 'hips').face(t > T2 + 0.9 ? 'shock' : 'calm', t, { tilt: -0.16, look: 0.5 });
}
// 3: the sea behind you
function seaside(t) {
  shades.visible = false;
  hero.put(0.4, 2.6, Math.PI - 0.35).stance().gesture(t, 'hips').face('happy', t, { look: -0.5 });
}
// 4: walking like you belong here
function strut(t) {
  shades.visible = false; people(t + 3);
  hero.walkTo(t, [-1.6, 0.8], [1.2, 0.8], T4 - 0.2, T5 + 0.2);
  hero.face('smug', t);
}
// 5: sunglasses go on
function important(t) {
  shades.visible = t > T5 + 0.5;
  hero.put(0, 0.6, 0.1).stance().gesture(t, 'rest').face(t > T5 + 0.5 ? 'smug' : 'calm', t);
}

const C = L.cam, blurred = (c, n) => Object.assign(c, { blur: n });
L.film([
  { t: 0, set: coastSet, act: arrive, cams: [C.at([10.5, 2.2, 1.6], [0, 2.5, 0.6], 40)] },
  { t: T2, set: coastSet, act: towers, cams: [C.at([1.4, 0.7, 4.3], [-0.4, 3.0, -2], 52)] },
  { t: T3, set: coastSet, act: seaside, cams: [C.at([-1.8, 2.8, -3.2], [0.7, 1.7, 3.4], 40)] },
  { t: T4, set: coastSet, act: strut, cams: [C.at([6.8, 1.5, 4.2], [-0.4, 1.9, 0.2], 34)] },
  { t: T5, set: coastSet, act: important, cams: [blurred(C.close(hero, { size: 2.6, yaw: 0.2 }), 4)] },
]);
