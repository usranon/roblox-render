const L = KIT(LOOK.init());

// @kit snoozeBed
// @doc L.snoozeBed(): adult wooden platform bed with headboard, duvet, pillows, and side alarm table; use .at(x,z,ry,y,s)
L.snoozeBed = () => {
  const T = L.tools;
  return T.prop(p => {
    const wood = '#7b5236';
    const woodDark = '#563723';
    const sheet = '#e9e4dc';
    const duvet = '#355070';
    const duvetFold = '#46668c';
    const brass = '#d9a441';

    // Platform frame & legs
    T.box(p, 1.72, 0.16, 2.02, wood, 0, 0.24, 0, 0.02, 0.03);
    for (const lx of [-0.74, 0.74]) {
      for (const lz of [-0.88, 0.88]) {
        T.box(p, 0.1, 0.18, 0.1, woodDark, lx, 0.09, lz, 0.015, 0.02);
      }
    }

    // Slatted headboard
    T.box(p, 1.76, 0.92, 0.12, woodDark, 0, 0.74, -0.98, 0.02, 0.03);
    T.box(p, 1.62, 0.76, 0.06, wood, 0, 0.75, -0.93, 0, 0.02);

    // Mattress, duvet, folded top sheet & pillows
    T.box(p, 1.6, 0.22, 1.9, sheet, 0, 0.42, 0.01, 0.02, 0.04);
    T.box(p, 1.64, 0.17, 1.28, duvet, 0, 0.48, 0.34, 0.02, 0.05);
    T.box(p, 1.65, 0.1, 0.28, duvetFold, 0, 0.55, -0.16, 0.015, 0.04);
    T.box(p, 0.62, 0.15, 0.38, sheet, -0.36, 0.58, -0.64, 0.015, 0.05);
    T.box(p, 0.62, 0.15, 0.38, sheet, 0.36, 0.58, -0.64, 0.015, 0.05);

    // Compact bedside table + analog alarm clock
    T.box(p, 0.44, 0.46, 0.42, wood, 1.12, 0.23, -0.74, 0.015, 0.02);
    T.box(p, 0.48, 0.05, 0.46, woodDark, 1.12, 0.48, -0.74, 0.015, 0.01);
    T.box(p, 0.2, 0.2, 0.12, '#c84b31', 1.12, 0.6, -0.74, 0.015, 0.04);
    const dial = T.cyl(p, 0.072, 0.072, 0.02, '#f4f1ea', 1.12, 0.6, -0.675, 0);
    if (dial && dial.rotation) dial.rotation.x = Math.PI / 2;
    T.cyl(p, 0.045, 0.045, 0.03, brass, 1.04, 0.72, -0.74, 0.012);
    T.cyl(p, 0.045, 0.045, 0.03, brass, 1.2, 0.72, -0.74, 0.012);
  }, 2.4);
};
// @end

// Sets
const brSet = L.bedroom();
const stSet = L.coast();

// Bakery coordinates on the shop pavement (shopfront ~ -14.28, road starts -8.5)
const bkShop = (stSet.userData && stSet.userData.shops && stSet.userData.shops['BAKERY']) || { x: -8, z: -14.28 };
const bkX = bkShop.x;

// Actors
const hero = L.mc();
const baker = L.actor({
  outfit: 'apron',
  top: '#ede7dc',
  bottom: '#3a4052',
  shoes: '#2d2926',
  hair: 'bun',
  hairColor: '#3b2c26',
  accent: '#a45a3d',
  lashes: true
});
const walkerA = L.actor({
  outfit: 'suit',
  top: '#2e3c52',
  bottom: '#222836',
  shoes: '#1d1d22',
  hair: 'short',
  hairColor: '#2d2623',
  tie: '#9d3d35',
  glasses: true
});
const walkerB = L.actor({
  outfit: 'cardigan',
  top: '#5f6f52',
  bottom: '#333b4a',
  shoes: '#4a3529',
  hair: 'long',
  hairColor: '#5c3c2a',
  lashes: true
});

// Props
const streetBed = L.snoozeBed();
const coffeeMug = L.P.cup('#f4efe6');

// Close-up helpers (blur is in CSS pixels on 1920x1080)
const closeHero = (size, yaw, blur = 11) => {
  const c = L.cam.close(hero, { size, yaw, rise: 0.03 });
  c.blur = blur;
  return c;
};
const closeReact = (blur = 10) => {
  const c = L.cam.group([walkerA, walkerB], { yaw: -0.22, margin: 1.28, lift: 0.08 });
  c.blur = blur;
  return c;
};

// Beat timestamps via spoken phrases (same aligned data.js)
const tSnooze = L.at('hit snooze', 0.11);
const tCloser = L.at('slid closer', 0.22);
const tRug = L.at('blamed the rug', 0.30);
const tFriday = L.at('By Friday', 0.41);
const tBakery = L.at('outside the bakery', 0.50);
const tStared = L.at('People stared', 0.60);
const tBlink = L.at('blink', 0.69);
const tCoffee = L.at('sipped your coffee', 0.77);
const tOnTime = L.at('on time', 0.87);

L.film([
  // 1. Bedroom sunrise — 3/4 diagonal establishing shot with full headroom
  {
    t: 0,
    set: brSet,
    act(t) {
      hero.put(0, -0.4, 0.24);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.12 });
      hero.gesture(t, 'rest', 'reach');
      hero.face('sleepy', t, { look: 0.25, tilt: 0.1 });
    },
    cams: [
      L.cam.at([3.2, 1.85, 3.3], [0, 1.26, -0.4], 40)
    ]
  },

  // 2. Tight close-up — hitting snooze (soft bokeh background)
  {
    t: tSnooze,
    set: brSet,
    act(t) {
      hero.put(0, -0.4, 0.2);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.08 });
      hero.gesture(t, 'rest', 'reach');
      hero.face('bored', t, { look: 0.35, tilt: 0.08, turn: -0.08 });
    },
    cams: [
      closeHero(1.88, -0.36, 12)
    ]
  },

  // 3. Low floor-level 3/4 — full head & feet inside frame
  {
    t: tCloser,
    set: brSet,
    act(t) {
      hero.put(0.16, -0.35, -0.18);
      hero.stance({ sit: 1, seat: 0.6, lean: -0.04 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('side', t, { look: -0.45, tilt: -0.06 });
    },
    cams: [
      L.cam.at([-3.0, 0.72, 3.05], [0.1, 1.38, -0.4], 44)
    ]
  },

  // 4. High diagonal angle — shrugging & blaming the rug
  {
    t: tRug,
    set: brSet,
    act(t) {
      hero.put(0.16, -0.35, 0.12);
      hero.stance({ sit: 1, seat: 0.6, lean: 0.05 });
      hero.gesture(t, 'shrug', 'shrug');
      hero.face('think', t, { look: 0.2, tilt: 0.12 });
    },
    cams: [
      L.cam.at([2.45, 2.75, 3.0], [0.05, 1.28, -0.42], 42)
    ]
  },

  // 5. Reveal outside BAKERY — clear right-side 3/4 angle, extras on left
  {
    t: tFriday,
    set: stSet,
    act(t) {
      streetBed.at(bkX, -12.55, 0);
      hero.put(bkX, -11.95, 0.18);
      hero.stance({ sit: 1, seat: 0.53, lean: 0.05 });
      hero.gesture(t, 'rest', 'think');
      hero.face('shock', t, { look: -0.3, tilt: -0.06, sweat: true });

      walkerA.put(bkX - 2.35, -11.5, 1.15);
      walkerA.stance({ lean: 0.04 });
      walkerA.gesture(t, 'rest', 'hips');
      walkerA.face('shock', t, { look: 0.35, turn: 0.22 });

      walkerB.put(bkX - 3.35, -12.45, 0.95);
      walkerB.gesture(t, 'cross', 'rest');
      walkerB.face('side', t, { look: 0.4, turn: 0.18 });
    },
    cams: [
      L.cam.at([bkX + 3.25, 1.72, -9.25], [bkX - 0.55, 1.28, -12.15], 44)
    ]
  },

  // 6. Opposite 3/4 framing — baker steps out on right, sightline completely clear
  {
    t: tBakery,
    set: stSet,
    act(t) {
      streetBed.at(bkX, -12.55, 0);
      hero.put(bkX, -11.95, -0.14);
      hero.stance({ sit: 1, seat: 0.53, lean: 0.04 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('calm', t, { look: 0.25 });

      baker.put(bkX + 1.85, -13.15, -0.55);
      baker.gesture(t, 'hips', 'hold');
      baker.face('shock', t, { look: -0.3, tilt: 0.08 });

      walkerA.put(bkX + 2.65, -11.65, -1.05);
      walkerA.gesture(t, 'rest', 'rest');
      walkerA.face('side', t, { look: -0.35 });
    },
    cams: [
      L.cam.at([bkX - 3.1, 1.65, -9.3], [bkX + 0.4, 1.3, -12.25], 42)
    ]
  },

  // 7. Commuters staring — spaced cleanly side-by-side with bokeh
  {
    t: tStared,
    set: stSet,
    act(t) {
      streetBed.at(bkX, -12.55, 0);
      hero.put(bkX, -11.95, 0);
      hero.stance({ sit: 1, seat: 0.53 });

      walkerA.put(bkX + 1.55, -11.4, -0.85);
      walkerA.gesture(t, 'hips', 'rest');
      walkerA.face('shock', t, { look: -0.25, tilt: -0.05 });

      walkerB.put(bkX + 2.95, -12.0, -0.65);
      walkerB.gesture(t, 'cross', 'rest');
      walkerB.face('side', t, { look: -0.35, tilt: 0.05 });
    },
    cams: [
      closeReact(10)
    ]
  },

  // 8. Tight deadpan close-up — hero doesn't blink (strong bokeh)
  {
    t: tBlink,
    set: stSet,
    act(t) {
      streetBed.at(bkX, -12.55, 0);
      hero.put(bkX, -11.95, -0.14);
      hero.stance({ sit: 1, seat: 0.53, lean: 0.02 });
      hero.gesture(t, 'rest', 'rest');
      hero.face('smug', t, { look: 0.1, tilt: -0.05 });
    },
    cams: [
      closeHero(1.85, 0.28, 12)
    ]
  },

  // 9. Sipping coffee — mug locked directly to right hand with 'sip' gesture
  {
    t: tCoffee,
    set: stSet,
    act(t) {
      streetBed.at(bkX, -12.55, 0);
      hero.put(bkX, -11.95, 0.22);
      hero.stance({ sit: 1, seat: 0.53, lean: 0.06 });
      hero.gesture(t, 'rest', 'sip');
      hero.holdProp(coffeeMug, 'right', { x: -0.02, y: 0.08, z: 0.08, rx: 0.35, s: 0.9 });
      hero.face('sip', t, { tilt: -0.08 });

      // Strolls cleanly behind on the left side — never crosses camera sightline
      walkerB.walkTo(t, [bkX - 4.0, -13.0], [bkX - 2.1, -13.0], tCoffee, tOnTime + 1.0, 1.4);
      walkerB.face('side', t, { look: 0.25 });
    },
    cams: [
      L.cam.at([bkX + 2.35, 1.65, -9.55], [bkX, 1.42, -11.95], 38)
    ]
  },

  // 10. Cozy payoff — clear pull-back wide, everyone visible
  {
    t: tOnTime,
    set: stSet,
    act(t) {
      streetBed.at(bkX, -12.55, 0);
      hero.put(bkX, -11.95, 0.18);
      hero.stance({ sit: 1, seat: 0.53, lean: 0.04 });
      hero.gesture(t, 'wave', 'hold');
      hero.holdProp(coffeeMug, 'right', { x: 0.02, y: 0.1, z: 0.06, rx: -0.2, s: 0.9 });
      hero.face('grin', t, { look: 0.15, tilt: 0.05 });

      baker.put(bkX + 1.9, -13.0, -0.55);
      baker.gesture(t, 'wave', 'rest');
      baker.face('happy', t, { look: -0.2 });

      walkerA.walkTo(t, [bkX + 2.7, -11.6], [bkX + 4.2, -11.6], tOnTime, tOnTime + 2.2, -1.2);
      walkerA.face('grin', t, { look: -0.25 });
    },
    cams: [
      L.cam.at([bkX - 3.3, 1.82, -9.2], [bkX + 0.35, 1.32, -12.15], 44)
    ]
  }
]);
