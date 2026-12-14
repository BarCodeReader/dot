(() => {
  'use strict';

  const LOCAL_HISTORY_PREFIX = 'jkcp_history_v1_';
  const PENDING_QUEUE_PREFIX = 'jkcp_pending_v1_';
  const OVERRIDE_CONFIG_KEY = 'jkcp_supabase_override';

  function getConfig() {
    let url = (window.DOT_SUPABASE?.url || '').trim().replace(/\/+$/, '');
    let anonKey = (window.DOT_SUPABASE?.anonKey || '').trim();
    if (!url || !anonKey) {
      try {
        const raw = localStorage.getItem(OVERRIDE_CONFIG_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          url = (parsed.url || '').trim().replace(/\/+$/, '');
          anonKey = (parsed.anonKey || '').trim();
        }
      } catch {
        // ignore
      }
    }
    return { url, anonKey, configured: Boolean(url && anonKey) };
  }

  function rpcHeaders(anonKey) {
    const headers = {
      apikey: anonKey,
      'Content-Type': 'application/json',
    };
    // Legacy JWT anon keys (eyJ...) accept Bearer; new sb_publishable_ keys authenticate via apikey header
    if (anonKey.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${anonKey}`;
    }
    return headers;
  }

  function loadLocalHistory(room) {
    try {
      const raw = localStorage.getItem(LOCAL_HISTORY_PREFIX + room);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function saveLocalHistory(room, items) {
    try {
      localStorage.setItem(LOCAL_HISTORY_PREFIX + room, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }

  function mergeEvents(baseList, incomingList) {
    const map = new Map();
    for (const item of [...baseList, ...incomingList]) {
      if (!item || !item.sender || !item.ts) continue;
      const ts = Number(item.ts);
      if (!Number.isFinite(ts) || ts <= 0) continue;
      const id = item.id || item.client_msg_id || `${item.sender}_${ts}`;
      if (!map.has(id)) {
        map.set(id, { id, sender: item.sender, ts });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.ts - b.ts);
  }

  function appendLocalEvent(room, evt) {
    const merged = mergeEvents(loadLocalHistory(room), [evt]);
    saveLocalHistory(room, merged);
    return merged;
  }

  function loadPendingQueue(room) {
    try {
      const raw = localStorage.getItem(PENDING_QUEUE_PREFIX + room);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function savePendingQueue(room, queue) {
    try {
      localStorage.setItem(PENDING_QUEUE_PREFIX + room, JSON.stringify(queue));
    } catch {
      // ignore
    }
  }

  async function postSinglePing(cfg, room, evt) {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/record_dot_ping`, {
      method: 'POST',
      headers: rpcHeaders(cfg.anonKey),
      body: JSON.stringify({
        p_room: room,
        p_sender: evt.sender,
        p_ts: Math.round(Number(evt.ts)),
        p_client_msg_id: evt.id,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
  }

  let flushingRooms = new Set();

  async function flushPending(room) {
    const cfg = getConfig();
    if (!cfg.configured || !room || flushingRooms.has(room)) return;
    const queue = loadPendingQueue(room);
    if (!queue.length) return;

    flushingRooms.add(room);
    try {
      const remaining = [];
      for (const evt of queue) {
        try {
          await postSinglePing(cfg, room, evt);
        } catch {
          remaining.push(evt);
        }
      }
      savePendingQueue(room, remaining);
    } finally {
      flushingRooms.delete(room);
    }
  }

  async function recordPing({ room, sender, ts, id }) {
    if (!room || (sender !== 'a' && sender !== 'b')) return;
    const cleanTs = Math.round(Number(ts || Date.now()));
    const cleanId = id || `${sender}_${cleanTs}`;
    const evt = { id: cleanId, sender, ts: cleanTs };

    appendLocalEvent(room, evt);

    const cfg = getConfig();
    if (!cfg.configured) {
      // Queue it so once Supabase is configured, recent local pings backfill seamlessly
      const q = mergeEvents(loadPendingQueue(room), [evt]);
      savePendingQueue(room, q.slice(-500));
      return;
    }

    try {
      await postSinglePing(cfg, room, evt);
      flushPending(room);
    } catch {
      const q = mergeEvents(loadPendingQueue(room), [evt]);
      savePendingQueue(room, q.slice(-500));
    }
  }

  async function backfillPings(room, sender, timestamps) {
    if (!room || !Array.isArray(timestamps) || !timestamps.length) return;
    const events = timestamps
      .map((ts) => Math.round(Number(ts)))
      .filter((ts) => Number.isFinite(ts) && ts > 0)
      .map((ts) => ({ id: `hist_${sender}_${ts}`, sender, ts }));

    if (!events.length) return;
    const mergedLocal = mergeEvents(loadLocalHistory(room), events);
    saveLocalHistory(room, mergedLocal);

    const cfg = getConfig();
    if (!cfg.configured) return;

    const flagKey = `jkcp_backfilled_${room}_${sender}`;
    try {
      if (localStorage.getItem(flagKey) === '1') return;
    } catch {
      // ignore
    }

    let okCount = 0;
    for (const evt of events) {
      try {
        await postSinglePing(cfg, room, evt);
        okCount += 1;
      } catch {
        // stop early if network error; will retry next boot
        return;
      }
    }
    if (okCount === events.length) {
      try {
        localStorage.setItem(flagKey, '1');
      } catch {
        // ignore
      }
    }
  }

  async function fetchAllPings(room) {
    const localItems = loadLocalHistory(room);
    const cfg = getConfig();
    if (!cfg.configured) {
      return { events: localItems, source: 'local', configured: false };
    }

    // Flush any pending unsynced events first
    await flushPending(room);

    const remoteAll = [];
    let cursor = 0;
    const pageSize = 1000;

    for (let page = 0; page < 50; page++) {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/get_dot_pings`, {
        method: 'POST',
        headers: rpcHeaders(cfg.anonKey),
        body: JSON.stringify({
          p_room: room,
          p_since_ts: cursor,
          p_limit: pageSize,
        }),
      });
      if (!res.ok) {
        throw new Error(`Supabase RPC error: HTTP ${res.status}`);
      }
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) break;

      for (const r of rows) {
        remoteAll.push({
          id: r.client_msg_id || `${r.sender}_${r.ts}`,
          sender: r.sender,
          ts: Number(r.ts),
        });
      }
      cursor = Number(rows[rows.length - 1].ts);
      if (rows.length < pageSize) break;
    }

    const merged = mergeEvents(localItems, remoteAll);
    saveLocalHistory(room, merged);
    return { events: merged, source: 'cloud', configured: true };
  }

  window.DotHistorySync = {
    getConfig,
    recordPing,
    backfillPings,
    flushPending,
    fetchAllPings,
    loadLocalHistory,
  };
})();
