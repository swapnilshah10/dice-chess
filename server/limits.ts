import type { IncomingMessage } from 'node:http';

/** Sliding-window counter per key. In memory: the game server is a single process and rooms are in memory too. */
export class RateLimiter {
    private hits = new Map<string, number[]>();
    constructor(private max: number, private windowMs: number) {}

    /** Records an attempt. Returns false when the key is over its budget (the attempt is not counted then). */
    take(key: string, now = Date.now()): boolean {
        const recent = (this.hits.get(key) ?? []).filter(t => now - t < this.windowMs);
        if (recent.length >= this.max) { this.hits.set(key, recent); return false; }
        recent.push(now);
        this.hits.set(key, recent);
        return true;
    }

    /** Drops keys with no recent hits so the map cannot grow without bound. */
    sweep(now = Date.now()) {
        for (const [k, v] of this.hits) if (v.every(t => now - t >= this.windowMs)) this.hits.delete(k);
    }
    get size() { return this.hits.size; }
}

/** Counts open items per key (e.g. live sockets per IP). */
export class ConcurrencyCap {
    private open = new Map<string, number>();
    constructor(private max: number) {}
    acquire(key: string): boolean {
        const n = this.open.get(key) ?? 0;
        if (n >= this.max) return false;
        this.open.set(key, n + 1);
        return true;
    }
    release(key: string) {
        const n = (this.open.get(key) ?? 0) - 1;
        if (n <= 0) this.open.delete(key); else this.open.set(key, n);
    }
    get size() { return this.open.size; }
}

/**
 * Client IP. The server only listens on loopback behind the Cloudflare tunnel, so `cf-connecting-ip` is set by
 * Cloudflare and cannot be forged by a visitor. Falls back to the socket address for local development.
 */
export function clientIp(req: IncomingMessage): string {
    const cf = req.headers['cf-connecting-ip'];
    const v = Array.isArray(cf) ? cf[0] : cf;
    return (v && v.length <= 64 ? v : req.socket.remoteAddress) ?? 'unknown';
}

export const LIMITS = {
    socketsPerIp: 8,            // simultaneous WebSocket connections
    connectsPerMin: 30,         // new WebSocket handshakes per IP per minute
    createsPer10Min: 12,        // rooms created per IP per 10 minutes (bots included)
    botCreatesPer10Min: 6,      // computer games per IP per 10 minutes (each one costs Stockfish time; Beginner uses none and is not counted)
    joinsPerMin: 20,            // join attempts per IP per minute (stops room-code guessing)
    openRoomsPerIp: 4,          // rooms an IP may own at once: friend games and computer games are counted separately
};
