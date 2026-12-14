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

  // Helper to convert 20 strings of length 20 into mutable 2D char grid
  function parseGrid(rows) {
    return rows.map((r) => r.padEnd(20, '.').slice(0, 20).split(''));
  }

  function setPx(grid, x, y, ch) {
    if (y >= 0 && y < 20 && x >= 0 && x < 20) {
      grid[y][x] = ch;
    }
  }

  // Base sitting Calico Cat (20x20) — white body, ginger left patch, charcoal right patch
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
    '..KWWPWWWWWMWPWWK...',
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

  // Sleeping curled Calico Cat (20x20) — cozy loaf when partner is offline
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
    '..KWWPWWWWWMWPWWWK..',
    '..KWOOWWWWWWWWWKKK..',
    '..KWWOWWWWWWWWKWWK..',
    '..KSSWWWWWWWWWKWWK..',
    '...KKSSWWWWWSSKKK...',
    '.....KKKKKKKKKK.....',
    '....................',
    '....................',
  ];

  function buildCalicoFrame(opts) {
    const {
      online,
      unread,
      action,
      tick,
      happyTick,
      breathPhase,
    } = opts;

    const isAwake = online || unread || happyTick > 0;
    const grid = parseGrid(isAwake ? BASE_AWAKE : BASE_SLEEP);

    if (!isAwake) {
      // Gentle sleeping breath: subtle 1px rise on back/ears
      if (breathPhase === 1) {
        // Softly puff top outline by 1px on middle crown
        setPx(grid, 9, 7, 'K');
        setPx(grid, 10, 7, 'K');
        setPx(grid, 9, 8, 'W');
        setPx(grid, 10, 8, 'W');
      }
      // Floating sleepy pixel 'z' drifting up on top-left
      const zPhase = tick % 12;
      if (zPhase >= 2 && zPhase <= 9) {
        const zy = zPhase < 6 ? 3 : 2;
        const zx = zPhase < 6 ? 14 : 15;
        setPx(grid, zx, zy, 'Z');
        setPx(grid, zx + 1, zy, 'Z');
        setPx(grid, zx, zy + 1, 'Z');
        setPx(grid, zx + 1, zy + 2, 'Z');
        setPx(grid, zx, zy + 2, 'Z');
      }
      // Tiny nose dot
      setPx(grid, 9, 12, 'W');
      setPx(grid, 10, 12, 'P');
      setPx(grid, 11, 12, 'W');
      return grid;
    }

    // --- Awake / Active Calico Cat ---
    // Clean nose center (x=9..10, y=10)
    setPx(grid, 9, 10, 'W');
    setPx(grid, 10, 10, 'W');
    setPx(grid, 11, 10, 'W');
    setPx(grid, 9, 10, 'P');
    setPx(grid, 10, 10, 'P');

    // Eyes default (x=6..7 and x=12..13, y=8..9)
    const drawNormalEyes = (dx = 0) => {
      setPx(grid, 6 + dx, 8, 'E');
      setPx(grid, 7 + dx, 8, 'H');
      setPx(grid, 6 + dx, 9, 'E');
      setPx(grid, 7 + dx, 9, 'E');

      setPx(grid, 12 + dx, 8, 'E');
      setPx(grid, 13 + dx, 8, 'H');
      setPx(grid, 12 + dx, 9, 'E');
      setPx(grid, 13 + dx, 9, 'E');
    };

    const drawClosedEyes = () => {
      setPx(grid, 6, 9, 'E');
      setPx(grid, 7, 9, 'E');
      setPx(grid, 12, 9, 'E');
      setPx(grid, 13, 9, 'E');
    };

    const drawHappyEyes = () => {
      // Cute ^ ^ arcs
      setPx(grid, 6, 9, 'E');
      setPx(grid, 7, 8, 'E');
      setPx(grid, 8, 9, 'E');
      setPx(grid, 11, 9, 'E');
      setPx(grid, 12, 8, 'E');
      setPx(grid, 13, 9, 'E');
    };

    if (happyTick > 0) {
      drawHappyEyes();
      // Cute blush cheeks + happy smile
      setPx(grid, 5, 10, 'P');
      setPx(grid, 14, 10, 'P');
      setPx(grid, 9, 11, 'M');
      setPx(grid, 10, 11, 'M');
      // Floating tiny pixel heart at top-center
      const hy = happyTick > 3 ? 1 : 0;
      setPx(grid, 8, hy, 'M');
      setPx(grid, 10, hy, 'M');
      setPx(grid, 8, hy + 1, 'M');
      setPx(grid, 9, hy + 1, 'M');
      setPx(grid, 10, hy + 1, 'M');
      setPx(grid, 9, hy + 2, 'M');
    } else if (action === 'blink') {
      drawClosedEyes();
    } else if (action === 'lookLeft') {
      drawNormalEyes(-1);
    } else if (action === 'lookRight') {
      drawNormalEyes(1);
    } else if (action === 'yawn') {
      drawClosedEyes();
      // Little pink yawn mouth
      setPx(grid, 9, 10, 'M');
      setPx(grid, 10, 10, 'M');
      setPx(grid, 9, 11, 'P');
      setPx(grid, 10, 11, 'P');
    } else if (unread) {
      // Perked & eager eyes when new message arrives
      drawNormalEyes(0);
      setPx(grid, 5, 10, 'P');
      setPx(grid, 14, 10, 'P');
    } else {
      drawNormalEyes(0);
    }

    // Ear twitch micro-animation
    if (action === 'earLeft') {
      setPx(grid, 4, 2, '.');
      setPx(grid, 5, 2, '.');
      setPx(grid, 3, 2, 'K');
      setPx(grid, 4, 3, 'O');
    } else if (action === 'earRight') {
      setPx(grid, 14, 2, '.');
      setPx(grid, 15, 2, '.');
      setPx(grid, 16, 2, 'K');
      setPx(grid, 15, 3, 'D');
    }

    // Tail wag micro-animation (right side x=16..18, y=13..16)
    const wagNow = action === 'tailWag' || unread || happyTick > 0;
    if (wagNow && tick % 2 === 0) {
      setPx(grid, 17, 14, '.');
      setPx(grid, 18, 15, '.');
      setPx(grid, 18, 16, '.');
      setPx(grid, 17, 13, 'K');
      setPx(grid, 18, 13, 'K');
      setPx(grid, 18, 14, 'W');
      setPx(grid, 17, 14, 'O');
    }

    // Subtle vertical bounce when happy or eager unread
    const shiftUp = (happyTick > 0 && happyTick % 2 === 1) || (unread && tick % 6 === 0);
    if (shiftUp) {
      grid.shift();
      grid.push(new Array(20).fill('.'));
    }

    return grid;
  }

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
      this.actionTTL = 0;
      this.nextActionTick = 12;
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
      this.happyTick = 6;
      this.draw();
    }

    start() {
      if (this.timer) return;
      this.draw();
      this.timer = setInterval(() => this.step(), 320);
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
        this.actionTTL -= 1;
        if (this.actionTTL === 0) {
          this.action = 'idle';
        }
      } else if (this.online && !this.unread && this.tick >= this.nextActionTick) {
        const roll = Math.random();
        if (roll < 0.36) {
          this.action = 'blink';
          this.actionTTL = 1;
        } else if (roll < 0.56) {
          this.action = 'tailWag';
          this.actionTTL = 5;
        } else if (roll < 0.72) {
          this.action = Math.random() < 0.5 ? 'earLeft' : 'earRight';
          this.actionTTL = 2;
        } else if (roll < 0.88) {
          this.action = Math.random() < 0.5 ? 'lookLeft' : 'lookRight';
          this.actionTTL = 4;
        } else {
          this.action = 'yawn';
          this.actionTTL = 3;
        }
        // Random calm interval (~3.5s to 7.5s)
        this.nextActionTick = this.tick + 11 + Math.floor(Math.random() * 13);
      }

      this.draw();
    }

    draw() {
      if (!this.ctx) return;
      const grid = buildCalicoFrame({
        online: this.online,
        unread: this.unread,
        action: this.action,
        tick: this.tick,
        happyTick: this.happyTick,
        breathPhase: Math.floor(this.tick / 5) % 2,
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
