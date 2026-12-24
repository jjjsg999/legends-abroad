// net.js: a connection to the room that repairs itself.
(function (root) {
'use strict';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', rand = (n, from) => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => from[v % from.length]).join('');
root.NET = {
  code: () => rand(4, LETTERS), id: () => rand(16, 'abcdefghijklmnopqrstuvwxyz0123456789'),
  // o: { role, room, id, open(), message(data), down(code) }. down returns false to stop trying again.
  connect(o) {
    let ws = null, wait = 400, timer = 0, dead = false;
    const go = () => {
      clearTimeout(timer); if (dead) return;
      const mine = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${o.room}&id=${o.id}&role=${o.role}`);
      mine.onopen = () => { if (mine === ws) o.open(); };
      mine.onmessage = e => { wait = 400; let m; try { m = JSON.parse(e.data); } catch (q) { return; } if (mine === ws) o.message(m); };
      mine.onclose = e => { if (mine !== ws) return; ws = null; if (o.down(e.code) === false) { dead = true; return; } timer = setTimeout(go, wait); wait = Math.min(4000, wait * 1.7); };
    };
    go();
    return {
      send: m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); },
      ready: () => !!ws && ws.readyState === 1,
      again: () => { if (!dead && (!ws || ws.readyState > 1)) { wait = 400; go(); } },
      stop: () => { dead = true; clearTimeout(timer); const w = ws; ws = null; if (w) w.close(); }
    };
  }
};
})(globalThis);
