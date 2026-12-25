// A stand-in for the J Games Library, for tests only: /table asks the game who is in a room, everything else goes to the game itself.
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (u.pathname !== '/table') return env.GAME.fetch(req);
    try { return Response.json(await env.LEGENDS[u.searchParams.get('call') || 'table'](JSON.parse(u.searchParams.get('room')))); } catch (e) { return new Response(e.message, { status: 500 }); }
  }
};
