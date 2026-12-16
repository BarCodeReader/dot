(() => {
  'use strict';

  // 60 Museum-Grade Watercolor Species: 50 Marine (★..★★★★★) + 10 Deep-Sea Cthulhu Monsters (👁️ 25 clicks!)
  // `slot` maps 1-to-1 to ./fish-atlas.webp (10 cols x 6 rows, 180x180 px per cell)
  const FISH_CATALOG = [
    // ★ 1-Star (12)
    { id: 'clownfish', slot: 3, name: '小丑鱼', rarity: 1, cm: 12, clicks: 5, desc: '珊瑚海里的橙白小精灵' },
    { id: 'neon', slot: 9, name: '霓虹灯鱼', rarity: 1, cm: 6, clicks: 5, desc: '电光蓝红霓虹流光小鱼' },
    { id: 'sakura', slot: 10, name: '樱花金鱼', rarity: 1, cm: 18, clicks: 6, desc: '粉白薄纱大尾随波摇曳' },
    { id: 'tang', slot: 11, name: '蓝吊鱼', rarity: 1, cm: 22, clicks: 6, desc: '宝蓝羽身配明黄剪刀尾' },
    { id: 'glass', slot: 12, name: '水晶玻璃鱼', rarity: 1, cm: 9, clicks: 6, desc: '晶莹半透自带珍珠微光' },
    { id: 'butterfly', slot: 13, name: '黄金蝴蝶鱼', rarity: 1, cm: 16, clicks: 6, desc: '暖金条纹宛如海底蝴蝶' },
    { id: 'guppy', slot: 14, name: '琉璃凤尾鱼', rarity: 1, cm: 7, clicks: 5, desc: '拖着彩虹薄纱的迷你仙子' },
    { id: 'icefish', slot: 15, name: '冰晶银鱼', rarity: 1, cm: 11, clicks: 5, desc: '冰窟里最通透的银光精灵' },
    { id: 'lemon', slot: 16, name: '柠檬小雀鲷', rarity: 1, cm: 10, clicks: 5, desc: '明亮像一颗游动的小柠檬' },
    { id: 'cardinal', slot: 17, name: '红宝石灯鱼', rarity: 1, cm: 8, clicks: 5, desc: '尾尖泛着红宝石微光' },
    { id: 'pearl_gold', slot: 18, name: '珍珠龙睛', rarity: 1, cm: 15, clicks: 6, desc: '圆滚滚大眼睛的福气金鱼' },
    { id: 'mint_dart', slot: 19, name: '薄荷箭鱼', rarity: 1, cm: 13, clicks: 6, desc: '清凉薄荷绿的小闪电' },

    // ★★ 2-Star (14)
    { id: 'puffer', slot: 0, name: '气鼓鼓河豚', rarity: 2, cm: 28, clicks: 8, desc: '一生气就鼓成带刺圆球' },
    { id: 'boxpuffer', slot: 20, name: '奶油箱鲀', rarity: 2, cm: 20, clicks: 7, desc: '黄澄澄波点小方块萌物' },
    { id: 'snowpuffer', slot: 21, name: '雪花泡泡豚', rarity: 2, cm: 24, clicks: 8, desc: '冰窟限定淡蓝雪花小河豚' },
    { id: 'seahorse', slot: 22, name: '黄金海马', rarity: 2, cm: 15, clicks: 7, desc: '优雅卷尾的暖金海骑士' },
    { id: 'jadeseahorse', slot: 23, name: '翡翠海马', rarity: 2, cm: 17, clicks: 8, desc: '通体翠绿如玉的小海马' },
    { id: 'flying', slot: 24, name: '银翼飞鱼', rarity: 2, cm: 34, clicks: 8, desc: '展开半透银翼贴浪滑翔' },
    { id: 'jelly', slot: 4, name: '草莓水母', rarity: 2, cm: 30, clicks: 8, desc: '果冻粉伞配丝绸长触须' },
    { id: 'peachjelly', slot: 25, name: '桃花水母', rarity: 2, cm: 18, clicks: 7, desc: '水中桃花般轻盈绽放' },
    { id: 'octopus', slot: 26, name: '蓝环章鱼', rarity: 2, cm: 16, clicks: 9, desc: '奶油肌底点缀荧光蓝环' },
    { id: 'dumbo', slot: 5, name: '小飞象章鱼', rarity: 2, cm: 22, clicks: 8, desc: '扇着大耳朵的深海软萌团' },
    { id: 'parrot', slot: 27, name: '彩虹鹦嘴鱼', rarity: 2, cm: 45, clicks: 9, desc: '青绿珊瑚粉紫珠光渐变' },
    { id: 'mandarin', slot: 28, name: '曼陀罗花鱼', rarity: 2, cm: 10, clicks: 8, desc: '海洋最华丽的油画彩鱼' },
    { id: 'angel', slot: 29, name: '月光神仙鱼', rarity: 2, cm: 24, clicks: 8, desc: '修长银白翼鳍优雅如月' },
    { id: 'salmon', slot: 30, name: '极光三文鱼', rarity: 2, cm: 72, clicks: 9, desc: '冰海洄游泛着淡淡极光' },

    // ★★★ 3-Star (12)
    { id: 'lionfish', slot: 31, name: '火焰狮子鱼', rarity: 3, cm: 38, clicks: 10, desc: '红白羽鳍如孔雀华丽开屏' },
    { id: 'violetlion', slot: 32, name: '紫罗兰蓑鲉', rarity: 3, cm: 35, clicks: 10, desc: '梦幻紫白长羽鳍舞者' },
    { id: 'betta', slot: 33, name: '星空斗鱼', rarity: 3, cm: 14, clicks: 10, desc: '深蓝银河碎金半月丝尾' },
    { id: 'eel', slot: 34, name: '电光鳗鱼', rarity: 3, cm: 120, clicks: 11, desc: '游动时闪烁青金电流纹' },
    { id: 'ribbon_eel', slot: 35, name: '蓝金彩带鳗', rarity: 3, cm: 105, clicks: 10, desc: '宝蓝配金边的丝带舞者' },
    { id: 'koi', slot: 36, name: '昭和三色锦鲤', rarity: 3, cm: 65, clicks: 11, desc: '红黑白水墨锦鳞兆丰年' },
    { id: 'goldkoi', slot: 37, name: '金箔锦鲤', rarity: 3, cm: 70, clicks: 11, desc: '通体金鳞闪耀好运连连' },
    { id: 'sunfish', slot: 38, name: '月光翻车鱼', rarity: 3, cm: 190, clicks: 12, desc: '沐浴月光的银蓝大圆盘' },
    { id: 'turtle', slot: 6, name: '翡翠玳瑁海龟', rarity: 3, cm: 95, clicks: 11, desc: '背着翡翠花纹龟甲的旅人' },
    { id: 'sakuraturtle', slot: 39, name: '樱花星背龟', rarity: 3, cm: 88, clicks: 11, desc: '龟甲点缀落樱的温柔小龟' },
    { id: 'pinkdolphin', slot: 7, name: '粉红海豚', rarity: 3, cm: 210, clicks: 12, desc: '自带微笑弧线的幸运粉海豚' },
    { id: 'leafdragon', slot: 40, name: '樱叶海龙', rarity: 3, cm: 32, clicks: 11, desc: '披着花瓣叶羽的梦幻海龙' },

    // ★★★★ 4-Star (8)
    { id: 'angler', slot: 1, name: '深海鮟鱇鱼', rarity: 4, cm: 85, clicks: 13, desc: '提着暖黄小灯笼的深海捕手' },
    { id: 'ghostangler', slot: 41, name: '幻蓝灯笼鱼', rarity: 4, cm: 78, clicks: 13, desc: '冰海幽蓝灯火的神秘鮟鱇' },
    { id: 'manta', slot: 2, name: '深渊魔鬼鱼', rarity: 4, cm: 280, clicks: 14, desc: '展开双翼的幽蓝海洋滑翔机' },
    { id: 'spottedray', slot: 42, name: '雪花斑点鳐', rarity: 4, cm: 195, clicks: 13, desc: '背上落满白色雪花斑点' },
    { id: 'oarfish', slot: 43, name: '绯冠皇带鱼', rarity: 4, cm: 420, clicks: 14, desc: '银白龙缎配绯红飘逸羽冠' },
    { id: 'narwhal', slot: 44, name: '北极独角鲸', rarity: 4, cm: 440, clicks: 14, desc: '顶着象牙金角的冰海骑士' },
    { id: 'hammerhead', slot: 45, name: '月光锤头鲨', rarity: 4, cm: 310, clicks: 13, desc: '流线银背的深海优雅猎手' },
    { id: 'sailfish', slot: 46, name: '星银旗鱼', rarity: 4, cm: 290, clicks: 13, desc: '展开高耸蓝帆的海洋极速王' },

    // ★★★★★ 5-Star Mythic (4)
    { id: 'whaleshark', slot: 8, name: '星辰鲸鲨', rarity: 5, cm: 680, clicks: 15, desc: '背脊缀满银河星点 · 隐藏神兽' },
    { id: 'auroramanta', slot: 47, name: '极光魔鬼鱼', rarity: 5, cm: 360, clicks: 15, desc: '双翼流淌北极光 · 隐藏神兽' },
    { id: 'cosmicjelly', slot: 48, name: '星河灯塔水母', rarity: 5, cm: 55, clicks: 14, desc: '伞内封存银河微光 · 隐藏神兽' },
    { id: 'beluga', slot: 49, name: '北极白鲸宝宝', rarity: 5, cm: 410, clicks: 15, desc: '冰窟微笑的雪白天使 · 隐藏神兽' },

    // 👁️ 6-Star Deep-Sea Cthulhu Monsters (10 — requires 25 clicks!)
    { id: 'cthulhu_spawn', slot: 50, name: '克苏鲁幼体', rarity: 6, cthulhu: true, cm: 999, clicks: 25, desc: '沉睡拉莱耶冰渊的旧日支配者' },
    { id: 'kraken', slot: 51, name: '深渊克拉肯', rarity: 6, cthulhu: true, cm: 1800, clicks: 25, desc: '搅动冰海暗流的绯红触手巨妖' },
    { id: 'leviathan', slot: 52, name: '千眼利维坦', rarity: 6, cthulhu: true, cm: 2400, clicks: 25, desc: '身侧睁满金色古眼的深海巨蛇' },
    { id: 'void_jelly', slot: 53, name: '虚空星盘水母', rarity: 6, cthulhu: true, cm: 666, clicks: 25, desc: '承载阿撒托斯梦境的暗紫秘水母' },
    { id: 'dagon_shadow', slot: 54, name: '达贡之影', rarity: 6, cthulhu: true, cm: 1200, clicks: 25, desc: '头戴幽蓝棘冠的深潜者古王' },
    { id: 'shoggoth_eel', slot: 55, name: '修格斯之须', rarity: 6, cthulhu: true, cm: 1500, clicks: 25, desc: '翻涌着无数金眼的深渊黑鳗' },
    { id: 'astral_nautilus', slot: 56, name: '古神鹦鹉螺', rarity: 6, cthulhu: true, cm: 480, clicks: 25, desc: '壳面铭刻发光秘文的远古螺神' },
    { id: 'bone_manta', slot: 57, name: '幽冥骨翼鳐', rarity: 6, cthulhu: true, cm: 920, clicks: 25, desc: '半透磷光骨架滑翔的冥海魔鬼鱼' },
    { id: 'eldritch_whale', slot: 58, name: '秘纹深渊巨鲸', rarity: 6, cthulhu: true, cm: 3200, clicks: 25, desc: '背刻古神符文的幽蓝幻影鲸' },
    { id: 'abyssal_eye', slot: 59, name: '冰渊守望者', rarity: 6, cthulhu: true, cm: 777, clicks: 25, desc: '凝视着冰窟上方垂钓者的巨眼' },
  ];

  window.DOT_FISH_CATALOG = FISH_CATALOG;

  // ---------------- Shared WebP Sprite Atlas Loader (10 cols x 6 rows, 180px) ----------------
  const ATLAS_COLS = 10;
  const CELL_PX = 180;
  const atlasImg = new Image();
  let atlasReady = false;
  const readyCallbacks = [];

  atlasImg.onload = () => {
    atlasReady = true;
    while (readyCallbacks.length) {
      const fn = readyCallbacks.shift();
      try { fn(); } catch { /* ignore */ }
    }
  };
  atlasImg.src = './fish-atlas.webp';

  window.dotOnFishAtlasReady = (fn) => {
    if (typeof fn !== 'function') return;
    if (atlasReady) fn();
    else readyCallbacks.push(fn);
  };

  function drawRealisticFish(ctx, fish, cx, cy, scale = 1, t = 0, opts = {}) {
    if (!fish) return;
    const locked = Boolean(opts.locked);
    const slot = typeof fish.slot === 'number' ? fish.slot : 0;
    const sx = (slot % ATLAS_COLS) * CELL_PX;
    const sy = Math.floor(slot / ATLAS_COLS) * CELL_PX;
    const drawSize = 84 * scale;

    ctx.save();
    ctx.translate(cx, cy);
    if (!opts.still) {
      const bob = Math.sin(t * 2.4) * 2.2;
      const tilt = Math.sin(t * 1.9) * 0.04;
      ctx.translate(0, bob);
      ctx.rotate(tilt);
    }

    if (locked) {
      ctx.filter = 'brightness(0.12) saturate(0) opacity(0.24)';
    } else if (fish.cthulhu) {
      ctx.shadowColor = 'rgba(116, 72, 214, 0.45)';
      ctx.shadowBlur = 10;
    }

    if (atlasReady) {
      ctx.drawImage(
        atlasImg,
        sx,
        sy,
        CELL_PX,
        CELL_PX,
        -drawSize / 2,
        -drawSize / 2,
        drawSize,
        drawSize
      );
    } else {
      // Soft placeholder ripple while atlas loads (~20ms)
      ctx.fillStyle = 'rgba(120, 172, 212, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, drawSize * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  window.dotDrawRealisticFish = drawRealisticFish;

  // ============================================================
  // Ice-Hole Fishing Canvas Renderer (冰窟垂钓)
  // Snowy glacial ice rim + deep crystal ice hole (shifts to eerie
  // abyssal violet-teal when a Cthulhu monster hooks!) + green reel ring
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
        cthulhu: false,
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

    drawIceHole(ctx, sec, struggling, hasSplash, isCthulhu) {
      const cx = 93;
      const cy = 93;

      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.clip();

      // 1. Snowy frost ice shelf background (slight mystical violet-ice tint for Cthulhu!)
      const snowGrad = ctx.createRadialGradient(78, 66, 16, cx, cy, 94);
      if (isCthulhu) {
        snowGrad.addColorStop(0, '#eef1ff');
        snowGrad.addColorStop(0.65, '#cfd8f4');
        snowGrad.addColorStop(1, '#a9b6e0');
      } else {
        snowGrad.addColorStop(0, '#f8fcff');
        snowGrad.addColorStop(0.65, '#dfeffb');
        snowGrad.addColorStop(1, '#bfdcf2');
      }
      ctx.fillStyle = snowGrad;
      ctx.fillRect(0, 0, 186, 186);

      // Subtle glacial hairline cracks on the ice shelf
      ctx.strokeStyle = isCthulhu ? 'rgba(116, 98, 178, 0.48)' : 'rgba(126, 174, 214, 0.45)';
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

      ctx.fillStyle = isCthulhu ? '#9aa6d8' : '#a8d3f0';
      ctx.beginPath(); ctx.ellipse(cx, holeY - 3, holeRx + 4, holeRy + 4, 0, 0, Math.PI * 2); ctx.fill();

      // 3. Deep crystal-blue (or eldritch abyssal violet-teal!) ice-hole water
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, holeY, holeRx, holeRy, 0, 0, Math.PI * 2); ctx.clip();

      const waterGrad = ctx.createRadialGradient(cx, holeY - 8, 6, cx, holeY + 6, holeRx + 6);
      if (isCthulhu) {
        waterGrad.addColorStop(0, '#367c8a');
        waterGrad.addColorStop(0.55, '#2b2458');
        waterGrad.addColorStop(1, '#120d28');
      } else {
        waterGrad.addColorStop(0, struggling ? '#3d88ba' : '#4ba0d4');
        waterGrad.addColorStop(0.55, '#246696');
        waterGrad.addColorStop(1, '#123a5e');
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(cx - holeRx - 4, holeY - holeRy - 4, holeRx * 2 + 8, holeRy * 2 + 8);

      ctx.strokeStyle = 'rgba(218, 240, 255, 0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(cx, holeY - 2, holeRx - 1, holeRy - 1, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();

      const rippleSpeed = struggling ? 46 : 18;
      const count = struggling ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const r = ((sec * rippleSpeed + i * 18) % 44) + 6;
        ctx.strokeStyle = isCthulhu
          ? `rgba(148, 244, 214, ${(Math.max(0, 1 - r / 50) * 0.65).toFixed(3)})`
          : `rgba(220, 246, 255, ${(Math.max(0, 1 - r / 50) * (struggling ? 0.7 : 0.45)).toFixed(3)})`;
        ctx.lineWidth = struggling ? 2.2 : 1.5;
        ctx.beginPath(); ctx.ellipse(cx, holeY + 4, r, r * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
      }

      if (hasSplash) {
        ctx.fillStyle = isCthulhu ? 'rgba(170, 255, 224, 0.85)' : 'rgba(240, 252, 255, 0.85)';
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + sec * 4;
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * 18, holeY + Math.sin(ang) * 10, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.ellipse(cx, holeY, holeRx, holeRy, 0, 0, Math.PI * 2); ctx.stroke();

      for (const [sx, sy, sp] of [[44, 34, 0.4], [142, 36, 1.8], [32, 118, 2.7], [150, 126, 3.9]]) {
        const a = 0.45 + 0.55 * Math.sin(sec * 2.4 + sp);
        ctx.fillStyle = isCthulhu
          ? `rgba(162, 245, 222, ${a.toFixed(3)})`
          : `rgba(255, 255, 255, ${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 2.0, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    }

    drawBobber(ctx, cx, cy, dip, shake) {
      ctx.save();
      ctx.translate(cx + shake, cy + dip);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(16, -40, 44, -66); ctx.stroke();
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
        const isCthulhu = Boolean(vs.fish.cthulhu);
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, 88, 0, Math.PI * 2); ctx.clip();
        const bg = ctx.createRadialGradient(cx, cy - 10, 8, cx, cy, 90);
        if (isCthulhu) {
          bg.addColorStop(0, '#f3ecff');
          bg.addColorStop(0.52, '#cfc2f0');
          bg.addColorStop(1, '#7a6ca8');
        } else {
          bg.addColorStop(0, '#fffdf5');
          bg.addColorStop(0.58, '#e1f2fd');
          bg.addColorStop(1, '#b8dcf5');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 186, 186);

        drawRealisticFish(ctx, vs.fish, cx, cy - 2, 1.72, sec);

        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + sec * 0.7;
          const r = 72 + Math.sin(sec * 3 + i) * 3;
          ctx.fillStyle = isCthulhu ? 'rgba(154, 246, 214, 0.85)' : 'rgba(255, 245, 200, 0.88)';
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = isCthulhu ? 'rgba(164, 134, 232, 0.85)' : 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(cx, cy, 88, 0, Math.PI * 2); ctx.stroke();
        return;
      }

      const hasSplash = now < this.splashUntil;
      const isCthulhuFight = vs.phase === 'fight' && Boolean(vs.cthulhu);
      this.drawIceHole(ctx, sec, vs.phase === 'fight' && vs.struggling, hasSplash, isCthulhuFight);

      if (vs.phase === 'idle' || vs.phase === 'escaped') {
        this.drawBobber(ctx, cx, 98, Math.sin(sec * 2.2) * 2.5, 0);
      } else if (vs.phase === 'waiting') {
        this.drawBobber(ctx, cx, 100, Math.sin(sec * 4.8) * 3.5, 0);
      } else if (vs.phase === 'fight') {
        const shake = vs.struggling ? Math.sin(sec * 38) * 6.5 : Math.sin(sec * 16) * 2.0;
        const dip = vs.struggling ? 7 : 3;
        this.drawBobber(ctx, cx, 102, dip, shake);

        const p = Math.max(0, Math.min(1, (vs.progress || 0) / 100));
        ctx.save();
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = isCthulhuFight ? 'rgba(148, 104, 232, 0.25)' : 'rgba(79, 184, 120, 0.22)';
        ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = isCthulhuFight ? '#8864e6' : '#42b36e';
        ctx.beginPath(); ctx.arc(cx, cy, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.createIceFishingRenderer = (canvas) => new IceFishingRenderer(canvas);
})();
