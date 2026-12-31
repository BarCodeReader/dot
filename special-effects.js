(() => {
  'use strict';

  // Shared 3D Spherical Hanabi Fireworks + 3-Layer Sky Lanterns + Borderless Typography Engine
  // Used by both special-event.html (real-time studio preview) and special-overlay.html (macOS fullscreen overlay)
  function createNightFestiveEngine() {
    const rand = (a, b) => a + Math.random() * (b - a);

    const stars = Array.from({ length: 46 }, () => ({
      x: Math.random(),
      y: rand(0.02, 0.72),
      r: rand(0.7, 1.8),
      ph: rand(0, Math.PI * 2),
      sp: rand(1.4, 3.2),
    }));

    // ---- Realistic 3D Spherical Hanabi Fireworks ----
    const rockets = [];
    const sparks = [];
    const flashes = [];
    let nextRocketIn = 0.08;

    const FW_PALETTES = [
      ['#ffd875', '#fff2c2', '#f5a631'], // Classic Golden Willow / Kamuro
      ['#ff6b8a', '#ffc8d6', '#ff3b6b'], // Crimson Rose Peony
      ['#5cc8ff', '#d4f3ff', '#3a86ff'], // Cobalt / Sapphire Blue
      ['#63e6be', '#d3f9eb', '#20c997'], // Barium Emerald
      ['#d08cff', '#f0dbff', '#9c6ade'], // Strontium Violet
      ['#ff9248', '#ffe1c2', '#ff5938'], // Warm Sunset Amber
      ['#ffffff', '#e6f4ff', '#ffe8a3'], // Titanium Silver-White
      ['#ff85a1', '#ffe07d', '#74c0fc'], // Multicolor Hanabi Festival
    ];

    const FW_SHELLS = ['chrysanthemum', 'willow', 'pistil_peony', 'brocade', 'palm'];

    function spawnFirework(W, H, forcedSizeMult = 0) {
      const pal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
      const corePal = FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
      const shell = FW_SHELLS[Math.floor(Math.random() * FW_SHELLS.length)];
      const sizeRoll = Math.random();
      const sizeMult = forcedSizeMult || (sizeRoll < 0.28 ? rand(0.58, 0.78) : sizeRoll < 0.72 ? rand(0.92, 1.22) : rand(1.32, 1.65));
      const sx = W * rand(0.12, 0.88);
      const sy = H * 1.03;
      const tx = sx + rand(-W * 0.07, W * 0.07);
      const ty = H * rand(0.14, 0.48);
      rockets.push({
        x: sx, y: sy, sx, sy, tx, ty,
        trail: [],
        t: 0, dur: rand(0.52, 0.88),
        pal, corePal, shell, sizeMult,
      });
    }

    function sphereVel(speedMin, speedMax) {
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const rXY = Math.sqrt(Math.max(0, 1 - u * u));
      const sp = rand(speedMin, speedMax);
      return {
        vx: rXY * Math.cos(theta) * sp,
        vy: u * sp,
        depth: 0.72 + 0.28 * (rXY * Math.sin(theta) * 0.5 + 0.5),
      };
    }

    function explodeRocket(rk, sf) {
      const s = sf * rk.sizeMult;
      flashes.push({ x: rk.tx, y: rk.ty, r: 10 * s, maxR: 95 * s, a: 0.46, color: rk.pal[0] });

      const addSpark = (vx, vy, color, maxLife, opts = {}) => {
        sparks.push({
          x: rk.tx, y: rk.ty,
          trail: [{ x: rk.tx, y: rk.ty }],
          maxTrail: opts.maxTrail ?? 7,
          vx, vy,
          life: 0, maxLife, color,
          size: (opts.size ?? 2.0) * Math.max(0.7, Math.min(1.35, sf * (0.75 + rk.sizeMult * 0.2))),
          gravity: (opts.gravity ?? 58) * sf,
          drag: opts.drag ?? 0.962,
          strobe: Boolean(opts.strobe),
          phase: rand(0, Math.PI * 2),
          depth: opts.depth ?? 1,
        });
      };

      if (rk.shell === 'willow') {
        const n = Math.round(72 * Math.min(1.3, 0.7 + rk.sizeMult * 0.4));
        const goldPal = Math.random() < 0.7 ? ['#ffd878', '#ffecae', '#f2a43b'] : rk.pal;
        for (let i = 0; i < n; i++) {
          const { vx, vy, depth } = sphereVel(68 * s, 148 * s);
          addSpark(vx, vy, goldPal[i % goldPal.length], rand(1.9, 2.85), {
            maxTrail: 12, gravity: 84, drag: 0.972, size: rand(1.5, 2.2), strobe: true, depth,
          });
        }
      } else if (rk.shell === 'pistil_peony') {
        const outerN = Math.round(78 * Math.min(1.3, 0.7 + rk.sizeMult * 0.4));
        for (let i = 0; i < outerN; i++) {
          const { vx, vy, depth } = sphereVel(118 * s, 162 * s);
          addSpark(vx, vy, rk.pal[i % rk.pal.length], rand(1.25, 1.85), {
            maxTrail: 8, gravity: 52, drag: 0.958, size: rand(1.8, 2.6), depth,
          });
        }
        for (let i = 0; i < 36; i++) {
          const { vx, vy, depth } = sphereVel(52 * s, 78 * s);
          addSpark(vx, vy, rk.corePal[i % rk.corePal.length], rand(1.0, 1.45), {
            maxTrail: 6, gravity: 44, drag: 0.955, size: rand(1.6, 2.2), strobe: true, depth,
          });
        }
      } else if (rk.shell === 'brocade') {
        const n = Math.round(82 * Math.min(1.3, 0.7 + rk.sizeMult * 0.4));
        for (let i = 0; i < n; i++) {
          const { vx, vy, depth } = sphereVel(72 * s, 166 * s);
          addSpark(vx, vy, rk.pal[i % rk.pal.length], rand(1.55, 2.25), {
            maxTrail: 9, gravity: 64, drag: 0.964, size: rand(1.5, 2.4), strobe: true, depth,
          });
        }
      } else if (rk.shell === 'palm') {
        const fronds = 18;
        for (let i = 0; i < fronds; i++) {
          const a = (i / fronds) * Math.PI * 2 + rand(-0.1, 0.1);
          const sp = rand(108, 152) * s;
          addSpark(Math.cos(a) * sp, Math.sin(a) * sp * 0.92 - 14 * s, rk.pal[i % rk.pal.length], rand(1.4, 2.0), {
            maxTrail: 14, gravity: 92, drag: 0.968, size: rand(2.4, 3.3), strobe: false, depth: 1,
          });
        }
        for (let i = 0; i < 24; i++) {
          const { vx, vy, depth } = sphereVel(28 * s, 58 * s);
          addSpark(vx, vy, '#fff3c4', rand(0.75, 1.15), {
            maxTrail: 4, gravity: 46, drag: 0.945, size: 1.5, strobe: true, depth,
          });
        }
      } else {
        const n = Math.round(86 * Math.min(1.3, 0.7 + rk.sizeMult * 0.4));
        for (let i = 0; i < n; i++) {
          const { vx, vy, depth } = sphereVel(112 * s, 158 * s);
          addSpark(vx, vy, rk.pal[i % rk.pal.length], rand(1.35, 1.95), {
            maxTrail: 10, gravity: 56, drag: 0.961, size: rand(1.7, 2.5), depth,
          });
        }
      }
    }

    // ---- Sky Lanterns 3-Layer Parallax Pool ----
    const lanterns = Array.from({ length: 28 }, (_, i) => {
      const depth = i < 11 ? 0 : i < 20 ? 1 : 2;
      const sc = depth === 0 ? rand(0.32, 0.50) : depth === 1 ? rand(0.58, 0.84) : rand(0.92, 1.28);
      return {
        x: Math.random(),
        y: Math.random(),
        depth,
        scale: sc,
        vy: (0.014 + depth * 0.010) * rand(0.84, 1.18),
        vx: rand(0.003, 0.011),
        flicker: rand(0, Math.PI * 2),
      };
    });
    const embers = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: rand(0.022, 0.056),
      r: rand(0.9, 2.0),
      phase: rand(0, Math.PI * 2),
    }));

    function drawLantern(ctx, x, y, sc, sec, flicker, depth) {
      const glow = 0.84 + 0.16 * Math.sin(sec * 6.2 + flicker);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.rotate(Math.sin(sec * 1.3 + flicker) * 0.055);
      ctx.globalAlpha = depth === 0 ? 0.72 : depth === 1 ? 0.88 : 0.98;

      const halo = ctx.createRadialGradient(0, 4, 2, 0, 2, 38 * glow);
      halo.addColorStop(0, 'rgba(255, 204, 108, 0.45)');
      halo.addColorStop(0.5, 'rgba(255, 138, 66, 0.16)');
      halo.addColorStop(1, 'rgba(255, 120, 50, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 2, 38, 0, Math.PI * 2);
      ctx.fill();

      const bodyG = ctx.createRadialGradient(0, 7, 2, 0, -2, 22);
      bodyG.addColorStop(0, '#fff9d6');
      bodyG.addColorStop(0.38, '#ffc266');
      bodyG.addColorStop(0.78, '#e67234');
      bodyG.addColorStop(1, '#9c3422');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.moveTo(-11.5, -13);
      ctx.quadraticCurveTo(0, -19, 11.5, -13);
      ctx.quadraticCurveTo(14.5, -1, 8.2, 13.5);
      ctx.lineTo(-8.2, 13.5);
      ctx.quadraticCurveTo(-14.5, -1, -11.5, -13);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(128, 38, 18, 0.26)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.2, -15.5); ctx.quadraticCurveTo(-5.2, -1, -3.2, 13.5);
      ctx.moveTo(4.2, -15.5); ctx.quadraticCurveTo(5.2, -1, 3.2, 13.5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(110, 42, 20, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 13.5, 8.2, 2.2, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 250, 212, ${(0.92 * glow).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 12.6, 4.6, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function layoutLines(ctx, rawText, maxW) {
      const clean = [...(rawText || '')].slice(0, 200).join('');
      const hardLines = clean.split(/[；;\n]/);
      const out = [];
      for (const rawLine of hardLines) {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          if (out.length > 0) out.push('');
          continue;
        }
        const chars = [...trimmed];
        let cur = '';
        for (const ch of chars) {
          const test = cur + ch;
          if (cur && ctx.measureText(test).width > maxW) {
            out.push(cur);
            cur = ch;
          } else {
            cur = test;
          }
        }
        if (cur) out.push(cur);
      }
      return out.length ? out : [''];
    }

    function drawBorderlessMessage(ctx, W, H, opts, sec) {
      const text = opts.text || '';
      if (!text.trim()) return;
      const fontSize = Math.max(12, Math.min(72, Number(opts.fontSize) || 32));
      const textColor = opts.textColor || 'warmWhite';

      const lineH = fontSize * 1.48;
      const maxW = Math.min(W * 0.80, 920);

      ctx.save();
      ctx.font = `700 ${fontSize}px "PingFang SC", "SF Pro Rounded", -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lines = layoutLines(ctx, text, maxW);
      const totalH = lines.length * lineH;
      const boxMaxH = H * 0.72;
      const centerY = H * 0.46;

      if (totalH > boxMaxH) {
        ctx.beginPath();
        ctx.rect(0, centerY - boxMaxH / 2, W, boxMaxH);
        ctx.clip();
      }

      let scrollOffset = 0;
      if (totalH > boxMaxH) {
        const cycleH = totalH + 54;
        scrollOffset = (sec * 26) % cycleH;
      }

      const drawBlock = (baseY) => {
        for (let i = 0; i < lines.length; i++) {
          const ly = baseY + i * lineH;
          if (ly < centerY - boxMaxH / 2 - lineH || ly > centerY + boxMaxH / 2 + lineH) continue;
          const line = lines[i];
          if (!line) continue;

          if (textColor === 'crimson') {
            ctx.shadowColor = 'rgba(255, 250, 244, 0.92)';
            ctx.shadowBlur = 10;
            ctx.lineJoin = 'round';
            ctx.lineWidth = Math.max(2.5, fontSize * 0.08);
            ctx.strokeStyle = 'rgba(255, 252, 246, 0.82)';
            ctx.strokeText(line, W / 2, ly);
            ctx.fillStyle = '#c93a46';
            ctx.fillText(line, W / 2, ly);
          } else if (textColor === 'gold') {
            ctx.shadowColor = 'rgba(54, 24, 8, 0.55)';
            ctx.shadowBlur = 14;
            const g = ctx.createLinearGradient(0, ly - fontSize * 0.5, 0, ly + fontSize * 0.5);
            g.addColorStop(0, '#fff7c8');
            g.addColorStop(0.55, '#ffd452');
            g.addColorStop(1, '#f39c2e');
            ctx.fillStyle = g;
            ctx.fillText(line, W / 2, ly);
          } else {
            ctx.shadowColor = 'rgba(26, 16, 36, 0.62)';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#fffaf0';
            ctx.fillText(line, W / 2, ly);
          }
        }
      };

      if (totalH > boxMaxH) {
        const startY = centerY - boxMaxH / 2 + lineH * 0.6 - scrollOffset;
        drawBlock(startY);
        drawBlock(startY + totalH + 54);
      } else {
        const startY = centerY - totalH / 2 + lineH * 0.5;
        drawBlock(startY);
      }

      ctx.restore();
    }

    function stepAndRender(ctx, W, H, dt, sec, opts) {
      const enableFireworks = opts.enableFireworks !== false;
      const enableLanterns = opts.enableLanterns !== false;
      const bgOpacity = Math.max(0, Math.min(1, Number(opts.bgOpacity ?? 0.62)));

      ctx.clearRect(0, 0, W, H);
      const sf = Math.min(1.28, Math.max(0.55, Math.min(W, H) / 480));

      // 1. Optional translucent twilight-night backdrop (0% = completely clear over desktop)
      if (bgOpacity > 0.005) {
        ctx.save();
        ctx.globalAlpha = bgOpacity;
        const g = ctx.createLinearGradient(0, 0, 0, H);
        if (enableLanterns && !enableFireworks) {
          g.addColorStop(0, '#0e1634');
          g.addColorStop(0.56, '#232852');
          g.addColorStop(0.86, '#583844');
          g.addColorStop(1, '#854b3c');
        } else if (enableFireworks && !enableLanterns) {
          g.addColorStop(0, '#0c0f28');
          g.addColorStop(0.58, '#1e1b44');
          g.addColorStop(1, '#40244a');
        } else {
          g.addColorStop(0, '#0c122e');
          g.addColorStop(0.55, '#22214c');
          g.addColorStop(0.85, '#4b2d4a');
          g.addColorStop(1, '#754144');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        for (const s of stars) {
          const a = (0.28 + 0.65 * Math.sin(sec * s.sp + s.ph)) * bgOpacity;
          ctx.fillStyle = `rgba(255, 246, 218, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x * W, s.y * H, s.r * sf, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Far Sky Lanterns + Embers
      if (enableLanterns) {
        for (const em of embers) {
          em.y -= em.vy * dt;
          if (em.y < -0.05) { em.y = 1.05; em.x = Math.random(); }
          const a = 0.35 + 0.55 * Math.sin(sec * 3 + em.phase);
          ctx.fillStyle = `rgba(255, 214, 130, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(em.x * W + Math.sin(sec + em.phase) * 8, em.y * H, em.r * sf, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const ln of lanterns) {
          ln.y -= ln.vy * dt;
          ln.x += ln.vx * dt;
          if (ln.y < -0.14) { ln.y = 1.14; ln.x = rand(-0.08, 0.96); }
          if (ln.x > 1.12) ln.x = -0.08;
          if (ln.depth === 0) {
            drawLantern(ctx, ln.x * W, ln.y * H, ln.scale * sf, sec, ln.flicker, ln.depth);
          }
        }
      }

      // 3. Realistic 3D Spherical Hanabi Fireworks
      if (enableFireworks) {
        nextRocketIn -= dt;
        if (nextRocketIn <= 0 && rockets.length < 5) {
          const salvoRoll = Math.random();
          if (salvoRoll < 0.30) {
            spawnFirework(W, H, rand(1.25, 1.60));
            spawnFirework(W, H, rand(0.60, 0.84));
            nextRocketIn = rand(0.75, 1.25);
          } else if (salvoRoll < 0.44) {
            spawnFirework(W, H, rand(0.62, 0.80));
            spawnFirework(W, H, rand(1.00, 1.32));
            spawnFirework(W, H, rand(0.62, 0.82));
            nextRocketIn = rand(0.95, 1.45);
          } else {
            spawnFirework(W, H);
            nextRocketIn = rand(0.42, 0.88);
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = flashes.length - 1; i >= 0; i--) {
          const fl = flashes[i];
          fl.r += 190 * dt;
          fl.a -= 1.25 * dt;
          if (fl.a <= 0) { flashes.splice(i, 1); continue; }
          const fg = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.r);
          fg.addColorStop(0, '#fffdf4');
          fg.addColorStop(0.28, fl.color);
          fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.globalAlpha = fl.a * 0.55;
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
          ctx.fill();
        }

        for (let i = rockets.length - 1; i >= 0; i--) {
          const rk = rockets[i];
          rk.t += dt;
          const p = Math.min(1, rk.t / rk.dur);
          const ease = 1 - Math.pow(1 - p, 2.3);
          rk.x = rk.sx + (rk.tx - rk.sx) * p;
          rk.y = rk.sy + (rk.ty - rk.sy) * ease;
          rk.trail.push({ x: rk.x, y: rk.y });
          if (rk.trail.length > 9) rk.trail.shift();

          for (let k = 1; k < rk.trail.length; k++) {
            const frac = k / rk.trail.length;
            ctx.globalAlpha = frac * 0.78;
            ctx.strokeStyle = rk.pal[0];
            ctx.lineWidth = (1.1 + frac * 1.4) * Math.max(0.7, sf);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(rk.trail[k - 1].x, rk.trail[k - 1].y);
            ctx.lineTo(rk.trail[k].x, rk.trail[k].y);
            ctx.stroke();
          }
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#fffdf5';
          ctx.beginPath();
          ctx.arc(rk.x, rk.y, 2.1 * Math.max(0.7, sf), 0, Math.PI * 2);
          ctx.fill();

          if (p >= 1) {
            explodeRocket(rk, sf);
            rockets.splice(i, 1);
          }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) { sparks.splice(i, 1); continue; }
          const dragPow = Math.pow(sp.drag, dt * 60);
          sp.vx *= dragPow;
          sp.vy = sp.vy * dragPow + sp.gravity * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.trail.push({ x: sp.x, y: sp.y });
          if (sp.trail.length > sp.maxTrail) sp.trail.shift();

          const remain = 1 - sp.life / sp.maxLife;
          const fade = Math.pow(remain, 0.85) * sp.depth;
          const twinkle = sp.strobe && remain < 0.55
            ? (Math.sin(sec * 36 + sp.phase) > -0.15 ? 1.0 : 0.18)
            : (0.85 + 0.15 * Math.sin(sec * 18 + sp.phase));

          const nPts = sp.trail.length;
          for (let k = 1; k < nPts; k++) {
            const frac = k / (nPts - 1);
            ctx.globalAlpha = fade * twinkle * frac * 0.85;
            ctx.strokeStyle = sp.color;
            ctx.lineWidth = Math.max(0.6, sp.size * frac);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sp.trail[k - 1].x, sp.trail[k - 1].y);
            ctx.lineTo(sp.trail[k].x, sp.trail[k].y);
            ctx.stroke();
          }

          ctx.globalAlpha = fade * twinkle;
          ctx.fillStyle = remain > 0.65 ? '#fffdf5' : sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * 0.68, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        rockets.length = 0;
        sparks.length = 0;
        flashes.length = 0;
      }

      // 4. Mid & Near Sky Lanterns
      if (enableLanterns) {
        for (const ln of lanterns) {
          if (ln.depth > 0) {
            drawLantern(ctx, ln.x * W, ln.y * H, ln.scale * sf, sec, ln.flicker, ln.depth);
          }
        }
      }

      // 5. Pure Floating Borderless Typography
      drawBorderlessMessage(ctx, W, H, opts, sec);
    }

    return { stepAndRender };
  }

  window.createNightFestiveEngine = createNightFestiveEngine;
})();
