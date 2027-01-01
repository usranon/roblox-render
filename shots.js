const L = KIT(LOOK.init());

// @kit phone
// @doc L.phone(): sleek dark smartphone with glowing screen for hand props; use with .holdProp(...) or .at(x,z,ry,y,s)
L.phone = () => {
  const T = L.tools;
  return T.prop(p => {
    T.box(p, 0.16, 0.28, 0.025, '#252438', 0, 0.14, 0, 0.01, 0.02);
    T.box(p, 0.132, 0.24, 0.008, '#7cc0ff', 0, 0.14, 0.014, 0, 0.012);
    T.box(p, 0.04, 0.012, 0.006, '#252438', 0, 0.24, 0.018, 0, 0.004);
  }, 0);
};
// @end

// @kit paperBag
// @doc L.paperBag(): kraft bakery/grocery bag with baguette and orange peeking out; use .at(x,z,ry,y,s) or holdProp with upright:true
L.paperBag = () => {
  const T = L.tools;
  return T.prop(p => {
    T.box(p, 0.34, 0.44, 0.22, '#c89660', 0, 0.22, 0, 0.016, 0.03);
    T.box(p, 0.35, 0.08, 0.23, '#b5824d', 0, 0.42, 0, 0.012, 0.015);
    const loaf = T.cyl(p, 0.055, 0.055, 0.42, '#d99342', -0.08, 0.52, -0.01, 0.012);
    if (loaf && loaf.rotation) loaf.rotation.z = 0.24;
    T.ball(p, 0.075, '#f08224', 0.09, 0.48, 0.02, 0.01);
  }, 0.5);
};
// @end

// @kit umbrella
// @doc L.umbrella(color, open): adult umbrella closed or open; use .at(x,z,ry,y,s) or holdProp
L.umbrella = (color = '#2b4c6f', open = false) => {
  const T = L.tools;
  return T.prop(p => {
    T.cyl(p, 0.022, 0.022, 0.95, '#3b3248', 0, 0.48, 0, 0.008);
    const hook = T.torus(p, 0.06, 0.02, '#6c422c', -0.06, 0.04, 0, 0.008);
    if (hook && hook.rotation) hook.rotation.z = Math.PI * 0.5;
    if (open) {
      T.cyl(p, 0.04, 0.78, 0.34, color, 0, 0.96, 0, 0.018);
      T.cyl(p, 0.02, 0.028, 0.14, '#3b3248', 0, 1.18, 0, 0.008);
    } else {
      T.cyl(p, 0.022, 0.085, 0.7, color, 0, 0.62, 0, 0.014);
    }
  }, open ? 1.4 : 0);
};
// @end

// Sets
const brSet = L.bedroom();
const ktSet = L.kitchen();
const twSet = L.town();
const ctSet = L.coast();
const pkSet = L.sunsetPark();
const prSet = L.porch();

// Coast shop x coordinates (props near z -12.55, cameras at z -9.2..-9.6 aiming -z)
const bkX = (ctSet.userData && ctSet.userData.shops && ctSet.userData.shops['BAKERY'] && ctSet.userData.shops['BAKERY'].x) || -8;
const flX = (ctSet.userData && ctSet.userData.shops && ctSet.userData.shops['FLOWERS'] && ctSet.userData.shops['FLOWERS'].x) || -3;
const cfX = (ctSet.userData && ctSet.userData.shops && ctSet.userData.shops['CAFE'] && ctSet.userData.shops['CAFE'].x) || 12;

// Actors (cohesive adult palettes)
const hero = L.mc();
const nora = L.actor({
  outfit: 'cardigan',
  top: '#5f765c',
  bottom: '#2b344a',
  shoes: '#47332a',
  hair: 'long',
  hairColor: '#4c3024',
  lashes: true
});
const baker = L.actor({
  outfit: 'apron',
  top: '#eee8dc',
  bottom: '#373e52',
  shoes: '#2d2825',
  hair: 'bun',
  hairColor: '#3a2b25',
  accent: '#a45a3d',
  lashes: true
});
const mgr = L.actor({
  outfit: 'suit',
  top: '#2e3346',
  bottom: '#1f2332',
  shoes: '#1a1a22',
  hair: 'bun',
  hairColor: '#2a2224',
  glasses: true,
  lashes: true,
  tie: '#8c3b4c'
});
const suitGuy = L.actor({
  outfit: 'suit',
  top: '#283850',
  bottom: '#1f2638',
  shoes: '#1b1b22',
  hair: 'short',
  hairColor: '#2d2624',
  tie: '#9d3d35'
});
const nbA = L.actor({
  outfit: 'tee',
  top: '#4c6f9c',
  bottom: '#2c3448',
  shoes: '#303444',
  hair: 'short',
  hairColor: '#563c2c'
});
const nbB = L.actor({
  outfit: 'dress',
  top: '#8c4c5c',
  bottom: '#2c3044',
  shoes: '#2c2828',
  hair: 'pony',
  hairColor: '#32262c',
  lashes: true
});

// Props
const phoneProp = L.phone();
const mugProp = L.P.cup('#f4efe6');
const mugProp2 = L.P.cup('#3a4860');
const bagProp = L.paperBag();
const bagProp2 = L.paperBag();
const umbClosed = L.umbrella('#2e4c6b', false);
const tbl = L.P.table('#8c5838', 2.4);
const chA = L.P.chair('#3c4a64');
const chB = L.P.chair('#3c4a64');
const pkBench = L.P.bench('#8a5838');
const kitty = L.cat('#d98a4a');
const passCar = L.car('#d93b44');

// Camera helpers (proper headroom + real CSS-px bokeh blur 10..13)
const camClose = (actorObj, size, yaw, blur = 11, rise = 0.03) => {
  const c = L.cam.close(actorObj, { size, yaw, rise });
  c.blur = blur;
  return c;
};
const camPair = (a, b, yaw, margin = 1.28, blur = 9) => {
  const c = L.cam.group([a, b], { yaw, margin, lift: 0.08 });
  c.blur = blur;
  return c;
};

// Beat timestamps
const t01 = L.at('thumb slips', 0.025);
const t02 = L.at('Except it hasnt', 0.045);
const t03 = L.at('blink back to now', 0.075);
const t04 = L.at('blame bad sleep', 0.10);
const t05 = L.at('white mug', 0.125);
const t06 = L.at('elbow clips', 0.148);
const t07 = L.at('two inches inward', 0.172);
const t08 = L.at('piece of toast', 0.195);
const t09 = L.at('judgmental look', 0.228);
const t10 = L.at('By noon', 0.255);
const t11 = L.at('red sedan', 0.285);
const t12 = L.at('tree trunk', 0.312);
const t13 = L.at('Down by the bakery', 0.34);
const t14 = L.at('action movie', 0.372);
const t15 = L.at('flower stand', 0.398);
const t16 = L.at('Outside the cafe', 0.426);
const t17 = L.at('Friday afternoon', 0.455);
const t18 = L.at('get ambitious', 0.485);
const t19 = L.at('croissants', 0.512);
const t20 = L.at('big test', 0.545);
const t21 = L.at('biggest weakness', 0.578);
const t22 = L.at('unstoppable', 0.606);
const t23 = L.at('curveball question', 0.63);
const t24 = L.at('Dead silence', 0.658);
const t25 = L.at('callback', 0.688);
const t26 = L.at('street lamp click', 0.718);
const t27 = L.at('steals the punchlines', 0.748);
const t28 = L.at('couples walk past', 0.778);
const t29 = L.at('behind glass', 0.805);
const t30 = L.at('next morning', 0.825);
const t31 = L.at('Her name is Nora', 0.852);
const t32 = L.at('orange escapes', 0.882);
const t33 = L.at('next door at the cafe', 0.905);
const t34 = L.at('outside your porch', 0.928);
const t35 = L.at('push the preview', 0.955);
const t36 = L.at('smile breaks wide', 0.978);

L.film([
  // 1. Bedroom sunrise — waking up half asleep
  {
    t: 0,
    set: brSet,
    act(t) {
      hero.put(0, -0.4, 0.22);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.1 });
      hero.gesture(t, 'rest', 'hold');
      hero.holdProp(phoneProp, 'right', { x: 0, y: 0.08, z: 0.07, rx: -0.5, s: 0.95 });
      hero.face('sleepy', t, { look: 0.15, tilt: 0.08 });
    },
    cams: [
      L.cam.at([3.25, 1.82, 3.25], [0, 1.28, -0.4], 40),
      camClose(hero, 1.92, -0.34, 12)
    ]
  },
  // 2. Thumb slips — shock preview
  {
    t: t01,
    set: brSet,
    act(t) {
      hero.put(0, -0.4, 0.18);
      hero.stance({ sit: 1, seat: 0.6, lean: -0.06 });
      hero.gesture(t, 'startle', 'startle');
      hero.face('shock', t, { look: 0.1, tilt: -0.08, sweat: true });
    },
    cams: [
      camClose(hero, 1.85, 0.3, 13),
      L.cam.at([-2.9, 0.85, 2.9], [0, 1.38, -0.4], 44)
    ]
  },
  // 3. 10-second vision flash
  {
    t: t02,
    set: brSet,
    act(t) {
      hero.put(0, -0.4, -0.1);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.04 });
      hero.gesture(t, 'rest', 'think');
      hero.face('grit', t, { look: -0.3, tilt: 0.06, sweat: true });
    },
    cams: [
      camClose(hero, 1.88, -0.4, 13),
      L.cam.at([2.6, 2.45, 2.8], [0, 1.28, -0.4], 42)
    ]
  },
  // 4. Blink back & smooth catch
  {
    t: t03,
    set: brSet,
    act(t) {
      hero.put(0, -0.4, 0.22);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.04 });
      hero.gesture(t, 'hold', 'rest');
      hero.holdProp(phoneProp, 'left', { x: 0, y: 0.1, z: 0.07, rx: -0.4, s: 0.95 });
      hero.face('smug', t, { look: -0.25, tilt: 0.08 });
    },
    cams: [
      L.cam.at([-2.85, 1.68, 3.0], [0, 1.3, -0.4], 40),
      camClose(hero, 1.9, 0.32, 11)
    ]
  },
  // 5. Blame bad sleep
  {
    t: t04,
    set: brSet,
    act(t) {
      hero.put(0.15, -0.35, 0.15);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.06 });
      hero.gesture(t, 'shrug', 'shrug');
      hero.face('bored', t, { look: 0.2, tilt: 0.1 });
    },
    cams: [
      L.cam.at([2.95, 2.35, 3.05], [0.05, 1.3, -0.4], 42),
      camClose(hero, 1.95, -0.28, 11)
    ]
  },
  // 6. Kitchen — setting mug on table edge
  {
    t: t05,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      chA.at(-0.65, -0.78, 0.1);
      hero.put(0, -0.68, 0.15);
      hero.stance({ lean: 0.06 });
      hero.gesture(t, 'rest', 'hold');
      hero.holdProp(mugProp, 'right', { x: 0.05, y: -0.1, z: 0.02, upright: true, s: 0.88 });
      hero.face('calm', t, { look: 0.2 });
    },
    cams: [
      L.cam.at([3.2, 2.05, 3.6], [0, 1.48, -0.4], 42),
      camClose(hero, 1.95, -0.35, 11)
    ]
  },
  // 7. Vision — mug arcs cleanly across floor
  {
    t: t06,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      chA.at(-0.65, -0.78, 0.1);
      hero.put(0, -0.68, -0.12);
      hero.stance({ lean: -0.05 });
      hero.gesture(t, 'startle', 'reach');
      mugProp.at(1.15, 0.72, 1.2, 0.12, 0.88);
      hero.face('shock', t, { look: 0.35, sweat: true });
    },
    cams: [
      L.cam.at([-2.9, 1.15, 3.4], [0.35, 1.28, 0], 46),
      camClose(hero, 1.88, 0.35, 12)
    ]
  },
  // 8. Slide mug inward — smug empty air
  {
    t: t07,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      chA.at(-0.65, -0.78, 0.1);
      hero.put(0, -0.68, 0.12);
      hero.stance({ lean: 0.04 });
      hero.gesture(t, 'hips', 'rest');
      mugProp.at(-0.1, 0.05, 0.2, 1.02, 0.88);
      hero.face('smug', t, { look: -0.2, tilt: 0.06 });
    },
    cams: [
      L.cam.at([2.85, 1.95, 3.55], [0, 1.48, -0.3], 42),
      camClose(hero, 1.9, -0.25, 11)
    ]
  },
  // 9. Testing toast / keys
  {
    t: t08,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      chA.at(-0.65, -0.78, 0.1);
      hero.put(0.15, -0.68, -0.15);
      hero.gesture(t, 'think', 'reach');
      mugProp.at(-0.25, 0.08, 0.2, 1.02, 0.88);
      hero.face('think', t, { look: 0.25, tilt: -0.06 });
    },
    cams: [
      L.cam.at([-3.1, 2.35, 3.3], [0, 1.45, -0.2], 42),
      camClose(hero, 1.92, 0.28, 12)
    ]
  },
  // 10. Headache & judgmental cat
  {
    t: t09,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      chA.at(-0.78, -0.78, 0.2);
      hero.put(-0.08, -0.68, 0.22);
      hero.gesture(t, 'rest', 'think');
      mugProp.at(-0.3, 0.08, 0.2, 1.02, 0.88);
      kitty.at(0.75, 0.05, -0.45, 1.02);
      kitty.tip(0);
      hero.face('grit', t, { look: 0.35, sweat: true });
    },
    cams: [
      L.cam.at([2.85, 1.85, 3.15], [0.25, 1.38, -0.2], 42),
      camClose(hero, 1.9, 0.2, 12)
    ]
  },
  // 11. Town walk — testing the rules
  {
    t: t10,
    set: twSet,
    act(t) {
      hero.walkTo(t, [-3.6, -3.5], [1.4, -3.5], t10, t11, 1.5);
      hero.face('smug', t, { look: 0.2 });
    },
    cams: [
      L.cam.at([3.2, 1.78, 1.8], [-0.4, 1.58, -3.5], 44),
      L.cam.at([-2.2, 1.35, 0.9], [0, 1.55, -3.5], 42)
    ]
  },
  // 12. Red sedan hits puddle
  {
    t: t11,
    set: twSet,
    act(t) {
      hero.put(0.2, -3.4, 0.25);
      hero.gesture(t, 'startle', 'startle');
      hero.face('shock', t, { look: -0.4, sweat: true });
      const d = (t - t11) * 4.5;
      passCar.at(-5.5 + d, 0.2, 1.57);
      passCar.drive(d);
    },
    cams: [
      L.cam.at([3.4, 1.15, 2.2], [-0.4, 1.25, -2.2], 46),
      camClose(hero, 1.9, -0.35, 12)
    ]
  },
  // 13. Dodges behind tree trunk cleanly
  {
    t: t12,
    set: twSet,
    act(t) {
      hero.put(-2.3, -4.4, 0.2);
      hero.stance({ lean: 0.12 });
      hero.gesture(t, 'hips', 'rest');
      hero.face('smug', t, { look: 0.35, tilt: 0.08 });
      const d = (t - t12) * 5.0;
      passCar.at(-1.0 + d, 0.2, 1.57);
      passCar.drive(d);
    },
    cams: [
      L.cam.at([2.4, 1.65, 1.5], [-2.0, 1.52, -4.2], 42),
      camClose(hero, 1.92, 0.32, 11)
    ]
  },
  // 14. Outside BAKERY — catching falling bag
  {
    t: t13,
    set: ctSet,
    act(t) {
      baker.put(bkX - 1.3, -12.85, 0.72);
      baker.gesture(t, 'startle', 'reach');
      baker.face('shock', t, { look: 0.3, sweat: true });
      hero.put(bkX + 0.15, -12.25, -0.42);
      hero.gesture(t, 'rest', 'hold');
      hero.holdProp(bagProp, 'right', { x: 0.06, y: -0.18, z: 0.04, upright: true, s: 0.92 });
      hero.face('calm', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([bkX + 2.8, 1.65, -9.25], [bkX - 0.55, 1.55, -12.6], 48),
      camPair(baker, hero, 0.18, 1.25, 10)
    ]
  },
  // 15. Baker stunned — action movie nod
  {
    t: t14,
    set: ctSet,
    act(t) {
      baker.put(bkX - 1.25, -12.75, 0.65);
      baker.gesture(t, 'hold', 'rest');
      baker.holdProp(bagProp, 'left', { x: -0.04, y: -0.16, z: 0.04, upright: true, s: 0.92 });
      baker.face('shock', t, { look: 0.3 });
      hero.put(bkX + 0.6, -12.2, 0.2);
      hero.gesture(t, 'rest', 'wave');
      hero.face('smug', t, { look: -0.25, tilt: 0.08 });
    },
    cams: [
      camClose(baker, 1.95, 0.32, 11),
      camClose(hero, 1.9, -0.28, 12)
    ]
  },
  // 16. Outside FLOWERS — steadying tilting pot
  {
    t: t15,
    set: ctSet,
    act(t) {
      hero.put(flX, -12.35, -0.2);
      hero.gesture(t, 'reach', 'hips');
      hero.face('calm', t, { look: -0.2, tilt: 0.04 });
      nbB.put(flX + 2.15, -12.8, -0.85);
      nbB.gesture(t, 'cross', 'rest');
      nbB.face('shock', t, { look: -0.35 });
    },
    cams: [
      L.cam.at([flX - 2.6, 1.65, -9.3], [flX + 0.4, 1.55, -12.5], 48),
      camClose(hero, 1.9, 0.32, 12)
    ]
  },
  // 17. Outside CAFE — catches suit guy's phone
  {
    t: t16,
    set: ctSet,
    act(t) {
      suitGuy.put(cfX - 1.1, -12.7, 0.55);
      suitGuy.gesture(t, 'startle', 'hips');
      suitGuy.face('shock', t, { look: 0.3, sweat: true });
      hero.put(cfX + 0.45, -12.2, -0.5);
      hero.gesture(t, 'hold', 'rest');
      hero.holdProp(phoneProp, 'left', { x: 0, y: 0.1, z: 0.06, rx: -0.3, s: 0.95 });
      hero.face('smug', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([cfX + 2.9, 1.68, -9.25], [cfX - 0.35, 1.58, -12.5], 48),
      camClose(suitGuy, 1.95, 0.3, 11)
    ]
  },
  // 18. Neighborhood monk — shaking inside pockets
  {
    t: t17,
    set: twSet,
    act(t) {
      hero.put(0, -3.4, 0.1);
      hero.gesture(t, 'rest', 'rest');
      hero.face('nervous', t, { look: 0.25, sweat: true });
      nbA.put(-2.35, -3.9, 0.85);
      nbA.gesture(t, 'wave', 'rest');
      nbA.face('happy', t, { look: 0.25 });
      nbB.put(2.25, -4.0, -0.8);
      nbB.gesture(t, 'point', 'rest');
      nbB.face('grin', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([2.8, 1.72, 1.6], [0, 1.56, -3.5], 42),
      camClose(hero, 1.88, -0.3, 12)
    ]
  },
  // 19. Getting ambitious — rigged arcade game
  {
    t: t18,
    set: twSet,
    act(t) {
      hero.walkTo(t, [-1.5, -3.4], [2.4, -3.4], t18, t19, 1.4);
      hero.face('grin', t, { look: 0.15, tilt: 0.06 });
    },
    cams: [
      L.cam.at([-2.9, 1.25, 1.2], [0.4, 1.55, -3.4], 44),
      camClose(hero, 1.9, 0.35, 11)
    ]
  },
  // 20. Free croissants outside CAFE
  {
    t: t19,
    set: ctSet,
    act(t) {
      hero.put(cfX - 0.85, -12.35, 0.6);
      hero.gesture(t, 'rest', 'point');
      hero.face('smug', t, { look: 0.25 });
      nbA.put(cfX + 0.95, -12.45, -0.65);
      nbA.gesture(t, 'fist', 'rest');
      nbA.face('angry', t, { look: -0.3, sweat: true });
    },
    cams: [
      L.cam.at([cfX - 2.9, 1.68, -9.25], [cfX + 0.1, 1.56, -12.4], 48),
      camPair(hero, nbA, 0.12, 1.25, 10)
    ]
  },
  // 21. Big test — seated interview outside CAFE
  {
    t: t20,
    set: ctSet,
    act(t) {
      tbl.at(cfX, -12.25, 0, 0, 0.9);
      chA.at(cfX - 0.72, -12.25, 1.57);
      chB.at(cfX + 0.72, -12.25, -1.57);
      hero.put(cfX - 0.72, -12.25, 1.35);
      hero.stance({ sit: 1, seat: 0.56, lean: 0.06 });
      hero.gesture(t, 'rest', 'talk');
      hero.face('calm', t, { look: 0.25 });
      mgr.put(cfX + 0.72, -12.25, -1.35);
      mgr.stance({ sit: 1, seat: 0.56, lean: 0.05 });
      mgr.gesture(t, 'rest', 'hold');
      mgr.face('bored', t, { look: -0.25 });
      mugProp.at(cfX - 0.22, -12.25, 0, 0.92, 0.75);
      mugProp2.at(cfX + 0.22, -12.25, 0, 0.92, 0.75);
    },
    cams: [
      L.cam.at([cfX, 1.55, -9.25], [cfX, 1.32, -12.25], 44),
      camClose(mgr, 1.92, -0.35, 11)
    ]
  },
  // 22. Biggest weakness question nailed
  {
    t: t21,
    set: ctSet,
    act(t) {
      tbl.at(cfX, -12.25, 0, 0, 0.9);
      chA.at(cfX - 0.72, -12.25, 1.57);
      chB.at(cfX + 0.72, -12.25, -1.57);
      hero.put(cfX - 0.72, -12.25, 1.35);
      hero.stance({ sit: 1, seat: 0.56, lean: 0.05 });
      hero.gesture(t, 'talk', 'talk');
      hero.face('smug', t, { look: 0.25, talk: true });
      mgr.put(cfX + 0.72, -12.25, -1.35);
      mgr.stance({ sit: 1, seat: 0.56 });
      mgr.gesture(t, 'think', 'rest');
      mgr.face('calm', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([cfX - 2.35, 1.58, -9.4], [cfX + 0.1, 1.34, -12.25], 42),
      camClose(hero, 1.88, 0.35, 12)
    ]
  },
  // 23. Unstoppable confidence
  {
    t: t22,
    set: ctSet,
    act(t) {
      tbl.at(cfX, -12.25, 0, 0, 0.9);
      chA.at(cfX - 0.72, -12.25, 1.57);
      chB.at(cfX + 0.72, -12.25, -1.57);
      hero.put(cfX - 0.72, -12.25, 1.35);
      hero.stance({ sit: 1, seat: 0.56, lean: -0.04 });
      hero.gesture(t, 'cross', 'cross');
      hero.face('grin', t, { look: 0.15, tilt: 0.06 });
      mgr.put(cfX + 0.72, -12.25, -1.35);
      mgr.stance({ sit: 1, seat: 0.56 });
      mgr.face('happy', t, { look: -0.25 });
    },
    cams: [
      camClose(hero, 1.86, 0.28, 12),
      L.cam.at([cfX + 2.45, 1.62, -9.35], [cfX - 0.15, 1.32, -12.25], 42)
    ]
  },
  // 24. Curveball — jumps in too early
  {
    t: t23,
    set: ctSet,
    act(t) {
      tbl.at(cfX, -12.25, 0, 0, 0.9);
      chA.at(cfX - 0.72, -12.25, 1.57);
      chB.at(cfX + 0.72, -12.25, -1.57);
      hero.put(cfX - 0.72, -12.25, 1.35);
      hero.stance({ sit: 1, seat: 0.56, lean: 0.1 });
      hero.gesture(t, 'point', 'talk');
      hero.face('grin', t, { look: 0.25, talk: true });
      mgr.put(cfX + 0.72, -12.25, -1.35);
      mgr.stance({ sit: 1, seat: 0.56, lean: 0.06 });
      mgr.gesture(t, 'hold', 'rest');
      mgr.face('shock', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([cfX + 2.35, 1.58, -9.4], [cfX - 0.1, 1.34, -12.25], 42),
      camClose(mgr, 1.88, -0.3, 12)
    ]
  },
  // 25. Dead silence & sweat drop
  {
    t: t24,
    set: ctSet,
    act(t) {
      tbl.at(cfX, -12.25, 0, 0, 0.9);
      chA.at(cfX - 0.72, -12.25, 1.57);
      chB.at(cfX + 0.72, -12.25, -1.57);
      hero.put(cfX - 0.72, -12.25, 1.35);
      hero.stance({ sit: 1, seat: 0.56, lean: 0.02 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('nervous', t, { look: -0.3, sweat: true });
      mgr.put(cfX + 0.72, -12.25, -1.35);
      mgr.stance({ sit: 1, seat: 0.56 });
      mgr.gesture(t, 'cross', 'cross');
      mgr.face('side', t, { look: -0.3 });
    },
    cams: [
      camClose(mgr, 1.85, -0.25, 13),
      camClose(hero, 1.85, 0.25, 13),
      L.cam.at([cfX, 1.55, -9.25], [cfX, 1.32, -12.25], 44)
    ]
  },
  // 26. Sunset park — no callback
  {
    t: t25,
    set: pkSet,
    act(t) {
      pkBench.at(0, -0.9, 0);
      hero.put(-0.15, -0.82, 0.14);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.12 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('sad', t, { look: 0.1, tilt: -0.06 });
    },
    cams: [
      L.cam.at([3.6, 1.75, 3.6], [0, 1.3, -0.85], 42),
      camClose(hero, 1.92, -0.3, 12)
    ]
  },
  // 27. Orange cat tumbles off bench
  {
    t: t26,
    set: pkSet,
    act(t) {
      pkBench.at(0, -0.9, 0);
      hero.put(-0.2, -0.82, 0.2);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.08 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('bored', t, { look: 0.38 });
      const fall = Math.max(0, Math.min(1, (t - t26 - 1.2) / 0.55));
      kitty.at(0.95 + fall * 0.45, -0.85, -0.4, 0.62 * (1 - fall));
      kitty.tip(fall * 1.45);
    },
    cams: [
      L.cam.at([-3.2, 1.45, 3.4], [0.25, 1.22, -0.85], 42),
      camClose(hero, 1.9, 0.3, 11)
    ]
  },
  // 28. Quiet loneliness — steals the punchlines
  {
    t: t27,
    set: pkSet,
    act(t) {
      pkBench.at(0, -0.9, 0);
      hero.put(-0.15, -0.82, -0.1);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.1 });
      hero.gesture(t, 'rest', 'think');
      hero.face('sad', t, { look: -0.25, tilt: 0.08 });
    },
    cams: [
      camClose(hero, 1.88, -0.35, 13),
      L.cam.at([2.9, 2.35, 3.4], [0, 1.26, -0.85], 42)
    ]
  },
  // 29. Watching couples walk past laughing
  {
    t: t28,
    set: pkSet,
    act(t) {
      pkBench.at(0, -0.9, 0);
      hero.put(-0.35, -0.82, 0.25);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.06 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('calm', t, { look: 0.35 });
      nbA.walkTo(t, [2.2, -2.5], [4.4, -2.5], t28, t29, 1.5);
      nbA.face('grin', t, { look: 0.2 });
      nbB.walkTo(t, [1.5, -2.8], [3.7, -2.8], t28, t29, 1.5);
      nbB.face('happy', t, { look: -0.2 });
    },
    cams: [
      L.cam.at([-3.2, 1.65, 3.5], [0.85, 1.38, -1.5], 44),
      camClose(hero, 1.9, 0.28, 12)
    ]
  },
  // 30. Watching own life behind glass
  {
    t: t29,
    set: pkSet,
    act(t) {
      pkBench.at(0, -0.9, 0);
      hero.put(0, -0.82, 0);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.14 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('sleepy', t, { look: 0, tilt: -0.05 });
    },
    cams: [
      L.cam.at([0.9, 1.65, 4.2], [0, 1.3, -0.85], 40),
      camClose(hero, 1.85, 0.2, 13)
    ]
  },
  // 31. Next morning outside FLOWERS
  {
    t: t30,
    set: ctSet,
    act(t) {
      hero.put(flX - 1.5, -12.35, 0.4);
      hero.gesture(t, 'rest', 'rest');
      hero.face('calm', t, { look: 0.25 });
      nora.put(flX + 0.85, -12.6, -0.5);
      nora.gesture(t, 'hold', 'hold');
      nora.holdProp(bagProp, 'left', { x: -0.04, y: -0.16, z: 0.04, upright: true, s: 0.88 });
      nora.holdProp(umbClosed, 'right', { x: 0.02, y: -0.1, z: 0.02, rz: 0.4, s: 0.9 });
      nora.face('happy', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([flX + 2.8, 1.68, -9.25], [flX - 0.3, 1.58, -12.45], 48),
      camClose(nora, 1.95, -0.32, 12)
    ]
  },
  // 32. Nora's bag & umbrella slip preview
  {
    t: t31,
    set: ctSet,
    act(t) {
      hero.put(flX - 0.35, -12.35, 0.45);
      hero.gesture(t, 'reach', 'hold');
      hero.holdProp(bagProp2, 'right', { x: 0.05, y: -0.18, z: 0.04, upright: true, s: 0.9 });
      hero.face('shock', t, { look: 0.3 });
      nora.put(flX + 0.72, -12.55, -0.55);
      nora.gesture(t, 'startle', 'startle');
      nora.face('shock', t, { look: -0.3, sweat: true });
    },
    cams: [
      L.cam.at([flX - 2.6, 1.62, -9.3], [flX + 0.25, 1.56, -12.45], 48),
      camPair(hero, nora, 0.14, 1.25, 11)
    ]
  },
  // 33. Nora laughs — "Wait, how did you see that?"
  {
    t: t32,
    set: ctSet,
    act(t) {
      hero.put(flX - 0.65, -12.3, 0.55);
      hero.gesture(t, 'shrug', 'hold');
      hero.holdProp(bagProp2, 'right', { x: 0.05, y: -0.18, z: 0.04, upright: true, s: 0.9 });
      hero.face('grin', t, { look: 0.25, tilt: 0.06 });
      nora.put(flX + 0.85, -12.45, -0.6);
      nora.gesture(t, 'talk', 'rest');
      nora.face('grin', t, { look: -0.25, talk: true });
    },
    cams: [
      camClose(nora, 1.9, -0.32, 12),
      camClose(hero, 1.9, 0.32, 12)
    ]
  },
  // 34. Coffee together at CAFE
  {
    t: t33,
    set: ctSet,
    act(t) {
      tbl.at(cfX, -12.25, 0, 0, 0.9);
      chA.at(cfX - 0.72, -12.25, 1.57);
      chB.at(cfX + 0.72, -12.25, -1.57);
      hero.put(cfX - 0.72, -12.25, 1.35);
      hero.stance({ sit: 1, seat: 0.56, lean: 0.05 });
      hero.gesture(t, 'rest', 'sip');
      hero.holdProp(mugProp, 'right', { x: 0.04, y: -0.1, z: 0.02, rz: 0.24, s: 0.85, upright: true });
      hero.face('sip', t, { tilt: -0.06 });
      nora.put(cfX + 0.72, -12.25, -1.35);
      nora.stance({ sit: 1, seat: 0.56, lean: 0.06 });
      nora.gesture(t, 'talk', 'rest');
      nora.face('happy', t, { look: -0.25, talk: true });
      mugProp2.at(cfX + 0.22, -12.25, 0, 0.92, 0.75);
    },
    cams: [
      L.cam.at([cfX, 1.56, -9.25], [cfX, 1.32, -12.25], 44),
      camClose(nora, 1.9, -0.3, 12)
    ]
  },
  // 35. Night porch — holding back the preview
  {
    t: t34,
    set: prSet,
    act(t) {
      hero.put(-0.78, 0.1, 0.65);
      hero.gesture(t, 'rest', 'rest');
      hero.face('nervous', t, { look: 0.25, sweat: true });
      nora.put(0.78, -0.1, -0.65);
      nora.gesture(t, 'rest', 'rest');
      nora.face('calm', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([2.2, 1.75, 4.9], [0, 1.58, 0], 42),
      camClose(hero, 1.88, -0.32, 12)
    ]
  },
  // 36. Eyes closed, asks plainly without looking
  {
    t: t35,
    set: prSet,
    act(t) {
      hero.put(-0.78, 0.1, 0.65);
      hero.gesture(t, 'rest', 'talk');
      hero.face('sleepy', t, { look: 0.1, tilt: 0.05 });
      nora.put(0.78, -0.1, -0.65);
      nora.gesture(t, 'rest', 'rest');
      nora.face('calm', t, { look: -0.25 });
    },
    cams: [
      camClose(hero, 1.86, 0.28, 13),
      L.cam.at([-2.1, 1.72, 4.8], [0, 1.6, 0], 42)
    ]
  },
  // 37. Cozy payoff — warm real smile
  {
    t: t36,
    set: prSet,
    act(t) {
      hero.put(-0.68, 0.1, 0.6);
      hero.gesture(t, 'rest', 'rest');
      hero.face('grin', t, { look: 0.25, tilt: 0.05 });
      nora.put(0.68, -0.1, -0.6);
      nora.gesture(t, 'wave', 'rest');
      nora.face('grin', t, { look: -0.25, tilt: 0.06 });
    },
    cams: [
      camClose(nora, 1.88, -0.3, 12),
      camPair(hero, nora, 0.12, 1.32, 10),
      L.cam.at([0, 1.78, 5.4], [0, 1.6, 0], 42)
    ]
  }
]);
