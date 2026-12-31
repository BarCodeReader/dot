(() => {
  'use strict';

  const TZ_OFFSET_MS = 8 * 3600 * 1000;
  const isNativeHost = Boolean(window.webkit?.messageHandlers?.dotNative);

  const rawHash = window.location.hash.replace(/^#/, '') || window.location.search.replace(/^\?/, '');
  const routeParams = new URLSearchParams(rawHash);
  const room = (routeParams.get('room') || '').trim();
  const role = (routeParams.get('role') || 'a').trim().toLowerCase();

  const state = {
    enableFireworks: true,
    enableLanterns: true,
    text: document.getElementById('msg-input').value,
    fontSize: 34,
    textColor: 'warmWhite',
    bgOpacity: 0.60,
    durationSec: 45,
    syncPartner: true,
    trueFullscreen: false,
  };

  let scheduledEvents = [];

  const mockDesktop = document.getElementById('mock-desktop');
  const stageCanvas = document.getElementById('stage-canvas');
  const stageCtx = stageCanvas.getContext('2d');
  const trueFullWrap = document.getElementById('true-full-wrap');
  const trueFullCanvas = document.getElementById('true-full-canvas');
  const trueFullCtx = trueFullCanvas.getContext('2d');

  const toggleFw = document.getElementById('toggle-fireworks');
  const toggleLn = document.getElementById('toggle-lanterns');
  const effectSummary = document.getElementById('effect-summary');
  const msgInput = document.getElementById('msg-input');
  const charCounter = document.getElementById('char-counter');
  const fontSlider = document.getElementById('font-slider');
  const fontVal = document.getElementById('font-val');
  const opacitySlider = document.getElementById('opacity-slider');
  const opacityVal = document.getElementById('opacity-val');
  const timeInput = document.getElementById('time-input');
  const durationSelect = document.getElementById('duration-select');
  const syncPartnerEl = document.getElementById('sync-partner');
  const eventsListEl = document.getElementById('events-list');
  const eventsCountEl = document.getElementById('events-count');
  const syncHintEl = document.getElementById('sync-hint');
  const toastEl = document.getElementById('toast');

  const stageEngine = window.createNightFestiveEngine();
  const trueFullEngine = window.createNightFestiveEngine();

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2400);
  }

  function formatUtc8(ts) {
    const d = new Date(ts + TZ_OFFSET_MS);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  }

  function parseUtc8Input(str) {
    const m = String(str || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})[\sT]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
    if (!m) return null;
    const [, y, mo, d, h, mi, s = '0'] = m;
    const utcMs = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)) - TZ_OFFSET_MS;
    return Number.isFinite(utcMs) ? utcMs : null;
  }

  function syncEffectUI() {
    toggleFw.classList.toggle('is-on', state.enableFireworks);
    toggleLn.classList.toggle('is-on', state.enableLanterns);
    if (state.enableFireworks && state.enableLanterns) effectSummary.textContent = '焰火 + 孔明灯叠加';
    else if (state.enableFireworks) effectSummary.textContent = '仅节日焰火';
    else if (state.enableLanterns) effectSummary.textContent = '仅许愿孔明灯';
    else effectSummary.textContent = '纯文字模式';
  }
  syncEffectUI();

  function syncLiveDesktopPreview() {
    if (!isNativeHost) return;
    try {
      window.webkit.messageHandlers.dotNative.postMessage({
        action: 'updateSpecialPreview',
        event: currentPayload('preview'),
      });
    } catch {
      // ignore
    }
  }

  toggleFw.addEventListener('click', () => {
    state.enableFireworks = !state.enableFireworks;
    syncEffectUI();
    syncLiveDesktopPreview();
  });
  toggleLn.addEventListener('click', () => {
    state.enableLanterns = !state.enableLanterns;
    syncEffectUI();
    syncLiveDesktopPreview();
  });

  function updateCharCount() {
    const chars = [...msgInput.value];
    if (chars.length > 200) msgInput.value = chars.slice(0, 200).join('');
    state.text = msgInput.value;
    charCounter.textContent = `${[...msgInput.value].length} / 200`;
    syncLiveDesktopPreview();
  }
  updateCharCount();
  msgInput.addEventListener('input', updateCharCount);

  document.getElementById('sample-pills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-text]');
    if (!btn) return;
    msgInput.value = btn.dataset.text;
    updateCharCount();
  });

  fontSlider.addEventListener('input', () => {
    state.fontSize = Number(fontSlider.value);
    fontVal.textContent = `${state.fontSize} px`;
    syncLiveDesktopPreview();
  });

  opacitySlider.addEventListener('input', () => {
    const v = Number(opacitySlider.value);
    state.bgOpacity = v / 100;
    opacityVal.textContent = `${v}%`;
    syncLiveDesktopPreview();
  });

  document.getElementById('color-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-color]');
    if (!btn) return;
    state.textColor = btn.dataset.color;
    for (const b of document.querySelectorAll('#color-row .color-pill')) {
      b.classList.toggle('is-active', b === btn);
    }
    syncLiveDesktopPreview();
  });

  durationSelect.addEventListener('change', () => {
    state.durationSec = Number(durationSelect.value);
  });

  syncPartnerEl.addEventListener('change', () => {
    state.syncPartner = syncPartnerEl.checked;
  });

  document.getElementById('time-pills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    const preset = btn.dataset.preset;
    if (preset === 'newyear') {
      const nowUtc8 = new Date(Date.now() + TZ_OFFSET_MS);
      const nextYear = nowUtc8.getUTCFullYear() + 1;
      timeInput.value = `${nextYear}-01-01 00:00:00`;
    } else if (preset === 'plus10s') {
      timeInput.value = formatUtc8(Date.now() + 10_000);
    } else if (preset === 'plus1m') {
      timeInput.value = formatUtc8(Date.now() + 60_000);
    }
  });

  function currentPayload(idOverride = '') {
    const ts = parseUtc8Input(timeInput.value);
    return {
      id: idOverride || `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      room,
      createdBy: role,
      triggerTs: ts || (Date.now() + 60_000),
      triggerStr: ts ? formatUtc8(ts) : formatUtc8(Date.now() + 60_000),
      enableFireworks: state.enableFireworks,
      enableLanterns: state.enableLanterns,
      text: state.text,
      fontSize: state.fontSize,
      textColor: state.textColor,
      bgOpacity: state.bgOpacity,
      durationSec: state.durationSec,
      syncPartner: state.syncPartner,
      updatedAt: Date.now(),
    };
  }

  function triggerFullscreenPreview(payload) {
    if (isNativeHost) {
      window.webkit.messageHandlers.dotNative.postMessage({
        action: 'previewSpecialEvent',
        event: payload,
      });
      showToast('已在真实桌面启动全屏预览（点右上角 ✕ 可关闭）');
      return;
    }
    state.trueFullscreen = true;
    trueFullWrap.classList.add('is-open');
    syncSizes();
  }

  document.getElementById('preview-btn').addEventListener('click', () => {
    triggerFullscreenPreview(currentPayload('preview'));
  });

  function closeTrueFull() {
    state.trueFullscreen = false;
    trueFullWrap.classList.remove('is-open');
  }
  document.getElementById('close-full-btn').addEventListener('click', closeTrueFull);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.trueFullscreen) closeTrueFull();
  });

  // ---- Local Persistence via /api/special-events + Native MQTT Broadcast ----
  // Privacy rule: Only events created by the current user (`role`) are visible in the Studio!
  // Partner-created surprise events stay hidden on disk and auto-trigger at their UTC+8 moment.
  function storageKey() {
    return `jkcp_special_events_${room || 'default'}_${role}`;
  }

  function isOwnEvent(ev) {
    if (!ev || !ev.id) return false;
    const creator = String(ev.createdBy || '').toLowerCase();
    return !creator || creator === role;
  }

  async function loadEvents() {
    try {
      const local = JSON.parse(localStorage.getItem(storageKey()) || '[]');
      if (Array.isArray(local)) scheduledEvents = local.filter(isOwnEvent);
    } catch {
      scheduledEvents = [];
    }
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
      try {
        const resp = await fetch(
          `./api/special-events?room=${encodeURIComponent(room || 'default')}&viewer=${encodeURIComponent(role)}`,
          { cache: 'no-store' }
        );
        if (resp.ok) {
          const data = await resp.json();
          if (data && Array.isArray(data.events)) {
            scheduledEvents = data.events.filter(isOwnEvent);
            localStorage.setItem(storageKey(), JSON.stringify(scheduledEvents));
          }
        }
      } catch {
        // ignore
      }
    }
    renderEventsList();
  }

  async function persistEvents(notifyNative = true) {
    scheduledEvents = scheduledEvents.filter(isOwnEvent);
    scheduledEvents.sort((a, b) => (a.triggerTs || 0) - (b.triggerTs || 0));
    try {
      localStorage.setItem(storageKey(), JSON.stringify(scheduledEvents));
    } catch {
      // ignore
    }
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
      try {
        await fetch(
          `./api/special-events?room=${encodeURIComponent(room || 'default')}&viewer=${encodeURIComponent(role)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ events: scheduledEvents, replace: true, ownerRole: role }),
          }
        );
      } catch {
        // ignore
      }
    }
    if (notifyNative && isNativeHost) {
      window.webkit.messageHandlers.dotNative.postMessage({
        action: 'specialEventsUpdated',
        events: scheduledEvents,
      });
    }
    renderEventsList();
  }

  function renderEventsList() {
    eventsCountEl.textContent = `${scheduledEvents.length} 条`;
    eventsListEl.innerHTML = '';
    if (!scheduledEvents.length) {
      eventsListEl.innerHTML = '<div class="empty-events">还没有预约事件，填好左侧内容点「保存并预约事件」即可 ✨</div>';
      return;
    }
    const now = Date.now();
    for (const ev of scheduledEvents) {
      const row = document.createElement('div');
      row.className = 'event-row';
      const tags = [
        ev.enableFireworks ? '🎆' : '',
        ev.enableLanterns ? '🏮' : '',
        ev.syncPartner ? '双人同步' : '仅自己',
        ev.triggerTs < now ? '已过时' : '待触发',
      ].filter(Boolean).join(' · ');
      const snippet = (ev.text || '（无文字）').replace(/[；;\n]+/g, ' / ');
      row.innerHTML = `
        <div class="event-info">
          <span class="event-time">${ev.triggerStr || formatUtc8(ev.triggerTs)} &nbsp;<small style="font-weight:500;color:#8a8076;">${tags}</small></span>
          <span class="event-text"></span>
        </div>
        <div class="event-actions">
          <button type="button" class="ev-btn" data-act="preview">本地预览</button>
          <button type="button" class="ev-btn" data-act="fireNow" style="background:#fff0e6;color:#c8432b;border-color:rgba(200,67,43,0.35);">🎆 立即双端放</button>
          <button type="button" class="ev-btn del" data-act="delete">删除</button>
        </div>
      `;
      row.querySelector('.event-text').textContent = snippet;
      row.querySelector('[data-act="preview"]').addEventListener('click', () => {
        triggerFullscreenPreview(ev);
      });
      row.querySelector('[data-act="fireNow"]').addEventListener('click', () => {
        if (isNativeHost) {
          window.webkit.messageHandlers.dotNative.postMessage({
            action: 'triggerSpecialEventNow',
            event: ev,
          });
          showToast('已向自己和 TA 立即发射全屏烟花 🎆');
        } else {
          triggerFullscreenPreview(ev);
        }
      });
      row.querySelector('[data-act="delete"]').addEventListener('click', async () => {
        scheduledEvents = scheduledEvents.filter((x) => x.id !== ev.id);
        await persistEvents(true);
        showToast('已删除该特殊事件');
      });
      eventsListEl.appendChild(row);
    }
  }

  document.getElementById('save-btn').addEventListener('click', async () => {
    const ts = parseUtc8Input(timeInput.value);
    if (!ts) {
      showToast('时间格式需为 YYYY-MM-DD HH:MM:SS（北京时间）');
      return;
    }
    const ev = currentPayload();
    scheduledEvents.push(ev);
    await persistEvents(true);
    syncHintEl.textContent = ev.syncPartner ? '已保存并同步给 TA' : '已保存到本机';
    showToast(`已预约 ${ev.triggerStr}（UTC+8）✨`);
  });

  // ---- Canvas Resize & 60fps Seamless Loop ----
  function syncSizes() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = mockDesktop.getBoundingClientRect();
    stageCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    stageCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    stageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    trueFullCanvas.width = Math.floor(window.innerWidth * dpr);
    trueFullCanvas.height = Math.floor(window.innerHeight * dpr);
    trueFullCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  syncSizes();
  window.addEventListener('resize', syncSizes);

  const liveClock = document.getElementById('live-clock');
  function updateClock() {
    liveClock.textContent = `UTC+8 · ${formatUtc8(Date.now())}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  let lastNow = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const sec = now / 1000;

    if (state.trueFullscreen) {
      trueFullEngine.stepAndRender(trueFullCtx, window.innerWidth, window.innerHeight, dt, sec, state);
    } else {
      const rect = mockDesktop.getBoundingClientRect();
      stageEngine.stepAndRender(stageCtx, rect.width, rect.height, dt, sec, state);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  loadEvents();
})();
