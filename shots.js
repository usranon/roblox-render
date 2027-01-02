const L = KIT(LOOK.init());

// @kit weather
// @doc L.weather(set): returns w(t,{cloud,rain,hail,fog,flash,sun,x,z}) for outdoor sets; values 0 to 1; call every frame.
L.weather = function (set) {
  const root = new THREE.Group(); set.add(root);
  const h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); root.add(m); return m; };
  const rainGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.35, 4), hailGeo = new THREE.SphereGeometry(0.045, 6, 4);
  const cloudGeo = new THREE.SphereGeometry(1, 12, 8);
  const drops = [], ice = [], clouds = [], mist = [], bolt = [];
  const rm = flat('#a9c4ee', 0.65), hm = flat('#f2f6ff', 1), cm = flat('#4b4f6e', 0.92), fm = flat('#cfd3e0', 0.22);
  for (let i = 0; i < 260; i++) drops.push(add(rainGeo, rm));
  for (let i = 0; i < 90; i++) ice.push(add(hailGeo, hm));
  for (let i = 0; i < 22; i++) clouds.push(add(cloudGeo, cm));
  for (let i = 0; i < 10; i++) mist.push(add(cloudGeo, fm));
  for (let i = 0; i < 7; i++) bolt.push(add(new THREE.BoxGeometry(0.09, 0.9, 0.05), flat('#fff6c2', 1)));
  const sunBall = add(cloudGeo, flat('#ffd76a', 1));
  return (t, o = {}) => {
    const { cloud = 0, rain = 0, hail = 0, fog = 0, flash = 0, sun = 0, x = 0, z = 0 } = o;
    const fall = (list, amount, speed, k) => list.forEach((m, i) => {
      m.visible = i < list.length * amount;
      const y = 6 - ((t * speed + h(i, k) * 6) % 6);
      m.position.set(x + (h(i, k + 1) - 0.5) * 12, y, z + (h(i, k + 2) - 0.5) * 8);
    });
    fall(drops, rain, 8, 1); fall(ice, hail, 6, 5);
    clouds.forEach((m, i) => {
      m.visible = i < clouds.length * cloud;
      m.position.set(x + (h(i, 9) - 0.5) * 18 + Math.sin(t * 0.2 + i) * 0.4, 6.3 + h(i, 10) * 1.2, z - 2 - h(i, 11) * 5);
      m.scale.set(1.6 + h(i, 12), 0.6, 1);
    });
    mist.forEach((m, i) => {
      m.visible = i < mist.length * fog;
      m.position.set(x + (h(i, 13) - 0.5) * 12 + Math.sin(t * 0.3 + i), 0.5 + h(i, 14), z - 1 - h(i, 15) * 3);
      m.scale.set(1.8, 0.5, 0.8);
    });
    const on = flash > 0 && ((t * 0.8) % 1) < 0.14 * flash;
    const bx = x + (h(Math.floor(t * 0.8), 3) - 0.5) * 7;
    bolt.forEach((m, i) => {
      m.visible = on;
      m.position.set(bx + (i % 2 ? 0.22 : -0.22), 6 - i * 0.75, z - 3);
      m.rotation.z = i % 2 ? 0.55 : -0.55;
    });
    sunBall.visible = sun > 0;
    sunBall.position.set(x + 4, 5.5, z - 6); sunBall.scale.setScalar(0.7 * sun);
  };
};
// @end

// @kit easel
// @doc L.easel(color): wooden easel with a painting; use .at(x,z,ry).
L.easel = function (color = '#2f5d9e') {
  const T = L.tools;
  return L.prop(p => {
    [-0.42, 0.42].forEach(x => T.box(p, 0.07, 1.7, 0.07, '#8a5a34', x, 0.85, 0, 0.015));
    T.box(p, 0.07, 1.6, 0.07, '#734a2b', 0, 0.8, -0.35, 0.01);
    T.box(p, 1.05, 0.8, 0.07, '#f1e7d4', 0, 1.25, 0.06, 0.02);
    T.box(p, 0.9, 0.65, 0.02, color, 0, 1.25, 0.11, 0);
    T.box(p, 0.32, 0.36, 0.02, '#f3c96b', 0.1, 1.3, 0.13, 0.01);
  });
};
// @end

{
  // ---------- cast ----------
  const me = L.mc();
  const mum = L.actor({ top: '#5f7f72', bottom: '#3b3550', shoes: '#4a2f2a', outfit: 'cardigan', hair: 'bun', hairColor: '#7a6a66', lashes: true, accent: '#d9c3a5' });
  const rae = L.actor({ top: '#b5623f', bottom: '#27344f', shoes: '#e8e0d0', outfit: 'apron', hair: 'pony', hairColor: '#2b1a16', lashes: true, accent: '#5d7a4a' });
  const boss = L.actor({ top: '#33415c', bottom: '#23252f', shoes: '#15151b', outfit: 'suit', hair: 'short', hairColor: '#4a3b30', tie: '#8c2f39', glasses: true });

  // ---------- sets ----------
  const SET = {
    night: L.shell({ wall: '#34365a', floor: '#4a3528', sky: ['#0d1030', '#2c2f5e'], night: true, city: true }),
    bed: L.bedroom(), kitchen: L.kitchen(), porch: L.porch(),
    town: L.town(), coast: L.coast(), park: L.sunsetPark()
  };
  const sky = (set, top, low) => {
    const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256;
    const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, top); gr.addColorStop(0.55, low); c.fillStyle = gr; c.fillRect(0, 0, 8, 256);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    set.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide })));
  };
  sky(SET.town, '#3fa6ff', '#cfe6ff'); sky(SET.park, '#4a4a8c', '#ff9f80'); sky(SET.porch, '#0d1030', '#2c2f5e');
  const W = {};
  ['porch', 'town', 'coast', 'park'].forEach(k => { W[k] = L.weather(SET[k]); });
  const shopX = name => { const s = SET.coast.userData.shops; return s && s[name] ? s[name].x : 0; };
  const FX = shopX('FLOWERS'), CX = shopX('CAFE'), BX = shopX('BAKERY');

  // ---------- props ----------
  const nightBed = L.snoozeBed();
  const table = L.P.table(), chairA = L.P.chair(), chairB = L.P.chair();
  const mugA = L.P.cup('#c9573f'), mugB = L.P.cup('#3f6f8f');
  const bench = L.P.bench(), counter = L.P.counter(), coffee = L.P.cup('#e8e0d0');
  const toast = L.P.sandwich();
  const easels = ['#2f5d9e', '#a4486a', '#3f7d5c', '#c9823a'].map(c => L.easel(c));

  const lady = L.actor({ outfit: 'dress', top: '#6d5a8c', shoes: '#2b2430', hair: 'bun', hairColor: '#b9b6c4', glasses: true, lashes: true });
  const neighbor = L.actor({ outfit: 'tee', top: '#4f7a6a', bottom: '#33304a', hair: 'short', hairColor: '#2b1a16' });
  const T = L.tools;
  const phone = L.phone(), brolly = L.umbrella('#2b4c6f', true), deck = L.P.chair('#3f7d8c');
  const blanket = T.prop(g => { T.box(g, 1.6, 0.55, 2.0, '#355070', 0, 0, 0, 0.02, 0.22); T.box(g, 1.62, 0.12, 0.3, '#e9e4dc', 0, 0.26, -0.9, 0.014, 0.05); }, 0);
  const shoe = T.prop(g => { T.box(g, 0.28, 0.16, 0.5, '#d9343f', 0, 0.12, 0, 0.018, 0.07); T.box(g, 0.32, 0.09, 0.56, '#f4f1ea', 0, 0.045, 0, 0.014, 0.04);
    T.ball(g, 0.14, '#f4f1ea', 0, 0.12, 0.2, 0.012); T.torus(g, 0.1, 0.04, '#b52831', 0, 0.22, -0.12, 0.012).rotation.x = Math.PI / 2;
    for (const z of [0, 0.09]) T.box(g, 0.2, 0.025, 0.035, '#ffffff', 0, 0.21, z, 0.006, 0.008); }, 0);
  const trumpet = T.prop(g => { T.box(g, 0.08, 0.08, 0.7, '#e0ac3c', 0, 0, 0.3, 0.012, 0.03); T.cyl(g, 0.22, 0.05, 0.22, '#e0ac3c', 0, 0, 0.72, 0.012).rotation.x = Math.PI / 2; }, 0);
  const jar = T.prop(g => {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    glass.position.y = 0.5; g.add(glass);
    T.torus(g, 0.42, 0.025, '#9ccfee', 0, 1.0, 0, 0.01).rotation.x = Math.PI / 2;
    T.cyl(g, 0.43, 0.43, 0.05, '#9ccfee', 0, 0.02, 0, 0.012);
  }, 0);
  const coins = Array.from({ length: 30 }, () => T.prop(g => { T.cyl(g, 0.13, 0.13, 0.05, '#ffc83c', 0, 0, 0, 0.01); }, 0));
  const streaks = [];
  const frontRain = T.prop(g => {
    const geo = new THREE.CylinderGeometry(0.01, 0.01, 0.4, 4), mat = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.55 });
    for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(geo, mat); g.add(m); streaks.push(m); }
  }, 0);
  const pour = (t, x, z) => {
    frontRain.at(x, z, 0);
    streaks.forEach((m, i) => m.position.set(((i * 0.618) % 1 - 0.5) * 8, 5 - ((t * 9 + i * 0.77) % 5), ((i * 0.377) % 1 - 0.5) * 3));
  };

  // ---------- camera helpers ----------
  const at = (p, l, f = 40) => L.cam.at(p, l, f);
  const close = (a, size = 1.85, yaw = 0.45, rise = 0) => {
    const c = L.cam.close(a, { size: Math.max(1.85, size), yaw, rise }); c.blur = 11; return c;
  };
  const wideSet = (x, z, y = 1.3) => [
    at([x + 3.2, 2.5, z + 4.6], [x, y, z], 40),
    at([x - 3.0, 1.0, z + 4.2], [x, y + 0.1, z], 42),
    at([x + 1.2, 3.6, z + 4.0], [x, y - 0.2, z], 44)
  ];

  // ---------- stages: each places actors for one location ----------
  const talk = (a, mood, t, o) => a.face(mood, t, { talk: o, look: 0 });
  const STAGE = {
    night: {
      set: 'night',
      act(t, o) {
        nightBed.at(0, -0.4, 0, 0, 1.5);
        me.put(0, 0.95, 0); me.stance({ sit: 1, seat: 0.9 }); me.gesture(t, o.g || 'rest', o.g2 || 'rest');
        me.face(o.m || 'nervous', t, { sweat: o.sweat });
      },
      cams: () => [close(me, 1.85, 0.35), at([3.4, 2.6, 5.0], [0, 1.5, 0.3], 40), close(me, 2.2, -0.5), at([-3.4, 1.4, 4.8], [0, 1.6, 0.3], 40)]
    },
    bed: {
      set: 'bed',
      act(t, o) {
        me.put(0, -0.4, 0); me.stance({ sit: 1, seat: 0.6 }); me.gesture(t, o.g || 'rest', o.g2 || 'hold');
        me.face(o.m || 'calm', t, {});
      },
      cams: () => [close(me, 1.7, 0.5), ...wideSet(0, -0.4), close(me, 1.4, -0.35)]
    },
    memory: {
      set: 'kitchen',
      act(t, o) {
        table.at(0, 0, 0); toast.at(0.25, 0.1, 0, 1.02); mugA.at(-0.6, 0.1, 0, 1.02);
        mum.put(0, -0.85, 0); mum.stance({ lean: 0.08 }); mum.gesture(t, 'rest', o.g || 'hold'); mum.face('happy', t, {});
      },
      cams: () => [close(mum, 1.9, 0.4), at([2.6, 2.2, 4.0], [0, 1.6, -0.4], 40), at([-2.4, 1.5, 3.6], [0, 1.7, -0.6], 40)]
    },
    kitchen: {
      set: 'kitchen',
      act(t, o) {
        table.at(0, 0, 0); chairA.at(-1.15, 0, Math.PI / 2); chairB.at(1.15, 0, -Math.PI / 2);
        me.put(-1.15, 0, Math.PI / 2); me.stance({ sit: 1, seat: 0.6 }); me.gesture(t, 'rest', o.g || 'rest');
        mum.put(1.15, 0, -Math.PI / 2); mum.stance({ sit: 1, seat: 0.6 }); mum.gesture(t, 'rest', o.g2 || 'rest');
        talk(me, o.m || 'calm', t, o.who === 'me'); talk(mum, o.mm || 'happy', t, o.who === 'mum');
        mugA.at(-0.35, 0.15, 0, 1.02); mugB.at(0.35, 0.15, 0, 1.02);
        if (o.toast) toast.at(0, -0.2, 0, 1.02);
      },
      cams: () => [close(mum, 1.85, -0.95), at([0, 2.4, 4.6], [0, 1.4, 0], 40), close(me, 1.85, 0.95),
        at([1.8, 2.3, 4.4], [0, 1.4, 0], 40), at([-1.8, 1.5, 4.4], [0, 1.5, 0], 40)]
    },
    porch: {
      set: 'porch',
      act(t, o) {
        mum.put(0, -0.2, 0.25); mum.stance({}); mum.gesture(t, 'rest', 'rest'); mum.face('happy', t, {});
        me.put(2.0, 0.5, -1.9); me.stance({}); me.gesture(t, 'rest', 'rest'); me.face(o.m || 'nervous', t, {});
        W.porch(t, o.w);
      },
      cams: () => [at([2.8, 2.1, 4.8], [0.4, 1.4, 0], 40), close(mum, 1.9, -0.45), at([-2.2, 1.6, 5.2], [0.8, 1.6, 0], 42)]
    },
    storm: {
      set: 'porch',
      act(t) { W.porch(t, { cloud: 1, rain: 1, flash: 1 }); },
      cams: () => [at([0.5, 0.7, 6.0], [0, 2.4, -1], 48)]
    },
    street: {
      set: 'porch',
      act(t, o, u) {
        const d = u * 1.3;
        me.put(-2.6 + d, 1.4, Math.PI / 2); me.stance({ walk: d }); me.gesture(t, 'rest', 'rest', d); me.face('nervous', t, { sweat: 1 });
        W.porch(t, o.w);
      },
      cams: () => [at([2.5, 1.0, 5.0], [0, 1.3, 1], 42), at([-3.5, 3.4, 5.4], [0, 1.2, 0.5], 42), close(me, 1.8, 0.7)]
    },
    town: {
      set: 'town',
      act(t, o, u) {
        const d = o.walk ? u * 0.9 : 0;
        const x = o.walk ? -2.5 + d : 0;
        me.put(x, -3.5, o.walk ? Math.PI / 2 : 0.2); me.stance({ walk: o.walk ? d : null });
        if (o.walk) me.gesture(t, 'rest', 'rest', d); else me.gesture(t, 'rest', o.g || 'rest');
        me.face(o.m || 'happy', t, {});
        W.town(t, Object.assign({ z: -3.5 }, o.w));
      },
      cams: () => [at([4, 2.4, 2.2], [0, 1.3, -3.5], 40), close(me, 1.8, 0.5), at([-3.5, 0.9, 0.8], [0, 1.6, -3.5], 44),
        at([1, 5, 3], [0, 1, -3.8], 44)]
    },
    stall: {
      set: 'coast',
      act(t, o) {
        me.put(FX - 1.4, -11.8, 0.8); me.stance({}); me.gesture(t, 'rest', o.g || 'hold');
        rae.put(FX + 1.4, -11.8, -0.8); rae.stance({}); rae.gesture(t, 'rest', o.g2 || 'fist');
        talk(me, o.m || 'happy', t, o.who === 'me'); talk(rae, o.rm || 'nervous', t, o.who === 'rae');
        me.holdProp(coffee, 'right', { upright: true });
      },
      cams: () => [close(rae, 1.85, 0.4), at([FX + 1.4, 2.3, -8.7], [FX, 1.8, -11.8], 52), close(me, 1.85, -0.4),
        at([FX - 1.4, 1.4, -8.7], [FX, 1.9, -11.8], 52)]
    },
    bakery: {
      set: 'coast',
      act(t, o) {
        me.put(BX, -11.6, 0.3); me.stance({}); me.gesture(t, 'rest', o.g || 'think'); me.face(o.m || 'happy', t, {});
        rae.put(BX + 2.7, -12.2, -0.6); rae.stance({}); rae.gesture(t, 'rest', 'rest'); rae.face('happy', t, {});
      },
      cams: () => [at([BX + 2.2, 2.3, -8.6], [BX + 1.2, 1.8, -11.8], 52), close(me, 1.85, -0.4)]
    },
    cafe: {
      set: 'coast',
      act(t, o) {
        counter.at(CX, -11.4, 0);
        me.put(CX - 1.25, -12.2, 0.4); me.stance({}); me.gesture(t, 'rest', o.g || 'hold'); me.holdProp(coffee, 'right', { upright: true });
        boss.put(CX + 1.55, -12.3, -0.8); boss.stance({ lean: o.lean || 0 }); boss.gesture(t, 'rest', o.g2 || 'point');
        talk(me, o.m || 'happy', t, o.who === 'me'); talk(boss, o.bm || 'smug', t, o.who === 'boss');
      },
      cams: () => [close(me, 1.85, -0.35), at([CX + 2.0, 2.5, -8.7], [CX + 0.1, 1.85, -12.0], 52), close(boss, 1.85, 0.4),
        at([CX - 1.6, 1.8, -8.7], [CX + 0.1, 1.9, -12.0], 52)]
    },
    show: {
      set: 'coast',
      act(t, o) {
        easels.forEach((e, i) => e.at(-3 + i * 2, -0.6 + Math.abs(i - 1.5) * 0.35, (1.5 - i) * 0.15));
        rae.put(0.9, 0.3, 0.2); rae.stance({ lean: o.storm ? 0.25 : 0 });
        rae.gesture(t, o.storm ? 'hold' : 'rest', o.storm ? 'hold' : 'fist'); rae.face(o.rm || 'happy', t, {});
        me.put(o.mx === undefined ? -1.9 : o.mx, o.mz === undefined ? 1.2 : o.mz, 0.5);
        me.stance(o.down ? { sit: 1, seat: 0.25, lean: 0.25 } : {});
        me.gesture(t, o.g || 'rest', o.g2 || 'rest'); me.face(o.m || 'calm', t, { sweat: o.sweat });
        if (o.boss) { boss.put(-3.4, 1.3, 0.9); boss.stance({}); boss.gesture(t, 'rest', 'fist'); talk(boss, 'smug', t, true); }
        W.coast(t, o.w);
      },
      cams: () => [at([3.8, 2.4, 5.2], [-0.3, 1.2, 0], 42), close(me, 1.85, -0.45), at([-4, 0.8, 4.4], [0, 1.7, -0.5], 46),
        close(rae, 1.85, 0.45), at([0.5, 4.6, 5.6], [-0.3, 0.9, 0], 44)]
    },
    lying: {
      set: 'night',
      act(t, o) {
        nightBed.at(0, -0.4, 0, 0, 1.5);
        me.put(0, 1.0, 0); me.root.rotation.order = 'YXZ'; me.root.rotation.x = -Math.PI / 2; me.root.position.y = 1.0;
        me.stance({}); me.gesture(t, 'rest', 'rest'); me.face(o.m || 'nervous', t, { sweat: o.sweat });
        blanket.at(0, 0.2, 0, 1.15);
      },
      cams: () => [at([2.4, 4.4, 2.4], [0, 1.1, -0.7], 40), at([0.2, 4.6, 0.3], [0, 1.2, -1.2], 34), at([-2.8, 3.2, 1.6], [0, 1.1, -0.8], 40)]
    },
    ring: {
      set: 'bed',
      act(t) { const j = Math.sin(t * 40) * 0.05; table.at(0, 1.4, 0); phone.at(j, 1.4, j * 3, 1.03, 2); },
      cams: () => [at([0.4, 2.4, 3.6], [0, 1.4, 1.4], 30)]
    },
    jar: {
      set: 'night',
      act(t, o, u) {
        table.at(0, 1, 0); jar.at(0, 1, 0, 1.02);
        const n = Math.min(coins.length, Math.floor(o.from + u * o.rate));
        for (let i = 0; i < n; i++) coins[i].at((i % 3 - 1) * 0.22, 1 + ((i * 7) % 3 - 1) * 0.08, 0, 1.08 + Math.floor(i / 3) * 0.085);
        if (o.drop && n < coins.length) coins[n].at(0, 1, 0, 2.6 - ((u * o.rate) % 1) * 1.2);
        if (o.broken) for (let i = 0; i < coins.length; i++) { const a = i * 2.4, r = Math.min(1.5, u * (1 + (i % 4) * 0.4)); coins[i].at(Math.cos(a) * r, 1 + Math.sin(a) * r, 0, 1.1 + Math.max(0, u * 2 - u * u * 2.4)); }
      },
      cams: () => [at([0.6, 2.1, 4.0], [0, 1.55, 1], 34), at([-1.2, 2.6, 3.4], [0, 1.45, 1], 34)]
    },
    trumpet: {
      set: 'town',
      act(t, o) {
        neighbor.put(0.9, -3.6, -0.5); neighbor.stance({}); neighbor.gesture(t, 'sip', 'sip'); neighbor.face('calm', t, {});
        trumpet.at(0.75, -3.15, -0.5, 2.15);
        me.put(-1.0, -3.4, 0.6); me.stance({}); me.gesture(t, 'rest', 'rest'); me.face('grin', t, {});
        W.town(t, { z: -3.5, sun: 1 });
      },
      cams: () => [at([2.4, 2.4, 2.0], [0, 1.8, -3.5], 44)]
    },
    wind: {
      set: 'coast',
      act(t, o, u) {
        easels.forEach((e, i) => { e.at(-3 + i * 2, -0.4, 0); e.rotation.z = Math.sin(t * 7 + i) * 0.18; });
        brolly.at(-3 + u * 1.5, -1.2, 0, 2.4 + u * 0.3, 0.9); brolly.rotation.z = u * 4;
        deck.at(2.2 - u, 2.2, u * 3, 0.4 + Math.abs(Math.sin(u * 2)) * 0.5, 1.2); deck.rotation.z = u * 3;
        W.coast(t, o.w); pour(t, 0, 2);
      },
      cams: () => [at([0.5, 1.2, 6.5], [0, 2.0, 0], 46)]
    },
    grab: {
      set: 'coast',
      act(t, o) {
        easels[0].at(0, 0, 0); easels[0].rotation.z = Math.sin(t * 8) * 0.07;
        rae.put(1.35, 0, -Math.PI / 2); rae.stance({ lean: 0.15 }); rae.gesture(t, 'reach', 'reach'); rae.face(o.rm || 'grit', t, {});
        if (o.both) { me.put(-1.35, 0, Math.PI / 2); me.stance({ lean: 0.15 }); me.gesture(t, 'reach', 'reach'); me.face(o.m || 'grit', t, { sweat: 1 }); }
        W.coast(t, o.w); pour(t, 0, 1.5);
      },
      cams: () => [at([0.4, 1.8, 5.2], [0, 1.6, 0], 40), at([1.8, 2.6, 4.2], [0, 1.6, 0], 40)]
    },
    crawl: {
      set: 'coast',
      act(t, o, u) {
        easels[0].at(1.8, 0, 0); rae.put(2.7, 0, -Math.PI / 2); rae.stance({}); rae.gesture(t, 'reach', 'reach'); rae.face('grit', t, {});
        me.put(-2.2 + u * 0.4, 0.6, Math.PI / 2); me.root.rotation.order = 'YXZ'; me.root.rotation.x = 1.2; me.root.position.y = 0.3;
        me.stance({ walk: u * 0.8 }); me.gesture(t, 'reach', 'reach'); me.face('grit', t, { sweat: 1 });
        W.coast(t, o.w); pour(t, 0, 1.5);
      },
      cams: () => [at([0.3, 1.0, 5.6], [0, 1.1, 0.4], 42)]
    },
    shoe: {
      set: 'coast',
      act(t, o, u) { shoe.at(-0.7 + u * 0.5, 1.5, 1.35, 0, 1.8); W.coast(t, o.w); pour(t, 0, 1.5); },
      cams: () => [at([0.2, 0.9, 4.4], [-0.4, 0.3, 1.5], 30)]
    },
    lady: {
      set: 'coast',
      act(t, o) {
        easels[0].at(0, 0, 0);
        lady.put(-1.2, 0.5, 0.9); lady.stance({}); lady.gesture(t, 'rest', o.g || 'think'); lady.face('calm', t, {});
        rae.put(1.3, 0.1, -0.5); rae.stance({}); rae.gesture(t, 'rest', 'rest'); rae.face('happy', t, {});
        W.coast(t, o.w);
      },
      cams: () => [at([1.4, 2.2, 5.4], [0, 1.6, 0], 42), at([-2.8, 2.3, 4.0], [0, 1.5, 0], 42)]
    },
    park: {
      set: 'park',
      act(t, o) {
        bench.at(0, 0, 0);
        me.put(-1.05, 0, 0.15); me.stance({ sit: 1, seat: 0.6 }); me.gesture(t, 'rest', o.g || 'rest'); me.face(o.m || 'calm', t, {});
        rae.put(1.05, 0, -0.15); rae.stance({ sit: 1, seat: 0.6 }); rae.gesture(t, 'rest', 'rest'); rae.face('calm', t, {});
        W.park(t, o.w);
      },
      cams: () => [at([2.8, 1.9, 4.2], [0, 1.3, 0], 40), close(me, 1.85, -0.4), at([-2.8, 0.8, 3.8], [0, 1.5, 0], 42)]
    }
  };

  // ---------- timeline: [anchor, fallback, stage, options] ----------
  const STORM = { cloud: 1, rain: 1, hail: 0.6, flash: 1 };
  const SOFT = { cloud: 0.6, rain: 0.5 };
  const SUN = { sun: 1 };
  const SCENES = [
    ['A soft smile brings sun', 0.0935, 'town', { m: 'happy', w: SUN }],
    ['A real laugh', 0.0958, 'town', { m: 'grin', w: SUN }],
    ['Boredom gives you', 0.1012, 'town', { m: 'bored', w: { cloud: 1 } }],
    ['Worry brings fog', 0.1075, 'town', { m: 'nervous', w: { fog: 1 } }],
    ['Embarrassment', 0.1089, 'town', { m: 'side', w: { cloud: 0.8, hail: 0.5 } }],
    ['Anger brings thunder', 0.1125, 'town', { m: 'angry', w: STORM }],
    ['Then your phone rings', 0.1165, 'ring', {}],
    ['It is your mother', 0.1183, 'bed', { m: 'nervous', g: 'rest' }],
    ['like a coin dropped', 0.3519, 'jar', { from: 3, rate: 1, drop: 1 }],
    ['You smile when your neighbor', 0.3374, 'trumpet', {}],
    ['By Wednesday the jar', 0.4070, 'jar', { from: 24, rate: 1, drop: 1 }],
    ['You can feel it when you climb', 0.4115, 'town', { walk: 1, m: 'nervous', w: { cloud: 0.2, sun: 1 } }],
    ['A woman with silver glasses', 0.4842, 'lady', { w: SUN }],
    ['The jar breaks', 0.5303, 'jar', { from: 0, rate: 0, broken: 1 }],
    ['It does not start with rain', 0.5316, 'show', { m: 'shock', rm: 'shock', w: { cloud: 1 } }],
    ['The wind takes an umbrella', 0.5533, 'wind', { w: STORM }],
    ['And Rae does not run', 0.5646, 'grab', { w: STORM }],
    ['So you crawl', 0.6296, 'crawl', { w: STORM }],
    ['and you lose one shoe', 0.6373, 'shoe', { w: STORM }],
    ['You reach the easel', 0.6409, 'grab', { both: 1, w: STORM }],
    ['The silver glasses woman', 0.7236, 'lady', { g: 'hold', w: { cloud: 0.4, rain: 0.15 } }],
    ['The monster outside your window', 0.0000, 'storm', {}],
    ['You are twenty years old', 0.0050, 'lying', {}],
    ['when you were sure', 0.0348, 'memory', {}],
    ['Tonight you try something new', 0.0479, 'lying', { m: 'sleepy' }],
    ['You stare at the ceiling', 0.0614, 'lying', { m: 'side', g: 'think' }],
    ['By sunrise you have done', 0.0790, 'bed', { m: 'think' }],
    ['Your mother lives across town', 0.1369, 'porch', {}],
    ['In the kitchen she sets down', 0.1626, 'kitchen', { who: 'mum' }],
    ['there is only one rule', 0.1694, 'kitchen', { who: 'mum', mm: 'calm', g2: 'point' }],
    ['She explains it slowly', 0.1802, 'kitchen', { who: 'mum', g2: 'fist' }],
    ['You ask how she knows', 0.2082, 'kitchen', { who: 'me', m: 'think', toast: 1 }],
    ['For two whole weeks', 0.2154, 'town', { walk: 1, m: 'smug', w: SUN }],
    ['You frown gently', 0.2209, 'town', { m: 'side', w: SOFT }],
    ['You think about warm bread', 0.2290, 'bakery', {}],
    ['You learn that weather has manners', 0.2349, 'town', { m: 'grin', w: SUN }],
    ['And you love it', 0.2480, 'town', { walk: 1, w: SUN }],
    ['Your manager at the coffee bar', 0.2728, 'cafe', { who: 'boss' }],
    ['You were up half the night', 0.2949, 'cafe', { m: 'sleepy' }],
    ['you stretch your mouth', 0.3026, 'cafe', { m: 'grin' }],
    ['The sun comes out', 0.3076, 'town', { m: 'smug', w: SUN }],
    ['So you do it again', 0.3266, 'cafe', { m: 'grin', who: 'boss', g2: 'point' }],
    ['Then there is Rae', 0.3550, 'stall', { rm: 'happy', who: 'rae' }],
    ['She hands you a coffee', 0.3826, 'stall', { who: 'rae' }],
    ['So you give her your biggest smile', 0.4020, 'stall', { m: 'grin', who: 'me' }],
    ['Old Mrs', 0.4151, 'bakery', { m: 'grin' }],
    ['On Thursday night', 0.4318, 'night', { m: 'grin', g2: 'hold' }],
    ['Then she says that is wonderful', 0.4485, 'memory', { g: 'hold' }],
    ['You barely notice', 0.4621, 'night', { m: 'grin', g2: 'hold' }],
    ['Saturday arrives golden', 0.4720, 'show', { m: 'happy', w: SUN }],
    ['Dorsey appears at your shoulder', 0.4991, 'show', { boss: 1, m: 'shock', sweat: 1, w: SUN }],
    ['You mind enormously', 0.5126, 'show', { boss: 1, m: 'grit', sweat: 1, w: { cloud: 0.3, sun: 0.6 } }],
    ['Then the first bolt comes down', 0.5425, 'show', { m: 'shock', rm: 'shock', storm: 1, w: STORM }],
    ['You know exactly what would stop', 0.5745, 'show', { m: 'grin', rm: 'nervous', storm: 1, sweat: 1, w: STORM }],
    ['Here is the truth about you', 0.6003, 'show', { m: 'nervous', rm: 'grit', storm: 1, down: 1, sweat: 1, w: STORM }],
    ['But Rae is losing her grip', 0.6269, 'show', { m: 'grit', rm: 'grit', storm: 1, down: 1, mx: -1.6, mz: 0.6, w: STORM }],
    ['It is such an easy question', 0.6518, 'show', { m: 'nervous', rm: 'nervous', storm: 1, mx: -1.6, mz: 0.4, w: STORM }],
    ['You say no', 0.6626, 'show', { m: 'sad', rm: 'shock', storm: 1, mx: -1.6, mz: 0.4, w: STORM }],
    ['And the sky lets go', 0.6888, 'show', { m: 'sad', rm: 'calm', mx: -1.6, mz: 0.4, w: SOFT }],
    ['Dorsey asks about Sunday', 0.7353, 'show', { boss: 1, m: 'bored', w: { cloud: 0.5 } }],
    ['By evening it is over', 0.7498, 'park', { m: 'calm', w: {} }],
    ['So why can you still hear thunder', 0.7687, 'park', { m: 'shock', w: {} }],
    ['across town there is one black cloud', 0.7782, 'porch', { w: STORM }],
    ['you are remembering every storm', 0.7873, 'memory', {}],
    ['It was never looking for you', 0.8107, 'night', { m: 'shock' }],
    ['She did not read that rule', 0.8148, 'memory', {}],
    ['You are not good at running', 0.8320, 'street', { w: STORM }],
    ['Every window is dark', 0.8460, 'porch', { w: STORM }],
    ['there she is at the kitchen table', 0.8500, 'kitchen', { mm: 'sad' }],
    ['she begins to smile', 0.8618, 'kitchen', { mm: 'happy' }],
    ['You sit down across from her', 0.8636, 'kitchen', { who: 'me', mm: 'nervous' }],
    ['Her chin wobbles', 0.8884, 'kitchen', { mm: 'sad' }],
    ['And she cries', 0.8961, 'kitchen', { m: 'sad', mm: 'sad' }],
    ['It rains on both of you', 0.9201, 'porch', { m: 'sad', w: { cloud: 1, rain: 1 } }],
    ['In the morning the whole town', 0.9313, 'town', { m: 'happy', w: SUN }],
    ['She makes toast', 0.9404, 'kitchen', { who: 'mum', mm: 'side', toast: 1 }],
    ['Then she laughs', 0.9548, 'kitchen', { m: 'grin', mm: 'grin', toast: 1 }],
    ['You still get it wrong', 0.9625, 'stall', { rm: 'happy', who: 'rae' }],
    ['when the thunder comes now', 0.9828, 'night', { m: 'calm', g2: 'hold' }],
    ['Then you wait for the true answer', 0.9968, 'night', { m: 'happy', g2: 'hold' }]
  ];

  // ---------- build cuts of about 2.6 s ----------
  const END = typeof AUDIO_DUR !== 'undefined' ? AUDIO_DUR + 1.0 : 915;
  SCENES.sort((p, q) => p[1] - q[1]);
  const starts = SCENES.map(([a, f]) => L.at(a, f));
  const shots = [], used = {};
  SCENES.forEach(([a, f, name, opts], i) => {
    const st = STAGE[name], cams = st.cams();
    const from = starts[i], to = i + 1 < SCENES.length ? starts[i + 1] : END;
    const n = Math.max(1, Math.round((to - from) / 2.6));
    for (let k = 0; k < n; k++) {
      used[name] = (used[name] || 0) + 1;
      const cam = cams[used[name] % cams.length];
      const a0 = i + k === 0 ? 0 : from + (to - from) * k / n;
      shots.push({ t: a0, set: SET[st.set], act: t => st.act(t, opts, t - a0), cams: [cam] });
    }
  });
  L.film(shots, { maxShot: 60 });
}
