// ==================== SHOPPING STREET (about 15 s) ====================
const L = KIT(LOOK.init());
const coastSet = L.coast();
const S = coastSet.userData.shops, bakery = S['BAKERY'], flowers = S['FLOWERS'], ice = S['ICE CREAM'], surf = S['SURF SHOP'];

const hero = L.mc();
const walkers = L.crowd(2);
const board = L.surfboard();

const T2 = L.at('then the bakery', 0.17), T3 = L.at('the flower', 0.31), T4 = L.at('the ice', 0.46), T5 = L.at('and somehow', 0.61), T6 = L.at('you dont', 0.86);

// two people strolling behind you; q = seconds since the shot began, so they stay in frame
function people(q, cx) {
  walkers.forEach((p, i) => {
    const d = i ? -1 : 1, dist = (i ? 0.75 : 0.85) * q;
    p.put(cx + (i ? 0.2 : -2.5) + d * dist, i ? -13.0 : -13.4, d * Math.PI / 2).stance({ walk: dist + i }).gesture(q, 'rest', 'rest', dist + i).face('calm', q);
  });
}
// 1: setting out, cars driving past behind you
function setOut(t) {
  hero.walkTo(t, [-3.2, -2.4], [0.4, -2.4], -0.2, T2 + 0.3);
  hero.face('calm', t);
}
// 2-4: one shop at a time
const visit = (shop, from, mood) => t => {
  people(t - from, shop.x);
  hero.put(shop.x + 1.25, -12, -0.25).stance().gesture(t, 'rest', t > from + 0.9 ? 'think' : 'hips').face(t > from + 0.7 ? mood : 'calm', t, { look: -0.7, turn: -0.2 });
};
// 5: walking home with something you did not plan to buy
function carry(t) {
  people(t - T5, surf.x);
  const x0 = surf.x - 1.6, x1 = surf.x + 1.4;
  hero.walkTo(t, [x0, -11.8], [x1, -11.8], T5, T6 + 0.2);
  hero.face('happy', t);
  board.at(hero.root.position.x - 0.75, -12.3, 0, 0.3);
}
// 6: the payoff
function payoff(t) {
  hero.put(surf.x - 0.3, -11.8, 0.1).stance().gesture(t, 'rest', 'rest').face(t > T6 + 0.7 ? 'smug' : 'side', t, { look: 0.8 });
  board.at(surf.x + 0.65, -11.85, -0.1);
}

const C = L.cam;
const front = s => C.at([s.x - 0.4, 2.4, -8.4], [s.x + 0.15, 2.0, -13.6], 47);
L.film([
  { t: 0, set: coastSet, act: setOut, cams: [C.at([2.2, 2.3, 4.6], [-1.0, 1.6, -4.2], 40)] },
  { t: T2, set: coastSet, act: visit(bakery, T2, 'happy'), cams: [front(bakery)] },
  { t: T3, set: coastSet, act: visit(flowers, T3, 'smug'), cams: [front(flowers)] },
  { t: T4, set: coastSet, act: visit(ice, T4, 'happy'), cams: [front(ice)] },
  { t: T5, set: coastSet, act: carry, cams: [C.at([surf.x - 2.6, 2.3, -8.4], [surf.x + 0.1, 1.9, -13], 45)] },
  { t: T6, set: coastSet, act: payoff, cams: [C.at([surf.x + 0.1, 2.2, -8.4], [surf.x + 0.15, 2.35, -12], 42)] },
]);
