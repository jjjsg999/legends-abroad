// worker.js: the room. It passes messages between one big screen and its phones,
// and knows nothing about the fight. The big screen runs the whole game.
// Two kinds of room: a four-letter code, made up afresh for each game, and a group's own permanent room (24 characters),
// which the J Games Library links to. Everything marked 'group' is for the second kind only.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';

const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/, GROUP = /^[0-9a-f]{24}$/, ID = /^[a-z0-9]{8,32}$/;
const MAX_PADS = 8, MAX_PAD_MESSAGE = 600, MAX_SCREEN_MESSAGE = 8000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/ws') return new Response('Not found', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('This address is for the game only.', { status: 426 });
    const code = url.searchParams.get('room') || '', id = url.searchParams.get('id') || '', role = url.searchParams.get('role');
    if (!(CODE.test(code) || GROUP.test(code)) || !ID.test(id) || (role !== 'screen' && role !== 'pad')) return new Response('Bad request', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  }
};

// For the J Games Library: who is in a group's room. It only reads, and the game never needs it.
// The library can call every method of this class, so helpers stay outside it.
export class Library extends WorkerEntrypoint {
  async table(room) { return typeof room === 'string' && GROUP.test(room) ? this.env.ROOMS.get(this.env.ROOMS.idFromName(room)).table() : table([], false); }
}
const table = (people, screen) => ({ phase: 'lobby', people, seated: [], screen });
function person(msg) { // a phone says whose it is: { k: 'me', m: number or null, name }
  let q; try { q = JSON.parse(msg); } catch { return null; }
  return { m: Number.isSafeInteger(q.m) && q.m >= 0 ? q.m : null, name: typeof q.name === 'string' ? q.name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40) : '' };
}

export class Room extends DurableObject {
  // Sockets are tagged 'screen' or 'pad', and each remembers its own id, so the room
  // can go to sleep between messages without losing track of anyone.
  screen() { return this.ctx.getWebSockets('screen').find(s => s.readyState === 1); }
  pads() { return this.ctx.getWebSockets('pad').filter(s => s.readyState === 1); }
  send(ws, m) { try { ws && ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { /* it has just gone */ } }

  async fetch(req) {
    const q = new URL(req.url).searchParams, role = q.get('role'), id = q.get('id'), group = GROUP.test(q.get('room'));
    const [client, server] = Object.values(new WebSocketPair());
    const refuse = (code, why) => { server.accept(); server.close(code, why); return new Response(null, { status: 101, webSocket: client }); };
    if (role === 'screen') {
      const old = this.screen();
      if (old && old.deserializeAttachment().id !== id && !(group && q.get('take') === '1')) return refuse(4001, 'code in use'); // take: 'Use this screen instead'
      if (old) old.close(4002, 'replaced');
    } else {
      for (const p of this.pads()) if (p.deserializeAttachment().id === id) p.close(4002, 'replaced');
      if (this.pads().filter(p => p.deserializeAttachment().id !== id).length >= MAX_PADS) return refuse(4003, 'room full');
      if (!this.screen() && !group) return refuse(4004, 'no game'); // a group's phones may wait here for the big screen
    }
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment(group ? { role, id, group } : { role, id });
    if (role === 'screen') for (const p of this.pads()) { this.send(server, { k: 'join', id: p.deserializeAttachment().id }); this.send(p, { k: 'screen', on: true }); }
    else if (this.screen()) this.send(this.screen(), { k: 'join', id });
    else this.send(server, { k: 'screen', on: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  table() { return table(this.pads().map(p => { const { m = null, name } = p.deserializeAttachment(); return { m, name: name || 'Guest' }; }), !!this.screen()); }

  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string') return;
    const me = ws.deserializeAttachment();
    if (me.role === 'pad') { // phone to big screen: [phone's id, what it said]
      if (me.group && msg.length <= MAX_PAD_MESSAGE && msg.startsWith('{"k":"me"')) { const p = person(msg); if (p) ws.serializeAttachment(Object.assign(me, p)); return; }
      if (msg.length <= MAX_PAD_MESSAGE) this.send(this.screen(), '["' + me.id + '",' + msg + ']');
      return;
    }
    if (msg.length > MAX_SCREEN_MESSAGE) return;
    let m; try { m = JSON.parse(msg); } catch { return; }
    if (!Array.isArray(m)) return; // big screen to phones: [[phone's id, message], ...]
    const pads = this.pads();
    for (const [id, body] of m) this.send(pads.find(p => p.deserializeAttachment().id === id), JSON.stringify(body));
  }

  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const me = ws.deserializeAttachment(); if (!me) return;
    try { ws.close(1000); } catch { /* already closed */ }
    const back = this.ctx.getWebSockets(me.role).some(s => s !== ws && s.readyState === 1 && (s.deserializeAttachment().id === me.id || me.group && me.role === 'screen'));
    if (back) return; // it reconnected before the old connection finished closing, or a group's room moved to another screen
    if (me.role === 'pad') this.send(this.screen(), { k: 'left', id: me.id });
    else for (const p of this.pads()) this.send(p, { k: 'screen', on: false });
  }
}
