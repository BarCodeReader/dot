(() => {
  'use strict';

  const TZ_OFFSET_MS = 8 * 60 * 60 * 1000; // UTC+8 (Beijing Time)
  const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';
  const TOPIC_PREFIX = 'jkcp/v1';

  const GAME_META = {
    rally: { name: '网球对打', icon: '🎾' },
    rps: { name: '剪刀石头布', icon: '✊' },
    darts: { name: '丢飞镖', icon: '🎯' },
    fishing: { name: '冰窟垂钓', icon: '🎣' },
  };

  const els = {
    syncStatus: document.getElementById('arena-sync-status'),
    navCalLink: document.getElementById('nav-calendar-link'),
    refreshBtn: document.getElementById('arena-refresh-btn'),
    noRoomView: document.getElementById('no-room-view'),
    dashboard: document.getElementById('arena-dashboard'),
    kpiTotal: document.getElementById('kpi-total'),
    kpiToday: document.getElementById('kpi-today'),
    kpiWins: document.getElementById('kpi-wins'),
    kpiWinrate: document.getElementById('kpi-winrate'),
    kpiDartBest: document.getElementById('kpi-dart-best'),
    kpiDartHolder: document.getElementById('kpi-dart-holder'),
    kpiFishDex: document.getElementById('kpi-fish-dex'),
    kpiFishBig: document.getElementById('kpi-fish-big'),
    filterBar: document.getElementById('game-filter-bar'),
    cardsGrid: document.getElementById('arena-cards-grid'),
    prevMonth: document.getElementById('prev-month'),
    nextMonth: document.getElementById('next-month'),
    todayBtn: document.getElementById('today-btn'),
    monthTitle: document.getElementById('month-title'),
    monthTotalBadge: document.getElementById('month-total-badge'),
    daysGrid: document.getElementById('days-grid'),
    dayDetailTitle: document.getElementById('day-detail-title'),
    dayDetailBadge: document.getElementById('day-detail-badge'),
    dayTimeline: document.getElementById('day-timeline'),
    dexProgressBadge: document.getElementById('dex-progress-badge'),
    fishDexGrid: document.getElementById('fish-dex-grid'),
  };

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

  function dayKey(ts = Date.now()) {
    const p = utc8Parts(ts);
    return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  }

  function parseRoute() {
    const raw = window.location.hash.replace(/^#/, '') || window.location.search.replace(/^\?/, '');
    const params = new URLSearchParams(raw);
    const room = (params.get('room') || '').trim();
    const role = (params.get('role') || 'a').trim().toLowerCase();
    if (!room) return null;
    return { room, role: role === 'b' ? 'b' : 'a', partner: role === 'b' ? 'a' : 'b' };
  }

  let route = null;
  let allEvents = [];
  let activeFilter = 'all';
  const nowP = utc8Parts();
  let viewYear = nowP.y;
  let viewMonth = nowP.m;
  let selectedDay = dayKey();
  let mqttClient = null;

  function storageKey(room) {
    return `jkcp_arena_${room}`;
  }

  function loadLocal() {
    if (!route) return;
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey(route.room)) || '[]');
      if (Array.isArray(raw)) {
        mergeEvents(raw);
      }
    } catch {
      // ignore
    }
  }

  function mergeEvents(incoming) {
    const seen = new Set(allEvents.map((e) => e.id));
    let changed = false;
    for (const evt of incoming) {
      if (evt && evt.id && evt.game && evt.ts && !seen.has(evt.id)) {
        seen.add(evt.id);
        allEvents.push(evt);
        changed = true;
      }
    }
    if (changed) {
      allEvents.sort((a, b) => a.ts - b.ts);
      try {
        localStorage.setItem(storageKey(route.room), JSON.stringify(allEvents.slice(-300)));
      } catch {
        // ignore
      }
    }
    return changed;
  }

  async function fetchLocalServerArena() {
    if (!route) return;
    if (window.location.hostname !== '127.0.0.1' && window.location.hostname !== 'localhost') return;
    try {
      const resp = await fetch(`./api/arena?room=${encodeURIComponent(route.room)}`, { cache: 'no-store' });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data && Array.isArray(data.events)) {
        if (mergeEvents(data.events)) {
          renderAll();
        }
        els.syncStatus.textContent = `已同步 · 累计 ${allEvents.length} 条战绩`;
      }
    } catch {
      // ignore when running on static hosting
    }
  }

  function connectLocalRealtime() {
    if (!route) return;
    if (typeof BroadcastChannel === 'function') {
      try {
        const bc = new BroadcastChannel(`jkcp_room_${route.room}`);
        bc.onmessage = (ev) => {
          const msg = ev.data;
          if (msg && msg.type === 'arena' && msg.data && Array.isArray(msg.data.events)) {
            if (mergeEvents(msg.data.events)) {
              renderAll();
            }
          }
        };
      } catch {
        // ignore
      }
    }
    window.addEventListener('storage', (ev) => {
      if (ev.key === storageKey(route.room)) {
        loadLocal();
        renderAll();
      }
    });
    window.addEventListener('focus', () => {
      loadLocal();
      fetchLocalServerArena();
    });
  }

  function connectSync() {
    if (!route || !window.mqtt || typeof window.mqtt.connect !== 'function') {
      els.syncStatus.textContent = `本地记录 ${allEvents.length} 条`;
      return;
    }
    const cid = `jkcp_arena_${route.role}_${Math.random().toString(16).slice(2, 10)}`;
    try {
      mqttClient = window.mqtt.connect(BROKER_URL, {
        clientId: cid,
        clean: true,
        keepalive: 25,
        reconnectPeriod: 4000,
      });
      mqttClient.on('connect', () => {
        els.syncStatus.textContent = `已连云端 · 累计 ${allEvents.length} 条战绩`;
        mqttClient.subscribe(`${TOPIC_PREFIX}/${route.room}/arena/#`, { qos: 1 });
      });
      mqttClient.on('message', (_topic, buf) => {
        try {
          const parsed = JSON.parse(buf.toString());
          if (parsed && Array.isArray(parsed.events)) {
            if (mergeEvents(parsed.events)) {
              renderAll();
            }
            els.syncStatus.textContent = `已连云端 · 累计 ${allEvents.length} 条战绩`;
          }
        } catch {
          // ignore
        }
      });
    } catch {
      els.syncStatus.textContent = `本地记录 ${allEvents.length} 条`;
    }
  }

  function filteredEvents() {
    if (activeFilter === 'all') return allEvents;
    return allEvents.filter((e) => e.game === activeFilter);
  }

  function renderKPIs() {
    const me = route.role;
    const ta = route.partner;
    const today = dayKey();
    const todayCount = allEvents.filter((e) => dayKey(e.ts) === today).length;
    els.kpiTotal.textContent = String(allEvents.length);
    els.kpiToday.textContent = `今日 ${todayCount} 场`;

    // Head-to-head wins across competitive games (rally, rps, darts)
    let myWins = 0;
    let taWins = 0;
    for (const e of allEvents) {
      if (e.game === 'fishing') continue;
      if (e.winner === me) myWins += 1;
      else if (e.winner === ta) taWins += 1;
    }
    els.kpiWins.textContent = `${myWins} : ${taWins}`;
    const decided = myWins + taWins;
    els.kpiWinrate.textContent = decided > 0 ? `我胜率 ${Math.round((myWins / decided) * 100)}%` : '等待首场胜负';

    // Best 3-dart score
    let bestDart = 0;
    let bestHolder = '';
    for (const e of allEvents) {
      if (e.game !== 'darts') continue;
      const myS = Number(me === 'a' ? e.aScore : e.bScore) || 0;
      const taS = Number(ta === 'a' ? e.aScore : e.bScore) || 0;
      if (myS > bestDart) { bestDart = myS; bestHolder = '我创造'; }
      if (taS > bestDart) { bestDart = taS; bestHolder = 'TA 创造'; }
    }
    els.kpiDartBest.textContent = bestDart > 0 ? `${bestDart} 分` : '—';
    els.kpiDartHolder.textContent = bestHolder || '等待丢飞镖开局';

    // Fishing encyclopedia unlocked & biggest fish
    const unlockedIds = new Set();
    let biggest = null;
    for (const e of allEvents) {
      if (e.game !== 'fishing' || !e.fishId) continue;
      unlockedIds.add(e.fishId);
      if (!biggest || (Number(e.fishCm) || 0) > (Number(biggest.fishCm) || 0)) {
        biggest = e;
      }
    }
    els.kpiFishDex.textContent = String(unlockedIds.size);
    els.kpiFishBig.textContent = biggest ? `最大 ${biggest.fishName} ${biggest.fishCm}cm` : '等待首条鱼获';
  }

  function renderGameCards() {
    const me = route.role;
    const ta = route.partner;
    els.cardsGrid.innerHTML = '';

    for (const gameId of ['rally', 'rps', 'darts', 'fishing']) {
      const meta = GAME_META[gameId];
      const list = allEvents.filter((e) => e.game === gameId);
      let myN = 0;
      let taN = 0;
      let ties = 0;
      for (const e of list) {
        if (e.winner === me) myN += 1;
        else if (e.winner === ta) taN += 1;
        else ties += 1;
      }
      const tot = myN + taN;
      const myPct = tot > 0 ? Math.round((myN / tot) * 100) : 50;
      const taPct = tot > 0 ? 100 - myPct : 50;

      const card = document.createElement('div');
      card.className = 'arena-game-card';
      const footText = gameId === 'fishing'
        ? `我钓 ${myN} 条 · TA 钓 ${taN} 条`
        : ties > 0 ? `平局 ${ties} 次` : `共 ${list.length} 局记录`;
      card.innerHTML = `
        <div class="arena-game-head">
          <span>${meta.icon} ${meta.name}</span>
          <span class="arena-game-count">${list.length} 场</span>
        </div>
        <div class="arena-score-row">
          <span class="arena-score-me">我 ${myN}</span>
          <span class="arena-score-ta">${taN} TA</span>
        </div>
        <div class="arena-bar">
          <div class="arena-bar-me" style="width:${tot ? myPct : 0}%"></div>
          <div class="arena-bar-ta" style="width:${tot ? taPct : 0}%"></div>
        </div>
        <div class="arena-game-foot">${footText}</div>
      `;
      els.cardsGrid.appendChild(card);
    }
  }

  function heatLevel(count) {
    if (count <= 0) return 0;
    if (count <= 2) return 1;
    if (count <= 5) return 2;
    if (count <= 10) return 3;
    return 4;
  }

  function renderCalendar() {
    const events = filteredEvents();
    const byDay = new Map();
    for (const e of events) {
      const k = dayKey(e.ts);
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k).push(e);
    }

    els.monthTitle.textContent = `${viewYear}年 ${viewMonth}月`;
    const firstUtc = Date.UTC(viewYear, viewMonth - 1, 1);
    const firstDow = (new Date(firstUtc).getUTCDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    const today = dayKey();

    let monthSum = 0;
    els.daysGrid.innerHTML = '';

    for (let i = 0; i < firstDow; i++) {
      const blank = document.createElement('div');
      blank.className = 'day-cell is-empty';
      els.daysGrid.appendChild(blank);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const list = byDay.get(key) || [];
      monthSum += list.length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `day-cell lv-${heatLevel(list.length)}`;
      if (key === today) btn.classList.add('is-today');
      if (key === selectedDay) btn.classList.add('is-selected');
      btn.innerHTML = `
        <span class="day-num">${d}</span>
        ${list.length > 0 ? `<span class="day-count">${list.length}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        selectedDay = key;
        renderCalendar();
        renderDayTimeline();
      });
      els.daysGrid.appendChild(btn);
    }

    els.monthTotalBadge.textContent = `本月 ${monthSum} 场`;
  }

  function renderDayTimeline() {
    const me = route.role;
    const events = filteredEvents().filter((e) => dayKey(e.ts) === selectedDay).slice().reverse();
    els.dayDetailTitle.textContent = selectedDay === dayKey() ? '今日战绩' : `${selectedDay} 战绩`;
    els.dayDetailBadge.textContent = `${events.length} 条记录`;
    els.dayTimeline.innerHTML = '';

    if (events.length === 0) {
      els.dayTimeline.innerHTML = '<div class="empty-day">这一天还没有竞技记录，去 Dot 开一局吧 ✨</div>';
      return;
    }

    for (const e of events) {
      const meta = GAME_META[e.game] || { name: e.game, icon: '✦' };
      const p = utc8Parts(e.ts);
      const hm = `${String(p.hh).padStart(2, '0')}:${String(p.mm).padStart(2, '0')}`;
      const winnerClass = e.winner === me ? 'is-me' : e.winner === route.partner ? 'is-ta' : 'is-tie';
      const winnerText = e.game === 'fishing'
        ? (e.winner === me ? '我钓获' : 'TA 钓获')
        : (e.winner === me ? '我胜' : e.winner === route.partner ? 'TA 胜' : '平局');

      const row = document.createElement('div');
      row.className = 'arena-event-item';
      row.innerHTML = `
        <div class="arena-event-left">
          <span class="arena-tag is-${e.game}">${meta.icon} ${meta.name}</span>
          <span class="arena-event-text">${e.summary || ''}</span>
        </div>
        <div class="arena-event-right">
          <span class="arena-winner-pill ${winnerClass}">${winnerText}</span>
          <span>${hm}</span>
        </div>
      `;
      els.dayTimeline.appendChild(row);
    }
  }

  function renderFishDex() {
    const catalog = Array.isArray(window.DOT_FISH_CATALOG) ? window.DOT_FISH_CATALOG : [];
    const me = route.role;
    const bestByFish = new Map();
    for (const e of allEvents) {
      if (e.game !== 'fishing' || !e.fishId) continue;
      const cur = bestByFish.get(e.fishId);
      if (!cur || (Number(e.fishCm) || 0) > (Number(cur.fishCm) || 0)) {
        bestByFish.set(e.fishId, e);
      }
    }

    els.dexProgressBadge.textContent = `已解锁 ${bestByFish.size} / ${catalog.length}`;
    els.fishDexGrid.innerHTML = '';

    for (const fish of catalog) {
      const rec = bestByFish.get(fish.id);
      const unlocked = Boolean(rec);
      const isEldritch = Boolean(fish.cthulhu);
      const card = document.createElement('div');
      card.className = `fish-dex-card${unlocked ? ' is-unlocked' : ''}${isEldritch ? ' is-cthulhu' : ''}`;
      const catcher = rec ? (rec.winner === me ? '我' : 'TA') : '';
      const badgeText = isEldritch ? '👁️ 深渊' : '★'.repeat(fish.rarity);
      card.innerHTML = `
        <div class="fish-dex-top">
          <span class="fish-dex-stars${isEldritch ? ' is-cthulhu' : ''}">${badgeText}</span>
          <span class="fish-dex-cm">${unlocked ? `${rec.fishCm}cm` : '???'}</span>
        </div>
        <canvas width="110" height="76" style="width:86px;height:60px;"></canvas>
        <div class="fish-dex-name">${unlocked ? fish.name : '未解锁'}</div>
        <div class="fish-dex-meta">${unlocked ? `${catcher} 钓获` : fish.desc}</div>
      `;
      const canvas = card.querySelector('canvas');
      if (window.dotDrawRealisticFish) {
        window.dotDrawRealisticFish(canvas.getContext('2d'), fish, 55, 38, 0.96, 0.25, { locked: !unlocked, still: true });
      }
      els.fishDexGrid.appendChild(card);
    }
  }

  function renderAll() {
    renderKPIs();
    renderGameCards();
    renderCalendar();
    renderDayTimeline();
    renderFishDex();
  }

  // Event Bindings
  els.filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-game]');
    if (!btn) return;
    activeFilter = btn.dataset.game;
    for (const b of els.filterBar.querySelectorAll('.filter-pill')) {
      b.classList.toggle('is-active', b === btn);
    }
    renderCalendar();
    renderDayTimeline();
  });

  els.prevMonth.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 1) { viewMonth = 12; viewYear -= 1; }
    renderCalendar();
  });

  els.nextMonth.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 12) { viewMonth = 1; viewYear += 1; }
    renderCalendar();
  });

  els.todayBtn.addEventListener('click', () => {
    const p = utc8Parts();
    viewYear = p.y;
    viewMonth = p.m;
    selectedDay = dayKey();
    renderCalendar();
    renderDayTimeline();
  });

  els.refreshBtn.addEventListener('click', () => {
    loadLocal();
    fetchLocalServerArena();
    renderAll();
  });

  // Boot
  route = parseRoute();
  if (!route) {
    els.noRoomView.classList.remove('hidden');
  } else {
    els.dashboard.classList.remove('hidden');
    els.navCalLink.href = `./calendar.html#room=${encodeURIComponent(route.room)}&role=${encodeURIComponent(route.role)}`;
    loadLocal();
    renderAll();
    window.dotOnFishAtlasReady?.(() => renderFishDex());
    connectLocalRealtime();
    fetchLocalServerArena();
    connectSync();
  }
})();
