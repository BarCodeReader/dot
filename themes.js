(() => {
  'use strict';

  // Extensible theme registry (synced to macOS native right-click "主题" submenu)
  window.DOT_THEMES = [
    { id: 'minimal', name: '极简小点' },
    { id: 'calico', name: '像素三花猫' },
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
})();
