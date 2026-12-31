(() => {
  'use strict';

  const APP_VERSION = '1.21.4';
  const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';
  const MQTT_BACKUP_CDN = 'https://unpkg.com/mqtt@5.10.3/dist/mqtt.min.js';
  const TOPIC_PREFIX = 'jkcp/v1';
  const THEME_STORAGE_KEY = 'jkcp_theme';
  const MAX_STORED_PINGS = 200;
  const SESSION_GAP_MS = 5 * 60 * 1000; // 5 minutes separates click sessions
  const TZ_OFFSET_MS = 8 * 60 * 60 * 1000; // UTC+8 (Beijing Time) daily boundary
  const RECV_ANIM_KEY = 'jkcp_recv_theme_anim';
  const SHOW_PARTNER_MOOD_KEY = 'jkcp_show_partner_mood';

  function loadShowPartnerMood() {
    if (typeof window.__DOT_SHOW_PARTNER_MOOD__ === 'boolean') {
      return window.__DOT_SHOW_PARTNER_MOOD__;
    }
    try {
      return localStorage.getItem(SHOW_PARTNER_MOOD_KEY) !== '0';
    } catch {
      return true;
    }
  }
  const LIVE_PING_WINDOW_MS = 90 * 1000; // Only replay partner theme animation for real-time pings

  // Partner-theme "guest stage": temporarily borrow the partner's theme for one animation, then restore mine
  let guestTheme = '';
  let guestTimer = null;

  function loadReceiveThemeAnim() {
    if (typeof window.__DOT_RECV_THEME_ANIM__ === 'boolean') {
      return window.__DOT_RECV_THEME_ANIM__;
    }
    try {
      return localStorage.getItem(RECV_ANIM_KEY) !== '0';
    } catch {
      return true;
    }
  }

  const MOOD_PRESETS = [
    { id: 'happy', emoji: '😊', name: '开心' },
    { id: 'angry', emoji: '😠', name: '生气' },
    { id: 'annoyed', emoji: '😣', name: '烦恼' },
    { id: 'eating', emoji: '🍚', name: '吃饭' },
    { id: 'meeting', emoji: '💼', name: '开会' },
    { id: 'bliss', emoji: '🥰', name: '幸福' },
  ];

  // ---------------- DOM References ----------------
  const els = {
    setupView: document.getElementById('setup-view'),
    appView: document.getElementById('app-view'),
    copyLinkA: document.getElementById('copy-link-a'),
    openLinkA: document.getElementById('open-link-a'),
    copyLinkB: document.getElementById('copy-link-b'),
    openLinkB: document.getElementById('open-link-b'),
    regenRoom: document.getElementById('regen-room'),
    setupRoomPreview: document.getElementById('setup-room-preview'),

    widgetHost: document.getElementById('widget-host'),
    lampWidget: document.getElementById('lamp-widget'),
    auraCanvas: document.getElementById('aura-canvas'),
    onlineDot: document.getElementById('online-dot'),
    updateDot: document.getElementById('update-dot'),
    moodToggleBtn: document.getElementById('mood-toggle-btn'),
    topStat: document.getElementById('top-stat'),
    storyDay: document.getElementById('story-day'),
    pipBtn: document.getElementById('pip-btn'),
    rippleLayer: document.getElementById('ripple-layer'),
    missBtn: document.getElementById('miss-btn'),
    catCanvas: document.getElementById('cat-canvas'),
    luckCanvas: document.getElementById('luck-canvas'),
    djCanvas: document.getElementById('dj-canvas'),
    tennisCanvas: document.getElementById('tennis-canvas'),
    rallyCanvas: document.getElementById('rally-canvas'),
    rallyChips: document.getElementById('rally-chips'),
    rpsCanvas: document.getElementById('rps-canvas'),
    rpsChips: document.getElementById('rps-chips'),
    dartsCanvas: document.getElementById('darts-canvas'),
    dartsChips: document.getElementById('darts-chips'),
    weatherCanvas: document.getElementById('weather-canvas'),
    fishingCanvas: document.getElementById('fishing-canvas'),
    fishingStars: document.getElementById('fishing-stars'),
    fishingAgainBtn: document.getElementById('fishing-again-btn'),
    moodPicker: document.getElementById('mood-picker'),
    rainbowCanvas: document.getElementById('rainbow-canvas'),
    heartCanvas: document.getElementById('heart-canvas'),
    sunsetCanvas: document.getElementById('sunset-canvas'),
    kunkunCanvas: document.getElementById('kunkun-canvas'),
    christmasCanvas: document.getElementById('christmas-canvas'),
    newyear2027Canvas: document.getElementById('newyear2027-canvas'),
    moodBadge: document.getElementById('mood-badge'),
    btnLabel: document.getElementById('btn-label'),
    whisperText: document.getElementById('whisper-text'),

    pipPlaceholder: document.getElementById('pip-placeholder'),
    pipReturnBtn: document.getElementById('pip-return-btn'),
    pickMoodBtn: document.getElementById('pick-mood-btn'),
    setCityBtn: document.getElementById('set-city-btn'),
    openCalendarBtn: document.getElementById('open-calendar-btn'),
    openArenaBtn: document.getElementById('open-arena-btn'),
    toggleThemeBtn: document.getElementById('toggle-theme-btn'),
    copyPartnerBtn: document.getElementById('copy-partner-btn'),
    openPartnerBtn: document.getElementById('open-partner-btn'),
    resetRoomBtn: document.getElementById('reset-room-btn'),
    toast: document.getElementById('toast'),
  };

  // ---------------- Utilities (strictly UTC+8 / Beijing Time) ----------------
  function utc8Parts(ts = Date.now()) {
    const d = new Date(ts + TZ_OFFSET_MS);
    return {
      y: d.getUTCFullYear(),
      m: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hh: d.getUTCHours(),
      mm: d.getUTCMinutes(),
    };
  }

  function todayStr(ts = Date.now()) {
    const p = utc8Parts(ts);
    return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  }

  function formatTime(ts) {
    if (!ts) return '';
    const p = utc8Parts(ts);
    const hh = String(p.hh).padStart(2, '0');
    const mm = String(p.mm).padStart(2, '0');
    const isToday = todayStr(ts) === todayStr();
    return isToday ? `${hh}:${mm}` : `${p.m}/${p.day} ${hh}:${mm}`;
  }

  function generateRoomCode(length = 24) {
    const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }

  function generateMsgId() {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function buildRoleUrl(room, role) {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#room=${encodeURIComponent(room)}&role=${encodeURIComponent(role)}`;
  }

  function parseRoute() {
    const rawHash = window.location.hash.replace(/^#/, '');
    const rawSearch = window.location.search.replace(/^\?/, '');
    const params = new URLSearchParams(rawHash || rawSearch);
    const room = (params.get('room') || '').trim();
    const role = (params.get('role') || '').trim().toLowerCase();
    const demoUpdate = params.get('demo_update') === '1';
    const demoTheme = (params.get('theme') || '').trim();
    const demoMood = (params.get('demo_mood') || '').trim();
    const demoOnline = params.get('demo_online') === '1';
    const demoWeather = (params.get('demo_weather') || '').trim().toLowerCase();
    const demoFish = (params.get('demo_fish') || '').trim();
    if (room && (role === 'a' || role === 'b')) {
      return { room, role, partner: role === 'a' ? 'b' : 'a', demoUpdate, demoTheme, demoMood, demoOnline, demoWeather, demoFish };
    }
    return null;
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('visible');
    }, 2000);
  }

  async function copyText(text, successMsg = '已复制链接') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(successMsg);
    }
  }

  // ---------------- Dynamic Discreet Favicon & Title ----------------
  function updateTabIndicator(hasUnread, partnerOnline = false) {
    document.title = hasUnread ? '✦ Dot' : '· Dot';

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Soft warm sunlit aura ring behind the orb when unread (zero red-dot anxiety!)
    if (hasUnread) {
      const grad = ctx.createRadialGradient(32, 32, 16, 32, 32, 31);
      grad.addColorStop(0, 'rgba(246, 188, 112, 0.72)');
      grad.addColorStop(0.65, 'rgba(244, 162, 128, 0.35)');
      grad.addColorStop(1, 'rgba(244, 162, 128, 0)');
      ctx.beginPath();
      ctx.arc(32, 32, 31, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Minimalist light orb
    ctx.beginPath();
    ctx.arc(32, 32, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hasUnread ? '#efb062' : '#d8d5ce';
    ctx.stroke();

    // Center presence dot (sage green if partner online, soft gray otherwise)
    ctx.beginPath();
    ctx.arc(32, 32, 5, 0, Math.PI * 2);
    ctx.fillStyle = partnerOnline ? '#68b47c' : '#c6c3bb';
    ctx.fill();

    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = canvas.toDataURL('image/png');
  }

  // ---------------- Setup View ----------------
  let pendingRoom = '';

  function renderSetupLinks(room) {
    pendingRoom = room;
    const urlA = buildRoleUrl(room, 'a');
    const urlB = buildRoleUrl(room, 'b');

    els.openLinkA.href = urlA;
    els.openLinkB.href = urlB;
    els.setupRoomPreview.textContent = `room · ${room.slice(0, 6)}…`;

    els.copyLinkA.onclick = () => copyText(urlA, '已复制你的专属链接');
    els.copyLinkB.onclick = () => copyText(urlB, '已复制对方链接，发给 TA 即可');
  }

  function showSetupView() {
    els.appView.classList.add('hidden');
    els.setupView.classList.remove('hidden');
    renderSetupLinks(generateRoomCode());
    updateTabIndicator(false);
  }

  els.regenRoom.addEventListener('click', () => {
    renderSetupLinks(generateRoomCode());
    showToast('已生成新的专属密钥');
  });

  // ---------------- App State & Sync ----------------
  let activeRoute = null;
  let mqttClient = null;
  let mqttClientId = '';
  let partnerClientId = null;
  let heartbeatTimer = null;
  let dayRolloverTimer = null;
  let activeDayKey = todayStr();
  let bcChannel = null;
  let pipWindow = null;
  let suppressClickUntil = 0;
  let lastRenderedBadgeCount = 0;
  const seenMsgIds = new Set();
  const liveReceivedTs = new Set();

  const calicoRenderer =
    els.catCanvas && typeof window.createCalicoRenderer === 'function'
      ? window.createCalicoRenderer(els.catCanvas)
      : null;

  const luckRenderer =
    els.luckCanvas && typeof window.createLuckRenderer === 'function'
      ? window.createLuckRenderer(els.luckCanvas)
      : null;

  const djRenderer =
    els.djCanvas && typeof window.createDJRenderer === 'function'
      ? window.createDJRenderer(els.djCanvas)
      : null;

  const tennisRenderer =
    els.tennisCanvas && typeof window.createTennisRenderer === 'function'
      ? window.createTennisRenderer(els.tennisCanvas)
      : null;

  const rallyRenderer =
    els.rallyCanvas && typeof window.createRallyRenderer === 'function'
      ? window.createRallyRenderer(els.rallyCanvas)
      : null;

  const rpsRenderer =
    els.rpsCanvas && typeof window.createRpsRenderer === 'function'
      ? window.createRpsRenderer(els.rpsCanvas)
      : null;

  const dartsRenderer =
    els.dartsCanvas && typeof window.createDartsRenderer === 'function'
      ? window.createDartsRenderer(els.dartsCanvas)
      : null;

  const weatherRenderer =
    els.weatherCanvas && typeof window.createWeatherRenderer === 'function'
      ? window.createWeatherRenderer(els.weatherCanvas)
      : null;

  const fishingRenderer =
    els.fishingCanvas && typeof window.createIceFishingRenderer === 'function'
      ? window.createIceFishingRenderer(els.fishingCanvas)
      : null;

  const rainbowRenderer =
    els.rainbowCanvas && typeof window.createRainbowRenderer === 'function'
      ? window.createRainbowRenderer(els.rainbowCanvas)
      : null;

  const heartRenderer =
    els.heartCanvas && typeof window.createHeartChargeRenderer === 'function'
      ? window.createHeartChargeRenderer(els.heartCanvas)
      : null;

  const sunsetRenderer =
    els.sunsetCanvas && typeof window.createSunset400Renderer === 'function'
      ? window.createSunset400Renderer(els.sunsetCanvas, {
          onDayLabel: (text) => {
            if (!els.storyDay) return;
            els.storyDay.textContent = text || '';
            els.lampWidget.classList.toggle('show-story-day', Boolean(text));
          },
        })
      : null;

  const kunkunRenderer =
    els.kunkunCanvas && typeof window.createKunkunRenderer === 'function'
      ? window.createKunkunRenderer(els.kunkunCanvas)
      : null;

  const christmasRenderer =
    els.christmasCanvas && typeof window.createChristmasRenderer === 'function'
      ? window.createChristmasRenderer(els.christmasCanvas)
      : null;

  const newyear2027Renderer =
    els.newyear2027Canvas && typeof window.createNewYear2027Renderer === 'function'
      ? window.createNewYear2027Renderer(els.newyear2027Canvas)
      : null;

  const auraRenderer =
    els.auraCanvas && typeof window.createAuraParticleRenderer === 'function'
      ? window.createAuraParticleRenderer(els.auraCanvas)
      : null;

  function getAvailableThemes() {
    return Array.isArray(window.DOT_THEMES) && window.DOT_THEMES.length
      ? window.DOT_THEMES
      : [{ id: 'minimal', name: '极简小点' }];
  }

  function loadInitialTheme() {
    const validIds = new Set(getAvailableThemes().map((t) => t.id));
    if (window.__DOT_INITIAL_THEME__ && validIds.has(window.__DOT_INITIAL_THEME__)) {
      return window.__DOT_INITIAL_THEME__;
    }
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved && validIds.has(saved)) return saved;
    } catch {
      // ignore
    }
    return 'minimal';
  }

  // ---------------- Native macOS App Bridge ----------------
  const isNativeWidget =
    Boolean(window.__DOT_NATIVE_WIDGET__) ||
    new URLSearchParams(window.location.search).get('mode') === 'widget' ||
    new URLSearchParams(window.location.hash.replace(/^#/, '')).get('mode') === 'widget';

  if (isNativeWidget) {
    document.documentElement.classList.add('is-native-widget');
    document.body.classList.add('is-native-widget');
  }

  window.dotNativeHover = (insideBtn, insideWidget = insideBtn) => {
    els.missBtn.classList.toggle('is-native-hover', Boolean(insideBtn));
    els.lampWidget.classList.toggle('is-btn-hover', Boolean(insideBtn));
    els.lampWidget.classList.toggle('is-widget-hover', Boolean(insideWidget));
    if (!insideBtn && els.lampWidget.classList.contains('fishing-fresh')) {
      els.lampWidget.classList.remove('fishing-fresh');
    }
  };

  window.dotSuppressNextClick = (ms = 260) => {
    suppressClickUntil = Date.now() + ms;
  };

  window.dotSetTheme = (themeId) => {
    const valid = getAvailableThemes().some((t) => t.id === themeId);
    if (!valid) return;
    state.theme = themeId;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
    renderWidget();
  };

  window.dotSetUpdateAvailable = (available, remoteVersion = '') => {
    state.updateAvailable = Boolean(available);
    state.remoteVersion = remoteVersion || '';
    if (els.updateDot) {
      els.updateDot.title = state.remoteVersion
        ? `发现新版本 v${state.remoteVersion}（右键菜单升级）`
        : '发现新版本（右键菜单升级）';
    }
    renderWidget();
  };

  let whisperOverride = '';
  let whisperTimer = null;

  function flashWhisper(msg, durationMs = 1700) {
    whisperOverride = msg || '';
    clearTimeout(whisperTimer);
    if (!whisperOverride) {
      els.lampWidget.classList.remove('show-whisper');
      els.whisperText.textContent = buildFooterStats();
      return;
    }
    els.whisperText.textContent = whisperOverride;
    els.lampWidget.classList.add('show-whisper');
    whisperTimer = setTimeout(() => {
      whisperOverride = '';
      els.lampWidget.classList.remove('show-whisper');
      els.whisperText.textContent = buildFooterStats();
    }, durationMs);
  }

  function splitGraphemes(str) {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
      return Array.from(seg.segment(str), (s) => s.segment);
    }
    return Array.from(str);
  }

  function parseMoodInput(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) {
      return { ok: false, error: '请输入 1 个 Emoji 或最多 5 个英文字符' };
    }
    if (/^[\x20-\x7E]+$/.test(trimmed)) {
      if (trimmed.length <= 5 && /^[A-Za-z0-9!?.~+\-_@#*&' ]{1,5}$/.test(trimmed)) {
        return { ok: true, value: trimmed, isText: true };
      }
      return { ok: false, error: '自定义英文最多 5 个字符' };
    }
    const graphemes = splitGraphemes(trimmed);
    if (
      graphemes.length === 1 &&
      /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(graphemes[0])
    ) {
      return { ok: true, value: graphemes[0], isText: false };
    }
    return { ok: false, error: '请输入 1 个 Emoji 或最多 5 个英文字符' };
  }

  function findPresetLabel(value) {
    const found = MOOD_PRESETS.find((p) => p.emoji === value);
    return found ? found.name : value;
  }

  window.dotSetMood = (rawValue, customLabel = '') => {
    const parsed = parseMoodInput(rawValue);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    state.myMood = {
      enabled: true,
      value: parsed.value,
      label: customLabel || findPresetLabel(parsed.value),
      updatedAt: Date.now(),
    };
    publishMyMood();
    renderWidget();
    flashWhisper(`我的心情 · ${parsed.value}`);
    return { ok: true, value: parsed.value };
  };

  window.dotClearMood = () => {
    state.myMood = {
      ...state.myMood,
      enabled: false,
      updatedAt: Date.now(),
    };
    publishMyMood();
    renderWidget();
    flashWhisper('心情已关闭');
  };

  window.dotToggleMood = () => {
    if (state.myMood.enabled) {
      window.dotClearMood();
      return;
    }
    const fallbackVal = parseMoodInput(state.myMood.value).ok ? state.myMood.value : '😊';
    const fallbackLabel = state.myMood.label || findPresetLabel(fallbackVal);
    state.myMood = {
      enabled: true,
      value: fallbackVal,
      label: fallbackLabel,
      updatedAt: Date.now(),
    };
    publishMyMood();
    renderWidget();
    flashWhisper(`我的心情 · ${fallbackVal}`);
  };

  window.dotSetShowPartnerMood = (enabled) => {
    state.showPartnerMood = Boolean(enabled);
    try {
      localStorage.setItem(SHOW_PARTNER_MOOD_KEY, state.showPartnerMood ? '1' : '0');
    } catch {
      // ignore
    }
    renderWidget();
    flashWhisper(state.showPartnerMood ? '已显示 TA 的心情' : '已隐藏 TA 的心情');
  };

  window.dotSetReceiveThemeAnim = (enabled) => {
    state.receiveThemeAnim = Boolean(enabled);
    try {
      localStorage.setItem(RECV_ANIM_KEY, state.receiveThemeAnim ? '1' : '0');
    } catch {
      // ignore
    }
    renderWidget();
    flashWhisper(state.receiveThemeAnim ? '已开启 TA 的主题动画' : '已关闭 TA 的主题动画');
  };

  // ---------------- Partner Theme Animation Relay ----------------
  function triggerThemeAnimation(themeId) {
    switch (themeId) {
      case 'calico':
        calicoRenderer?.triggerHappy();
        break;
      case 'luck':
        luckRenderer?.triggerSpin();
        break;
      case 'dj':
        djRenderer?.triggerScratch();
        break;
      case 'tennis':
        tennisRenderer?.triggerHit();
        break;
      case 'rally':
        // Guest preview only (partner is not on the rally theme): show a ball flying in
        rallyRenderer?.play({ type: 'incoming' });
        break;
      case 'rps':
        rpsRenderer?.play({ type: 'incoming' });
        break;
      case 'rainbow':
        rainbowRenderer?.triggerBloom();
        break;
      case 'heart':
        // Relay always shows the full climax burst (not just one charge step)
        if (heartRenderer?.triggerGuestBurst) {
          heartRenderer.triggerGuestBurst();
        } else {
          heartRenderer?.triggerCharge();
        }
        break;
      case 'sunset':
        sunsetRenderer?.triggerStory();
        break;
      case 'weather':
        weatherRenderer?.triggerMagic();
        break;
      case 'kunkun':
        kunkunRenderer?.triggerPlay();
        break;
      case 'christmas':
        christmasRenderer?.triggerFestive();
        break;
      case 'newyear2027':
        newyear2027Renderer?.triggerCelebrate();
        break;
      default:
        break;
    }
  }

  function isThemeAnimating(themeId) {
    const now = performance.now();
    switch (themeId) {
      case 'calico':
        return Boolean(calicoRenderer && calicoRenderer.happyTick > 0);
      case 'luck':
        return Boolean(luckRenderer && luckRenderer.isAnimating);
      case 'dj':
        return Boolean(djRenderer && djRenderer.scratchActive);
      case 'tennis':
        return Boolean(tennisRenderer && tennisRenderer.isAnimating);
      case 'rally':
        return Boolean(rallyRenderer && rallyRenderer.isAnimating);
      case 'rps':
        return Boolean(rpsRenderer && rpsRenderer.isAnimating);
      case 'rainbow':
        return Boolean(rainbowRenderer && rainbowRenderer.flashUntil > now);
      case 'heart':
        return Boolean(heartRenderer && heartRenderer.isAnimating);
      case 'sunset':
        return Boolean(sunsetRenderer && sunsetRenderer.isPlaying);
      case 'weather':
        return Boolean(weatherRenderer && weatherRenderer.isAnimating);
      case 'kunkun':
        return Boolean(kunkunRenderer && kunkunRenderer.isPlaying);
      case 'christmas':
        return Boolean(christmasRenderer && christmasRenderer.isPlaying);
      case 'newyear2027':
        return Boolean(newyear2027Renderer && newyear2027Renderer.isPlaying);
      default:
        return false;
    }
  }

  function playPartnerThemeAnimation(themeId) {
    if (!state.receiveThemeAnim) return;
    if (!themeId || themeId === 'minimal') return;
    if (!getAvailableThemes().some((t) => t.id === themeId)) return;
    if (guestTheme) return; // Non-interruptible: an incoming partner animation is already playing
    // Rally, RPS, Darts & Fishing have dedicated channels that auto-switch the receiver into the game on live invites
    if (themeId === 'rally' || themeId === 'rps' || themeId === 'darts' || themeId === 'fishing') return;

    if (themeId === state.theme) {
      triggerThemeAnimation(themeId);
      return;
    }

    guestTheme = themeId;
    renderWidget();

    requestAnimationFrame(() => {
      triggerThemeAnimation(themeId);
      const startedAt = Date.now();
      const minShowMs = 1000;
      const holdMs = themeId === 'sunset' ? 3600 : 900;
      let idleSince = 0;

      clearInterval(guestTimer);
      guestTimer = setInterval(() => {
        const nowMs = Date.now();
        const elapsed = nowMs - startedAt;
        if (isThemeAnimating(themeId)) {
          idleSince = 0;
        } else if (!idleSince) {
          idleSince = nowMs;
        }
        const finished = elapsed >= minShowMs && idleSince > 0 && nowMs - idleSince >= holdMs;
        if (finished || elapsed > 20000) {
          clearInterval(guestTimer);
          guestTimer = null;
          guestTheme = '';
          renderWidget();
        }
      }, 150);
    });
  }

  window.dotBeforeQuit = () => {
    if (activeRoute) {
      publishPresence(false);
    }
  };

  function isAwaitingRallyDisplay(activeTheme = guestTheme || state.theme) {
    if (
      activeTheme === 'rally' &&
      Boolean(state.rally) &&
      !state.rally.pending &&
      !state.rally.mustShoot &&
      isAwaitingPartner()
    ) {
      return true;
    }
    if (
      activeTheme === 'rps' &&
      Boolean(state.rps) &&
      !state.rps.pending &&
      isAwaitingRps()
    ) {
      return true;
    }
    if (
      activeTheme === 'darts' &&
      activeRoute &&
      Boolean(state.darts) &&
      (state.darts[activeRoute.role]?.length || 0) >= 3 &&
      (state.darts[activeRoute.partner]?.length || 0) < 3
    ) {
      return true;
    }
    return false;
  }

  function notifyNativeHost() {
    try {
      const handler = window.webkit?.messageHandlers?.dotState;
      if (!handler) return;
      const showUnread = state.hasUnread && !isAwaitingRallyDisplay();
      handler.postMessage({
        unread: showUnread,
        unreadSessions: state.unreadSessionCount,
        online: state.connected && state.partnerOnline,
        connected: state.connected,
        transport: state.transportLabel,
        theme: state.theme,
        themes: getAvailableThemes(),
        version: APP_VERSION,
        stats: buildMenuStats(),
        myMood: { ...state.myMood },
        partnerMood: { ...state.partnerMood },
        moodPresets: MOOD_PRESETS,
        receiveThemeAnim: state.receiveThemeAnim,
        showPartnerMood: state.showPartnerMood,
        myCity: state.myWeather?.city || '',
      });
    } catch {
      // Running in regular browser
    }
  }

  let state = {
    theme: loadInitialTheme(),
    receiveThemeAnim: loadReceiveThemeAnim(),
    showPartnerMood: loadShowPartnerMood(),
    updateAvailable: false,
    remoteVersion: '',
    connected: false,
    transportLabel: '连接中',
    partnerOnline: false,
    rally: defaultRallyState(),
    rps: defaultRpsState(),
    darts: defaultDartsState(),
    myWeather: defaultWeatherObj(),
    partnerWeather: defaultWeatherObj(),
    myMood: {
      enabled: false,
      value: '😊',
      label: '开心',
      updatedAt: 0,
    },
    partnerMood: {
      enabled: false,
      value: '',
      label: '',
      updatedAt: 0,
    },
    myState: {
      day: todayStr(),
      sentToday: 0,
      totalSent: 0,
      lastPingTs: 0,
      lastSeenTs: 0,
      lastPartnerSession: null,
      pings: [],
    },
    partnerState: {
      day: todayStr(),
      sentToday: 0,
      totalSent: 0,
      lastPingTs: 0,
      lastSeenTs: 0,
      pings: [],
    },
    hasUnread: false,
    unreadSessionCount: 0,
    unreadLatestTs: 0,
    unreadFromOffline: false,
    latestPartnerSession: null,
  };

  function storageKey(room, role) {
    return `jkcp_state_${room}_${role}`;
  }

  function moodStorageKey(room, role) {
    return `jkcp_mood_${room}_${role}`;
  }

  function normalizeMoodObj(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const enabled = Boolean(raw.enabled);
    const parsed = parseMoodInput(raw.value);
    const value = parsed.ok ? parsed.value : '';
    const updatedAt = Number(raw.updatedAt || 0);
    return {
      enabled: enabled && Boolean(value),
      value,
      label: String(raw.label || (value ? findPresetLabel(value) : '')),
      updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0,
    };
  }

  function loadLocalMood(room, role) {
    let best = null;
    if (window.__DOT_INITIAL_MOOD__) {
      const init = normalizeMoodObj(window.__DOT_INITIAL_MOOD__);
      if (init && (init.value || init.updatedAt > 0)) {
        best = init;
      }
    }
    try {
      const raw = localStorage.getItem(moodStorageKey(room, role));
      if (raw) {
        const parsed = normalizeMoodObj(JSON.parse(raw));
        if (parsed && (!best || parsed.updatedAt >= best.updatedAt)) {
          best = parsed;
        }
      }
    } catch {
      // Ignore corrupted localStorage
    }
    if (best) {
      state.myMood = {
        enabled: best.enabled,
        value: best.value || '😊',
        label: best.label || findPresetLabel(best.value || '😊'),
        updatedAt: best.updatedAt,
      };
    }
  }

  function saveLocalMood() {
    if (!activeRoute) return;
    try {
      localStorage.setItem(moodStorageKey(activeRoute.room, activeRoute.role), JSON.stringify(state.myMood));
    } catch {
      // Ignore storage quota issues
    }
  }

  function loadLocalState(room, role) {
    try {
      const raw = localStorage.getItem(storageKey(room, role));
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const today = todayStr();
      const sentToday = parsed.day === today ? Number(parsed.sentToday || 0) : 0;
      const pings = Array.isArray(parsed.pings) ? parsed.pings.slice(-MAX_STORED_PINGS) : [];
      const savedSess = normalizeSessionObj(parsed.lastPartnerSession);
      const todaySess = savedSess && todayStr(savedSess.lastTs) === today ? savedSess : null;
      state.myState = {
        day: today,
        sentToday,
        totalSent: Math.max(Number(parsed.totalSent || 0), sentToday, pings.length),
        lastPingTs: Number(parsed.lastPingTs || 0),
        lastSeenTs: Number(parsed.lastSeenTs || 0),
        lastPartnerSession: todaySess,
        pings,
      };
    } catch {
      // Ignore corrupted localStorage
    }
  }

  function saveLocalState() {
    if (!activeRoute) return;
    try {
      localStorage.setItem(storageKey(activeRoute.room, activeRoute.role), JSON.stringify(state.myState));
    } catch {
      // Ignore storage quota issues
    }
  }

  function normalizeSessionObj(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const lastTs = Number(raw.lastTs || 0);
    const count = Number(raw.count || 0);
    if (!Number.isFinite(lastTs) || lastTs <= 0 || !Number.isFinite(count) || count <= 0) {
      return null;
    }
    return {
      startTs: Number(raw.startTs || lastTs),
      lastTs,
      count,
    };
  }

  function normalizeRemoteState(raw) {
    const today = todayStr();
    const pings = Array.isArray(raw?.pings)
      ? raw.pings.map(Number).filter((n) => Number.isFinite(n) && n > 0).slice(-MAX_STORED_PINGS)
      : [];
    const lastPingTs = Number(raw?.lastPingTs || 0);
    if (lastPingTs > 0 && !pings.includes(lastPingTs)) {
      pings.push(lastPingTs);
    }
    pings.sort((a, b) => a - b);
    const sentToday = raw?.day === today ? Number(raw?.sentToday || 0) : 0;
    return {
      day: raw?.day || today,
      sentToday,
      totalSent: Math.max(Number(raw?.totalSent || 0), sentToday, pings.length),
      lastPingTs,
      lastSeenTs: Number(raw?.lastSeenTs || 0),
      lastPartnerSession: normalizeSessionObj(raw?.lastPartnerSession),
      pings: pings.slice(-MAX_STORED_PINGS),
    };
  }

  // Group sorted timestamps into sessions: a gap > 5 minutes starts a new session
  function groupIntoSessions(timestamps) {
    if (!Array.isArray(timestamps) || timestamps.length === 0) return [];
    const sorted = [...timestamps].sort((a, b) => a - b);
    const sessions = [];
    let current = { startTs: sorted[0], lastTs: sorted[0], count: 1 };
    for (let i = 1; i < sorted.length; i++) {
      const ts = sorted[i];
      if (ts - current.lastTs > SESSION_GAP_MS) {
        sessions.push(current);
        current = { startTs: ts, lastTs: ts, count: 1 };
      } else {
        current.lastTs = ts;
        current.count += 1;
      }
    }
    sessions.push(current);
    return sessions;
  }

  // Top label: MY clicks sent to partner TODAY (resets at 00:00 UTC+8 to stay in sync with calendar)
  function buildTopStats() {
    const today = todayStr();
    const myToday = state.myState.day === today ? (state.myState.sentToday || 0) : 0;
    return myToday > 0 ? `发 ${myToday}` : '';
  }

  // Right-click menu status: clicks RECEIVED from partner TODAY + today's latest incoming session
  function buildMenuStats() {
    const today = todayStr();
    const receivedToday = state.partnerState.day === today ? (state.partnerState.sentToday || 0) : 0;
    const parts = [];
    if (receivedToday > 0) {
      parts.push(`今日收到 ${receivedToday}次`);
    }
    const footer = buildFooterStats();
    if (footer) {
      parts.push(footer);
    }
    return parts.join(' · ');
  }

  // Bottom label: partner's incoming session time & count (clears yesterday's read session at 00:00 UTC+8)
  function buildFooterStats() {
    const today = todayStr();
    const sess = state.latestPartnerSession;
    if (state.hasUnread && sess && sess.lastTs > 0) {
      return `${formatTime(sess.lastTs)} · ${sess.count}次`;
    }
    if (sess && sess.lastTs > 0 && todayStr(sess.lastTs) === today) {
      return `${formatTime(sess.lastTs)} · ${sess.count}次`;
    }
    return '';
  }

  function checkDayRollover() {
    const today = todayStr();
    if (today === activeDayKey) return;
    activeDayKey = today;

    if (state.myState.day !== today) {
      state.myState.day = today;
      state.myState.sentToday = 0;
    }
    if (state.myState.lastPartnerSession && todayStr(state.myState.lastPartnerSession.lastTs) !== today) {
      state.myState.lastPartnerSession = null;
    }
    if (state.partnerState.day !== today) {
      state.partnerState.day = today;
      state.partnerState.sentToday = 0;
    }
    saveLocalState();
    recomputeUnread();
  }

  function startDayRolloverWatcher() {
    if (dayRolloverTimer) clearInterval(dayRolloverTimer);
    activeDayKey = todayStr();
    dayRolloverTimer = setInterval(checkDayRollover, 30000);
  }

  function recomputeUnread() {
    const today = todayStr();
    const lastSeen = state.myState.lastSeenTs || 0;
    const unreadPings = state.partnerState.pings.filter((ts) => ts > lastSeen);
    const unreadSessions = groupIntoSessions(unreadPings);

    state.unreadSessionCount = unreadSessions.length;
    state.hasUnread = unreadSessions.length > 0;
    state.unreadLatestTs = unreadPings.length ? unreadPings[unreadPings.length - 1] : 0;
    state.unreadFromOffline = unreadPings.some((ts) => !liveReceivedTs.has(ts));

    if (unreadSessions.length > 0) {
      // Active incoming session strictly since my last reply
      state.latestPartnerSession = unreadSessions[unreadSessions.length - 1];
    } else if (
      state.myState.lastPartnerSession &&
      todayStr(state.myState.lastPartnerSession.lastTs) === today
    ) {
      // Preserve today's replied session count until UTC+8 midnight
      state.latestPartnerSession = state.myState.lastPartnerSession;
    } else {
      const todayPartnerPings = state.partnerState.pings.filter((ts) => todayStr(ts) === today);
      const todaySessions = groupIntoSessions(todayPartnerPings);
      state.latestPartnerSession = todaySessions.length
        ? todaySessions[todaySessions.length - 1]
        : null;
    }

    renderWidget();
  }

  function spawnRipple(variant = 'sent') {
    const doc = els.lampWidget.ownerDocument || document;
    const el = doc.createElement('span');
    el.className = `ripple ${variant}`;
    els.rippleLayer.appendChild(el);
    setTimeout(() => el.remove(), 2000);

    if (variant === 'resonance') {
      setTimeout(() => {
        const second = doc.createElement('span');
        second.className = 'ripple resonance';
        els.rippleLayer.appendChild(second);
        setTimeout(() => second.remove(), 2000);
      }, 240);
    }
  }

  function renderWidget() {
    const activeTheme = guestTheme || state.theme;
    const showUnread = state.hasUnread && !isAwaitingRallyDisplay(activeTheme);
    els.lampWidget.dataset.theme = activeTheme;
    els.lampWidget.classList.toggle('is-guest-theme', Boolean(guestTheme));
    els.lampWidget.dataset.unread = String(showUnread);
    els.lampWidget.dataset.update = String(state.updateAvailable);
    els.lampWidget.dataset.connected = String(state.connected);
    els.lampWidget.dataset.online = String(state.partnerOnline);
    els.lampWidget.dataset.myMood = String(Boolean(state.myMood.enabled && state.myMood.value));

    if (els.onlineDot) {
      els.onlineDot.title = !state.connected
        ? '连接中'
        : state.partnerOnline
          ? 'TA 在线'
          : 'TA 离开中';
    }

    if (els.moodToggleBtn) {
      els.moodToggleBtn.title = state.myMood.enabled && state.myMood.value
        ? `我的心情：${state.myMood.value} ${state.myMood.label || ''}（点击关闭，右键切换）`.trim()
        : `我的心情已关闭（点击开启 ${state.myMood.value || '😊'}，右键切换）`;
    }

    if (els.moodBadge) {
      if (state.showPartnerMood && state.partnerMood.enabled && state.partnerMood.value) {
        const isText = /^[\x20-\x7E]+$/.test(state.partnerMood.value);
        els.moodBadge.textContent = state.partnerMood.value;
        els.moodBadge.classList.toggle('is-text', isText);
        els.moodBadge.classList.remove('hidden');
      } else {
        els.moodBadge.textContent = '';
        els.moodBadge.classList.remove('is-text');
        els.moodBadge.classList.add('hidden');
      }
    }

    if (calicoRenderer) {
      calicoRenderer.setState({
        active: activeTheme === 'calico',
        online: state.connected && state.partnerOnline,
        unread: state.hasUnread,
      });
    }

    if (luckRenderer) {
      luckRenderer.setState({
        active: activeTheme === 'luck',
      });
    }

    if (djRenderer) {
      djRenderer.setState({
        active: activeTheme === 'dj',
        online: state.connected && state.partnerOnline,
        unread: state.hasUnread,
      });
    }

    if (tennisRenderer) {
      tennisRenderer.setState({
        active: activeTheme === 'tennis',
      });
    }

    if (rallyRenderer) {
      rallyRenderer.setState({
        active: activeTheme === 'rally',
        incoming: Boolean(state.rally && state.rally.pending),
      });
    }

    if (rpsRenderer) {
      rpsRenderer.setState({
        active: activeTheme === 'rps',
        incoming: Boolean(state.rps && state.rps.pending),
        myMove: state.rps && isAwaitingRps() ? state.rps.myMove : '',
      });
    }

    if (dartsRenderer) {
      dartsRenderer.setState({
        active: activeTheme === 'darts',
        darts: buildRenderedDarts(),
      });
    }

    if (weatherRenderer) {
      weatherRenderer.setState({
        active: activeTheme === 'weather',
        weather: getDisplayedWeather(),
      });
    }

    if (fishingRenderer) {
      fishingRenderer.setState({
        active: activeTheme === 'fishing',
        viewState: {
          phase: fishState.phase,
          progress: fishState.progress,
          struggling: fishState.struggling,
          cthulhu: Boolean(fishState.fish?.cthulhu),
          fish: fishState.fish,
          clicksLeft: Math.max(0, fishMaxClicks(fishState.fish) - fishState.clicks),
        },
      });
    }

    if (rainbowRenderer) {
      rainbowRenderer.setState({
        active: activeTheme === 'rainbow',
        unread: state.hasUnread,
      });
    }

    if (heartRenderer) {
      heartRenderer.setState({
        active: activeTheme === 'heart',
      });
    }

    if (sunsetRenderer) {
      sunsetRenderer.setState({
        active: activeTheme === 'sunset',
      });
    }

    if (kunkunRenderer) {
      kunkunRenderer.setState({
        active: activeTheme === 'kunkun',
      });
    }

    if (christmasRenderer) {
      christmasRenderer.setState({
        active: activeTheme === 'christmas',
      });
    }

    if (newyear2027Renderer) {
      newyear2027Renderer.setState({
        active: activeTheme === 'newyear2027',
      });
    }

    if (auraRenderer) {
      auraRenderer.setUnread(showUnread);
    }

    els.topStat.textContent = buildTopStats();
    els.whisperText.textContent = whisperOverride || buildFooterStats();
    updateTabIndicator(showUnread, state.connected && state.partnerOnline);
    renderGameUI(activeTheme);
    notifyNativeHost();
  }

  // ---------------- Messaging Layer (MQTT + BroadcastChannel deduped) ----------------
  function topicsFor(room) {
    return {
      all: `${TOPIC_PREFIX}/${room}/#`,
      ping: `${TOPIC_PREFIX}/${room}/ping`,
      probe: `${TOPIC_PREFIX}/${room}/probe`,
      myState: `${TOPIC_PREFIX}/${room}/state/${activeRoute.role}`,
      partnerState: `${TOPIC_PREFIX}/${room}/state/${activeRoute.partner}`,
      myMood: `${TOPIC_PREFIX}/${room}/mood/${activeRoute.role}`,
      partnerMood: `${TOPIC_PREFIX}/${room}/mood/${activeRoute.partner}`,
      myRally: `${TOPIC_PREFIX}/${room}/rally/${activeRoute.role}`,
      partnerRally: `${TOPIC_PREFIX}/${room}/rally/${activeRoute.partner}`,
      myRps: `${TOPIC_PREFIX}/${room}/rps/${activeRoute.role}`,
      partnerRps: `${TOPIC_PREFIX}/${room}/rps/${activeRoute.partner}`,
      myDarts: `${TOPIC_PREFIX}/${room}/darts/${activeRoute.role}`,
      partnerDarts: `${TOPIC_PREFIX}/${room}/darts/${activeRoute.partner}`,
      myWeather: `${TOPIC_PREFIX}/${room}/weather/${activeRoute.role}`,
      partnerWeather: `${TOPIC_PREFIX}/${room}/weather/${activeRoute.partner}`,
      myFishing: `${TOPIC_PREFIX}/${room}/fishing/${activeRoute.role}`,
      partnerFishing: `${TOPIC_PREFIX}/${room}/fishing/${activeRoute.partner}`,
      myArena: `${TOPIC_PREFIX}/${room}/arena/${activeRoute.role}`,
      partnerArena: `${TOPIC_PREFIX}/${room}/arena/${activeRoute.partner}`,
      mySpecialEvents: `${TOPIC_PREFIX}/${room}/special-events/${activeRoute.role}`,
      partnerSpecialEvents: `${TOPIC_PREFIX}/${room}/special-events/${activeRoute.partner}`,
      triggerSpecialEvent: `${TOPIC_PREFIX}/${room}/special-trigger`,
      myPresence: `${TOPIC_PREFIX}/${room}/presence/${activeRoute.role}`,
      partnerPresence: `${TOPIC_PREFIX}/${room}/presence/${activeRoute.partner}`,
    };
  }

  function publishMyMood() {
    saveLocalMood();
    if (!activeRoute) return;
    const payload = JSON.stringify(state.myMood);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myMood, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'mood', from: activeRoute.role, data: state.myMood });
    }
  }

  function handleIncomingMood(fromRole, rawData) {
    const normalized = normalizeMoodObj(rawData);
    if (!normalized) return;
    if (fromRole === activeRoute.partner) {
      if (normalized.updatedAt >= state.partnerMood.updatedAt || state.partnerMood.updatedAt === 0) {
        state.partnerMood = normalized;
        renderWidget();
      }
    } else if (fromRole === activeRoute.role) {
      if (normalized.updatedAt > state.myMood.updatedAt) {
        state.myMood = {
          enabled: normalized.enabled,
          value: normalized.value || state.myMood.value || '😊',
          label: normalized.label || findPresetLabel(normalized.value || state.myMood.value || '😊'),
          updatedAt: normalized.updatedAt,
        };
        saveLocalMood();
        renderWidget();
      }
    }
  }

  function publishMyState() {
    saveLocalState();
    const payload = JSON.stringify(state.myState);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myState, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'state', from: activeRoute.role, data: state.myState });
    }
  }

  function publishPresence(online) {
    const payload = JSON.stringify({ online, clientId: mqttClientId, ts: Date.now() });
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myPresence, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'presence', from: activeRoute.role, online, clientId: mqttClientId });
    }
  }

  function publishProbe() {
    if (!activeRoute) return;
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(
        topicsFor(activeRoute.room).probe,
        JSON.stringify({ from: activeRoute.role, clientId: mqttClientId, ts: Date.now() }),
        { qos: 0, retain: false }
      );
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'who-is-there', from: activeRoute.role, clientId: mqttClientId });
    }
  }

  function startHeartbeat() {
    stopHeartbeat();
    heartbeatTimer = setInterval(() => {
      if (mqttClient && mqttClient.connected && activeRoute) {
        publishPresence(true);
      }
    }, 25000);
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function handleIncomingPing(msg) {
    if (!msg || msg.from !== activeRoute.partner) return;
    if (msg.id && seenMsgIds.has(msg.id)) return;
    if (msg.id) {
      seenMsgIds.add(msg.id);
      if (seenMsgIds.size > 100) {
        const first = seenMsgIds.values().next().value;
        seenMsgIds.delete(first);
      }
    }

    const ts = Number(msg.ts || Date.now());
    liveReceivedTs.add(ts);
    state.partnerOnline = true;
    const today = todayStr(ts);
    if (state.partnerState.day !== today) {
      state.partnerState.day = today;
      state.partnerState.sentToday = 0;
    }
    if (typeof msg.sentToday === 'number' && msg.day === today) {
      state.partnerState.sentToday = Math.max(state.partnerState.sentToday, msg.sentToday);
    } else if (today === todayStr()) {
      state.partnerState.sentToday += 1;
    }
    if (typeof msg.totalSent === 'number') {
      state.partnerState.totalSent = Math.max(state.partnerState.totalSent || 0, msg.totalSent);
    } else {
      state.partnerState.totalSent = (state.partnerState.totalSent || 0) + 1;
    }
    state.partnerState.lastPingTs = Math.max(state.partnerState.lastPingTs, ts);
    if (!state.partnerState.pings.includes(ts)) {
      state.partnerState.pings.push(ts);
      state.partnerState.pings = state.partnerState.pings.slice(-MAX_STORED_PINGS);
    }

    recomputeUnread();
    spawnRipple(msg.isReply ? 'resonance' : 'received');

    // Real-time only: replay the partner's theme animation on my Dot (never for stale/offline backlog)
    const isLive = Math.abs(Date.now() - ts) <= LIVE_PING_WINDOW_MS;
    if (isLive && typeof msg.theme === 'string') {
      playPartnerThemeAnimation(msg.theme);
    }

    // Idempotently persist incoming ping to Supabase / local history too
    window.DotHistorySync?.recordPing({
      room: activeRoute.room,
      sender: activeRoute.partner,
      ts,
      id: msg.id || `${activeRoute.partner}_${ts}`,
    });
  }

  function handleIncomingState(fromRole, rawData) {
    const normalized = normalizeRemoteState(rawData);
    if (fromRole === activeRoute.partner) {
      // Merge partner pings without losing newer live events
      const mergedPings = Array.from(new Set([...state.partnerState.pings, ...normalized.pings]))
        .sort((a, b) => a - b)
        .slice(-MAX_STORED_PINGS);
      const today = todayStr();
      state.partnerState = {
        day: today,
        sentToday: Math.max(
          state.partnerState.day === today ? state.partnerState.sentToday : 0,
          normalized.day === today ? normalized.sentToday : 0
        ),
        totalSent: Math.max(state.partnerState.totalSent || 0, normalized.totalSent || 0),
        lastPingTs: Math.max(state.partnerState.lastPingTs, normalized.lastPingTs),
        lastSeenTs: Math.max(state.partnerState.lastSeenTs, normalized.lastSeenTs),
        pings: mergedPings,
      };
      recomputeUnread();
    } else if (fromRole === activeRoute.role) {
      // Sync own state across tabs / reloads
      const today = todayStr();
      const mergedPings = Array.from(new Set([...state.myState.pings, ...normalized.pings]))
        .sort((a, b) => a - b)
        .slice(-MAX_STORED_PINGS);
      const newerSavedSession =
        (normalized.lastPartnerSession?.lastTs || 0) >= (state.myState.lastPartnerSession?.lastTs || 0)
          ? (normalized.lastPartnerSession || state.myState.lastPartnerSession)
          : state.myState.lastPartnerSession;
      state.myState = {
        day: today,
        sentToday: Math.max(
          state.myState.day === today ? state.myState.sentToday : 0,
          normalized.day === today ? normalized.sentToday : 0
        ),
        totalSent: Math.max(state.myState.totalSent || 0, normalized.totalSent || 0),
        lastPingTs: Math.max(state.myState.lastPingTs, normalized.lastPingTs),
        lastSeenTs: Math.max(state.myState.lastSeenTs, normalized.lastSeenTs),
        lastPartnerSession: newerSavedSession,
        pings: mergedPings,
      };
      saveLocalState();
      recomputeUnread();
    }
  }

  // ---------------- Tennis Rally (网球对打) ----------------
  // flat beats slice, slice beats topspin, topspin beats flat. Incoming shot types stay hidden until resolved.
  const RALLY_BEATS = { flat: 'slice', slice: 'topspin', topspin: 'flat' };
  const RALLY_LABELS = { flat: '平', slice: '削', topspin: '旋' };
  const RALLY_NAMES = { flat: '平击', slice: '削球', topspin: '上旋' };
  const RALLY_POINT_NAMES = ['0', '15', '30', '40'];
  const RALLY_AWAIT_TIMEOUT_MS = 30 * 60 * 1000;
  let rallyLabelShown = false;
  let rallyAutoPickTimer = null;

  function defaultRallyState() {
    return {
      score: { a: { p: 0, g: 0 }, b: { p: 0, g: 0 } },
      pending: null, // { id, shot, ts } — partner's hidden ball waiting for my return
      mustShoot: false, // after a tie, I keep the rally going with a fresh shot
      awaitingSince: 0, // I hit; waiting for partner
      processed: [],
    };
  }

  function rallyStorageKey(room, role) {
    return `jkcp_rally_${room}_${role}`;
  }

  function normalizeRallyScore(raw) {
    const fix = (s) => ({
      p: Math.max(0, Math.floor(Number(s?.p) || 0)),
      g: Math.max(0, Math.floor(Number(s?.g) || 0)),
    });
    return { a: fix(raw?.a), b: fix(raw?.b) };
  }

  function loadRallyState(room, role) {
    state.rally = defaultRallyState();
    try {
      const raw = JSON.parse(localStorage.getItem(rallyStorageKey(room, role)) || 'null');
      if (raw) {
        state.rally.score = normalizeRallyScore(raw.score);
        state.rally.pending = raw.pending && RALLY_BEATS[raw.pending.shot] ? raw.pending : null;
        state.rally.mustShoot = Boolean(raw.mustShoot);
        state.rally.awaitingSince = Number(raw.awaitingSince || 0);
        state.rally.processed = Array.isArray(raw.processed) ? raw.processed.slice(-40) : [];
      }
    } catch {
      // ignore corrupted storage
    }
  }

  function saveRallyState() {
    if (!activeRoute) return;
    try {
      localStorage.setItem(rallyStorageKey(activeRoute.room, activeRoute.role), JSON.stringify(state.rally));
    } catch {
      // ignore
    }
  }

  function isAwaitingPartner() {
    const since = state.rally.awaitingSince || 0;
    return since > 0 && Date.now() - since < RALLY_AWAIT_TIMEOUT_MS;
  }

  function rallyAddPoint(score, winner) {
    const loser = winner === 'a' ? 'b' : 'a';
    score[winner].p += 1;
    const pw = score[winner].p;
    const pl = score[loser].p;
    if (pw >= 4 && pw - pl >= 2) {
      score[winner].g += 1;
      score.a.p = 0;
      score.b.p = 0;
      return winner;
    }
    return '';
  }

  function rallyScoreText(score, gameWinner) {
    const me = activeRoute.role;
    const ta = activeRoute.partner;
    if (gameWinner) {
      return `GAME ${score[me].g}:${score[ta].g}`;
    }
    const pm = score[me].p;
    const pt = score[ta].p;
    if (pm >= 3 && pt >= 3) {
      if (pm === pt) return 'Deuce';
      return pm > pt ? 'Ad 我' : 'Ad TA';
    }
    return `${RALLY_POINT_NAMES[Math.min(pm, 3)]}:${RALLY_POINT_NAMES[Math.min(pt, 3)]}`;
  }

  function rallyResultClip(myShot, theirShot, outcomeMine, score, gameWinner) {
    const outcomeText = outcomeMine === 'win' ? '我得分' : outcomeMine === 'lose' ? 'TA 得分' : '相持！';
    let tone = outcomeMine === 'win' ? 'win' : outcomeMine === 'lose' ? 'lose' : 'tie';
    if (gameWinner) tone = gameWinner === activeRoute.role ? 'game' : 'lose';
    const big = outcomeMine === 'tie' ? rallyScoreText(score, '') : rallyScoreText(score, gameWinner);
    return {
      type: 'result',
      tone,
      lines: [`我${RALLY_LABELS[myShot]} · TA${RALLY_LABELS[theirShot]}`, big, outcomeText],
    };
  }

  function setRallyPicking(on, resetOnly = false) {
    els.lampWidget.classList.toggle('rally-picking', Boolean(on));
    els.lampWidget.classList.toggle('rally-reset-only', Boolean(on && resetOnly));
  }

  function setRpsPicking(on, resetOnly = false) {
    els.lampWidget.classList.toggle('rps-picking', Boolean(on));
    els.lampWidget.classList.toggle('rps-reset-only', Boolean(on && resetOnly));
  }

  function renderGameUI(activeTheme) {
    if (!els.storyDay) return;
    if (activeTheme !== 'rally') setRallyPicking(false);
    if (activeTheme !== 'rps') setRpsPicking(false);
    if (activeTheme !== 'darts') setDartsPicking(false);
    if (activeTheme !== 'fishing') {
      els.lampWidget.classList.remove('fishing-done');
      if (els.fishingStars) {
        els.fishingStars.textContent = '';
        els.fishingStars.classList.remove('is-cthulhu', 'is-visible');
      }
    }

    if (activeTheme !== 'rally' && activeTheme !== 'rps' && activeTheme !== 'darts' && activeTheme !== 'weather' && activeTheme !== 'fishing') {
      if (rallyLabelShown) {
        rallyLabelShown = false;
        if (activeTheme !== 'sunset') {
          els.storyDay.textContent = '';
          els.lampWidget.classList.remove('show-story-day');
        }
      }
      return;
    }

    let label = '';
    if (activeTheme === 'rally') {
      if (state.rally.pending) label = 'TA 来球！选回击';
      else if (state.rally.mustShoot) label = '相持 · 继续击球';
      else if (isAwaitingPartner()) label = '等 TA 回球…';
    } else if (activeTheme === 'rps') {
      if (state.rps.pending) label = 'TA 已出拳！选你的';
      else if (isAwaitingRps()) label = '等 TA 出拳…';
    } else if (activeTheme === 'darts' && activeRoute) {
      const myD = state.darts[activeRoute.role] || [];
      const taD = state.darts[activeRoute.partner] || [];
      const mySum = sumDarts(myD);
      const taSum = sumDarts(taD);
      if (myD.length === 0 && taD.length === 0) {
        label = '按住蓄力丢镖';
      } else if (myD.length < 3) {
        label = `我${mySum} · TA${taSum} (剩${3 - myD.length})`;
      } else if (taD.length < 3) {
        label = `我${mySum} · 等TA(${taD.length}/3)`;
      } else {
        label = `终局 ${mySum} : ${taSum}`;
      }
    } else if (activeTheme === 'weather') {
      const w = getDisplayedWeather();
      if (w.city && typeof w.temp === 'number') {
        label = `${w.city} ${Math.round(w.temp)}° ${w.label}`;
      } else if (w.city) {
        label = `${w.city} · 获取中`;
      } else {
        label = '右键设置城市';
      }
    } else if (activeTheme === 'fishing') {
      const done = fishState.phase === 'caught';
      els.lampWidget.classList.toggle('fishing-done', done);
      if (fishState.phase === 'idle') label = '冰窟垂钓 · 点甩竿';
      else if (fishState.phase === 'waiting') label = '浮标轻晃…';
      else if (fishState.phase === 'fight') {
        const pct = Math.min(99, Math.max(0, Math.round(fishState.progress)));
        if (fishState.fish?.cthulhu) {
          label = fishState.struggling ? `👁️ 深渊拉扯 · ${pct}%` : `👁️ 深渊巨怪 · ${pct}%`;
        } else {
          label = fishState.struggling ? `鱼在拉扯 · ${pct}%` : `连点收线 · ${pct}%`;
        }
      } else if (fishState.phase === 'caught' && fishState.fish) {
        label = fishState.fish.name;
      }
      if (els.fishingStars) {
        if (fishState.phase === 'caught' && fishState.fish) {
          const isEldritch = Boolean(fishState.fish.cthulhu);
          els.fishingStars.textContent = isEldritch
            ? '👁️ 深渊'
            : '★'.repeat(fishState.fish.rarity || 1);
          els.fishingStars.classList.toggle('is-cthulhu', isEldritch);
          els.fishingStars.classList.add('is-visible');
        } else {
          els.fishingStars.textContent = '';
          els.fishingStars.classList.remove('is-cthulhu', 'is-visible');
        }
      }
    }
    els.storyDay.textContent = label;
    els.lampWidget.classList.toggle('show-story-day', Boolean(label));
    rallyLabelShown = true;
  }

  function publishRally(msg) {
    if (!activeRoute) return;
    const payload = JSON.stringify(msg);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myRally, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'rally', from: activeRoute.role, data: msg });
    }
  }

  window.dotResetRally = () => {
    clearTimeout(rallyAutoPickTimer);
    setRallyPicking(false);
    const keepProcessed = state.rally ? state.rally.processed.slice(-20) : [];
    state.rally = defaultRallyState();
    state.rally.processed = keepProcessed;
    rallyRenderer?.clearQueue?.();
    saveRallyState();
    if (activeRoute) {
      publishRally({
        id: generateMsgId(),
        from: activeRoute.role,
        kind: 'reset',
        ts: Date.now(),
      });
    }
    flashWhisper('已重开网球对打');
    renderWidget();
  };

  function handleRallyBallClick() {
    if (els.lampWidget.classList.contains('rally-picking')) {
      setRallyPicking(false);
      return;
    }
    if (rallyRenderer && rallyRenderer.isAnimating) return;
    if (!state.rally.pending && !state.rally.mustShoot && isAwaitingPartner()) {
      setRallyPicking(true, true);
      flashWhisper('等 TA 回球（可点重开）');
      return;
    }
    setRallyPicking(true, false);
  }

  function chooseRallyShot(shot) {
    if (!RALLY_BEATS[shot] || !activeRoute) return;
    setRallyPicking(false);
    clearTimeout(rallyAutoPickTimer);
    if (state.rally.pending) {
      resolveRallyReturn(shot);
    } else {
      sendRallyShot(shot);
    }
  }

  function sendRallyShot(shot) {
    state.rally.mustShoot = false;
    state.rally.awaitingSince = Date.now();
    const msg = {
      id: generateMsgId(),
      from: activeRoute.role,
      kind: 'shot',
      shot,
      score: state.rally.score,
      ts: Date.now(),
    };
    saveRallyState();
    publishRally(msg);
    rallyRenderer?.play({ type: 'hit', shot });
    flashWhisper(`${RALLY_NAMES[shot]}出击！`);
    sendMissYou();
  }

  function resolveRallyReturn(myShot) {
    const theirShot = state.rally.pending.shot;
    let outcome = 'tie';
    if (RALLY_BEATS[myShot] === theirShot) outcome = 'win';
    else if (RALLY_BEATS[theirShot] === myShot) outcome = 'lose';

    const score = normalizeRallyScore(state.rally.score);
    let gameWinner = '';
    if (outcome === 'win') gameWinner = rallyAddPoint(score, activeRoute.role);
    if (outcome === 'lose') gameWinner = rallyAddPoint(score, activeRoute.partner);

    state.rally.score = score;
    state.rally.pending = null;
    state.rally.awaitingSince = 0;
    state.rally.mustShoot = outcome === 'tie';

    const msg = {
      id: generateMsgId(),
      from: activeRoute.role,
      kind: 'result',
      shot: myShot,
      vs: theirShot,
      outcome, // from the sender's (my) perspective
      gameWinner,
      score,
      ts: Date.now(),
    };
    saveRallyState();
    publishRally(msg);
    if (outcome !== 'tie') {
      recordArenaEvent({
        id: `rally_${msg.id}`,
        game: 'rally',
        winner: outcome === 'win' ? activeRoute.role : activeRoute.partner,
        summary: `我${RALLY_LABELS[myShot]} vs TA${RALLY_LABELS[theirShot]} (${rallyScoreText(score, gameWinner)})`,
        aScore: score.a.g,
        bScore: score.b.g,
        gameWinner,
        ts: msg.ts,
      });
    }
    rallyRenderer?.play({ type: 'hit', shot: myShot });
    rallyRenderer?.play(rallyResultClip(myShot, theirShot, outcome, score, gameWinner));
    sendMissYou();

    if (outcome === 'tie') {
      clearTimeout(rallyAutoPickTimer);
      rallyAutoPickTimer = setTimeout(() => {
        if (state.theme === 'rally' && state.rally.mustShoot && !guestTheme) {
          setRallyPicking(true);
        }
      }, 4200);
    }
  }

  const GAME_INVITE_SWITCH_WINDOW_MS = 10 * 60 * 1000;

  function autoSwitchToGameTheme(themeId) {
    if (state.theme === themeId && !guestTheme) return false;
    if (guestTimer) {
      clearInterval(guestTimer);
      guestTimer = null;
    }
    guestTheme = '';
    state.theme = themeId;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
    renderWidget();
    return true;
  }

  function handleRallyMessage(msg) {
    if (!msg || !activeRoute || msg.from !== activeRoute.partner || !msg.id) return;
    if (state.rally.processed.includes(msg.id)) return;
    state.rally.processed.push(msg.id);
    state.rally.processed = state.rally.processed.slice(-40);

    if (msg.score) {
      state.rally.score = normalizeRallyScore(msg.score);
    }
    const ageMs = Math.abs(Date.now() - Number(msg.ts || 0));
    const isLive = ageMs <= LIVE_PING_WINDOW_MS;
    const isFreshInvite = ageMs <= GAME_INVITE_SWITCH_WINDOW_MS;

    if (msg.kind === 'reset') {
      clearTimeout(rallyAutoPickTimer);
      setRallyPicking(false);
      const keepProcessed = state.rally.processed.slice(-40);
      state.rally = defaultRallyState();
      state.rally.processed = keepProcessed;
      rallyRenderer?.clearQueue?.();
      if (isLive && state.theme === 'rally') {
        flashWhisper('TA 重开了网球对打');
      }
    } else if (msg.kind === 'shot' && RALLY_BEATS[msg.shot]) {
      state.rally.pending = { id: msg.id, shot: msg.shot, ts: Number(msg.ts || Date.now()) };
      state.rally.awaitingSince = 0;
      state.rally.mustShoot = false;
      let autoSwitched = false;
      if (isFreshInvite && state.theme !== 'rally') {
        autoSwitched = autoSwitchToGameTheme('rally');
      }
      if (isLive && state.theme === 'rally' && !guestTheme && rallyRenderer) {
        rallyRenderer.play({ type: 'incoming' });
        flashWhisper(autoSwitched ? 'TA 邀你打网球，选回击！' : 'TA 发来一球，选你的回击');
      }
    } else if (msg.kind === 'result' && RALLY_BEATS[msg.shot] && RALLY_BEATS[msg.vs]) {
      state.rally.pending = null;
      state.rally.mustShoot = false;
      // Partner's tie means TA will keep the rally going -> I wait for TA's next ball
      state.rally.awaitingSince = msg.outcome === 'tie' ? Date.now() : 0;
      if (msg.outcome === 'tie') {
        state.myState.lastSeenTs = Math.max(state.myState.lastSeenTs || 0, Number(msg.ts || Date.now()));
        saveLocalState();
      }
      const outcomeMine = msg.outcome === 'win' ? 'lose' : msg.outcome === 'lose' ? 'win' : 'tie';
      if (isLive && state.theme === 'rally' && !guestTheme && rallyRenderer) {
        rallyRenderer.play({ type: 'incoming' });
        rallyRenderer.play(
          rallyResultClip(msg.vs, msg.shot, outcomeMine, state.rally.score, msg.gameWinner || '')
        );
      }
    }
    saveRallyState();
    renderWidget();
  }

  // ---------------- Rock-Paper-Scissors (剪刀石头布) ----------------
  const RPS_BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  const RPS_NAMES = { rock: '石头 ✊', scissors: '剪刀 ✌️', paper: '布 🖐️' };

  function defaultRpsState() {
    return {
      score: { a: 0, b: 0 },
      pending: null, // { id, move, ts } — partner's hidden throw waiting for mine
      myMove: '',
      awaitingSince: 0,
      processed: [],
    };
  }

  function rpsStorageKey(room, role) {
    return `jkcp_rps_${room}_${role}`;
  }

  function normalizeRpsScore(raw) {
    return {
      a: Math.max(0, Math.floor(Number(raw?.a) || 0)),
      b: Math.max(0, Math.floor(Number(raw?.b) || 0)),
    };
  }

  function loadRpsState(room, role) {
    state.rps = defaultRpsState();
    try {
      const raw = JSON.parse(localStorage.getItem(rpsStorageKey(room, role)) || 'null');
      if (raw) {
        state.rps.score = normalizeRpsScore(raw.score);
        state.rps.pending = raw.pending && RPS_BEATS[raw.pending.move] ? raw.pending : null;
        state.rps.myMove = RPS_BEATS[raw.myMove] ? raw.myMove : '';
        state.rps.awaitingSince = Number(raw.awaitingSince || 0);
        state.rps.processed = Array.isArray(raw.processed) ? raw.processed.slice(-40) : [];
      }
    } catch {
      // ignore corrupted storage
    }
  }

  function saveRpsState() {
    if (!activeRoute) return;
    try {
      localStorage.setItem(rpsStorageKey(activeRoute.room, activeRoute.role), JSON.stringify(state.rps));
    } catch {
      // ignore
    }
  }

  function isAwaitingRps() {
    const since = state.rps?.awaitingSince || 0;
    return since > 0 && Date.now() - since < RALLY_AWAIT_TIMEOUT_MS;
  }

  function publishRps(msg) {
    if (!activeRoute) return;
    const payload = JSON.stringify(msg);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myRps, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'rps', from: activeRoute.role, data: msg });
    }
  }

  window.dotResetRps = () => {
    setRpsPicking(false);
    const keepProcessed = state.rps ? state.rps.processed.slice(-20) : [];
    state.rps = defaultRpsState();
    state.rps.processed = keepProcessed;
    rpsRenderer?.clearQueue?.();
    saveRpsState();
    if (activeRoute) {
      publishRps({
        id: generateMsgId(),
        from: activeRoute.role,
        kind: 'reset',
        ts: Date.now(),
      });
    }
    flashWhisper('已重开剪刀石头布');
    renderWidget();
  };

  function handleRpsClick() {
    if (els.lampWidget.classList.contains('rps-picking')) {
      setRpsPicking(false);
      return;
    }
    if (rpsRenderer && rpsRenderer.isAnimating) return;
    if (!state.rps.pending && isAwaitingRps()) {
      setRpsPicking(true, true);
      flashWhisper('等 TA 出拳（可点重开）');
      return;
    }
    setRpsPicking(true, false);
  }

  function rpsRevealClip(myMove, theirMove, outcomeMine, score) {
    const me = activeRoute.role;
    const ta = activeRoute.partner;
    const verdict = outcomeMine === 'win' ? '我赢了！' : outcomeMine === 'lose' ? 'TA 赢了' : '平局！';
    return {
      type: 'reveal',
      myMove,
      theirMove,
      scoreText: `${score[me]} : ${score[ta]}`,
      verdict,
      tone: outcomeMine,
    };
  }

  function chooseRpsMove(move) {
    if (!RPS_BEATS[move] || !activeRoute) return;
    setRpsPicking(false);
    if (state.rps.pending) {
      resolveRpsRound(move, state.rps.pending.move, true);
    } else {
      state.rps.myMove = move;
      state.rps.awaitingSince = Date.now();
      saveRpsState();
      publishRps({
        id: generateMsgId(),
        from: activeRoute.role,
        kind: 'throw',
        move,
        score: state.rps.score,
        ts: Date.now(),
      });
      rpsRenderer?.play({ type: 'throw', move });
      flashWhisper(`已出 ${RPS_NAMES[move]}`);
      sendMissYou();
    }
  }

  function resolveRpsRound(myMove, theirMove, broadcastResult) {
    let outcome = 'tie';
    if (RPS_BEATS[myMove] === theirMove) outcome = 'win';
    else if (RPS_BEATS[theirMove] === myMove) outcome = 'lose';

    const score = normalizeRpsScore(state.rps.score);
    if (outcome === 'win') score[activeRoute.role] += 1;
    if (outcome === 'lose') score[activeRoute.partner] += 1;

    state.rps.score = score;
    state.rps.pending = null;
    state.rps.myMove = '';
    state.rps.awaitingSince = 0;
    saveRpsState();

    if (broadcastResult) {
      const rpsId = generateMsgId();
      const nowTs = Date.now();
      publishRps({
        id: rpsId,
        from: activeRoute.role,
        kind: 'result',
        move: myMove,
        vs: theirMove,
        outcome,
        score,
        ts: nowTs,
      });
      recordArenaEvent({
        id: `rps_${rpsId}`,
        game: 'rps',
        winner: outcome === 'win' ? activeRoute.role : outcome === 'lose' ? activeRoute.partner : 'tie',
        summary: `${myMove} vs ${theirMove} (${score.a}:${score.b})`,
        aScore: score.a,
        bScore: score.b,
        ts: nowTs,
      });
      sendMissYou();
    }

    if (state.theme === 'rps' && !guestTheme && rpsRenderer) {
      rpsRenderer.play(rpsRevealClip(myMove, theirMove, outcome, score));
    }
    renderWidget();
  }

  function handleRpsMessage(msg) {
    if (!msg || !activeRoute || msg.from !== activeRoute.partner || !msg.id) return;
    if (state.rps.processed.includes(msg.id)) return;
    state.rps.processed.push(msg.id);
    state.rps.processed = state.rps.processed.slice(-40);

    const ageMs = Math.abs(Date.now() - Number(msg.ts || 0));
    const isLive = ageMs <= LIVE_PING_WINDOW_MS;
    const isFreshInvite = ageMs <= GAME_INVITE_SWITCH_WINDOW_MS;

    if (msg.kind === 'reset') {
      setRpsPicking(false);
      const keepProcessed = state.rps.processed.slice(-40);
      state.rps = defaultRpsState();
      state.rps.processed = keepProcessed;
      rpsRenderer?.clearQueue?.();
      if (isLive && state.theme === 'rps') {
        flashWhisper('TA 重开了剪刀石头布');
      }
      saveRpsState();
      renderWidget();
      return;
    }

    if (msg.kind === 'throw' && RPS_BEATS[msg.move]) {
      // Simultaneous throw: I already threw -> resolve deterministically on both sides!
      if (isAwaitingRps() && RPS_BEATS[state.rps.myMove]) {
        resolveRpsRound(state.rps.myMove, msg.move, false);
        return;
      }
      if (msg.score) {
        state.rps.score = normalizeRpsScore(msg.score);
      }
      state.rps.pending = { id: msg.id, move: msg.move, ts: Number(msg.ts || Date.now()) };
      state.rps.myMove = '';
      state.rps.awaitingSince = 0;
      let autoSwitched = false;
      if (isFreshInvite && state.theme !== 'rps') {
        autoSwitched = autoSwitchToGameTheme('rps');
      }
      if (isLive && state.theme === 'rps' && !guestTheme && rpsRenderer) {
        rpsRenderer.play({ type: 'incoming' });
        flashWhisper(autoSwitched ? 'TA 邀你猜拳，快出拳！' : 'TA 已出拳，快选你的！');
      }
    } else if (msg.kind === 'result' && RPS_BEATS[msg.move] && RPS_BEATS[msg.vs]) {
      if (msg.score) {
        state.rps.score = normalizeRpsScore(msg.score);
      }
      state.rps.pending = null;
      state.rps.myMove = '';
      state.rps.awaitingSince = 0;
      const outcomeMine = msg.outcome === 'win' ? 'lose' : msg.outcome === 'lose' ? 'win' : 'tie';
      if (isLive && state.theme === 'rps' && !guestTheme && rpsRenderer) {
        rpsRenderer.play(rpsRevealClip(msg.vs, msg.move, outcomeMine, state.rps.score));
      }
    }
    saveRpsState();
    renderWidget();
  }

  // ---------------- Shared Dartboard (丢飞镖: 3 darts each, no waiting!) ----------------
  const DARTS_PER_ROUND = 3;
  let dartChargeActive = false;

  function defaultDartsState() {
    return {
      a: [], // [{ id, nx, ny, score, ts }]
      b: [],
      processed: [],
      resultShownKey: '',
    };
  }

  function dartsStorageKey(room, role) {
    return `jkcp_darts_${room}_${role}`;
  }

  function normalizeDartList(arr) {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((d) => d && typeof d.nx === 'number' && typeof d.ny === 'number')
      .slice(0, DARTS_PER_ROUND)
      .map((d) => ({
        id: String(d.id || generateMsgId()),
        nx: Math.max(-0.96, Math.min(0.96, Number(d.nx))),
        ny: Math.max(-0.96, Math.min(0.96, Number(d.ny))),
        score: Number(d.score) || (window.dotScoreDart ? window.dotScoreDart(d.nx, d.ny) : 6),
        ts: Number(d.ts || Date.now()),
      }));
  }

  function loadDartsState(room, role) {
    state.darts = defaultDartsState();
    try {
      const raw = JSON.parse(localStorage.getItem(dartsStorageKey(room, role)) || 'null');
      if (raw) {
        state.darts.a = normalizeDartList(raw.a);
        state.darts.b = normalizeDartList(raw.b);
        state.darts.processed = Array.isArray(raw.processed) ? raw.processed.slice(-40) : [];
        state.darts.resultShownKey = String(raw.resultShownKey || '');
      }
    } catch {
      // ignore corrupted storage
    }
  }

  function saveDartsState() {
    if (!activeRoute) return;
    try {
      localStorage.setItem(dartsStorageKey(activeRoute.room, activeRoute.role), JSON.stringify(state.darts));
    } catch {
      // ignore
    }
  }

  function sumDarts(list) {
    return (list || []).reduce((acc, d) => acc + (Number(d.score) || 0), 0);
  }

  function buildRenderedDarts() {
    if (!activeRoute || !state.darts) return [];
    const me = activeRoute.role;
    const ta = activeRoute.partner;
    const out = [];
    for (const d of state.darts[ta] || []) {
      out.push({ ...d, mine: false });
    }
    for (const d of state.darts[me] || []) {
      out.push({ ...d, mine: true });
    }
    return out;
  }

  function setDartsPicking(on) {
    els.lampWidget.classList.toggle('darts-picking', Boolean(on));
  }

  function publishDarts(msg) {
    if (!activeRoute) return;
    const payload = JSON.stringify(msg);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myDarts, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'darts', from: activeRoute.role, data: msg });
    }
  }

  function maybeShowDartsRoundResult(delayMs = 700) {
    if (!activeRoute || state.theme !== 'darts' || guestTheme || !dartsRenderer) return;
    const myD = state.darts[activeRoute.role] || [];
    const taD = state.darts[activeRoute.partner] || [];
    if (myD.length < DARTS_PER_ROUND || taD.length < DARTS_PER_ROUND) return;

    const key = `${myD.map((d) => d.id).join(',')}|${taD.map((d) => d.id).join(',')}`;
    if (state.darts.resultShownKey === key) return;
    state.darts.resultShownKey = key;
    saveDartsState();

    const myTotal = sumDarts(myD);
    const theirTotal = sumDarts(taD);
    const tone = myTotal > theirTotal ? 'win' : myTotal < theirTotal ? 'lose' : 'tie';
    const verdict = tone === 'win' ? '我赢了！' : tone === 'lose' ? 'TA 赢了' : '平局！';

    const aTot = sumDarts(state.darts.a);
    const bTot = sumDarts(state.darts.b);
    recordArenaEvent({
      id: `darts_${key}`,
      game: 'darts',
      winner: aTot > bTot ? 'a' : bTot > aTot ? 'b' : 'tie',
      aScore: aTot,
      bScore: bTot,
      summary: `3镖总分 ${aTot} : ${bTot}`,
      ts: Date.now(),
    });

    setTimeout(() => {
      if (state.theme === 'darts' && !guestTheme && dartsRenderer) {
        dartsRenderer.playResult(myTotal, theirTotal, verdict, tone);
      }
    }, delayMs);
  }

  window.dotResetDarts = () => {
    dartChargeActive = false;
    setDartsPicking(false);
    const keepProcessed = state.darts ? state.darts.processed.slice(-20) : [];
    state.darts = defaultDartsState();
    state.darts.processed = keepProcessed;
    dartsRenderer?.clearTransient?.();
    saveDartsState();
    if (activeRoute) {
      publishDarts({
        id: generateMsgId(),
        from: activeRoute.role,
        kind: 'reset',
        ts: Date.now(),
      });
    }
    flashWhisper('已拔镖重开');
    renderWidget();
  };

  function finishDartThrow() {
    if (!dartChargeActive || !activeRoute || !dartsRenderer) return;
    dartChargeActive = false;
    suppressClickUntil = Date.now() + 260;

    const res = dartsRenderer.releaseCharge();
    if (!res) return;

    const myList = state.darts[activeRoute.role] || [];
    if (myList.length >= DARTS_PER_ROUND) return;

    const dart = {
      id: generateMsgId(),
      nx: res.nx,
      ny: res.ny,
      score: res.score,
      ts: Date.now(),
    };
    myList.push(dart);
    state.darts[activeRoute.role] = myList;
    saveDartsState();

    publishDarts({
      id: dart.id,
      from: activeRoute.role,
      kind: 'throw',
      dart,
      list: myList,
      ts: dart.ts,
    });

    dartsRenderer.playThrow({ ...dart, mine: true });
    flashWhisper(dart.score >= 10 ? '🎯 命中红心 +10！' : `扎中 ${dart.score} 分！`);
    sendMissYou();
    maybeShowDartsRoundResult(720);
  }

  function handleDartsMessage(msg) {
    if (!msg || !activeRoute || msg.from !== activeRoute.partner || !msg.id) return;
    if (state.darts.processed.includes(msg.id)) return;
    state.darts.processed.push(msg.id);
    state.darts.processed = state.darts.processed.slice(-40);

    const ageMs = Math.abs(Date.now() - Number(msg.ts || 0));
    const isLive = ageMs <= LIVE_PING_WINDOW_MS;
    const isFreshInvite = ageMs <= GAME_INVITE_SWITCH_WINDOW_MS;

    if (msg.kind === 'reset') {
      dartChargeActive = false;
      setDartsPicking(false);
      const keepProcessed = state.darts.processed.slice(-40);
      state.darts = defaultDartsState();
      state.darts.processed = keepProcessed;
      dartsRenderer?.clearTransient?.();
      if (isLive && state.theme === 'darts') {
        flashWhisper('TA 拔镖重开了');
      }
      saveDartsState();
      renderWidget();
      return;
    }

    if (msg.kind === 'throw' && msg.dart) {
      const normalizedList = Array.isArray(msg.list)
        ? normalizeDartList(msg.list)
        : normalizeDartList([...(state.darts[activeRoute.partner] || []), msg.dart]);
      state.darts[activeRoute.partner] = normalizedList;
      saveDartsState();

      let autoSwitched = false;
      if (isFreshInvite && state.theme !== 'darts') {
        autoSwitched = autoSwitchToGameTheme('darts');
      }
      renderWidget();

      if (isLive && state.theme === 'darts' && !guestTheme && dartsRenderer) {
        const latest = normalizedList[normalizedList.length - 1];
        if (latest) {
          dartsRenderer.playThrow({ ...latest, mine: false });
          flashWhisper(
            autoSwitched
              ? `TA 邀你丢飞镖（+${latest.score}）`
              : `TA 扎中 ${latest.score} 分！`
          );
        }
        maybeShowDartsRoundResult(760);
      }
    }
  }

  // ---------------- Live Weather Globe (Open-Meteo, zero API key) ----------------
  let weatherRefreshTimer = null;

  function defaultWeatherObj() {
    return {
      city: '',
      lat: null,
      lon: null,
      temp: null,
      code: 0,
      isDay: true,
      kind: 'clear',
      label: '晴',
      updatedAt: 0,
    };
  }

  function weatherStorageKey(room, role) {
    return `jkcp_weather_${room}_${role}`;
  }

  function normalizeWeatherObj(raw) {
    if (!raw || typeof raw !== 'object') return defaultWeatherObj();
    const code = Number(raw.code || 0);
    const info = window.dotClassifyWeather ? window.dotClassifyWeather(code) : { kind: 'clear', label: '晴' };
    const isDay = raw.isDay !== undefined ? Boolean(raw.isDay) : true;
    return {
      city: String(raw.city || '').trim(),
      lat: typeof raw.lat === 'number' ? raw.lat : null,
      lon: typeof raw.lon === 'number' ? raw.lon : null,
      temp: typeof raw.temp === 'number' ? raw.temp : null,
      code,
      isDay,
      kind: raw.kind || info.kind,
      label: raw.label || (!isDay && info.kind === 'clear' ? '晴夜' : info.label),
      updatedAt: Number(raw.updatedAt || 0),
    };
  }

  function getDisplayedWeather() {
    if (state.partnerWeather && state.partnerWeather.city) {
      return state.partnerWeather;
    }
    if (state.myWeather && state.myWeather.city) {
      return state.myWeather;
    }
    return defaultWeatherObj();
  }

  function saveLocalWeather() {
    if (!activeRoute) return;
    try {
      localStorage.setItem(weatherStorageKey(activeRoute.room, activeRoute.role), JSON.stringify(state.myWeather));
    } catch {
      // ignore
    }
  }

  function publishMyWeather() {
    saveLocalWeather();
    if (!activeRoute || !state.myWeather.city) return;
    const payload = JSON.stringify(state.myWeather);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myWeather, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'weather', from: activeRoute.role, data: state.myWeather });
    }
  }

  async function fetchWeatherForCoords(city, lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('天气接口暂时不可用');
    const json = await resp.json();
    const cur = json?.current;
    if (!cur) throw new Error('未返回实时天气');
    const code = Number(cur.weather_code || 0);
    const isDay = Number(cur.is_day) === 1;
    const info = window.dotClassifyWeather ? window.dotClassifyWeather(code) : { kind: 'clear', label: '晴' };
    state.myWeather = {
      city,
      lat,
      lon,
      temp: Number(cur.temperature_2m),
      code,
      isDay,
      kind: info.kind,
      label: !isDay && info.kind === 'clear' ? '晴夜' : info.label,
      updatedAt: Date.now(),
    };
    publishMyWeather();
    renderWidget();
    return state.myWeather;
  }

  window.dotSetMyCity = async (rawCity) => {
    const q = String(rawCity || '').trim();
    if (!q) {
      return { ok: false, error: '请输入城市名（如 上海、北京）' };
    }
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=zh&format=json`;
      const resp = await fetch(geoUrl);
      if (!resp.ok) return { ok: false, error: '无法连接天气定位服务' };
      const data = await resp.json();
      const hit = data?.results?.[0];
      if (!hit) return { ok: false, error: `没找到城市「${q}」，请换个常见地名` };
      const cityName = hit.name || q;
      await fetchWeatherForCoords(cityName, hit.latitude, hit.longitude);
      flashWhisper(`${cityName} · ${Math.round(state.myWeather.temp)}° ${state.myWeather.label}`);
      return { ok: true, city: cityName };
    } catch {
      return { ok: false, error: '获取天气失败，请检查网络后重试' };
    }
  };

  function loadLocalWeather(room, role) {
    state.myWeather = defaultWeatherObj();
    state.partnerWeather = defaultWeatherObj();
    try {
      const raw = localStorage.getItem(weatherStorageKey(room, role));
      if (raw) {
        state.myWeather = normalizeWeatherObj(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
    if (!state.myWeather.city && window.__DOT_INITIAL_CITY__) {
      window.dotSetMyCity(window.__DOT_INITIAL_CITY__);
    } else if (state.myWeather.city && typeof state.myWeather.lat === 'number' && typeof state.myWeather.lon === 'number') {
      if (Date.now() - (state.myWeather.updatedAt || 0) > 15 * 60 * 1000) {
        fetchWeatherForCoords(state.myWeather.city, state.myWeather.lat, state.myWeather.lon).catch(() => {});
      }
    }
  }

  function handleIncomingWeather(fromRole, rawData) {
    const normalized = normalizeWeatherObj(rawData);
    if (!normalized.city) return;
    if (fromRole === activeRoute.partner) {
      if (normalized.updatedAt >= state.partnerWeather.updatedAt || !state.partnerWeather.city) {
        state.partnerWeather = normalized;
        renderWidget();
      }
    } else if (fromRole === activeRoute.role) {
      if (normalized.updatedAt > state.myWeather.updatedAt) {
        state.myWeather = normalized;
        saveLocalWeather();
        renderWidget();
      }
    }
  }

  function startWeatherRefreshTimer() {
    if (weatherRefreshTimer) clearInterval(weatherRefreshTimer);
    weatherRefreshTimer = setInterval(() => {
      if (state.myWeather.city && typeof state.myWeather.lat === 'number' && typeof state.myWeather.lon === 'number') {
        fetchWeatherForCoords(state.myWeather.city, state.myWeather.lat, state.myWeather.lon).catch(() => {});
      }
    }, 25 * 60 * 1000);
  }

  // ---------------- Unified Arena Log (Rally + RPS + Darts + Fishing) ----------------
  const MAX_ARENA_EVENTS = 300;
  let arenaEvents = [];

  function arenaStorageKey(room) {
    return `jkcp_arena_${room}`;
  }

  function syncArenaToLocalServer(room, eventsList) {
    if (!room || !Array.isArray(eventsList) || !eventsList.length) return;
    if (window.location.hostname !== '127.0.0.1' && window.location.hostname !== 'localhost') return;
    try {
      fetch(`./api/arena?room=${encodeURIComponent(room)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: eventsList.slice(-MAX_ARENA_EVENTS) }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore
    }
  }

  function loadArenaEvents(room) {
    arenaEvents = [];
    try {
      const raw = JSON.parse(localStorage.getItem(arenaStorageKey(room)) || '[]');
      if (Array.isArray(raw)) {
        arenaEvents = raw.filter((e) => e && e.id && e.game && e.ts).slice(-MAX_ARENA_EVENTS);
      }
    } catch {
      arenaEvents = [];
    }
    if (arenaEvents.length > 0) {
      syncArenaToLocalServer(room, arenaEvents);
    }
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
      fetch(`./api/arena?room=${encodeURIComponent(room)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.events)) {
            handleIncomingArenaLog(data);
          }
        })
        .catch(() => {});
    }
  }

  function saveArenaEvents() {
    if (!activeRoute) return;
    const trimmed = arenaEvents.slice(-MAX_ARENA_EVENTS);
    try {
      localStorage.setItem(arenaStorageKey(activeRoute.room), JSON.stringify(trimmed));
    } catch {
      // ignore
    }
    syncArenaToLocalServer(activeRoute.room, trimmed);
  }

  function publishMyArenaLog() {
    if (!activeRoute) return;
    const payload = JSON.stringify({ from: activeRoute.role, events: arenaEvents.slice(-120) });
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myArena, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'arena', from: activeRoute.role, data: { from: activeRoute.role, events: arenaEvents.slice(-120) } });
    }
  }

  function recordArenaEvent(evt) {
    if (!activeRoute || !evt || !evt.id) return;
    if (arenaEvents.some((e) => e.id === evt.id)) return;
    arenaEvents.push({ ...evt, ts: Number(evt.ts || Date.now()) });
    arenaEvents.sort((a, b) => a.ts - b.ts);
    arenaEvents = arenaEvents.slice(-MAX_ARENA_EVENTS);
    saveArenaEvents();
    publishMyArenaLog();
  }

  function handleIncomingArenaLog(data) {
    if (!data || !Array.isArray(data.events)) return;
    const seen = new Set(arenaEvents.map((e) => e.id));
    let changed = false;
    for (const evt of data.events) {
      if (evt && evt.id && evt.game && evt.ts && !seen.has(evt.id)) {
        seen.add(evt.id);
        arenaEvents.push(evt);
        changed = true;
      }
    }
    if (changed) {
      arenaEvents.sort((a, b) => a.ts - b.ts);
      arenaEvents = arenaEvents.slice(-MAX_ARENA_EVENTS);
      saveArenaEvents();
    }
  }

  // ---------------- Special Events Sync (UTC+8 Fullscreen Fireworks & Lanterns) ----------------
  // Only the creator can see their events in the Studio; partner receives them silently on disk for zero-spoiler surprises!
  window.dotPublishSpecialEvents = (eventsList) => {
    if (!activeRoute || !Array.isArray(eventsList)) return;
    const shared = eventsList
      .filter((e) => e && e.id && e.triggerTs && e.syncPartner !== false && (!e.createdBy || e.createdBy === activeRoute.role))
      .map((e) => ({ ...e, createdBy: activeRoute.role }));
    const payload = JSON.stringify({ from: activeRoute.role, events: shared.slice(-20), ts: Date.now() });
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).mySpecialEvents, payload, { qos: 1, retain: true });
    }
  };

  function syncLocalSpecialEventsToMqtt() {
    if (!activeRoute) return;
    if (window.location.hostname !== '127.0.0.1' && window.location.hostname !== 'localhost') return;
    fetch(`./api/special-events?room=${encodeURIComponent(activeRoute.room)}&viewer=${encodeURIComponent(activeRoute.role)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.events)) {
          const mine = data.events.filter((e) => e && e.syncPartner !== false && (!e.createdBy || e.createdBy === activeRoute.role));
          if (mine.length > 0) {
            window.dotPublishSpecialEvents(mine);
          }
        }
      })
      .catch(() => {});
  }

  const handledSpecialTriggerIds = new Set();

  window.dotTriggerSpecialEventNow = (eventObj) => {
    if (!activeRoute || !eventObj || typeof eventObj !== 'object') return;
    const triggerId = generateMsgId();
    handledSpecialTriggerIds.add(triggerId);
    const payload = JSON.stringify({
      triggerId,
      from: activeRoute.role,
      event: eventObj,
      ts: Date.now(),
    });
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).triggerSpecialEvent, payload, { qos: 1, retain: false });
    }
  };

  function handleIncomingSpecialTrigger(data) {
    if (!activeRoute || !data || !data.event || !data.triggerId) return;
    if (data.from !== activeRoute.partner) return;
    if (handledSpecialTriggerIds.has(data.triggerId)) return;
    handledSpecialTriggerIds.add(data.triggerId);
    if (Math.abs(Date.now() - Number(data.ts || 0)) > 120_000) return;
    try {
      window.webkit?.messageHandlers?.dotNative?.postMessage({
        action: 'previewSpecialEvent',
        event: data.event,
      });
    } catch {
      // ignore
    }
  }

  function handleIncomingSpecialEvents(data) {
    if (!activeRoute || !data || !Array.isArray(data.events)) return;
    const incoming = data.events
      .filter((e) => e && e.id && e.triggerTs && e.syncPartner !== false)
      .map((e) => ({ ...e, createdBy: activeRoute.partner }));
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
      fetch(`./api/special-events?room=${encodeURIComponent(activeRoute.room)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: incoming, replace: true, ownerRole: activeRoute.partner }),
      })
        .then(() => {
          try {
            window.webkit?.messageHandlers?.dotNative?.postMessage({ action: 'reloadSpecialEvents' });
          } catch {
            // ignore
          }
        })
        .catch(() => {});
    }
  }

  // ---------------- Ice-Hole Fishing (冰窟垂钓: 50海洋生物<=15下 + 10深渊克苏鲁25下, 不断线!) ----------------
  const FISH_MAX_CLICKS = 15;
  const FISH_CTHULHU_MAX_CLICKS = 28;
  function fishMaxClicks(fish) {
    return fish?.cthulhu ? FISH_CTHULHU_MAX_CLICKS : FISH_MAX_CLICKS;
  }
  let fishWaitTimer = null;
  let fishTickTimer = null;
  let fishFreshTimer = null;
  const fishProcessedIds = new Set();
  const fishState = {
    phase: 'idle', // idle | waiting | fight | caught | escaped
    progress: 0,
    clicks: 0,
    struggling: false,
    struggleCountdown: 0,
    fish: null,
  };

  function pickRandomFish() {
    const catalog = Array.isArray(window.DOT_FISH_CATALOG) ? window.DOT_FISH_CATALOG : [];
    if (!catalog.length) return null;
    const r = Math.random();
    const pool = r < 0.30
      ? catalog.filter((f) => f.rarity === 1)
      : r < 0.58
        ? catalog.filter((f) => f.rarity === 2)
        : r < 0.78
          ? catalog.filter((f) => f.rarity === 3)
          : r < 0.88
            ? catalog.filter((f) => f.rarity === 4)
            : r < 0.92
              ? catalog.filter((f) => f.rarity === 5)
              : catalog.filter((f) => f.cthulhu);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || catalog[0];
    // Slight natural size variation (+/- 12%)
    const cm = Math.max(4, Math.round(chosen.cm * (0.88 + Math.random() * 0.24)));
    return { ...chosen, cm };
  }

  function publishFishing(msg) {
    if (!activeRoute) return;
    const payload = JSON.stringify(msg);
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).myFishing, payload, { qos: 1, retain: true });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'fishing', from: activeRoute.role, data: msg });
    }
  }

  function stopFishingLoop() {
    clearTimeout(fishWaitTimer);
    clearInterval(fishTickTimer);
    clearTimeout(fishFreshTimer);
    fishWaitTimer = null;
    fishTickTimer = null;
    fishFreshTimer = null;
    els.lampWidget.classList.remove('fishing-fresh');
  }

  window.dotResetFishing = () => {
    stopFishingLoop();
    fishState.phase = 'idle';
    fishState.progress = 0;
    fishState.clicks = 0;
    fishState.struggling = false;
    fishState.fish = null;
    flashWhisper('已重开冰窟垂钓');
    renderWidget();
  };

  function startFishingFightLoop() {
    clearInterval(fishTickTimer);
    fishTickTimer = setInterval(() => {
      if (fishState.phase !== 'fight' || state.theme !== 'fishing' || !fishState.fish) {
        clearInterval(fishTickTimer);
        fishTickTimer = null;
        return;
      }
      const dt = 0.08;
      // When struggling, green progress bar retreats faster — never snaps, just keep clicking!
      const isEldritch = Boolean(fishState.fish.cthulhu);
      const baseDecay = isEldritch ? 3.2 : (4.2 + fishState.fish.rarity * 1.4);
      const struggleExtra = fishState.struggling
        ? (isEldritch ? 7.8 : (12 + fishState.fish.rarity * 3.2))
        : 0;
      fishState.progress = Math.max(3, fishState.progress - (baseDecay + struggleExtra) * dt);

      if (fishState.fish.rarity >= 2) {
        fishState.struggleCountdown -= dt;
        if (fishState.struggleCountdown <= 0) {
          fishState.struggling = !fishState.struggling;
          fishState.struggleCountdown = fishState.struggling
            ? (isEldritch ? 0.95 : 0.85)
            : Math.max(1.0, 2.2 - Math.min(fishState.fish.rarity, 5) * 0.22);
        }
      }
      renderWidget();
    }, 80);
  }

  function handleFishingClick() {
    if (!activeRoute) return;
    // Stay on caught fish screen until user explicitly clicks "再来"!
    if (fishState.phase === 'caught') {
      return;
    }
    if (fishState.phase === 'idle') {
      stopFishingLoop();
      fishState.fish = pickRandomFish();
      fishState.phase = 'waiting';
      fishState.progress = fishState.fish?.cthulhu ? 8 : 18;
      fishState.clicks = 0;
      fishState.struggling = false;
      fishState.struggleCountdown = 1.1;
      fishingRenderer?.triggerSplash();
      flashWhisper('甩竿入冰窟，等咬钩…');
      publishFishing({
        id: generateMsgId(),
        from: activeRoute.role,
        kind: 'cast',
        ts: Date.now(),
      });
      sendMissYou();
      renderWidget();

      fishWaitTimer = setTimeout(() => {
        if (fishState.phase !== 'waiting') return;
        fishState.phase = 'fight';
        fishingRenderer?.triggerSplash();
        flashWhisper(
          fishState.fish?.cthulhu
            ? '👁️ 深渊异动！快连点 25 下拉起！'
            : '咬钩啦！快连点收线！'
        );
        startFishingFightLoop();
        renderWidget();
      }, 1050 + Math.random() * 850);
      return;
    }

    if (fishState.phase === 'waiting') {
      flashWhisper('还没咬钩，再等一秒…');
      sendMissYou();
      return;
    }

    if (fishState.phase === 'fight' && fishState.fish) {
      fishState.clicks += 1;
      fishingRenderer?.triggerSplash();
      sendMissYou();
      // Keep clicking even during struggle — never escapes, reel to 100% to catch!
      const isEldritch = Boolean(fishState.fish.cthulhu);
      const fullGain = isEldritch
        ? (100 / 24.4)
        : (100 / Math.max(4, fishState.fish.clicks - 1.4));
      const gain = fishState.struggling ? fullGain * (isEldritch ? 0.80 : 0.72) : fullGain;
      fishState.progress = Math.min(100, fishState.progress + gain);

      if (fishState.progress >= 100) {
        stopFishingLoop();
        fishState.phase = 'caught';
        fishState.struggling = false;
        // Brief guard so the mouse still on the button from the final click doesn't immediately hide the fish behind "再来"
        els.lampWidget.classList.add('fishing-fresh');
        clearTimeout(fishFreshTimer);
        fishFreshTimer = setTimeout(() => {
          els.lampWidget.classList.remove('fishing-fresh');
        }, 900);
        const f = fishState.fish;
        const catchId = generateMsgId();
        const nowTs = Date.now();
        flashWhisper(
          f.cthulhu
            ? `👁️ 钓出深渊克苏鲁【${f.name}】(${f.cm}cm)！`
            : `钓到 ${f.name} (${f.cm}cm)！`
        );
        publishFishing({
          id: catchId,
          from: activeRoute.role,
          kind: 'catch',
          fish: { id: f.id, name: f.name, rarity: f.rarity, cm: f.cm, cthulhu: Boolean(f.cthulhu) },
          clicks: fishState.clicks,
          ts: nowTs,
        });
        recordArenaEvent({
          id: `fish_${catchId}`,
          game: 'fishing',
          winner: activeRoute.role,
          fishId: f.id,
          fishName: f.name,
          fishRarity: f.rarity,
          fishCm: f.cm,
          cthulhu: Boolean(f.cthulhu),
          clicks: fishState.clicks,
          summary: f.cthulhu
            ? `钓出深渊克苏鲁【${f.name}】(${f.cm}cm)`
            : `钓到 ${'★'.repeat(f.rarity)} ${f.name} (${f.cm}cm)`,
          ts: nowTs,
        });
        renderWidget();
        return;
      }

      renderWidget();
    }
  }

  function handleFishingMessage(msg) {
    if (!msg || !activeRoute || msg.from !== activeRoute.partner || !msg.id) return;
    if (fishProcessedIds.has(msg.id)) return;
    fishProcessedIds.add(msg.id);

    const ageMs = Math.abs(Date.now() - Number(msg.ts || 0));
    const isLive = ageMs <= LIVE_PING_WINDOW_MS;
    const isFreshInvite = ageMs <= GAME_INVITE_SWITCH_WINDOW_MS;

    if (msg.kind === 'cast') {
      if (isFreshInvite && state.theme !== 'fishing') {
        autoSwitchToGameTheme('fishing');
        if (isLive) flashWhisper('TA 邀你冰窟垂钓，点水面甩竿！');
      } else if (isLive && state.theme === 'fishing') {
        fishingRenderer?.triggerSplash();
      }
    } else if (msg.kind === 'catch' && msg.fish) {
      if (isFreshInvite && state.theme !== 'fishing') {
        autoSwitchToGameTheme('fishing');
      }
      if (isLive && state.theme === 'fishing') {
        flashWhisper(
          msg.fish.cthulhu
            ? `TA 钓出深渊克苏鲁【${msg.fish.name}】${msg.fish.cm}cm！`
            : `TA 钓到 ${'★'.repeat(msg.fish.rarity || 1)} ${msg.fish.name} ${msg.fish.cm}cm！`,
          2800
        );
      }
    }
  }

  function sendMissYou() {
    const now = Date.now();
    const today = todayStr(now);
    const wasReplying = state.hasUnread;

    if (state.myState.day !== today) {
      state.myState.day = today;
      state.myState.sentToday = 0;
    }

    state.myState.sentToday += 1;
    state.myState.totalSent = (state.myState.totalSent || 0) + 1;
    state.myState.lastPingTs = now;
    if (wasReplying) {
      if (state.latestPartnerSession) {
        state.myState.lastPartnerSession = { ...state.latestPartnerSession };
      }
      state.myState.lastSeenTs = Math.max(
        state.myState.lastSeenTs || 0,
        state.partnerState.lastPingTs || 0,
        state.unreadLatestTs || 0
      );
    }
    state.myState.pings.push(now);
    state.myState.pings = state.myState.pings.slice(-MAX_STORED_PINGS);

    const pingPayload = {
      id: generateMsgId(),
      from: activeRoute.role,
      ts: now,
      day: today,
      sentToday: state.myState.sentToday,
      totalSent: state.myState.totalSent,
      isReply: wasReplying,
      theme: state.theme,
    };
    seenMsgIds.add(pingPayload.id);

    // Clear own red dot & text immediately (if replying) and send response in one click
    recomputeUnread();
    spawnRipple(wasReplying ? 'resonance' : 'sent');
    if (calicoRenderer) {
      calicoRenderer.triggerHappy();
    }
    if (luckRenderer) {
      luckRenderer.triggerSpin();
    }
    if (djRenderer) {
      djRenderer.triggerScratch();
    }
    if (tennisRenderer) {
      tennisRenderer.triggerHit();
    }
    if (rainbowRenderer) {
      rainbowRenderer.triggerBloom();
    }
    if (heartRenderer) {
      heartRenderer.triggerCharge();
    }
    if (sunsetRenderer) {
      sunsetRenderer.triggerStory();
    }
    if (weatherRenderer) {
      weatherRenderer.triggerMagic();
    }
    if (kunkunRenderer) {
      kunkunRenderer.triggerPlay();
    }
    if (christmasRenderer) {
      christmasRenderer.triggerFestive();
    }
    if (newyear2027Renderer) {
      newyear2027Renderer.triggerCelebrate();
    }
    if (auraRenderer && wasReplying) {
      auraRenderer.triggerBurst();
    }

    // Publish real-time event + retained state for offline resilience
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(topicsFor(activeRoute.room).ping, JSON.stringify(pingPayload), {
        qos: 1,
        retain: false,
      });
    }
    if (bcChannel) {
      bcChannel.postMessage({ type: 'ping', data: pingPayload });
    }
    publishMyState();

    // Persist to Supabase cloud history (idempotent + offline retry queue)
    window.DotHistorySync?.recordPing({
      room: activeRoute.room,
      sender: activeRoute.role,
      ts: now,
      id: pingPayload.id,
    });
  }

  function ensureMqttLoaded() {
    if (window.mqtt && typeof window.mqtt.connect === 'function') {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = MQTT_BACKUP_CDN;
      script.async = true;
      script.onload = () => resolve(Boolean(window.mqtt && window.mqtt.connect));
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  function setupBroadcastChannel(room) {
    if (bcChannel) {
      bcChannel.close();
      bcChannel = null;
    }
    if (!('BroadcastChannel' in window)) return;
    bcChannel = new BroadcastChannel(`jkcp_local_${room}`);
    bcChannel.onmessage = (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'ping') {
        handleIncomingPing(msg.data);
      } else if (msg.type === 'state') {
        handleIncomingState(msg.from, msg.data);
      } else if (msg.type === 'mood') {
        handleIncomingMood(msg.from, msg.data);
      } else if (msg.type === 'rally' && msg.from === activeRoute.partner) {
        handleRallyMessage(msg.data);
      } else if (msg.type === 'rps' && msg.from === activeRoute.partner) {
        handleRpsMessage(msg.data);
      } else if (msg.type === 'darts' && msg.from === activeRoute.partner) {
        handleDartsMessage(msg.data);
      } else if (msg.type === 'weather') {
        handleIncomingWeather(msg.from, msg.data);
      } else if (msg.type === 'fishing' && msg.from === activeRoute.partner) {
        handleFishingMessage(msg.data);
      } else if (msg.type === 'arena') {
        handleIncomingArenaLog(msg.data);
      } else if (msg.type === 'presence' && msg.from === activeRoute.partner) {
        state.partnerOnline = Boolean(msg.online);
        renderWidget();
      } else if (msg.type === 'who-is-there' && msg.from === activeRoute.partner) {
        state.partnerOnline = true;
        renderWidget();
        bcChannel.postMessage({ type: 'presence', from: activeRoute.role, online: true });
        bcChannel.postMessage({ type: 'state', from: activeRoute.role, data: state.myState });
        if (state.myMood.updatedAt > 0) {
          bcChannel.postMessage({ type: 'mood', from: activeRoute.role, data: state.myMood });
        }
      }
    };
    bcChannel.postMessage({ type: 'who-is-there', from: activeRoute.role });
    bcChannel.postMessage({ type: 'presence', from: activeRoute.role, online: true });
    if (state.myMood.updatedAt > 0) {
      bcChannel.postMessage({ type: 'mood', from: activeRoute.role, data: state.myMood });
    }
  }

  function connectMqtt() {
    if (!activeRoute) return;
    const topics = topicsFor(activeRoute.room);

    if (mqttClient) {
      try {
        mqttClient.end(true);
      } catch {
        // ignore
      }
      mqttClient = null;
    }

    state.connected = false;
    state.transportLabel = '连接中';
    renderWidget();

    const clientId = `jkcp_${activeRoute.role}_${generateMsgId()}`;
    mqttClientId = clientId;

    try {
      mqttClient = window.mqtt.connect(BROKER_URL, {
        clientId,
        clean: true,
        keepalive: 25,
        reconnectPeriod: 3000,
        connectTimeout: 10000,
        will: {
          topic: topics.myPresence,
          payload: JSON.stringify({ online: false, clientId, ts: Date.now() }),
          qos: 1,
          retain: true,
        },
      });
    } catch {
      state.transportLabel = '连接异常';
      renderWidget();
      return;
    }

    mqttClient.on('connect', () => {
      state.connected = true;
      state.transportLabel = '已连云端';
      renderWidget();

      mqttClient.subscribe(topics.all, { qos: 1 }, () => {
        publishPresence(true);
        publishProbe();
        startHeartbeat();
        if (state.myState.lastPingTs > 0 || state.myState.lastSeenTs > 0) {
          publishMyState();
        }
        if (state.myMood.updatedAt > 0) {
          publishMyMood();
        }
        if (state.myWeather.city) {
          publishMyWeather();
        }
        if (arenaEvents.length > 0) {
          publishMyArenaLog();
        }
        syncLocalSpecialEventsToMqtt();
      });
    });

    mqttClient.on('message', (topic, messageBuf) => {
      let data;
      try {
        data = JSON.parse(messageBuf.toString());
      } catch {
        return;
      }

      if (topic === topics.ping) {
        handleIncomingPing(data);
      } else if (topic === topics.probe) {
        if (data?.from === activeRoute.partner) {
          if (data.clientId) partnerClientId = data.clientId;
          state.partnerOnline = true;
          renderWidget();
          publishPresence(true);
        }
      } else if (topic === topics.partnerState) {
        handleIncomingState(activeRoute.partner, data);
      } else if (topic === topics.myState) {
        handleIncomingState(activeRoute.role, data);
      } else if (topic === topics.partnerMood) {
        handleIncomingMood(activeRoute.partner, data);
      } else if (topic === topics.partnerRally) {
        handleRallyMessage(data);
      } else if (topic === topics.partnerRps) {
        handleRpsMessage(data);
      } else if (topic === topics.partnerDarts) {
        handleDartsMessage(data);
      } else if (topic === topics.partnerWeather) {
        handleIncomingWeather(activeRoute.partner, data);
      } else if (topic === topics.myWeather) {
        handleIncomingWeather(activeRoute.role, data);
      } else if (topic === topics.partnerFishing) {
        handleFishingMessage(data);
      } else if (topic === topics.partnerArena || topic === topics.myArena) {
        handleIncomingArenaLog(data);
      } else if (topic === topics.partnerSpecialEvents) {
        handleIncomingSpecialEvents(data);
      } else if (topic === topics.triggerSpecialEvent) {
        handleIncomingSpecialTrigger(data);
      } else if (topic === topics.myMood) {
        handleIncomingMood(activeRoute.role, data);
      } else if (topic === topics.partnerPresence) {
        if (data?.online) {
          if (data.clientId) partnerClientId = data.clientId;
          state.partnerOnline = true;
          renderWidget();
        } else {
          // Ignore stale LWT from an older killed/reloaded client session
          if (!data?.clientId || !partnerClientId || data.clientId === partnerClientId) {
            state.partnerOnline = false;
            renderWidget();
          }
        }
      }
    });

    mqttClient.on('offline', () => {
      stopHeartbeat();
      state.connected = false;
      state.transportLabel = '重连中';
      renderWidget();
    });

    mqttClient.on('error', () => {
      if (!state.connected) {
        state.transportLabel = '重连中';
        renderWidget();
      }
    });
  }

  // ---------------- Document Picture-in-Picture (Always on Top) ----------------
  function copyStylesToWindow(targetDoc) {
    // 1) Copy loaded CSS rules inline for zero-FOUC rendering inside PiP
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const rules = Array.from(sheet.cssRules).map((r) => r.cssText).join('\n');
        const styleEl = targetDoc.createElement('style');
        styleEl.textContent = rules;
        targetDoc.head.appendChild(styleEl);
      } catch {
        if (sheet.href) {
          const linkEl = targetDoc.createElement('link');
          linkEl.rel = 'stylesheet';
          linkEl.href = sheet.href;
          targetDoc.head.appendChild(linkEl);
        }
      }
    }
  }

  function returnWidgetFromPiP() {
    if (els.lampWidget.parentElement !== els.widgetHost) {
      els.widgetHost.appendChild(els.lampWidget);
    }
    els.pipPlaceholder.classList.add('hidden');
    pipWindow = null;
  }

  async function openPiPWindow() {
    if (!('documentPictureInPicture' in window)) {
      showToast('请用 Chrome 或 Edge 打开以使用置顶小窗');
      return;
    }

    if (pipWindow && !pipWindow.closed) {
      pipWindow.focus();
      return;
    }

    try {
      pipWindow = await window.documentPictureInPicture.requestWindow({
        width: 100,
        height: 100,
      });

      pipWindow.document.title = '· Dot';
      copyStylesToWindow(pipWindow.document);
      pipWindow.document.body.classList.add('is-pip');
      pipWindow.document.body.appendChild(els.lampWidget);
      els.pipPlaceholder.classList.remove('hidden');

      pipWindow.addEventListener('pagehide', () => {
        returnWidgetFromPiP();
      });
    } catch (err) {
      showToast('无法弹出置顶小窗，请重试');
      console.error('PiP error:', err);
    }
  }

  // ---------------- Event Bindings ----------------
  els.missBtn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (state.theme !== 'darts' || guestTheme || !activeRoute || !dartsRenderer) return;
    if (els.lampWidget.classList.contains('darts-picking')) return;
    const myD = state.darts[activeRoute.role] || [];
    if (myD.length >= DARTS_PER_ROUND) return;
    if (dartsRenderer.startCharge()) {
      dartChargeActive = true;
      try {
        els.missBtn.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  });

  window.addEventListener('pointerup', () => {
    if (dartChargeActive) {
      finishDartThrow();
    }
  });

  window.addEventListener('pointercancel', () => {
    if (dartChargeActive) {
      dartChargeActive = false;
      dartsRenderer?.cancelCharge();
    }
  });

  els.missBtn.addEventListener('click', () => {
    if (Date.now() < suppressClickUntil) return;
    if (state.theme === 'rally' && !guestTheme) {
      handleRallyBallClick();
      return;
    }
    if (state.theme === 'rps' && !guestTheme) {
      handleRpsClick();
      return;
    }
    if (state.theme === 'darts' && !guestTheme) {
      if (els.lampWidget.classList.contains('darts-picking')) {
        setDartsPicking(false);
        return;
      }
      const myD = (activeRoute && state.darts[activeRoute.role]) || [];
      if (myD.length >= DARTS_PER_ROUND) {
        setDartsPicking(true);
      } else {
        flashWhisper('按住圆盘蓄力，松手丢出飞镖！');
      }
      return;
    }
    if (state.theme === 'fishing' && !guestTheme) {
      handleFishingClick();
      return;
    }
    sendMissYou();
  });

  if (els.dartsChips) {
    els.dartsChips.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-darts]');
      if (!btn || Date.now() < suppressClickUntil) return;
      if (btn.dataset.darts === 'reset') {
        window.dotResetDarts();
      }
    });
  }

  if (els.fishingAgainBtn) {
    els.fishingAgainBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (Date.now() < suppressClickUntil) return;
      stopFishingLoop();
      fishState.phase = 'idle';
      fishState.progress = 0;
      fishState.clicks = 0;
      fishState.struggling = false;
      fishState.fish = null;
      renderWidget();
    });
  }

  if (els.rallyChips) {
    els.rallyChips.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-shot]');
      if (!btn || Date.now() < suppressClickUntil) return;
      if (btn.dataset.shot === 'reset') {
        window.dotResetRally();
        return;
      }
      chooseRallyShot(btn.dataset.shot);
    });
  }

  if (els.rpsChips) {
    els.rpsChips.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-rps]');
      if (!btn || Date.now() < suppressClickUntil) return;
      if (btn.dataset.rps === 'reset') {
        window.dotResetRps();
        return;
      }
      chooseRpsMove(btn.dataset.rps);
    });
  }

  if (els.moodToggleBtn) {
    let longPressTimer = null;
    let openedByHold = false;

    els.moodToggleBtn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      openedByHold = false;
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        openedByHold = true;
        els.lampWidget.classList.add('mood-picking');
      }, 340);
    });

    const cancelHold = () => clearTimeout(longPressTimer);
    els.moodToggleBtn.addEventListener('pointerup', cancelHold);
    els.moodToggleBtn.addEventListener('pointerleave', cancelHold);
    els.moodToggleBtn.addEventListener('pointercancel', cancelHold);

    els.moodToggleBtn.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      clearTimeout(longPressTimer);
      els.lampWidget.classList.add('mood-picking');
    });

    els.moodToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (openedByHold) {
        openedByHold = false;
        return;
      }
      if (Date.now() < suppressClickUntil) return;
      window.dotToggleMood();
    });
  }

  if (els.moodPicker) {
    els.moodPicker.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-mood]');
      if (!btn) return;
      const val = btn.dataset.mood;
      els.lampWidget.classList.remove('mood-picking');
      if (val === '__close__') return;
      if (val === '__off__') {
        window.dotClearMood();
        return;
      }
      window.dotSetMood(val, btn.dataset.label || '');
    });
  }

  if (els.pickMoodBtn) {
    els.pickMoodBtn.addEventListener('click', () => {
      const menuText = MOOD_PRESETS.map((p, idx) => `${idx + 1}:${p.emoji}${p.name}`).join('  ');
      const current = state.myMood.enabled ? state.myMood.value : '';
      const raw = window.prompt(
        `设置我的心情（输入序号 1-6、1 个 Emoji 或最多 5 个英文字符；留空关闭）：\n${menuText}`,
        current
      );
      if (raw === null) return;
      const trimmed = raw.trim();
      if (!trimmed || trimmed === '0') {
        window.dotClearMood();
        showToast('已关闭我的心情');
        return;
      }
      const presetIdx = Number(trimmed);
      if (Number.isInteger(presetIdx) && presetIdx >= 1 && presetIdx <= MOOD_PRESETS.length) {
        const chosen = MOOD_PRESETS[presetIdx - 1];
        window.dotSetMood(chosen.emoji, chosen.name);
        showToast(`我的心情：${chosen.emoji} ${chosen.name}`);
        return;
      }
      const byName = MOOD_PRESETS.find((p) => p.name === trimmed);
      if (byName) {
        window.dotSetMood(byName.emoji, byName.name);
        showToast(`我的心情：${byName.emoji} ${byName.name}`);
        return;
      }
      const res = window.dotSetMood(trimmed);
      if (res.ok) {
        showToast(`我的心情：${res.value}`);
      } else {
        showToast(res.error);
      }
    });
  }

  // Keyboard support (Space / Enter) when widget is focused
  els.pipBtn.addEventListener('click', () => {
    openPiPWindow();
  });

  els.pipReturnBtn.addEventListener('click', () => {
    if (pipWindow && !pipWindow.closed) {
      pipWindow.close();
    } else {
      returnWidgetFromPiP();
    }
  });

  if (els.setCityBtn) {
    els.setCityBtn.addEventListener('click', async () => {
      const raw = window.prompt('输入你所在的城市（中英文均可，如：上海、北京、Tokyo）：', state.myWeather.city || '');
      if (raw === null) return;
      const res = await window.dotSetMyCity(raw);
      showToast(res.ok ? `已定位：${res.city}` : res.error);
    });
  }

  if (els.openArenaBtn) {
    els.openArenaBtn.addEventListener('click', () => {
      if (!activeRoute) return;
      const base = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}leaderboard.html`;
      window.open(
        `${base}#room=${encodeURIComponent(activeRoute.room)}&role=${encodeURIComponent(activeRoute.role)}`,
        '_blank',
        'noopener'
      );
    });
  }

  if (els.openCalendarBtn) {
    els.openCalendarBtn.addEventListener('click', () => {
      if (!activeRoute) return;
      const base = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}calendar.html`;
      window.open(
        `${base}#room=${encodeURIComponent(activeRoute.room)}&role=${encodeURIComponent(activeRoute.role)}`,
        '_blank',
        'noopener'
      );
    });
  }

  if (els.toggleThemeBtn) {
    els.toggleThemeBtn.addEventListener('click', () => {
      const list = getAvailableThemes();
      const idx = list.findIndex((t) => t.id === state.theme);
      const next = list[(idx + 1) % list.length];
      window.dotSetTheme(next.id);
      showToast(`已切换：${next.name}`);
    });
  }

  els.copyPartnerBtn.addEventListener('click', () => {
    if (!activeRoute) return;
    copyText(buildRoleUrl(activeRoute.room, activeRoute.partner), '已复制对方链接，发给 TA 即可');
  });

  els.openPartnerBtn.addEventListener('click', () => {
    if (!activeRoute) return;
    window.open(buildRoleUrl(activeRoute.room, activeRoute.partner), '_blank', 'noopener');
  });

  els.resetRoomBtn.addEventListener('click', () => {
    if (pipWindow && !pipWindow.closed) pipWindow.close();
    if (mqttClient) {
      publishPresence(false);
      mqttClient.end(true);
      mqttClient = null;
    }
    window.location.hash = '';
    if (window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    showSetupView();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && activeRoute) {
      checkDayRollover();
      if (mqttClient && mqttClient.connected) {
        publishPresence(true);
        publishProbe();
      }
    }
  });

  window.addEventListener('beforeunload', () => {
    stopHeartbeat();
    if (activeRoute) {
      publishPresence(false);
    }
  });

  window.addEventListener('online', () => {
    if (activeRoute) {
      window.DotHistorySync?.flushPending(activeRoute.room);
    }
  });

  window.addEventListener('hashchange', () => {
    boot();
  });

  // ---------------- Boot ----------------
  async function startApp(route) {
    activeRoute = route;
    els.setupView.classList.add('hidden');
    els.appView.classList.remove('hidden');

    // Reset runtime state for route
    liveReceivedTs.clear();
    partnerClientId = null;
    stopHeartbeat();
    state.connected = false;
    state.partnerOnline = false;
    state.hasUnread = false;
    state.unreadSessionCount = 0;
    state.unreadLatestTs = 0;
    state.unreadFromOffline = false;
    state.latestPartnerSession = null;
    state.partnerMood = { enabled: false, value: '', label: '', updatedAt: 0 };
    state.myMood = { enabled: false, value: '😊', label: '开心', updatedAt: 0 };
    state.partnerState = { day: todayStr(), sentToday: 0, totalSent: 0, lastPingTs: 0, lastSeenTs: 0, pings: [] };
    state.myState = { day: todayStr(), sentToday: 0, totalSent: 0, lastPingTs: 0, lastSeenTs: 0, lastPartnerSession: null, pings: [] };

    loadLocalState(route.room, route.role);
    loadLocalMood(route.room, route.role);
    loadRallyState(route.room, route.role);
    loadRpsState(route.room, route.role);
    loadDartsState(route.room, route.role);
    loadArenaEvents(route.room);
    loadLocalWeather(route.room, route.role);
    if (route.demoWeather) {
      const presets = {
        clear: { city: '上海', temp: 22, code: 0, isDay: true, kind: 'clear', label: '晴' },
        cloudy: { city: '杭州', temp: 16, code: 2, isDay: true, kind: 'cloudy', label: '多云' },
        rain: { city: '成都', temp: 14, code: 61, isDay: true, kind: 'rain', label: '小雨' },
        snow: { city: '哈尔滨', temp: -5, code: 73, isDay: true, kind: 'snow', label: '飘雪' },
        night: { city: '北京', temp: 4, code: 0, isDay: false, kind: 'clear', label: '晴夜' },
      };
      if (presets[route.demoWeather]) {
        state.partnerWeather = { ...presets[route.demoWeather], updatedAt: Date.now() };
      }
    }
    startWeatherRefreshTimer();
    startDayRolloverWatcher();
    window.DotHistorySync?.flushPending(route.room);
    if (state.myState.pings.length > 0) {
      window.DotHistorySync?.backfillPings(route.room, route.role, state.myState.pings);
    }
    if (route.demoTheme) {
      window.dotSetTheme(route.demoTheme);
    }
    if (route.demoFish && Array.isArray(window.DOT_FISH_CATALOG)) {
      const targetFish = window.DOT_FISH_CATALOG.find((f) => f.id === route.demoFish);
      if (targetFish) {
        fishState.fish = { ...targetFish };
        fishState.phase = 'caught';
        fishState.progress = 100;
        fishState.clicks = targetFish.clicks || 10;
        fishState.struggling = false;
      }
    }
    if (route.demoUpdate) {
      window.dotSetUpdateAvailable(true, '1.9.1');
    }
    if (route.demoMood) {
      const parsedDemo = parseMoodInput(route.demoMood);
      if (parsedDemo.ok) {
        state.partnerMood = {
          enabled: true,
          value: parsedDemo.value,
          label: findPresetLabel(parsedDemo.value),
          updatedAt: Date.now(),
        };
      }
    }
    if (route.demoOnline) {
      state.connected = true;
      state.partnerOnline = true;
    }
    setupBroadcastChannel(route.room);
    renderWidget();

    const loaded = await ensureMqttLoaded();
    if (loaded) {
      connectMqtt();
    } else {
      state.connected = false;
      state.transportLabel = '缺少同步组件';
      renderWidget();
    }
  }

  function boot() {
    const route = parseRoute();
    if (!route) {
      activeRoute = null;
      if (mqttClient) {
        try {
          mqttClient.end(true);
        } catch {
          // ignore
        }
        mqttClient = null;
      }
      showSetupView();
      return;
    }
    startApp(route);
  }

  boot();
})();
