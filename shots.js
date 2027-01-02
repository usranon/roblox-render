const L = KIT(LOOK.init());

// @kit phoneInsert
// @doc const ph = L.phoneInsert(); ph.at(x,z,ry,y,s); ph.draw(t, mode) where mode is 'scroll'|'locked'|'smile'|'shake'|'unlocked' (close-up phone screen + animated scrolling thumb, picture-only)
L.phoneInsert = () => {
  const T = L.tools;
  const cv = document.createElement('canvas');
  cv.width = 320;
  cv.height = 576;
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;

  let thumbGroup = null;
  let lastKey = '';

  const paint = (t, mode) => {
    const g = cv.getContext('2d');
    const ink = '#22185c';
    const w = 320, h = 576;
    const isScroll = mode === 'scroll' || mode === 'unlocked';
    const shift = isScroll ? ((t * 150) % 210) : 0;

    g.fillStyle = mode === 'unlocked' ? '#162b2d' : '#1b1d34';
    g.fillRect(0, 0, w, h);

    // Picture-only feed cards
    const cardColors = ['#ff8566', '#5eb8ff', '#ffd166', '#8de0a8', '#c69cff'];
    for (let i = -1; i < 4; i++) {
      const cy = 62 + i * 210 - shift;
      g.fillStyle = '#272a47';
      g.beginPath();
      g.roundRect(22, cy, w - 44, 186, 20);
      g.fill();
      g.fillStyle = cardColors[((i % cardColors.length) + cardColors.length) % cardColors.length];
      g.beginPath();
      g.roundRect(36, cy + 14, w - 72, 118, 14);
      g.fill();
      // Simple landscape hill & sun icon inside card
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath();
      g.arc(92, cy + 56, 20, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(34,24,92,0.22)';
      g.beginPath();
      g.moveTo(36, cy + 132);
      g.lineTo(132, cy + 72);
      g.lineTo(222, cy + 132);
      g.closePath();
      g.fill();
      // Abstract bar lines (no text)
      g.fillStyle = '#4e5480';
      g.beginPath();
      g.roundRect(36, cy + 146, 128, 12, 6);
      g.roundRect(36, cy + 164, 86, 10, 5);
      g.fill();
      // Tiny heart dot
      g.fillStyle = '#ff6b8a';
      g.beginPath();
      g.arc(w - 52, cy + 158, 10, 0, Math.PI * 2);
      g.fill();
    }

    // Status notch bar
    g.fillStyle = '#121324';
    g.beginPath();
    g.roundRect(108, 14, 104, 22, 11);
    g.fill();

    // Overlay states (picture-only icons)
    if (mode === 'locked' || mode === 'smile' || mode === 'shake') {
      g.fillStyle = mode === 'shake' ? 'rgba(130,28,48,0.58)' : 'rgba(18,16,42,0.68)';
      g.fillRect(0, 0, w, h);

      const shakeX = mode === 'shake' ? Math.sin(t * 48) * 14 : 0;
      const cx = w / 2 + shakeX;
      const cy = h / 2 - 20;

      g.fillStyle = mode === 'shake' ? '#ff596e' : '#ffcf5c';
      g.strokeStyle = ink;
      g.lineWidth = 8;
      g.beginPath();
      g.arc(cx, cy, 78, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      if (mode === 'smile') {
        const blink = (t % 1.1) < 0.14;
        g.strokeStyle = g.fillStyle = ink;
        g.lineCap = 'round';
        g.lineWidth = 10;
        for (const s of [-1, 1]) {
          if (blink) {
            g.beginPath();
            g.moveTo(cx + s * 28 - 10, cy - 14);
            g.lineTo(cx + s * 28 + 10, cy - 14);
            g.stroke();
          } else {
            g.beginPath();
            g.arc(cx + s * 28, cy - 14, 9, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.beginPath();
        g.arc(cx, cy + 4, 34, Math.PI * 0.18, Math.PI * 0.82);
        g.stroke();
      } else {
        // Padlock picture icon
        g.strokeStyle = ink;
        g.lineWidth = 12;
        g.beginPath();
        g.arc(cx, cy - 16, 22, Math.PI, 0);
        g.stroke();
        g.fillStyle = ink;
        g.beginPath();
        g.roundRect(cx - 32, cy - 14, 64, 52, 12);
        g.fill();
        g.fillStyle = mode === 'shake' ? '#ff596e' : '#ffcf5c';
        g.beginPath();
        g.arc(cx, cy + 8, 8, 0, Math.PI * 2);
        g.fill();
        g.fillRect(cx - 3, cy + 12, 6, 14);
      }
    } else if (mode === 'unlocked') {
      g.fillStyle = '#38d399';
      g.strokeStyle = ink;
      g.lineWidth = 6;
      g.beginPath();
      g.arc(w - 54, 58, 22, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = ink;
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(w - 64, 58);
      g.lineTo(w - 56, 66);
      g.lineTo(w - 43, 50);
      g.stroke();
    }
    tx.needsUpdate = true;
  };

  const p = T.prop(g => {
    // Sleek dark smartphone frame
    T.box(g, 0.78, 1.38, 0.08, '#232238', 0, 0.69, 0, 0.022, 0.06);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 1.2),
      new THREE.MeshBasicMaterial({ map: tx })
    );
    screen.position.set(0, 0.69, 0.044);
    g.add(screen);

    // Side button details
    T.box(g, 0.03, 0.16, 0.04, '#393856', 0.4, 0.88, 0, 0.008, 0.01);

    // Animated white cartoon thumb + red hoodie cuff sliding over screen
    thumbGroup = new THREE.Group();
    T.box(thumbGroup, 0.16, 0.34, 0.12, '#faf8ff', 0, 0.0, 0, 0.016, 0.075);
    T.box(thumbGroup, 0.11, 0.1, 0.03, '#e8e2f6', 0, 0.11, -0.055, 0, 0.02);
    T.box(thumbGroup, 0.19, 0.12, 0.14, '#e23b44', 0.06, -0.22, 0.02, 0.016, 0.05);
    thumbGroup.rotation.set(0.18, 0, 0.42);
    g.add(thumbGroup);
  }, 0);

  p.draw = (t, mode = 'scroll') => {
    const step = Math.floor(t * 24);
    const key = mode + ':' + step;
    if (key !== lastKey) {
      lastKey = key;
      paint(t, mode);
    }
    if (thumbGroup) {
      if (mode === 'scroll' || mode === 'unlocked') {
        const u = (t * 1.65) % 1;
        thumbGroup.position.set(0.24, 0.36 + u * 0.34, 0.14 - Math.sin(u * Math.PI) * 0.04);
      } else if (mode === 'shake') {
        thumbGroup.position.set(0.22, 0.46 + Math.sin(t * 36) * 0.04, 0.14);
      } else {
        thumbGroup.position.set(0.26, 0.42, 0.17);
      }
    }
  };
  return p;
};
// @end

// Full 360° sky dome for town so zero black edges appear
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
  twSet.add(new THREE.Mesh(
    new THREE.SphereGeometry(140, 32, 20),
    new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide })
  ));
}

const brSet = L.bedroom();
const ktSet = L.kitchen();

const hero = L.mc();
const neighbor = L.actor({
  outfit: 'cardigan',
  top: '#5a6f62',
  bottom: '#2b3448',
  shoes: '#3b2e26',
  hair: 'bun',
  hairColor: '#3a2b28',
  glasses: true,
  lashes: true
});

const tbl = L.P.table('#8c5838', 2.2);
const chA = L.P.chair('#3c4a64');
const kitty = L.cat('#e08a46');
const smallPhone = L.P.coin(); // replaced below with prop
const phoneScreen = L.phoneInsert();

// Simple small handheld phone prop (unmarked one-off)
const handPhone = L.tools.prop(g => {
  L.tools.box(g, 0.15, 0.27, 0.025, '#252438', 0, 0.135, 0, 0.01, 0.02);
  L.tools.box(g, 0.125, 0.23, 0.008, '#7cc0ff', 0, 0.135, 0.014, 0, 0.01);
}, 0);

const camClose = (a, size, yaw, blur = 12, rise = 0.03) => {
  const c = L.cam.close(a, { size, yaw, rise });
  c.blur = blur;
  return c;
};
const phoneCam = (blur = 14) => {
  const c = L.cam.at([0.14, 2.09, 4.15], [0, 2.09, 1.9], 40);
  c.blur = blur;
  return c;
};

const tScroll = L.at('scrolling your phone', 0.08);
const tFreeze = L.at('screen freezes', 0.20);
const tIcon = L.at('smiling icon', 0.30);
const tFake = L.at('fake grin', 0.40);
const tLocked = L.at('Still locked', 0.49);
const tCat = L.at('terrible joke', 0.56);
const tAsleep = L.at('falls asleep', 0.65);
const tLaugh = L.at('burst out laughing', 0.72);
const tOutside = L.at('Outside', 0.82);
const tPayoff = L.at('need the phone', 0.91);

L.film([
  // 1. Desk establishing shot — seated ON a real chair, hands ABOVE table
  {
    t: 0,
    set: brSet,
    act(t) {
      tbl.at(0, 0.95, 0);
      chA.at(0, 0.2, 0);
      hero.put(0, 0.2, 0);
      hero.stance({ sit: true, seat: 0.56, lean: 0.08 });
      hero.gesture(t, 'cross', 'hold');
      hero.holdProp(handPhone, 'right', { x: 0, y: 0.1, z: 0.07, rx: -0.45, s: 0.9 });
      hero.face('bored', t, { look: 0.15, tilt: 0.06 });
    },
    cams: [L.cam.at([2.9, 1.85, 3.8], [0, 1.28, 0.4], 42)]
  },

  // 2. LITERAL close-up insert — thumb scrolling feed cards on phone screen
  {
    t: tScroll,
    set: brSet,
    act(t) {
      phoneScreen.at(0, 1.9, 0, 1.4, 1);
      phoneScreen.draw(t, 'scroll');
    },
    cams: [phoneCam(14)]
  },

  // 3. Phone freezes — padlock flashes on screen, then shocked hero
  {
    t: tFreeze,
    set: brSet,
    act(t) {
      phoneScreen.at(0, 1.9, 0, 1.4, 1);
      phoneScreen.draw(t, 'locked');
    },
    cams: [phoneCam(14)]
  },

  // 4. Tiny smiling icon blinks on phone
  {
    t: tIcon,
    set: brSet,
    act(t) {
      phoneScreen.at(0, 1.9, 0, 1.4, 1);
      phoneScreen.draw(t, 'smile');
    },
    cams: [phoneCam(14)]
  },

  // 5. Hero tries an awkward forced fake grin (hands above table)
  {
    t: tFake,
    set: brSet,
    act(t) {
      tbl.at(0, 0.95, 0);
      chA.at(0, 0.2, 0);
      hero.put(0, 0.2, 0);
      hero.stance({ sit: true, seat: 0.56, lean: 0.06 });
      hero.gesture(t, 'think', 'hold');
      hero.holdProp(handPhone, 'right', { x: 0, y: 0.1, z: 0.07, rx: -0.45, s: 0.9 });
      hero.face('grit', t, { tilt: 0.08 });
    },
    cams: [camClose(hero, 1.82, -0.25, 13)]
  },

  // 6. Still locked — phone screen shakes red
  {
    t: tLocked,
    set: brSet,
    act(t) {
      phoneScreen.at(0, 1.9, 0, 1.4, 1);
      phoneScreen.draw(t, 'shake');
    },
    cams: [phoneCam(14)]
  },

  // 7. Kitchen — STANDING (.stance({})) behind table telling cat a joke
  {
    t: tCat,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      hero.put(-0.4, -0.78, 0.45);
      hero.stance({ lean: 0.08 });
      hero.gesture(t, 'talk', 'point');
      hero.face('grin', t, { look: 0.35, talk: true });
      kitty.at(0.68, 0.05, -0.5, 1.02);
      kitty.tip(0);
    },
    cams: [L.cam.at([2.5, 1.88, 3.1], [0.05, 1.45, -0.2], 42)]
  },

  // 8. Cat tips over fast asleep
  {
    t: tAsleep,
    set: ktSet,
    act(t) {
      tbl.at(0, 0, 0);
      hero.put(-0.4, -0.78, 0.4);
      hero.stance({});
      hero.gesture(t, 'hips', 'shrug');
      hero.face('bored', t, { look: 0.35 });
      const fall = Math.min(1, Math.max(0, (t - tAsleep) / 0.45));
      kitty.at(0.68, 0.05, -0.5, 1.02);
      kitty.tip(fall * 1.45);
    },
    cams: [L.cam.at([0.95, 1.55, 2.3], [0.68, 1.18, 0.05], 38)]
  },

  // 9. Hero genuinely bursts out laughing -> phone unlocks green
  {
    t: tLaugh,
    set: ktSet,
    act(t) {
      const bounce = Math.sin(t * 22) * 0.05;
      tbl.at(0, 0, 0);
      hero.put(-0.25, -0.78, 0.15);
      hero.stance({ lean: -0.1 + bounce });
      hero.gesture(t, 'cheer', 'startle');
      hero.face('grin', t, { tilt: bounce * 2.0 });
      kitty.at(0.68, 0.05, -0.5, 1.02);
      kitty.tip(1.45);
    },
    cams: [
      camClose(hero, 1.85, 0.25, 12),
      (() => {
        const c = L.cam.at([0.14, 2.09, 4.15], [0, 2.09, 1.9], 40);
        c.blur = 14;
        return c;
      })()
    ]
  },

  // 10. Unlocked green checkmark feed scrolling (explicit quick insert)
  {
    t: tLaugh + 1.15,
    set: ktSet,
    act(t) {
      phoneScreen.at(0, 1.9, 0, 1.4, 1);
      phoneScreen.draw(t, 'unlocked');
    },
    cams: [phoneCam(14)]
  },

  // 11. Town outside — BOTH explicitly STANDING (.stance({}), no invisible chairs!)
  {
    t: tOutside,
    set: twSet,
    act(t) {
      hero.put(-0.95, -3.5, 0.35);
      hero.stance({});
      hero.gesture(t, 'hips', 'hold');
      hero.holdProp(handPhone, 'right', { x: 0, y: 0.1, z: 0.06, rx: -0.4, s: 0.9 });
      hero.face('grin', t, { look: 0.2, tilt: 0.06 });

      neighbor.put(1.15, -3.7, -0.65);
      neighbor.stance({});
      neighbor.gesture(t, 'cross', 'cross');
      neighbor.face('side', t, { look: -0.38, tilt: -0.05 });
    },
    cams: [
      L.cam.at([2.1, 1.72, 1.65], [0, 1.56, -3.55], 44),
      camClose(neighbor, 1.65, -0.2, 12)
    ]
  },

  // 12. Cozy payoff — hero walks on casually grinning
  {
    t: tPayoff,
    set: twSet,
    act(t) {
      hero.walkTo(t, [-1.2, -3.4], [1.6, -3.4], tPayoff, tPayoff + 3.0, 1.45);
      hero.face('grin', t, { look: 0.15, tilt: 0.05 });
    },
    cams: [L.cam.at([-2.2, 1.68, 1.85], [0.2, 1.56, -3.4], 44)]
  }
]);
