const L = KIT(LOOK.init());

// @kit pottedPlant
// @doc const p = L.pottedPlant(potColor); p.at(x,z,ry,y,s): small desk plant in a pot, about 0.65 tall
L.pottedPlant = (pot = '#c4633f') => {
  const T = L.tools;
  return T.prop(g => {
    T.cyl(g, 0.17, 0.13, 0.26, pot, 0, 0.13, 0, 0.014);
    T.cyl(g, 0.19, 0.19, 0.05, pot, 0, 0.27, 0, 0.012);
    T.cyl(g, 0.018, 0.022, 0.24, '#3f6b3a', 0, 0.4, 0, 0.008);
    for (const [x, y, rz] of [[-0.11, 0.44, 0.5], [0.11, 0.5, -0.5], [0, 0.57, 0]]) {
      const m = T.ball(g, 0.1, '#4f9a58', x, y, 0, 0.012);
      if (m && m.scale) { m.scale.set(1, 0.55, 0.6); m.rotation.z = rz; }
    }
  }, 0);
};
// @end

const twSet = L.town();
{
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 256;
  const ctx = cv.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#3fa6ff');
  gr.addColorStop(0.55, '#9cd2ff');
  gr.addColorStop(1, '#ffe9c8');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 64, 256);
  const st = new THREE.CanvasTexture(cv);
  st.colorSpace = THREE.SRGBColorSpace;
  twSet.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20),
    new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide })));
}
const coSet = L.coast();
const brSet = L.bedroom();
const ktSet = L.kitchen();
const fl = coSet.userData.shops['FLOWERS'];

const hero = L.mc();
const neighbor = L.actor({ outfit: 'cardigan', top: '#5a6f62', bottom: '#2b3448',
  shoes: '#3b2e26', hair: 'bun', hairColor: '#3a2b28', glasses: true, lashes: true });

const tbl = L.P.table('#8c5838', 2.2);
const myPlant = L.pottedPlant();
const shopPlants = [L.pottedPlant('#4a6a8a'), L.pottedPlant('#d0a04a')];
const many = Array.from({ length: 8 }, (_, i) =>
  L.pottedPlant(['#c4633f', '#4a6a8a', '#d0a04a', '#7a5a86'][i % 4]));
const blanket = L.tools.prop(g => {
  L.tools.cyl(g, 0.2, 0.17, 0.17, '#7d93c9', 0, 0.12, 0, 0.012);
  L.tools.cyl(g, 0.205, 0.2, 0.035, '#f1e6d2', 0, 0.215, 0, 0.006);
}, 0);
const newLeaf = L.tools.prop(g => {
  const m = L.tools.ball(g, 0.075, '#a6e35c', 0.06, 0.04, 0, 0.01);
  if (m && m.scale) { m.scale.set(1, 0.55, 0.6); m.rotation.z = 0.6; }
}, 0);

const holdPot = () => hero.holdProp(myPlant, 'right',
  { x: 0, y: -0.12, z: 0.12, s: 0.9, upright: true });
const blurred = (c, b) => { c.blur = b; return c; };
const close = (a, size, yaw, b = 11) => blurred(L.cam.close(a, { size, yaw, rise: 0.03 }), b);
const potCam = (x, z, y, b = 11) =>
  blurred(L.cam.at([x + 0.6, y + 0.8, z + 2.4], [x, y + 0.32, z], 34), b);
const onTable = () => { tbl.at(0, 0, 0); myPlant.at(0.15, 0.1, 0, 1.02); };
const stall = () => {
  tbl.at(fl.x, -12.55, 0);
  myPlant.at(fl.x, -12.45, 0, 1.02, 0.75);
  shopPlants[0].at(fl.x - 0.65, -12.55, 0, 1.02, 1.2);
  shopPlants[1].at(fl.x + 0.65, -12.55, 0, 1.02, 1.35);
};

const tShop = L.at('At the flower', 0.11);
const tPick = L.at('you pick', 0.16);
const tCarry = L.at('carry it home', 0.26);
const tWindow = L.at('best window', 0.34);
const tLunch = L.at('By lunch', 0.42);
const tNap = L.at('nap schedule', 0.52);
const tMorning = L.at('next morning', 0.59);
const tLeaf = L.at('new leaf', 0.66);
const tCall = L.at('neighbor over', 0.73);
const tForty = L.at('forty plants', 0.81);
const tNot = L.at('not impressed', 0.88);
const tAre = L.at('absolutely are', 0.94);

L.film([
  { t: 0, set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      hero.put(-0.4, -0.78, 0.35);
      hero.stance({});
      hero.gesture(t, 'hips', 'think');
      hero.face('think', t, { look: 0.25 });
    },
    cams: [L.cam.at([2.5, 1.88, 3.1], [0, 1.45, -0.2], 42)] },
  { t: tShop, set: coSet,
    act(t) {
      stall();
      hero.put(fl.x - 1.65, -12.1, 0.6);
      hero.stance({});
      hero.gesture(t, 'rest', 'think');
      hero.face('think', t, { look: 0.35 });
    },
    cams: [L.cam.at([fl.x + 0.4, 2.05, -9.2], [fl.x - 0.5, 1.55, -12.4], 50)] },
  { t: tPick, set: coSet,
    act(t) {
      stall();
      hero.put(fl.x - 0.25, -13.2, 0);
      hero.stance({ lean: 0.06 });
      hero.gesture(t, 'rest', 'hold');
      hero.face('happy', t, { look: 0.2, tilt: 0.08 });
      // the smallest pot leaves the table and rises into his hand
      const u = Math.min(1, Math.max(0, (t - tPick - 0.5) / 0.9));
      const k = u * u * (3 - 2 * u);
      hero.root.updateMatrixWorld(true);
      const end = hero.hands.right.localToWorld(new THREE.Vector3(0, 0.09, 0));
      end.y -= 0.12; end.z += 0.12;
      myPlant.position.lerpVectors(new THREE.Vector3(fl.x, 1.02, -12.5), end, k);
    },
    cams: [L.cam.at([fl.x + 1.0, 2.35, -9.4], [fl.x - 0.1, 1.85, -12.8], 44)] },
  { t: tCarry, set: twSet,
    act(t) {
      hero.walkTo(t, [-1.4, -3.4], [0.9, -3.4], tCarry, tWindow, 1.35);
      hero.gesture(t, 'rest', 'hold');
      holdPot();
      hero.face('happy', t, { look: 0.15, tilt: 0.06 });
    },
    cams: [L.cam.at([2.0, 1.7, 1.4], [0, 1.5, -3.4], 44)] },
  { t: tWindow, set: ktSet,
    act(t) {
      onTable();
      hero.put(-0.75, -0.78, 0.6);
      hero.stance({ lean: 0.14 });
      hero.gesture(t, 'rest', 'point');
      hero.face('happy', t, { look: 0.35 });
    },
    cams: [L.cam.at([-2.3, 2.5, 3.4], [-0.25, 1.75, -0.3], 44)] },
  { t: tLunch, set: ktSet,
    act(t) {
      onTable();
      blanket.at(0.15, 0.1, 0, 1.02);
    },
    cams: [potCam(0.15, 0.1, 1.02)] },
  { t: tNap, set: ktSet,
    act(t) {
      onTable();
      blanket.at(0.15, 0.1, 0, 1.02);
      hero.put(-0.55, -0.78, 0.4);
      hero.stance({ lean: 0.1 });
      hero.gesture(t, 'hips', 'hips');
      hero.face('calm', t, { look: 0.35, tilt: 0.1 });
    },
    cams: [close(hero, 1.85, -0.3)] },
  { t: tMorning, set: brSet,
    act(t) {
      tbl.at(0, 1.42, 0);
      myPlant.at(0, 1.42, 0, 1.02);
      hero.put(-1.5, 0.55, 0.9);
      hero.stance({});
      hero.gesture(t, 'rest', 'rest');
      hero.face('sleepy', t, { look: 0.3 });
    },
    cams: [L.cam.at([2.7, 2.6, 4.4], [-0.4, 1.55, 0.6], 44)] },
  { t: tLeaf, set: brSet,
    act(t) {
      tbl.at(0, 1.42, 0);
      myPlant.at(0, 1.42, 0, 1.02);
      const k = Math.min(1, Math.max(0.01, (t - tLeaf) / 0.5));
      newLeaf.at(0.03, 1.5, 0, 1.6, k);
    },
    cams: [potCam(0, 1.42, 1.02, 12)] },
  { t: tCall, set: twSet,
    act(t) {
      hero.put(-0.95, -3.5, 0.5);
      hero.stance({});
      hero.gesture(t, 'rest', 'hold');
      holdPot();
      hero.face('grin', t, { look: 0.25 });
      neighbor.put(1.15, -3.7, -0.65);
      neighbor.stance({});
      neighbor.gesture(t, 'rest', 'rest');
      neighbor.face('calm', t, { look: -0.35 });
    },
    cams: [L.cam.at([2.1, 1.72, 1.65], [0, 1.5, -3.55], 44)] },
  { t: tForty, set: twSet,
    act(t) {
      neighbor.put(0.9, -3.9, -0.15);
      neighbor.stance({});
      neighbor.gesture(t, 'hips', 'hips');
      neighbor.face('smug', t, { tilt: -0.06 });
      many.forEach((p, i) => p.at(-0.5 + (i % 4) * 0.9, i < 4 ? -3.1 : -2.5, i, 0, 1.1));
    },
    cams: [L.cam.at([-0.8, 2.6, 1.6], [0.9, 1.1, -3.4], 44)] },
  { t: tNot, set: twSet,
    act(t) {
      neighbor.put(0.9, -3.9, -0.4);
      neighbor.stance({});
      neighbor.gesture(t, 'cross', 'cross');
      neighbor.face('side', t, { look: -0.4, tilt: -0.05 });
    },
    cams: [close(neighbor, 1.9, -0.2, 12)] },
  { t: tAre, set: twSet,
    act(t) {
      hero.put(-0.95, -3.5, 0.3);
      hero.stance({});
      hero.gesture(t, 'rest', 'hold');
      holdPot();
      hero.face('happy', t, { tilt: 0.08, blush: true });
    },
    cams: [close(hero, 1.9, 0.2, 12)] }
], { maxShot: 60 });
