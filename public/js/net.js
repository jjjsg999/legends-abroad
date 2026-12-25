// net.js: a connection to the room that repairs itself.
(function (root) {
'use strict';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', rand = (n, from) => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => from[v % from.length]).join('');
root.NET = {
  code: () => rand(4, LETTERS), id: () => rand(16, 'abcdefghijklmnopqrstuvwxyz0123456789'),
  // What the library puts after the # of a link: r.<group's room>, and on a phone .<person's number>.<name>. Nothing, or anything else: an ordinary game.
  group() { const g = /^#r\.([0-9a-f]{24})(?:\.(\d{1,9})\.(.*))?$/.exec(location.hash); if (!g) return null; let name = ''; try { name = decodeURIComponent(g[3] || ''); } catch (e) { /* a damaged link still opens the room */ } return { room: g[1], m: g[2] ? +g[2] : null, name: name.trim().slice(0, 40) }; },
  // o: { role, room, id, take, open(), message(data), down(code) }. down returns false to stop trying again. take: a group's room moves here from another screen.
  connect(o) {
    let ws = null, wait = 400, timer = 0, dead = false;
    const go = () => {
      clearTimeout(timer); if (dead) return;
      const mine = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${o.room}&id=${o.id}&role=${o.role}${o.take ? '&take=1' : ''}`);
      mine.onopen = () => { if (mine === ws) { o.take = false; o.open(); } };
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
