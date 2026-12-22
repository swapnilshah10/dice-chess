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
export const getName = (): string | undefined => { try { return localStorage.getItem(NAME_KEY) ?? undefined; } catch { return undefined; } };
export const setName = (n: string) => { try { localStorage.setItem(NAME_KEY, n); } catch { /* ignore */ } };
/** Fields added to create/join so the server can attach this browser's account to the seat. */
export const ident = () => { const pid = getPid(); const name = getName(); return pid ? { pid, ...(name ? { name } : {}) } : {}; };
