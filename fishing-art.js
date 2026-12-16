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

  // Nano Banana watercolor ice-hole scene atlas (512x256: [0]=normal glacial ice hole, [1]=abyssal Cthulhu ice hole)
  const sceneImg = new Image();
  let sceneReady = false;
  sceneImg.onload = () => { sceneReady = true; };
  sceneImg.src = './ice-scene.webp';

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
      const holeY = 104;
      const holeRx = 52;
      const holeRy = 38;

      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.clip();

      if (sceneReady) {
        const sx = isCthulhu ? 256 : 0;
        ctx.drawImage(sceneImg, sx, 0, 256, 256, 0, 0, 186, 186);
      } else {
        const snowGrad = ctx.createRadialGradient(78, 66, 16, cx, cy, 94);
        snowGrad.addColorStop(0, isCthulhu ? '#eef1ff' : '#f8fcff');
        snowGrad.addColorStop(1, isCthulhu ? '#a9b6e0' : '#bfdcf2');
        ctx.fillStyle = snowGrad;
        ctx.fillRect(0, 0, 186, 186);
      }

      // Live animated water ripples & splash droplets inside the painted ice hole
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, holeY, holeRx, holeRy, 0, 0, Math.PI * 2); ctx.clip();

      const rippleSpeed = struggling ? 46 : 16;
      const count = struggling ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const r = ((sec * rippleSpeed + i * 19) % 42) + 6;
        const alpha = Math.max(0, 1 - r / 48) * (struggling ? 0.68 : 0.42);
        ctx.strokeStyle = isCthulhu
          ? `rgba(176, 248, 232, ${alpha.toFixed(3)})`
          : `rgba(232, 250, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = struggling ? 2.0 : 1.3;
        ctx.beginPath(); ctx.ellipse(cx, holeY + 2, r, r * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
      }

      if (hasSplash) {
        ctx.fillStyle = isCthulhu ? 'rgba(186, 255, 236, 0.88)' : 'rgba(245, 253, 255, 0.90)';
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2 + sec * 4.5;
          const dist = 14 + (i % 2) * 7;
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * dist, holeY + Math.sin(ang) * (dist * 0.55), 2.1, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // Delicate twinkling frost crystals on the snowy rim
      for (const [sx, sy, sp] of [[42, 30, 0.4], [140, 34, 1.8], [30, 122, 2.7], [154, 128, 3.9]]) {
        const a = 0.35 + 0.60 * Math.sin(sec * 2.4 + sp);
        ctx.fillStyle = isCthulhu
          ? `rgba(188, 248, 236, ${a.toFixed(3)})`
          : `rgba(255, 255, 255, ${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    }

    drawRodAndBobber(ctx, cx, cy, dip, shake, tension, isCthulhu) {
      const bx = cx + shake;
      const by = cy + dip;

      // Dynamic watercolor-ink bamboo ice-fishing rod entering from upper-right edge
      const buttX = 178;
      const buttY = 26;
      const bend = tension * 12 + (shake * 0.35);
      const midX = 144;
      const midY = 39 + bend * 0.45;
      const tipX = 112 + shake * 0.25;
      const tipY = 50 + bend;

      ctx.save();
      ctx.beginPath(); ctx.arc(93, 93, 89, 0, Math.PI * 2); ctx.clip();

      // 1. Soft watercolor cast shadow of rod over the snow & water
      ctx.strokeStyle = 'rgba(26, 48, 72, 0.16)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(buttX, buttY + 12);
      ctx.quadraticCurveTo(midX, midY + 13, tipX, tipY + 14);
      ctx.stroke();

      // 2. Delicate silk fishing line from rod tip down to bobber top
      ctx.strokeStyle = isCthulhu ? 'rgba(218, 252, 242, 0.90)' : 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo((tipX + bx) * 0.5 + (tension > 0.4 ? -2 : 5), (tipY + by - 14) * 0.5 + 3, bx, by - 14);
      ctx.stroke();

      // 3. Handcrafted golden-bamboo rod shaft (tapered, with fine ink outline + warm wood tone)
      ctx.strokeStyle = '#4c3422';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(buttX, buttY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      const rodGrad = ctx.createLinearGradient(buttX, buttY, tipX, tipY);
      rodGrad.addColorStop(0, '#7c4e2d');
      rodGrad.addColorStop(0.32, '#b97e48');
      rodGrad.addColorStop(0.75, '#dfae6a');
      rodGrad.addColorStop(1, '#f0cc8b');
      ctx.strokeStyle = rodGrad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(buttX, buttY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Cork grip near upper-right edge
      ctx.strokeStyle = '#623a1f';
      ctx.lineWidth = 7.6;
      ctx.beginPath();
      ctx.moveTo(buttX, buttY);
      ctx.lineTo(buttX - 18, buttY + 7);
      ctx.stroke();
      ctx.strokeStyle = '#c8925a';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(buttX, buttY);
      ctx.lineTo(buttX - 17, buttY + 6.6);
      ctx.stroke();

      // Antique polished brass mini-reel mounted under the cork handle
      const reelX = buttX - 21;
      const reelY = buttY + 13.5;
      ctx.fillStyle = '#4c3422';
      ctx.beginPath(); ctx.arc(reelX, reelY, 6.2, 0, Math.PI * 2); ctx.fill();
      const brassGrad = ctx.createRadialGradient(reelX - 1.5, reelY - 1.5, 1, reelX, reelY, 5.2);
      brassGrad.addColorStop(0, '#fae29e');
      brassGrad.addColorStop(0.65, '#cfa048');
      brassGrad.addColorStop(1, '#8c6122');
      ctx.fillStyle = brassGrad;
      ctx.beginPath(); ctx.arc(reelX, reelY, 5.0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4c3422';
      ctx.beginPath(); ctx.arc(reelX, reelY, 1.5, 0, Math.PI * 2); ctx.fill();

      // Tiny metallic line guides along the bamboo shaft
      for (const [gx, gy] of [[146, 40.5 + bend * 0.42], [128, 46 + bend * 0.72], [tipX, tipY]]) {
        ctx.strokeStyle = '#5c422c';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(gx, gy + 1.8, 1.6, 0, Math.PI * 2); ctx.stroke();
      }

      // 4. Hand-painted glossy crimson-and-ivory wooden bobber
      ctx.save();
      ctx.translate(bx, by);

      ctx.strokeStyle = isCthulhu ? 'rgba(180, 250, 232, 0.58)' : 'rgba(232, 250, 255, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 3.5, 12, 4.5, 0, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = '#5b2020';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -15); ctx.stroke();
      ctx.strokeStyle = '#e85a50';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -14.5); ctx.stroke();

      const topGrad = ctx.createRadialGradient(-3, -4, 1, 0, 0, 10.5);
      topGrad.addColorStop(0, '#ff8e7c');
      topGrad.addColorStop(0.45, '#e24c44');
      topGrad.addColorStop(1, '#a82a2a');
      ctx.fillStyle = topGrad;
      ctx.beginPath(); ctx.arc(0, 0, 9.6, Math.PI, 0); ctx.fill();

      const botGrad = ctx.createRadialGradient(-2, 3, 1, 0, 1, 10);
      botGrad.addColorStop(0, '#fffdf7');
      botGrad.addColorStop(0.7, '#efe8d6');
      botGrad.addColorStop(1, '#bfb59e');
      ctx.fillStyle = botGrad;
      ctx.beginPath(); ctx.arc(0, 0, 9.6, 0, Math.PI); ctx.fill();

      ctx.strokeStyle = '#4e2e24';
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.arc(0, 0, 9.6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9.5, 0); ctx.lineTo(9.5, 0); ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath(); ctx.ellipse(-3.2, -3.6, 2.4, 1.4, -0.5, 0, Math.PI * 2); ctx.fill();

      ctx.restore();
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
        this.drawRodAndBobber(ctx, cx, 104, Math.sin(sec * 2.2) * 2.2, 0, 0.08, false);
      } else if (vs.phase === 'waiting') {
        this.drawRodAndBobber(ctx, cx, 106, Math.sin(sec * 4.8) * 3.2, 0, 0.24, false);
      } else if (vs.phase === 'fight') {
        const shake = vs.struggling ? Math.sin(sec * 38) * 6.0 : Math.sin(sec * 16) * 2.0;
        const dip = vs.struggling ? 6.5 : 3.0;
        const tension = vs.struggling ? 1.0 : 0.65;
        this.drawRodAndBobber(ctx, cx, 108, dip, shake, tension, isCthulhuFight);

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
