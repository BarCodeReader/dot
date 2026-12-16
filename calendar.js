(() => {
  'use strict';

  const SESSION_GAP_MS = 5 * 60 * 1000;
  const TZ_OFFSET_MS = 8 * 60 * 60 * 1000; // UTC+8 (Beijing Time)
  const NICK_STORAGE_KEY = 'jkcp_calendar_nicks';

  const els = {
    syncStatus: document.getElementById('sync-status'),
    noticeBanner: document.getElementById('notice-banner'),
    noRoomView: document.getElementById('no-room-view'),
    dashboard: document.getElementById('dashboard'),

    nickMeBtn: document.getElementById('nick-me-btn'),
    nickTaBtn: document.getElementById('nick-ta-btn'),
    nickMeLabel: document.getElementById('nick-me-label'),
    nickTaLabel: document.getElementById('nick-ta-label'),
    refreshBtn: document.getElementById('refresh-btn'),
    exportBtn: document.getElementById('export-btn'),

    statTotal: document.getElementById('stat-total'),
    statSplit: document.getElementById('stat-split'),
    statStreak: document.getElementById('stat-streak'),
    statBestStreak: document.getElementById('stat-best-streak'),
    statDays: document.getElementById('stat-days'),
    statFirstDay: document.getElementById('stat-first-day'),
    statPeakCount: document.getElementById('stat-peak-count'),
    statPeakDay: document.getElementById('stat-peak-day'),

    prevMonth: document.getElementById('prev-month'),
    nextMonth: document.getElementById('next-month'),
    todayBtn: document.getElementById('today-btn'),
    monthTitle: document.getElementById('month-title'),
    monthTotalBadge: document.getElementById('month-total-badge'),
    daysGrid: document.getElementById('days-grid'),

    selectedDayTitle: document.getElementById('selected-day-title'),
    selectedDaySub: document.getElementById('selected-day-sub'),
    dayRatioWrap: document.getElementById('day-ratio-wrap'),
    dayMeCount: document.getElementById('day-me-count'),
    dayTaCount: document.getElementById('day-ta-count'),
    dayRatioMe: document.getElementById('day-ratio-me'),
    dayRatioTa: document.getElementById('day-ratio-ta'),
    timelineList: document.getElementById('timeline-list'),

    prevYear: document.getElementById('prev-year'),
    nextYear: document.getElementById('next-year'),
    yearTitle: document.getElementById('year-title'),
    yearTotalBadge: document.getElementById('year-total-badge'),
    heatmapMonths: document.getElementById('heatmap-months'),
    heatmapGrid: document.getElementById('heatmap-grid'),
    hourlyPeak: document.getElementById('hourly-peak'),
    hourlyBars: document.getElementById('hourly-bars'),

    tooltip: document.getElementById('heatmap-tooltip'),
    toast: document.getElementById('toast'),
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function utc8Parts(ts) {
    const d = new Date(ts + TZ_OFFSET_MS);
    return {
      y: d.getUTCFullYear(),
      m: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hh: d.getUTCHours(),
      mm: d.getUTCMinutes(),
    };
  }

  function dateKeyFromDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function dateKeyFromTs(ts) {
    const p = utc8Parts(ts);
    return `${p.y}-${pad2(p.m)}-${pad2(p.day)}`;
  }

  function formatHM(ts) {
    const p = utc8Parts(ts);
    return `${pad2(p.hh)}:${pad2(p.mm)}`;
  }

  function formatCNDate(key) {
    const [y, m, d] = key.split('-').map(Number);
    return `${y}年${m}月${d}日`;
  }

  function heatLevel(count) {
    if (count <= 0) return 0;
    if (count <= 2) return 1;
    if (count <= 5) return 2;
    if (count <= 11) return 3;
    return 4;
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('visible'), 2200);
  }

  function parseRoute() {
    const rawHash = window.location.hash.replace(/^#/, '');
    const rawSearch = window.location.search.replace(/^\?/, '');
    const params = new URLSearchParams(rawHash || rawSearch);
    const room = (params.get('room') || '').trim();
    const role = (params.get('role') || 'a').trim().toLowerCase();
    const demo = params.get('demo') === '1';
    if (!room && !demo) return null;
    const validRole = role === 'b' ? 'b' : 'a';
    return {
      room: room || 'demo_calendar_preview',
      role: validRole,
      partner: validRole === 'a' ? 'b' : 'a',
      demo,
    };
  }

  function loadNicks() {
    try {
      const raw = localStorage.getItem(NICK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { me: parsed.me || '我', ta: parsed.ta || 'TA' };
      }
    } catch {
      // ignore
    }
    return { me: '我', ta: 'TA' };
  }

  function saveNicks(nicks) {
    try {
      localStorage.setItem(NICK_STORAGE_KEY, JSON.stringify(nicks));
    } catch {
      // ignore
    }
  }

  // Generate charming sample data ONLY when ?demo=1 is explicitly requested
  function buildDemoEvents() {
    const now = Date.now();
    const out = [];
    for (let daysAgo = 45; daysAgo >= 0; daysAgo--) {
      if (daysAgo > 5 && Math.random() < 0.28) continue;
      const base = new Date(now - daysAgo * 86400000);
      const sessions = 1 + Math.floor(Math.random() * 5);
      for (let s = 0; s < sessions; s++) {
        const hour = [9, 10, 11, 14, 15, 16, 17, 21, 22][Math.floor(Math.random() * 9)];
        const min = Math.floor(Math.random() * 55);
        base.setHours(hour, min, 0, 0);
        const sender = Math.random() < 0.5 ? 'a' : 'b';
        const clicks = 1 + (Math.random() < 0.35 ? Math.floor(Math.random() * 3) : 0);
        for (let c = 0; c < clicks; c++) {
          const ts = base.getTime() + c * 3500;
          if (ts <= now) {
            out.push({ id: `demo_${daysAgo}_${s}_${c}`, sender, ts });
          }
        }
      }
    }
    return out.sort((a, b) => a.ts - b.ts);
  }

  const nowUtc8 = utc8Parts(Date.now());
  const todayKey = `${nowUtc8.y}-${pad2(nowUtc8.m)}-${pad2(nowUtc8.day)}`;

  const appState = {
    route: parseRoute(),
    nicks: loadNicks(),
    events: [],
    byDay: new Map(), // 'YYYY-MM-DD' -> { total, me, ta, items: [] }
    viewYear: nowUtc8.y,
    viewMonth: nowUtc8.m - 1, // 0..11
    heatmapYear: nowUtc8.y,
    selectedDay: todayKey,
  };

  function indexEvents() {
    const byDay = new Map();
    const myRole = appState.route.role;

    for (const evt of appState.events) {
      const key = dateKeyFromTs(evt.ts);
      let bucket = byDay.get(key);
      if (!bucket) {
        bucket = { total: 0, me: 0, ta: 0, items: [] };
        byDay.set(key, bucket);
      }
      bucket.total += 1;
      if (evt.sender === myRole) bucket.me += 1;
      else bucket.ta += 1;
      bucket.items.push(evt);
    }

    for (const bucket of byDay.values()) {
      bucket.items.sort((a, b) => a.ts - b.ts);
    }
    appState.byDay = byDay;
  }

  function computeStreaks() {
    const keys = Array.from(appState.byDay.keys()).sort();
    if (!keys.length) return { current: 0, best: 0, firstKey: '' };

    const toDayNum = (k) => {
      const [y, m, d] = k.split('-').map(Number);
      return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    };

    const nums = keys.map(toDayNum);
    let best = 1;
    let run = 1;
    for (let i = 1; i < nums.length; i++) {
      if (nums[i] === nums[i - 1] + 1) {
        run += 1;
        if (run > best) best = run;
      } else {
        run = 1;
      }
    }

    const todayNum = toDayNum(todayKey);
    const lastNum = nums[nums.length - 1];
    let current = 0;
    if (lastNum === todayNum || lastNum === todayNum - 1) {
      current = 1;
      for (let i = nums.length - 2; i >= 0; i--) {
        if (nums[i] === nums[i + 1] - 1) current += 1;
        else break;
      }
    }

    return { current, best, firstKey: keys[0] };
  }

  function renderNicks() {
    els.nickMeLabel.textContent = appState.nicks.me;
    els.nickTaLabel.textContent = appState.nicks.ta;
  }

  function renderStats() {
    const myRole = appState.route.role;
    let meTotal = 0;
    let taTotal = 0;
    let peakKey = '';
    let peakCount = 0;

    for (const [k, b] of appState.byDay.entries()) {
      meTotal += b.me;
      taTotal += b.ta;
      if (b.total > peakCount) {
        peakCount = b.total;
        peakKey = k;
      }
    }

    const total = meTotal + taTotal;
    const streaks = computeStreaks();

    els.statTotal.textContent = String(total);
    els.statSplit.textContent = `${appState.nicks.me}发 ${meTotal} · ${appState.nicks.ta}发 ${taTotal}`;
    els.statStreak.textContent = String(streaks.current);
    els.statBestStreak.textContent = `最长 ${streaks.best} 天`;
    els.statDays.textContent = String(appState.byDay.size);
    els.statFirstDay.textContent = streaks.firstKey
      ? `始于 ${formatCNDate(streaks.firstKey)}`
      : '等待第一次点亮';
    els.statPeakCount.textContent = String(peakCount);
    els.statPeakDay.textContent = peakKey ? formatCNDate(peakKey) : '—';
  }

  function renderMonthCalendar() {
    const year = appState.viewYear;
    const month = appState.viewMonth;
    els.monthTitle.textContent = `${year}年 ${month + 1}月`;

    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday-first offset (0=Mon .. 6=Sun)
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    els.daysGrid.innerHTML = '';
    let monthTotal = 0;

    for (let i = 0; i < startOffset; i++) {
      const pad = document.createElement('div');
      pad.className = 'day-cell is-empty';
      els.daysGrid.appendChild(pad);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      const bucket = appState.byDay.get(key);
      const count = bucket ? bucket.total : 0;
      monthTotal += count;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `day-cell lv-${heatLevel(count)}`;
      if (key === todayKey) btn.classList.add('is-today');
      if (key === appState.selectedDay) btn.classList.add('is-selected');
      btn.innerHTML = `<span class="day-num">${day}</span><span class="day-count">${count > 0 ? count : ''}</span>`;
      btn.addEventListener('click', () => {
        appState.selectedDay = key;
        renderMonthCalendar();
        renderDayTimeline();
      });
      els.daysGrid.appendChild(btn);
    }

    els.monthTotalBadge.textContent = `本月 ${monthTotal} 次`;
  }

  // Group a day's events into cozy 5-minute sessions by same sender
  function groupDaySessions(items) {
    const sessions = [];
    for (const evt of items) {
      const last = sessions[sessions.length - 1];
      if (
        last &&
        last.sender === evt.sender &&
        evt.ts - last.lastTs <= SESSION_GAP_MS
      ) {
        last.lastTs = evt.ts;
        last.count += 1;
      } else {
        sessions.push({
          sender: evt.sender,
          startTs: evt.ts,
          lastTs: evt.ts,
          count: 1,
        });
      }
    }
    return sessions;
  }

  function renderDayTimeline() {
    const key = appState.selectedDay;
    const bucket = appState.byDay.get(key);
    const isToday = key === todayKey;
    els.selectedDayTitle.textContent = isToday ? `今天 · ${formatCNDate(key)}` : formatCNDate(key);

    if (!bucket || bucket.total === 0) {
      els.selectedDaySub.textContent = '这一天还没有点亮记录';
      els.dayRatioWrap.classList.add('hidden');
      els.timelineList.innerHTML = `<div class="timeline-empty"><span>✦</span><span>安静的一天，等待暖光亮起</span></div>`;
      return;
    }

    els.selectedDaySub.textContent = `共互相想念 ${bucket.total} 次`;
    els.dayRatioWrap.classList.remove('hidden');
    els.dayMeCount.textContent = `${appState.nicks.me}发 ${bucket.me}`;
    els.dayTaCount.textContent = `${appState.nicks.ta}发 ${bucket.ta}`;
    const mePct = (bucket.me / bucket.total) * 100;
    els.dayRatioMe.style.width = `${mePct}%`;
    els.dayRatioTa.style.width = `${100 - mePct}%`;

    const myRole = appState.route.role;
    const sessions = groupDaySessions(bucket.items).reverse(); // newest on top
    els.timelineList.innerHTML = '';

    for (const s of sessions) {
      const isMe = s.sender === myRole;
      const item = document.createElement('div');
      item.className = 'timeline-item';

      const who = isMe ? appState.nicks.me : appState.nicks.ta;
      const other = isMe ? appState.nicks.ta : appState.nicks.me;
      const label = s.count > 1
        ? `${who}想了${other} ${s.count} 次`
        : `${who}想了${other}`;

      item.innerHTML = `
        <div class="timeline-left">
          <span class="timeline-dot ${isMe ? 'is-me' : 'is-ta'}"></span>
          <span class="timeline-text">${label}</span>
        </div>
        <span class="timeline-time">${formatHM(s.lastTs)}</span>
      `;
      els.timelineList.appendChild(item);
    }
  }

  function showTooltip(el, text) {
    const rect = el.getBoundingClientRect();
    els.tooltip.textContent = text;
    els.tooltip.style.left = `${rect.left + rect.width / 2}px`;
    els.tooltip.style.top = `${rect.top - 8}px`;
    els.tooltip.classList.remove('hidden');
  }

  function hideTooltip() {
    els.tooltip.classList.add('hidden');
  }

  function renderYearHeatmap() {
    const year = appState.heatmapYear;
    els.yearTitle.textContent = `${year} 全年暖光记录`;

    const jan1 = new Date(year, 0, 1);
    const dec31 = new Date(year, 11, 31);
    const startPad = (jan1.getDay() + 6) % 7; // Monday = 0

    els.heatmapGrid.innerHTML = '';
    els.heatmapMonths.innerHTML = '';

    let yearTotal = 0;
    const monthStartCol = new Map();

    for (let i = 0; i < startPad; i++) {
      const pad = document.createElement('div');
      pad.className = 'hm-cell is-pad';
      els.heatmapGrid.appendChild(pad);
    }

    let cellIdx = startPad;
    for (let d = new Date(jan1); d <= dec31; d.setDate(d.getDate() + 1)) {
      const key = dateKeyFromDate(d);
      const col = Math.floor(cellIdx / 7);
      if (d.getDate() === 1 && !monthStartCol.has(d.getMonth())) {
        monthStartCol.set(d.getMonth(), col);
      }

      const bucket = appState.byDay.get(key);
      const count = bucket ? bucket.total : 0;
      yearTotal += count;

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `hm-cell lv-${heatLevel(count)}`;
      const tip = count > 0
        ? `${key} · 共 ${count} 次（${appState.nicks.me} ${bucket.me} · ${appState.nicks.ta} ${bucket.ta}）`
        : `${key} · 0 次`;

      cell.addEventListener('mouseenter', () => showTooltip(cell, tip));
      cell.addEventListener('mouseleave', hideTooltip);
      cell.addEventListener('click', () => {
        const [yy, mm] = key.split('-').map(Number);
        appState.viewYear = yy;
        appState.viewMonth = mm - 1;
        appState.selectedDay = key;
        renderMonthCalendar();
        renderDayTimeline();
        window.scrollTo({ top: 140, behavior: 'smooth' });
      });

      els.heatmapGrid.appendChild(cell);
      cellIdx += 1;
    }

    const totalCols = Math.ceil(cellIdx / 7);
    const monthLabels = new Array(totalCols).fill('');
    for (const [m, col] of monthStartCol.entries()) {
      monthLabels[col] = `${m + 1}月`;
    }
    for (let c = 0; c < totalCols; c++) {
      const span = document.createElement('span');
      span.textContent = monthLabels[c];
      els.heatmapMonths.appendChild(span);
    }

    els.yearTotalBadge.textContent = `全年 ${yearTotal} 次`;
  }

  function renderHourlyChart() {
    const counts = new Array(24).fill(0);
    for (const evt of appState.events) {
      const h = utc8Parts(evt.ts).hh;
      counts[h] += 1;
    }
    const maxVal = Math.max(...counts, 0);
    const peakHour = maxVal > 0 ? counts.indexOf(maxVal) : -1;

    els.hourlyPeak.textContent = peakHour >= 0
      ? `最常想念：${pad2(peakHour)}:00 - ${pad2(peakHour)}:59（${maxVal} 次）`
      : '等待更多记录';

    els.hourlyBars.innerHTML = '';
    for (let h = 0; h < 24; h++) {
      const wrap = document.createElement('div');
      wrap.className = 'hour-bar-wrap';
      const bar = document.createElement('div');
      const pct = maxVal > 0 ? Math.max(8, Math.round((counts[h] / maxVal) * 100)) : 6;
      bar.className = counts[h] === 0 ? 'hour-bar is-zero' : 'hour-bar';
      bar.style.height = counts[h] === 0 ? '4px' : `${pct}%`;

      const tip = `${pad2(h)}:00 - ${pad2(h)}:59 · ${counts[h]} 次`;
      wrap.addEventListener('mouseenter', () => showTooltip(bar, tip));
      wrap.addEventListener('mouseleave', hideTooltip);

      wrap.appendChild(bar);
      els.hourlyBars.appendChild(wrap);
    }
  }

  function renderAll() {
    renderNicks();
    indexEvents();
    renderStats();
    renderMonthCalendar();
    renderDayTimeline();
    renderYearHeatmap();
    renderHourlyChart();
  }

  async function loadHistory(showDoneToast = false) {
    if (!appState.route) return;
    els.syncStatus.textContent = '正在同步记录…';

    if (appState.route.demo) {
      appState.events = buildDemoEvents();
      els.syncStatus.textContent = `演示模式 · ${appState.events.length} 条示例记录`;
      els.noticeBanner.classList.add('hidden');
      renderAll();
      return;
    }

    try {
      const result = await window.DotHistorySync.fetchAllPings(appState.route.room);
      appState.events = result.events || [];

      if (result.configured) {
        els.noticeBanner.classList.add('hidden');
        els.syncStatus.textContent = `已连接 Supabase 云端 · 共 ${appState.events.length} 条永久记录`;
      } else {
        els.noticeBanner.textContent =
          'Supabase 云端数据库尚未填入密钥，当前仅展示本机缓存记录。配置完 supabase-config.js 后即可永久同步两台设备与手机的历史记录。';
        els.noticeBanner.classList.remove('hidden');
        els.syncStatus.textContent = `本地预览模式 · ${appState.events.length} 条记录`;
      }
      renderAll();
      if (showDoneToast) showToast('已刷新最新记录');
    } catch (err) {
      appState.events = window.DotHistorySync.loadLocalHistory(appState.route.room);
      els.syncStatus.textContent = `云端暂时不可达，已显示本地缓存（${appState.events.length} 条）`;
      renderAll();
      if (showDoneToast) showToast('刷新失败，请检查网络');
      console.error(err);
    }
  }

  // ---------------- Event Bindings ----------------
  els.prevMonth.addEventListener('click', () => {
    appState.viewMonth -= 1;
    if (appState.viewMonth < 0) {
      appState.viewMonth = 11;
      appState.viewYear -= 1;
    }
    renderMonthCalendar();
  });

  els.nextMonth.addEventListener('click', () => {
    appState.viewMonth += 1;
    if (appState.viewMonth > 11) {
      appState.viewMonth = 0;
      appState.viewYear += 1;
    }
    renderMonthCalendar();
  });

  els.todayBtn.addEventListener('click', () => {
    const cur = utc8Parts(Date.now());
    appState.viewYear = cur.y;
    appState.viewMonth = cur.m - 1;
    appState.selectedDay = `${cur.y}-${pad2(cur.m)}-${pad2(cur.day)}`;
    renderMonthCalendar();
    renderDayTimeline();
  });

  els.prevYear.addEventListener('click', () => {
    appState.heatmapYear -= 1;
    renderYearHeatmap();
  });

  els.nextYear.addEventListener('click', () => {
    appState.heatmapYear += 1;
    renderYearHeatmap();
  });

  els.nickMeBtn.addEventListener('click', () => {
    const next = window.prompt('设置你自己的本地昵称：', appState.nicks.me);
    if (next && next.trim()) {
      appState.nicks.me = next.trim().slice(0, 12);
      saveNicks(appState.nicks);
      renderAll();
    }
  });

  els.nickTaBtn.addEventListener('click', () => {
    const next = window.prompt('设置对方的本地昵称：', appState.nicks.ta);
    if (next && next.trim()) {
      appState.nicks.ta = next.trim().slice(0, 12);
      saveNicks(appState.nicks);
      renderAll();
    }
  });

  els.refreshBtn.addEventListener('click', () => loadHistory(true));

  els.exportBtn.addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      room: appState.route?.room || '',
      count: appState.events.length,
      events: appState.events,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dot-memories-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出回忆备份 JSON');
  });

  // ---------------- Boot ----------------
  if (!appState.route) {
    els.noRoomView.classList.remove('hidden');
    els.syncStatus.textContent = '未检测到房间口令';
  } else {
    const arenaLink = document.getElementById('open-arena-link');
    if (arenaLink) {
      arenaLink.href = `./leaderboard.html#room=${encodeURIComponent(appState.route.room)}&role=${encodeURIComponent(appState.route.role)}`;
    }
    els.dashboard.classList.remove('hidden');
    loadHistory(false);
  }
})();
