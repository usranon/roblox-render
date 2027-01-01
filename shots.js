// ==================== OUTFIT TEST (about 10 s): baggy pants and sneakers ====================
const L = LOOK.init();
const streetSet = L.town();

const hero = L.mc();
const nearTree = L.tree(4), farTree = L.tree(9), pot = L.P.plant(), lampA = L.P.lamp(), seatA = L.P.bench('#e89a50');

const T2 = L.at('the sun', 0.22), T3 = L.at('the trees', 0.42), T4 = L.at('and your best', 0.63), T5 = L.at('already', 0.82);

function scenery(t) {
  nearTree.at(-5.4, -2.8); nearTree.sway(t);
  farTree.at(5.6, -3.0, 1.2, 0, 0.9); farTree.sway(t + 1);
  lampA.at(-3.4, -2.4);
}
// 1: full body, walking toward the camera
function arrive(t) {
  scenery(t);
  hero.walkTo(t, [-2.6, 0.2], [0.3, 1.5], -0.4, T2 + 0.6, 0.5);
  hero.face('calm', t);
}
// 2: close on the feet while walking
function steps(t) {
  scenery(t);
  hero.walkTo(t, [-0.9, 1.4], [1.0, 1.4], T2 - 0.2, T3 + 0.2);
  hero.face('calm', t);
}
// 3: standing, with the potted plant beside you
function stand(t) {
  scenery(t); pot.at(1.5, 1.2);
  hero.put(0, 1.4, 0.4).stance().gesture(t, 'rest', 'hips').face('smug', t);
}
// 4: sitting on the bench, to check the pants against the seat
function sit(t) {
  scenery(t); seatA.at(1.2, -2.82);
  hero.put(1.2, -2.8).stance({ sit: true }).gesture(t, 'rest', 'fist').face(t > T4 + 0.9 ? 'happy' : 'calm', t);
}
// 5: side view, walking
function leave(t) {
  scenery(t);
  hero.walkTo(t, [-1.5, 1.4], [1.7, 1.4], T5 - 0.2, T5 + 2.4);
  hero.face('smug', t);
}

const C = L.cam;
L.film([
  { t: 0, set: streetSet, act: arrive, cams: [C.at([2.4, 1.4, 9.4], [-0.6, 1.6, 0.9], 32)] },
  { t: T2, set: streetSet, act: steps, cams: [C.at([1.1, 0.75, 4.6], [0.1, 0.5, 1.4], 27)] },
  { t: T3, set: streetSet, act: stand, cams: [C.at([0.6, 1.4, 8.6], [0.3, 1.6, 1.4], 31)] },
  { t: T4, set: streetSet, act: sit, cams: [C.at([4.4, 1.9, 3.4], [1.1, 1.4, -2.6], 30)] },
  { t: T5, set: streetSet, act: leave, cams: [C.at([0.1, 1.3, 9.4], [0.1, 1.6, 1.4], 31)] },
]);
