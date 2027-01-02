// Anonymous account: a random secret id and a nickname, both kept in this browser. The server stores only a hash of the id.
const PID_KEY = 'dicechess:pid', NAME_KEY = 'dicechess:name';

export function getPid(): string | undefined {
    try {
        let p = localStorage.getItem(PID_KEY);
        if (!p) {
            const b = new Uint8Array(24); crypto.getRandomValues(b);
            p = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
            localStorage.setItem(PID_KEY, p);
        }
        return p;
    } catch { return undefined; } // private mode: play without an account
}
/** True if this browser already has an account (asking does not create one). */
export const hasPid = (): boolean => { try { return !!localStorage.getItem(PID_KEY); } catch { return false; } };
export const getName = (): string | undefined => { try { return localStorage.getItem(NAME_KEY) ?? undefined; } catch { return undefined; } };
export const setName = (n: string) => { try { localStorage.setItem(NAME_KEY, n); } catch { /* ignore */ } };
/** Host name of the page that frames the game (an embed on another site), so the server can count where games are started. */
export function embedHost(): { embed?: string } {
    try {
        if (window.self === window.top || !document.referrer) return {};
        const h = new URL(document.referrer).hostname;
        return h && h !== window.location.hostname ? { embed: h } : {};
    } catch { return {}; }
}
/** Fields added to create/join so the server can attach this browser's account to the seat. */
export const ident = () => { const pid = getPid(); const name = getName(); return pid ? { pid, ...(name ? { name } : {}) } : {}; };
