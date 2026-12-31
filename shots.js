// ==================== ENGINE TEST (about 30 s): walking, sitting, crowd, street ====================
const L = LOOK.init();
const blurred = (c, n = 8) => Object.assign(c, { blur: n });
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

// sets
const streetSet = L.street();
const cafe = L.room({ wall: ['#8ce0d0', '#4cbcc0'], floor: ['#d08850', '#c07844'] });

// cast
const hero = L.actor({ top: '#f03c46', bottom: '#3448a8', outfit: 'hoodie' });
const bestie = L.actor({ top: '#8c5ce0', bottom: '#2c2c48', outfit: 'cardigan', hair: 'pony', hairColor: '#3a2440', lashes: true });
const people = L.crowd(10);

// props
const coin = L.P.coin(), table = L.P.table('#e89a50', 2.4), heroChair = L.P.chair('#e8486c'), palChair = L.P.chair('#ffc83c');
const lamp = L.P.lamp(), lamp2 = L.P.lamp(), plant = L.P.plant();
const bread = Array.from({ length: 40 }, () => L.P.sandwich());
const napkins = Array.from({ length: 36 }, () => L.prop(g => { g.add(new THREE.Mesh(RB(0.34, 0.02, 0.34, 0.008), new THREE.MeshBasicMaterial({ color: '#ffffff' }))); }));
const pile = [];
for (const [x, z, h] of [[-0.95, 0.75, 4], [-0.55, 1.0, 3], [-0.18, 1.05, 1], [0.2, 1.05, 1], [0.58, 1.0, 3], [0.95, 0.75, 4]]) for (let i = 0; i < h; i++) pile.push([x, 1.02 + i * 0.2, z]);
for (const x of [-2.2, -1.75, 2.45, 2.9]) for (let i = 0; i < 6; i++) pile.push([x, i * 0.2, 0.5 + (i % 2) * 0.05]);

// timing
const T2 = L.at('you wished for', 0.16), T3 = L.at('by lunch', 0.25), T4 = L.at('your best friend', 0.42);
const T5 = L.at('outside the whole', 0.57), T6 = L.at('they were all', 0.71), T7 = L.at('you wished very', 0.83);

const outdoors = () => { lamp.at(-4.6, -1.8); lamp2.at(4.6, -1.8); };

function walkHome(t) {
  outdoors();
  hero.walkTo(t, [-5.5, 0.6], [0, 0.6], 0, T2 * 0.75, 0);
  if (t < T2 * 0.85) { coin.at(0.75, 1.1, t * 3, 0.25); hero.face(t > T2 * 0.5 ? 'shock' : 'calm', t, { look: t > T2 * 0.5 ? 0.8 : 0 }); }
  else { hero.gesture(t, 'hold'); coin.at(0, 1.3, 0, 1.55); hero.face('smug', t); }
}
function wish(t) {
  outdoors();
  hero.put(0, 0.6).stance().gesture(t, 'hold').face(t > T2 + 1 ? 'happy' : 'calm', t, { talk: t < T2 + 1 });
  coin.at(0, 1.3, t * 4, 1.55 + Math.sin(t * 5) * 0.05);
}
function seated(t, heroMood, palMood, count) {
  table.at(0, 0.75); heroChair.at(0, -0.02); plant.at(-3.6, -1.6);
  hero.put(0, 0).stance({ sit: true }).gesture(t, 'hold').face(heroMood, t);
  palChair.at(1.75, 0.55, -1.15);
  bestie.put(1.75, 0.55, -1.0).stance({ sit: true }).gesture(t, 'rest', 'fist').face(palMood, t, { look: -0.9 });
  pile.slice(0, count).forEach(([x, y, z], i) => bread[i].at(x, z, hash(i) * 0.5 - 0.25, y));
}
const lunch = t => seated(t, t < T3 + 1.6 ? 'calm' : 'nervous', 'calm', Math.ceil(seg(t, T3, T3 + 2) * pile.length));
function friend(t) {
  const toYou = t > (T4 + T5) / 2;
  seated(t, 'nervous', toYou ? 'bored' : 'side', pile.length);
  bestie.face(toYou ? 'bored' : 'side', t, { look: toYou ? -0.9 : -0.2, turn: toYou ? 0.1 : -0.15, tilt: toYou ? 0.1 : 0 });
  if (toYou) hero.gesture(t, 'shrug').face('grin', t);
}
const spots = people.map((_, i) => [-5.4 + i * 1.2, i % 2 ? -1.1 : 0.7]);
function sniff(t) {
  outdoors();
  people.forEach((p, i) => {
    const [x, z] = spots[i];
    p.put(x, z, -x * 0.05, i % 4 === 1 ? 0.85 : 1).stance().gesture(t, i % 3 === 0 ? 'think' : i % 3 === 1 ? 'rest' : 'hips').face(t > T5 + 1.2 + (i % 5) * 0.12 ? 'happy' : 'think', t, { tilt: Math.sin(t * 2 + i) * 0.08 });
  });
}
function march(t) {
  outdoors();
  people.forEach((p, i) => {
    const [x, z] = spots[i];
    p.walkTo(t, [x - 1.5, z - 1.4], [x * 0.8, z + 1.4], T6, T7 + 0.4, 0, i % 4 === 1 ? 0.85 : 1);
    p.face(i % 3 ? 'grin' : 'happy', t);
  });
}
function napkinRain(t) {
  seated(t, 'calm', 'bored', pile.length);
  const done = t > L.at('for napkins', 0.93);
  hero.gesture(t, done ? 'shrug' : 'hold').face(done ? 'grin' : 'think', t, { talk: !done });
  if (!done) coin.at(0, 0.62, t * 4, 1.3);
  else napkins.forEach((n, i) => { const q = t - L.at('for napkins', 0.93) - hash(i) * 0.5; if (q > 0) n.at(-3 + hash(i + 7) * 6, -0.4 + hash(i + 3) * 1.6, q * 3 + i, Math.max(0.02 + hash(i) * 0.05, 3.8 - q * 3.4)); });
}

const follow = () => cam([hero.root.position.x * 0.6 + 1.2, 2.4, 8.2], [hero.root.position.x * 0.8, 1.6, 0.4], 32);
const C = L.cam;
L.film([
  { t: 0, set: streetSet, act: walkHome, cams: [follow, C.group([hero], { yaw: 0.5, margin: 1.25 }), blurred(C.close(hero, { size: 2.4 }))] },
  { t: T2, set: streetSet, act: wish, cams: [blurred(C.close(hero, { size: 2.3, yaw: 0.25 })), C.close(hero, { size: 3.4 })] },
  { t: T3, set: cafe, act: lunch, cams: [C.at([0.3, 2.7, 8], [0.2, 1.4, 0], 32), blurred(C.close(hero, { size: 2.3 }), 7)] },
  { t: T4, set: cafe, act: friend, cams: [blurred(C.close(bestie, { size: 2.3, yaw: -0.45 })), C.group([hero, bestie], { margin: 1.3 }), blurred(C.close(hero, { size: 2.3 }))] },
  { t: T5, set: streetSet, act: sniff, cams: [C.group(people, { lift: 0.3 }), blurred(C.close(people[4], { size: 2.4 }))] },
  { t: T6, set: streetSet, act: march, cams: [C.at([0, 1.2, 10.5], [0, 1.7, 0], 36), C.at([7.5, 3.4, 8], [0, 1.3, 0], 34)] },
  { t: T7, set: cafe, act: napkinRain, cams: [blurred(C.close(hero, { size: 2.3 })), C.at([0, 2.8, 8.4], [0.1, 1.5, 0], 33)] },
]);
