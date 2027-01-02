// ============================================================================
// DIRECTOR.JS — Fixed reusable camera-movement library for engine.js
// Fits: cat engine.js kit.js director.js shots.js > film.js
// Usage in shots.js (inside { ... } after const L = KIT(LOOK.init());):
//   const D = DIRECTOR(L);
//   D.hold(pos, look, { fov, blur, roll })
//   D.pushIn(pos, look, { amount, fov, blur, ease })
//   D.pullBack(pos, look, { amount, fov, blur, ease })
//   D.punchIn(pos, look, { factor, fov, blur, roll })
//   D.pan(pos0, look0, pos1, look1, { fov, fov1, roll, roll1, blur, ease })
//   D.tilt(pos, look0, look1, { fov, blur, ease, roll })
//   D.crane(pos0, pos1, look, { fov, blur, ease })
//   D.track(actor, offset, { lookOffset, offset1, lookOffset1, local, fov, blur, ease })
//   D.orbit(target, { radius, height, yaw0, yaw1, fov, blur, ease, targetOffset })
//   D.whip(pos0, look0, pos1, look1, { fov, fov1, blur, roll, roll1 })
//   D.dutch(pos, look, { roll, roll1, amount, fov, blur, ease })
//   D.shake(camFn, { amp, freq, decay, start })
//   D.close(actor, { size, yaw, yaw1, rise, fov, mode, amount, blur, roll })
//   D.ots(speaker, listener, { side, dist, up, fov, blur, mode, amount })
//   D.twoShot(a, b, { yaw, margin, lift, fov, mode, amount, blur })
//   D.insert(target, { offset, height, fov, blur, mode, amount, roll })
//   D.topDown(center, { height, height0, height1, fov, blur, tiltZ, ease })
//   D.low(target, { yaw, dist, height, lookY, fov, blur, mode, amount })
//   D.preset(name, arg1, arg2, opts)   // curated one-line beat styles
// ============================================================================
const DIRECTOR = (() => {
  const UP = new THREE.Vector3(0, 1, 0);
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, k) => a + (b - a) * k;

  const EASE = {
    linear: u => cl(u),
    smooth: u => { u = cl(u); return u * u * (3 - 2 * u); },
    out: u => { u = cl(u); return 1 - Math.pow(1 - u, 3); },
    in: u => { u = cl(u); return u * u * u; },
    snap: u => { u = cl(u); return 1 - Math.pow(1 - u, 5); },
    whip: u => {
      u = cl(u);
      return u < 0.5 ? 16 * Math.pow(u, 5) : 1 - Math.pow(-2 * u + 2, 5) / 2;
    }
  };
  const easeOf = (name, u) => (typeof name === 'function' ? name : (EASE[name] || EASE.smooth))(u);

  const toV3 = p => {
    if (p instanceof THREE.Vector3) return p.clone();
    if (Array.isArray(p)) return new THREE.Vector3(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0);
    if (p && typeof p === 'object') {
      if (typeof p.x === 'number' && typeof p.y === 'number') {
        return new THREE.Vector3(p.x, p.y, p.z ?? 0);
      }
      if (p.head && p.root) {
        p.root.updateMatrixWorld(true);
        return p.head.getWorldPosition(new THREE.Vector3());
      }
      if (p.root) {
        p.root.updateMatrixWorld(true);
        return p.root.getWorldPosition(new THREE.Vector3());
      }
      if (typeof p.getWorldPosition === 'function') {
        p.updateMatrixWorld?.(true);
        return p.getWorldPosition(new THREE.Vector3());
      }
    }
    return new THREE.Vector3();
  };

  const headPos = a => {
    if (a && a.head && a.root) {
      a.root.updateMatrixWorld(true);
      return a.head.getWorldPosition(new THREE.Vector3());
    }
    return toV3(a);
  };

  const rootPos = a => {
    if (a && a.root) {
      a.root.updateMatrixWorld(true);
      return a.root.getWorldPosition(new THREE.Vector3());
    }
    return toV3(a);
  };

  const distFor = (h, fov) => h / 2 / Math.tan(fov * Math.PI / 360);

  const buildCam = (pos, look, fov = 34, roll = 0) => {
    const p = toV3(pos);
    const l = toV3(look);
    const f = l.clone().sub(p);
    if (f.lengthSq() < 1e-8) f.set(0, 0, -1);
    f.normalize();
    let ref = Math.abs(f.y) > 0.995 ? new THREE.Vector3(0, 0, -1) : UP.clone();
    const r = new THREE.Vector3().crossVectors(f, ref).normalize();
    const u = new THREE.Vector3().crossVectors(r, f).normalize();
    if (roll) u.applyAxisAngle(f, roll);
    return { pos: p, look: l, up: u, fov };
  };

  const wrap = (fn, { blur = 0, style = 'custom' } = {}) => {
    fn.noAutoPush = true; // Prevent engine.js from stacking extra auto-push
    fn.blur = blur;
    fn.style = style;
    return fn;
  };

  // Shift pos toward/away from look by signed fraction k (>0 pushes in, <0 pulls back)
  const dollyVec = (pos, look, k) => pos.clone().lerp(look, k);

  function create() {
    const D = {
      EASE,

      // 1. Locked static hold — deadpan comedy, dialogue, mirrors, diagrams, inserts
      hold(pos, look, { fov = 34, roll = 0, blur = 0 } = {}) {
        return wrap(() => buildCam(pos, look, fov, roll), { blur, style: 'hold' });
      },

      // 2. Gentle push-in — tension, realization, emotional close-ups
      pushIn(pos, look, { amount = 0.10, fov = 34, fov1 = fov, roll = 0, blur = 0, ease = 'smooth' } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const p = toV3(pos), l = toV3(look);
          return buildCam(dollyVec(p, l, amount * k), l, mix(fov, fov1, k), roll);
        }, { blur, style: 'pushIn' });
      },

      // 3. Gentle pull-back / widen-out reveal — context, room, punchline, isolation
      pullBack(pos, look, { amount = 0.24, fov = 34, fov1 = fov, roll = 0, blur = 0, ease = 'out' } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const p = toV3(pos), l = toV3(look);
          return buildCam(dollyVec(p, l, -amount * k), l, mix(fov, fov1, k), roll);
        }, { blur, style: 'pullBack' });
      },

      // 4. Same-axis axial punch-in cut (instant tighter framing, locked hold)
      punchIn(pos, look, { factor = 0.72, fov = 32, roll = 0, blur = 9 } = {}) {
        return wrap(() => {
          const p = toV3(pos), l = toV3(look);
          return buildCam(dollyVec(p, l, 1 - factor), l, fov, roll);
        }, { blur, style: 'punchIn' });
      },

      // 5. Smooth lateral pan / sweep (or arbitrary A -> B glide)
      pan(pos0, look0, pos1, look1, { fov = 34, fov1 = fov, roll = 0, roll1 = roll, blur = 0, ease = 'smooth' } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const p0 = toV3(pos0), l0 = toV3(look0), p1 = toV3(pos1), l1 = toV3(look1);
          return buildCam(p0.lerp(p1, k), l0.lerp(l1, k), mix(fov, fov1, k), mix(roll, roll1, k));
        }, { blur, style: 'pan' });
      },

      // 6. Vertical or short insert tilt (camera anchored, look sweeps look0 -> look1)
      tilt(pos, look0, look1, { fov = 34, roll = 0, blur = 0, ease = 'smooth' } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const p = toV3(pos), l0 = toV3(look0), l1 = toV3(look1);
          return buildCam(p, l0.lerp(l1, k), fov, roll);
        }, { blur, style: 'tilt' });
      },

      // 7. Crane rise/drop (camera travels pos0 -> pos1 watching target/look)
      crane(pos0, pos1, look, { fov = 36, roll = 0, blur = 0, ease = 'smooth' } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const p0 = toV3(pos0), p1 = toV3(pos1);
          return buildCam(p0.lerp(p1, k), toV3(look), fov, roll);
        }, { blur, style: 'crane' });
      },

      // 8. Smooth tracking / follow (side-scroll, front lead dolly-back, or chase)
      track(actor, offset = [0, 1.8, 5.2], {
        lookOffset = [0, 1.35, 0],
        offset1 = null,
        lookOffset1 = null,
        local = false,
        fov = 36,
        fov1 = fov,
        roll = 0,
        blur = 0,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const base = rootPos(actor);
          const ry = local && actor.root ? actor.root.rotation.y : 0;
          const o0 = toV3(offset);
          const o1 = offset1 ? toV3(offset1) : o0;
          const lo0 = toV3(lookOffset);
          const lo1 = lookOffset1 ? toV3(lookOffset1) : lo0;
          const off = o0.lerp(o1, k).applyAxisAngle(UP, ry);
          const lk = lo0.lerp(lo1, k).applyAxisAngle(UP, ry);
          return buildCam(base.clone().add(off), base.clone().add(lk), mix(fov, fov1, k), roll);
        }, { blur, style: 'track' });
      },

      // 9. Gentle slow orbit arc around actor or prop (never dizzy spinning)
      orbit(target, {
        radius = 4.2,
        height = 1.6,
        yaw0 = -0.18,
        yaw1 = 0.18,
        targetOffset = [0, 0, 0],
        fov = 34,
        roll = 0,
        blur = 0,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const yaw = mix(yaw0, yaw1, k);
          const c = (target && target.head ? headPos(target) : toV3(target)).add(toV3(targetOffset));
          const p = new THREE.Vector3(c.x + Math.sin(yaw) * radius, c.y + height, c.z + Math.cos(yaw) * radius);
          return buildCam(p, c, fov, roll);
        }, { blur, style: 'orbit' });
      },

      // 10. Fast whip-sweep / fly-through transition between zones
      whip(pos0, look0, pos1, look1, { fov = 42, fov1 = 36, roll = 0, roll1 = 0, blur = 4 } = {}) {
        return wrap(u => {
          const k = EASE.whip(u);
          const p0 = toV3(pos0), l0 = toV3(look0), p1 = toV3(pos1), l1 = toV3(look1);
          return buildCam(p0.lerp(p1, k), l0.lerp(l1, k), mix(fov, fov1, k), mix(roll, roll1, k));
        }, { blur, style: 'whip' });
      },

      // 11. Subtle Dutch tilt (4–10° = 0.07–0.17 rad) for slips, shoves, panic
      dutch(pos, look, { roll = 0.11, roll1 = roll, amount = 0.06, fov = 36, blur = 0, ease = 'out' } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const p = toV3(pos), l = toV3(look);
          return buildCam(dollyVec(p, l, amount * k), l, fov, mix(roll, roll1, k));
        }, { blur, style: 'dutch' });
      },

      // 12. Damped impact shake wrapper (slams, crashes, stomps, shoves)
      shake(baseCam, { amp = 0.09, freq = 34, decay = 6.5, start = 0, rollAmp = 0.014 } = {}) {
        const fn = (u, t) => {
          const c = baseCam(u, t);
          const dt = u - start;
          if (dt > 0) {
            const env = amp * Math.exp(-decay * dt);
            const sx = Math.sin(dt * freq) * env;
            const sy = Math.cos(dt * freq * 1.27) * env * 0.72;
            c.pos.x += sx;
            c.pos.y += sy;
            c.look.x += sx * 0.35;
            c.look.y += sy * 0.35;
            if (rollAmp) {
              const f = c.look.clone().sub(c.pos).normalize();
              c.up.applyAxisAngle(f, Math.sin(dt * freq * 0.9) * rollAmp * Math.exp(-decay * dt));
            }
          }
          return c;
        };
        return wrap(fn, { blur: baseCam.blur ?? 0, style: (baseCam.style || 'cam') + '+shake' });
      },

      // --- Smart framing helpers (adult headroom & bokeh built in) ---

      // Safe close-up on actor (headroom guaranteed at size >= 1.85)
      close(actor, {
        size = 1.98,
        yaw = 0.28,
        yaw1 = yaw,
        rise = 0.06,
        fov = 28,
        mode = 'hold', // 'hold' | 'pushIn' | 'pullBack'
        amount = 0.09,
        roll = 0,
        blur = 11,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const h = headPos(actor);
          const s = actor.root ? actor.root.scale.y : 1;
          const dy = (size > 2.8 ? -0.52 : -0.02) * s;
          const l = new THREE.Vector3(h.x, h.y + dy, h.z);
          let d = distFor(size * s, fov);
          if (mode === 'pushIn') d *= 1 - amount * k;
          else if (mode === 'pullBack') d *= 1 + amount * k;
          const yw = mix(yaw, yaw1, k);
          const p = new THREE.Vector3(l.x + Math.sin(yw) * d, l.y + rise * d, l.z + Math.cos(yw) * d);
          return buildCam(p, l, fov, roll);
        }, { blur, style: 'close:' + mode });
      },

      // Over-the-shoulder dialogue framing (speaker clear, listener shoulder edge)
      ots(speaker, listener, {
        side = 1,
        back = 1.55,
        sideOff = 0.85,
        upOff = 0.14,
        fov = 30,
        mode = 'hold',
        amount = 0.07,
        blur = 9,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const sp = headPos(speaker);
          const li = headPos(listener);
          const dir = sp.clone().sub(li);
          dir.y = 0;
          if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
          dir.normalize();
          const right = new THREE.Vector3().crossVectors(dir, UP).normalize();
          let p = li.clone().addScaledVector(dir, -back).addScaledVector(right, side * sideOff);
          p.y = Math.max(li.y, sp.y) + upOff;
          if (mode === 'pushIn') p = dollyVec(p, sp, amount * k);
          else if (mode === 'pullBack') p = dollyVec(p, sp, -amount * k);
          return buildCam(p, sp, fov, 0);
        }, { blur, style: 'ots:' + mode });
      },

      // Balanced two-shot / group framing
      twoShot(a, b, {
        yaw = 0.0,
        margin = 1.25,
        lift = 0.14,
        fov = 34,
        mode = 'hold',
        amount = 0.10,
        blur = 0,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const pa = headPos(a), pb = headPos(b);
          const cx = (pa.x + pb.x) / 2, cz = (pa.z + pb.z) / 2;
          const top = Math.max(pa.y, pb.y) + 0.85;
          const mid = Math.min(pa.y, pb.y) * 0.5 + 0.35;
          const spanX = Math.hypot(pa.x - pb.x, pa.z - pb.z) + 2.0;
          let d = Math.max(distFor(top * margin, fov), distFor(spanX * margin * 9 / 16, fov));
          if (mode === 'pushIn') d *= 1 - amount * k;
          else if (mode === 'pullBack') d *= 1 + amount * k;
          const l = new THREE.Vector3(cx, mid, cz);
          const p = new THREE.Vector3(cx + Math.sin(yaw) * d, mid + lift * d, cz + Math.cos(yaw) * d);
          return buildCam(p, l, fov, 0);
        }, { blur, style: 'twoShot:' + mode });
      },

      // Tight object / phone / sign insert with bokeh
      insert(target, {
        offset = [0.45, 0.32, 1.55],
        fov = 32,
        mode = 'hold',
        amount = 0.12,
        roll = 0,
        blur = 11,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const l = toV3(target);
          let p = l.clone().add(toV3(offset));
          if (mode === 'pushIn') p = dollyVec(p, l, amount * k);
          else if (mode === 'pullBack') p = dollyVec(p, l, -amount * k);
          return buildCam(p, l, fov, roll);
        }, { blur, style: 'insert:' + mode });
      },

      // High 90° top-down "diagram / map" or overhead bed reveal
      topDown(center, {
        height = 9.5,
        height0 = height,
        height1 = height,
        tiltZ = 0.25,
        fov = 40,
        blur = 0,
        ease = 'out'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const c = toV3(center);
          const h = mix(height0, height1, k);
          return buildCam([c.x, c.y + h, c.z + tiltZ], c, fov, 0);
        }, { blur, style: 'topDown' });
      },

      // Dramatic low floor / shoe / drop angle
      low(target, {
        yaw = 0.35,
        dist = 3.2,
        height = 0.42,
        lookY = 0.95,
        fov = 42,
        mode = 'hold',
        amount = 0.10,
        blur = 0,
        ease = 'smooth'
      } = {}) {
        return wrap(u => {
          const k = easeOf(ease, u);
          const base = target && target.root ? rootPos(target) : toV3(target);
          const l = new THREE.Vector3(base.x, lookY, base.z);
          let d = dist;
          if (mode === 'pushIn') d *= 1 - amount * k;
          else if (mode === 'pullBack') d *= 1 + amount * k;
          const p = new THREE.Vector3(base.x + Math.sin(yaw) * d, height, base.z + Math.cos(yaw) * d);
          return buildCam(p, l, fov, 0);
        }, { blur, style: 'low:' + mode });
      },

      // Named beat presets tuned to the 4 reference YouTube videos
      preset(name, a, b, opts = {}) {
        switch (name) {
          case 'deadpan':    return D.close(a, { size: 1.92, yaw: 0.22, mode: 'hold', blur: 11, ...opts });
          case 'tension':    return D.close(a, { size: 1.95, yaw: -0.28, mode: 'pushIn', amount: 0.11, blur: 12, ...opts });
          case 'reveal':     return D.pullBack(a, b, { amount: 0.28, ease: 'out', ...opts });
          case 'clue':       return D.insert(a, { mode: 'pushIn', amount: 0.12, blur: 11, ...opts });
          case 'dialogue':   return D.ots(a, b, { mode: 'hold', blur: 9, ...opts });
          case 'walkLead':   return D.track(a, [0.4, 1.85, 4.6], { lookOffset: [0, 1.38, 0], local: true, fov: 36, ...opts });
          case 'walkSide':   return D.track(a, [4.8, 1.65, 1.2], { lookOffset: [0, 1.35, 0], fov: 38, ...opts });
          case 'walkFeetToFace':
            return D.track(a, [0.55, 0.55, 3.8], {
              offset1: [0.35, 1.95, 3.3],
              lookOffset: [0, 0.35, 0],
              lookOffset1: [0, 1.75, 0],
              local: true,
              fov: 38,
              ...opts
            });
          case 'cozyEnd':    return D.close(a, { size: 2.02, yaw: 0.32, mode: 'pullBack', amount: 0.08, blur: 12, ...opts });
          case 'impact':     return D.shake(D.dutch(a, b, { roll: 0.11, amount: 0.05, ...opts }), opts.shake);
          case 'map':        return D.topDown(a, { height0: 9.0, height1: 9.0, ...opts });
          case 'bedReveal':  return D.topDown(a, { height0: 3.1, height1: 5.4, tiltZ: 0.18, ease: 'out', ...opts });
          default:           return D.hold(a, b, opts);
        }
      }
    };
    return D;
  }

  return L => {
    const D = create();
    if (L) L.dir = D;
    return D;
  };
})();
