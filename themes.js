(() => {
  'use strict';

  // Extensible theme registry (synced to macOS native right-click "主题" submenu)
  window.DOT_THEMES = [
    { id: 'minimal', name: '极简小点' },
    { id: 'calico', name: '像素三花猫' },
    { id: 'luck', name: 'luck' },
    { id: 'dj', name: 'DJ 打碟' },
    { id: 'tennis', name: '网球' },
    { id: 'rally', name: '网球对打' },
    { id: 'rps', name: '剪刀石头布' },
    { id: 'darts', name: '丢飞镖' },
    { id: 'weather', name: '天气水晶球' },
    { id: 'fishing', name: '冰窟垂钓' },
    { id: 'rainbow', name: '彩虹' },
    { id: 'heart', name: '心动充能' },
    { id: 'sunset', name: '400天夕阳' },
    { id: 'kunkun', name: 'kunkun 🏀' },
    { id: 'christmas', name: '圣诞快乐 🎄' },
    { id: 'newyear2027', name: '跨年 2027 🎆' },
  ];

  // Crisp 20x20 pixel palette for Calico Cat
  const PALETTE = {
    '.': null,
    'K': '#3c3633', // warm charcoal outline / black calico patch
    'D': '#574e49', // softer dark accent
    'W': '#fffdf9', // creamy white fur
    'S': '#f0eae0', // subtle warm fur shadow
    'O': '#eb9246', // warm ginger orange patch
    'o': '#f4ad66', // light orange highlight
    'P': '#f2a4a8', // soft pink inner ear / nose / blush
    'M': '#e87880', // rosy mouth / heart
    'E': '#2c2725', // pupil / eye
    'H': '#ffffff', // eye specular highlight
    'Z': '#a39f97', // sleepy zZz pixel
  };

  function parseGrid(rows) {
    return rows.map((r) => r.padEnd(20, '.').slice(0, 20).split(''));
  }

  function setPx(grid, x, y, ch) {
    if (y >= 0 && y < 20 && x >= 0 && x < 20) {
      grid[y][x] = ch;
    }
  }

  // Base sitting Calico Cat (20x20)
  const BASE_AWAKE = [
    '....................',
    '....................',
    '....KK........KK....',
    '...KOOK......KDKK...',
    '...KPPK.KKKK.KPKK...',
    '...KOOOKWWWWKKDKK...',
    '...KOOOWWWWWWKDDK...',
    '..KOOOWWWWWWWWKKK...',
    '..KOWWWWWWWWWWWWK...',
    '..KWWWWWWWWWWWWWK...',
    '..KWWWWWWPPWWWWWK...',
    '...KWWWWWWWWWWWK....',
    '....KKWWWWWWWKK.....',
    '...KWWOWWWWWWWWK....',
    '...KWOOWWWWWWWKK.K..',
    '...KWWWWWWWWWKKWKK..',
    '...KSSWWWWWWSSKWWK..',
    '....KKKWWWWWKKKKK...',
    '......KKKKKKK.......',
    '....................',
  ];

  // Sleeping curled Calico Cat (20x20) when partner is offline
  const BASE_SLEEP = [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....KK........KK....',
    '...KOOK......KDKK...',
    '...KPPK.KKKK.KPKK...',
    '...KOOOKWWWWKKDKK...',
    '..KOOOWWWWWWWWKDDK..',
    '..KOWWWWWWWWWWWKKK..',
    '..KWWKKWWWWWKKWWWK..',
    '..KWWPWWWPPWWPWWWK..',
    '..KWOOWWWWWWWWWKKK..',
    '..KWWOWWWWWWWWKWWK..',
    '..KSSWWWWWWWWWKWWK..',
    '...KKSSWWWWWSSKKK...',
    '.....KKKKKKKKKK.....',
    '....................',
    '....................',
  ];

  function drawTailFrame(grid, phase) {
    // Clear default tail zone (x=15..19, y=12..17)
    for (let y = 12; y <= 17; y++) {
      for (let x = 16; x <= 19; x++) {
        setPx(grid, x, y, '.');
      }
    }
    if (phase === 0) {
      // Resting curled tail
      setPx(grid, 16, 14, 'K');
      setPx(grid, 17, 14, 'K');
      setPx(grid, 16, 15, 'W');
      setPx(grid, 17, 15, 'K');
      setPx(grid, 18, 15, 'K');
      setPx(grid, 16, 16, 'W');
      setPx(grid, 17, 16, 'W');
      setPx(grid, 18, 16, 'K');
      setPx(grid, 16, 17, 'K');
      setPx(grid, 17, 17, 'K');
    } else if (phase === 1) {
      // Tail swished up-right
      setPx(grid, 16, 13, 'K');
      setPx(grid, 17, 12, 'K');
      setPx(grid, 18, 12, 'K');
      setPx(grid, 17, 13, 'O');
      setPx(grid, 18, 13, 'K');
      setPx(grid, 16, 14, 'W');
      setPx(grid, 17, 14, 'W');
      setPx(grid, 18, 14, 'K');
      setPx(grid, 16, 15, 'K');
      setPx(grid, 17, 15, 'K');
    } else {
      // Tail extended high
      setPx(grid, 16, 12, 'K');
      setPx(grid, 17, 11, 'K');
      setPx(grid, 18, 11, 'K');
      setPx(grid, 16, 13, 'O');
      setPx(grid, 17, 12, 'O');
      setPx(grid, 18, 12, 'K');
      setPx(grid, 16, 14, 'W');
      setPx(grid, 17, 13, 'K');
      setPx(grid, 16, 15, 'K');
    }
  }

  function buildCalicoFrame(opts) {
    const {
      online,
      unread,
      action,
      actionStep,
      tick,
      happyTick,
      breathPhase,
    } = opts;

    const isAwake = online || unread || happyTick > 0;
    const grid = parseGrid(isAwake ? BASE_AWAKE : BASE_SLEEP);

    // ---------------- Sleeping / Offline State ----------------
    if (!isAwake) {
      if (breathPhase === 1) {
        setPx(grid, 9, 7, 'K');
        setPx(grid, 10, 7, 'K');
        setPx(grid, 9, 8, 'W');
        setPx(grid, 10, 8, 'W');
      }
      // Occasional dream ear twitch while sleeping
      if (tick % 19 === 0 || tick % 19 === 1) {
        setPx(grid, 4, 5, '.');
        setPx(grid, 3, 5, 'K');
        setPx(grid, 4, 6, 'O');
      }
      // Smoothly drifting pixel z / Z cycle
      const zPhase = tick % 10;
      if (zPhase >= 1 && zPhase <= 4) {
        // Small z lower
        setPx(grid, 14, 3, 'Z');
        setPx(grid, 15, 3, 'Z');
        setPx(grid, 14, 4, 'Z');
        setPx(grid, 14, 5, 'Z');
        setPx(grid, 15, 5, 'Z');
      } else if (zPhase >= 5 && zPhase <= 8) {
        // Higher Z
        setPx(grid, 15, 1, 'Z');
        setPx(grid, 16, 1, 'Z');
        setPx(grid, 17, 1, 'Z');
        setPx(grid, 16, 2, 'Z');
        setPx(grid, 15, 3, 'Z');
        setPx(grid, 16, 3, 'Z');
        setPx(grid, 17, 3, 'Z');
      }
      return grid;
    }

    // ---------------- Awake / Active State ----------------
    const drawEye = (x, y, mode) => {
      if (mode === 'open') {
        setPx(grid, x, y, 'E');
        setPx(grid, x + 1, y, 'H');
        setPx(grid, x, y + 1, 'E');
        setPx(grid, x + 1, y + 1, 'E');
      } else if (mode === 'up') {
        setPx(grid, x, y, 'H');
        setPx(grid, x + 1, y, 'E');
        setPx(grid, x, y + 1, 'E');
        setPx(grid, x + 1, y + 1, 'E');
      } else if (mode === 'closed') {
        setPx(grid, x, y + 1, 'E');
        setPx(grid, x + 1, y + 1, 'E');
      } else if (mode === 'happy') {
        setPx(grid, x, y + 1, 'E');
        setPx(grid, x + 1, y, 'E');
        setPx(grid, x + 2, y + 1, 'E');
      }
    };

    const drawBothEyes = (dx = 0, dy = 0, mode = 'open') => {
      drawEye(6 + dx, 8 + dy, mode);
      drawEye(12 + dx, 8 + dy, mode);
    };

    if (happyTick > 0) {
      // Super happy ^ ^ eyes + rosy cheeks + floating double pixel hearts
      drawEye(6, 8, 'happy');
      drawEye(11, 8, 'happy');
      setPx(grid, 5, 10, 'P');
      setPx(grid, 14, 10, 'P');
      setPx(grid, 9, 11, 'M');
      setPx(grid, 10, 11, 'M');

      const hy = happyTick > 4 ? 1 : 0;
      setPx(grid, 8, hy, 'M');
      setPx(grid, 10, hy, 'M');
      setPx(grid, 8, hy + 1, 'M');
      setPx(grid, 9, hy + 1, 'M');
      setPx(grid, 10, hy + 1, 'M');
      setPx(grid, 9, hy + 2, 'M');
      if (happyTick <= 5) {
        setPx(grid, 14, 1, 'P');
        setPx(grid, 15, 0, 'P');
        setPx(grid, 16, 1, 'P');
        setPx(grid, 15, 2, 'P');
      }
      drawTailFrame(grid, tick % 2 === 0 ? 1 : 2);
    } else if (unread) {
      // Eager / perked unread animation: lively tail + occasional sparkle blink & hop
      if (tick % 9 === 0) {
        drawBothEyes(0, 0, 'closed');
      } else {
        drawBothEyes(0, 0, 'open');
      }
      setPx(grid, 5, 10, 'P');
      setPx(grid, 14, 10, 'P');
      drawTailFrame(grid, tick % 3 === 0 ? 2 : 1);
    } else {
      // Rich variety of 11 distinct idle behaviors
      switch (action) {
        case 'blink':
          drawBothEyes(0, 0, actionStep % 2 === 0 ? 'closed' : 'open');
          break;
        case 'winkLeft':
          drawEye(6, 8, 'closed');
          drawEye(12, 8, 'open');
          setPx(grid, 5, 10, 'P');
          break;
        case 'winkRight':
          drawEye(6, 8, 'open');
          drawEye(12, 8, 'closed');
          setPx(grid, 14, 10, 'P');
          break;
        case 'lookLeft':
          drawBothEyes(-1, 0, 'open');
          drawTailFrame(grid, actionStep % 2 === 0 ? 0 : 1);
          break;
        case 'lookRight':
          drawBothEyes(1, 0, 'open');
          drawTailFrame(grid, actionStep % 2 === 0 ? 1 : 0);
          break;
        case 'lookUp':
          drawBothEyes(0, -1, 'up');
          break;
        case 'yawn':
          drawBothEyes(0, 0, 'closed');
          setPx(grid, 9, 10, 'M');
          setPx(grid, 10, 10, 'M');
          setPx(grid, 9, 11, 'M');
          setPx(grid, 10, 11, 'M');
          setPx(grid, 9, 12, 'P');
          setPx(grid, 10, 12, 'P');
          break;
        case 'purrHappy':
          drawEye(6, 8, 'happy');
          drawEye(11, 8, 'happy');
          setPx(grid, 5, 10, 'P');
          setPx(grid, 14, 10, 'P');
          drawTailFrame(grid, actionStep % 2 === 0 ? 1 : 0);
          break;
        case 'lickPaw':
          drawBothEyes(0, 0, actionStep % 2 === 0 ? 'closed' : 'open');
          // Raise right little white paw to cheek/mouth
          const pawLift = actionStep % 2 === 0 ? 0 : -1;
          setPx(grid, 11, 11 + pawLift, 'K');
          setPx(grid, 12, 11 + pawLift, 'K');
          setPx(grid, 11, 12 + pawLift, 'W');
          setPx(grid, 12, 12 + pawLift, 'W');
          setPx(grid, 13, 12 + pawLift, 'K');
          setPx(grid, 11, 13 + pawLift, 'P');
          setPx(grid, 12, 13 + pawLift, 'W');
          setPx(grid, 13, 13 + pawLift, 'K');
          setPx(grid, 9, 11, 'M');
          break;
        case 'stretch':
          drawBothEyes(0, 0, 'closed');
          // Elongate body slightly by raising shoulders/ears and stretching tail high
          drawTailFrame(grid, 2);
          setPx(grid, 5, 10, 'P');
          setPx(grid, 14, 10, 'P');
          break;
        case 'tailSwish':
          drawBothEyes(0, 0, 'open');
          drawTailFrame(grid, actionStep % 3);
          break;
        case 'earTwitch':
          drawBothEyes(0, 0, 'open');
          if (actionStep % 2 === 0) {
            setPx(grid, 4, 2, '.');
            setPx(grid, 5, 2, '.');
            setPx(grid, 3, 2, 'K');
            setPx(grid, 4, 3, 'O');
          } else {
            setPx(grid, 14, 2, '.');
            setPx(grid, 15, 2, '.');
            setPx(grid, 16, 2, 'K');
            setPx(grid, 15, 3, 'D');
          }
          break;
        case 'hopPlay':
          drawBothEyes(0, 0, 'open');
          setPx(grid, 5, 10, 'P');
          setPx(grid, 14, 10, 'P');
          drawTailFrame(grid, actionStep % 2 === 0 ? 2 : 1);
          break;
        default:
          drawBothEyes(0, 0, 'open');
          if (breathPhase === 1) {
            drawTailFrame(grid, 1);
          }
          break;
      }
    }

    // Subtle 1px bounce for lively moments
    const shouldBounce =
      (happyTick > 0 && happyTick % 2 === 1) ||
      (unread && tick % 4 === 0) ||
      (action === 'hopPlay' && actionStep % 2 === 1) ||
      (action === 'stretch' && actionStep >= 1 && actionStep <= 3);

    if (shouldBounce) {
      grid.shift();
      grid.push(new Array(20).fill('.'));
    }

    return grid;
  }

  const IDLE_ACTIONS = [
    { name: 'blink', duration: 3 },
    { name: 'winkLeft', duration: 4 },
    { name: 'winkRight', duration: 4 },
    { name: 'lookLeft', duration: 6 },
    { name: 'lookRight', duration: 6 },
    { name: 'lookUp', duration: 5 },
    { name: 'earTwitch', duration: 4 },
    { name: 'tailSwish', duration: 7 },
    { name: 'lickPaw', duration: 7 },
    { name: 'purrHappy', duration: 6 },
    { name: 'yawn', duration: 5 },
    { name: 'stretch', duration: 5 },
    { name: 'hopPlay', duration: 4 },
  ];

  class CalicoRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.active = false;
      this.online = false;
      this.unread = false;
      this.tick = 0;
      this.happyTick = 0;
      this.action = 'idle';
      this.lastAction = '';
      this.actionStep = 0;
      this.actionTTL = 0;
      this.nextActionTick = 4;
      this.timer = null;

      // Logical 20x20 scaled cleanly by integer factor 3 => 60x60 crisp pixels
      this.canvas.width = 60;
      this.canvas.height = 60;
    }

    setState({ active, online, unread }) {
      const wasActive = this.active;
      this.active = Boolean(active);
      this.online = Boolean(online);
      this.unread = Boolean(unread);

      if (this.active && !wasActive) {
        this.start();
      } else if (!this.active && wasActive) {
        this.stop();
      } else if (this.active) {
        this.draw();
      }
    }

    triggerHappy() {
      if (!this.active) return;
      this.happyTick = 8;
      this.draw();
    }

    start() {
      if (this.timer) return;
      this.draw();
      // Lively 220ms cadence so movements feel crisp and responsive
      this.timer = setInterval(() => this.step(), 220);
    }

    stop() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }

    step() {
      this.tick += 1;

      if (this.happyTick > 0) {
        this.happyTick -= 1;
      }

      if (this.actionTTL > 0) {
        this.actionStep += 1;
        this.actionTTL -= 1;
        if (this.actionTTL === 0) {
          this.action = 'idle';
          this.actionStep = 0;
        }
      } else if (this.online && !this.unread && this.tick >= this.nextActionTick) {
        // Pick a fresh action different from the previous one
        const pool = IDLE_ACTIONS.filter((a) => a.name !== this.lastAction);
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        this.action = chosen.name;
        this.lastAction = chosen.name;
        this.actionStep = 0;
        this.actionTTL = chosen.duration;
        // Short breather (~0.9s to 1.8s) before the next playful move
        this.nextActionTick = this.tick + chosen.duration + 4 + Math.floor(Math.random() * 5);
      }

      this.draw();
    }

    draw() {
      if (!this.ctx) return;
      const grid = buildCalicoFrame({
        online: this.online,
        unread: this.unread,
        action: this.action,
        actionStep: this.actionStep,
        tick: this.tick,
        happyTick: this.happyTick,
        breathPhase: Math.floor(this.tick / 4) % 2,
      });

      const ctx = this.ctx;
      ctx.clearRect(0, 0, 60, 60);
      const px = 3;
      for (let y = 0; y < 20; y++) {
        for (let x = 0; x < 20; x++) {
          const color = PALETTE[grid[y][x]];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(x * px, y * px, px, px);
        }
      }
    }
  }

  window.createCalicoRenderer = (canvas) => new CalicoRenderer(canvas);

  // =========================================================================
  // Theme: luck (Dice / Slot 777 / Billiard 1-15) — static at rest, non-interruptible spin
  // =========================================================================

  const LUCK_STORAGE_KEY = 'jkcp_luck_last';

  const BILLIARD_COLORS = {
    1: '#e6b235',
    2: '#467bd1',
    3: '#df5555',
    4: '#875ec7',
    5: '#ea853b',
    6: '#48a067',
    7: '#9c434d',
    8: '#353230',
    9: '#e6b235',
    10: '#467bd1',
    11: '#df5555',
    12: '#875ec7',
    13: '#ea853b',
    14: '#48a067',
    15: '#9c434d',
  };

  const SLOT_SYMBOLS = [
    { ch: '7', color: '#e55454' },
    { ch: '★', color: '#e2a62b' },
    { ch: '♦', color: '#de6262' },
    { ch: '♣', color: '#4d9c68' },
    { ch: '♥', color: '#e55454' },
    { ch: '8', color: '#3b3936' },
  ];

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawSparkles(ctx, color = '#eab238') {
    const pts = [
      [20, 22, 4.5],
      [100, 24, 4.0],
      [22, 98, 3.6],
      [98, 96, 4.2],
    ];
    ctx.save();
    ctx.fillStyle = color;
    for (const [cx, cy, r] of pts) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx, cy, cx + r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + r);
      ctx.quadraticCurveTo(cx, cy, cx - r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy - r);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDice(ctx, value, angleRad = 0, scale = 1, sparkle = false) {
    ctx.save();
    ctx.translate(60, 60);
    ctx.rotate(angleRad);
    ctx.scale(scale, scale);

    const size = 66;
    const half = size / 2;

    // Soft subtle drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(40, 36, 32, 0.14)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    roundedRectPath(ctx, -half, -half, size, size, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // Crisp outer border
    roundedRectPath(ctx, -half, -half, size, size, 14);
    ctx.strokeStyle = 'rgba(56, 53, 48, 0.18)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Subtle inner highlight
    roundedRectPath(ctx, -half + 2.5, -half + 2.5, size - 5, size - 5, 11.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const o = 16.5;
    const pipMap = {
      1: [[0, 0]],
      2: [[-o, -o], [o, o]],
      3: [[-o, -o], [0, 0], [o, o]],
      4: [[-o, -o], [o, -o], [-o, o], [o, o]],
      5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]],
      6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]],
    };

    const pips = pipMap[value] || pipMap[6];
    const isRedPip = value === 1 || value === 4;
    const pipR = value === 1 ? 8.2 : 5.6;
    ctx.fillStyle = isRedPip ? '#e55656' : '#3a3734';
    for (const [px, py] of pips) {
      ctx.beginPath();
      ctx.arc(px, py, pipR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (sparkle) {
      drawSparkles(ctx, '#eab238');
    }
  }

  function drawSlot(ctx, reels, scale = 1, jackpot = false) {
    ctx.save();
    ctx.translate(60, 60);
    ctx.scale(scale, scale);

    const w = 92;
    const h = 48;
    const x = -w / 2;
    const y = -h / 2;

    // Frame shadow & body
    ctx.save();
    ctx.shadowColor = jackpot ? 'rgba(234, 178, 56, 0.34)' : 'rgba(40, 36, 32, 0.12)';
    ctx.shadowBlur = jackpot ? 12 : 7;
    ctx.shadowOffsetY = 2.5;
    roundedRectPath(ctx, x, y, w, h, 11);
    ctx.fillStyle = jackpot ? '#fff9eb' : '#f7f4ee';
    ctx.fill();
    ctx.restore();

    roundedRectPath(ctx, x, y, w, h, 11);
    ctx.strokeStyle = jackpot ? '#e5ae34' : '#cfc6b8';
    ctx.lineWidth = jackpot ? 2.6 : 2.2;
    ctx.stroke();

    // 3 crisp reel windows
    const rw = 24;
    const rh = 34;
    const gap = 4.5;
    const startX = -(rw * 3 + gap * 2) / 2;
    const startY = -rh / 2;

    for (let i = 0; i < 3; i++) {
      const rx = startX + i * (rw + gap);
      roundedRectPath(ctx, rx, startY, rw, rh, 5.5);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 53, 48, 0.12)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const sym = reels[i] || SLOT_SYMBOLS[0];
      ctx.fillStyle = sym.color;
      ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "SF Pro Rounded", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym.ch, rx + rw / 2, startY + rh / 2 + 1);
    }

    ctx.restore();

    if (jackpot) {
      drawSparkles(ctx, '#eab238');
    }
  }

  function drawBilliard(ctx, num, angleRad = 0, scale = 1, sparkle = false) {
    ctx.save();
    ctx.translate(60, 60);
    ctx.rotate(angleRad);
    ctx.scale(scale, scale);

    const r = 36;
    const isStripe = num >= 9;
    const color = BILLIARD_COLORS[num] || '#353230';

    // Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(40, 36, 32, 0.18)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isStripe ? '#fdfcf9' : color;
    ctx.fill();
    ctx.restore();

    // Clip inside ball
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    if (isStripe) {
      ctx.fillStyle = color;
      ctx.fillRect(-r, -19, r * 2, 38);
    }

    // Subtle 3D shading
    const grad = ctx.createRadialGradient(-12, -14, 4, 0, 0, r + 4);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Center white number disc
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Number text
    ctx.fillStyle = '#2f2d2a';
    ctx.font = num >= 10
      ? '700 16px -apple-system, BlinkMacSystemFont, "SF Pro Rounded", sans-serif'
      : '700 18px -apple-system, BlinkMacSystemFont, "SF Pro Rounded", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 0, 1);

    // Tiny glossy highlight on top-left
    ctx.beginPath();
    ctx.ellipse(-13, -15, 7, 4, -Math.PI / 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();

    ctx.restore();

    // Subtle crisp rim
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(34, 33, 30, 0.12)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();

    if (sparkle) {
      drawSparkles(ctx, '#eab238');
    }
  }

  class LuckRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 120;
      this.canvas.height = 120;

      this.active = false;
      this.isAnimating = false;
      this.timers = [];
      this.lastMode = '';

      this.display = this.loadSavedState();
    }

    loadSavedState() {
      try {
        const raw = localStorage.getItem(LUCK_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.mode) return parsed;
        }
      } catch {
        // ignore
      }
      return { mode: 'dice', value: 6, angle: 0, scale: 1, sparkle: false };
    }

    saveState() {
      try {
        const clean = { ...this.display, angle: 0, scale: 1, sparkle: false };
        localStorage.setItem(LUCK_STORAGE_KEY, JSON.stringify(clean));
      } catch {
        // ignore
      }
    }

    setState({ active }) {
      this.active = Boolean(active);
      if (this.active) {
        this.draw();
      }
    }

    // Trigger random dice / slot 777 / billiard shuffle; strictly ignored if already animating
    triggerSpin() {
      if (!this.active || this.isAnimating) return;
      this.isAnimating = true;

      const modes = ['dice', 'slot', 'billiard'];
      // Slightly prefer switching to a different toy than last time so it feels fresh
      const pool = modes.filter((m) => m !== this.lastMode);
      const chosenMode = Math.random() < 0.75
        ? pool[Math.floor(Math.random() * pool.length)]
        : modes[Math.floor(Math.random() * modes.length)];
      this.lastMode = chosenMode;

      if (chosenMode === 'dice') {
        this.runDiceAnimation();
      } else if (chosenMode === 'slot') {
        this.runSlotAnimation();
      } else {
        this.runBilliardAnimation();
      }
    }

    schedule(delayMs, fn) {
      const id = setTimeout(fn, delayMs);
      this.timers.push(id);
    }

    finishAnimation(finalDisplay) {
      this.display = { ...finalDisplay, angle: 0, scale: 1 };
      this.draw();
      this.saveState();
      // Keep celebratory sparkle briefly before unlocking next spin
      this.schedule(260, () => {
        this.display = { ...this.display, sparkle: false };
        this.draw();
        this.isAnimating = false;
        this.timers = [];
      });
    }

    runDiceAnimation() {
      // 5 shuffle steps + final lock with smooth ease-out intervals
      const delays = [0, 95, 200, 325, 475, 650];
      const angles = [-0.26, 0.22, -0.17, 0.12, -0.07, 0];
      let prev = this.display.mode === 'dice' ? this.display.value : 0;

      const pickDifferent = () => {
        let v = randInt(1, 6);
        while (v === prev) v = randInt(1, 6);
        prev = v;
        return v;
      };

      for (let i = 0; i < delays.length; i++) {
        const isFinal = i === delays.length - 1;
        this.schedule(delays[i], () => {
          const val = pickDifferent();
          if (isFinal) {
            this.display = { mode: 'dice', value: val, angle: 0, scale: 1.07, sparkle: val === 6 || val === 1 };
            this.draw();
            this.schedule(130, () => {
              this.finishAnimation({ mode: 'dice', value: val, sparkle: val === 6 || val === 1 });
            });
          } else {
            this.display = { mode: 'dice', value: val, angle: angles[i], scale: 0.94, sparkle: false };
            this.draw();
          }
        });
      }
    }

    runSlotAnimation() {
      const hit777 = Math.random() < 0.26;
      const finalReels = hit777
        ? [SLOT_SYMBOLS[0], SLOT_SYMBOLS[0], SLOT_SYMBOLS[0]]
        : [
            SLOT_SYMBOLS[randInt(0, SLOT_SYMBOLS.length - 1)],
            SLOT_SYMBOLS[randInt(0, SLOT_SYMBOLS.length - 1)],
            SLOT_SYMBOLS[randInt(0, SLOT_SYMBOLS.length - 1)],
          ];

      const isJackpot =
        finalReels[0].ch === '7' &&
        finalReels[1].ch === '7' &&
        finalReels[2].ch === '7';

      // Staggered reel lock: reel 0 locks at step 4, reel 1 at step 6, reel 2 at step 8
      const delays = [0, 80, 165, 260, 365, 480, 610, 760];
      const randSym = () => SLOT_SYMBOLS[randInt(0, SLOT_SYMBOLS.length - 1)];

      for (let i = 0; i < delays.length; i++) {
        const isFinal = i === delays.length - 1;
        this.schedule(delays[i], () => {
          const r0 = i >= 3 ? finalReels[0] : randSym();
          const r1 = i >= 5 ? finalReels[1] : randSym();
          const r2 = isFinal ? finalReels[2] : randSym();

          if (isFinal) {
            this.display = { mode: 'slot', reels: [r0, r1, r2], scale: 1.06, jackpot: isJackpot };
            this.draw();
            this.schedule(140, () => {
              this.finishAnimation({ mode: 'slot', reels: [r0, r1, r2], jackpot: isJackpot });
            });
          } else {
            this.display = { mode: 'slot', reels: [r0, r1, r2], scale: 0.97, jackpot: false };
            this.draw();
          }
        });
      }
    }

    runBilliardAnimation() {
      // Shuffle 5 times across pool balls 1-15, then lock on the final ball
      const delays = [0, 95, 205, 335, 490, 675];
      const angles = [-0.22, 0.2, -0.15, 0.11, -0.06, 0];
      let prev = this.display.mode === 'billiard' ? this.display.value : 0;

      const pickDifferent = () => {
        let v = randInt(1, 15);
        while (v === prev) v = randInt(1, 15);
        prev = v;
        return v;
      };

      for (let i = 0; i < delays.length; i++) {
        const isFinal = i === delays.length - 1;
        this.schedule(delays[i], () => {
          const num = pickDifferent();
          if (isFinal) {
            this.display = { mode: 'billiard', value: num, angle: 0, scale: 1.07, sparkle: num === 8 };
            this.draw();
            this.schedule(130, () => {
              this.finishAnimation({ mode: 'billiard', value: num, sparkle: num === 8 });
            });
          } else {
            this.display = { mode: 'billiard', value: num, angle: angles[i], scale: 0.94, sparkle: false };
            this.draw();
          }
        });
      }
    }

    draw() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, 120, 120);

      const d = this.display;
      if (d.mode === 'slot') {
        drawSlot(ctx, d.reels, d.scale || 1, Boolean(d.jackpot));
      } else if (d.mode === 'billiard') {
        drawBilliard(ctx, d.value || 8, d.angle || 0, d.scale || 1, Boolean(d.sparkle));
      } else {
        drawDice(ctx, d.value || 6, d.angle || 0, d.scale || 1, Boolean(d.sparkle));
      }
    }
  }

  window.createLuckRenderer = (canvas) => new LuckRenderer(canvas);

  // =========================================================================
  // Theme: dj (Minimalist Vinyl Turntable — scratch back-and-forth + jumping notes + tonearm pivot red LED)
  // =========================================================================

  const DJ_NOTES = ['♪', '♫', '♩'];
  const DJ_NOTE_COLORS = ['#e55b5b', '#e6a532', '#4c4844', '#55a86d'];

  class DJRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 168x168 logical px rendered at 84x84 CSS px (crisp 2x Retina)
      // Vinyl disc is centered at (84, 84) with radius 54; extra margin holds tonearm pivot & jumping notes
      this.canvas.width = 168;
      this.canvas.height = 168;

      this.active = false;
      this.online = false;
      this.unread = false;

      this.angle = -0.4;
      this.armAngle = 0; // 0 = parked, 1 = on record
      this.scratchActive = false;
      this.scratchStart = 0;
      this.scratchBaseAngle = 0;
      this.scratchDuration = 1150;
      this.notes = [];

      this.rafId = null;
      this.lastFrameTs = 0;
    }

    setState({ active, online, unread }) {
      const wasActive = this.active;
      this.active = Boolean(active);
      this.online = Boolean(online);
      this.unread = Boolean(unread);

      if (this.active && !wasActive) {
        this.startLoop();
      } else if (!this.active && wasActive) {
        this.stopLoop();
      } else if (this.active) {
        this.draw(performance.now());
      }
    }

    triggerScratch() {
      if (!this.active) return;
      const now = performance.now();

      // Always pop 3-4 playful musical notes jumping off the vinyl
      this.spawnNotes(this.scratchActive ? 2 : 4);

      if (!this.scratchActive) {
        this.scratchActive = true;
        this.scratchStart = now;
        this.scratchBaseAngle = this.angle;
      } else {
        // Extend scratch smoothly if clicked rapidly like a real DJ
        const elapsed = now - this.scratchStart;
        if (elapsed > 520) {
          this.scratchStart = now;
          this.scratchBaseAngle = this.angle;
        }
      }

      if (!this.rafId) {
        this.startLoop();
      }
    }

    spawnNotes(count) {
      const now = performance.now();
      for (let i = 0; i < count; i++) {
        // Spawn around upper-left / top / left rim of the vinyl disc so they don't collide with tonearm base
        const spawnAngle = -Math.PI * (0.28 + Math.random() * 0.68);
        const startR = 38 + Math.random() * 14;
        const x = 84 + Math.cos(spawnAngle) * startR;
        const y = 84 + Math.sin(spawnAngle) * startR;
        this.notes.push({
          glyph: DJ_NOTES[Math.floor(Math.random() * DJ_NOTES.length)],
          color: DJ_NOTE_COLORS[Math.floor(Math.random() * DJ_NOTE_COLORS.length)],
          x,
          y,
          vx: (Math.random() - 0.52) * 28,
          vy: -(34 + Math.random() * 24),
          wobblePhase: Math.random() * Math.PI * 2,
          born: now + i * 75,
          life: 820 + Math.random() * 280,
          size: 16 + Math.random() * 5,
        });
      }
      if (this.notes.length > 16) {
        this.notes = this.notes.slice(-16);
      }
    }

    startLoop() {
      if (this.rafId) return;
      this.lastFrameTs = performance.now();
      const loop = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        const dt = Math.min(0.05, (now - this.lastFrameTs) / 1000);
        this.lastFrameTs = now;
        this.update(now, dt);
        this.draw(now);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    clearQueue() {
      this.queue = [];
      this.clip = null;
    }

    update(now, dt) {
      // Smoothly move tonearm onto vinyl when online, unread, or scratching
      const targetArm = this.online || this.unread || this.scratchActive ? 1 : 0;
      this.armAngle += (targetArm - this.armAngle) * Math.min(1, dt * 8);

      if (this.scratchActive) {
        const t = (now - this.scratchStart) / this.scratchDuration;
        if (t >= 1) {
          this.scratchActive = false;
          this.angle = this.scratchBaseAngle + 0.55;
        } else {
          // Authentic DJ back-and-forth scratch waveform (fwd -> sharp back -> fwd -> quick back -> settle)
          const decay = 1 - t * 0.55;
          const scratchWave =
            Math.sin(t * Math.PI * 4.5) * 1.15 * decay +
            Math.sin(t * Math.PI * 9.0) * 0.22 * (1 - t);
          this.angle = this.scratchBaseAngle + scratchWave + t * 0.55;
        }
      } else if (this.online || this.unread) {
        // Ultra-gentle ambient turntable spin (~18s per revolution)
        this.angle += dt * 0.36;
      }

      // Update jumping musical notes
      if (this.notes.length) {
        this.notes = this.notes.filter((n) => now - n.born < n.life);
      }
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);

      const cx = 84;
      const cy = 84;
      const r = 54;

      // 1. Subtle machined platter rim shadow
      ctx.save();
      ctx.shadowColor = 'rgba(30, 28, 25, 0.16)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#2f2d2b';
      ctx.fill();
      ctx.restore();

      // 2. Rotating Vinyl Record
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.angle);

      // Outer brushed aluminum rim
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#d8d4cc';
      ctx.fill();

      // Dark matte vinyl body
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#2d2b29';
      ctx.fill();

      // Fine vinyl micro-grooves
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      for (const gr of [46, 41, 36, 31, 26]) {
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Specular vinyl reflection wedges (makes rotation & back-and-forth scratching super visible!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.55, 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, Math.PI - 0.55, Math.PI + 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Warm cream center record label
      ctx.beginPath();
      ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f6f1e7';
      ctx.fill();

      // Signature warm-coral accent arc + cue tick on label (shows exact scratch twist!)
      ctx.beginPath();
      ctx.arc(0, 0, 19.5, -Math.PI * 0.72, Math.PI * 0.15);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = '#e7876f';
      ctx.fill();

      // Crisp inner cream ring
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbf8f2';
      ctx.fill();

      // Small dark cue marker dot on the label rim
      ctx.beginPath();
      ctx.arc(14.8, 0, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#383633';
      ctx.fill();

      ctx.restore();

      // 3. Classic brushed-metal center spindle (online status shown in menu bar only)
      ctx.beginPath();
      ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#d4d0c8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#8b867e';
      ctx.fill();

      // 4. Minimalist Tonearm + Pivot Base (with integrated Red Unread LED at pivot root!)
      const pivotX = 136;
      const pivotY = 36;
      const scratchJitter = this.scratchActive ? Math.sin((now - this.scratchStart) * 0.05) * 0.03 : 0;
      // Parked angle (~0.18 rad) -> Playing on groove (~0.62 rad)
      const armRot = 0.16 + this.armAngle * 0.44 + scratchJitter;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(armRot);

      // Tonearm shadow
      ctx.save();
      ctx.shadowColor = 'rgba(30, 28, 25, 0.18)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      // Sleek tonearm tube
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 44);
      ctx.lineTo(-9, 58);
      ctx.strokeStyle = '#8b867e';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Metallic highlight along arm
      ctx.beginPath();
      ctx.moveTo(-0.5, 2);
      ctx.lineTo(-0.5, 43);
      ctx.lineTo(-9, 57);
      ctx.strokeStyle = '#d4d0c8';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Cartridge headshell tip
      ctx.save();
      ctx.translate(-9, 58);
      ctx.rotate(0.45);
      roundedRectPath(ctx, -3.5, -2, 7, 11, 2.2);
      ctx.fillStyle = '#3c3936';
      ctx.fill();
      ctx.restore();
      ctx.restore();
      ctx.restore();

      // Tonearm gimbal pivot base (clean brushed-metal mount; unread glow handled purely by warm aura & particles)
      ctx.save();
      ctx.shadowColor = 'rgba(30, 28, 25, 0.15)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 1.5;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 12.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbfaf7';
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 12.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56, 53, 48, 0.16)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = '#cbc6bd';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#8b867e';
      ctx.fill();

      // 5. Jumping Musical Notes!
      for (const n of this.notes) {
        const age = now - n.born;
        if (age < 0) continue;
        const p = Math.min(1, age / n.life);
        // Smooth ease-out jump trajectory + gentle sway
        const easeOut = 1 - Math.pow(1 - p, 2.2);
        const nx = n.x + n.vx * easeOut + Math.sin(p * 6 + n.wobblePhase) * 3.5;
        const ny = n.y + n.vy * easeOut;
        const alpha = p < 0.18 ? p / 0.18 : 1 - Math.pow((p - 0.18) / 0.82, 1.6);
        const scale = p < 0.2 ? 0.65 + (p / 0.2) * 0.45 : 1.1 - p * 0.25;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(nx, ny);
        ctx.scale(scale, scale);
        ctx.fillStyle = n.color;
        ctx.font = `700 ${n.size}px -apple-system, BlinkMacSystemFont, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.glyph, 0, 0);
        ctx.restore();
      }
    }
  }

  window.createDJRenderer = (canvas) => new DJRenderer(canvas);

  // =========================================================================
  // Theme: tennis (Tennis Ball -> Shrink -> Racket Swings & Smashes Ball Out)
  // Static at rest, strictly non-interruptible while playing
  // =========================================================================

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp01(t), 3);
  }

  function easeInOutQuad(t) {
    const x = clamp01(t);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function easeOutBack(t) {
    const x = clamp01(t);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  // Precomputed true 3D unit-sphere tennis ball saddle seam & fuzzy felt points
  const TENNIS_SEAM_PTS = (() => {
    const pts = [];
    const a = 0.76;
    const b = 1 - a;
    const k = 2 * Math.sqrt(a * b);
    const n = 160;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * Math.PI * 2;
      pts.push([
        a * Math.cos(u) + b * Math.cos(3 * u),
        a * Math.sin(u) - b * Math.sin(3 * u),
        k * Math.sin(2 * u),
      ]);
    }
    return pts;
  })();

  const TENNIS_FELT_PTS = (() => {
    const pts = [];
    const n = 30;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      pts.push([Math.cos(theta) * r, y, Math.sin(theta) * r, (i % 2 === 0 ? 1 : -1)]);
    }
    return pts;
  })();

  function drawTennisBall(ctx, x, y, radius, rot = 0, scaleX = 1, scaleY = 1, alpha = 1) {
    if (radius <= 0.5 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scaleX, scaleY);

    // 3D tumbling Euler angles: smooth yaw + gentle pitching wobble + natural tilt
    const yaw = rot;
    const pitch = 0.45 + Math.sin(rot * 0.45) * 0.34;
    const roll = 0.26 + Math.cos(rot * 0.3) * 0.14;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(pitch);
    const sx = Math.sin(pitch);
    const cz = Math.cos(roll);
    const sz = Math.sin(roll);

    const project3D = (px, py, pz) => {
      // Ry(yaw)
      const x1 = px * cy + pz * sy;
      const z1 = -px * sy + pz * cy;
      // Rx(pitch)
      const y2 = py * cx - z1 * sx;
      const z2 = py * sx + z1 * cx;
      // Rz(roll)
      const x3 = x1 * cz - y2 * sz;
      const y3 = x1 * sz + y2 * cz;
      return [x3, y3, z2];
    };

    // Soft drop shadow (fixed overhead-left light)
    ctx.save();
    ctx.shadowColor = 'rgba(42, 48, 22, 0.2)';
    ctx.shadowBlur = Math.max(3, radius * 0.24);
    ctx.shadowOffsetY = Math.max(1.5, radius * 0.07);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#d4e646';
    ctx.fill();
    ctx.restore();

    // Clipped 3D sphere interior with fixed sunlit shading & true 3D rotating seam + felt
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(
      -radius * 0.34,
      -radius * 0.36,
      radius * 0.08,
      0,
      0,
      radius * 1.12
    );
    grad.addColorStop(0, '#eef97a');
    grad.addColorStop(0.55, '#d2e443');
    grad.addColorStop(0.88, '#b6ca2b');
    grad.addColorStop(1, '#9eb220');
    ctx.fillStyle = grad;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    // Subtle 3D rotating felt grain dots across front hemisphere
    if (radius >= 14) {
      const dotR = Math.max(0.8, radius * 0.028);
      for (let i = 0; i < TENNIS_FELT_PTS.length; i++) {
        const fp = TENNIS_FELT_PTS[i];
        const [fx, fy, fz] = project3D(fp[0], fp[1], fp[2]);
        if (fz <= 0.12) continue;
        // Lambertian hint relative to top-left light (-0.5, -0.5, 0.7)
        const lit = -0.5 * fx - 0.5 * fy + 0.7 * fz;
        const aDot = Math.min(0.24, fz * 0.22);
        ctx.fillStyle = lit > 0.35
          ? `rgba(255, 255, 224, ${aDot.toFixed(3)})`
          : `rgba(112, 130, 22, ${(aDot * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx * radius, fy * radius, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // True 3D spherical tennis seam (front hemisphere z > -0.02, with subtle felt groove shadow)
    const seamW = Math.max(1.7, radius * 0.086);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawSeamPass = (strokeColor, widthScale, offsetY) => {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = seamW * widthScale;
      let drawing = false;
      ctx.beginPath();
      for (let i = 0; i < TENNIS_SEAM_PTS.length; i++) {
        const sp = TENNIS_SEAM_PTS[i];
        const [sx3, sy3, sz3] = project3D(sp[0], sp[1], sp[2]);
        if (sz3 > -0.03) {
          const px = sx3 * radius;
          const py = sy3 * radius + offsetY;
          if (!drawing) {
            ctx.moveTo(px, py);
            drawing = true;
          } else {
            ctx.lineTo(px, py);
          }
        } else if (drawing) {
          ctx.stroke();
          ctx.beginPath();
          drawing = false;
        }
      }
      if (drawing) ctx.stroke();
    };

    // Subtle groove shadow underneath seam for tactile 3D depth
    drawSeamPass('rgba(114, 132, 22, 0.28)', 1.24, Math.max(0.7, radius * 0.02));
    // Crisp white felt seam
    drawSeamPass('rgba(255, 255, 250, 0.95)', 1.0, 0);

    // Subtle spherical rim ambient occlusion (darkens limb slightly for stronger 3D volume)
    const limb = ctx.createRadialGradient(0, 0, radius * 0.68, 0, 0, radius);
    limb.addColorStop(0, 'rgba(92, 108, 18, 0)');
    limb.addColorStop(1, 'rgba(82, 96, 16, 0.22)');
    ctx.fillStyle = limb;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    // Fixed top-left matte sunlit highlight
    ctx.beginPath();
    ctx.ellipse(-radius * 0.32, -radius * 0.34, radius * 0.25, radius * 0.13, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fill();

    ctx.restore();

    // Crisp outer rim
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(92, 108, 22, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }

  function drawTennisRacket(ctx, pivotX, pivotY, angleRad, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angleRad);

    // Racket extends UPWARD along negative Y from handle butt at (0, 0)
    // Grip: y = 0 .. -24, Throat: y = -24 .. -38, Head center: (0, -64) rx=21 ry=27
    const headY = -63;
    const rx = 20;
    const ry = 26;

    // Soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(30, 28, 24, 0.16)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    // Translucent string bed fill + crisp cross-hatched strings clipped inside head
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, headY, rx - 2, ry - 2, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(255, 253, 248, 0.45)';
    ctx.fillRect(-rx, headY - ry, rx * 2, ry * 2);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.15;
    for (let sx = -15; sx <= 15; sx += 5) {
      ctx.beginPath();
      ctx.moveTo(sx, headY - ry);
      ctx.lineTo(sx, headY + ry);
      ctx.stroke();
    }
    for (let sy = headY - 21; sy <= headY + 21; sy += 5.2) {
      ctx.beginPath();
      ctx.moveTo(-rx, sy);
      ctx.lineTo(rx, sy);
      ctx.stroke();
    }
    ctx.restore();

    // Throat V-bridge
    ctx.strokeStyle = '#2f6d4f';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-8.5, headY + ry - 3);
    ctx.lineTo(-2.2, -23);
    ctx.lineTo(2.2, -23);
    ctx.lineTo(8.5, headY + ry - 3);
    ctx.stroke();

    // Outer oval frame (classic Wimbledon forest green + warm coral trim)
    ctx.beginPath();
    ctx.ellipse(0, headY, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#2f6d4f';
    ctx.lineWidth = 4.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, headY, rx - 1.5, ry - 1.5, 0, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = '#e56f59';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Handle grip (warm leather tan)
    roundedRectPath(ctx, -3.4, -24, 6.8, 25, 3);
    ctx.fillStyle = '#c88a55';
    ctx.fill();
    ctx.strokeStyle = '#996439';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Grip wrap lines
    ctx.strokeStyle = 'rgba(255, 245, 232, 0.45)';
    ctx.lineWidth = 1.1;
    for (let gy = -20; gy <= -4; gy += 5) {
      ctx.beginPath();
      ctx.moveTo(-2.6, gy);
      ctx.lineTo(2.6, gy + 2);
      ctx.stroke();
    }

    // Butt cap
    roundedRectPath(ctx, -4.2, -1, 8.4, 3.6, 1.5);
    ctx.fillStyle = '#3c3936';
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  class TennisRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 168x168 logical px rendered at 84x84 CSS px (2x Retina)
      this.canvas.width = 168;
      this.canvas.height = 168;

      this.active = false;
      this.isAnimating = false;
      this.animStart = 0;
      this.animDuration = 1260;
      this.rafId = null;
    }

    setState({ active }) {
      this.active = Boolean(active);
      if (this.active) {
        this.ensureLoop();
      } else {
        this.stopLoop();
      }
    }

    // Strictly ignored if animation is already running
    triggerHit() {
      if (!this.active || this.isAnimating) return;
      this.isAnimating = true;
      this.animStart = performance.now();
      this.ensureLoop();
    }

    ensureLoop() {
      if (this.rafId) return;
      const step = (now) => {
        if (!this.active) {
          this.isAnimating = false;
          this.rafId = null;
          return;
        }
        if (this.isAnimating) {
          const t = (now - this.animStart) / this.animDuration;
          if (t >= 1) {
            this.isAnimating = false;
            this.drawIdle(now);
          } else {
            this.drawFrame(t);
          }
        } else {
          this.drawIdle(now);
        }
        this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.isAnimating = false;
    }

    drawIdle(now = performance.now()) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);
      const spin = -0.22 + now * 0.00075;
      drawTennisBall(ctx, 84, 84, 52, spin, 1, 1, 1);
    }

    drawFrame(t) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);

      const impactX = 72;
      const impactY = 92;
      const pivotX = 34;
      const pivotY = 148;

      // ---- 1. Racket Swing Motion (t: 0.08 -> 0.72) ----
      let racketAlpha = 0;
      let racketAngle = -0.35; // radians (0 = pointing straight up)
      if (t >= 0.08 && t <= 0.72) {
        if (t < 0.26) {
          // Racket slides/cocks back cleanly
          const p = easeOutCubic((t - 0.08) / 0.18);
          racketAlpha = p;
          racketAngle = -0.78 + p * 0.14; // cocked back left
        } else if (t < 0.44) {
          // Fast forehand whip through impact point (t ≈ 0.36)
          const p = easeInOutQuad((t - 0.26) / 0.18);
          racketAlpha = 1;
          racketAngle = -0.64 + p * 1.95; // sweeps from -0.64 -> +1.31 rad (passes impact ~0.55 rad)
        } else {
          // Graceful follow-through & fade out
          const p = easeOutCubic((t - 0.44) / 0.28);
          racketAlpha = 1 - p;
          racketAngle = 1.31 + p * 0.35;
        }
      }

      // ---- 2. Swing Motion Trail Arc (t: 0.29 -> 0.46) ----
      if (t >= 0.29 && t <= 0.46) {
        const p = (t - 0.29) / 0.17;
        const arcAlpha = Math.sin(p * Math.PI) * 0.36;
        ctx.save();
        ctx.strokeStyle = `rgba(214, 232, 79, ${arcAlpha})`;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 63, -Math.PI / 2 - 0.5, -Math.PI / 2 + 1.05 * p);
        ctx.stroke();
        ctx.restore();
      }

      // ---- 3. Ball Motion Across 4 Phases ----
      if (t < 0.36) {
        // Phase 1: Full ball shrinks down into the strike zone (84,84) -> (72,92)
        const p = easeInOutQuad(t / 0.30);
        const bx = 84 + (impactX - 84) * p;
        const by = 84 + (impactY - 84) * p;
        const br = 52 + (20 - 52) * p;
        const rot = -0.22 - p * 0.85;

        // Slight impact anticipation squash right at t: 0.33..0.36
        let sx = 1;
        let sy = 1;
        if (t > 0.33) {
          const sp = (t - 0.33) / 0.03;
          sx = 1 + sp * 0.16;
          sy = 1 - sp * 0.14;
        }
        drawTennisBall(ctx, bx, by, br, rot, sx, sy, 1);
        drawTennisRacket(ctx, pivotX, pivotY, racketAngle, racketAlpha);
      } else if (t < 0.78) {
        // Phase 2 & 3: Racket smashes ball! Ball rockets up-right out of the frame
        const p = clamp01((t - 0.36) / 0.40);
        const fly = easeOutCubic(p);

        // Parabolic launch path from (72, 92) -> (158, 12)
        const bx = impactX + 94 * fly;
        const by = impactY - 82 * fly - Math.sin(fly * Math.PI) * 20;
        const br = 20 * (1 - fly * 0.38);
        const rot = -1.07 + fly * 9.5;
        const ballAlpha = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;

        // Curved speed trail behind launched ball
        if (p > 0.04 && p < 0.85) {
          const trailAlpha = (1 - p) * 0.55;
          ctx.save();
          ctx.strokeStyle = `rgba(214, 232, 79, ${trailAlpha})`;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(impactX + 6, impactY - 4);
          ctx.quadraticCurveTo(impactX + 42 * fly, impactY - 56 * fly, bx, by);
          ctx.stroke();
          ctx.restore();
        }

        // Draw racket behind launched ball
        drawTennisRacket(ctx, pivotX, pivotY, racketAngle, racketAlpha);

        // Crisp impact spark lines right after hit (t: 0.36 -> 0.48)
        if (t < 0.48) {
          const ip = (t - 0.36) / 0.12;
          const sparkAlpha = 1 - ip;
          ctx.save();
          ctx.strokeStyle = `rgba(255, 255, 255, ${sparkAlpha * 0.95})`;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          const dirs = [-0.95, -0.45, 0.05, 0.55];
          for (const d of dirs) {
            const r1 = 10 + ip * 10;
            const r2 = 17 + ip * 18;
            ctx.beginPath();
            ctx.moveTo(impactX + Math.cos(d) * r1, impactY + Math.sin(d) * r1);
            ctx.lineTo(impactX + Math.cos(d) * r2, impactY + Math.sin(d) * r2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Stretch briefly right off the strings
        const stretch = p < 0.14 ? 1 + (1 - p / 0.14) * 0.2 : 1;
        drawTennisBall(ctx, bx, by, br, rot, stretch, 1 / Math.sqrt(stretch), ballAlpha);
      } else {
        // Phase 4: Fresh full-size tennis ball smoothly springs back to rest
        const p = clamp01((t - 0.78) / 0.22);
        const pop = easeOutBack(p);
        const br = Math.max(1, 52 * pop);
        drawTennisBall(ctx, 84, 84, br, -0.22 + (1 - p) * 0.4, 1, 1, clamp01(p * 2.2));
      }
    }
  }

  window.createTennisRenderer = (canvas) => new TennisRenderer(canvas);

  // ============================================================
  // Tennis Rally (网球对打): flat > slice > topspin > flat
  // Clips are queued and played sequentially; never interrupted.
  // ============================================================
  const RALLY_SHOT_META = {
    flat: { label: '平', name: '平击', rgb: [242, 184, 48] },
    slice: { label: '削', name: '削球', rgb: [84, 152, 236] },
    topspin: { label: '旋', name: '上旋', rgb: [240, 112, 84] },
  };
  window.DOT_RALLY_SHOTS = RALLY_SHOT_META;

  function quadPoint(p0, p1, p2, t) {
    const u = 1 - t;
    return [
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ];
  }

  const RALLY_PATHS = {
    flat: { ctrl: [130, 62], end: [196, 34] },
    slice: { ctrl: [122, 4], end: [198, 28] },
    topspin: { ctrl: [86, -54], end: [194, 70] },
  };

  class RallyRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 168;
      this.canvas.height = 168;
      this.active = false;
      this.incoming = false;
      this.queue = [];
      this.clip = null;
      this.rafId = null;
    }

    get isAnimating() {
      return Boolean(this.clip) || this.queue.length > 0;
    }

    setState({ active, incoming }) {
      this.active = Boolean(active);
      this.incoming = Boolean(incoming);
      if (!this.active) {
        this.stopLoop();
        this.queue = [];
        this.clip = null;
        return;
      }
      this.ensureLoop();
    }

    // clip: { type: 'hit', shot } | { type: 'incoming' } | { type: 'result', lines, tone }
    play(clip) {
      if (!this.active) return;
      const durations = { hit: 1150, incoming: 950, result: 2900 };
      this.queue.push({ ...clip, duration: durations[clip.type] || 1000 });
      if (!this.clip) this.nextClip();
      this.ensureLoop();
    }

    nextClip() {
      const next = this.queue.shift();
      this.clip = next ? { ...next, start: performance.now() } : null;
    }

    ensureLoop() {
      if (this.rafId) return;
      const tick = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        if (this.clip && now - this.clip.start >= this.clip.duration) {
          this.nextClip();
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

    clearQueue() {
      this.queue = [];
      this.clip = null;
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);
      const clip = this.clip;
      if (!clip) {
        this.drawRest(now);
        return;
      }
      const t = clamp01((now - clip.start) / clip.duration);
      if (clip.type === 'hit') this.drawHit(t, clip.shot);
      else if (clip.type === 'incoming') this.drawIncoming(t);
      else if (clip.type === 'result') this.drawResult(t, clip, now);
    }

    drawRest(now) {
      if (this.incoming) {
        const sec = now / 1000;
        const bounce = Math.abs(Math.sin(sec * 4.2)) * 6;
        const pulse = 0.5 + 0.5 * Math.sin(sec * 4.2);
        const ctx = this.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.arc(84, 84, 60 + pulse * 4, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(246, 162, 84, ${(0.35 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
        drawTennisBall(ctx, 84, 86 - bounce, 46, -0.22 + sec * 1.6, 1, 1, 1);
      } else {
        drawTennisBall(this.ctx, 84, 84, 50, -0.22 + now * 0.00075, 1, 1, 1);
      }
    }

    drawTrail(path, p, rgb) {
      const ctx = this.ctx;
      const start = [80, 90];
      for (let i = 7; i >= 1; i--) {
        const tp = p - i * 0.035;
        if (tp <= 0) continue;
        const [x, y] = quadPoint(start, path.ctrl, path.end, tp);
        const a = (1 - i / 8) * 0.55;
        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2, 18 * (1 - tp) * (1 - i / 10)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawHit(t, shot) {
      const ctx = this.ctx;
      const meta = RALLY_SHOT_META[shot] || RALLY_SHOT_META.flat;
      const path = RALLY_PATHS[shot] || RALLY_PATHS.flat;
      const impact = 0.36;

      // Racket swing (cock back -> whip -> follow through)
      let racketAlpha = 0;
      let racketAngle = -0.7;
      if (t >= 0.04 && t <= 0.7) {
        if (t < 0.22) {
          const p = easeOutCubic((t - 0.04) / 0.18);
          racketAlpha = p;
          racketAngle = -0.8 + p * 0.14;
        } else if (t < 0.42) {
          const p = easeInOutQuad((t - 0.22) / 0.2);
          racketAlpha = 1;
          racketAngle = -0.66 + p * 1.95;
        } else {
          const p = easeOutCubic((t - 0.42) / 0.28);
          racketAlpha = 1 - p;
          racketAngle = 1.29 + p * 0.35;
        }
      }

      if (t < impact) {
        // Ball settles & shrinks into the strike zone
        const p = easeInOutQuad(t / impact);
        drawTennisBall(ctx, 84 - p * 4, 84 + p * 6, 50 - p * 24, -0.22, 1, 1, 1);
      } else if (t < 0.86) {
        const p = (t - impact) / (0.86 - impact);
        const eased = shot === 'flat' ? p : easeInOutQuad(p);
        this.drawTrail(path, eased, meta.rgb);
        const [x, y] = quadPoint([80, 90], path.ctrl, path.end, eased);
        const spin = shot === 'slice' ? -p * 9 : shot === 'topspin' ? p * 14 : p * 4;
        drawTennisBall(ctx, x, y, Math.max(6, 26 * (1 - p * 0.65)), spin, 1, 1, 1);
      } else {
        const p = easeOutCubic((t - 0.86) / 0.14);
        drawTennisBall(ctx, 84, 84, 50 * p, -0.22, 1, 1, p);
      }

      drawTennisRacket(ctx, 34, 150, racketAngle, racketAlpha);

      // Big shot glyph pops after impact
      if (t > 0.38 && t < 0.95) {
        const p = (t - 0.38) / 0.57;
        const a = p < 0.2 ? p / 0.2 : p > 0.75 ? (1 - p) / 0.25 : 1;
        const s = 1 + easeOutBack(Math.min(1, p / 0.3)) * 0.15;
        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        ctx.translate(48, 40);
        ctx.scale(s, s);
        ctx.font = '700 38px -apple-system, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.strokeText(meta.label, 0, 0);
        ctx.fillStyle = `rgb(${meta.rgb[0]}, ${meta.rgb[1]}, ${meta.rgb[2]})`;
        ctx.fillText(meta.label, 0, 0);
        ctx.restore();
      }
    }

    drawIncoming(t) {
      const ctx = this.ctx;
      // Mystery ball flies in from the far court (type stays hidden!)
      const start = [150, 14];
      const ctrl = [120, 30];
      const end = [84, 86];
      const p = easeInOutQuad(clamp01(t / 0.8));
      for (let i = 6; i >= 1; i--) {
        const tp = p - i * 0.04;
        if (tp <= 0) continue;
        const [x, y] = quadPoint(start, ctrl, end, tp);
        ctx.fillStyle = `rgba(214, 226, 96, ${((1 - i / 7) * 0.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 6 + tp * 30 * (1 - i / 10), 0, Math.PI * 2);
        ctx.fill();
      }
      const [x, y] = quadPoint(start, ctrl, end, p);
      let sx = 1;
      let sy = 1;
      if (t > 0.8) {
        const q = (t - 0.8) / 0.2;
        const squash = Math.sin(q * Math.PI) * 0.14;
        sx = 1 + squash;
        sy = 1 - squash;
      }
      drawTennisBall(ctx, x, y, 8 + p * 38, p * 6, sx, sy, 1);
    }

    drawResult(t, clip, now) {
      const ctx = this.ctx;
      const a = t < 0.1 ? t / 0.1 : t > 0.9 ? (1 - t) / 0.1 : 1;
      drawTennisBall(ctx, 84, 84, 50, -0.22 + now * 0.00075, 1, 1, 1);

      const tones = {
        win: [84, 168, 104],
        lose: [222, 98, 116],
        tie: [226, 150, 60],
        game: [196, 132, 40],
      };
      const tone = tones[clip.tone] || tones.tie;
      const pop = 0.9 + easeOutBack(Math.min(1, t / 0.18)) * 0.1;

      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(84, 84);
      ctx.scale(pop, pop);

      ctx.beginPath();
      ctx.arc(0, 0, 66, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 253, 248, 0.95)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, 0.75)`;
      ctx.stroke();

      const lines = clip.lines || [];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (lines[0]) {
        ctx.font = '600 19px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#6f6a62';
        ctx.fillText(lines[0], 0, -34);
      }
      if (lines[1]) {
        const big = lines[1];
        const size = big.length > 6 ? 28 : 38;
        ctx.font = `800 ${size}px -apple-system, "SF Pro Rounded", "PingFang SC", sans-serif`;
        ctx.fillStyle = '#2f2c28';
        ctx.fillText(big, 0, 2);
      }
      if (lines[2]) {
        ctx.font = '700 19px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = `rgb(${tone[0]}, ${tone[1]}, ${tone[2]})`;
        ctx.fillText(lines[2], 0, 37);
      }
      ctx.restore();

      // Celebration sparkles for a won point / game
      if (clip.tone === 'win' || clip.tone === 'game') {
        const sec = now / 1000;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + sec * 0.6;
          const r = 72 + Math.sin(sec * 3 + i) * 4;
          ctx.fillStyle = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${(0.55 * a).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(84 + Math.cos(ang) * r, 84 + Math.sin(ang) * r, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  window.createRallyRenderer = (canvas) => new RallyRenderer(canvas);

  // ============================================================
  // Rock-Paper-Scissors (剪刀石头布): rock > scissors > paper > rock
  // Shake countdown -> reveal both hands + running score!
  // ============================================================
  const RPS_EMOJI = { rock: '✊', scissors: '✌️', paper: '🖐️' };

  class RpsRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 168;
      this.canvas.height = 168;
      this.active = false;
      this.incoming = false;
      this.myMove = '';
      this.queue = [];
      this.clip = null;
      this.rafId = null;
    }

    get isAnimating() {
      return Boolean(this.clip) || this.queue.length > 0;
    }

    setState({ active, incoming, myMove }) {
      this.active = Boolean(active);
      this.incoming = Boolean(incoming);
      this.myMove = myMove || '';
      if (!this.active) {
        this.stopLoop();
        this.queue = [];
        this.clip = null;
        return;
      }
      this.ensureLoop();
    }

    clearQueue() {
      this.queue = [];
      this.clip = null;
    }

    // clip: { type: 'throw', move } | { type: 'incoming' } | { type: 'reveal', myMove, theirMove, scoreText, verdict, tone }
    play(clip) {
      if (!this.active) return;
      const durations = { throw: 780, incoming: 820, reveal: 3650 };
      this.queue.push({ ...clip, duration: durations[clip.type] || 900 });
      if (!this.clip) this.nextClip();
      this.ensureLoop();
    }

    nextClip() {
      const next = this.queue.shift();
      this.clip = next ? { ...next, start: performance.now() } : null;
    }

    ensureLoop() {
      if (this.rafId) return;
      const tick = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        if (this.clip && now - this.clip.start >= this.clip.duration) {
          this.nextClip();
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

    clearQueue() {
      this.queue = [];
      this.clip = null;
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);

      const clip = this.clip;
      if (!clip) {
        this.drawRest(now);
        return;
      }
      const t = clamp01((now - clip.start) / clip.duration);
      if (clip.type === 'throw') this.drawThrow(t, clip.move);
      else if (clip.type === 'incoming') this.drawIncoming(t);
      else if (clip.type === 'reveal') this.drawReveal(t, clip, now);
    }

    drawEmoji(emoji, x, y, size, rot = 0, scale = 1, alpha = 1) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(scale, scale);
      ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji, 0, 2);
      ctx.restore();
    }

    drawRest(now) {
      const ctx = this.ctx;
      const sec = now / 1000;
      if (this.incoming) {
        // Partner already threw -> bouncy mystery fist + warm pulse ring
        const pulse = 0.5 + 0.5 * Math.sin(sec * 4.4);
        const bob = Math.abs(Math.sin(sec * 4.4)) * 6;
        ctx.save();
        ctx.beginPath();
        ctx.arc(84, 84, 56 + pulse * 5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 168, 92, ${(0.35 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
        this.drawEmoji('✊', 84, 86 - bob, 58, Math.sin(sec * 4.4) * 0.12, 1, 1);
      } else if (this.myMove && RPS_EMOJI[this.myMove]) {
        // Waiting for partner: softly floating my chosen hand
        const bob = Math.sin(sec * 2.4) * 3;
        this.drawEmoji(RPS_EMOJI[this.myMove], 84, 84 + bob, 56, Math.sin(sec * 1.8) * 0.06, 0.96, 0.9);
      } else {
        // Idle: gently cycling through ✊ -> ✌️ -> 🖐️ every 1.8s with soft sway
        const cycle = ['✊', '✌️', '🖐️'];
        const slot = Math.floor(sec / 1.8) % 3;
        const frac = (sec / 1.8) % 1;
        const fade = frac < 0.12 ? frac / 0.12 : frac > 0.88 ? (1 - frac) / 0.12 : 1;
        const scale = 0.92 + 0.08 * Math.sin(frac * Math.PI);
        const tilt = Math.sin(sec * 2.2) * 0.09;
        this.drawEmoji(cycle[slot], 84, 84, 58, tilt, scale, fade);
      }
    }

    drawThrow(t, move) {
      const ctx = this.ctx;
      const emoji = RPS_EMOJI[move] || '✊';
      const pop = 0.6 + easeOutBack(clamp01(t / 0.45)) * 0.52;
      const ringR = 26 + easeOutCubic(t) * 44;
      ctx.save();
      ctx.beginPath();
      ctx.arc(84, 84, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240, 168, 96, ${((1 - t) * 0.55).toFixed(3)})`;
      ctx.lineWidth = 3 * (1 - t * 0.5);
      ctx.stroke();
      ctx.restore();
      this.drawEmoji(emoji, 84, 84, 62, Math.sin(t * Math.PI * 2) * 0.12, pop, 1);
    }

    drawIncoming(t) {
      const y = 36 + easeOutBack(clamp01(t / 0.7)) * 48;
      const s = 0.55 + easeOutBack(clamp01(t / 0.7)) * 0.45;
      this.drawEmoji('✊', 84, y, 58, Math.sin(t * Math.PI * 3) * 0.16, s, 1);
    }

    drawReveal(t, clip, now) {
      const ctx = this.ctx;

      // Phase 1 (0.00 -> 0.27): 3 rhythmic fist pumps (剪刀 · 石头 · 布!)
      if (t < 0.27) {
        const p = t / 0.27;
        const beat = Math.abs(Math.sin(p * Math.PI * 3));
        const dy = -beat * 18 + 6;
        const tilt = beat * 0.22;
        this.drawEmoji('✊', 54, 86 + dy, 46, tilt, 1, 1);
        this.drawEmoji('✊', 114, 86 + dy, 46, -tilt, 1, 1);
        return;
      }

      // Phase 2 (0.27 -> 1.00): Reveal both hands + score card!
      const p = (t - 0.27) / 0.73;
      const a = p < 0.1 ? p / 0.1 : p > 0.9 ? (1 - p) / 0.1 : 1;
      const pop = 0.88 + easeOutBack(Math.min(1, p / 0.2)) * 0.12;

      const tones = {
        win: [84, 168, 104],
        lose: [222, 98, 116],
        tie: [226, 150, 60],
      };
      const tone = tones[clip.tone] || tones.tie;

      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(84, 84);
      ctx.scale(pop, pop);

      ctx.beginPath();
      ctx.arc(0, 0, 66, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, 0.78)`;
      ctx.stroke();

      const myE = RPS_EMOJI[clip.myMove] || '✊';
      const theirE = RPS_EMOJI[clip.theirMove] || '✊';

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 22px -apple-system, "Apple Color Emoji", "PingFang SC", sans-serif';
      ctx.fillStyle = '#5a554e';
      ctx.fillText(`${myE} vs ${theirE}`, 0, -32);

      ctx.font = '800 36px -apple-system, "SF Pro Rounded", "PingFang SC", sans-serif';
      ctx.fillStyle = '#2f2c28';
      ctx.fillText(clip.scoreText || '0 : 0', 0, 4);

      ctx.font = '700 19px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = `rgb(${tone[0]}, ${tone[1]}, ${tone[2]})`;
      ctx.fillText(clip.verdict || '', 0, 38);
      ctx.restore();

      if (clip.tone === 'win') {
        const sec = now / 1000;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + sec * 0.7;
          const r = 72 + Math.sin(sec * 3.2 + i) * 4;
          ctx.fillStyle = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${(0.58 * a).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(84 + Math.cos(ang) * r, 84 + Math.sin(ang) * r, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  window.createRpsRenderer = (canvas) => new RpsRenderer(canvas);

  // ============================================================
  // Shared Dartboard (丢飞镖): 3 darts each, hold-to-charge power,
  // shared board with blue (me) & coral-pink (partner) darts!
  // ============================================================
  const DART_BOARD_R = 52;
  const DART_RINGS = [
    { r: 1.0, fill: '#faf5ea', score: 6 },
    { r: 0.78, fill: '#cfe2ce', score: 7 },
    { r: 0.58, fill: '#fcf8ef', score: 8 },
    { r: 0.38, fill: '#f6bca8', score: 9 },
    { r: 0.19, fill: '#e45862', score: 10 },
  ];

  function scoreDartNormalized(nx, ny) {
    const dist = Math.hypot(nx, ny);
    if (dist <= 0.19) return 10;
    if (dist <= 0.38) return 9;
    if (dist <= 0.58) return 8;
    if (dist <= 0.78) return 7;
    if (dist <= 0.96) return 6;
    return 5;
  }
  window.dotScoreDart = scoreDartNormalized;

  class DartsRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 168;
      this.canvas.height = 168;
      this.active = false;
      this.darts = []; // [{ id, nx, ny, mine, score, stuckAt }]
      this.charging = false;
      this.chargeStart = 0;
      this.currentPower = 0;
      this.currentSway = 0;
      this.flyAnim = null; // { nx, ny, mine, score, start, duration }
      this.resultAnim = null; // { myTotal, theirTotal, verdict, tone, start, duration }
      this.popups = []; // [{ x, y, text, isBull, start, duration }]
      this.rafId = null;
    }

    get isAnimating() {
      return Boolean(this.flyAnim) || Boolean(this.resultAnim);
    }

    setState({ active, darts }) {
      this.active = Boolean(active);
      if (Array.isArray(darts)) {
        this.darts = darts;
      }
      if (!this.active) {
        this.charging = false;
        this.flyAnim = null;
        this.resultAnim = null;
        this.popups = [];
        this.stopLoop();
        return;
      }
      this.ensureLoop();
    }

    startCharge() {
      if (!this.active || this.charging || this.flyAnim) return false;
      this.charging = true;
      this.chargeStart = performance.now();
      this.currentPower = 0;
      this.currentSway = 0;
      this.resultAnim = null;
      this.ensureLoop();
      return true;
    }

    cancelCharge() {
      this.charging = false;
    }

    // Releases charge and computes exact normalized landing point (nx, ny) + score
    releaseCharge() {
      if (!this.charging) return null;
      const now = performance.now();
      this.updateChargeValues(now);
      this.charging = false;

      const power = this.currentPower; // 0..1 (sweet spot ~0.70)
      const sway = this.currentSway;   // -1..1

      // Vertical: 0.70 lands at bullseye (ny=0); too weak drops down (+ny), overcharge drifts high (-ny)
      const jitterX = (Math.random() - 0.5) * 0.11;
      const jitterY = (Math.random() - 0.5) * 0.11;
      let nx = sway * 0.36 + jitterX;
      let ny = (0.70 - power) * 1.38 + jitterY;
      const d = Math.hypot(nx, ny);
      if (d > 0.94) {
        nx = (nx / d) * 0.94;
        ny = (ny / d) * 0.94;
      }
      const score = scoreDartNormalized(nx, ny);
      return {
        nx: Math.round(nx * 1000) / 1000,
        ny: Math.round(ny * 1000) / 1000,
        score,
      };
    }

    playThrow(dart) {
      if (!this.active || !dart) return;
      const now = performance.now();
      this.flyAnim = {
        ...dart,
        start: now,
        duration: 480,
      };
      const tx = 84 + dart.nx * DART_BOARD_R;
      const ty = 84 + dart.ny * DART_BOARD_R;
      this.popups.push({
        x: tx,
        y: ty - 8,
        text: dart.score >= 10 ? '+10 红心!' : `+${dart.score}`,
        isBull: dart.score >= 10,
        start: now + 220,
        duration: 1150,
      });
      this.ensureLoop();
    }

    playResult(myTotal, theirTotal, verdict, tone) {
      if (!this.active) return;
      this.resultAnim = {
        myTotal,
        theirTotal,
        verdict,
        tone,
        start: performance.now(),
        duration: 3400,
      };
      this.ensureLoop();
    }

    clearTransient() {
      this.charging = false;
      this.flyAnim = null;
      this.resultAnim = null;
      this.popups = [];
    }

    updateChargeValues(now) {
      const elapsed = (now - this.chargeStart) / 1000;
      // Smooth ping-pong 0 -> 1 -> 0 every ~2.1s
      const cycle = (elapsed / 1.05) % 2;
      const raw = cycle <= 1 ? cycle : 2 - cycle;
      this.currentPower = easeInOutQuad(clamp01(raw));
      this.currentSway = Math.sin(elapsed * 3.1);
    }

    ensureLoop() {
      if (this.rafId) return;
      const tick = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        if (this.charging) {
          this.updateChargeValues(now);
        }
        if (this.flyAnim && now - this.flyAnim.start >= this.flyAnim.duration) {
          this.flyAnim = null;
        }
        if (this.resultAnim && now - this.resultAnim.start >= this.resultAnim.duration) {
          this.resultAnim = null;
        }
        this.popups = this.popups.filter((p) => now < p.start + p.duration);
        this.draw(now);
        if (this.charging || this.flyAnim || this.resultAnim || this.popups.length > 0) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    drawBoard(ctx) {
      const cx = 84;
      const cy = 84;
      const R = DART_BOARD_R;

      // Soft warm drop shadow behind wooden dartboard frame
      ctx.save();
      ctx.shadowColor = 'rgba(48, 38, 28, 0.2)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#5f4d3f';
      ctx.fill();
      ctx.restore();

      // Inner warm brass bezel hairline
      ctx.beginPath();
      ctx.arc(cx, cy, R + 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#d9bc8c';
      ctx.fill();

      // Concentric Nordic-style scoring rings
      for (const ring of DART_RINGS) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * ring.r, 0, Math.PI * 2);
        ctx.fillStyle = ring.fill;
        ctx.fill();
      }

      // Subtle classic dartboard radial wires & ring wires
      ctx.save();
      ctx.strokeStyle = 'rgba(116, 98, 80, 0.22)';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * R * 0.19, cy + Math.sin(ang) * R * 0.19);
        ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
        ctx.stroke();
      }
      for (const ring of DART_RINGS) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * ring.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Crisp inner bullseye highlight dot
      ctx.beginPath();
      ctx.arc(cx, cy, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
      ctx.fill();
    }

    // Draw a pinned miniature 3D dart (blue flights = me, coral-pink flights = partner)
    drawPinnedDart(ctx, tx, ty, mine, wobble = 0, scale = 1, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);

      const flightMain = mine ? '#4c80c4' : '#e86d84';
      const flightLight = mine ? '#7fb0eb' : '#f69eb0';
      const flightDark = mine ? '#345d96' : '#bd4a62';

      // Tiny cast shadow on the cork board
      ctx.strokeStyle = 'rgba(46, 36, 28, 0.24)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10, 8);
      ctx.stroke();

      // Dart pin hole dot
      ctx.fillStyle = '#3a322c';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Angled dart shaft & flights extending up-right (wobbles right after impact!)
      const angle = (mine ? -0.78 : -0.64) + wobble;
      ctx.rotate(angle);

      // Metallic barrel & shaft
      ctx.strokeStyle = '#6c655e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();

      // Highlight on barrel
      ctx.strokeStyle = '#d9d2c8';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(2, -0.6);
      ctx.lineTo(11, -0.6);
      ctx.stroke();

      // Feathered flights (two crisp fins)
      ctx.fillStyle = flightMain;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(20, -6.5);
      ctx.lineTo(24, -4.5);
      ctx.lineTo(19, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flightDark;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(20, 6.5);
      ctx.lineTo(24, 4.5);
      ctx.lineTo(19, 0);
      ctx.closePath();
      ctx.fill();

      // Bright top flight highlight stripe
      ctx.strokeStyle = flightLight;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(13, -1.2);
      ctx.lineTo(21, -5.2);
      ctx.stroke();

      ctx.restore();
    }

    drawChargeOverlay(ctx) {
      const cx = 84;
      const cy = 84;
      const arcR = 64;
      const startAng = Math.PI * 0.78;
      const sweep = Math.PI * 1.44; // 260-degree gauge around the board

      // Background track
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(120, 114, 104, 0.22)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startAng, startAng + sweep);
      ctx.stroke();

      // Golden-green sweet spot band (64% -> 76%)
      ctx.strokeStyle = 'rgba(92, 184, 118, 0.55)';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startAng + sweep * 0.64, startAng + sweep * 0.76);
      ctx.stroke();

      // Active power fill
      const p = this.currentPower;
      const inSweet = p >= 0.63 && p <= 0.77;
      const fillCol = inSweet ? '#4db36e' : p > 0.77 ? '#e56862' : '#eba446';
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startAng, startAng + sweep * Math.max(0.02, p));
      ctx.stroke();

      // Glowing power knob at current tip
      const tipAng = startAng + sweep * p;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(tipAng) * arcR, cy + Math.sin(tipAng) * arcR, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Live aiming reticle on the dartboard
      const aimX = cx + this.currentSway * 0.36 * DART_BOARD_R;
      const aimY = cy + (0.70 - p) * 1.38 * DART_BOARD_R;
      ctx.strokeStyle = inSweet ? 'rgba(77, 179, 110, 0.92)' : 'rgba(60, 54, 48, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(aimX, aimY, inSweet ? 6.5 : 8.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(aimX - 3.5, aimY);
      ctx.lineTo(aimX + 3.5, aimY);
      ctx.moveTo(aimX, aimY - 3.5);
      ctx.lineTo(aimX, aimY + 3.5);
      ctx.stroke();
      ctx.restore();
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);

      this.drawBoard(ctx);

      // Draw all pinned darts (skip the currently flying dart until impact)
      const flyingId = this.flyAnim ? this.flyAnim.id : '';
      for (const d of this.darts) {
        if (flyingId && d.id === flyingId) continue;
        const tx = 84 + d.nx * DART_BOARD_R;
        const ty = 84 + d.ny * DART_BOARD_R;
        this.drawPinnedDart(ctx, tx, ty, d.mine, 0, 1, 1);
      }

      // Active flying & sticking dart animation
      if (this.flyAnim) {
        const f = this.flyAnim;
        const t = clamp01((now - f.start) / f.duration);
        const tx = 84 + f.nx * DART_BOARD_R;
        const ty = 84 + f.ny * DART_BOARD_R;
        if (t < 0.48) {
          // Dart flies from lower-front into target
          const p = easeOutCubic(t / 0.48);
          const x = lerpNum(84 + (f.mine ? -28 : 28), tx, p);
          const y = lerpNum(158, ty, p);
          const scale = lerpNum(1.75, 1.0, p);
          this.drawPinnedDart(ctx, x, y, f.mine, 0, scale, Math.min(1, p * 2.4));
        } else {
          // Impact ripple + damped wobble!
          const p = (t - 0.48) / 0.52;
          const wobble = Math.sin(p * Math.PI * 5) * (1 - p) * 0.24;
          const ringR = 4 + easeOutCubic(p) * (f.score >= 10 ? 28 : 16);
          ctx.save();
          ctx.beginPath();
          ctx.arc(tx, ty, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = f.score >= 10
            ? `rgba(235, 168, 62, ${((1 - p) * 0.85).toFixed(3)})`
            : `rgba(255, 250, 236, ${((1 - p) * 0.7).toFixed(3)})`;
          ctx.lineWidth = f.score >= 10 ? 2.6 : 1.8;
          ctx.stroke();
          ctx.restore();
          this.drawPinnedDart(ctx, tx, ty, f.mine, wobble, 1, 1);
        }
      }

      // Live charge gauge & reticle while holding
      if (this.charging) {
        this.drawChargeOverlay(ctx);
      }

      // Floating score popups (+10 红心! / +8)
      for (const pop of this.popups) {
        if (now < pop.start) continue;
        const p = clamp01((now - pop.start) / pop.duration);
        const py = pop.y - easeOutCubic(p) * 20;
        const pa = p < 0.15 ? p / 0.15 : p > 0.72 ? (1 - p) / 0.28 : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pa);
        ctx.font = pop.isBull
          ? '800 20px -apple-system, "PingFang SC", sans-serif'
          : '700 18px -apple-system, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(255, 253, 248, 0.96)';
        ctx.strokeText(pop.text, Math.max(36, Math.min(132, pop.x)), Math.max(24, py));
        ctx.fillStyle = pop.isBull ? '#d94854' : '#4a433c';
        ctx.fillText(pop.text, Math.max(36, Math.min(132, pop.x)), Math.max(24, py));
        ctx.restore();
      }

      // End-of-round 3v3 total score card
      if (this.resultAnim) {
        const r = this.resultAnim;
        const t = clamp01((now - r.start) / r.duration);
        const a = t < 0.1 ? t / 0.1 : t > 0.88 ? (1 - t) / 0.12 : 1;
        const pop = 0.88 + easeOutBack(Math.min(1, t / 0.18)) * 0.12;
        const tones = {
          win: [84, 168, 104],
          lose: [222, 98, 116],
          tie: [226, 150, 60],
        };
        const tone = tones[r.tone] || tones.tie;

        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        ctx.translate(84, 84);
        ctx.scale(pop, pop);

        ctx.beginPath();
        ctx.arc(0, 0, 64, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, 0.78)`;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 18px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#6f6a62';
        ctx.fillText('3 镖总分', 0, -32);

        ctx.font = '800 34px -apple-system, "SF Pro Rounded", "PingFang SC", sans-serif';
        ctx.fillStyle = '#2f2c28';
        ctx.fillText(`${r.myTotal} : ${r.theirTotal}`, 0, 3);

        ctx.font = '700 19px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = `rgb(${tone[0]}, ${tone[1]}, ${tone[2]})`;
        ctx.fillText(r.verdict, 0, 36);
        ctx.restore();
      }
    }
  }

  window.createDartsRenderer = (canvas) => new DartsRenderer(canvas);

  // ============================================================
  // Crystal Weather Globe (天气水晶球)
  // Live partner weather snowglobe + romantic click easter eggs:
  // rain -> warm umbrella, clear -> sunlit petals, cloudy -> sunbeam,
  // snow -> snowglobe swirl, night -> wishing shooting star!
  // ============================================================

  function classifyWmoCode(code) {
    const c = Number(code);
    if (c === 0 || c === 1) return { kind: 'clear', label: '晴' };
    if (c === 2) return { kind: 'cloudy', label: '多云' };
    if (c === 3) return { kind: 'cloudy', label: '阴' };
    if (c === 45 || c === 48) return { kind: 'fog', label: '轻雾' };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) {
      return { kind: 'rain', label: c >= 63 || c === 82 ? '大雨' : '小雨' };
    }
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
      return { kind: 'snow', label: '飘雪' };
    }
    if (c >= 95) return { kind: 'storm', label: '雷雨' };
    return { kind: 'clear', label: '晴' };
  }
  window.dotClassifyWeather = classifyWmoCode;

  class WeatherRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 186x186 3x Retina crisp inside 62x62 / 56x56 circular orb
      this.canvas.width = 186;
      this.canvas.height = 186;
      this.active = false;
      this.weather = { kind: 'clear', isDay: true, temp: null, city: '', label: '晴' };
      this.magic = null; // { kind, start, duration }
      this.rafId = null;

      this.stars = [
        { x: 46, y: 42, r: 1.6, p: 0.4, s: 1.8 },
        { x: 76, y: 28, r: 1.2, p: 1.7, s: 2.3 },
        { x: 122, y: 36, r: 1.5, p: 2.8, s: 1.6 },
        { x: 144, y: 60, r: 1.3, p: 0.9, s: 2.1 },
        { x: 54, y: 84, r: 1.1, p: 3.6, s: 1.9 },
        { x: 102, y: 58, r: 1.4, p: 4.5, s: 2.4 },
        { x: 136, y: 92, r: 1.2, p: 2.0, s: 1.7 },
      ];

      this.raindrops = Array.from({ length: 18 }, (_, i) => ({
        x: 24 + ((i * 23) % 146),
        y: (i * 19) % 160,
        len: 10 + (i % 4) * 3.5,
        speed: 115 + (i % 5) * 18,
      }));

      this.snowflakes = Array.from({ length: 24 }, (_, i) => ({
        x: 20 + ((i * 29) % 150),
        y: (i * 23) % 170,
        r: 1.8 + (i % 3) * 0.9,
        speed: 20 + (i % 4) * 7,
        phase: i * 0.7,
      }));

      this.petals = Array.from({ length: 12 }, (_, i) => ({
        x: 34 + ((i * 27) % 120),
        y: 36 + ((i * 19) % 90),
        ang: i * 0.8,
        speed: 24 + (i % 4) * 8,
        pink: i % 2 === 0,
      }));
    }

    get isAnimating() {
      return Boolean(this.magic);
    }

    setState({ active, weather }) {
      this.active = Boolean(active);
      if (weather && typeof weather === 'object') {
        this.weather = { ...this.weather, ...weather };
      }
      if (!this.active) {
        this.magic = null;
        this.stopLoop();
        return;
      }
      this.ensureLoop();
    }

    triggerMagic() {
      if (!this.active || this.magic) return;
      const w = this.weather;
      let kind = 'petals';
      if (w.kind === 'rain' || w.kind === 'storm') kind = 'umbrella';
      else if (w.kind === 'snow') kind = 'swirl';
      else if (!w.isDay) kind = 'meteor';
      else if (w.kind === 'cloudy' || w.kind === 'fog') kind = 'sunbeam';
      else kind = 'petals';

      this.magic = {
        kind,
        start: performance.now(),
        duration: kind === 'umbrella' ? 3000 : 2600,
      };
      this.ensureLoop();
    }

    ensureLoop() {
      if (this.rafId) return;
      const tick = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        if (this.magic && now - this.magic.start >= this.magic.duration) {
          this.magic = null;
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

    drawCloudShape(ctx, x, y, scale, fill, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(-18, 4, 13, 0, Math.PI * 2);
      ctx.arc(-4, -4, 17, 0, Math.PI * 2);
      ctx.arc(14, 1, 14, 0, Math.PI * 2);
      ctx.arc(24, 6, 10, 0, Math.PI * 2);
      ctx.roundRect(-24, 2, 52, 14, 7);
      ctx.fill();
      ctx.restore();
    }

    drawUmbrella(ctx, cx, cy, p) {
      // p: 0..1 umbrella blooms open, shields rain warmly, then gently folds away
      const enter = easeOutBack(clamp01(p / 0.18));
      const exit = p > 0.82 ? 1 - easeInOutQuad((p - 0.82) / 0.18) : 1;
      const s = enter * exit;
      if (s <= 0.02) return;

      ctx.save();
      ctx.globalAlpha = Math.min(1, exit * 1.15);
      ctx.translate(cx, cy);
      ctx.scale(s, s);

      // Soft warm glow beneath the umbrella
      const glow = ctx.createRadialGradient(0, 6, 4, 0, 10, 44);
      glow.addColorStop(0, 'rgba(255, 224, 174, 0.55)');
      glow.addColorStop(1, 'rgba(255, 200, 160, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 8, 44, 0, Math.PI * 2);
      ctx.fill();

      // Curved wooden handle
      ctx.strokeStyle = '#8b6548';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 26);
      ctx.arc(5.5, 26, 5.5, Math.PI, 0, true);
      ctx.stroke();

      // Umbrella tip
      ctx.fillStyle = '#d89b6a';
      ctx.beginPath();
      ctx.arc(0, -24, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Coral-peach dome canopy
      const dome = ctx.createLinearGradient(0, -24, 0, 6);
      dome.addColorStop(0, '#f89d92');
      dome.addColorStop(1, '#e66c72');
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.arc(0, 4, 34, Math.PI, 0, false);
      // Soft scalloped bottom edge
      ctx.quadraticCurveTo(22, -2, 11, 4);
      ctx.quadraticCurveTo(0, -2, -11, 4);
      ctx.quadraticCurveTo(-22, -2, -34, 4);
      ctx.closePath();
      ctx.fill();

      // Delicate rib highlight lines
      ctx.strokeStyle = 'rgba(255, 245, 236, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.quadraticCurveTo(-12, -10, -11, 3);
      ctx.moveTo(0, -23);
      ctx.quadraticCurveTo(12, -10, 11, 3);
      ctx.stroke();

      ctx.restore();
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;

      const sec = now / 1000;
      const cx = 93;
      const cy = 93;
      const w = this.weather;
      const isNight = !w.isDay;
      const magicP = this.magic ? clamp01((now - this.magic.start) / this.magic.duration) : 0;
      const magicKind = this.magic ? this.magic.kind : '';

      ctx.clearRect(0, 0, 186, 186);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 91, 0, Math.PI * 2);
      ctx.clip();

      // ---- 1. Sky Gradient ----
      const sky = ctx.createLinearGradient(0, 0, 0, 186);
      if (isNight) {
        sky.addColorStop(0, '#3a4a7a');
        sky.addColorStop(0.58, '#5f73a8');
        sky.addColorStop(1, '#9ca8cc');
      } else if (w.kind === 'rain' || w.kind === 'storm') {
        sky.addColorStop(0, '#7c93b0');
        sky.addColorStop(0.6, '#b1c3d8');
        sky.addColorStop(1, '#dae3ed');
      } else if (w.kind === 'snow') {
        sky.addColorStop(0, '#9fc2e3');
        sky.addColorStop(0.6, '#d6e7f7');
        sky.addColorStop(1, '#f7fafd');
      } else if (w.kind === 'cloudy' || w.kind === 'fog') {
        sky.addColorStop(0, '#adc4de');
        sky.addColorStop(0.58, '#d9e5f2');
        sky.addColorStop(1, '#f4f6f9');
      } else {
        sky.addColorStop(0, '#7ec2f4');
        sky.addColorStop(0.58, '#cae7fc');
        sky.addColorStop(1, '#fff6e4');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 186, 186);

      // Subtle storm flash
      if (w.kind === 'storm') {
        const flashCycle = (sec * 0.45) % 1;
        if (flashCycle > 0.92) {
          const fa = Math.sin(((flashCycle - 0.92) / 0.08) * Math.PI) * 0.35;
          ctx.fillStyle = `rgba(255, 250, 224, ${fa.toFixed(3)})`;
          ctx.fillRect(0, 0, 186, 186);
        }
      }

      // ---- 2. Celestial Body (Sun or Crescent Moon + Stars) ----
      if (isNight) {
        // Twinkling stars
        for (const st of this.stars) {
          const tw = 0.45 + 0.55 * Math.sin(sec * st.s + st.p);
          ctx.fillStyle = `rgba(255, 250, 232, ${(tw * 0.9).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft glowing crescent moon
        const mx = 122;
        const my = 60;
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 40);
        mg.addColorStop(0, 'rgba(255, 246, 206, 0.52)');
        mg.addColorStop(1, 'rgba(255, 246, 206, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 40, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.fillStyle = '#fff5cc';
        ctx.beginPath();
        ctx.arc(mx, my, 17, 0, Math.PI * 2);
        ctx.fill();
        // Cut crescent shadow matching night sky
        ctx.fillStyle = '#4e6194';
        ctx.beginPath();
        ctx.arc(mx + 7, my - 4, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (w.kind === 'clear') {
        const sx = 114;
        const sy = 64;
        const bloom = magicKind === 'petals' ? Math.sin(magicP * Math.PI) * 18 : 0;
        const pulse = Math.sin(sec * 2.0) * 3;
        const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 52 + bloom + pulse);
        sg.addColorStop(0, 'rgba(255, 250, 222, 0.95)');
        sg.addColorStop(0.4, 'rgba(255, 222, 146, 0.52)');
        sg.addColorStop(1, 'rgba(255, 222, 146, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, 52 + bloom + pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe28c';
        ctx.beginPath();
        ctx.arc(sx, sy, 20 + bloom * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- 3. Clouds / Mist ----
      const cloudPart = magicKind === 'sunbeam' ? Math.sin(magicP * Math.PI) * 18 : 0;
      const cloudCol = isNight
        ? 'rgba(204, 214, 238, 0.42)'
        : w.kind === 'rain' || w.kind === 'storm'
          ? 'rgba(235, 241, 248, 0.85)'
          : 'rgba(255, 255, 255, 0.92)';

      if (w.kind === 'clear' && !isNight) {
        const dx1 = ((sec * 5) % 210) - 24;
        this.drawCloudShape(ctx, dx1, 114, 0.85, cloudCol, 0.82);
      } else if (w.kind === 'cloudy' || w.kind === 'fog') {
        const dx1 = 62 + Math.sin(sec * 0.45) * 12 - cloudPart;
        const dx2 = 122 + Math.cos(sec * 0.38) * 12 + cloudPart;
        this.drawCloudShape(ctx, dx1, 74, 1.05, cloudCol, 0.92);
        this.drawCloudShape(ctx, dx2, 102, 0.95, cloudCol, 0.86);
        if (w.kind === 'fog') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(0, 126, 186, 60);
        }
      } else if (w.kind === 'rain' || w.kind === 'storm') {
        this.drawCloudShape(ctx, 64 + Math.sin(sec * 0.5) * 6, 52, 1.05, cloudCol, 0.9);
        this.drawCloudShape(ctx, 124 + Math.cos(sec * 0.4) * 6, 58, 0.95, cloudCol, 0.85);
      }

      // ---- 4. Magic Sunbeam (Cloudy/Fog Easter Egg) ----
      if (magicKind === 'sunbeam') {
        const ba = Math.sin(magicP * Math.PI) * 0.65;
        ctx.save();
        const beamGrad = ctx.createLinearGradient(54, 18, 126, 178);
        beamGrad.addColorStop(0, `rgba(255, 244, 198, ${(ba * 0.95).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(255, 232, 168, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(70, 14);
        ctx.lineTo(106, 14);
        ctx.lineTo(154, 184);
        ctx.lineTo(54, 184);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // ---- 5. Precipitation (Rain + Ripples / Snow + Drift) ----
      if (w.kind === 'rain' || w.kind === 'storm') {
        const hasUmbrella = magicKind === 'umbrella' && magicP > 0.08 && magicP < 0.88;
        ctx.strokeStyle = isNight ? 'rgba(216, 232, 255, 0.68)' : 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (const r of this.raindrops) {
          const ry = (r.y + sec * r.speed) % 132 + 54;
          const rx = (r.x - sec * r.speed * 0.22 + 372) % 186;
          // Umbrella shields raindrops directly underneath it!
          if (hasUmbrella && ry > 112 && Math.abs(rx - cx) < 34) continue;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 3.2, ry + r.len);
          ctx.stroke();
        }
        // Subtle water surface ripples at bottom
        for (let i = 0; i < 3; i++) {
          const rp = (sec * 0.75 + i * 0.33) % 1;
          const rpx = 58 + i * 35;
          const rpy = 160 + (i % 2) * 8;
          ctx.strokeStyle = `rgba(255, 255, 255, ${((1 - rp) * 0.5).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(rpx, rpy, 4 + rp * 16, 1.5 + rp * 4, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (w.kind === 'snow') {
        const swirl = magicKind === 'swirl' ? Math.sin(magicP * Math.PI) : 0;
        // Soft snowy hill at bottom
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.moveTo(0, 186);
        ctx.quadraticCurveTo(cx, 146, 186, 186);
        ctx.closePath();
        ctx.fill();

        for (const f of this.snowflakes) {
          const speedMul = 1 + swirl * 3.4;
          const sy = (f.y + sec * f.speed * speedMul) % 186;
          const sx = (f.x + Math.sin(sec * (1.8 + swirl * 4) + f.phase) * (10 + swirl * 24) + 186) % 186;
          ctx.fillStyle = swirl > 0.2 && f.phase % 2 > 1
            ? 'rgba(255, 244, 206, 0.92)'
            : 'rgba(255, 255, 255, 0.92)';
          ctx.beginPath();
          ctx.arc(sx, sy, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ---- 6. Magic Easter Eggs: Umbrella / Sunlit Petals / Wishing Meteor ----
      if (magicKind === 'umbrella') {
        this.drawUmbrella(ctx, cx, 118, magicP);
      }

      if (magicKind === 'petals') {
        const pa = magicP < 0.15 ? magicP / 0.15 : magicP > 0.78 ? (1 - magicP) / 0.22 : 1;
        for (const pt of this.petals) {
          const px = (pt.x + magicP * pt.speed * 3.2) % 190;
          const py = pt.y + Math.sin(magicP * 6 + pt.ang) * 14 + magicP * 26;
          ctx.save();
          ctx.globalAlpha = Math.max(0, pa * 0.92);
          ctx.translate(px, py);
          ctx.rotate(pt.ang + magicP * 5);
          ctx.fillStyle = pt.pink ? '#ffb4c2' : '#ffe09c';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (magicKind === 'meteor') {
        const mp = easeOutCubic(clamp01(magicP / 0.65));
        const ma = magicP < 0.1 ? magicP / 0.1 : magicP > 0.55 ? clamp01(1 - (magicP - 0.55) / 0.35) : 1;
        if (ma > 0.01) {
          const mx = lerpNum(154, 34, mp);
          const my = lerpNum(34, 128, mp);
          const tx = lerpNum(154, 72, Math.max(0, mp - 0.18));
          const ty = lerpNum(34, 98, Math.max(0, mp - 0.18));
          ctx.save();
          const tail = ctx.createLinearGradient(mx, my, tx, ty);
          tail.addColorStop(0, `rgba(255, 250, 224, ${ma.toFixed(3)})`);
          tail.addColorStop(1, 'rgba(255, 226, 168, 0)');
          ctx.strokeStyle = tail;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 253, 240, ${ma.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // ---- 7. Crystal Snowglobe Glass Specular Highlight & Rim ----
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, 82, -Math.PI * 0.78, -Math.PI * 0.54);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  window.createWeatherRenderer = (canvas) => new WeatherRenderer(canvas);

  // =========================================================================
  // Ambient Warm Aura & Radiating Stardust Particles (replaces anxious red dot)
  // =========================================================================

  const AURA_COLORS = [
    '246, 186, 108', // sunlit honey gold
    '244, 158, 134', // soft warm peach-rose
    '250, 212, 146', // warm champagne
    '238, 168, 122', // apricot glow
  ];

  class AuraParticleRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 200x200 logical px scaled smoothly to full widget area (crisp 2x Retina)
      this.canvas.width = 200;
      this.canvas.height = 200;

      this.unread = false;
      this.particles = [];
      this.rafId = null;
      this.lastFrameTs = 0;
      this.spawnAcc = 0;
    }

    setUnread(isUnread) {
      const next = Boolean(isUnread);
      if (next === this.unread) return;
      this.unread = next;

      if (this.unread) {
        // Seed a soft welcoming ring of gentle particles right away
        for (let i = 0; i < 6; i++) {
          this.spawnParticle(false, Math.random() * 0.45);
        }
        this.startLoop();
      }
      // If unread turned false, existing particles gently finish fading out and loop auto-stops
    }

    triggerBurst() {
      for (let i = 0; i < 10; i++) {
        this.spawnParticle(true, 0);
      }
      this.startLoop();
    }

    spawnParticle(isBurst = false, initialProgress = 0) {
      const angle = Math.random() * Math.PI * 2;
      const startR = isBurst ? 56 + Math.random() * 6 : 54 + Math.random() * 8;
      const speed = isBurst ? 26 + Math.random() * 18 : 13 + Math.random() * 11;
      const life = isBurst ? 0.9 + Math.random() * 0.4 : 1.7 + Math.random() * 1.1;
      const color = AURA_COLORS[Math.floor(Math.random() * AURA_COLORS.length)];
      const isStar = Math.random() < 0.28;

      this.particles.push({
        angle,
        swirl: (Math.random() - 0.5) * 0.55,
        r: startR + initialProgress * speed * life,
        speed,
        age: initialProgress * life,
        life,
        size: isStar ? 3.2 + Math.random() * 1.8 : 2.0 + Math.random() * 2.2,
        color,
        isStar,
      });

      if (this.particles.length > 26) {
        this.particles.shift();
      }
    }

    startLoop() {
      if (this.rafId) return;
      this.lastFrameTs = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - this.lastFrameTs) / 1000);
        this.lastFrameTs = now;
        this.update(dt);
        this.draw(now);

        if (this.unread || this.particles.length > 0) {
          this.rafId = requestAnimationFrame(loop);
        } else {
          this.rafId = null;
          this.ctx?.clearRect(0, 0, 200, 200);
        }
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      if (this.unread) {
        this.spawnAcc += dt;
        const interval = 0.16; // ~6 serene particles/sec
        while (this.spawnAcc >= interval) {
          this.spawnAcc -= interval;
          this.spawnParticle(false, 0);
        }
      }

      for (const p of this.particles) {
        p.age += dt;
        p.r += p.speed * dt;
        p.angle += p.swirl * dt;
      }
      this.particles = this.particles.filter((p) => p.age < p.life && p.r < 104);
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 200, 200);

      const cx = 100;
      const cy = 100;

      // Soft pulsing ambient glow ring right around the circular button
      if (this.unread) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.0022);
        const outerR = 78 + pulse * 10;
        const grad = ctx.createRadialGradient(cx, cy, 44, cx, cy, outerR);
        grad.addColorStop(0, `rgba(247, 198, 126, ${0.32 + pulse * 0.12})`);
        grad.addColorStop(0.55, `rgba(244, 166, 132, ${0.14 + pulse * 0.08})`);
        grad.addColorStop(1, 'rgba(244, 166, 132, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Radiating warm particles
      for (const p of this.particles) {
        const t = p.age / p.life;
        // Smooth bell opacity: gentle fade-in (0..0.22), serene drift, soft dissolve (0.45..1.0)
        const alpha =
          t < 0.22
            ? t / 0.22
            : Math.pow(1 - (t - 0.22) / 0.78, 1.5);
        const px = cx + Math.cos(p.angle) * p.r;
        const py = cy + Math.sin(p.angle) * p.r;
        const radius = p.size * (1 - t * 0.35);

        ctx.save();
        if (p.isStar) {
          // Tiny delicate 4-point warm stardust twinkle
          ctx.fillStyle = `rgba(${p.color}, ${alpha * 0.92})`;
          ctx.beginPath();
          ctx.moveTo(px, py - radius * 1.4);
          ctx.quadraticCurveTo(px, py, px + radius * 1.4, py);
          ctx.quadraticCurveTo(px, py, px, py + radius * 1.4);
          ctx.quadraticCurveTo(px, py, px - radius * 1.4, py);
          ctx.quadraticCurveTo(px, py, px, py - radius * 1.4);
          ctx.fill();
        } else {
          // Soft glowing warm light orb
          const glowR = radius * 2.6;
          const g = ctx.createRadialGradient(px, py, 0, px, py, glowR);
          g.addColorStop(0, `rgba(255, 250, 236, ${alpha * 0.95})`);
          g.addColorStop(0.45, `rgba(${p.color}, ${alpha * 0.78})`);
          g.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  window.createAuraParticleRenderer = (canvas) => new AuraParticleRenderer(canvas);

  // =========================================================================
  // Theme: rainbow (Upper Sky Rainbow + Lower Shimmering Lake Reflection)
  // Translucent colorful watercolor at rest -> Vivid solid + gentle lake ripples on unread
  // =========================================================================

  const RAINBOW_CIRCLES = [
    '#f16b6b', // coral red
    '#f6a250', // warm tangerine
    '#f6d458', // buttercup yellow
    '#6cc48c', // meadow green
    '#68aef0', // clear sky blue
    '#a585ea', // soft lavender
  ];

  class RainbowRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 140x140 logical px rendered at 62x62 / 56x56 CSS px (fills the round button as a miniature landscape orb)
      this.canvas.width = 140;
      this.canvas.height = 140;

      this.active = false;
      this.unread = false;
      this.solidProgress = 0; // 0 = translucent pastel, 1 = vivid solid
      this.wavePhase = 0;
      this.flashUntil = 0;
      this.flashStart = 0;
      this.rafId = null;
      this.lastFrameTs = 0;
    }

    setState({ active, unread }) {
      const wasActive = this.active;
      this.active = Boolean(active);
      this.unread = Boolean(unread);

      if (this.active) {
        if (!wasActive) {
          this.solidProgress = this.unread ? 1 : 0;
          this.draw(performance.now());
          if (this.unread) this.ensureAnimating();
        } else {
          this.ensureAnimating();
        }
      } else {
        this.stopLoop();
      }
    }

    triggerBloom() {
      if (!this.active) return;
      const now = performance.now();
      this.flashStart = now;
      this.flashUntil = now + 720;
      this.ensureAnimating();
    }

    ensureAnimating() {
      if (this.rafId) return;
      this.lastFrameTs = performance.now();
      const loop = (now) => {
        if (!this.active) {
          this.rafId = null;
          return;
        }
        const dt = Math.min(0.05, (now - this.lastFrameTs) / 1000);
        this.lastFrameTs = now;

        const isFlashing = now < this.flashUntil;
        const target = this.unread || isFlashing ? 1 : 0;
        const speed = target > this.solidProgress ? 4.8 : 3.0;
        this.solidProgress += (target - this.solidProgress) * Math.min(1, dt * speed);
        if (Math.abs(target - this.solidProgress) < 0.005) {
          this.solidProgress = target;
        }

        if (this.unread || isFlashing || this.solidProgress > 0.02) {
          this.wavePhase += dt * 2.4;
        }

        this.draw(now);

        if (this.unread || isFlashing || Math.abs(target - this.solidProgress) >= 0.005) {
          this.rafId = requestAnimationFrame(loop);
        } else {
          this.rafId = null;
        }
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    clearQueue() {
      this.queue = [];
      this.clip = null;
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 140, 140);

      const p = clamp01(this.solidProgress);
      let popScale = 1;
      if (now < this.flashUntil) {
        const ft = clamp01((now - this.flashStart) / 720);
        popScale = 1 + Math.sin(ft * Math.PI) * 0.055;
      }

      const cx = 70;
      const cy = 70;
      const outerR = 64;
      const horizonY = 4; // relative to center (slightly below geometric center so upper rainbow feels generous)
      const rbOuter = 49;
      const bandW = 5.2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(popScale, popScale);

      // Clip entire landscape scene inside the circular button
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.clip();

      // ---- 1. Upper Half: Soft Sky Backdrop ----
      const skyGrad = ctx.createLinearGradient(0, -outerR, 0, horizonY);
      skyGrad.addColorStop(0, p > 0.5 ? '#eef6fc' : '#f7f9fb');
      skyGrad.addColorStop(1, '#fffaf2');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-outerR, -outerR, outerR * 2, outerR + horizonY);

      // ---- 2. Lower Half: Calm Lake Water Backdrop ----
      const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, outerR);
      lakeGrad.addColorStop(0, `rgba(210, 232, 247, ${(0.42 + p * 0.36).toFixed(3)})`);
      lakeGrad.addColorStop(0.55, `rgba(182, 214, 238, ${(0.46 + p * 0.38).toFixed(3)})`);
      lakeGrad.addColorStop(1, `rgba(156, 196, 226, ${(0.5 + p * 0.4).toFixed(3)})`);
      ctx.fillStyle = '#f6f8fa';
      ctx.fillRect(-outerR, horizonY, outerR * 2, outerR - horizonY);
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(-outerR, horizonY, outerR * 2, outerR - horizonY);

      // ---- 3. Upper Half: Crisp Semicircular Rainbow (translucent 0.36 -> solid 1.0) ----
      ctx.save();
      ctx.beginPath();
      ctx.rect(-outerR, -outerR, outerR * 2, outerR + horizonY);
      ctx.clip();

      ctx.globalAlpha = 0.36 + p * 0.64;
      ctx.lineCap = 'butt';
      for (let i = 0; i < RAINBOW_CIRCLES.length; i++) {
        const r = rbOuter - i * bandW;
        ctx.beginPath();
        ctx.arc(0, horizonY, r, Math.PI, 0, false);
        ctx.strokeStyle = RAINBOW_CIRCLES[i];
        ctx.lineWidth = bandW + 0.6;
        ctx.stroke();
      }
      ctx.restore();

      // ---- 4. Lower Half: Mirrored Lake Reflection Rainbow with Horizontal Water Ripples ----
      ctx.save();
      ctx.beginPath();
      ctx.rect(-outerR, horizonY, outerR * 2, outerR - horizonY);
      ctx.clip();

      const stripH = 3.6;
      const stripCount = 15;
      for (let s = 0; s < stripCount; s++) {
        const sy = horizonY + s * stripH;
        const depthT = s / stripCount;
        // Gentle horizontal ripple distortion increasing with water depth
        const rippleAmp = (0.9 + depthT * 2.4) * (0.55 + p * 0.45);
        const dx = Math.sin(s * 0.9 + this.wavePhase) * rippleAmp;
        // Softer watery reflection opacity fading slightly with depth
        const baseAlpha = (0.30 + p * 0.56) * (1 - depthT * 0.42);

        ctx.save();
        ctx.beginPath();
        ctx.rect(-outerR, sy, outerR * 2, stripH + 0.4);
        ctx.clip();
        ctx.translate(dx, 0);
        ctx.globalAlpha = baseAlpha;
        // Vertically compress reflection slightly (0.86) for natural lake perspective
        ctx.translate(0, horizonY);
        ctx.scale(1, 0.88);
        ctx.translate(0, -horizonY);

        for (let i = 0; i < RAINBOW_CIRCLES.length; i++) {
          const r = rbOuter - i * bandW;
          ctx.beginPath();
          ctx.arc(0, horizonY, r, 0, Math.PI, false);
          ctx.strokeStyle = RAINBOW_CIRCLES[i];
          ctx.lineWidth = bandW + 0.6;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Soft translucent lake surface mist veil over the reflection
      const veilGrad = ctx.createLinearGradient(0, horizonY, 0, outerR);
      veilGrad.addColorStop(0, 'rgba(232, 245, 255, 0.24)');
      veilGrad.addColorStop(1, 'rgba(186, 218, 242, 0.28)');
      ctx.fillStyle = veilGrad;
      ctx.fillRect(-outerR, horizonY, outerR * 2, outerR - horizonY);

      // Delicate shimmering horizontal water glints
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.42 + p * 0.34).toFixed(3)})`;
      ctx.lineCap = 'round';
      const glints = [
        { y: horizonY + 6, w: 30, shift: 1.0 },
        { y: horizonY + 14, w: 22, shift: -1.4 },
        { y: horizonY + 23, w: 26, shift: 0.8 },
        { y: horizonY + 33, w: 16, shift: -0.9 },
        { y: horizonY + 42, w: 12, shift: 1.2 },
      ];
      for (let g = 0; g < glints.length; g++) {
        const gl = glints[g];
        const gx = Math.sin(this.wavePhase * 0.85 + g * 1.7) * 5 * gl.shift;
        ctx.lineWidth = g < 2 ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(gx - gl.w / 2, gl.y);
        ctx.lineTo(gx + gl.w / 2, gl.y);
        ctx.stroke();
      }
      ctx.restore();

      // ---- 5. Crisp Sunlit Water Horizon Line ----
      ctx.beginPath();
      ctx.moveTo(-outerR, horizonY);
      ctx.lineTo(outerR, horizonY);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.68 + p * 0.28).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Subtle glass-globe top-left highlight
      const gloss = ctx.createRadialGradient(-22, -26, 4, 0, 0, outerR * 1.05);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
      gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
      gloss.addColorStop(1, 'rgba(30, 42, 54, 0.06)');
      ctx.fillStyle = gloss;
      ctx.fillRect(-outerR, -outerR, outerR * 2, outerR * 2);

      ctx.restore(); // end circular clip

      // Crisp delicate outer rim
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = p > 0.5
        ? 'rgba(255, 255, 255, 0.78)'
        : 'rgba(56, 53, 48, 0.1)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
    }
  }

  window.createRainbowRenderer = (canvas) => new RainbowRenderer(canvas);

  // =========================================================================
  // Theme: heart (Charging Heart: grows & darkens per click -> trembles -> bursts
  // into many mini red hearts -> most fade -> one glides back to center as small light-red heart)
  // Strictly non-interruptible while animating!
  // =========================================================================

  const HEART_LEVEL_KEY = 'jkcp_heart_charge_level';

  // Charge levels 0..4 (level 5 triggers the full tremble -> burst -> return loop back to 0)
  const HEART_STAGES = [
    { size: 13.5, rgb: [247, 194, 199] }, // 0: small pale-blush light red
    { size: 20.5, rgb: [244, 158, 167] }, // 1: growing soft rose
    { size: 28.5, rgb: [239, 121, 134] }, // 2: warm coral-rose
    { size: 37.5, rgb: [232, 84, 102] },  // 3: rich crimson-pink
    { size: 46.5, rgb: [222, 52, 74] },   // 4: nearly fills the button, deep vivid red
  ];
  const HEART_OVERCHARGE_RGB = [212, 34, 58];

  function lerpRgbArr(a, b, t) {
    const k = clamp01(t);
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function drawHeartShape(ctx, cx, cy, size, color, alpha = 1, rot = 0, gloss = true) {
    if (size <= 0.4 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Classic plump balanced heart centered around (0, 0), total width ≈ size*2, height ≈ size*1.85
    const s = size / 24;
    ctx.beginPath();
    ctx.moveTo(0, 18 * s);
    ctx.bezierCurveTo(-26 * s, 2 * s, -28 * s, -22 * s, -12 * s, -22 * s);
    ctx.bezierCurveTo(-3 * s, -22 * s, 0, -14 * s, 0, -10 * s);
    ctx.bezierCurveTo(0, -14 * s, 3 * s, -22 * s, 12 * s, -22 * s);
    ctx.bezierCurveTo(28 * s, -22 * s, 26 * s, 2 * s, 0, 18 * s);
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();

    if (gloss && size >= 11) {
      ctx.beginPath();
      ctx.ellipse(-9 * s, -11 * s, 4.6 * s, 2.7 * s, -0.55, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.fill();
    }
    ctx.restore();
  }

  class HeartChargeRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 168x168 logical px rendered at 92x92 (browser) / 84x84 (native) so bursting hearts fly outside button rim
      this.canvas.width = 168;
      this.canvas.height = 168;

      this.active = false;
      this.level = this.loadLevel();
      this.isAnimating = false;
      this.rafId = null;

      // Step grow animation state
      this.stepAnim = null;
      // Burst climax animation state
      this.burstAnim = null;
    }

    loadLevel() {
      try {
        const n = Number(localStorage.getItem(HEART_LEVEL_KEY));
        if (Number.isInteger(n) && n >= 0 && n < HEART_STAGES.length) return n;
      } catch {
        // ignore
      }
      return 0;
    }

    saveLevel() {
      try {
        localStorage.setItem(HEART_LEVEL_KEY, String(this.level));
      } catch {
        // ignore
      }
    }

    setState({ active }) {
      this.active = Boolean(active);
      if (this.active) {
        if (!this.isAnimating) {
          this.drawResting();
        }
      } else {
        this.stopLoop();
      }
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.isAnimating = false;
      this.stepAnim = null;
      this.burstAnim = null;
      if (this.guestKeepLevel != null) {
        this.level = this.guestKeepLevel;
        this.guestKeepLevel = null;
      }
    }

    // Partner relay: play the FULL climax (quick charge-up -> tremble -> burst -> one heart returns)
    // without touching the receiver's own saved charge level.
    triggerGuestBurst() {
      if (!this.active || this.isAnimating) return;
      this.guestKeepLevel = this.level;
      this.isAnimating = true;

      const from = HEART_STAGES[0];
      const to = HEART_STAGES[HEART_STAGES.length - 1];
      const start = performance.now();
      const duration = 720;

      const tick = (now) => {
        if (!this.active) {
          this.stopLoop();
          return;
        }
        const t = (now - start) / duration;
        if (t >= 1) {
          this.rafId = null;
          this.level = 0;
          this.startBurstAnimation(() => {
            if (this.guestKeepLevel != null) {
              this.level = this.guestKeepLevel;
              this.guestKeepLevel = null;
            }
            this.drawResting();
          });
          return;
        }
        const e = easeInOutQuad(Math.max(0, t));
        const size = from.size + (to.size - from.size) * e;
        const color = lerpRgbArr(from.rgb, to.rgb, e);
        const ctx = this.ctx;
        ctx.clearRect(0, 0, 168, 168);
        drawHeartShape(ctx, 84, 84, Math.max(4, size), color, 1, 0, true);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    // Strictly ignored if any animation (step grow or climax burst) is currently running
    triggerCharge() {
      if (!this.active || this.isAnimating) return;

      if (this.level < HEART_STAGES.length - 1) {
        const fromIdx = this.level;
        const toIdx = this.level + 1;
        this.level = toIdx;
        this.saveLevel();
        this.startStepAnimation(fromIdx, toIdx);
      } else {
        // Reached max charge -> shake, swell, burst into mini hearts, one glides back to level 0!
        this.level = 0;
        this.saveLevel();
        this.startBurstAnimation();
      }
    }

    startStepAnimation(fromIdx, toIdx) {
      this.isAnimating = true;
      this.stepAnim = {
        start: performance.now(),
        duration: 260,
        from: HEART_STAGES[fromIdx],
        to: HEART_STAGES[toIdx],
      };

      const tick = (now) => {
        if (!this.active || !this.stepAnim) {
          this.stopLoop();
          return;
        }
        const t = (now - this.stepAnim.start) / this.stepAnim.duration;
        if (t >= 1) {
          this.isAnimating = false;
          this.stepAnim = null;
          this.rafId = null;
          this.drawResting();
          return;
        }
        const pop = easeOutBack(t);
        const size = this.stepAnim.from.size + (this.stepAnim.to.size - this.stepAnim.from.size) * pop;
        const color = lerpRgbArr(this.stepAnim.from.rgb, this.stepAnim.to.rgb, t);

        const ctx = this.ctx;
        ctx.clearRect(0, 0, 168, 168);
        drawHeartShape(ctx, 84, 84, Math.max(4, size), color, 1, 0, true);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    startBurstAnimation(onDone) {
      this.isAnimating = true;

      // Pre-generate 20 mini hearts bursting radially + 1 chosen survivor heart that glides back to center!
      const minis = [];
      const count = 20;
      const survivorIdx = 0;
      const palette = [
        [224, 52, 74],
        [236, 86, 104],
        [242, 118, 132],
        [214, 38, 62],
        [246, 150, 160],
      ];

      for (let i = 0; i < count; i++) {
        const isSurvivor = i === survivorIdx;
        const angle = isSurvivor
          ? -Math.PI * 0.35 + (Math.random() - 0.5) * 0.4
          : (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const dist = isSurvivor ? 38 : 34 + Math.random() * 40;
        const size = isSurvivor ? 12.5 : 6.2 + Math.random() * 6.8;
        const rgb = isSurvivor ? [226, 62, 82] : palette[i % palette.length];
        minis.push({
          isSurvivor,
          angle,
          dist,
          size,
          rgb,
          spin: (Math.random() - 0.5) * 1.6,
          fadeDelay: Math.random() * 0.14,
        });
      }

      this.burstAnim = {
        start: performance.now(),
        duration: 1850,
        minis,
      };

      const tick = (now) => {
        if (!this.active || !this.burstAnim) {
          this.stopLoop();
          return;
        }
        const t = (now - this.burstAnim.start) / this.burstAnim.duration;
        if (t >= 1) {
          this.isAnimating = false;
          this.burstAnim = null;
          this.rafId = null;
          if (typeof onDone === 'function') {
            onDone();
          } else {
            this.drawResting();
          }
          return;
        }
        this.drawBurstFrame(t, this.burstAnim.minis);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    drawBurstFrame(t, minis) {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);

      const cx = 84;
      const cy = 84;
      const maxStage = HEART_STAGES[HEART_STAGES.length - 1];
      const baseStage = HEART_STAGES[0];

      // Phase 1 (0.00 -> 0.30): Swell to full button limit & tremble vigorously
      if (t < 0.30) {
        const p = t / 0.30;
        const size = maxStage.size + p * 7.5;
        const shakeAmp = 2.0 + p * 3.8;
        const sx = Math.sin(p * Math.PI * 13) * shakeAmp;
        const sy = Math.cos(p * Math.PI * 10) * (shakeAmp * 0.65);
        const rot = Math.sin(p * Math.PI * 11) * 0.08 * p;
        const col = lerpRgbArr(maxStage.rgb, HEART_OVERCHARGE_RGB, p);

        // Subtle pressure glow behind trembling heart
        ctx.save();
        const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 58);
        g.addColorStop(0, `rgba(226, 52, 74, ${(0.18 + p * 0.16).toFixed(3)})`);
        g.addColorStop(1, 'rgba(226, 52, 74, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawHeartShape(ctx, cx + sx, cy + sy, size, col, 1, rot, true);
        return;
      }

      // Phase 2 (0.30 -> 0.37): Final swell & pop flash
      if (t < 0.37) {
        const p = (t - 0.30) / 0.07;
        const size = 54 + p * 10;
        const alpha = 1 - p * 0.85;
        const col = lerpRgbArr(HEART_OVERCHARGE_RGB, [255, 160, 170], p * 0.45);
        drawHeartShape(ctx, cx, cy, size, col, alpha, 0, true);
      }

      // Shockwave ring right after pop (0.34 -> 0.56)
      if (t >= 0.34 && t <= 0.56) {
        const rp = (t - 0.34) / 0.22;
        const r = 34 + easeOutCubic(rp) * 44;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(232, 84, 102, ${((1 - rp) * 0.42).toFixed(3)})`;
        ctx.lineWidth = 2.6 * (1 - rp * 0.6);
        ctx.stroke();
        ctx.restore();
      }

      // Phase 3 & 4 (0.34 -> 1.00): 20 little hearts explode outward -> most fade -> 1 survivor returns to center!
      const bp = clamp01((t - 0.34) / 0.66);
      const burstOut = easeOutCubic(clamp01(bp / 0.44));

      for (const h of minis) {
        if (!h.isSurvivor) {
          const outX = cx + Math.cos(h.angle) * h.dist * burstOut;
          const outY = cy + Math.sin(h.angle) * h.dist * burstOut + bp * 6;
          // Fade out smoothly between bp = 0.22..0.78
          const fadeStart = 0.22 + h.fadeDelay;
          const fadeT = clamp01((bp - fadeStart) / 0.48);
          const alpha = bp < 0.08 ? bp / 0.08 : Math.pow(1 - fadeT, 1.5);
          const size = h.size * (0.75 + burstOut * 0.35) * (1 - fadeT * 0.3);
          const color = `rgb(${h.rgb[0]}, ${h.rgb[1]}, ${h.rgb[2]})`;
          drawHeartShape(ctx, outX, outY, size, color, alpha, h.spin * burstOut, false);
        }
      }

      // Draw the ONE returning survivor heart on top so it glides gracefully back to center & softens to pale pink!
      const surv = minis[0];
      const peakX = cx + Math.cos(surv.angle) * surv.dist;
      const peakY = cy + Math.sin(surv.angle) * surv.dist;

      if (bp < 0.46) {
        // Flies out to its hover peak with the others
        const p1 = easeOutCubic(bp / 0.46);
        const sx = cx + (peakX - cx) * p1;
        const sy = cy + (peakY - cy) * p1;
        const sz = surv.size * (0.8 + p1 * 0.3);
        const col = `rgb(${surv.rgb[0]}, ${surv.rgb[1]}, ${surv.rgb[2]})`;
        drawHeartShape(ctx, sx, sy, sz, col, clamp01(bp / 0.08), surv.spin * 0.4 * p1, true);
      } else {
        // Gracefully glides back to (cx, cy), shifting color back to original pale light-red & level-0 size
        const p2 = easeInOutQuad((bp - 0.46) / 0.54);
        // Gentle curved arc on the way back
        const ctrlX = (peakX + cx) / 2 - 10;
        const ctrlY = (peakY + cy) / 2 - 10;
        const inv = 1 - p2;
        const sx = inv * inv * peakX + 2 * inv * p2 * ctrlX + p2 * p2 * cx;
        const sy = inv * inv * peakY + 2 * inv * p2 * ctrlY + p2 * p2 * cy;
        const sz = surv.size * 1.1 + (baseStage.size - surv.size * 1.1) * p2;
        const col = lerpRgbArr(surv.rgb, baseStage.rgb, p2);
        const rot = surv.spin * 0.4 * (1 - p2);
        drawHeartShape(ctx, sx, sy, sz, col, 1, rot, true);
      }
    }

    drawResting() {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, 168, 168);
      const st = HEART_STAGES[this.level] || HEART_STAGES[0];
      drawHeartShape(ctx, 84, 84, st.size, `rgb(${st.rgb[0]}, ${st.rgb[1]}, ${st.rgb[2]})`, 1, 0, true);
    }
  }

  window.createHeartChargeRenderer = (canvas) => new HeartChargeRenderer(canvas);

  // ============================================================
  // 400-Day Romantic Sunset Theme (400天夕阳)
  // Two silhouettes walk closer -> embrace at Day 100 -> sit from
  // behind watching sunset -> lean close & kiss -> freeze at
  // Day 400 as the glowing sunset morphs into a luminous heart.
  // ============================================================

  function lerpNum(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgbTriple(c1, c2, t) {
    const k = clamp01(t);
    return [
      Math.round(c1[0] + (c2[0] - c1[0]) * k),
      Math.round(c1[1] + (c2[1] - c1[1]) * k),
      Math.round(c1[2] + (c2[2] - c1[2]) * k),
    ];
  }

  function rgbCss(c, alpha = 1) {
    return alpha >= 0.999
      ? `rgb(${c[0]}, ${c[1]}, ${c[2]})`
      : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)})`;
  }

  // Smooth parametric morph from a circle (morph=0) to a lush plump heart (morph=1)
  function traceMorphSunHeart(ctx, cx, cy, radius, morph) {
    const steps = 64;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      // Circle starting at top (0, -1)
      const circX = sinA;
      const circY = -cosA;
      // Normalized heart curve starting at top cleft (0, -0.31)
      const heartX = Math.pow(sinA, 3) * 1.06;
      const heartY = -(13 * cosA - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.2 - 0.08;
      const px = cx + lerpNum(circX, heartX, morph) * radius;
      const py = cy + lerpNum(circY, heartY, morph) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // Standing illustrated figure for Phase 1 (walking) & Phase 2 (100-day embrace)
  function drawStandingFigure(ctx, x, feetY, opts) {
    const {
      isHer = false,
      facing = 1, // +1 right, -1 left
      stride = 0, // -1..1 walk cycle
      bob = 0,
      lean = 0,
      hugAmount = 0,
      alpha = 1,
    } = opts;
    if (alpha <= 0.01) return;

    const scale = isHer ? 0.92 : 1.02;
    const h = 44 * scale;
    const baseY = feetY - bob;

    const hairCol = isHer ? '#6c474a' : '#523d44';
    const hairRim = '#ffe4be';
    const skinCol = '#fbe0cc';
    const topCol = isHer ? '#fff3f1' : '#6f8bb8';
    const topStroke = isHer ? '#e0a4ac' : '#4f6894';
    const legCol = isHer ? '#e6c5b8' : '#536482';

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, baseY);
    ctx.rotate(lean);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft sunlit shadow under feet
    ctx.fillStyle = 'rgba(138, 86, 104, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 6.5 * scale, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (natural walking stride, standing close when hugging)
    const step = stride * 4.8 * (1 - hugAmount);
    ctx.strokeStyle = legCol;
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.moveTo(-1.5 * scale, -14.5 * scale);
    ctx.lineTo(-1.8 * scale - step, 0);
    ctx.moveTo(1.5 * scale, -14.5 * scale);
    ctx.lineTo(1.8 * scale + step, 0);
    ctx.stroke();

    // Torso: creamy blush dress for her, soft denim-blue sweater for him
    ctx.fillStyle = topCol;
    ctx.strokeStyle = topStroke;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (isHer) {
      ctx.moveTo(-4.4 * scale, -29 * scale);
      ctx.quadraticCurveTo(-6.6 * scale, -18 * scale, -7.8 * scale, -8.5 * scale);
      ctx.quadraticCurveTo(0, -6.5 * scale, 7.8 * scale, -8.5 * scale);
      ctx.quadraticCurveTo(6.6 * scale, -18 * scale, 4.4 * scale, -29 * scale);
      ctx.closePath();
    } else {
      ctx.moveTo(-5.2 * scale, -30.5 * scale);
      ctx.lineTo(-4.2 * scale, -13.5 * scale);
      ctx.lineTo(4.2 * scale, -13.5 * scale);
      ctx.lineTo(5.2 * scale, -30.5 * scale);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Arms: relaxed swing while walking, wrapping warmly forward when hugging
    ctx.strokeStyle = isHer ? '#f8dcd8' : '#637ea9';
    ctx.lineWidth = 2.8 * scale;
    const armReach = hugAmount * 8.2 * facing;
    const armLift = hugAmount * 4.4;
    ctx.beginPath();
    ctx.moveTo(facing * 2.4 * scale, -26.5 * scale);
    ctx.quadraticCurveTo(
      facing * 5.2 * scale + armReach * 0.55,
      -21 * scale - armLift * 0.3,
      facing * 3.2 * scale + armReach + stride * 2.6 * (1 - hugAmount),
      -17.5 * scale - armLift
    );
    ctx.stroke();

    // Head: warm peach skin face profile + rich chestnut hair
    const headX = hugAmount * facing * 1.2;
    const headY = -h + 6.2 * scale;
    const headR = 5.8 * scale;

    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.arc(headX, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    // Hair cap + flowing back hair for her
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(headX - facing * 0.9 * scale, headY - 0.6 * scale, headR * 0.98, Math.PI * 0.65, Math.PI * 2.35);
    ctx.fill();

    if (isHer) {
      ctx.beginPath();
      ctx.moveTo(headX - facing * 2.6 * scale, headY - 2.4 * scale);
      ctx.quadraticCurveTo(
        headX - facing * 10.2 * scale,
        headY + 1.4 * scale,
        headX - facing * 8.8 * scale,
        headY + 11.2 * scale
      );
      ctx.quadraticCurveTo(
        headX - facing * 4.4 * scale,
        headY + 8.0 * scale,
        headX - facing * 1.8 * scale,
        headY + 3.4 * scale
      );
      ctx.closePath();
      ctx.fill();

      // Tiny coral hair ribbon accent
      ctx.fillStyle = '#ff8da1';
      ctx.beginPath();
      ctx.arc(headX - facing * 5.0 * scale, headY - 0.6 * scale, 1.7 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden sunlit highlight on top of head
    ctx.strokeStyle = hairRim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(headX, headY, headR + 0.3, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();

    ctx.restore();
  }

  // Seated back-view illustrated couple watching sunset (背影视角) — bright, crisp, romantic!
  function drawSeatedCoupleBackView(ctx, opts) {
    const {
      alpha = 1,
      settleOffsetY = 0, // slides gently into frame on sit-down
      leanTogether = 0,  // 0..1 leaning shoulder-to-shoulder (依偎)
      kissAmount = 0,    // 0..1 turning inward for tender kiss (轻吻)
      rimGlow = 0.75,
      breezePhase = 0,
    } = opts;
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(0, settleOffsetY);

    const rimCol = `rgba(255, 245, 220, ${(rimGlow * 0.88).toFixed(3)})`;
    const skinCol = '#fbdcc6';

    // ---- Him (left seated back-view: soft denim-blue sweater + warm espresso hair) ----
    const himX = 78.5 + leanTogether * 2.2 + kissAmount * 3.0;
    const himShoulderY = 143;
    const himHeadX = himX + leanTogether * 2.6 + kissAmount * 4.5;
    const himHeadY = 122.5 + leanTogether * 0.6 + kissAmount * 0.8;
    const himHeadR = 11.2;

    // ---- Her (right seated back-view: creamy blush cardigan + flowing chestnut hair + rose ribbon) ----
    const herX = 107.5 - leanTogether * 2.4 - kissAmount * 3.0;
    const herShoulderY = 146;
    const herHeadX = herX - leanTogether * 5.6 - kissAmount * 4.6;
    const herHeadY = 126.5 + leanTogether * 1.4 - kissAmount * 1.2;
    const herHeadR = 10.3;

    // 1. His seated back & shoulders (soft sunlit denim-periwinkle sweater)
    const himGrad = ctx.createLinearGradient(himX - 18, himShoulderY - 8, himX + 16, 184);
    himGrad.addColorStop(0, '#8ba6d0');
    himGrad.addColorStop(0.45, '#6882b0');
    himGrad.addColorStop(1, '#4f6591');
    ctx.fillStyle = himGrad;
    ctx.beginPath();
    ctx.moveTo(himX - 19, 186);
    ctx.quadraticCurveTo(himX - 19.5, himShoulderY + 4, himX - 12, himShoulderY - 3.5);
    ctx.quadraticCurveTo(himX, himShoulderY - 8, himX + 12.8, himShoulderY - 3);
    ctx.quadraticCurveTo(himX + 17.5, himShoulderY + 6, himX + 16.5, 186);
    ctx.closePath();
    ctx.fill();

    // Subtle sweater collar & shoulder rim highlight
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(himX - 14.5, himShoulderY + 1);
    ctx.quadraticCurveTo(himX - 0.5, himShoulderY - 7.8, himX + 12.2, himShoulderY - 2.6);
    ctx.stroke();

    // 2. Her seated back & shoulders (luminous creamy blush cardigan)
    const herGrad = ctx.createLinearGradient(herX - 14, herShoulderY - 6, herX + 16, 184);
    herGrad.addColorStop(0, '#fff7f5');
    herGrad.addColorStop(0.55, '#f9dce0');
    herGrad.addColorStop(1, '#e6bac4');
    ctx.fillStyle = herGrad;
    ctx.beginPath();
    ctx.moveTo(herX - 15, 186);
    ctx.quadraticCurveTo(herX - 15.5, herShoulderY + 3, herX - 10.8, herShoulderY - 3.2);
    ctx.quadraticCurveTo(herX, herShoulderY - 7.2, herX + 11.4, herShoulderY - 2.5);
    ctx.quadraticCurveTo(herX + 17, herShoulderY + 6, herX + 16.5, 186);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(214, 152, 166, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(herX - 9.2, herShoulderY - 3);
    ctx.quadraticCurveTo(herX + 1, herShoulderY - 7.0, herX + 13, herShoulderY - 0.5);
    ctx.stroke();

    // 3. His neck & head (warm espresso-chestnut hair + soft warm skin neck + golden halo rim)
    ctx.save();
    ctx.translate(himHeadX, himHeadY);
    ctx.rotate(leanTogether * 0.12 + kissAmount * 0.18);

    // Neck
    ctx.fillStyle = skinCol;
    ctx.fillRect(-3.8, himHeadR * 0.55, 7.6, 11);

    // Subtle side cheek hint when turning inward to kiss
    if (kissAmount > 0.15) {
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.arc(himHeadR * 0.48, 1.5, himHeadR * 0.62, -Math.PI * 0.4, Math.PI * 0.55);
      ctx.fill();
    }

    // Back-of-head hair gradient (lit golden at top, warm chestnut below)
    const himHairGrad = ctx.createLinearGradient(0, -himHeadR, 0, himHeadR);
    himHairGrad.addColorStop(0, '#785a5e');
    himHairGrad.addColorStop(0.55, '#553d44');
    himHairGrad.addColorStop(1, '#412e36');
    ctx.fillStyle = himHairGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, himHeadR, himHeadR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp sunlit rim arc on top of his head
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, himHeadR + 0.2, -Math.PI * 0.84, -Math.PI * 0.16);
    ctx.stroke();
    ctx.restore();

    // 4. Her neck, flowing chestnut hair & delicate rose hair ribbon (back-view)
    ctx.save();
    ctx.translate(herHeadX, herHeadY);
    ctx.rotate(-leanTogether * 0.26 - kissAmount * 0.2);

    const sway = Math.sin(breezePhase) * 1.4;

    // Subtle side cheek hint when turning inward to kiss
    if (kissAmount > 0.15) {
      ctx.fillStyle = skinCol;
      ctx.beginPath();
      ctx.arc(-herHeadR * 0.46, 1.5, herHeadR * 0.58, Math.PI * 0.45, Math.PI * 1.4);
      ctx.fill();
    }

    const herHairGrad = ctx.createLinearGradient(0, -herHeadR, 0, 24);
    herHairGrad.addColorStop(0, '#8d6162');
    herHairGrad.addColorStop(0.45, '#6d474c');
    herHairGrad.addColorStop(1, '#54353c');
    ctx.fillStyle = herHairGrad;

    // Long romantic hair cascade catching breeze
    ctx.beginPath();
    ctx.moveTo(-herHeadR * 0.94, -1);
    ctx.quadraticCurveTo(-herHeadR * 1.08, 11.5, -herHeadR * 0.65 + sway * 0.4, 22.5);
    ctx.quadraticCurveTo(1.5 + sway, 26.5, herHeadR * 0.98 + sway, 21.5);
    ctx.quadraticCurveTo(herHeadR * 1.28 + sway * 0.6, 10.5, herHeadR * 0.94, -1);
    ctx.closePath();
    ctx.fill();

    // Head crown
    ctx.beginPath();
    ctx.ellipse(0, 0, herHeadR, herHeadR * 1.02, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft glossy hair sheen arc
    ctx.strokeStyle = 'rgba(255, 222, 194, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 1.5, herHeadR * 0.62, -Math.PI * 0.72, -Math.PI * 0.25);
    ctx.stroke();

    // Cute rose-pink ribbon bow on the back of her hair (makes back-view unmistakably charming!)
    ctx.fillStyle = '#ff94a8';
    ctx.beginPath();
    ctx.ellipse(-2.8, 7.2, 3.2, 1.9, -0.25, 0, Math.PI * 2);
    ctx.ellipse(2.8, 7.2, 3.2, 1.9, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdce4';
    ctx.beginPath();
    ctx.arc(0, 7.2, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit gold rim arc on top of her head
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, herHeadR + 0.2, -Math.PI * 0.85, -Math.PI * 0.14);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  class Sunset400Renderer {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      // 186x186 logical px rendered at 62x62 / 56x56 CSS px (3x Retina crisp!)
      this.canvas.width = 186;
      this.canvas.height = 186;
      this.onDayLabel = typeof opts.onDayLabel === 'function' ? opts.onDayLabel : null;

      this.active = false;
      this.hasAutoPlayed = false;
      this.isPlaying = false;
      this.storyStart = 0;
      this.storyDuration = 11200; // 11.2s unhurried romantic story
      this.lastEmittedLabel = '';
      this.labelHoldUntil = 0;
      this.rafId = null;

      // Delicate twilight stars (soft sparkle in pastel dusk)
      this.stars = [
        { x: 48, y: 30, r: 1.5, phase: 0.4, speed: 1.7 },
        { x: 74, y: 20, r: 1.2, phase: 2.1, speed: 2.2 },
        { x: 118, y: 22, r: 1.6, phase: 1.1, speed: 1.5 },
        { x: 142, y: 34, r: 1.3, phase: 3.3, speed: 2.0 },
        { x: 34, y: 50, r: 1.1, phase: 4.2, speed: 1.9 },
        { x: 152, y: 52, r: 1.25, phase: 5.0, speed: 1.6 },
        { x: 96, y: 15, r: 1.35, phase: 0.9, speed: 2.4 },
      ];

      // Floating warm golden bokeh motes
      this.motes = [
        { baseX: 54, baseY: 108, r: 1.9, speed: 0.32, drift: 7, phase: 0.2 },
        { baseX: 78, baseY: 96, r: 1.5, speed: 0.41, drift: 6, phase: 1.7 },
        { baseX: 110, baseY: 98, r: 2.0, speed: 0.28, drift: 8, phase: 3.1 },
        { baseX: 132, baseY: 110, r: 1.6, speed: 0.36, drift: 6, phase: 4.5 },
        { baseX: 93, baseY: 114, r: 1.4, speed: 0.45, drift: 5, phase: 2.4 },
      ];
    }

    emitLabel(text) {
      if (text === this.lastEmittedLabel) return;
      this.lastEmittedLabel = text;
      if (this.onDayLabel) {
        this.onDayLabel(text);
      }
    }

    setState({ active }) {
      const next = Boolean(active);
      const becameActive = next && !this.active;
      this.active = next;
      if (this.active) {
        if (becameActive && !this.hasAutoPlayed) {
          this.hasAutoPlayed = true;
          this.triggerStory();
        } else {
          this.ensureLoop();
        }
      } else {
        this.stopLoop();
        this.emitLabel('');
      }
    }

    // Non-interruptible while playing so rapid clicks won't cut the story short
    triggerStory() {
      if (!this.active || this.isPlaying) return;
      this.isPlaying = true;
      this.storyStart = performance.now();
      this.labelHoldUntil = 0;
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
      this.isPlaying = false;
      this.labelHoldUntil = 0;
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;

      let t = 1; // 1 = serene frozen Day 400 finale
      if (this.isPlaying) {
        t = (now - this.storyStart) / this.storyDuration;
        if (t >= 1) {
          t = 1;
          this.isPlaying = false;
          this.labelHoldUntil = now + 4200; // Keep "400天 ♥" glowing gently for 4.2s
          this.emitLabel('400天 ♥');
        } else {
          this.updateStoryLabel(t);
        }
      } else if (this.labelHoldUntil > 0 && now >= this.labelHoldUntil) {
        this.labelHoldUntil = 0;
        this.emitLabel('');
      }

      const sec = now * 0.001;
      const cx = 93;
      const cy = 93;

      ctx.clearRect(0, 0, 186, 186);

      // Clip entire romantic watercolor miniature inside the circular button
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 91, 0, Math.PI * 2);
      ctx.clip();

      // ---- 1. Luminous Pastel Watercolor Sky (bright & dreamy throughout, zero dark mud!) ----
      const skyP = easeInOutQuad(clamp01(t / 0.88));
      let topCol, midCol, horCol;
      if (skyP < 0.42) {
        const k = skyP / 0.42;
        topCol = lerpRgbTriple([176, 212, 246], [238, 184, 206], k);
        midCol = lerpRgbTriple([255, 232, 206], [255, 206, 180], k);
        horCol = lerpRgbTriple([255, 248, 228], [255, 238, 198], k);
      } else {
        const k = (skyP - 0.42) / 0.58;
        topCol = lerpRgbTriple([238, 184, 206], [198, 166, 224], k);
        midCol = lerpRgbTriple([255, 206, 180], [250, 182, 194], k);
        horCol = lerpRgbTriple([255, 238, 198], [255, 226, 174], k);
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, 114);
      skyGrad.addColorStop(0, rgbCss(topCol));
      skyGrad.addColorStop(0.55, rgbCss(midCol));
      skyGrad.addColorStop(1, rgbCss(horCol));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 186, 116);

      // ---- 2. Soft Twinkling Pastel Dusk Stars ----
      const starVis = clamp01((t - 0.50) / 0.30);
      if (starVis > 0.01) {
        for (const s of this.stars) {
          const tw = 0.5 + 0.5 * Math.sin(sec * s.speed + s.phase);
          ctx.fillStyle = `rgba(255, 253, 245, ${(starVis * tw * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ---- 3. Airy Sunlit Clouds ----
      const drawCloud = (x, y, w, h, alpha) => {
        ctx.save();
        const cg = ctx.createLinearGradient(x, y - h, x, y + h);
        cg.addColorStop(0, `rgba(255, 252, 248, ${(alpha * 0.85).toFixed(3)})`);
        cg.addColorStop(1, `rgba(255, 226, 196, ${(alpha * 0.95).toFixed(3)})`);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      const drift1 = ((sec * 2.2) % 210) - 24;
      const drift2 = ((sec * 1.5 + 95) % 210) - 24;
      drawCloud(drift1, 43, 35, 5.5, 0.52);
      drawCloud(drift2, 58, 26, 4.2, 0.42);

      // ---- 4. Sunset Sun -> Glowing Coral-Gold Heart Morph (Day 400 finale!) ----
      const heartMorph = easeInOutQuad(clamp01((t - 0.78) / 0.16));
      const sunY = lerpNum(66, 73, easeInOutQuad(clamp01(t / 0.78))) - heartMorph * 2;
      const breathe = 1 + Math.sin(sec * 2.1) * (0.025 + heartMorph * 0.022);
      const sunR = lerpNum(18.5, 23, heartMorph) * breathe;

      // Soft warm glow halo behind sun/heart
      const haloR = lerpNum(56, 70, heartMorph) * breathe;
      const haloGrad = ctx.createRadialGradient(cx, sunY, 4, cx, sunY, haloR);
      haloGrad.addColorStop(0, `rgba(255, 250, 234, ${(0.88 + heartMorph * 0.08).toFixed(3)})`);
      haloGrad.addColorStop(0.34, heartMorph > 0.2
        ? `rgba(255, 174, 178, ${(0.45 + heartMorph * 0.18).toFixed(3)})`
        : 'rgba(255, 214, 152, 0.48)');
      haloGrad.addColorStop(0.72, 'rgba(255, 186, 170, 0.14)');
      haloGrad.addColorStop(1, 'rgba(255, 186, 170, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, sunY, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Delicate sunlit rays around the 400-day heart sunset
      if (heartMorph > 0.15) {
        ctx.save();
        ctx.translate(cx, sunY);
        const rayAlpha = heartMorph * (0.28 + 0.10 * Math.sin(sec * 1.8));
        ctx.strokeStyle = `rgba(255, 248, 224, ${rayAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + sec * 0.08;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 29, Math.sin(ang) * 29);
          ctx.lineTo(Math.cos(ang) * 43, Math.sin(ang) * 43);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Luminous sun -> vibrant rose-coral-gold heart body (pops clearly against pastel sky!)
      ctx.save();
      const bodyGrad = ctx.createRadialGradient(cx, sunY - 4, 2, cx, sunY + 5, sunR * 1.25);
      if (heartMorph > 0.3) {
        bodyGrad.addColorStop(0, '#fffaf0');
        bodyGrad.addColorStop(0.45, '#ffb7a8');
        bodyGrad.addColorStop(1, '#f46d86');
      } else {
        bodyGrad.addColorStop(0, '#fffdf5');
        bodyGrad.addColorStop(0.55, '#ffe09e');
        bodyGrad.addColorStop(1, '#ffaa72');
      }
      ctx.shadowColor = heartMorph > 0.3
        ? 'rgba(244, 109, 134, 0.55)'
        : 'rgba(255, 186, 118, 0.55)';
      ctx.shadowBlur = 12;
      traceMorphSunHeart(ctx, cx, sunY, sunR, heartMorph);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.restore();

      // ---- 5. Bright Shimmering Peach-Rose Lake Horizon (y = 104..148) ----
      const waterGrad = ctx.createLinearGradient(0, 104, 0, 148);
      waterGrad.addColorStop(0, rgbCss(lerpRgbTriple(horCol, [255, 206, 174], 0.35)));
      waterGrad.addColorStop(0.55, rgbCss(lerpRgbTriple(midCol, [236, 176, 198], 0.45)));
      waterGrad.addColorStop(1, '#d8a4be');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 104, 186, 46);

      // Gentle creamy-gold shimmering reflection ripples on water
      for (let i = 0; i < 7; i++) {
        const ry = 109 + i * 4.4;
        const rw = (28 - i * 3.0) * (0.9 + 0.14 * Math.sin(sec * 2.4 + i * 1.1));
        const rx = cx + Math.sin(sec * 1.7 + i * 1.5) * 2.6;
        const ra = (0.72 - i * 0.08) * (0.85 + 0.15 * Math.sin(sec * 3 + i));
        ctx.fillStyle = `rgba(255, 250, 232, ${ra.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(rx, ry, Math.max(4, rw), 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- 6. Soft Sunlit Pastel Meadow Hill (keeps foreground bright & gentle!) ----
      const hillY = lerpNum(136, 140, easeInOutQuad(clamp01((t - 0.38) / 0.12)));
      ctx.beginPath();
      ctx.moveTo(0, 186);
      ctx.lineTo(0, hillY + 10);
      ctx.quadraticCurveTo(cx, hillY - 12, 186, hillY + 10);
      ctx.lineTo(186, 186);
      ctx.closePath();
      const hillGrad = ctx.createLinearGradient(0, hillY - 10, 0, 186);
      hillGrad.addColorStop(0, '#dda8ba');
      hillGrad.addColorStop(0.55, '#c48ea6');
      hillGrad.addColorStop(1, '#a87490');
      ctx.fillStyle = hillGrad;
      ctx.fill();

      // Golden sunlit rim along the meadow crest
      ctx.strokeStyle = 'rgba(255, 236, 204, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, hillY + 10);
      ctx.quadraticCurveTo(cx, hillY - 12, 186, hillY + 10);
      ctx.stroke();

      // ---- 7. Act-by-Act Couple Choreography ----
      // Standing walk + Day 100 hug (t: 0.00 -> 0.47)
      if (t < 0.48) {
        const standAlpha = t < 0.39 ? 1 : 1 - easeInOutQuad((t - 0.39) / 0.09);
        const walkP = easeOutCubic(clamp01(t / 0.25));
        const hugP = easeInOutQuad(clamp01((t - 0.23) / 0.07));

        const himX = lerpNum(24, 88.5, walkP) + hugP * 1.8;
        const herX = lerpNum(162, 97.5, walkP) - hugP * 1.8;
        const strideCycle = t < 0.25 ? Math.sin(t * 58) : 0;
        const bob = t < 0.25 ? Math.abs(Math.sin(t * 58)) * 2.1 : 0;

        // Warm sunlit aura & floating blush sparkles right at Day 100 hug!
        if (hugP > 0.05) {
          const hugAura = ctx.createRadialGradient(cx, 114, 2, cx, 114, 36);
          hugAura.addColorStop(0, `rgba(255, 244, 212, ${(hugP * standAlpha * 0.78).toFixed(3)})`);
          hugAura.addColorStop(1, 'rgba(255, 192, 178, 0)');
          ctx.fillStyle = hugAura;
          ctx.beginPath();
          ctx.arc(cx, 114, 36, 0, Math.PI * 2);
          ctx.fill();

          for (let i = 0; i < 5; i++) {
            const sp = clamp01((t - 0.25 - i * 0.015) / 0.14);
            if (sp > 0 && sp < 1) {
              const sx = cx + Math.sin(i * 2.3) * 16;
              const sy = 108 - easeOutCubic(sp) * 34;
              const sa = Math.sin(sp * Math.PI) * standAlpha * 0.95;
              ctx.fillStyle = i % 2 === 0
                ? `rgba(255, 136, 158, ${sa.toFixed(3)})`
                : `rgba(255, 248, 214, ${sa.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(sx, sy, 2.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        drawStandingFigure(ctx, himX, hillY + 2, {
          isHer: false,
          facing: 1,
          stride: strideCycle,
          bob,
          lean: hugP * 0.09,
          hugAmount: hugP,
          alpha: standAlpha,
        });
        drawStandingFigure(ctx, herX, hillY + 2, {
          isHer: true,
          facing: -1,
          stride: -strideCycle,
          bob,
          lean: -hugP * 0.11,
          hugAmount: hugP,
          alpha: standAlpha,
        });
      }

      // Seated Back-View Couple (t >= 0.40 through Day 400 & Idle Freeze)
      if (t >= 0.40) {
        const sitIn = easeOutCubic(clamp01((t - 0.40) / 0.10));
        const leanIn = easeInOutQuad(clamp01((t - 0.50) / 0.10));
        let kissP = 0;
        if (t >= 0.62 && t <= 0.77) {
          if (t < 0.67) {
            kissP = easeInOutQuad((t - 0.62) / 0.05);
          } else if (t <= 0.72) {
            kissP = 1;
          } else {
            kissP = 1 - easeInOutQuad((t - 0.72) / 0.05);
          }
        }

        drawSeatedCoupleBackView(ctx, {
          alpha: sitIn,
          settleOffsetY: (1 - sitIn) * 18,
          leanTogether: lerpNum(0.08, 0.85, leanIn) * (1 - kissP * 0.35),
          kissAmount: kissP,
          rimGlow: 0.72 + heartMorph * 0.28,
          breezePhase: sec * 1.3,
        });

        // Delicate rose-coral mini-heart floating up during the kiss!
        if (t >= 0.64 && t <= 0.80) {
          const kp = (t - 0.64) / 0.16;
          const kx = cx + Math.sin(kp * Math.PI * 1.5) * 4;
          const ky = 112 - easeOutCubic(kp) * 28;
          const ka = Math.sin(kp * Math.PI) * 0.96;
          drawHeartShape(ctx, kx, ky, 8.2 + kp * 2.6, '#f46d86', ka, 0, false);
        }
      }

      // ---- 8. Romantic Floating Warm Bokeh Motes ----
      const moteVis = clamp01((t - 0.25) / 0.2);
      if (moteVis > 0.02) {
        for (const m of this.motes) {
          const cycle = (sec * m.speed + m.phase) % 1;
          const mx = m.baseX + Math.sin(cycle * Math.PI * 2 + m.phase) * m.drift;
          const my = m.baseY - cycle * 44;
          const ma = Math.sin(cycle * Math.PI) * moteVis * (0.55 + heartMorph * 0.3);
          ctx.fillStyle = `rgba(255, 250, 224, ${ma.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Delicate warm champagne glass rim
      ctx.strokeStyle = 'rgba(255, 248, 238, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    updateStoryLabel(t) {
      if (t < 0.25) {
        const day = Math.max(1, Math.min(99, Math.round(1 + (t / 0.25) * 98)));
        this.emitLabel(`第 ${day} 天`);
      } else if (t < 0.40) {
        this.emitLabel('100天 · 相恋');
      } else if (t < 0.78) {
        const p = (t - 0.40) / 0.38;
        const day = Math.max(101, Math.min(399, Math.round(101 + p * 298)));
        this.emitLabel(`第 ${day} 天`);
      } else {
        this.emitLabel('400天 ♥');
      }
    }
  }

  window.createSunset400Renderer = (canvas, opts) => new Sunset400Renderer(canvas, opts);

  // ============================================================
  // Theme 14: kunkun 🏀 (Q-Chibi Suspenders Basketball Trainee)
  // Idle: calm court stance gently holding/bouncing basketball
  // Click: crossover dribble -> 360° spin -> iconic shoulder bump
  //        (铁山靠) + spinning basketball launch + music notes & stars!
  // ============================================================
  class KunkunRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 186;
      this.canvas.height = 186;
      this.active = false;
      this.isPlaying = false;
      this.animStart = 0;
      this.animDuration = 2600;
      this.rafId = null;
      this.particles = [];
    }

    setState({ active }) {
      const next = Boolean(active);
      if (this.active === next) return;
      this.active = next;
      if (!this.active) {
        this.stopLoop();
        return;
      }
      this.ensureLoop();
    }

    triggerPlay() {
      if (!this.active) return;
      // Ignore repeated clicks while the combo animation is playing
      if (this.isPlaying) return;
      this.isPlaying = true;
      this.animStart = performance.now();
      this.particles = [
        { ang: -2.5, dist: 24, speed: 56, sym: '♪', col: '#f59e0b', phase: 0.0 },
        { ang: -1.9, dist: 28, speed: 62, sym: '★', col: '#f472b6', phase: 0.08 },
        { ang: -1.2, dist: 22, speed: 66, sym: '♫', col: '#38bdf8', phase: 0.14 },
        { ang: -0.5, dist: 26, speed: 58, sym: '✦', col: '#facc15', phase: 0.04 },
        { ang: 0.25, dist: 24, speed: 52, sym: '★', col: '#fb923c', phase: 0.12 },
      ];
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

    drawBasketball(ctx, x, y, r, spinAngle, squashX = 1, squashY = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(squashX, squashY);
      ctx.rotate(spinAngle);

      // Sphere shading
      const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.12, 0, 0, r);
      grad.addColorStop(0, '#ffbe6b');
      grad.addColorStop(0.45, '#f07b28');
      grad.addColorStop(1, '#b84812');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Basketball seams
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = '#3d2417';
      ctx.lineWidth = Math.max(1.2, r * 0.11);
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-r * 0.78, 0, r * 0.62, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.78, 0, r * 0.62, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();

      // Crisp outline & shine
      ctx.strokeStyle = '#4a2512';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawChibiTrainee(ctx, opts) {
      const {
        x, y, lean, scaleX, bobY,
        lArmAng, rArmAng, lLegAng, rLegAng,
        hairBounce, wink, smirk,
      } = opts;

      ctx.save();
      ctx.translate(x, y + bobY);
      ctx.rotate(lean);
      ctx.scale(scaleX, 1);

      // ---- Legs & White Sneakers ----
      for (const [lx, ang] of [[-9, lLegAng], [9, rLegAng]]) {
        ctx.save();
        ctx.translate(lx, 20);
        ctx.rotate(ang);
        // Dark suspender pants leg
        ctx.fillStyle = '#2d2f36';
        ctx.strokeStyle = '#1f2026';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-5.5, 0, 11, 20, 4);
        ctx.fill();
        ctx.stroke();
        // Crisp white sneaker
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(-6.5, 17, 15, 8.5, 4);
        ctx.fill();
        ctx.stroke();
        // Sneaker sole accent
        ctx.fillStyle = '#e5dfd5';
        ctx.fillRect(-5.5, 23, 13, 2);
        ctx.restore();
      }

      // ---- Back Arm (Left) ----
      ctx.save();
      ctx.translate(-15, -2);
      ctx.rotate(lArmAng);
      ctx.fillStyle = '#2d2f36';
      ctx.strokeStyle = '#1f2026';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 9, 21, 4.5);
      ctx.fill();
      ctx.stroke();
      // Hand
      ctx.fillStyle = '#ffe3cc';
      ctx.beginPath();
      ctx.arc(0, 22, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // ---- Torso (White Tee + Iconic Charcoal Suspenders Overalls!) ----
      // White inner shirt
      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = '#1f2026';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -6, 32, 30, 10);
      ctx.fill();
      ctx.stroke();

      // Dark charcoal overalls bib & shorts
      ctx.fillStyle = '#2b2d34';
      ctx.beginPath();
      ctx.roundRect(-15, 5, 30, 20, [4, 4, 9, 9]);
      ctx.fill();
      ctx.stroke();

      // Signature vertical suspender straps + silver buttons!
      ctx.fillStyle = '#2b2d34';
      ctx.fillRect(-11.5, -5.5, 4.8, 13);
      ctx.fillRect(6.7, -5.5, 4.8, 13);
      ctx.strokeStyle = '#191a1f';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-11.5, -5.5, 4.8, 13);
      ctx.strokeRect(6.7, -5.5, 4.8, 13);

      // Shiny metallic suspender buttons
      ctx.fillStyle = '#e8ecf2';
      ctx.beginPath();
      ctx.arc(-9.1, 7.5, 1.8, 0, Math.PI * 2);
      ctx.arc(9.1, 7.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // ---- Front Arm (Right) ----
      ctx.save();
      ctx.translate(15, -2);
      ctx.rotate(rArmAng);
      ctx.fillStyle = '#2d2f36';
      ctx.strokeStyle = '#1f2026';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-4.5, 0, 9, 21, 4.5);
      ctx.fill();
      ctx.stroke();
      // Hand
      ctx.fillStyle = '#ffe3cc';
      ctx.beginPath();
      ctx.arc(0, 22, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // ---- Head & Iconic Silver-Ash Middle-Part Hair (中分!) ----
      ctx.save();
      ctx.translate(0, -25);

      // Back hair silhouette
      ctx.fillStyle = '#8b92a0';
      ctx.strokeStyle = '#3c404a';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -2, 22.5, Math.PI * 0.85, Math.PI * 2.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Face
      ctx.fillStyle = '#ffe6d2';
      ctx.strokeStyle = '#4a3a32';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 1, 18.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft cheek blush
      ctx.fillStyle = 'rgba(248, 146, 152, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-10, 6.5, 3.6, 2.0, 0, 0, Math.PI * 2);
      ctx.ellipse(10, 6.5, 3.6, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#2a2523';
      ctx.strokeStyle = '#2a2523';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      // Left eye
      ctx.beginPath();
      ctx.arc(-6.8, 2.2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7.5, 1.3, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Right eye (confident wink during combo!)
      if (wink) {
        ctx.beginPath();
        ctx.moveTo(4.2, 2.2);
        ctx.quadraticCurveTo(7.2, -0.5, 10.2, 2.4);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#2a2523';
        ctx.beginPath();
        ctx.arc(6.8, 2.2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(6.1, 1.3, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Confident smirk / smile
      ctx.strokeStyle = '#6c433a';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      if (smirk) {
        ctx.moveTo(-4, 9.5);
        ctx.quadraticCurveTo(1, 13.5, 6.5, 8.8);
      } else {
        ctx.moveTo(-3.5, 9.8);
        ctx.quadraticCurveTo(0, 12.2, 3.5, 9.8);
      }
      ctx.stroke();

      // Iconic flowing Silver-Ash Middle-Part Bangs (中分刘海!)
      const hb = hairBounce;
      const hairGrad = ctx.createLinearGradient(0, -24, 0, 4);
      hairGrad.addColorStop(0, '#cfd6e2');
      hairGrad.addColorStop(0.55, '#9ea6b5');
      hairGrad.addColorStop(1, '#798190');
      ctx.fillStyle = hairGrad;
      ctx.strokeStyle = '#3c404a';
      ctx.lineWidth = 1.7;

      // Left curtain bang
      ctx.beginPath();
      ctx.moveTo(0, -18.5);
      ctx.quadraticCurveTo(-15, -21, -22, -4 + hb);
      ctx.quadraticCurveTo(-17, 6 + hb * 1.2, -13.5, 2 + hb * 0.7);
      ctx.quadraticCurveTo(-12, -9, -1, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right curtain bang
      ctx.beginPath();
      ctx.moveTo(0, -18.5);
      ctx.quadraticCurveTo(15, -21, 22, -4 - hb * 0.8);
      ctx.quadraticCurveTo(17, 6 - hb, 13.5, 2 - hb * 0.6);
      ctx.quadraticCurveTo(12, -9, 1, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center hair part shine
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-9, -12, 5, Math.PI * 1.1, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(9, -12, 5, Math.PI * 1.35, Math.PI * 1.9);
      ctx.stroke();

      ctx.restore();
      ctx.restore();
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      const sec = now / 1000;
      const cx = 93;
      const cy = 93;

      ctx.clearRect(0, 0, 186, 186);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.clip();

      // ---- 1. Warm Minimalist Indoor Basketball Court Backdrop ----
      const skyGrad = ctx.createRadialGradient(cx, 54, 14, cx, cy, 94);
      skyGrad.addColorStop(0, '#fffdf7');
      skyGrad.addColorStop(0.58, '#f8f0df');
      skyGrad.addColorStop(1, '#ebd9be');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 186, 186);

      // Court wooden floor
      const floorGrad = ctx.createLinearGradient(0, 128, 0, 186);
      floorGrad.addColorStop(0, '#e5c191');
      floorGrad.addColorStop(1, '#c9975e');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 132, 186, 56);

      // Crisp court white three-point arc
      ctx.strokeStyle = 'rgba(255, 252, 245, 0.72)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(cx, 152, 66, 18, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      // ---- 2. Compute Animation Pose ----
      let t = 0;
      if (this.isPlaying) {
        t = (now - this.animStart) / this.animDuration;
        if (t >= 1) {
          this.isPlaying = false;
          t = 0;
        }
      }

      let charX = cx - 4;
      let charY = 104;
      let lean = 0;
      let scaleX = 1;
      let bobY = Math.sin(sec * 3.0) * 1.6;
      let lArmAng = 0.25;
      let rArmAng = -0.35;
      let lLegAng = 0.06;
      let rLegAng = -0.06;
      let hairBounce = Math.sin(sec * 3.0) * 0.8;
      let wink = false;
      let smirk = false;

      // Basketball default idle bounce on right
      const idlePhase = (sec * 1.6) % 1;
      const idleBounce = Math.abs(Math.sin(idlePhase * Math.PI));
      let ballX = cx + 32;
      let ballY = 140 - idleBounce * 26;
      let ballR = 13.5;
      let ballSpin = sec * 2.5;
      let ballSqX = idleBounce < 0.08 ? 1.14 : 1;
      let ballSqY = idleBounce < 0.08 ? 0.86 : 1;
      let showImpact = 0;
      let showSpeedLines = false;

      if (this.isPlaying) {
        if (t < 0.36) {
          // PHASE 1: Rapid Crossover Dribble (极速胯下运球!)
          const p = t / 0.36;
          const cycles = p * 3; // 3 snappy crossovers
          const side = Math.cos(cycles * Math.PI * 2); // +1 right -> -1 left -> +1
          const bounce = Math.abs(Math.sin(cycles * Math.PI * 2));
          charX = cx + side * 6;
          lean = side * 0.14;
          bobY = -bounce * 6 + 4;
          lLegAng = 0.24 + side * 0.16;
          rLegAng = -0.24 + side * 0.16;
          lArmAng = side < 0 ? 0.55 - bounce * 0.35 : 0.7;
          rArmAng = side >= 0 ? -0.55 + bounce * 0.35 : -0.7;
          hairBounce = bounce * 3.5;
          smirk = true;
          ballX = cx + side * 30;
          ballY = 142 - bounce * 32;
          ballSpin = p * Math.PI * 8;
          ballSqX = bounce < 0.12 ? 1.18 : 1;
          ballSqY = bounce < 0.12 ? 0.82 : 1;
          showSpeedLines = true;
        } else if (t < 0.62) {
          // PHASE 2: Dramatic 360° Spin + Finger Ball Spin (华丽转身!)
          const p = (t - 0.36) / 0.26;
          scaleX = Math.cos(p * Math.PI * 2);
          if (Math.abs(scaleX) < 0.15) scaleX = scaleX >= 0 ? 0.15 : -0.15;
          bobY = -Math.sin(p * Math.PI) * 14;
          lArmAng = 1.45;
          rArmAng = -2.35;
          lLegAng = 0.18;
          rLegAng = -0.28;
          hairBounce = Math.sin(p * Math.PI * 3) * 4;
          wink = true;
          smirk = true;
          ballX = cx + Math.sin(p * Math.PI * 2) * 14 + 14;
          ballY = 66 + bobY - Math.sin(p * Math.PI) * 10;
          ballSpin = p * Math.PI * 12;
        } else if (t < 0.88) {
          // PHASE 3: Iconic Shoulder Bump / 铁山靠 + Spinning Ball Launch!
          const p = (t - 0.62) / 0.26;
          const bump = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5);
          const settle = p > 0.5 ? (p - 0.5) / 0.5 : 0;
          charX = cx - 8 + bump * 14 - settle * 6;
          lean = 0.34 * bump * (1 - settle * 0.35);
          bobY = 5 * bump;
          lArmAng = 0.95 * bump;
          rArmAng = -0.85 * bump;
          lLegAng = 0.38 * bump;
          rLegAng = -0.32 * bump;
          hairBounce = 4.5 * bump;
          wink = true;
          smirk = true;
          showImpact = Math.max(0, 1 - p * 1.45);
          // Basketball launches up-right in a stylish spinning arc!
          const launchP = p;
          ballX = cx + 22 + Math.sin(launchP * Math.PI) * 34;
          ballY = 82 - Math.sin(launchP * Math.PI) * 44;
          ballR = 13.5 + Math.sin(launchP * Math.PI) * 2.8;
          ballSpin = launchP * Math.PI * 14;
        } else {
          // PHASE 4: Cool Landing Catch back into idle
          const p = (t - 0.88) / 0.12;
          charX = cx - 4;
          lean = 0.12 * (1 - p);
          bobY = Math.sin(p * Math.PI) * -4;
          lArmAng = 0.25;
          rArmAng = -0.35;
          wink = p < 0.5;
          smirk = true;
          ballX = cx + 32;
          ballY = 104 + p * 22;
          ballSpin = p * Math.PI * 3;
        }
      }

      // ---- 3. Dynamic Spotlight & Speed Lines during Combo ----
      if (this.isPlaying) {
        const spot = ctx.createRadialGradient(cx, 88, 12, cx, 96, 86);
        spot.addColorStop(0, 'rgba(255, 240, 186, 0.45)');
        spot.addColorStop(1, 'rgba(255, 240, 186, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, 186, 186);
      }

      if (showSpeedLines) {
        ctx.strokeStyle = 'rgba(235, 166, 76, 0.38)';
        ctx.lineWidth = 1.6;
        for (const ly of [58, 86, 114]) {
          ctx.beginPath();
          ctx.moveTo(22, ly);
          ctx.lineTo(44, ly);
          ctx.moveTo(142, ly + 4);
          ctx.lineTo(164, ly + 4);
          ctx.stroke();
        }
      }

      // ---- 4. Impact Shockwave & Music Notes / Stars on Shoulder Bump! ----
      if (showImpact > 0.02) {
        const ringR = 24 + (1 - showImpact) * 54;
        ctx.strokeStyle = `rgba(245, 158, 11, ${(showImpact * 0.65).toFixed(3)})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(cx + 12, 92, ringR, 0, Math.PI * 2);
        ctx.stroke();

        const pT = (t - 0.62) / 0.26;
        ctx.font = '700 15px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const pt of this.particles) {
          const pp = Math.max(0, pT - pt.phase);
          if (pp <= 0) continue;
          const dist = pt.dist + pp * pt.speed;
          const px = cx + Math.cos(pt.ang) * dist;
          const py = 86 + Math.sin(pt.ang) * dist;
          const pa = Math.max(0, 1 - pp * 1.25);
          ctx.save();
          ctx.globalAlpha = pa;
          ctx.fillStyle = pt.col;
          ctx.fillText(pt.sym, px, py);
          ctx.restore();
        }
      }

      // ---- 5. Floor Shadows ----
      ctx.fillStyle = 'rgba(84, 52, 24, 0.16)';
      ctx.beginPath();
      ctx.ellipse(charX, 148, 22, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const ballShadowScale = Math.max(0.45, 1 - Math.max(0, 142 - ballY) / 110);
      ctx.fillStyle = `rgba(84, 52, 24, ${(0.20 * ballShadowScale).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(ballX, 149, 13 * ballShadowScale, 3.8 * ballShadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // ---- 6. Draw Character & Basketball ----
      this.drawChibiTrainee(ctx, {
        x: charX,
        y: charY,
        lean,
        scaleX,
        bobY,
        lArmAng,
        rArmAng,
        lLegAng,
        rLegAng,
        hairBounce,
        wink,
        smirk,
      });

      this.drawBasketball(ctx, ballX, ballY, ballR, ballSpin, ballSqX, ballSqY);

      // Subtle warm studio rim
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 89, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  window.createKunkunRenderer = (canvas) => new KunkunRenderer(canvas);

  // ============================================================
  // Theme 15: Christmas (圣诞快乐 🎄)
  // Idle: cozy twinkling snowglobe Christmas tree with drifting snow
  // Click: randomly plays one of 3 festive animations (~3.6s each):
  //   0: Santa riding reindeer sleigh, pulling gift from sack & handing it to us
  //   1: Twinkling Christmas tree & snow, Santa steps out from behind & blows a kiss
  //   2: Midnight cozy hearth & stocking, Santa tiptoes in while we sleep, tucks gift
  //      into stocking, and quietly leaves
  // ============================================================
  class ChristmasRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 186;
      this.canvas.height = 186;
      this.active = false;
      this.isPlaying = false;
      this.sceneIndex = 0;
      this.lastScene = -1;
      this.animStart = 0;
      this.animDuration = 3600;
      this.rafId = null;
      this.flakes = Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 41 + 17) % 186),
        y: ((i * 67 + 29) % 186),
        r: 1.2 + (i % 3) * 0.75,
        vy: 14 + (i % 4) * 5,
        drift: 5 + (i % 3) * 3,
        phase: i * 0.9,
      }));
    }

    setState({ active }) {
      const next = Boolean(active);
      if (this.active === next) return;
      this.active = next;
      if (!this.active) {
        this.stopLoop();
        return;
      }
      this.ensureLoop();
    }

    triggerFestive(forcedScene = -1) {
      if (!this.active) return;
      if (this.isPlaying && forcedScene < 0) return;
      if (forcedScene >= 0 && forcedScene <= 2) {
        this.sceneIndex = forcedScene;
      } else {
        const choices = [0, 1, 2].filter((idx) => idx !== this.lastScene);
        this.sceneIndex = choices[Math.floor(Math.random() * choices.length)];
      }
      this.lastScene = this.sceneIndex;
      this.isPlaying = true;
      this.animStart = performance.now();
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

    drawSnowflakes(ctx, sec, alphaScale = 1) {
      for (const f of this.flakes) {
        const y = (f.y + sec * f.vy) % 192 - 3;
        const x = f.x + Math.sin(sec * 1.4 + f.phase) * f.drift;
        ctx.fillStyle = `rgba(255, 253, 248, ${(0.72 * alphaScale).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawGiftBox(ctx, x, y, size, rot = 0, ribbonCol = '#ffd466', boxCol = '#e04848') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const h = size;
      const w = size * 1.08;
      // Box body
      ctx.fillStyle = boxCol;
      ctx.strokeStyle = '#6c1f1f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 3.2);
      ctx.fill();
      ctx.stroke();
      // Lid lip
      ctx.fillStyle = boxCol;
      ctx.beginPath();
      ctx.roundRect(-w / 2 - 1.2, -h / 2 - 2.2, w + 2.4, h * 0.32, 2.2);
      ctx.fill();
      ctx.stroke();
      // Ribbon cross
      ctx.fillStyle = ribbonCol;
      ctx.fillRect(-w * 0.13, -h / 2 - 2.2, w * 0.26, h + 2.2);
      ctx.fillRect(-w / 2, -h * 0.08, w, h * 0.22);
      // Bow loops on top
      ctx.strokeStyle = ribbonCol;
      ctx.lineWidth = Math.max(1.8, size * 0.12);
      ctx.beginPath();
      ctx.ellipse(-w * 0.18, -h / 2 - 4.2, w * 0.17, h * 0.13, -0.35, 0, Math.PI * 2);
      ctx.ellipse(w * 0.18, -h / 2 - 4.2, w * 0.17, h * 0.13, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawSanta(ctx, x, y, scale = 1, opts = {}) {
      const {
        facing = 1,
        waveArm = 0,
        kissPose = false,
        tiptoe = 0,
        withSack = false,
      } = opts;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale * facing, scale);

      // Optional bulging gift sack on back
      if (withSack) {
        ctx.fillStyle = '#c88c4b';
        ctx.strokeStyle = '#6b421c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(-16, 4, 15, 18, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Sack tie
        ctx.strokeStyle = '#e6b85c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-20, -10);
        ctx.lineTo(-10, -8);
        ctx.stroke();
      }

      // Boots
      ctx.fillStyle = '#2d2624';
      const step = Math.sin(tiptoe) * 3.5;
      ctx.beginPath();
      ctx.roundRect(-10 + step, 22, 9, 8, 3);
      ctx.roundRect(1 - step, 22, 9, 8, 3);
      ctx.fill();

      // Red Santa coat
      ctx.fillStyle = '#d9363e';
      ctx.strokeStyle = '#731a1f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -4, 28, 28, [10, 10, 6, 6]);
      ctx.fill();
      ctx.stroke();

      // White fur trim & black belt with gold buckle
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.roundRect(-15, 20, 30, 5.5, 3);
      ctx.fill();
      ctx.fillStyle = '#2d2624';
      ctx.fillRect(-14, 10, 28, 5);
      ctx.fillStyle = '#f8cb4e';
      ctx.strokeStyle = '#9a7114';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-4, 9.5, 8, 6);
      ctx.fillRect(-3.2, 10.3, 6.4, 4.4);

      // Front arm (raising for kiss / handing gift / waving)
      ctx.save();
      ctx.translate(10, 0);
      ctx.rotate(kissPose ? -1.15 : waveArm);
      ctx.fillStyle = '#d9363e';
      ctx.strokeStyle = '#731a1f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-4, 0, 8, 16, 4);
      ctx.fill();
      ctx.stroke();
      // White cuff + warm mitten
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(-4.5, 12, 9, 3.5);
      ctx.fillStyle = '#ffe1cc';
      ctx.beginPath();
      ctx.arc(0, 17, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Head
      ctx.fillStyle = '#ffe2cd';
      ctx.strokeStyle = '#6c493a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -15, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fluffy white beard
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = '#d7cfc2';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -10, 12, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.quadraticCurveTo(0, 6, -11, -6);
      ctx.fill();
      ctx.stroke();

      // Rosy nose & cheerful eyes
      ctx.fillStyle = '#f28482';
      ctx.beginPath();
      ctx.arc(2.5, -14.5, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#2f2523';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      // Happy curved eyes
      ctx.beginPath();
      ctx.arc(-4, -18, 2.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4.8, -18, 2.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      // Red Santa hat with white brim & pom-pom
      ctx.fillStyle = '#d9363e';
      ctx.strokeStyle = '#731a1f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-13, -22);
      ctx.quadraticCurveTo(-2, -39, 14, -27);
      ctx.quadraticCurveTo(8, -22, 12, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.roundRect(-14, -25, 27, 5.5, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(15, -26, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawChristmasTree(ctx, cx, baseY, scale, sec) {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(scale, scale);

      // Trunk
      ctx.fillStyle = '#7d4d2c';
      ctx.beginPath();
      ctx.roundRect(-8, -16, 16, 20, 3);
      ctx.fill();

      // 3 layered snowy evergreen tiers
      const tiers = [
        { y: -14, w: 50, h: 36, c1: '#2f8a58', c2: '#1f6440' },
        { y: -38, w: 40, h: 33, c1: '#379c64', c2: '#236e46' },
        { y: -60, w: 28, h: 28, c1: '#42b072', c2: '#297c4e' },
      ];
      for (const tr of tiers) {
        const g = ctx.createLinearGradient(0, tr.y - tr.h, 0, tr.y);
        g.addColorStop(0, tr.c1);
        g.addColorStop(1, tr.c2);
        ctx.fillStyle = g;
        ctx.strokeStyle = '#17482d';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, tr.y - tr.h);
        ctx.lineTo(tr.w, tr.y);
        ctx.quadraticCurveTo(0, tr.y + 6, -tr.w, tr.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Soft snow frosting on branch tips
        ctx.fillStyle = 'rgba(255, 253, 250, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-tr.w * 0.72, tr.y - 1.5, 6.5, 2.5, -0.25, 0, Math.PI * 2);
        ctx.ellipse(tr.w * 0.72, tr.y - 1.5, 6.5, 2.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twinkling festive ornaments / fairy lights
      const lights = [
        [-22, -22, '#ff6b6b', 0.0],
        [4, -19, '#ffd95e', 0.8],
        [25, -24, '#6ad1ff', 1.6],
        [-14, -44, '#ffd95e', 2.4],
        [15, -42, '#ff6b6b', 3.2],
        [-4, -64, '#ff94b8', 4.0],
        [10, -68, '#ffd95e', 4.8],
      ];
      for (const [lx, ly, col, ph] of lights) {
        const glow = 0.55 + 0.45 * Math.sin(sec * 4.2 + ph);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.28 * glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.75 + 0.25 * glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Glowing Golden Star Topper
      const starGlow = 0.78 + 0.22 * Math.sin(sec * 3.5);
      ctx.save();
      ctx.translate(0, -92);
      ctx.fillStyle = `rgba(255, 230, 128, ${(0.35 * starGlow).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#c88c1a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 8.5 : 3.8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    drawWinterSky(ctx, sec, warmTwilight = false) {
      const sky = ctx.createLinearGradient(0, 0, 0, 186);
      if (warmTwilight) {
        sky.addColorStop(0, '#2a3559');
        sky.addColorStop(0.62, '#4a557c');
        sky.addColorStop(1, '#7a7594');
      } else {
        sky.addColorStop(0, '#1e3256');
        sky.addColorStop(0.58, '#365884');
        sky.addColorStop(1, '#7aa4c8');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 186, 186);

      // Twinkling stars
      for (const [sx, sy, ph] of [[34, 34, 0.2], [68, 22, 1.4], [134, 28, 2.6], [154, 52, 3.8], [48, 60, 4.9]]) {
        const a = 0.4 + 0.55 * Math.sin(sec * 2.6 + ph);
        ctx.fillStyle = `rgba(255, 248, 214, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm crescent moon
      ctx.save();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(146, 36, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = warmTwilight ? '#344066' : '#264068';
      ctx.beginPath();
      ctx.arc(151, 33, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Scene 0: Santa riding reindeer sleigh, pulling gift from sack & handing it to us
    drawSceneSleighGift(ctx, t, sec) {
      this.drawWinterSky(ctx, sec, false);

      // Snowy rolling hills below
      ctx.fillStyle = '#edf6fc';
      ctx.beginPath();
      ctx.ellipse(93, 174, 112, 34, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Sleigh enters from left (0..0.34), hovers gently (0.34..0.85), glides right (0.85..1.0)
      let sx = 93;
      if (t < 0.34) {
        const p = t / 0.34;
        const ease = 1 - Math.pow(1 - p, 3);
        sx = -42 + ease * 135;
      } else if (t > 0.86) {
        const p = (t - 0.86) / 0.14;
        sx = 93 + p * p * 125;
      }
      const sy = 108 + Math.sin(sec * 3.8) * 3.5;

      ctx.save();
      ctx.translate(sx, sy);

      // Cute Rudolph reindeer ahead of sleigh
      ctx.save();
      ctx.translate(46, -2 + Math.sin(sec * 7) * 2.2);
      // Rein string
      ctx.strokeStyle = '#f6d17a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-26, 4);
      ctx.quadraticCurveTo(-12, 8, -2, -6);
      ctx.stroke();
      // Reindeer body & head
      ctx.fillStyle = '#9c6238';
      ctx.strokeStyle = '#5a3419';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 4, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(9, -6, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Antlers
      ctx.strokeStyle = '#633c1e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(7, -12); ctx.lineTo(4, -20); ctx.moveTo(5, -16); ctx.lineTo(1, -18);
      ctx.moveTo(11, -12); ctx.lineTo(14, -20); ctx.moveTo(13, -16); ctx.lineTo(17, -18);
      ctx.stroke();
      // Glowing red Rudolph nose!
      ctx.fillStyle = '#ff4b4b';
      ctx.beginPath();
      ctx.arc(15.5, -5.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Big bulging gift sack behind Santa in the sleigh
      ctx.fillStyle = '#c48341';
      ctx.strokeStyle = '#6e431a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-26, -6, 15, 17, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Santa sitting in sleigh
      const reachOut = t >= 0.34 && t <= 0.84 ? Math.sin(Math.min(1, (t - 0.34) / 0.16) * Math.PI * 0.5) : 0;
      this.drawSanta(ctx, -4, -10, 0.82, {
        facing: 1,
        waveArm: -0.9 * reachOut,
      });

      // Ornate Red & Gold Sleigh body + curved gold runners
      ctx.fillStyle = '#c92a35';
      ctx.strokeStyle = '#6e141a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-42, -6);
      ctx.quadraticCurveTo(-36, 14, -18, 14);
      ctx.lineTo(18, 14);
      ctx.quadraticCurveTo(26, 14, 24, 2);
      ctx.lineTo(-16, 4);
      ctx.quadraticCurveTo(-30, 4, -42, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold trim & runners
      ctx.strokeStyle = '#f5cb5c';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, 22);
      ctx.lineTo(24, 22);
      ctx.quadraticCurveTo(32, 22, 30, 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-24, 14); ctx.lineTo(-24, 22);
      ctx.moveTo(10, 14); ctx.lineTo(10, 22);
      ctx.stroke();

      ctx.restore();

      // Gift pulled from sack -> handed forward to us (grows with golden sparkles!)
      if (t >= 0.34 && t <= 0.88) {
        const gp = Math.min(1, (t - 0.34) / 0.24);
        const ease = 1 - Math.pow(1 - gp, 3);
        const gx = sx - 20 + ease * 36;
        const gy = sy - 14 + ease * 26;
        const gSize = 14 + ease * 24;
        // Golden warm halo behind gift
        ctx.fillStyle = `rgba(255, 226, 138, ${(0.42 * ease).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(gx, gy, gSize * 0.95, 0, Math.PI * 2);
        ctx.fill();
        this.drawGiftBox(ctx, gx, gy, gSize, Math.sin(sec * 5) * 0.08);
      }

      this.drawSnowflakes(ctx, sec, 0.95);
    }

    // Scene 1: Twinkling Christmas tree & snow, Santa steps out from behind & blows a kiss!
    drawSceneTreeKiss(ctx, t, sec) {
      this.drawWinterSky(ctx, sec, true);

      // Cozy snowy ground
      ctx.fillStyle = '#f2f8fd';
      ctx.beginPath();
      ctx.ellipse(93, 170, 110, 34, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Santa peeks & steps out from behind the tree (x goes from 90 -> 132)
      let santaX = 92;
      let kissPose = false;
      if (t < 0.36) {
        const p = t / 0.36;
        const ease = 1 - Math.pow(1 - p, 2);
        santaX = 88 + ease * 44;
      } else if (t < 0.86) {
        santaX = 132;
        kissPose = true;
      } else {
        const p = (t - 0.86) / 0.14;
        santaX = 132 - p * 40;
      }

      // Draw Santa slightly behind/beside the tree on the right
      this.drawSanta(ctx, santaX, 120, 0.88, {
        facing: -1,
        kissPose,
        tiptoe: t < 0.36 ? t * 24 : 0,
      });

      // Draw festive twinkling Christmas tree in foreground-left
      this.drawChristmasTree(ctx, 76, 148, 0.92, sec);

      // Floating glowing blown kiss heart drifting from Santa toward us!
      if (t >= 0.40 && t <= 0.92) {
        const kp = (t - 0.40) / 0.52;
        const ease = 1 - Math.pow(1 - kp, 2);
        const hx = 116 - ease * 36 + Math.sin(kp * Math.PI * 2) * 5;
        const hy = 104 - ease * 24;
        const hr = 8 + Math.sin(kp * Math.PI) * 14;
        const ha = kp > 0.82 ? (1 - kp) / 0.18 : Math.min(1, kp * 4);
        drawHeartShape(ctx, hx, hy, hr, '#ff5c7a', ha, Math.sin(kp * 5) * 0.12, true);
        // Little companion hearts & sparkles
        if (kp > 0.18) {
          drawHeartShape(ctx, hx + 18, hy + 10, hr * 0.45, '#ff9bb0', ha * 0.85, -0.2, false);
          drawHeartShape(ctx, hx - 16, hy - 8, hr * 0.38, '#ffd466', ha * 0.85, 0.2, false);
        }
      }

      this.drawSnowflakes(ctx, sec, 1);
    }

    // Scene 2: Midnight cozy hearth & stocking, Santa tiptoes in while we sleep, tucks gift in stocking & leaves!
    drawSceneStockingDream(ctx, t, sec) {
      // Cozy warm midnight living room backdrop
      const room = ctx.createRadialGradient(132, 134, 12, 93, 93, 118);
      room.addColorStop(0, '#5a392a');
      room.addColorStop(0.55, '#342432');
      room.addColorStop(1, '#1d1828');
      ctx.fillStyle = room;
      ctx.fillRect(0, 0, 186, 186);

      // Warm fireplace mantel on the right
      ctx.fillStyle = '#6d3e34';
      ctx.strokeStyle = '#3d1f1a';
      ctx.lineWidth = 1.6;
      ctx.fillRect(108, 78, 72, 92);
      ctx.strokeRect(108, 78, 72, 92);
      // Wooden mantel shelf
      ctx.fillStyle = '#8f5a38';
      ctx.beginPath();
      ctx.roundRect(100, 72, 82, 10, 3);
      ctx.fill();
      ctx.stroke();

      // Flickering warm hearth glow
      const fireFlicker = 0.85 + 0.15 * Math.sin(sec * 11);
      ctx.fillStyle = '#241414';
      ctx.beginPath();
      ctx.roundRect(122, 114, 42, 46, [18, 18, 0, 0]);
      ctx.fill();
      const fg = ctx.createRadialGradient(143, 150, 3, 143, 146, 22 * fireFlicker);
      fg.addColorStop(0, '#fff3a8');
      fg.addColorStop(0.5, '#ff8e3c');
      fg.addColorStop(1, 'rgba(255, 86, 40, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(143, 146, 22, 0, Math.PI * 2);
      ctx.fill();

      // Cozy dreaming pillow/bed silhouette & floating "zZz" on bottom-left
      ctx.fillStyle = '#4e486e';
      ctx.beginPath();
      ctx.roundRect(8, 142, 68, 36, 12);
      ctx.fill();
      ctx.fillStyle = '#e8dfd6';
      ctx.beginPath();
      ctx.ellipse(26, 144, 15, 8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Sleeping head tucked in blanket
      ctx.fillStyle = '#ffe1cc';
      ctx.beginPath();
      ctx.arc(34, 142, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2e2a';
      ctx.beginPath();
      ctx.arc(33, 139, 8.8, Math.PI, Math.PI * 2);
      ctx.fill();
      // Soft floating dream zZz
      const zShift = (sec * 12) % 16;
      ctx.fillStyle = `rgba(255, 244, 210, ${(0.75 - zShift / 26).toFixed(3)})`;
      ctx.font = '700 10px -apple-system, sans-serif';
      ctx.fillText('z', 44, 132 - zShift * 0.7);
      ctx.fillText('Z', 52, 122 - zShift);

      // Cute Christmas Stocking hanging from the mantel
      const hasGiftInStocking = t >= 0.48;
      ctx.save();
      ctx.translate(120, 82);
      // Gift peeking out of stocking once tucked in!
      if (hasGiftInStocking) {
        const drop = Math.min(1, (t - 0.48) / 0.14);
        this.drawGiftBox(ctx, 2, -6 + drop * 6, 14, -0.15, '#ffe066', '#46b87c');
      }
      // Stocking body
      ctx.fillStyle = '#d93842';
      ctx.strokeStyle = '#6c161c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-8, 0, 16, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-4, 23, 12, 7, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White fluffy stocking cuff
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.roundRect(-9.5, -2, 19, 7, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Santa tiptoes in (0..0.34), places gift into stocking (0.34..0.64), tiptoes quietly away (0.64..1.0)!
      let sx = 82;
      let facing = 1;
      let armAng = 0;
      let tiptoe = 0;
      if (t < 0.34) {
        const p = t / 0.34;
        sx = -22 + p * 106;
        tiptoe = p * 22;
      } else if (t < 0.64) {
        sx = 84;
        armAng = -1.15;
      } else {
        const p = (t - 0.64) / 0.36;
        facing = -1;
        sx = 84 - p * 116;
        tiptoe = p * 22;
      }

      this.drawSanta(ctx, sx, 114, 0.85, {
        facing,
        waveArm: armAng,
        tiptoe,
        withSack: true,
      });

      // Gift in Santa's hand moving into the stocking (0.34..0.50)
      if (t >= 0.32 && t < 0.50) {
        const gp = (t - 0.32) / 0.18;
        this.drawGiftBox(ctx, 96 + gp * 24, 102 - Math.sin(gp * Math.PI) * 18 - gp * 16, 13, 0.1, '#ffe066', '#46b87c');
      }

      // Golden magic sparkles above the filled stocking after gift is tucked in
      if (hasGiftInStocking) {
        for (let i = 0; i < 4; i++) {
          const sp = ((sec * 1.8 + i * 0.35) % 1);
          const px = 114 + Math.sin(i * 2.1 + sec * 3) * 12;
          const py = 76 - sp * 22;
          ctx.fillStyle = `rgba(255, 232, 138, ${(1 - sp).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      const sec = now / 1000;
      const cx = 93;
      const cy = 93;

      ctx.clearRect(0, 0, 186, 186);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.clip();

      let t = 0;
      if (this.isPlaying) {
        t = (now - this.animStart) / this.animDuration;
        if (t >= 1) {
          this.isPlaying = false;
          t = 0;
        }
      }

      if (!this.isPlaying) {
        // Cozy Idle Snowglobe Christmas Tree
        this.drawWinterSky(ctx, sec, false);
        ctx.fillStyle = '#f2f8fd';
        ctx.beginPath();
        ctx.ellipse(93, 170, 110, 34, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        this.drawChristmasTree(ctx, 93, 148, 0.96, sec);
        this.drawGiftBox(ctx, 64, 144, 16, -0.08, '#ffe066', '#e04848');
        this.drawGiftBox(ctx, 122, 146, 14, 0.1, '#fff3b0', '#48a868');
        this.drawSnowflakes(ctx, sec, 0.95);
      } else if (this.sceneIndex === 0) {
        this.drawSceneSleighGift(ctx, t, sec);
      } else if (this.sceneIndex === 1) {
        this.drawSceneTreeKiss(ctx, t, sec);
      } else {
        this.drawSceneStockingDream(ctx, t, sec);
      }

      // Frosted snowglobe glass rim
      ctx.strokeStyle = 'rgba(255, 250, 238, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 89, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  window.createChristmasRenderer = (canvas) => new ChristmasRenderer(canvas);

  // ============================================================
  // Theme 16: New Year 2027 (跨年 2027 🎆)
  // Standing 2-legged Peppa-style piggy walks across 2026 holding a
  // golden "7" foil balloon, ties it over "6" -> 2027, then celebrates
  // under realistic sparkling fireworks!
  // ============================================================
  class NewYear2027Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.canvas.width = 186;
      this.canvas.height = 186;
      this.active = false;
      this.isPlaying = false;
      this.animStart = 0;
      this.animDuration = 5600;
      this.rafId = null;
      this.stars = Array.from({ length: 24 }, (_, i) => ({
        x: ((i * 47 + 19) % 186),
        y: ((i * 31 + 11) % 116),
        r: 0.9 + (i % 3) * 0.65,
        ph: i * 1.1,
      }));
      this.fireworks = [
        { cx: 48, cy: 44, start: 0.63, dur: 0.28, color: '#ffd659', color2: '#fff4c2', rays: 18, maxR: 34 },
        { cx: 138, cy: 40, start: 0.68, dur: 0.28, color: '#ff6f91', color2: '#ffd0dc', rays: 18, maxR: 36 },
        { cx: 94, cy: 32, start: 0.74, dur: 0.26, color: '#64d8ff', color2: '#e2f8ff', rays: 20, maxR: 38 },
        { cx: 38, cy: 74, start: 0.80, dur: 0.22, color: '#ffa94d', color2: '#ffe8cc', rays: 14, maxR: 26 },
        { cx: 148, cy: 76, start: 0.83, dur: 0.22, color: '#b197fc', color2: '#f3ebff', rays: 14, maxR: 28 },
      ];
    }

    setState({ active }) {
      const next = Boolean(active);
      if (this.active === next) return;
      this.active = next;
      if (!this.active) {
        this.stopLoop();
        return;
      }
      this.ensureLoop();
    }

    triggerCelebrate() {
      if (!this.active) return;
      if (this.isPlaying) return;
      this.isPlaying = true;
      this.animStart = performance.now();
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

    drawStandingPiggy(ctx, opts) {
      const { x, y, scale = 1, facing = 1, walkPhase = 0, tiePose = false, cheer = false, happyEyes = false } = opts;
      const bounce = cheer ? Math.abs(Math.sin(walkPhase)) * 7.5 : Math.abs(Math.sin(walkPhase)) * 2.4;

      ctx.save();
      ctx.translate(x, y - bounce);
      ctx.scale(scale * facing, scale);

      const swing = cheer ? Math.sin(walkPhase) * 0.28 : Math.sin(walkPhase) * 0.42;

      ctx.strokeStyle = '#ea89a4';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.bezierCurveTo(-20, 8, -21, 1, -15, 2);
      ctx.bezierCurveTo(-12, 3, -15, 7, -18, 5);
      ctx.stroke();

      for (const [lx, ang] of [[-5, swing], [5, -swing]]) {
        ctx.save();
        ctx.translate(lx, 17);
        ctx.rotate(ang);
        ctx.strokeStyle = '#f49cb4';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, 12);
        ctx.stroke();
        ctx.fillStyle = '#262328';
        ctx.beginPath();
        ctx.ellipse(2.2, 13, 5.2, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(-9, 1);
      ctx.rotate(cheer ? -2.2 + Math.sin(walkPhase) * 0.2 : 0.45 - swing * 0.5);
      ctx.strokeStyle = '#f49cb4';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-10, 5);
      ctx.moveTo(-10, 5); ctx.lineTo(-13, 3);
      ctx.moveTo(-10, 5); ctx.lineTo(-13.5, 6);
      ctx.stroke();
      ctx.restore();

      const dressGrad = ctx.createLinearGradient(0, -6, 0, 19);
      dressGrad.addColorStop(0, '#f0545c');
      dressGrad.addColorStop(1, '#d1323d');
      ctx.fillStyle = dressGrad;
      ctx.strokeStyle = '#8d1f29';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.quadraticCurveTo(-15, 7, -14, 18);
      ctx.quadraticCurveTo(0, 20.5, 14, 18);
      ctx.quadraticCurveTo(15, 7, 8, -5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 224, 128, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12.5, 15.5);
      ctx.quadraticCurveTo(0, 17.5, 12.5, 15.5);
      ctx.stroke();

      let frontAng = -0.35 + swing * 0.25;
      if (tiePose) frontAng = -0.85 + Math.sin(walkPhase * 2) * 0.18;
      if (cheer) frontAng = -1.25 - Math.sin(walkPhase) * 0.22;
      ctx.save();
      ctx.translate(9, 1);
      ctx.rotate(frontAng);
      ctx.strokeStyle = '#f49cb4';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(12, 0);
      ctx.moveTo(12, 0); ctx.lineTo(15, -2.5);
      ctx.moveTo(12, 0); ctx.lineTo(15.5, 0.5);
      ctx.stroke();
      ctx.restore();

      const handLocalX = 9 + Math.cos(frontAng) * 13;
      const handLocalY = 1 + Math.sin(frontAng) * 13;

      ctx.save();
      ctx.translate(0, -16);
      ctx.fillStyle = '#fbb4c8';
      ctx.strokeStyle = '#d46b89';
      ctx.lineWidth = 1.7;
      for (const [ex, ey, er] of [[-5, -13, -0.18], [2, -14, 0.12]]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey, 3.6, 6.2, er, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#ffc4d6';
      ctx.beginPath();
      ctx.moveTo(-2, -11);
      ctx.bezierCurveTo(-15, -11, -15, 11, -1, 11);
      ctx.bezierCurveTo(6, 11, 11, 7, 13, 2);
      ctx.lineTo(20, 0);
      ctx.bezierCurveTo(23, -1, 23, -8, 19, -9);
      ctx.lineTo(6, -11);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#ff9fb9';
      ctx.beginPath();
      ctx.ellipse(20.5, -4.5, 3.2, 4.8, 0.12, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c44d72';
      ctx.beginPath();
      ctx.arc(19.6, -5.8, 1.0, 0, Math.PI * 2);
      ctx.arc(21.4, -3.5, 1.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff85a8';
      ctx.beginPath();
      ctx.arc(-5.5, 2.5, 4.3, 0, Math.PI * 2);
      ctx.fill();

      for (const [ex, ey] of [[-1.5, -4.2], [5.0, -4.8]]) {
        if (happyEyes) {
          ctx.strokeStyle = '#38222a';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(ex, ey + 1, 2.3, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#d46b89';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.7, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#2a2226';
          ctx.beginPath();
          ctx.arc(ex + 0.6, ey, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#c9496e';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(4, 3.2, 4.6, 0.25 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      return {
        handX: x + handLocalX * scale * facing,
        handY: y - bounce + handLocalY * scale,
      };
    }

    drawSevenBalloon(ctx, bx, by, ax, ay, sec, scale = 1, showBow = false) {
      ctx.save();
      const botX = bx - 2 * scale;
      const botY = by + 17 * scale;
      const midX = (ax + botX) * 0.5 + Math.sin(sec * 3.2) * 4;
      const midY = (ay + botY) * 0.5 + 3;
      ctx.strokeStyle = 'rgba(255, 232, 168, 0.92)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(midX, midY, botX, botY);
      ctx.stroke();

      if (showBow) {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.fillStyle = '#ff5c6c';
        ctx.strokeStyle = '#8c1d2b';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(-4.5, -1, 4.5, 2.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(4.5, -1, 4.5, 2.5, 0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(0, -1, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.translate(bx, by);
      ctx.scale(scale, scale);
      ctx.rotate(Math.sin(sec * 2.6) * 0.05);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
      aura.addColorStop(0, 'rgba(255, 224, 118, 0.45)');
      aura.addColorStop(1, 'rgba(255, 224, 118, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d98a1c';
      ctx.beginPath();
      ctx.moveTo(-5, 16); ctx.lineTo(1, 16); ctx.lineTo(-2, 20);
      ctx.closePath();
      ctx.fill();

      ctx.font = '900 42px "SF Pro Rounded", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#c47412';
      ctx.strokeText('7', 0, 1);

      const foilGrad = ctx.createLinearGradient(-12, -18, 12, 18);
      foilGrad.addColorStop(0, '#fff7c2');
      foilGrad.addColorStop(0.35, '#ffd84d');
      foilGrad.addColorStop(0.75, '#f59f24');
      foilGrad.addColorStop(1, '#ffe484');
      ctx.fillStyle = foilGrad;
      ctx.fillText('7', 0, 1);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -12.5); ctx.lineTo(5, -12.5);
      ctx.moveTo(6, -6); ctx.lineTo(1, 4);
      ctx.stroke();
      ctx.restore();
    }

    drawFirework(ctx, fw, t) {
      if (t < fw.start || t > fw.start + fw.dur) return;
      const p = (t - fw.start) / fw.dur;
      const ease = 1 - Math.pow(1 - p, 2.6);
      const fade = p > 0.65 ? 1 - (p - 0.65) / 0.35 : 1;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(fw.cx, fw.cy);
      if (p < 0.22) {
        const flashA = 1 - p / 0.22;
        ctx.fillStyle = `rgba(255, 250, 224, ${(flashA * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + p * 34, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < fw.rays; i++) {
        const ang = (i / fw.rays) * Math.PI * 2;
        const depth = (i % 3 === 0) ? 0.65 : 1.0;
        const rOuter = ease * fw.maxR * depth;
        const rInner = Math.max(0, rOuter - 10 * (1 - p * 0.55));
        const drop = p * p * 11;
        ctx.strokeStyle = i % 2 === 0 ? fw.color : fw.color2;
        ctx.globalAlpha = fade * 0.92;
        ctx.lineWidth = 1.9 * (1 - p * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rInner, Math.sin(ang) * rInner + drop * 0.6);
        ctx.lineTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter + drop);
        ctx.stroke();

        ctx.fillStyle = '#fffdf2';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter + drop, 1.4 * fade, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    draw(now) {
      const ctx = this.ctx;
      if (!ctx) return;
      const sec = now / 1000;
      const cx = 93;
      const cy = 93;

      ctx.clearRect(0, 0, 186, 186);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.clip();

      let t = 0;
      if (this.isPlaying) {
        t = (now - this.animStart) / this.animDuration;
        if (t >= 1) {
          this.isPlaying = false;
          t = 0;
        }
      }

      const playing = this.isPlaying;
      const isCelebration = playing && t >= 0.62;
      const balloonTied = playing && t >= 0.46;

      const sky = ctx.createLinearGradient(0, 0, 0, 186);
      if (isCelebration) {
        sky.addColorStop(0, '#1d1c44');
        sky.addColorStop(0.55, '#3b2b63');
        sky.addColorStop(1, '#754168');
      } else {
        sky.addColorStop(0, '#181e3f');
        sky.addColorStop(0.58, '#2d2d5b');
        sky.addColorStop(1, '#58446c');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 186, 186);

      for (const s of this.stars) {
        const a = 0.32 + 0.60 * Math.sin(sec * 2.5 + s.ph);
        ctx.fillStyle = `rgba(255, 245, 214, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isCelebration) {
        for (const fw of this.fireworks) {
          this.drawFirework(ctx, fw, t);
        }
      }

      const groundGrad = ctx.createLinearGradient(0, 134, 0, 186);
      groundGrad.addColorStop(0, '#fdf6ec');
      groundGrad.addColorStop(1, '#e6d8cc');
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.ellipse(93, 174, 114, 38, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      const pegX = 136;
      const pegY = 138;
      ctx.fillStyle = '#a06a3c';
      ctx.strokeStyle = '#5c381a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(pegX - 2.5, pegY - 10, 5, 14, 2);
      ctx.fill(); ctx.stroke();

      const yearY = 74;
      ctx.save();
      ctx.font = '800 38px "SF Pro Rounded", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = isCelebration ? 'rgba(255, 214, 102, 0.72)' : 'rgba(255, 232, 180, 0.32)';
      ctx.shadowBlur = isCelebration ? 14 : 6;
      ctx.fillStyle = '#fff5df';
      ctx.fillText('2', 48, yearY);
      ctx.fillText('0', 77, yearY);
      ctx.fillText('2', 106, yearY);

      const sixFade = playing ? clamp01((t - 0.38) / 0.14) : 0;
      if (sixFade < 0.99) {
        ctx.save();
        ctx.globalAlpha = 1 - sixFade;
        ctx.fillStyle = '#f2dec0';
        ctx.fillText('6', 136, yearY);
        ctx.restore();
      }
      ctx.restore();

      let pigX = 46;
      const pigY = 122;
      let walkPhase = 0;
      let tiePose = false;
      let cheer = false;
      let happyEyes = false;

      if (playing) {
        if (t < 0.36) {
          const p = t / 0.36;
          pigX = 36 + easeInOutQuad(p) * 76;
          walkPhase = p * 22;
        } else if (t < 0.60) {
          const p = (t - 0.36) / 0.24;
          pigX = 112;
          walkPhase = p * 8;
          tiePose = true;
          happyEyes = p > 0.55;
        } else {
          const p = (t - 0.60) / 0.40;
          const hop = Math.min(1, p / 0.24);
          pigX = 112 - easeOutCubic(hop) * 34;
          walkPhase = p * 20;
          cheer = true;
          happyEyes = true;
        }
      }

      ctx.fillStyle = 'rgba(72, 46, 66, 0.20)';
      ctx.beginPath();
      ctx.ellipse(pigX, 148, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      const { handX, handY } = this.drawStandingPiggy(ctx, {
        x: pigX, y: pigY, scale: 0.86, facing: 1, walkPhase, tiePose, cheer, happyEyes,
      });

      let bX, bY, aX, aY, bScale = 0.82;
      if (!playing) {
        bX = pigX + 18 + Math.sin(sec * 2.1) * 3;
        bY = 66 + Math.cos(sec * 2.5) * 3.5;
        aX = handX; aY = handY;
      } else if (t < 0.36) {
        bX = pigX - 8 + Math.sin(sec * 3.2) * 3;
        bY = 64 + Math.cos(sec * 3.0) * 3;
        aX = handX; aY = handY;
      } else if (t < 0.50) {
        const p = easeOutCubic((t - 0.36) / 0.14);
        bX = 104 + p * (136 - 104);
        bY = 64 + p * (yearY - 64);
        aX = handX + p * (pegX - handX);
        aY = handY + p * (pegY - 8 - handY);
        bScale = 0.82 + p * 0.16;
      } else {
        bX = 136 + Math.sin(sec * 2.8) * 1.6;
        bY = yearY + Math.cos(sec * 3.1) * 2.2;
        aX = pegX; aY = pegY - 8;
        bScale = 0.98;
      }

      this.drawSevenBalloon(ctx, bX, bY, aX, aY, sec, bScale, balloonTied);

      ctx.strokeStyle = 'rgba(255, 232, 178, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 89, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  window.createNewYear2027Renderer = (canvas) => new NewYear2027Renderer(canvas);
})();
