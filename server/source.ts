/**
 * Where a game was started, as a short label for the plays table: 'site', 'y8', 'poki', 'crazygames', 'itch', or the host name of another site that
 * embeds the game. Portals with their own build are known from the socket's Origin header. The /embed page always connects from our own origin, so it
 * tells us the host name of the page around it (`embed`), which is a hint only: anyone can send anything, so it is cleaned and never trusted.
 */
const KNOWN: [RegExp, string][] = [
    [/(^|\.)y8\.com$/, 'y8'],
    [/(^|\.)(poki\.com|poki\.dev|poki-gdn\.com)$/, 'poki'],
    [/(^|\.)(crazygames\.com|crazygames\.io)$/, 'crazygames'],
    [/(^|\.)(itch\.io|itch\.zone)$/, 'itch'],
];
const label = (host: string): string | null => KNOWN.find(([re]) => re.test(host))?.[1] ?? null;
const hostOf = (origin: string | undefined): string => { try { return origin ? new URL(origin).hostname.toLowerCase() : ''; } catch { return ''; } };

export function sourceOf(origin: string | undefined, embed: unknown): string {
    const portal = label(hostOf(origin));
    if (portal) return portal;
    if (typeof embed === 'string') {
        const h = embed.toLowerCase();
        if (h.length <= 60 && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) return label(h) ?? h;
    }
    return 'site';
}
