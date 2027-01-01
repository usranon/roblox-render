// ==================== STYLE TEST (about 10 s): new houses, trees, shadows, low angles ====================
const L = LOOK.init();
const streetSet = L.town();

const hero = L.actor({ top: '#f03c46', bottom: '#3448a8', outfit: 'hoodie' });
const bestie = L.actor({ top: '#8c5ce0', bottom: '#2c2c48', outfit: 'cardigan', hair: 'pony', hairColor: '#3a2440', lashes: true });

const nearTree = L.tree(4), farTree = L.tree(9), pot = L.P.plant(), lampA = L.P.lamp(), lampB = L.P.lamp(), seatA = L.P.bench('#e89a50');
const fallers = Array.from({ length: 14 }, (_, i) => L.prop(g => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#93da70' : '#ffd23c' }));
  m.scale.set(1, 0.25, 0.65); g.add(m);
}));

const T2 = L.at('the sun', 0.22), T3 = L.at('the trees', 0.42), T4 = L.at('and your best', 0.63), T5 = L.at('already', 0.82);

function scenery(t) {
  nearTree.at(-4.3, -2.6); nearTree.sway(t);
  farTree.at(5.2, -3.0, 1.2, 0, 0.9); farTree.sway(t + 1);
  lampA.at(-1.9, -2.4); lampB.at(7.6, -2.4); seatA.at(2.6, -3.2);
}
function leafFall(t, cx, cz) {
  fallers.forEach((f, i) => {
    const h = 3.6 - ((t * 0.55 + hash(i) * 3.4) % 3.4);
    f.at(cx + (hash(i + 4) - 0.5) * 3 + Math.sin(t * 2 + i) * 0.25, cz + (hash(i + 8) - 0.5) * 1.2, t * 2 + i, h);
  });
}

// 1: low diagonal wide shot, you walk toward the camera
function leaving(t) {
  scenery(t); pot.at(3.6, 4.6);
  hero.walkTo(t, [-3.4, -0.6], [0.2, 1.4], -0.4, T2 + 0.6, 0.5);
  hero.face('calm', t, { look: 0.3 });
}
// 2: low angle, you stop and enjoy the sun
function sunny(t) {
  scenery(t);
  hero.put(0.2, 1.4, -0.15).stance().gesture(t, 'hips').face(t > T2 + 0.7 ? 'happy' : 'calm', t, { tilt: -0.08 });
}
// 3: under the tree, leaves drifting
function trees(t) {
  scenery(t); leafFall(t, -2.6, -0.8);
  hero.put(-2.4, -0.6, 0.35).stance().gesture(t, 'rest', 'think').face(t > T3 + 1 ? 'side' : 'think', t, { look: -0.6, turn: -0.15 });
}
// 4: your friend, seen past your shoulder
function spotted(t) {
  scenery(t);
  hero.put(-1.5, 2.0, 2.4).stance().gesture(t, 'rest').face('calm', t);
  bestie.put(1.3, -0.4, -0.65).stance().gesture(t, 'hips', 'wave').face('grin', t);
}
// 5: close on you, dry side-eye then a smile
function already(t) {
  scenery(t);
  hero.put(0.2, 1.4, 0.1).stance().gesture(t, 'rest').face(t > T5 + 0.9 ? 'smug' : 'side', t, { look: 0.8, turn: 0.12 });
}

const C = L.cam, blurred = (c, n) => Object.assign(c, { blur: n });
L.film([
  { t: 0, set: streetSet, act: leaving, cams: [C.at([4.6, 0.9, 8.2], [-1.0, 2.0, -0.6], 36)] },
  { t: T2, set: streetSet, act: sunny, cams: [C.at([-2.0, 0.7, 7.4], [0.4, 2.3, 0.4], 34)] },
  { t: T3, set: streetSet, act: trees, cams: [C.at([1.2, 1.1, 6.6], [-2.9, 2.3, -1.4], 36)] },
  { t: T4, set: streetSet, act: spotted, cams: [C.at([-2.6, 2.9, 8.2], [0.2, 1.9, 0], 33)] },
  { t: T5, set: streetSet, act: already, cams: [blurred(C.close(hero, { size: 2.6, yaw: 0.22 }), 5)] },
]);
