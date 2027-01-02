const L = KIT(LOOK.init());
const D = DIRECTOR(L);
{
  const T = L.tools;

  // @kit keyRing
  // @doc L.keyRing(): brass house key ring with dark navy leather fob; use .at(x,z,ry,y,s) or holdProp
  L.keyRing = () => {
    const T = L.tools;
    return T.prop(p => {
      T.torus(p, 0.085, 0.015, '#d4a644', 0, 0.02, 0, 0.012);
      const fob = T.box(p, 0.095, 0.022, 0.16, '#283655', -0.09, 0.016, 0.10, 0.012, 0.015);
      fob.rotation.y = 0.45;
      T.ball(p, 0.018, '#f0d88c', -0.07, 0.03, 0.055, 0);
      const k1 = T.box(p, 0.042, 0.012, 0.19, '#e0b84f', 0.055, 0.016, 0.11, 0.01, 0.004);
      k1.rotation.y = -0.35;
      T.box(p, 0.018, 0.012, 0.025, '#e0b84f', 0.095, 0.016, 0.175, 0.008, 0);
      const k2 = T.box(p, 0.036, 0.012, 0.165, '#c4c9d4', 0.005, 0.014, 0.135, 0.01, 0.004);
      k2.rotation.y = 0.08;
      T.box(p, 0.018, 0.012, 0.024, '#c4c9d4', 0.025, 0.014, 0.19, 0.008, 0);
      const k3 = T.box(p, 0.034, 0.012, 0.145, '#b88635', -0.045, 0.014, 0.115, 0.01, 0.004);
      k3.rotation.y = 0.42;
    }, 0.14);
  };
  // @end

  // @kit croissant
  // @doc L.croissant(): flaky golden crescent pastry; use .at(x,z,ry,y,s) or holdProp
  L.croissant = () => {
    const T = L.tools;
    return T.prop(p => {
      const cols = ['#c47a32', '#d98f3f', '#e5a452', '#d98f3f', '#bf742c'];
      const offs = [
        [-0.14, 0.04, 0.048, -0.58],
        [-0.07, 0.005, 0.064, -0.28],
        [0.0, -0.01, 0.074, 0.0],
        [0.07, 0.005, 0.064, 0.28],
        [0.14, 0.04, 0.048, 0.58]
      ];
      offs.forEach(([ox, oz, r, ry], i) => {
        const s = T.ball(p, r, cols[i], ox, r * 0.85, oz, 0.014);
        s.scale.set(1.05, 0.82, 1.35);
        s.rotation.y = ry;
      });
      T.ball(p, 0.032, '#a85f20', -0.185, 0.03, 0.085, 0.01);
      T.ball(p, 0.032, '#a85f20', 0.185, 0.03, 0.085, 0.01);
    }, 0.18);
  };
  // @end

  // @kit kettle
  // @doc L.kettle(): brushed steel stovetop kettle with walnut handle and subtle steam; call .steam(t) each frame
  L.kettle = () => {
    const T = L.tools;
    const g = T.prop(p => {
      T.cyl(p, 0.145, 0.19, 0.21, '#b8c2cc', 0, 0.105, 0, 0.018);
      T.cyl(p, 0.105, 0.145, 0.06, '#d0d8e0', 0, 0.23, 0, 0.016);
      T.cyl(p, 0.085, 0.085, 0.02, '#4f3a2c', 0, 0.27, 0, 0.012);
      T.ball(p, 0.026, '#3b2b20', 0, 0.295, 0, 0.012);
      const arch = T.torus(p, 0.145, 0.018, '#2b303a', 0, 0.295, 0, 0.01);
      arch.rotation.y = Math.PI / 2;
      T.box(p, 0.044, 0.036, 0.14, '#5a3c29', 0, 0.435, 0, 0.012, 0.012);
      const spout = T.cyl(p, 0.02, 0.038, 0.18, '#c7d0d8', 0, 0.16, 0.17, 0.014);
      spout.rotation.x = 0.85;
      T.ball(p, 0.02, '#b8443e', 0, 0.235, 0.245, 0.01);
    }, 0.22);
    const puffs = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xf6f8fb, transparent: true, opacity: 0.42, depthWrite: false })
      );
      g.add(m);
      puffs.push(m);
    }
    g.steam = t => {
      puffs.forEach((m, i) => {
        const ph = (t * 0.72 + i * 0.33) % 1;
        m.position.set(Math.sin(t * 2.2 + i * 2) * 0.035 * ph, 0.25 + ph * 0.42, 0.24 + ph * 0.08);
        const s = 0.65 + ph * 1.45;
        m.scale.set(s, s, s);
        m.material.opacity = (1 - ph) * 0.45;
      });
    };
    return g;
  };
  // @end

  // @kit cardboardBox
  // @doc L.cardboardBox(): weathered corrugated delivery box with open flaps for porch or storage; .at(x,z,ry,y,s)
  L.cardboardBox = () => {
    const T = L.tools;
    return T.prop(p => {
      T.box(p, 0.68, 0.42, 0.56, '#231c18', 0, 0.22, -0.02, 0, 0);
      T.box(p, 0.74, 0.04, 0.62, '#997149', 0, 0.02, 0, 0.015, 0);
      T.box(p, 0.04, 0.48, 0.62, '#ad8256', -0.35, 0.24, 0, 0.015, 0);
      T.box(p, 0.04, 0.48, 0.62, '#9e764d', 0.35, 0.24, 0, 0.015, 0);
      T.box(p, 0.74, 0.48, 0.04, '#8d6640', 0, 0.24, -0.29, 0.015, 0);
      T.box(p, 0.74, 0.04, 0.62, '#b58b5e', 0, 0.48, 0, 0.015, 0);
      T.box(p, 0.75, 0.008, 0.09, '#d6c196', 0, 0.504, 0, 0, 0);
      const lf = T.box(p, 0.03, 0.44, 0.24, '#b88d60', -0.43, 0.24, 0.38, 0.014, 0);
      lf.rotation.y = -0.62;
      const rf = T.box(p, 0.03, 0.44, 0.24, '#a67d53', 0.43, 0.24, 0.38, 0.014, 0);
      rf.rotation.y = 0.58;
      T.box(p, 0.748, 0.085, 0.628, '#664a2e', 0, 0.045, 0, 0, 0);
      T.box(p, 0.16, 0.11, 0.012, '#e6dfd1', -0.374, 0.31, 0.08, 0.006, 0);
    }, 0.45);
  };
  // @end

  // @kit fernPot
  // @doc L.fernPot(): terracotta planter filled with soft arching deep-green fern fronds; .at(x,z,ry,y,s)
  L.fernPot = () => {
    const T = L.tools;
    return T.prop(p => {
      T.cyl(p, 0.22, 0.15, 0.29, '#b56343', 0, 0.145, 0, 0.012);
      T.cyl(p, 0.245, 0.23, 0.055, '#c46f4c', 0, 0.29, 0, 0.012);
      T.cyl(p, 0.20, 0.20, 0.025, '#3c2a1e', 0, 0.305, 0, 0);
      const greens = ['#2f6b47', '#3a7d52', '#4c8f5e', '#26593b'];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + (i % 2) * 0.2;
        const holder = new THREE.Group();
        holder.position.set(0, 0.31, 0);
        holder.rotation.y = a;
        const stem = T.ball(holder, 0.09, greens[i % 4], 0, 0.14, 0.18, 0.006);
        stem.scale.set(0.62, 0.22, 2.2);
        stem.rotation.x = -0.38 - (i % 3) * 0.12;
        const tip = T.ball(holder, 0.072, greens[(i + 1) % 4], 0, 0.22, 0.34, 0.005);
        tip.scale.set(0.55, 0.18, 1.85);
        tip.rotation.x = 0.15 + (i % 2) * 0.14;
        p.add(holder);
      }
    }, 0.25);
  };
  // @end

  // @kit doormat
  // @doc L.doormat(): woven coir entry mat with dark navy border trim; .at(x,z,ry,y,s)
  L.doormat = () => {
    const T = L.tools;
    return T.prop(p => {
      T.box(p, 1.08, 0.026, 0.62, '#2d3344', 0, 0.013, 0, 0.012, 0.01);
      T.box(p, 0.96, 0.032, 0.50, '#a37f53', 0, 0.016, 0, 0, 0.008);
      for (let i = -3; i <= 3; i++) {
        T.box(p, 0.88, 0.035, 0.012, '#7d5f3c', 0, 0.017, i * 0.062, 0, 0);
      }
    }, 0);
  };
  // @end

  // @kit milkCrate
  // @doc L.milkCrate(): slate-navy utility crate with rolled newspaper; .at(x,z,ry,y,s)
  L.milkCrate = () => {
    const T = L.tools;
    return T.prop(p => {
      T.box(p, 0.44, 0.34, 0.36, '#364459', 0, 0.17, 0, 0.016, 0.015);
      for (let i = 0; i < 3; i++) {
        T.box(p, 0.36, 0.045, 0.372, '#232c3b', 0, 0.09 + i * 0.085, 0, 0, 0);
      }
      const paper = T.cyl(p, 0.045, 0.045, 0.32, '#dcd5c7', -0.06, 0.36, 0.03, 0.01);
      paper.rotation.z = 0.55;
      paper.rotation.x = 0.25;
      T.cyl(p, 0.09, 0.07, 0.18, '#a65e41', 0.1, 0.41, -0.04, 0.012);
    }, 0.28);
  };
  // @end

  // @kit waterCan
  // @doc L.waterCan(): muted sage metal garden watering can; .at(x,z,ry,y,s)
  L.waterCan = () => {
    const T = L.tools;
    return T.prop(p => {
      T.cyl(p, 0.12, 0.135, 0.26, '#5f7f6b', 0, 0.13, 0, 0.015);
      const spout = T.cyl(p, 0.018, 0.032, 0.28, '#5f7f6b', 0, 0.18, 0.18, 0.012);
      spout.rotation.x = 0.88;
      const rose = T.cyl(p, 0.042, 0.022, 0.04, '#b8a06a', 0, 0.275, 0.285, 0.012);
      rose.rotation.x = 0.88;
      const h = T.torus(p, 0.11, 0.016, '#486151', 0, 0.15, -0.11, 0.01);
      h.rotation.y = Math.PI / 2;
    }, 0.2);
  };
  // @end

  // @kit trashBin
  // @doc L.trashBin(): matte charcoal wheeled outdoor bin with ribbed lid; .at(x,z,ry,y,s)
  L.trashBin = () => {
    const T = L.tools;
    return T.prop(p => {
      T.box(p, 0.62, 0.88, 0.62, '#3a414d', 0, 0.48, 0, 0.018, 0.03);
      T.box(p, 0.66, 0.09, 0.66, '#2a303a', 0, 0.94, 0, 0.018, 0.025);
      T.box(p, 0.46, 0.035, 0.06, '#525b6b', 0, 0.99, -0.05, 0.01, 0);
      T.cyl(p, 0.11, 0.11, 0.07, '#1d2129', -0.32, 0.11, -0.22, 0.012).rotation.z = Math.PI / 2;
      T.cyl(p, 0.11, 0.11, 0.07, '#1d2129', 0.32, 0.11, -0.22, 0.012).rotation.z = Math.PI / 2;
    }, 0.38);
  };
  // @end

  // @kit ceramicDish
  // @doc L.ceramicDish(): shallow glazed cream catch-all dish for keys or trinkets; .at(x,z,ry,y,s)
  L.ceramicDish = () => {
    const T = L.tools;
    return T.prop(p => {
      T.cyl(p, 0.24, 0.16, 0.048, '#e6dfd1', 0, 0.024, 0, 0.014);
      T.cyl(p, 0.20, 0.15, 0.038, '#536e82', 0, 0.036, 0, 0);
      T.torus(p, 0.23, 0.012, '#c89b60', 0, 0.048, 0, 0.008).rotation.x = Math.PI / 2;
    }, 0.22);
  };
  // @end

  // @kit towelFold
  // @doc L.towelFold(): folded warm cream linen towel with woven stripe trim; .at(x,z,ry,y,s)
  L.towelFold = () => {
    const T = L.tools;
    return T.prop(p => {
      T.box(p, 0.88, 0.06, 0.68, '#ddd4c3', 0, 0.03, 0, 0.015, 0.025);
      T.box(p, 0.89, 0.022, 0.09, '#b85c48', 0, 0.035, 0.2, 0, 0);
      T.box(p, 0.89, 0.022, 0.04, '#3e5369', 0, 0.035, 0.12, 0, 0);
    }, 0.3);
  };
  // @end

  // @kit stickyNote
  // @doc L.stickyNote(): warm cream reminder note card with minimal key icon doodle; .at(x,z,ry,y,s)
  L.stickyNote = () => {
    const T = L.tools;
    return T.prop(p => {
      const c = T.card(p, 0.24, 0.24, 128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#f2da83';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#dec05c';
        ctx.fillRect(0, 0, w, 18);
        ctx.strokeStyle = '#22185c';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(46, 56, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(60, 68);
        ctx.lineTo(96, 98);
        ctx.moveTo(80, 85);
        ctx.lineTo(72, 95);
        ctx.moveTo(90, 93);
        ctx.lineTo(82, 103);
        ctx.stroke();
      }, 0, 0.008, 0);
      c.rotation.x = -Math.PI / 2;
    }, 0);
  };
  // @end

  // @kit lightBeam
  // @doc L.lightBeam(): soft translucent warm flashlight cone pointing along +z from origin; .at(x,z,ry,y,s)
  L.lightBeam = () => {
    const T = L.tools;
    return T.prop(p => {
      const geo = new THREE.ConeGeometry(0.85, 2.8, 20, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffeeb0,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const cone = new THREE.Mesh(geo, mat);
      cone.rotation.x = -Math.PI / 2; // tip at z=0, wide mouth at +z
      cone.position.set(0, 0, 1.4);
      p.add(cone);
      const core = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 2.6, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfff7d6,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      core.rotation.x = -Math.PI / 2;
      core.position.set(0, 0, 1.3);
      p.add(core);
    }, 0);
  };
  // @end

  // --- Shared sets ---
  const bedSet = L.bedroom();
  const parkSet = L.sunsetPark();
  const kitchenSet = L.kitchen();

  // FIX #1: Full 360-degree twilight sky dome on parkSet so side-tracking never shows black
  {
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 256;
    const ctx = sc.getContext('2d');
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0.0, '#4a4582');
    gr.addColorStop(0.28, '#9c638a');
    gr.addColorStop(0.46, '#ed977a');
    gr.addColorStop(0.58, '#ffd29e');
    gr.addColorStop(0.75, '#4c577d');
    gr.addColorStop(1.0, '#363f5e');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 512, 256);
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 28, 18),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    parkSet.add(dome);
  }

  // Soft radial glow texture (used behind porch lantern — zero flat yellow sticker over door)
  const makeGlowTex = (inner = 'rgba(255,216,130,0.48)', outer = 'rgba(255,216,130,0)') => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.55, inner.replace(/[\d.]+\)$/, '0.18)'));
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  };

  // Custom bespoke night porch (exact contact heights: ground 0.0, step1 0.22, step2 0.44, deck 0.66)
  const buildPorchSet = () => {
    const set = T.newSet();
    set.userData.sun = true;
    set.userData.sunPos = [-7, 11, 9];

    // Starry midnight indigo sky dome
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const grad = sctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#12183a');
    grad.addColorStop(0.45, '#1d2552');
    grad.addColorStop(0.75, '#2b3469');
    grad.addColorStop(1.0, '#1e2447');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 85; i++) {
      const sx = T.rnd(i, 1) * 512;
      const sy = T.rnd(i, 2) * 145;
      const sr = 0.8 + T.rnd(i, 3) * 1.4;
      sctx.fillStyle = i % 7 === 0 ? '#ffe7a6' : '#dfe7ff';
      sctx.globalAlpha = 0.45 + T.rnd(i, 4) * 0.5;
      sctx.beginPath();
      sctx.arc(sx, sy, sr, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.globalAlpha = 1;
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    set.add(new THREE.Mesh(
      new THREE.SphereGeometry(52, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    ));

    // Soft moon
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4ecd0, fog: false })
    );
    moon.position.set(-14, 18, -28);
    moon.lookAt(0, 0, 0);
    set.add(moon);

    // Ground concrete, lawns, walkway, curb & street
    T.box(set, 32, 0.2, 26, '#363b52', 0, -0.1, 4, 0, 0);
    T.box(set, 12, 0.04, 7.6, '#283e3b', -7.4, 0.0, 1.5, 0, 0);
    T.box(set, 12, 0.04, 7.6, '#283e3b', 7.4, 0.0, 1.5, 0, 0);
    T.box(set, 2.8, 0.02, 5.6, '#5a5e72', 0, -0.005, 2.6, 0, 0);
    for (let i = 0; i < 6; i++) {
      T.box(set, 2.82, 0.022, 0.04, '#3e4254', 0, -0.004, 0.3 + i * 0.92, 0, 0);
    }
    T.box(set, 32, 0.14, 0.26, '#4d5266', 0, 0.04, 5.45, 0, 0);
    T.box(set, 32, 0.06, 12, '#222638', 0, -0.06, 11.4, 0, 0);

    // Brick house facade
    T.box(set, 9.6, 7.6, 2.4, '#6e433d', 0, 3.8, -4.35, 0, 0);
    for (let r = 0; r < 14; r++) {
      T.box(set, 9.5, 0.03, 0.02, '#53302b', 0, 0.95 + r * 0.42, -3.14, 0, 0);
    }
    T.box(set, 9.7, 0.72, 2.5, '#424658', 0, 0.36, -4.35, 0, 0);

    // Porch deck (top y = 0.66) & dark under-step cavity
    T.box(set, 6.8, 0.14, 2.3, '#5c524f', 0, 0.59, -2.26, 0.015, 0);
    T.box(set, 6.4, 0.56, 0.12, '#101222', 0, 0.28, -2.15, 0, 0);
    [-3.1, -2.75, -2.4, -2.05, -1.7, -1.42, 1.42, 1.66, 2.98, 3.2].forEach(sx => {
      T.box(set, 0.12, 0.54, 0.06, '#38302f', sx, 0.27, -1.16, 0.01, 0);
    });
    T.box(set, 6.8, 0.08, 0.08, '#463b38', 0, 0.52, -1.16, 0.01, 0);
    T.box(set, 1.9, 0.06, 0.06, '#312826', -2.3, 0.06, -1.16, 0, 0);

    // Wooden porch steps (exact heights 0.22 and 0.44)
    T.box(set, 2.6, 0.22, 0.48, '#665a55', 0, 0.11, -0.39, 0.014, 0.01);
    T.box(set, 2.66, 0.045, 0.52, '#7d6e66', 0, 0.20, -0.39, 0.012, 0.01);
    T.box(set, 2.6, 0.44, 0.48, '#5f534e', 0, 0.22, -0.87, 0.014, 0.01);
    T.box(set, 2.66, 0.045, 0.52, '#7d6e66', 0, 0.42, -0.87, 0.012, 0.01);

    // Front door (clean z-offset spacing to prevent z-fighting/overlap glitches)
    T.box(set, 1.38, 2.55, 0.10, '#cfc6b8', 0, 1.92, -3.11, 0, 0);
    T.box(set, 1.12, 2.34, 0.08, '#2c4a52', 0, 1.83, -3.05, 0.014, 0);
    T.box(set, 0.78, 0.65, 0.04, '#233b42', 0, 2.28, -3.00, 0, 0);
    T.box(set, 0.78, 0.75, 0.04, '#233b42', 0, 1.24, -3.00, 0, 0);
    T.ball(set, 0.055, '#d4a644', 0.42, 1.62, -2.95, 0.01);
    T.box(set, 1.05, 0.28, 0.05, '#ffcf7d', 0, 3.28, -3.06, 0, 0);

    // Left warm window & right night window
    T.box(set, 1.48, 1.62, 0.12, '#cfc6b8', -2.35, 2.32, -3.11, 0, 0);
    T.box(set, 1.22, 1.36, 0.06, '#f0bc6b', -2.35, 2.32, -3.05, 0, 0);
    T.box(set, 0.06, 1.38, 0.08, '#cfc6b8', -2.35, 2.32, -3.02, 0, 0);
    T.box(set, 1.24, 0.06, 0.08, '#cfc6b8', -2.35, 2.32, -3.02, 0, 0);
    T.box(set, 1.62, 0.14, 0.24, '#b8aea0', -2.35, 1.48, -3.04, 0, 0);

    T.box(set, 1.48, 1.62, 0.12, '#cfc6b8', 2.35, 2.32, -3.11, 0, 0);
    T.box(set, 1.22, 1.36, 0.06, '#283659', 2.35, 2.32, -3.05, 0, 0);
    T.box(set, 0.06, 1.38, 0.08, '#cfc6b8', 2.35, 2.32, -3.02, 0, 0);
    T.box(set, 1.24, 0.06, 0.08, '#cfc6b8', 2.35, 2.32, -3.02, 0, 0);
    T.box(set, 1.62, 0.14, 0.24, '#b8aea0', 2.35, 1.48, -3.04, 0, 0);

    // Columns, awning roof & railings
    T.box(set, 0.28, 2.95, 0.28, '#cfc6b8', -3.08, 2.12, -1.25, 0.012, 0);
    T.box(set, 0.28, 2.95, 0.28, '#cfc6b8', 3.08, 2.12, -1.25, 0.012, 0);
    const roof = T.box(set, 7.6, 0.22, 2.9, '#31374d', 0, 3.68, -2.1, 0.014, 0);
    roof.rotation.x = 0.16;
    [-2.2, 2.2].forEach(rx => {
      T.box(set, 1.75, 0.09, 0.12, '#cfc6b8', rx, 1.46, -1.25, 0.01, 0);
      T.box(set, 1.75, 0.06, 0.08, '#b5ac9d', rx, 0.78, -1.25, 0.008, 0);
      for (let i = -3; i <= 3; i++) {
        T.box(set, 0.055, 0.66, 0.055, '#cfc6b8', rx + i * 0.24, 1.12, -1.25, 0, 0);
      }
    });
    [-1.28, 1.28].forEach(sx => {
      T.box(set, 0.10, 0.85, 0.10, '#cfc6b8', sx, 0.42, -0.22, 0.01, 0);
      const hr = T.box(set, 0.09, 0.08, 1.24, '#cfc6b8', sx, 1.12, -0.74, 0.01, 0);
      hr.rotation.x = 0.46;
    });

    // FIX #4: Clean wall-mounted lantern placed cleanly right of door trim + feathered wall glow disc
    const wallGlowMat = new THREE.MeshBasicMaterial({
      map: makeGlowTex('rgba(255,212,120,0.52)'),
      transparent: true,
      depthWrite: false
    });
    const wallGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), wallGlowMat);
    wallGlow.position.set(1.06, 2.40, -3.11);
    set.add(wallGlow);

    const lantern = new THREE.Group();
    lantern.position.set(1.06, 2.48, -2.90);
    T.box(lantern, 0.14, 0.18, 0.06, '#232836', 0, 0.08, -0.20, 0.01, 0);
    T.box(lantern, 0.04, 0.04, 0.24, '#232836', 0, 0.14, -0.07, 0.008, 0);
    T.cyl(lantern, 0.10, 0.16, 0.08, '#232836', 0, 0.06, 0.04, 0.012);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.24, 14), bulbMat);
    glass.position.set(0, -0.09, 0.04);
    lantern.add(glass);
    T.cyl(lantern, 0.11, 0.08, 0.05, '#232836', 0, -0.22, 0.04, 0.012);
    set.add(lantern);

    // Street lamp on far left curb (soft feathered glow disc)
    T.cyl(set, 0.075, 0.11, 4.4, '#272c3c', -2.7, 2.2, 5.1, 0.014);
    T.box(set, 0.42, 0.10, 0.42, '#272c3c', -2.7, 4.45, 5.1, 0.014, 0);
    const slGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.7),
      new THREE.MeshBasicMaterial({ map: makeGlowTex('rgba(255,224,152,0.34)'), transparent: true, depthWrite: false })
    );
    slGlow.position.set(-2.7, 4.18, 5.1);
    slGlow.lookAt(0, 2, 12);
    set.add(slGlow);

    // Mailbox, garden hose, trees
    T.box(set, 0.11, 1.18, 0.11, '#3b3330', -1.85, 0.59, 0.95, 0.012, 0);
    T.box(set, 0.28, 0.26, 0.46, '#2f4557', -1.85, 1.25, 0.95, 0.014, 0.03);
    T.box(set, 0.03, 0.14, 0.08, '#c2463d', -1.69, 1.32, 0.98, 0.006, 0);

    const hose = T.torus(set, 0.24, 0.042, '#3d634a', 3.45, 0.26, -1.25, 0.012);
    hose.rotation.x = Math.PI / 2 - 0.12;
    const hose2 = T.torus(set, 0.17, 0.038, '#32543e', 3.45, 0.30, -1.25, 0.01);
    hose2.rotation.x = Math.PI / 2 - 0.12;

    T.leafTree(set, -5.8, -1.8, 1.15, 11);
    T.leafTree(set, 5.9, -2.0, 1.22, 23);

    // Elongated animated shadow wedges
    const shadowWedge = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.35),
      new THREE.MeshBasicMaterial({ color: 0x0b0e24, transparent: true, opacity: 0.0, depthWrite: false })
    );
    shadowWedge.rotation.x = -Math.PI / 2;
    shadowWedge.position.set(1.2, 0.012, 0.22);
    set.add(shadowWedge);

    const railShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x0b0e24, transparent: true, opacity: 0.0, depthWrite: false })
    );
    railShadow.position.set(2.2, 1.55, -2.98);
    set.add(railShadow);

    // Moth orbiting lantern
    const moth = new THREE.Group();
    T.ball(moth, 0.022, '#e3d8b8', 0, 0, 0, 0);
    const mwL = T.box(moth, 0.055, 0.008, 0.032, '#cfc3a3', -0.032, 0.005, 0, 0, 0);
    const mwR = T.box(moth, 0.055, 0.008, 0.032, '#cfc3a3', 0.032, 0.005, 0, 0, 0);
    set.add(moth);

    const leaf1 = T.box(set, 0.14, 0.012, 0.09, '#a66838', 1.65, 0.014, -0.08, 0.006, 0.01);
    const leaf2 = T.box(set, 0.12, 0.012, 0.08, '#8c4c30', 2.05, 0.014, -0.42, 0.006, 0.01);

    set.userData.setGlow = (level, t) => {
      const lv = Math.max(0.08, Math.min(1, level));
      wallGlowMat.opacity = 0.08 + lv * 0.90;
      wallGlow.scale.setScalar(0.6 + lv * 0.55);
      bulbMat.color.setHex(lv > 0.45 ? 0xffe49c : 0xd9843b);
      shadowWedge.material.opacity = (1 - lv) * 0.50;
      shadowWedge.scale.set(0.75 + (1 - lv) * 0.65, 0.8 + (1 - lv) * 0.85, 1);
      railShadow.material.opacity = (1 - lv) * 0.34;
      const ma = t * 4.4;
      moth.position.set(1.06 + Math.cos(ma) * 0.30, 2.44 + Math.sin(ma * 1.7) * 0.10, -2.84 + Math.sin(ma) * 0.22);
      moth.rotation.y = -ma;
      const flap = Math.sin(t * 28) * 0.55;
      mwL.rotation.z = flap;
      mwR.rotation.z = -flap;
    };
    set.userData.leaves = [leaf1, leaf2];
    set.userData.setGlow(1, 0);
    return set;
  };

  const porchSet = buildPorchSet();

  // Characters & props
  const mc = L.mc();
  const cat = L.cat('#d67b38');
  const keys = L.keyRing();
  const bag = L.paperBag();
  const umb = L.umbrella('#2d4059', false);
  const phone = L.phone();
  const phoneBig = L.phoneInsert();
  const beam = L.lightBeam();
  const croissant = L.croissant();
  const box = L.cardboardBox();
  const doormat = L.doormat();
  const crate = L.milkCrate();
  const waterCan = L.waterCan();
  const trashBin = L.trashBin();
  const fernMain = L.fernPot();
  const fernRight = L.fernPot();
  const fernLeft = L.fernPot();
  const fernDeck = L.fernPot();
  const mug = L.P.cup('#3b526b');
  const bedMug = L.P.cup('#d8cbb8');
  const note = L.stickyNote();
  const kettle = L.kettle();
  const dish = L.ceramicDish();
  const towel = L.towelFold();
  const plate = L.P.plate();

  // Glowing amber eyes inside cardboard box
  const glowEyes = L.prop(p => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd84f });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mat);
    eL.position.set(-0.075, 0.24, 0.16);
    eL.scale.set(1.15, 0.85, 0.6);
    p.add(eL);
    const eR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mat);
    eR.position.set(0.075, 0.24, 0.16);
    eR.scale.set(1.15, 0.85, 0.6);
    p.add(eR);
    p.userData.eyes = [eL, eR];
  }, 0);

  // Exact-height nightstand (top y = 0.62) & kitchen dining table (top y = 0.76)
  const nightstand = L.prop(p => {
    T.box(p, 0.66, 0.62, 0.56, '#7a583b', 0, 0.31, 0, 0.016, 0.02);
    T.box(p, 0.56, 0.19, 0.04, '#8d6746', 0, 0.44, 0.27, 0.012, 0.01);
    T.ball(p, 0.028, '#d4a644', 0, 0.44, 0.31, 0.01);
    T.box(p, 0.56, 0.19, 0.04, '#8d6746', 0, 0.19, 0.27, 0.012, 0.01);
    T.ball(p, 0.028, '#d4a644', 0, 0.19, 0.31, 0.01);
  }, 0.45);

  const kitchenTable = L.prop(p => {
    T.box(p, 1.92, 0.07, 1.06, '#6e4d34', 0, 0.725, 0, 0.016, 0.02);
    [[-0.82, -0.40], [0.82, -0.40], [-0.82, 0.40], [0.82, 0.40]].forEach(([lx, lz]) => {
      T.box(p, 0.09, 0.69, 0.09, '#573d28', lx, 0.345, lz, 0.014, 0.01);
    });
  }, 0.95);

  // FIX #5: Clear sightline porch dressing — ferns sit right/back, NEVER blocking the cat or keys!
  const dressPorch = (t, glow = 1, boxShift = 0) => {
    porchSet.userData.setGlow(glow, t);
    doormat.at(0, -2.42, 0, 0.665, 1.0);
    crate.at(-2.35, -2.15, 0.18, 0.66, 1.0);
    waterCan.at(-2.25, -1.58, 0.75, 0.66, 1.0);
    trashBin.at(3.65, -0.55, -0.3, 0.0, 1.0);
    fernMain.at(2.74, -0.18, 0.25, 0.0, 0.96);   // moved clear to the right edge
    fernRight.at(3.16, -0.96, 1.1, 0.0, 1.08);   // frames far right back
    fernLeft.at(-1.62, -0.42, -0.4, 0.0, 1.02);
    fernDeck.at(-1.12, -2.68, 0.5, 0.66, 0.90);
    box.at(2.26 - boxShift * 0.22, -1.36 + boxShift * 0.34, -0.38, 0.0, 1.0);
    const [l1, l2] = porchSet.userData.leaves;
    l1.position.set(1.65 + boxShift * 0.18, 0.014, -0.04 + Math.sin(t * 2.2) * 0.03);
    l1.rotation.y = 0.4 + Math.sin(t * 1.9) * 0.15;
    l2.position.set(2.05 + boxShift * 0.22, 0.014, -0.46 + boxShift * 0.18);
  };

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  // 24 shots powered by DIRECTOR(L)
  const S = [
    // 1. You were seven when the dark got teeth. — subtle tension push-in wide
    ['You were seven', 0 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.88 - Math.sin(u * 4.2) * 0.12, 0);
    }, D.pushIn([-3.0, 0.92, 3.8], [1.4, 1.25, -1.6], { amount: 0.10, fov: 46 })],

    // 2. Something always waited beneath the porch steps. — low creep push-in
    ['Something always waited', 8 / 156, porchSet, (t, u) => {
      const rustle = Math.sin(u * 11) * 0.06 + clamp01(u * 0.5) * 0.14;
      dressPorch(t, 0.72, rustle);
    }, D.pushIn([1.82, 0.38, 0.82], [2.18, 0.24, -1.35], { amount: 0.12, fov: 38, blur: 8 })],

    // 3. Now you are twenty, renting alone. — calm room reveal pull-back
    ['Now you are twenty', 15 / 156, bedSet, (t, u) => {
      nightstand.at(1.25, -0.25, 0, 0, 1.0);
      bedMug.at(1.12, -0.18, 0.4, 0.62, 0.95);
      keys.at(1.36, -0.32, 0.6, 0.62, 1.05);
      note.at(1.18, -0.44, -0.18, 0.62, 1.0);
      mc.put(0, -0.4, 0.28);
      mc.stance({ sit: true, seat: 0.6, lean: 0.06 + Math.sin(u * 1.4) * 0.03 });
      mc.gesture(t, 'rest', 'reach');
      mc.face('calm', t, { look: 0.35, tilt: 0.04 });
    }, D.pullBack([2.45, 1.72, 2.35], [0.25, 1.32, -0.4], { amount: 0.22, fov: 44 })],

    // 4. Keeping one rule you never break. — deadpan close-up hold
    ['Keeping one rule', 21 / 156, bedSet, (t, u) => {
      nightstand.at(1.25, -0.25, 0, 0, 1.0);
      bedMug.at(1.12, -0.18, 0.4, 0.62, 0.95);
      keys.at(1.36, -0.32, 0.6, 0.62, 1.05);
      mc.put(0, -0.4, 0.12);
      mc.stance({ sit: true, seat: 0.6 });
      mc.gesture(t, 'rest', 'point');
      mc.face('smug', t, { look: 0.12, tilt: 0.06 });
    }, D.preset('deadpan', mc, null, { size: 1.98, yaw: 0.36 })],

    // 5. Never drop your keys after dark. — clue insert push-in on nightstand keys
    ['Never drop your keys', 27 / 156, bedSet, (t, u) => {
      nightstand.at(1.25, -0.25, 0, 0, 1.0);
      bedMug.at(1.10, -0.15, 0.4, 0.62, 0.95);
      note.at(1.22, -0.43, -0.12, 0.62, 1.05);
      const slide = Math.sin(clamp01(u * 0.9) * Math.PI) * 0.04;
      keys.at(1.35 + slide, -0.26, 0.35 + slide * 2, 0.62, 1.15);
      mc.put(0, -0.4, 0.95);
      mc.stance({ sit: true, seat: 0.6, lean: 0.18 });
      mc.gesture(t, 'rest', 'reach');
      mc.face('think', t, { look: 0.4 });
    }, D.insert([1.26, 0.68, -0.28], { offset: [0.68, 0.56, 1.12], mode: 'pushIn', amount: 0.12, fov: 36, blur: 9 })],

    // 6. Tuesday runs late down the park path. — FIX #2: clean natural walkTo + side-track
    ['Tuesday runs late', 33 / 156, parkSet, (t, u) => {
      const q = clamp01(u / 2.6);
      const dist = 3.8;
      const x = lerp(3.2, -0.6, q);
      mc.put(x, 0.25, -Math.PI / 2);
      mc.stance({ walk: q * dist });
      mc.gesture(t, 'hold', 'rest', q * dist); // right arm swings naturally while walking!
      mc.face('bored', t, { look: -0.2 });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.88, upright: true });
      mc.holdProp(umb, 'right', { x: 0.0, y: 0.05, z: -0.02, rx: 1.95, ry: 0.15, s: 0.88 });
    }, D.track(mc, [0.8, 1.75, 4.9], { lookOffset: [0, 1.32, 0], fov: 40 })],

    // 7. Wind tugs your torn grocery bag. — smooth front-3/4 chase-lead track
    ['Wind tugs your', 40 / 156, parkSet, (t, u) => {
      const q = clamp01(u / 2.4);
      const dist = 2.8;
      const x = lerp(0.0, -2.8, q);
      mc.put(x, 0.25, -Math.PI / 2);
      mc.stance({ walk: q * dist, lean: 0.08 + Math.sin(u * 5) * 0.03 });
      mc.gesture(t, 'hold', 'rest', q * dist);
      mc.face('nervous', t, { look: -0.25, sweat: true });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.90, upright: true });
      mc.holdProp(umb, 'right', { x: 0.0, y: 0.05, z: -0.02, rx: 2.0, ry: 0.1, s: 0.88 });
    }, D.track(mc, [-2.9, 1.55, 2.75], { lookOffset: [0, 1.34, 0], fov: 36 })],

    // 8. Your phone flashes one last percent. — FIX #3: MC cleanly hidden behind camera
    ['Your phone flashes', 46 / 156, parkSet, (t, u) => {
      mc.root.visible = false;
      phoneBig.at(0, 0, 0, 1.5, 1.0);
      phoneBig.draw(t, u > 0.7 ? 'shake' : 'locked');
    }, D.insert([0, 1.5, 0], { offset: [0.22, 0.10, 2.25], mode: 'pushIn', amount: 0.08, fov: 34, blur: 12 })],

    // 9. Midnight greets you at the brick steps. — smooth high-to-medium crane arrival
    ['Midnight greets you', 52 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.95, 0);
      const q = clamp01(u / 2.6);
      const dist = Math.hypot(0.6, 2.65);
      mc.put(lerp(-0.55, 0.05, q), lerp(3.2, 0.55, q), Math.PI);
      mc.stance({ walk: q < 1 ? q * dist : null });
      mc.gesture(t, 'hold', 'rest', q < 1 ? q * dist : null);
      mc.face('calm', t, { look: 0 });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.88, upright: true });
      mc.holdProp(umb, 'right', { x: 0.0, y: 0.05, z: -0.02, rx: 1.95, ry: 0.15, s: 0.88 });
    }, D.crane([4.5, 4.1, 5.2], [3.3, 2.3, 3.8], [0.15, 1.25, -1.0], { fov: 44, ease: 'out' })],

    // 10. Cold fingers hunt inside your pocket. — static medium 3/4 hold
    ['Cold fingers hunt', 59 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.92, 0);
      mc.put(0.15, 0.25, 2.55);
      mc.stance({ lean: 0.05 });
      mc.gesture(t, 'hold', 'reach');
      mc.face('side', t, { look: -0.35, sweat: true });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.90, upright: true });
      umb.at(1.18, -0.22, 0.2, 0.22, 0.88);
    }, D.hold([2.15, 1.58, 2.45], [0.15, 1.38, 0.15], { fov: 38 })],

    // 11. Above you, the porch bulb clicks dim. — upward vertical tilt to lantern
    ['Above you', 65 / 156, porchSet, (t, u) => {
      const flick = u < 0.8 ? 0.95 : u < 1.05 ? 0.15 : u < 1.25 ? 0.85 : u < 1.45 ? 0.12 : 0.28;
      dressPorch(t, flick, 0);
      mc.put(0.15, 0.25, 2.55);
      mc.gesture(t, 'hold', 'rest');
      mc.face('shock', t, { look: 0 });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.90, upright: true });
    }, D.tilt([0.1, 1.45, -0.85], [0.65, 1.95, -2.9], [1.06, 2.46, -2.9], { fov: 36, blur: 9, ease: 'snap' })],

    // 12. Long shadows crawl across the bricks. — pull-back reveal widening the shadows
    ['Long shadows crawl', 72 / 156, porchSet, (t, u) => {
      const dim = lerp(0.45, 0.12, clamp01(u * 0.65));
      dressPorch(t, dim, 0);
      mc.put(0.25, 0.22, 2.15);
      mc.stance({ lean: -0.04 });
      mc.gesture(t, 'hold', 'fist');
      mc.face('shock', t, { look: 0.45, sweat: true });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.90, upright: true });
    }, D.pullBack([-3.1, 1.58, 2.35], [0.85, 1.28, -1.1], { amount: 0.22, fov: 46 })],

    // 13. Something scrapes underneath the wooden boards. — low creeping hold
    ['Something scrapes', 78 / 156, porchSet, (t, u) => {
      const jolt = u < 0.5 ? u * 0.5 : u < 0.85 ? 0.25 + (u - 0.5) * 0.9 : 0.58 + Math.sin(u * 9) * 0.05;
      dressPorch(t, 0.18, clamp01(jolt));
    }, D.pushIn([1.05, 0.36, 1.05], [2.25, 0.24, -1.25], { amount: 0.10, fov: 38, blur: 8 })],

    // 14. You flinch, and the brass keys slip. — Dutch tilt + damped shake impact!
    ['You flinch', 84 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.22, 0.6);
      mc.put(0.55, 0.18, 1.95);
      mc.stance({ lean: -0.10 });
      mc.gesture(t, 'hold', 'reach');
      mc.face('shock', t, { look: 0.35, sweat: true });
      mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.88, upright: true });
      const drop = clamp01(u * 0.85);
      keys.at(lerp(0.88, 1.28, drop), lerp(0.18, -0.04, drop), drop * 5.2, lerp(1.18, 0.26, drop * drop), 1.15);
    }, D.preset('impact', [2.2, 1.38, 1.95], [0.78, 1.0, 0.08], { roll: 0.10, fov: 38, shake: { amp: 0.07, decay: 7.5 } })],

    // 15. They bounce straight toward the ferns. — smooth lateral pan following the keys
    ['They bounce straight', 91 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.24, 0.6);
      const p = clamp01(u / 1.45);
      let kx, ky, kz;
      if (p < 0.48) {
        const q = p / 0.48;
        kx = lerp(1.22, 1.42, q);
        kz = lerp(-0.04, -0.12, q);
        ky = 0.03 + Math.sin(q * Math.PI) * 0.40;
      } else {
        const q = (p - 0.48) / 0.52;
        kx = lerp(1.42, 1.55, q);
        kz = lerp(-0.12, -0.18, q);
        ky = 0.03 + Math.sin(q * Math.PI) * 0.15;
      }
      keys.at(kx, kz, p * 7.0, ky, 1.18);
    }, D.pan([0.92, 0.44, 0.92], [1.24, 0.18, -0.05], [1.24, 0.36, 0.82], [1.56, 0.10, -0.22], { fov: 38, ease: 'out' })],

    // 16. You set the paper bag carefully down. — grounded crouch placing bag on step 1
    ['You set the', 97 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.24, 0.6);
      keys.at(1.55, -0.18, 0.6, 0.03, 1.1);
      const putDown = clamp01(u * 0.72);
      mc.put(0.18, 0.26, 2.55);
      mc.stance({ sit: putDown > 0.2 && putDown < 0.85, seat: 0.46, lean: 0.08 });
      mc.gesture(t, putDown < 0.52 ? 'hold' : 'rest', 'reach');
      mc.face('nervous', t, { look: 0.38, sweat: true });
      if (putDown < 0.48) {
        mc.holdProp(bag, 'left', { x: 0.02, y: -0.02, z: 0.04, s: 0.90, upright: true });
      } else {
        bag.at(-0.24, -0.38, 0.15, 0.22, 0.92);
      }
    }, D.hold([1.95, 1.25, 2.35], [0.05, 0.82, -0.25], { fov: 42 })],

    // 17. Every nerve screams at you to run. — tight tension push-in close-up
    ['Every nerve screams', 104 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.22, 0.6);
      bag.at(-0.24, -0.38, 0.15, 0.22, 0.92);
      keys.at(1.55, -0.18, 0.6, 0.03, 1.1);
      mc.put(0.32, 0.20, 2.15);
      mc.stance({ lean: -0.02 });
      mc.gesture(t, 'fist', 'fist');
      mc.face('grit', t, { look: Math.sin(u * 5.2) * 0.42, sweat: true });
    }, D.preset('tension', mc, null, { size: 1.92, yaw: -0.30 })],

    // 18. Instead, you shine your phone light low. — OTS-style hold aiming flashlight beam straight at box
    ['Instead', 111 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.22, 0.6);
      bag.at(-0.24, -0.38, 0.15, 0.22, 0.92);
      keys.at(1.55, -0.18, 0.6, 0.03, 1.1);
      mc.put(0.55, 0.22, 2.08);
      mc.stance({ sit: true, seat: 0.46, lean: 0.08 });
      mc.gesture(t, 'fist', 'point');
      mc.face('grit', t, { look: 0.25 });
      mc.holdProp(phone, 'right', { x: 0.02, y: 0.02, z: 0.04, rx: 0.2, s: 1.0 });
      if (u > 0.18) {
        beam.at(0.86, 0.04, 0, 0.88, 1.0);
        beam.lookAt(2.14, 0.18, -1.05);
      }
    }, D.hold([-0.45, 1.55, 1.75], [1.85, 0.36, -0.82], { fov: 44 })],

    // 19. Two bright eyes blink back at you. — low tunnel push-in straight into box
    ['Two bright eyes', 118 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.26, 0.6);
      keys.at(1.55, -0.18, 0.6, 0.03, 1.12);
      beam.at(0.86, 0.06, 0, 0.72, 0.95);
      beam.lookAt(2.12, 0.22, -1.10);
      glowEyes.at(2.12, -1.10, -0.35, 0.0, 1.05);
      const blink = (u > 0.65 && u < 0.82) || (u > 1.35 && u < 1.50) ? 0.08 : 0.88;
      glowEyes.userData.eyes.forEach(e => { e.scale.y = blink; });
    }, D.pushIn([1.32, 0.34, 0.48], [2.14, 0.24, -1.12], { amount: 0.14, fov: 34 })],

    // 20. Not a monster, just a wet cat. — low unobstructed ground-level reveal
    ['Not a monster', 125 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.42, 0.6);
      keys.at(1.55, -0.18, 0.6, 0.03, 1.12);
      const hop = clamp01(u / 0.85);
      const cx = lerp(2.16, 1.92, hop);
      const cz = lerp(-1.12, -0.44, hop);
      const cy = Math.sin(hop * Math.PI) * 0.26;
      cat.at(cx, cz, -0.8 + Math.sin(t * 9) * (hop >= 1 ? 0.07 : 0), cy);
      cat.tip(0);
      beam.at(0.86, 0.10, 0, 0.76, 0.82);
      beam.lookAt(cx, 0.18, cz);
    }, D.low([1.85, 0.0, -0.48], { yaw: -0.35, dist: 1.95, height: 0.52, lookY: 0.24, fov: 38, mode: 'hold' })],

    // 21. Guarding your keys inside a box. — axial punch-in close-up with bokeh
    ['Guarding your keys', 132 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.46, 0.6);
      keys.at(1.55, -0.18, 0.6, 0.03, 1.15);
      cat.at(1.92, -0.44, -1.12 + Math.sin(u * 1.8) * 0.06, 0);
      cat.tip(0);
      beam.at(0.86, 0.10, 0, 0.76, 0.78);
      beam.lookAt(1.85, 0.16, -0.36);
    }, D.punchIn([1.05, 0.46, 0.92], [1.74, 0.18, -0.32], { factor: 0.72, fov: 36, blur: 10 })],

    // 22. One warm croissant buys them back. — FIX #5: real bent-knee crouch, open clear sightline!
    ['One warm croissant', 138 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.56, 0.6);
      bag.at(-0.24, -0.38, 0.15, 0.22, 0.92);
      const slideKeys = clamp01((u - 0.55) / 0.85);
      keys.at(lerp(1.55, 1.25, slideKeys), lerp(-0.18, -0.10, slideKeys), 0.6, 0.03, 1.12);
      mc.put(0.88, -0.06, 1.90);
      mc.stance({ sit: true, seat: 0.36, lean: 0.10 }); // bent knees, sneakers flat on y = 0!
      mc.gesture(t, 'hold', 'reach');
      mc.face('happy', t, { look: 0.32, blush: true });
      mc.holdProp(croissant, 'right', { x: 0, y: 0.03, z: 0.12, s: 1.05, upright: true });
      const approach = clamp01(u / 1.2);
      cat.at(lerp(1.92, 1.72, approach), lerp(-0.44, -0.34, approach), -1.24, 0);
      cat.tip(0);
    }, D.hold([1.22, 0.92, 2.25], [1.44, 0.56, -0.26], { fov: 42 })],

    // 23. Soon your kitchen kettle softly hums. — warm cozy wide pull-back reveal
    ['Soon your kitchen', 144 / 156, kitchenSet, (t, u) => {
      kitchenTable.at(0, 0, 0, 0, 1.0);
      kettle.at(-0.56, -0.10, 0.55, 0.76, 1.0);
      kettle.steam(t);
      bag.at(-0.72, 0.26, -0.3, 0.76, 0.85);
      dish.at(0.50, -0.12, 0, 0.76, 1.0);
      keys.at(0.50, -0.12, 0.8, 0.79, 1.0);
      plate.at(0.14, 0.22, 0, 0.76, 0.9);
      croissant.at(0.14, 0.22, 0.4, 0.78, 0.78);
      towel.at(1.48, 0.22, -0.18, 0.0, 1.0);
      cat.at(1.48, 0.22, -0.65, 0.055);
      cat.tip(0.18);
      mc.put(0.08, -0.95, 0.22);
      mc.stance({ lean: 0.04 });
      mc.gesture(t, 'rest', 'hold');
      mc.face('happy', t, { look: 0.35 });
      mc.holdProp(mug, 'right', { y: 0.02, upright: true, s: 1.0 });
    }, D.pullBack([1.55, 1.78, 2.15], [0.22, 1.10, -0.18], { amount: 0.20, fov: 46 })],

    // 24. And the dark finally feels small. — warm gentle pull-back close-up ending
    ['And the dark', 150 / 156, kitchenSet, (t, u) => {
      kitchenTable.at(0, 0, 0, 0, 1.0);
      kettle.at(-0.56, -0.10, 0.55, 0.76, 1.0);
      kettle.steam(t);
      dish.at(0.50, -0.12, 0, 0.76, 1.0);
      keys.at(0.50, -0.12, 0.8, 0.79, 1.0);
      towel.at(1.48, 0.22, -0.18, 0.0, 1.0);
      cat.at(1.48, 0.22, -0.65, 0.055);
      cat.tip(0.18);
      mc.put(0.08, -0.95, 0.16);
      mc.gesture(t, 'rest', u > 0.45 ? 'sip' : 'hold');
      mc.face(u > 0.45 ? 'sip' : 'happy', t, { look: 0.1, blush: true });
      mc.holdProp(mug, 'right', { y: 0.02, upright: true, s: 1.0 });
    }, D.preset('cozyEnd', mc, null, { size: 2.02, yaw: 0.34 })]
  ];

  const starts = S.map(s => L.at(s[0], s[1]));
  L.film(S.map((s, i) => {
    const t0 = i ? starts[i] : 0;
    return { t: t0, set: s[2], act: t => s[3](t, t - t0), cams: [s[4]] };
  }), { maxShot: 60 });
}
