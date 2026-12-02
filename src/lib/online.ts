import type { ClientMsg, ServerMsg } from './protocol';

const PROD_WS = 'wss://dicechess-ws.silentkillerop.me';
// NEXT_PUBLIC_WS_URL overrides; otherwise localhost talks to a local server and everything else to production.
function wsUrl(): string {
    if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
    const h = typeof window !== 'undefined' ? window.location.hostname : '';
    return h === 'localhost' || h === '127.0.0.1' ? 'ws://localhost:5080' : PROD_WS;
}
const SESSION_KEY = 'dicechess:session';

export interface Session { room: string; token: string }

export function loadSession(room: string): Session | null {
    try {
        const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as Session | null;
        return s && s.room === room ? s : null;
    } catch { return null; }
}
export function saveSession(s: Session) { try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch { /* private mode */ } }
export function clearSession() { try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ } }

export interface NetHandlers {
    onMessage: (m: ServerMsg) => void;
    onStatus: (s: 'connecting' | 'open' | 'closed') => void;
}

let ws: WebSocket | null = null;
let handlers: NetHandlers | null = null;
let firstMsg: ClientMsg | null = null;   // sent on every (re)connect
let wantOpen = false;
let retry = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function open() {
    handlers?.onStatus('connecting');
    const sock = new WebSocket(wsUrl());
    ws = sock;
    sock.onopen = () => { retry = 0; handlers?.onStatus('open'); if (firstMsg) sock.send(JSON.stringify(firstMsg)); };
    sock.onmessage = e => { try { handlers?.onMessage(JSON.parse(e.data)); } catch { /* ignore */ } };
    sock.onclose = () => {
        if (ws !== sock) return;
        ws = null;
        handlers?.onStatus('closed');
        if (wantOpen) { retryTimer = setTimeout(open, Math.min(1000 * 2 ** retry++, 10_000)); }
    };
}

/** Open a connection; `hello` is (re)sent each time the socket opens, so a dropped link resumes the seat. */
export function connect(h: NetHandlers, hello: ClientMsg) {
    disconnect();
    handlers = h; firstMsg = hello; wantOpen = true; retry = 0;
    open();
}

/** After the server confirms a seat, reconnects should rejoin that room instead of creating a new one. */
export function setHello(m: ClientMsg) { firstMsg = m; }

export function send(m: ClientMsg) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); }

export function disconnect() {
    wantOpen = false;
    if (retryTimer) clearTimeout(retryTimer);
    const s = ws; ws = null;
    s?.close();
    handlers = null; firstMsg = null;
}
