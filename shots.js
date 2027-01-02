const L = KIT(LOOK.init());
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
      // inner dark cavity
      T.box(p, 0.68, 0.42, 0.56, '#231c18', 0, 0.22, -0.02, 0, 0);
      // outer walls
      T.box(p, 0.74, 0.04, 0.62, '#997149', 0, 0.02, 0, 0.015, 0);
      T.box(p, 0.04, 0.48, 0.62, '#ad8256', -0.35, 0.24, 0, 0.015, 0);
      T.box(p, 0.04, 0.48, 0.62, '#9e764d', 0.35, 0.24, 0, 0.015, 0);
      T.box(p, 0.74, 0.48, 0.04, '#8d6640', 0, 0.24, -0.29, 0.015, 0);
      T.box(p, 0.74, 0.04, 0.62, '#b58b5e', 0, 0.48, 0, 0.015, 0);
      // tape seam on top
      T.box(p, 0.75, 0.008, 0.09, '#d6c196', 0, 0.504, 0, 0, 0);
      // side open flaps
      const lf = T.box(p, 0.03, 0.44, 0.24, '#b88d60', -0.43, 0.24, 0.38, 0.014, 0);
      lf.rotation.y = -0.62;
      const rf = T.box(p, 0.03, 0.44, 0.24, '#a67d53', 0.43, 0.24, 0.38, 0.014, 0);
      rf.rotation.y = 0.58;
      // damp dark rim at bottom
      T.box(p, 0.748, 0.085, 0.628, '#664a2e', 0, 0.045, 0, 0, 0);
      // shipping sticker
      T.box(p, 0.16, 0.11, 0.012, '#e6dfd1', -0.374, 0.31, 0.08, 0.006, 0);
    }, 0.45);
  };
  // @end

  // @kit fernPot
  // @doc L.fernPot(): terracotta planter filled with arching deep-green fern fronds; .at(x,z,ry,y,s)
  L.fernPot = () => {
    const T = L.tools;
    return T.prop(p => {
      T.cyl(p, 0.24, 0.17, 0.32, '#b56343', 0, 0.16, 0, 0.016);
      T.cyl(p, 0.265, 0.25, 0.065, '#c46f4c', 0, 0.32, 0, 0.016);
      T.cyl(p, 0.22, 0.22, 0.03, '#3c2a1e', 0, 0.34, 0, 0);
      const greens = ['#2f6b47', '#3a7d52', '#4c8f5e', '#26593b'];
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + (i % 2) * 0.18;
        const tilt = 0.45 + (i % 3) * 0.22;
        const len = 0.34 + (i % 2) * 0.14;
        const holder = new THREE.Group();
        holder.position.set(0, 0.34, 0);
        holder.rotation.y = a;
        const frond = T.box(holder, 0.11, 0.025, len, greens[i % 4], 0, 0.12, len * 0.48, 0.012, 0.02);
        frond.rotation.x = -tilt;
        const tip = T.box(holder, 0.065, 0.018, len * 0.55, greens[(i + 1) % 4], 0, 0.22 - tilt * 0.15, len * 0.92, 0.01, 0.015);
        tip.rotation.x = -tilt + 0.32;
        p.add(holder);
      }
    }, 0.28);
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
      const geo = new THREE.ConeGeometry(0.95, 3.0, 20, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffeeb0,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const cone = new THREE.Mesh(geo, mat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(0, 0, 1.5);
      p.add(cone);
      const core = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 2.75, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfff7d6,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0, 1.4);
      p.add(core);
    }, 0);
  };
  // @end

  // --- Shared sets & hero props ---
  const bedSet = L.bedroom();
  const parkSet = L.sunsetPark();
  const kitchenSet = L.kitchen();

  // Custom bespoke night porch with exact contact heights:
  // Concrete slab / sidewalk: y = 0.0
  // Step 1: z -0.63..-0.15, top y = 0.22
  // Step 2: z -1.11..-0.63, top y = 0.44
  // Porch deck: z -3.41..-1.11, top y = 0.66
  const buildPorchSet = () => {
    const set = T.newSet();
    set.userData.sun = true;
    set.userData.sunPos = [-7, 11, 9];

    // Full starry midnight indigo sky dome (no black edges anywhere)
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
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(52, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    set.add(dome);

    // Subtle soft moon disc
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4ecd0, fog: false })
    );
    moon.position.set(-14, 18, -28);
    moon.lookAt(0, 0, 0);
    set.add(moon);

    // Ground concrete slab, lawn, walkway, curb & street
    T.box(set, 32, 0.2, 26, '#363b52', 0, -0.1, 4, 0, 0);
    // Left and right night lawns
    T.box(set, 12, 0.04, 7.6, '#283e3b', -7.4, 0.0, 1.5, 0, 0);
    T.box(set, 12, 0.04, 7.6, '#283e3b', 7.4, 0.0, 1.5, 0, 0);
    // Concrete sidewalk pavers
    T.box(set, 2.8, 0.02, 5.6, '#5a5e72', 0, -0.005, 2.6, 0, 0);
    for (let i = 0; i < 6; i++) {
      T.box(set, 2.82, 0.022, 0.04, '#3e4254', 0, -0.004, 0.3 + i * 0.92, 0, 0);
    }
    // Asphalt street + curb
    T.box(set, 32, 0.14, 0.26, '#4d5266', 0, 0.04, 5.45, 0, 0);
    T.box(set, 32, 0.06, 12, '#222638', 0, -0.06, 11.4, 0, 0);

    // Brick house facade
    T.box(set, 9.6, 7.6, 2.4, '#6e433d', 0, 3.8, -4.35, 0, 0);
    // Brick mortar accents
    for (let r = 0; r < 14; r++) {
      const y = 0.95 + r * 0.42;
      T.box(set, 9.5, 0.03, 0.02, '#53302b', 0, y, -3.14, 0, 0);
    }
    // Stone foundation trim
    T.box(set, 9.7, 0.72, 2.5, '#424658', 0, 0.36, -4.35, 0, 0);

    // Porch deck (top y = 0.66) & side recessed cavities
    T.box(set, 6.8, 0.14, 2.3, '#5c524f', 0, 0.59, -2.26, 0.015, 0);
    // Dark recessed wall deep under the porch (so cat cavity looks truly deep!)
    T.box(set, 6.4, 0.56, 0.12, '#101222', 0, 0.28, -2.15, 0, 0);
    // Wooden slat framing leaving open right cavity around x 1.8..2.85 for box + cat
    const slatXs = [-3.1, -2.75, -2.4, -2.05, -1.7, -1.42, 1.42, 1.66, 2.98, 3.2];
    slatXs.forEach(sx => {
      T.box(set, 0.12, 0.54, 0.06, '#38302f', sx, 0.27, -1.16, 0.01, 0);
    });
    // Horizontal cross skirt boards
    T.box(set, 6.8, 0.08, 0.08, '#463b38', 0, 0.52, -1.16, 0.01, 0);
    T.box(set, 1.9, 0.06, 0.06, '#312826', -2.3, 0.06, -1.16, 0, 0);

    // Wooden porch steps (exact heights 0.22 and 0.44)
    T.box(set, 2.6, 0.22, 0.48, '#665a55', 0, 0.11, -0.39, 0.016, 0.01);
    T.box(set, 2.66, 0.045, 0.52, '#7d6e66', 0, 0.20, -0.39, 0.014, 0.01);
    T.box(set, 2.6, 0.44, 0.48, '#5f534e', 0, 0.22, -0.87, 0.016, 0.01);
    T.box(set, 2.66, 0.045, 0.52, '#7d6e66', 0, 0.42, -0.87, 0.014, 0.01);

    // Door frame, door, transom, handle
    T.box(set, 1.38, 2.55, 0.14, '#cfc6b8', 0, 1.92, -3.11, 0, 0);
    T.box(set, 1.12, 2.34, 0.10, '#2c4a52', 0, 1.83, -3.09, 0.016, 0);
    T.box(set, 0.78, 0.65, 0.06, '#233b42', 0, 2.28, -3.03, 0, 0);
    T.box(set, 0.78, 0.75, 0.06, '#233b42', 0, 1.24, -3.03, 0, 0);
    T.ball(set, 0.055, '#d4a644', 0.42, 1.62, -2.98, 0.012);
    // Warm transom glow above door
    T.box(set, 1.05, 0.30, 0.06, '#ffcf7d', 0, 3.24, -3.08, 0, 0);

    // Left glowing window & right night window
    T.box(set, 1.48, 1.62, 0.14, '#cfc6b8', -2.35, 2.32, -3.11, 0, 0);
    T.box(set, 1.22, 1.36, 0.08, '#f0bc6b', -2.35, 2.32, -3.06, 0, 0);
    T.box(set, 0.06, 1.38, 0.10, '#cfc6b8', -2.35, 2.32, -3.04, 0, 0);
    T.box(set, 1.24, 0.06, 0.10, '#cfc6b8', -2.35, 2.32, -3.04, 0, 0);
    T.box(set, 1.62, 0.14, 0.24, '#b8aea0', -2.35, 1.48, -3.06, 0, 0);

    T.box(set, 1.48, 1.62, 0.14, '#cfc6b8', 2.35, 2.32, -3.11, 0, 0);
    T.box(set, 1.22, 1.36, 0.08, '#283659', 2.35, 2.32, -3.06, 0, 0);
    T.box(set, 0.06, 1.38, 0.10, '#cfc6b8', 2.35, 2.32, -3.04, 0, 0);
    T.box(set, 1.24, 0.06, 0.10, '#cfc6b8', 2.35, 2.32, -3.04, 0, 0);
    T.box(set, 1.62, 0.14, 0.24, '#b8aea0', 2.35, 1.48, -3.06, 0, 0);

    // Columns, awning roof & porch railings
    T.box(set, 0.28, 2.95, 0.28, '#cfc6b8', -3.08, 2.12, -1.25, 0.012, 0);
    T.box(set, 0.28, 2.95, 0.28, '#cfc6b8', 3.08, 2.12, -1.25, 0.012, 0);
    const roof = T.box(set, 7.6, 0.22, 2.9, '#31374d', 0, 3.68, -2.1, 0.014, 0);
    roof.rotation.x = 0.16;
    // Left & right deck rails
    [-2.2, 2.2].forEach(rx => {
      T.box(set, 1.75, 0.09, 0.12, '#cfc6b8', rx, 1.46, -1.25, 0.012, 0);
      T.box(set, 1.75, 0.06, 0.08, '#b5ac9d', rx, 0.78, -1.25, 0.01, 0);
      for (let i = -3; i <= 3; i++) {
        T.box(set, 0.055, 0.66, 0.055, '#cfc6b8', rx + i * 0.24, 1.12, -1.25, 0, 0);
      }
    });
    // Sloped stair handrails
    [-1.28, 1.28].forEach(sx => {
      T.box(set, 0.10, 0.85, 0.10, '#cfc6b8', sx, 0.42, -0.22, 0.012, 0);
      const hr = T.box(set, 0.09, 0.08, 1.24, '#cfc6b8', sx, 1.12, -0.74, 0.012, 0);
      hr.rotation.x = 0.46;
    });

    // Hanging wrought-iron porch lantern with animated glow controller
    const lantern = new THREE.Group();
    lantern.position.set(0.92, 2.52, -2.92);
    T.box(lantern, 0.14, 0.18, 0.06, '#232836', 0, 0.08, -0.18, 0.012, 0);
    T.box(lantern, 0.04, 0.04, 0.24, '#232836', 0, 0.14, -0.06, 0.01, 0);
    T.cyl(lantern, 0.10, 0.17, 0.09, '#232836', 0, 0.06, 0.04, 0.014);
    T.cyl(lantern, 0.11, 0.09, 0.26, '#fff0b8', 0, -0.09, 0.04, 0.012);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), bulbMat);
    bulb.position.set(0, -0.09, 0.04);
    lantern.add(bulb);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffcf70,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), haloMat);
    halo.position.set(0, -0.09, 0.04);
    lantern.add(halo);
    T.cyl(lantern, 0.12, 0.09, 0.05, '#232836', 0, -0.22, 0.04, 0.012);
    set.add(lantern);

    // Street lamp on far left curb
    T.cyl(set, 0.075, 0.11, 4.4, '#272c3c', -2.7, 2.2, 5.1, 0.014);
    T.box(set, 0.42, 0.10, 0.42, '#272c3c', -2.7, 4.45, 5.1, 0.014, 0);
    const streetHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe09c, transparent: true, opacity: 0.24, depthWrite: false })
    );
    streetHalo.position.set(-2.7, 4.2, 5.1);
    set.add(streetHalo);

    // Mailbox on sidewalk edge
    T.box(set, 0.11, 1.18, 0.11, '#3b3330', -1.85, 0.59, 0.95, 0.014, 0);
    T.box(set, 0.28, 0.26, 0.46, '#2f4557', -1.85, 1.25, 0.95, 0.016, 0.03);
    T.box(set, 0.03, 0.14, 0.08, '#c2463d', -1.69, 1.32, 0.98, 0.008, 0);

    // Coiled garden hose beside brick foundation right
    const hose = T.torus(set, 0.24, 0.042, '#3d634a', 3.45, 0.26, -1.25, 0.012);
    hose.rotation.x = Math.PI / 2 - 0.12;
    const hose2 = T.torus(set, 0.17, 0.038, '#32543e', 3.45, 0.30, -1.25, 0.01);
    hose2.rotation.x = Math.PI / 2 - 0.12;

    // Background trees for rich silhouette
    T.leafTree(set, -5.8, -1.8, 1.15, 11);
    T.leafTree(set, 5.9, -2.0, 1.22, 23);

    // Elongated animated shadow wedges across bricks & porch step when bulb dims
    const shadowWedge = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.35),
      new THREE.MeshBasicMaterial({ color: 0x0b0e24, transparent: true, opacity: 0.0, depthWrite: false })
    );
    shadowWedge.rotation.x = -Math.PI / 2;
    shadowWedge.position.set(1.2, 0.012, 0.22);
    set.add(shadowWedge);

    const railShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x0b0e24, transparent: true, opacity: 0.0, depthWrite: false })
    );
    railShadow.position.set(2.2, 1.55, -3.02);
    set.add(railShadow);

    // Tiny moth orbiting the lantern
    const moth = new THREE.Group();
    T.ball(moth, 0.022, '#e3d8b8', 0, 0, 0, 0);
    const mwL = T.box(moth, 0.055, 0.008, 0.032, '#cfc3a3', -0.032, 0.005, 0, 0, 0);
    const mwR = T.box(moth, 0.055, 0.008, 0.032, '#cfc3a3', 0.032, 0.005, 0, 0, 0);
    set.add(moth);

    // Two curled dry autumn leaves on the concrete slab
    const leaf1 = T.box(set, 0.14, 0.012, 0.09, '#a66838', 1.65, 0.014, -0.08, 0.008, 0.01);
    const leaf2 = T.box(set, 0.12, 0.012, 0.08, '#8c4c30', 2.05, 0.014, -0.42, 0.008, 0.01);

    set.userData.setGlow = (level, t) => {
      const lv = Math.max(0.08, Math.min(1, level));
      haloMat.opacity = 0.05 + lv * 0.30;
      halo.scale.setScalar(0.55 + lv * 0.55);
      bulbMat.color.setHex(lv > 0.45 ? 0xffe49c : 0xd9843b);
      shadowWedge.material.opacity = (1 - lv) * 0.52;
      shadowWedge.scale.set(0.75 + (1 - lv) * 0.7, 0.8 + (1 - lv) * 0.9, 1);
      railShadow.material.opacity = (1 - lv) * 0.36;
      const ma = t * 4.4;
      moth.position.set(0.92 + Math.cos(ma) * 0.34, 2.46 + Math.sin(ma * 1.7) * 0.11, -2.86 + Math.sin(ma) * 0.24);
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

  // Characters & reusable props (made once)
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

  // Glowing amber eyes inside the dark cardboard box (one-off reveal)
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

  // Small oak bedside table for bedroom (exact top height = 0.62)
  const nightstand = L.prop(p => {
    T.box(p, 0.66, 0.62, 0.56, '#7a583b', 0, 0.31, 0, 0.016, 0.02);
    T.box(p, 0.56, 0.19, 0.04, '#8d6746', 0, 0.44, 0.27, 0.012, 0.01);
    T.ball(p, 0.028, '#d4a644', 0, 0.44, 0.31, 0.01);
    T.box(p, 0.56, 0.19, 0.04, '#8d6746', 0, 0.19, 0.27, 0.012, 0.01);
    T.ball(p, 0.028, '#d4a644', 0, 0.19, 0.31, 0.01);
  }, 0.45);

  // Adult walnut dining table for kitchen (exact top height = 0.76)
  const kitchenTable = L.prop(p => {
    T.box(p, 1.92, 0.07, 1.06, '#6e4d34', 0, 0.725, 0, 0.016, 0.02);
    [[-0.82, -0.40], [0.82, -0.40], [-0.82, 0.40], [0.82, 0.40]].forEach(([lx, lz]) => {
      T.box(p, 0.09, 0.69, 0.09, '#573d28', lx, 0.345, lz, 0.014, 0.01);
    });
  }, 0.95);

  // Helper to dress the porch consistently on every porch shot
  const dressPorch = (t, glow = 1, boxShift = 0) => {
    porchSet.userData.setGlow(glow, t);
    doormat.at(0, -2.42, 0, 0.665, 1.0);
    crate.at(-2.35, -2.15, 0.18, 0.66, 1.0);
    waterCan.at(-2.25, -1.58, 0.75, 0.66, 1.0);
    trashBin.at(3.65, -0.55, -0.3, 0.0, 1.0);
    fernMain.at(1.60, -0.34, 0.2, 0.0, 1.0);
    fernRight.at(2.58, -0.62, 1.1, 0.0, 1.12);
    fernLeft.at(-1.62, -0.42, -0.4, 0.0, 1.05);
    fernDeck.at(-1.12, -2.68, 0.5, 0.66, 0.92);
    box.at(2.26 - boxShift * 0.22, -1.36 + boxShift * 0.34, -0.38, 0.0, 1.0);
    const [l1, l2] = porchSet.userData.leaves;
    l1.position.set(1.65 + boxShift * 0.18, 0.014, -0.08 + Math.sin(t * 2.2) * 0.03);
    l1.rotation.y = 0.4 + Math.sin(t * 1.9) * 0.15;
    l2.position.set(2.05 + boxShift * 0.22, 0.014, -0.42 + boxShift * 0.18);
  };

  // Helper to make blurred close-ups cleanly
  const camBlur = (cam, px) => {
    cam.blur = px;
    return cam;
  };

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  // 24 shots (one per spoken phrase)
  const S = [
    // 1. You were seven when the dark got teeth.
    ['You were seven', 0 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.88 - Math.sin(u * 4.2) * 0.12, 0);
      mc.visible = false;
    }, L.cam.at([-2.9, 0.85, 3.6], [1.4, 1.25, -1.6], 48)],

    // 2. Something always waited beneath the porch steps.
    ['Something always waited', 8 / 156, porchSet, (t, u) => {
      const rustle = Math.sin(u * 11) * 0.06 + clamp01(u * 0.5) * 0.14;
      dressPorch(t, 0.72, rustle);
      mc.visible = false;
    }, camBlur(L.cam.at([2.15, 0.36, 0.65], [2.15, 0.25, -1.45], 40), 8)],

    // 3. Now you are twenty, renting alone.
    ['Now you are twenty', 15 / 156, bedSet, (t, u) => {
      nightstand.at(1.25, -0.25, 0, 0, 1.0);
      bedMug.at(1.12, -0.18, 0.4, 0.62, 0.95);
      keys.at(1.36, -0.32, 0.6, 0.62, 1.05);
      note.at(1.18, -0.44, -0.18, 0.62, 1.0);
      mc.put(0, -0.4, 0.28);
      mc.stance({ sit: true, seat: 0.6, lean: 0.08 + Math.sin(u * 1.4) * 0.04 });
      mc.gesture(t, 'rest', 'reach');
      mc.face('calm', t, { look: [0.35, -0.1], tilt: 0.05 });
    }, L.cam.at([2.8, 1.85, 2.75], [0.25, 1.32, -0.4], 44)],

    // 4. Keeping one rule you never break.
    ['Keeping one rule', 21 / 156, bedSet, (t, u) => {
      nightstand.at(1.25, -0.25, 0, 0, 1.0);
      bedMug.at(1.12, -0.18, 0.4, 0.62, 0.95);
      keys.at(1.36, -0.32, 0.6, 0.62, 1.05);
      mc.put(0, -0.4, 0.12);
      mc.stance({ sit: true, seat: 0.6 });
      mc.gesture(t, 'rest', 'point');
      mc.face('smug', t, { look: [0.1, 0.05], tilt: 0.07 });
    }, camBlur(L.cam.close(mc, { size: 1.95, yaw: 0.36, rise: 0.08 }), 11)],

    // 5. Never drop your keys after dark.
    ['Never drop your keys', 27 / 156, bedSet, (t, u) => {
      nightstand.at(1.25, -0.25, 0, 0, 1.0);
      bedMug.at(1.10, -0.15, 0.4, 0.62, 0.95);
      note.at(1.22, -0.43, -0.12, 0.62, 1.05);
      const slide = Math.sin(clamp01(u * 0.9) * Math.PI) * 0.04;
      keys.at(1.35 + slide, -0.26, 0.35 + slide * 2, 0.62, 1.15);
      mc.put(0, -0.4, 0.95);
      mc.stance({ sit: true, seat: 0.6, lean: 0.25 });
      mc.gesture(t, 'rest', 'reach');
      mc.face('think', t, { look: [0.45, -0.35] });
    }, camBlur(L.cam.at([1.95, 1.25, 0.85], [1.26, 0.68, -0.28], 38), 9)],

    // 6. Tuesday runs late down the park path.
    ['Tuesday runs late', 33 / 156, parkSet, (t, u) => {
      mc.walkTo(u, [3.2, 0.2], [-0.4, 0.2], 0, 3.0, -Math.PI / 2);
      mc.gesture(t, 'hold', 'hold');
      mc.face('tired' === 'tired' ? 'bored' : 'calm', t, { look: [-0.2, 0] });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.92, upright: true });
      mc.holdProp(umb, 'right', { x: 0.02, y: -0.04, rx: 0.45, s: 0.95 });
    }, L.cam.at([2.4, 1.9, 5.2], [0.6, 1.32, 0.0], 46)],

    // 7. Wind tugs your torn grocery bag.
    ['Wind tugs your', 40 / 156, parkSet, (t, u) => {
      mc.walkTo(u, [0.8, 0.2], [-1.8, 0.2], 0, 2.8, -Math.PI / 2);
      mc.stance({ walk: u * 0.92, lean: 0.18 + Math.sin(u * 6) * 0.05 });
      mc.gesture(t, 'hold', 'hold');
      mc.face('nervous', t, { look: [-0.3, 0.05], sweat: true });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.96, upright: true });
      mc.holdProp(umb, 'right', { rx: 0.65, s: 0.95 });
    }, L.cam.at([-3.2, 1.55, 2.8], [-0.2, 1.32, 0.15], 40)],

    // 8. Your phone flashes one last percent.
    ['Your phone flashes', 46 / 156, parkSet, (t, u) => {
      phoneBig.at(0, 0, 0, 1.5, 1.0);
      phoneBig.draw(t, u > 0.7 ? 'shake' : 'locked');
      mc.put(-2.8, -1.8, 0.4);
      mc.gesture(t, 'hold', 'hold');
      mc.face('nervous', t);
    }, camBlur(L.cam.at([0.25, 1.62, 2.25], [0, 1.5, 0], 34), 12)],

    // 9. Midnight greets you at the brick steps.
    ['Midnight greets you', 52 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.95, 0);
      mc.walkTo(u, [-0.55, 3.2], [0.05, 0.55], 0, 2.8, Math.PI);
      mc.gesture(t, 'hold', 'hold');
      mc.face('calm', t, { look: [0, 0.05] });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.92, upright: true });
      mc.holdProp(umb, 'right', { rx: 0.35, s: 0.92 });
    }, L.cam.at([4.4, 4.1, 4.9], [0.1, 1.25, -1.0], 46)],

    // 10. Cold fingers hunt inside your pocket.
    ['Cold fingers hunt', 59 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.92, 0);
      mc.put(0.15, 0.25, 2.55);
      mc.stance({ lean: 0.08 });
      mc.gesture(t, 'hold', 'reach');
      mc.face('side', t, { look: [-0.38, -0.08], sweat: true });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.94, upright: true });
      umb.at(1.18, -0.22, 0.2, 0.22, 0.92);
    }, L.cam.at([2.15, 1.55, 2.35], [0.15, 1.38, 0.15], 38)],

    // 11. Above you, the porch bulb clicks dim.
    ['Above you', 65 / 156, porchSet, (t, u) => {
      const flick = u < 0.8 ? 0.95 : u < 1.05 ? 0.15 : u < 1.25 ? 0.85 : u < 1.45 ? 0.12 : 0.28;
      dressPorch(t, flick, 0);
      mc.put(0.15, 0.25, 2.55);
      mc.gesture(t, 'hold', 'rest');
      mc.face('shock', t, { look: [0, 0.5] });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.94, upright: true });
    }, camBlur(L.cam.at([0.1, 1.55, -1.05], [0.92, 2.48, -2.92], 38), 9)],

    // 12. Long shadows crawl across the bricks.
    ['Long shadows crawl', 72 / 156, porchSet, (t, u) => {
      const dim = lerp(0.45, 0.12, clamp01(u * 0.65));
      dressPorch(t, dim, 0);
      mc.put(0.25, 0.22, 2.15);
      mc.stance({ lean: -0.06 });
      mc.gesture(t, 'hold', 'fist');
      mc.face('shock', t, { look: [0.5, -0.15], sweat: true });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.94, upright: true });
    }, L.cam.at([-3.6, 1.65, 2.65], [0.85, 1.28, -1.1], 48)],

    // 13. Something scrapes underneath the wooden boards.
    ['Something scrapes', 78 / 156, porchSet, (t, u) => {
      const jolt = u < 0.5 ? u * 0.5 : u < 0.85 ? 0.25 + (u - 0.5) * 0.9 : 0.58 + Math.sin(u * 9) * 0.05;
      dressPorch(t, 0.18, clamp01(jolt));
      mc.visible = false;
    }, camBlur(L.cam.at([1.1, 0.34, 0.95], [2.25, 0.24, -1.25], 38), 8)],

    // 14. You flinch, and the brass keys slip.
    ['You flinch', 84 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.22, 0.6);
      mc.put(0.55, 0.18, 1.95);
      mc.stance({ lean: -0.14 });
      mc.gesture(t, 'hold', 'reach');
      mc.face('shock', t, { look: [0.35, -0.45], sweat: true });
      mc.holdProp(bag, 'left', { y: 0.08, s: 0.92, upright: true });
      const drop = clamp01(u * 0.85);
      const kx = lerp(0.88, 1.32, drop);
      const ky = lerp(1.18, 0.28, drop * drop);
      const kz = lerp(0.18, -0.05, drop);
      keys.at(kx, kz, drop * 5.2, ky, 1.15);
    }, L.cam.at([2.25, 1.35, 1.85], [0.75, 0.95, 0.05], 40)],

    // 15. They bounce straight toward the ferns.
    ['They bounce straight', 91 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.24, 0.6);
      mc.visible = false;
      const p = clamp01(u / 1.45);
      let kx, ky, kz;
      if (p < 0.48) {
        const q = p / 0.48;
        kx = lerp(1.26, 1.66, q);
        kz = lerp(-0.04, -0.40, q);
        ky = 0.03 + Math.sin(q * Math.PI) * 0.42;
      } else {
        const q = (p - 0.48) / 0.52;
        kx = lerp(1.66, 1.92, q);
        kz = lerp(-0.40, -0.78, q);
        ky = 0.03 + Math.sin(q * Math.PI) * 0.16;
      }
      keys.at(kx, kz, p * 7.0, ky, 1.18);
    }, L.cam.at([1.22, 0.42, 0.72], [1.85, 0.14, -0.68], 40)],

    // 16. You set the paper bag carefully down.
    ['You set the', 97 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.24, 0.6);
      keys.at(1.92, -0.78, 0.6, 0.03, 1.1);
      const putDown = clamp01(u * 0.7);
      mc.put(0.18, 0.22, 2.35);
      mc.stance({ lean: lerp(0.12, 0.42, Math.sin(putDown * Math.PI)) });
      mc.gesture(t, putDown < 0.55 ? 'hold' : 'rest', 'reach');
      mc.face('nervous', t, { look: [0.42, -0.35], sweat: true });
      if (putDown < 0.5) {
        mc.holdProp(bag, 'left', { y: 0.05, s: 0.94, upright: true });
      } else {
        bag.at(-0.22, -0.38, 0.15, 0.22, 0.94);
      }
    }, L.cam.at([1.85, 1.18, 2.15], [0.05, 0.78, -0.25], 44)],

    // 17. Every nerve screams at you to run.
    ['Every nerve screams', 104 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.22, 0.6);
      bag.at(-0.22, -0.38, 0.15, 0.22, 0.94);
      keys.at(1.92, -0.78, 0.6, 0.03, 1.1);
      mc.put(0.32, 0.20, 2.15);
      mc.stance({ lean: -0.05 });
      mc.gesture(t, 'fist', 'fist');
      mc.face('grit', t, { look: [Math.sin(u * 5.2) * 0.45, -0.1], sweat: true });
    }, camBlur(L.cam.close(mc, { size: 1.9, yaw: -0.32, rise: 0.06 }), 12)],

    // 18. Instead, you shine your phone light low.
    ['Instead', 111 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.22, 0.6);
      bag.at(-0.22, -0.38, 0.15, 0.22, 0.94);
      keys.at(1.92, -0.78, 0.6, 0.03, 1.1);
      mc.put(0.55, 0.22, 2.08);
      mc.stance({ lean: 0.28 });
      mc.gesture(t, 'fist', 'point');
      mc.face('grit', t, { look: [0.25, -0.35] });
      mc.holdProp(phone, 'right', { x: 0.02, y: 0.0, rx: 0.45, s: 1.0 });
      if (u > 0.18) {
        beam.at(0.88, -0.04, 2.05, 0.98, 1.0);
        beam.rotation.x = 0.28;
      }
    }, L.cam.at([-0.45, 1.88, 1.65], [1.95, 0.35, -0.95], 44)],

    // 19. Two bright eyes blink back at you.
    ['Two bright eyes', 118 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.26, 0.6);
      keys.at(1.92, -0.78, 0.6, 0.03, 1.12);
      beam.at(0.92, 0.05, 2.08, 0.78, 0.95);
      beam.rotation.x = 0.22;
      glowEyes.at(2.12, -1.10, -0.35, 0.0, 1.05);
      const blink = (u > 0.65 && u < 0.82) || (u > 1.35 && u < 1.50) ? 0.08 : 0.88;
      glowEyes.userData.eyes.forEach(e => { e.scale.y = blink; });
      mc.visible = false;
    }, L.cam.at([1.35, 0.34, 0.38], [2.14, 0.24, -1.12], 36)],

    // 20. Not a monster, just a wet cat.
    ['Not a monster', 125 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.42, 0.6);
      keys.at(1.92, -0.78, 0.6, 0.03, 1.12);
      const hop = clamp01(u / 0.85);
      const cx = lerp(2.16, 2.08, hop);
      const cz = lerp(-1.12, -0.66, hop);
      const cy = Math.sin(hop * Math.PI) * 0.28;
      cat.at(cx, cz, -0.55 + Math.sin(t * 9) * (hop >= 1 ? 0.08 : 0), cy);
      cat.tip(0);
      beam.at(0.92, 0.10, 2.15, 0.82, 0.85);
      beam.rotation.x = 0.24;
      mc.visible = false;
    }, L.cam.at([0.92, 0.56, 0.62], [2.05, 0.24, -0.72], 40)],

    // 21. Guarding your keys inside a box.
    ['Guarding your keys', 132 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.46, 0.6);
      keys.at(1.92, -0.78, 0.6, 0.03, 1.15);
      cat.at(2.08, -0.66, -0.82 + Math.sin(u * 1.8) * 0.08, 0);
      cat.tip(0);
      beam.at(0.95, 0.12, 2.12, 0.82, 0.78);
      beam.rotation.x = 0.22;
      mc.visible = false;
    }, camBlur(L.cam.at([1.35, 0.42, 0.22], [1.98, 0.18, -0.72], 36), 10)],

    // 22. One warm croissant buys them back.
    ['One warm croissant', 138 / 156, porchSet, (t, u) => {
      dressPorch(t, 0.55, 0.6);
      bag.at(-0.22, -0.38, 0.15, 0.22, 0.94);
      const slideKeys = clamp01((u - 0.55) / 0.85);
      keys.at(lerp(1.92, 1.38, slideKeys), lerp(-0.78, -0.45, slideKeys), 0.6, 0.03, 1.12);
      mc.put(0.92, -0.22, 1.98);
      mc.stance({ lean: 0.48 });
      mc.gesture(t, 'reach', 'reach');
      mc.face('happy', t, { look: [0.35, -0.35], blush: true });
      mc.holdProp(croissant, 'right', { y: 0.02, s: 1.15 });
      const approach = clamp01(u / 1.2);
      cat.at(lerp(2.08, 1.78, approach), lerp(-0.66, -0.56, approach), -1.18, 0);
      cat.tip(0);
    }, L.cam.at([1.55, 1.05, 1.95], [1.42, 0.52, -0.48], 42)],

    // 23. Soon your kitchen kettle softly hums.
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
      mc.stance({ lean: 0.05 });
      mc.gesture(t, 'rest', 'hold');
      mc.face('happy', t, { look: [0.35, -0.25] });
      mc.holdProp(mug, 'right', { y: 0.02, upright: true, s: 1.0 });
    }, L.cam.at([1.85, 1.85, 2.55], [0.22, 1.08, -0.18], 46)],

    // 24. And the dark finally feels small.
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
      mc.face(u > 0.45 ? 'sip' : 'happy', t, { look: [0.1, 0.0], blush: true });
      mc.holdProp(mug, 'right', { y: 0.02, upright: true, s: 1.0 });
    }, camBlur(L.cam.close(mc, { size: 1.95, yaw: 0.34, rise: 0.08 }), 12)]
  ];

  const starts = S.map(s => L.at(s[0], s[1]));
  L.film(S.map((s, i) => {
    const t0 = i ? starts[i] : 0;
    return { t: t0, set: s[2], act: t => s[3](t, t - t0), cams: [s[4]] };
  }), { maxShot: 60 });
}
