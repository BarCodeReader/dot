(() => {
  'use strict';

  // 20 Fancy Marine Species for "冰窟垂钓" (Ice-Hole Fishing) & Arena Encyclopedia
  const FISH_CATALOG = [
    // ★ 1-star (5-7 clicks)
    { id: 'clownfish', name: '小丑鱼', rarity: 1, cm: 12, clicks: 5, shape: 'clown', c1: '#ff7028', c2: '#fffaf2', c3: '#261f1d', desc: '珊瑚海里的橙白小精灵' },
    { id: 'neon', name: '霓虹灯鱼', rarity: 1, cm: 6, clicks: 5, shape: 'neon', c1: '#1ed6f8', c2: '#ff4268', c3: '#d8f8ff', desc: '自带电光蓝红霓虹流光' },
    { id: 'sakura', name: '樱花金鱼', rarity: 1, cm: 18, clicks: 6, shape: 'goldfish', c1: '#ff96b0', c2: '#fff6f8', c3: '#f05d82', desc: '粉白薄纱大尾随波摇曳' },
    { id: 'tang', name: '蓝吊鱼', rarity: 1, cm: 22, clicks: 6, shape: 'tang', c1: '#2368de', c2: '#ffda44', c3: '#182448', desc: '宝蓝羽身配明黄剪刀尾' },
    { id: 'glass', name: '水晶玻璃鱼', rarity: 1, cm: 9, clicks: 6, shape: 'glass', c1: '#b8e6ff', c2: '#ffffff', c3: '#72b8df', desc: '晶莹半透自带珍珠微光' },

    // ★★ 2-star (7-9 clicks)
    { id: 'puffer', name: '气鼓鼓河豚', rarity: 2, cm: 28, clicks: 8, shape: 'puffer', c1: '#d9a44c', c2: '#fff4d4', c3: '#8f6224', desc: '圆滚滚带刺还会鼓腮帮' },
    { id: 'seahorse', name: '黄金海马', rarity: 2, cm: 15, clicks: 7, shape: 'seahorse', c1: '#e8a832', c2: '#ffe79c', c3: '#a86716', desc: '优雅卷尾的暖金海骑士' },
    { id: 'flying', name: '银翼飞鱼', rarity: 2, cm: 34, clicks: 8, shape: 'flying', c1: '#4d8fd6', c2: '#edf7ff', c3: '#28548c', desc: '展开半透银翼贴浪滑翔' },
    { id: 'jelly', name: '草莓水母', rarity: 2, cm: 30, clicks: 8, shape: 'jelly', c1: '#f57c9c', c2: '#ffdce6', c3: '#d94872', desc: '果冻粉伞配丝绸触须' },
    { id: 'octopus', name: '蓝环章鱼', rarity: 2, cm: 16, clicks: 9, shape: 'octopus', c1: '#e6b868', c2: '#2ad4ff', c3: '#9c6e2c', desc: '奶油肌底点缀荧光蓝环' },
    { id: 'parrot', name: '彩虹鹦嘴鱼', rarity: 2, cm: 45, clicks: 9, shape: 'parrot', c1: '#2ac4a8', c2: '#ff85b3', c3: '#ffdc5c', desc: '青绿珊瑚粉紫珠光渐变' },

    // ★★★ 3-star (9-12 clicks)
    { id: 'lionfish', name: '火焰狮子鱼', rarity: 3, cm: 38, clicks: 10, shape: 'lion', c1: '#d9483b', c2: '#fff5ea', c3: '#7c1e18', desc: '红白羽鳍如孔雀华丽开屏' },
    { id: 'betta', name: '星空斗鱼', rarity: 3, cm: 14, clicks: 10, shape: 'betta', c1: '#353ea8', c2: '#9a72f5', c3: '#ffe285', desc: '深蓝银河碎金半月丝尾' },
    { id: 'eel', name: '电光鳗鱼', rarity: 3, cm: 120, clicks: 11, shape: 'eel', c1: '#2a7cb5', c2: '#78f5ff', c3: '#ffe252', desc: '游动时闪烁青金电流纹' },
    { id: 'koi', name: '昭和三色锦鲤', rarity: 3, cm: 65, clicks: 11, shape: 'koi', c1: '#fffaf4', c2: '#e24436', c3: '#262322', desc: '红黑白水墨锦鳞兆丰年' },
    { id: 'sunfish', name: '月光翻车鱼', rarity: 3, cm: 190, clicks: 12, shape: 'sunfish', c1: '#8aa5c9', c2: '#edf4ff', c3: '#536c91', desc: '沐浴月光的银蓝大圆盘' },

    // ★★★★ - ★★★★★ 4-5 star (12-15 clicks)
    { id: 'angler', name: '深海鮟鱇鱼', rarity: 4, cm: 85, clicks: 13, shape: 'angler', c1: '#433663', c2: '#ffe478', c3: '#74629e', desc: '提着暖黄小灯笼的深海捕手' },
    { id: 'manta', name: '深渊魔鬼鱼', rarity: 4, cm: 280, clicks: 14, shape: 'manta', c1: '#2b4061', c2: '#dfeeff', c3: '#5c89c2', desc: '展开双翼的幽蓝海洋滑翔机' },
    { id: 'oarfish', name: '绯冠皇带鱼', rarity: 4, cm: 420, clicks: 14, shape: 'oarfish', c1: '#d4e4f4', c2: '#eb4b5c', c3: '#89a7c7', desc: '银白龙缎配绯红飘逸羽冠' },
    { id: 'whaleshark', name: '星辰鲸鲨', rarity: 5, cm: 680, clicks: 15, shape: 'whaleshark', c1: '#274373', c2: '#fff2ba', c3: '#5a84be', desc: '背脊缀满银河星点 · 隐藏款' },
  ];

  window.DOT_FISH_CATALOG = FISH_CATALOG;

  function drawGlossyEye(ctx, x, y, r, irisCol = '#f2c86b') {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 24, 32, 0.25)';
    ctx.beginPath(); ctx.arc(x, y + 0.5, r * 1.15, 0, Math.PI * 2); ctx.fill();

    const ig = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
    ig.addColorStop(0, '#fffdf5');
    ig.addColorStop(0.55, irisCol);
    ig.addColorStop(1, '#3b3328');
    ctx.fillStyle = ig;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#151820';
    ctx.beginPath(); ctx.arc(x + r * 0.12, y, r * 0.56, 0, Math.PI * 2); ctx.fill();

    // Twin specular catchlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.28, r * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath(); ctx.arc(x + r * 0.28, y + r * 0.24, r * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawFinRays(ctx, ox, oy, tips, strokeCol) {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 0.85;
    ctx.lineCap = 'round';
    for (const [tx, ty] of tips) {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScaleShimmer(ctx, cx, cy, rx, ry, col = 'rgba(255,255,255,0.22)') {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.85;
    for (let row = -1; row <= 1; row++) {
      for (let colIdx = -2; colIdx <= 1; colIdx++) {
        const sx = cx + colIdx * (rx * 0.34) + (row % 2 === 0 ? 0 : rx * 0.17);
        const sy = cy + row * (ry * 0.36);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, ry * 0.22), -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Lifelike naturalist painterly Canvas renderer for all 20 species
  function drawRealisticFish(ctx, fish, cx, cy, scale = 1, t = 0, opts = {}) {
    if (!fish) return;
    const locked = Boolean(opts.locked);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const wag = Math.sin(t * 4.5) * 0.08;
    const bob = Math.sin(t * 2.5) * 1.6;
    if (!opts.still) ctx.translate(0, bob);

    if (locked) {
      ctx.filter = 'brightness(0.18) saturate(0) opacity(0.32)';
    }

    const { shape, c1, c2, c3 } = fish;

    if (shape === 'puffer') {
      const puff = 1 + Math.sin(t * 3.6) * 0.04;
      ctx.scale(puff, puff);
      // Translucent delicate spikes around sphere
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        const sg = ctx.createLinearGradient(20, 0, 29, 0);
        sg.addColorStop(0, c3);
        sg.addColorStop(1, '#fff6df');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(21, -2.1); ctx.lineTo(29.5, 0); ctx.lineTo(21, 2.1); ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Translucent fan tail
      ctx.fillStyle = 'rgba(232, 198, 128, 0.78)';
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.quadraticCurveTo(-29, -10, -34, -8 + wag * 22);
      ctx.quadraticCurveTo(-30, 0, -34, 8 + wag * 22);
      ctx.quadraticCurveTo(-29, 10, -20, 0);
      ctx.fill();
      drawFinRays(ctx, -21, 0, [[-32, -5], [-31, 0], [-32, 5]], 'rgba(143,98,36,0.38)');

      // 3D spherical body with warm olive-gold dorsal & creamy pearl belly
      const bg = ctx.createRadialGradient(-5, -10, 4, 0, 2, 26);
      bg.addColorStop(0, '#f4d58c');
      bg.addColorStop(0.45, c1);
      bg.addColorStop(0.68, '#edd59c');
      bg.addColorStop(1, c2);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, 0, 24.5, 22.5, 0, 0, Math.PI * 2); ctx.fill();

      // Natural dappled puffer dorsal spots
      ctx.fillStyle = 'rgba(126, 86, 30, 0.34)';
      for (const [dx, dy, dr] of [[-11, -11, 3.2], [-3, -15, 2.6], [4, -12, 2.8], [-7, -5, 2.2], [-15, -4, 2.4]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, dr, dr * 0.75, -0.2, 0, Math.PI * 2); ctx.fill();
      }
      // Fluttering translucent pectoral fin
      ctx.fillStyle = 'rgba(255, 248, 226, 0.72)';
      ctx.beginPath(); ctx.ellipse(-2, 4, 6.5, 4.2, -0.3 + Math.sin(t * 10) * 0.25, 0, Math.PI * 2); ctx.fill();
      // Glossy eye & tiny expressive mouth
      drawGlossyEye(ctx, 11.5, -5.5, 4.5, '#c2e6f0');
      ctx.fillStyle = 'rgba(235, 134, 136, 0.38)';
      ctx.beginPath(); ctx.ellipse(13, 4.5, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c3; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(20.5, 2.2, 2.4, 0.2, Math.PI * 1.8); ctx.stroke();

    } else if (shape === 'angler') {
      // Arched bioluminescent illicium stalk + glowing amber esca lantern
      const lx = 29, ly = -15 + Math.sin(t * 3.6) * 2.8;
      ctx.strokeStyle = '#9282bd'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(5, -16); ctx.bezierCurveTo(14, -36, 26, -30, lx, ly); ctx.stroke();

      const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, 18);
      halo.addColorStop(0, '#fffef2');
      halo.addColorStop(0.32, 'rgba(255, 228, 120, 0.92)');
      halo.addColorStop(0.65, 'rgba(255, 186, 86, 0.28)');
      halo.addColorStop(1, 'rgba(255, 186, 86, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(lx, ly, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath(); ctx.arc(lx, ly, 3.8, 0, Math.PI * 2); ctx.fill();

      // Translucent deep-sea spiny tail & dorsal fin
      ctx.fillStyle = 'rgba(116, 98, 158, 0.72)';
      ctx.beginPath();
      ctx.moveTo(-18, 1); ctx.lineTo(-35, -12 + wag * 18); ctx.quadraticCurveTo(-29, 0, -35, 12 + wag * 18); ctx.closePath();
      ctx.fill();
      drawFinRays(ctx, -19, 1, [[-33, -8], [-31, 0], [-33, 8]], 'rgba(220,210,248,0.4)');

      // Sculpted deep-sea body with iridescent indigo-plum shading
      const ag = ctx.createRadialGradient(-4, -8, 4, -2, 4, 26);
      ag.addColorStop(0, '#7c6aa8');
      ag.addColorStop(0.55, c1);
      ag.addColorStop(1, '#221a38');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(20, 4);
      ctx.bezierCurveTo(21, -14, 2, -21, -14, -14);
      ctx.bezierCurveTo(-25, -8, -25, 10, -14, 17);
      ctx.bezierCurveTo(2, 23, 21, 18, 22, 9);
      ctx.closePath();
      ctx.fill();

      // Subtle lateral bioluminescent pores
      ctx.fillStyle = 'rgba(155, 228, 255, 0.45)';
      for (const [px, py] of [[-12, -2], [-6, 1], [-10, 6], [-2, 8]]) {
        ctx.beginPath(); ctx.arc(px, py, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      // Expressive underbite jaw & needle-like white fangs
      ctx.strokeStyle = '#1b142c'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(4, 12); ctx.quadraticCurveTo(14, 15, 21, 7); ctx.stroke();
      ctx.fillStyle = '#f8f6ff';
      for (let i = 0; i < 4; i++) {
        const fx = 6 + i * 3.9;
        const fy = 12.8 - i * 0.9;
        ctx.beginPath(); ctx.moveTo(fx - 1.2, fy); ctx.lineTo(fx + 0.3, fy - 4.4); ctx.lineTo(fx + 1.4, fy - 0.3); ctx.fill();
      }
      drawGlossyEye(ctx, 9.5, -4.5, 4.3, '#88e4ff');

    } else if (shape === 'manta') {
      const flap = Math.sin(t * 3.2) * 5.5;
      // Slender tapering whip tail
      ctx.strokeStyle = '#253957'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 8); ctx.quadraticCurveTo(-24, 18, -36, 26 + flap * 0.35); ctx.stroke();

      // Majestic sweeping triangular wings with 3D dorsal sheen
      const mg = ctx.createLinearGradient(-16, -28, 24, 24);
      mg.addColorStop(0, '#466a9e');
      mg.addColorStop(0.5, c1);
      mg.addColorStop(1, '#1d2d47');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(22, -6);
      ctx.quadraticCurveTo(26, -14, 30, -10); // right cephalic fin
      ctx.quadraticCurveTo(14, -22, -4, -31 + flap); // upper wing tip
      ctx.quadraticCurveTo(-11, -10, -15, 7);
      ctx.quadraticCurveTo(-4, 20, 12, 28 - flap); // lower wing tip
      ctx.quadraticCurveTo(20, 13, 24, 2);
      ctx.quadraticCurveTo(29, 2, 22, -6);
      ctx.closePath();
      ctx.fill();

      // Authentic pale chalk-white shoulder chevron markings
      ctx.fillStyle = 'rgba(224, 239, 255, 0.56)';
      ctx.beginPath();
      ctx.moveTo(14, -10); ctx.quadraticCurveTo(2, -16, -2, -6); ctx.quadraticCurveTo(6, -5, 14, -10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(15, 2); ctx.quadraticCurveTo(5, 11, 2, 2); ctx.quadraticCurveTo(9, 1, 15, 2);
      ctx.fill();

      // Subtle dorsal ridge highlight
      ctx.strokeStyle = 'rgba(186, 218, 252, 0.42)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(18, -3); ctx.lineTo(-10, 6); ctx.stroke();

      drawGlossyEye(ctx, 20, -7.2, 2.3, '#c8e4ff');
      drawGlossyEye(ctx, 21.5, -0.8, 2.3, '#c8e4ff');

    } else if (shape === 'jelly') {
      // Silky undulating translucent tentacles & frilly oral arms
      for (let i = -3; i <= 3; i++) {
        const sx = i * 4.5;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(245, 124, 156, 0.72)' : 'rgba(255, 210, 224, 0.85)';
        ctx.lineWidth = i % 2 === 0 ? 2.0 : 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, 2);
        ctx.bezierCurveTo(
          sx + Math.sin(t * 3.8 + i) * 6, 12,
          sx - Math.sin(t * 3.8 + i) * 5, 20,
          sx + Math.sin(t * 3.8 + i * 1.4) * 5, 29
        );
        ctx.stroke();
      }
      // Glass-like layered bell dome
      const jg = ctx.createRadialGradient(-6, -12, 3, 0, -2, 25);
      jg.addColorStop(0, 'rgba(255, 250, 252, 0.96)');
      jg.addColorStop(0.42, 'rgba(255, 198, 216, 0.88)');
      jg.addColorStop(0.85, 'rgba(242, 114, 150, 0.86)');
      jg.addColorStop(1, 'rgba(214, 70, 114, 0.9)');
      ctx.fillStyle = jg;
      ctx.beginPath();
      ctx.arc(0, 2, 22, Math.PI, 0, false);
      ctx.quadraticCurveTo(14, -2, 7, 3);
      ctx.quadraticCurveTo(0, -2, -7, 3);
      ctx.quadraticCurveTo(-14, -2, -22, 2);
      ctx.closePath();
      ctx.fill();
      // Glowing inner clover organs + specular glass rim
      ctx.fillStyle = 'rgba(255, 240, 246, 0.55)';
      ctx.beginPath(); ctx.ellipse(-5, -8, 4, 6, -0.3, 0, Math.PI * 2); ctx.ellipse(5, -8, 4, 6, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 2, 18, -Math.PI * 0.82, -Math.PI * 0.52); ctx.stroke();

    } else if (shape === 'seahorse') {
      // Translucent fluttering dorsal fin
      ctx.fillStyle = 'rgba(255, 238, 178, 0.78)';
      ctx.beginPath(); ctx.ellipse(-11, -3, 7, 9, -0.15 + Math.sin(t * 10) * 0.15, 0, Math.PI * 2); ctx.fill();
      // Sculpted golden S-curve body & coiled tail
      const sg = ctx.createLinearGradient(-10, -24, 14, 24);
      sg.addColorStop(0, '#ffe38e'); sg.addColorStop(0.5, c1); sg.addColorStop(1, c3);
      ctx.strokeStyle = sg; ctx.lineWidth = 9.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -18);
      ctx.bezierCurveTo(-12, -8, 12, 8, -2, 20);
      ctx.arc(-7.5, 20, 5.5, 0, Math.PI * 1.45);
      ctx.stroke();
      // Armored ridge highlights
      ctx.strokeStyle = 'rgba(255, 248, 214, 0.55)'; ctx.lineWidth = 1.4;
      for (let ry = -10; ry <= 10; ry += 5) {
        ctx.beginPath(); ctx.moveTo(-4, ry); ctx.lineTo(5, ry + 1.5); ctx.stroke();
      }
      // Head, coronet crown & tubular snout
      ctx.fillStyle = c1;
      ctx.beginPath(); ctx.arc(4.5, -18, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(3, -31); ctx.lineTo(7, -25); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = c1; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(10, -18); ctx.lineTo(21, -16); ctx.stroke();
      drawGlossyEye(ctx, 6.5, -19.5, 2.8, '#ffe994');

    } else if (shape === 'octopus') {
      // 6 gracefully curling tentacles with pale suckers
      for (let i = -2.5; i <= 2.5; i += 1) {
        const sway = Math.sin(t * 3.6 + i) * 4;
        ctx.strokeStyle = c1; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(i * 4.5, 5);
        ctx.quadraticCurveTo(i * 10, 15, i * 11 + sway, 24);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 248, 228, 0.75)';
        ctx.beginPath(); ctx.arc(i * 9 + sway * 0.5, 18, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      // Sculpted rounded mantle
      const og = ctx.createRadialGradient(-5, -12, 3, 0, -5, 19);
      og.addColorStop(0, '#fae0a2'); og.addColorStop(0.65, c1); og.addColorStop(1, c3);
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.ellipse(0, -6, 17, 15.5, 0, 0, Math.PI * 2); ctx.fill();
      // Iridescent electric-blue rings with dark halos!
      for (const [rx, ry] of [[-7, -12], [6.5, -12], [0, -1], [-10.5, 0], [10.5, 0], [0, -15]]) {
        ctx.strokeStyle = 'rgba(72, 46, 18, 0.55)'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(rx, ry, 2.9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = c2; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(rx, ry, 2.9, 0, Math.PI * 2); ctx.stroke();
      }
      drawGlossyEye(ctx, -5.5, -3.5, 2.9, '#fff2c2');
      drawGlossyEye(ctx, 5.5, -3.5, 2.9, '#fff2c2');

    } else if (shape === 'whaleshark') {
      // Sweeping crescent shark tail + dorsal + pectoral fins
      ctx.fillStyle = '#1e355e';
      ctx.beginPath();
      ctx.moveTo(-18, 0); ctx.lineTo(-36, -15 + wag * 16); ctx.quadraticCurveTo(-29, 0, -35, 11 + wag * 16); ctx.closePath();
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-11, -24); ctx.quadraticCurveTo(0, -19, 6, -12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, 9); ctx.lineTo(-6, 25); ctx.quadraticCurveTo(6, 20, 14, 11); ctx.closePath(); ctx.fill();

      // Broad streamlined body with deep starry indigo back & silvery belly
      const wg = ctx.createLinearGradient(0, -15, 0, 15);
      wg.addColorStop(0, '#3a629c');
      wg.addColorStop(0.55, c1);
      wg.addColorStop(0.75, '#b6cde6');
      wg.addColorStop(1, '#eef5fc');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.ellipse(2, 0, 27.5, 14.5, 0, 0, Math.PI * 2); ctx.fill();

      // Subtle gill slits
      ctx.strokeStyle = 'rgba(20, 32, 56, 0.42)'; ctx.lineWidth = 1.1;
      for (let g = 0; g < 3; g++) {
        ctx.beginPath(); ctx.moveTo(12 - g * 2.6, -2); ctx.lineTo(11.5 - g * 2.6, 5); ctx.stroke();
      }
      // Constellation of glowing golden-cream stars across dorsal back!
      ctx.fillStyle = c2;
      for (const [sx, sy, sr] of [[-14, -5, 1.8], [-7, -8, 2.1], [0, -7, 1.6], [7, -6, 1.9], [14, -4, 1.4], [-10, 0, 1.5], [-2, -1, 1.8], [6, 0, 1.5], [-16, 1, 1.3]]) {
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      drawGlossyEye(ctx, 21.5, -2.5, 2.6, '#d6ebff');

    } else if (shape === 'eel' || shape === 'oarfish') {
      // Flowing crimson crest on oarfish
      if (shape === 'oarfish') {
        ctx.strokeStyle = c2; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(22, -7); ctx.quadraticCurveTo(14, -22, 8, -24);
        ctx.moveTo(24, -7); ctx.quadraticCurveTo(21, -24, 16, -27);
        ctx.stroke();
      }
      // Metallic sinuous ribbon body
      const eg = ctx.createLinearGradient(-32, -12, 28, 12);
      eg.addColorStop(0, c3); eg.addColorStop(0.5, c1); eg.addColorStop(1, '#ffffff');
      ctx.strokeStyle = eg; ctx.lineWidth = shape === 'oarfish' ? 9.5 : 11; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-31, 6 + Math.sin(t * 4.5) * 4.5);
      ctx.bezierCurveTo(-12, -17, 8, 18, 26, -4);
      ctx.stroke();
      // Glowing electric or crimson dorsal ribbon line
      ctx.strokeStyle = c2; ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-27, 4 + Math.sin(t * 4.5) * 3.8);
      ctx.bezierCurveTo(-10, -15, 8, 16, 23, -5);
      ctx.stroke();
      drawGlossyEye(ctx, 24.5, -5.2, 2.6, shape === 'oarfish' ? '#ffcad0' : '#a8f6ff');

    } else if (shape === 'sunfish') {
      // Tall dorsal & anal paddle fins
      ctx.fillStyle = c3;
      ctx.beginPath(); ctx.moveTo(-5, -17); ctx.quadraticCurveTo(-12, -33, -2, -33); ctx.lineTo(6, -18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-5, 17); ctx.quadraticCurveTo(-12, 33, -2, 33); ctx.lineTo(6, 18); ctx.closePath(); ctx.fill();
      // Silvery moonlit oval disc body
      const sg = ctx.createRadialGradient(4, -6, 4, 2, 0, 24);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.55, c2); sg.addColorStop(1, c1);
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(2, 0, 22, 20, 0, 0, Math.PI * 2); ctx.fill();
      drawScaleShimmer(ctx, 0, 0, 14, 12, 'rgba(83,108,145,0.2)');
      drawGlossyEye(ctx, 13.5, -4, 3.3, '#d4e8ff');
      ctx.strokeStyle = c3; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(21, 3, 2.8, 0, Math.PI * 2); ctx.stroke();

    } else {
      // Sculpted anatomical fish: clown, neon, goldfish, tang, glass, flying, parrot, lion, betta, koi
      const isVeil = shape === 'goldfish' || shape === 'betta';
      const bodyRx = shape === 'neon' ? 22 : shape === 'koi' ? 23 : 20;
      const bodyRy = shape === 'neon' ? 8.5 : shape === 'tang' ? 14.5 : 13;

      // 1. Translucent dorsal & pelvic fins
      ctx.save();
      ctx.fillStyle = shape === 'betta' || shape === 'goldfish' ? c2 : c1;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(-8, -bodyRy * 0.85);
      ctx.quadraticCurveTo(2, -bodyRy * (isVeil ? 1.9 : 1.5), 11, -bodyRy * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, bodyRy * 0.82);
      ctx.quadraticCurveTo(1, bodyRy * 1.45, 8, bodyRy * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Caudal (tail) fin with delicate rays
      const tailCol = shape === 'tang' ? c2 : shape === 'betta' ? c2 : c1;
      ctx.save();
      const tg = ctx.createLinearGradient(-14, 0, -35, 0);
      tg.addColorStop(0, tailCol);
      tg.addColorStop(1, shape === 'goldfish' || shape === 'betta' ? '#fff7fa' : tailCol);
      ctx.fillStyle = tg;
      ctx.globalAlpha = shape === 'glass' ? 0.55 : 0.92;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(-24, isVeil ? -21 : -12, -34, isVeil ? -17 + wag * 24 : -11 + wag * 18);
      ctx.quadraticCurveTo(-27, 0, -34, isVeil ? 17 + wag * 24 : 11 + wag * 18);
      ctx.quadraticCurveTo(-24, isVeil ? 21 : 12, -14, 0);
      ctx.fill();
      drawFinRays(ctx, -16, 0, [[-31, -10], [-30, -3], [-30, 3], [-31, 10]], 'rgba(255,255,255,0.45)');
      ctx.restore();

      // Special fins: Lionfish feathered spines or Flying Fish translucent wings
      if (shape === 'lion') {
        for (let i = -3; i <= 3; i++) {
          ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
          ctx.lineWidth = 2.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(i * 3.8, -10); ctx.quadraticCurveTo(i * 5 - 3, -20, i * 6.5 - 5, -27); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(i * 3, 10); ctx.quadraticCurveTo(i * 4.5 - 2, 19, i * 5.5 - 4, 25); ctx.stroke();
        }
      } else if (shape === 'flying') {
        ctx.fillStyle = 'rgba(222, 242, 255, 0.82)';
        ctx.beginPath(); ctx.moveTo(5, -4); ctx.quadraticCurveTo(-6, -24, -18, -24); ctx.lineTo(-15, -8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(5, 4); ctx.quadraticCurveTo(-6, 24, -18, 24); ctx.lineTo(-15, 8); ctx.closePath(); ctx.fill();
        drawFinRays(ctx, 3, -5, [[-14, -21], [-14, -15], [-13, -10]], 'rgba(77,143,214,0.45)');
      }

      // 3. Sculpted 3D fish body (tapered snout & tail peduncle)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bodyRx + 2, 0);
      ctx.bezierCurveTo(bodyRx * 0.7, -bodyRy * 1.08, -bodyRx * 0.45, -bodyRy * 1.05, -bodyRx + 2, 0);
      ctx.bezierCurveTo(-bodyRx * 0.45, bodyRy * 1.05, bodyRx * 0.7, bodyRy * 1.08, bodyRx + 2, 0);
      ctx.closePath();
      ctx.clip();

      const bg = ctx.createLinearGradient(0, -bodyRy, 0, bodyRy);
      if (shape === 'parrot') {
        bg.addColorStop(0, c1); bg.addColorStop(0.5, c2); bg.addColorStop(1, c3);
      } else if (shape === 'betta') {
        bg.addColorStop(0, '#5a68e0'); bg.addColorStop(0.55, c1); bg.addColorStop(1, c2);
      } else if (shape === 'glass') {
        bg.addColorStop(0, 'rgba(184,230,255,0.68)'); bg.addColorStop(0.5, 'rgba(255,255,255,0.45)'); bg.addColorStop(1, 'rgba(142,202,230,0.62)');
      } else {
        bg.addColorStop(0, c1);
        bg.addColorStop(0.65, c1);
        bg.addColorStop(1, shape === 'koi' ? '#f0e6dc' : '#fff8ee');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(-bodyRx - 2, -bodyRy - 2, bodyRx * 2 + 6, bodyRy * 2 + 4);

      // Species markings clipped cleanly inside body
      if (shape === 'clown') {
        ctx.fillStyle = c2;
        ctx.strokeStyle = c3; ctx.lineWidth = 1.4;
        for (const sx of [-7, 5.5]) {
          ctx.beginPath(); ctx.ellipse(sx, 0, 3.2, bodyRy + 2, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (shape === 'neon') {
        ctx.strokeStyle = c1; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(18, -2); ctx.stroke();
        ctx.strokeStyle = c2; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(-18, 2.5); ctx.lineTo(6, 2.5); ctx.stroke();
      } else if (shape === 'tang') {
        ctx.fillStyle = c3;
        ctx.beginPath(); ctx.moveTo(-12, -5); ctx.quadraticCurveTo(0, -11, 10, -4); ctx.quadraticCurveTo(0, 2, -12, -5); ctx.fill();
      } else if (shape === 'koi') {
        ctx.fillStyle = c2;
        ctx.beginPath(); ctx.ellipse(5, -5, 8, 5.5, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-10, -3, 5, 4, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c3;
        ctx.beginPath(); ctx.ellipse(-2, 3, 5.5, 4, 0.2, 0, Math.PI * 2); ctx.fill();
      } else if (shape === 'lion') {
        ctx.fillStyle = c2;
        for (let sx = -12; sx <= 10; sx += 5.5) {
          ctx.fillRect(sx, -bodyRy, 2.2, bodyRy * 2);
        }
      } else if (shape === 'glass') {
        ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.stroke();
        for (let bx = -10; bx <= 6; bx += 4) {
          ctx.beginPath(); ctx.moveTo(bx, -5); ctx.lineTo(bx - 1, 5); ctx.stroke();
        }
      } else if (shape === 'betta') {
        ctx.fillStyle = c3;
        for (const [gx, gy] of [[-8, -4], [-2, 1], [4, -5], [-12, 2], [2, 4]]) {
          ctx.beginPath(); ctx.arc(gx, gy, 1.1, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Pearlescent scale shimmer + dorsal highlight
      drawScaleShimmer(ctx, -1, 0, bodyRx * 0.8, bodyRy * 0.8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.beginPath(); ctx.ellipse(2, -bodyRy * 0.48, bodyRx * 0.55, bodyRy * 0.22, -0.05, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Delicate gill arc + fluttering pectoral fin
      ctx.strokeStyle = 'rgba(30, 34, 44, 0.24)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(8, 0, bodyRy * 0.48, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke();

      ctx.fillStyle = 'rgba(255, 252, 246, 0.58)';
      ctx.beginPath(); ctx.ellipse(1, 4.5, 5.5, 3.0, -0.35 + Math.sin(t * 8) * 0.15, 0, Math.PI * 2); ctx.fill();

      drawGlossyEye(ctx, bodyRx * 0.62, -bodyRy * 0.22, Math.max(2.6, bodyRy * 0.24), '#ffe294');
    }

    ctx.restore();
  }

  window.dotDrawRealisticFish = drawRealisticFish;

  // ============================================================
  // Ice-Hole Fishing Canvas Renderer (冰窟垂钓)
  // Snowy glacial ice rim + deep crystal ice hole + bobber +
  // green tug-of-war reel ring (never snaps!) + lifelike fish card!
  // ============================================================
  class IceFishingRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 186;
      this.canvas.height = 186;
      this.active = false;
      this.viewState = {
        phase: 'idle', // idle | waiting | fight | caught | escaped
        progress: 0,
        struggling: false,
        fish: null,
        clicksLeft: 15,
      };
      this.splashUntil = 0;
      this.rafId = null;
    }

    setState({ active, viewState }) {
      this.active = Boolean(active);
      if (viewState) this.viewState = { ...this.viewState, ...viewState };
      if (!this.active) {
        this.stopLoop();
        return;
      }
      this.ensureLoop();
    }

    triggerSplash() {
      this.splashUntil = performance.now() + 360;
      this.ensureLoop();
    }

    ensureLoop() {
      if (this.rafId) return;
      const tick = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        this.draw(now);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    drawIceHole(ctx, sec, struggling, hasSplash) {
      const cx = 93;
      const cy = 93;

      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.clip();

      // 1. Snowy frost ice shelf background
      const snowGrad = ctx.createRadialGradient(78, 66, 16, cx, cy, 94);
      snowGrad.addColorStop(0, '#f8fcff');
      snowGrad.addColorStop(0.65, '#dfeffb');
      snowGrad.addColorStop(1, '#bfdcf2');
      ctx.fillStyle = snowGrad;
      ctx.fillRect(0, 0, 186, 186);

      // Subtle glacial hairline cracks on the ice shelf
      ctx.strokeStyle = 'rgba(126, 174, 214, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      for (const pts of [
        [[18, 52], [38, 62], [50, 74]],
        [[148, 42], [132, 60], [126, 72]],
        [[26, 140], [46, 130], [56, 122]],
        [[154, 138], [134, 128]],
      ]) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
      }

      // 2. Sculpted glacial ice-rim bevel around the circular hole
      const holeY = 98;
      const holeRx = 56;
      const holeRy = 44;

      ctx.fillStyle = '#a8d3f0';
      ctx.beginPath(); ctx.ellipse(cx, holeY - 3, holeRx + 4, holeRy + 4, 0, 0, Math.PI * 2); ctx.fill();

      // 3. Deep crystal-blue ice-hole water
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, holeY, holeRx, holeRy, 0, 0, Math.PI * 2); ctx.clip();

      const waterGrad = ctx.createRadialGradient(cx, holeY - 8, 6, cx, holeY + 6, holeRx + 6);
      waterGrad.addColorStop(0, struggling ? '#3d88ba' : '#4ba0d4');
      waterGrad.addColorStop(0.55, '#246696');
      waterGrad.addColorStop(1, '#123a5e');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(cx - holeRx - 4, holeY - holeRy - 4, holeRx * 2 + 8, holeRy * 2 + 8);

      // Inner ice wall shadow at top edge of hole
      ctx.strokeStyle = 'rgba(218, 240, 255, 0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(cx, holeY - 2, holeRx - 1, holeRy - 1, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();

      // Gentle expanding water ripples (faster when struggling or splashing)
      const rippleSpeed = struggling ? 44 : 18;
      const count = struggling ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const r = ((sec * rippleSpeed + i * 18) % 44) + 6;
        ctx.strokeStyle = `rgba(220, 246, 255, ${(Math.max(0, 1 - r / 50) * (struggling ? 0.7 : 0.45)).toFixed(3)})`;
        ctx.lineWidth = struggling ? 2.2 : 1.5;
        ctx.beginPath(); ctx.ellipse(cx, holeY + 4, r, r * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
      }

      if (hasSplash) {
        ctx.fillStyle = 'rgba(240, 252, 255, 0.85)';
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + sec * 4;
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * 18, holeY + Math.sin(ang) * 10, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // Crisp frosted ice-hole lip highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.ellipse(cx, holeY, holeRx, holeRy, 0, 0, Math.PI * 2); ctx.stroke();

      // Tiny sparkling snow crystals on the snow bank
      for (const [sx, sy, sp] of [[44, 34, 0.4], [142, 36, 1.8], [32, 118, 2.7], [150, 126, 3.9]]) {
        const a = 0.45 + 0.55 * Math.sin(sec * 2.4 + sp);
        ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 2.0, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    }

    drawBobber(ctx, cx, cy, dip, shake) {
      ctx.save();
      ctx.translate(cx + shake, cy + dip);
      // Fishing line going up-right
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(16, -40, 44, -66); ctx.stroke();
      // Red & cream bobber
      ctx.fillStyle = '#ec5a5a';
      ctx.beginPath(); ctx.arc(0, 0, 10.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#c83e3e'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(0, -10.5); ctx.lineTo(0, -17); ctx.stroke();
      ctx.restore();
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      const sec = now / 1000;
      const vs = this.viewState;
      const cx = 93;
      const cy = 93;

      ctx.clearRect(0, 0, 186, 186);

      if (vs.phase === 'caught' && vs.fish) {
        // Frosty sunlit trophy spotlight showing the lifelike caught fish!
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, 88, 0, Math.PI * 2); ctx.clip();
        const bg = ctx.createRadialGradient(cx, cy - 10, 8, cx, cy, 90);
        bg.addColorStop(0, '#fffcf0');
        bg.addColorStop(0.55, '#d9effc');
        bg.addColorStop(1, '#a9d3f2');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 186, 186);

        drawRealisticFish(ctx, vs.fish, cx, cy + 2, 1.75, sec);

        // Gentle celebratory ice-gold sparkles
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + sec * 0.7;
          const r = 68 + Math.sin(sec * 3 + i) * 4;
          ctx.fillStyle = 'rgba(255, 245, 200, 0.85)';
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(cx, cy, 88, 0, Math.PI * 2); ctx.stroke();
        return;
      }

      const hasSplash = now < this.splashUntil;
      this.drawIceHole(ctx, sec, vs.phase === 'fight' && vs.struggling, hasSplash);

      if (vs.phase === 'idle' || vs.phase === 'escaped') {
        this.drawBobber(ctx, cx, 98, Math.sin(sec * 2.2) * 2.5, 0);
      } else if (vs.phase === 'waiting') {
        this.drawBobber(ctx, cx, 100, Math.sin(sec * 4.8) * 3.5, 0);
      } else if (vs.phase === 'fight') {
        const shake = vs.struggling ? Math.sin(sec * 38) * 6.5 : Math.sin(sec * 16) * 2.0;
        const dip = vs.struggling ? 7 : 3;
        this.drawBobber(ctx, cx, 102, dip, shake);

        // Clean green progress ring around the ice hole (retreats slightly when fish struggles — never snaps!)
        const p = Math.max(0, Math.min(1, (vs.progress || 0) / 100));
        ctx.save();
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(79, 184, 120, 0.22)';
        ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = vs.struggling ? '#54c48a' : '#42b36e';
        ctx.beginPath(); ctx.arc(cx, cy, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.createIceFishingRenderer = (canvas) => new IceFishingRenderer(canvas);
})();
