// Live chat: WebSocket /api/ws (03-conversations.md). It only tells a browser which conversation changed;
// reading stays on GET /api/conversations/:id, so access is checked in one place.
// shortcut: clients live in this process's memory, use PostgreSQL LISTEN/NOTIFY when running more than one server.
import { WebSocketServer } from 'ws';
import { accessToken, sameOrigin, userFromToken } from './middleware/auth.js';
import { query } from './db/pool.js';

const AUTH_MS = 5000;
const PING_MS = 30000;
const RECENT_MS = 10000;
const clients = new Map(); // signed-in socket → user
let lastChange = 0;

function parse(data) {
  try {
    return JSON.parse(data) ?? {};
  } catch {
    return {};
  }
}

// headers: of the request that opened the socket. Its cookie counts only when our own page opened it.
async function signIn(ws, data, headers) {
  const { type, token = sameOrigin(headers) ? accessToken(headers) : null } = parse(data);
  const found = type === 'auth' && typeof token === 'string' ? await userFromToken(token) : null;
  if (!found) return ws.close(4401);
  if (!['customer', 'admin'].includes(found.user.role)) return ws.close(4403);
  if (ws.readyState !== ws.OPEN) return;
  const expiry = setTimeout(() => ws.close(4401), found.expiresAt - Date.now());
  ws.once('close', () => {
    clearTimeout(expiry);
    clients.delete(ws);
  });
  clients.set(ws, found.user);
  ws.send(JSON.stringify({ type: 'ready', recent: Date.now() - lastChange < RECENT_MS }));
}

export function attachRealtime(server) {
  const wss = new WebSocketServer({ server, path: '/api/ws', maxPayload: 4096 });
  wss.on('connection', (ws, req) => {
    const late = setTimeout(() => ws.close(4401), AUTH_MS);
    ws.alive = true;
    ws.on('pong', () => (ws.alive = true));
    ws.on('error', () => ws.terminate());
    ws.once('close', () => clearTimeout(late));
    ws.once('message', (data) => {
      clearTimeout(late);
      signIn(ws, data, req.headers).catch((e) => {
        console.error(e);
        ws.close(1011);
      });
    });
  });
  // A browser that vanished without closing (sleep, lost network) never answers the ping.
  const ping = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate();
      ws.alive = false;
      if (ws.readyState === ws.OPEN) ws.ping();
    }
  }, PING_MS);
  server.once('close', () => clearInterval(ping));
}

// Call after the change is committed. Never fails the request that made the change.
async function announce(sql, id) {
  lastChange = Date.now();
  if (!clients.size) return;
  try {
    const {
      rows: [c],
    } = await query(sql, [id]);
    if (!c) return;
    const message = JSON.stringify({ type: 'conversation.changed', conversationId: c.id });
    for (const [ws, user] of clients) if (user.role === 'admin' || user.id === c.customer_id) ws.send(message);
  } catch (e) {
    console.error(e);
  }
}
export const conversationChanged = (id) => announce('SELECT id, customer_id FROM conversations WHERE id = $1', id);
// By customer, not by bookings.conversation_id: a booking may have none, a customer always has one conversation.
export const bookingChanged = (id) =>
  announce(
    'SELECT c.id, c.customer_id FROM conversations c JOIN bookings b ON b.customer_id = c.customer_id WHERE b.id = $1',
    id,
  );
