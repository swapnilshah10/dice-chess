/**
 * Game-portal builds (Poki, CrazyGames). NEXT_PUBLIC_PORTAL is fixed at build time, so the normal site build
 * keeps none of this: every helper below is a no-op there and the SDK script is never loaded.
 *
 * The SDK script itself is added by the portal layout (src/app/(portal)/layout.tsx); this module only talks to it.
 */
export type Portal = 'poki' | 'crazygames' | null;

export const PORTAL: Portal = (() => {
    const p = process.env.NEXT_PUBLIC_PORTAL;
    return p === 'poki' || p === 'crazygames' ? p : null;
})();
export const isPortal = PORTAL !== null;

interface PokiSdk {
    init: () => Promise<void>;
    gameLoadingFinished: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    commercialBreak: (beforeAd?: () => void) => Promise<void>;
    shareableURL: (params: Record<string, string>) => Promise<string>;
    getURLParam: (name: string) => string | null | undefined;
}
interface CrazySdk {
    init: () => Promise<void>;
    environment: string;
    game: {
        gameplayStart: () => void;
        gameplayStop: () => void;
        loadingStart: () => void;
        loadingStop: () => void;
        happytime: () => void;
        inviteLink: (params: Record<string, string>) => string;
        getInviteParam: (name: string) => string | null;
        updateRoom?: (r: { roomId?: string; isJoinable?: boolean; inviteParams?: Record<string, string> }) => void;
        leftRoom?: () => void;
    };
    ad: { requestAd: (type: 'midgame' | 'rewarded', cb: { adStarted: () => void; adFinished: () => void; adError: (e: unknown) => void }) => void };
}
declare global {
    interface Window { PokiSDK?: PokiSdk; CrazyGames?: { SDK?: CrazySdk } }
}

const poki = (): PokiSdk | undefined => (PORTAL === 'poki' && typeof window !== 'undefined' ? window.PokiSDK : undefined);
const crazy = (): CrazySdk | undefined => {
    if (PORTAL !== 'crazygames' || typeof window === 'undefined') return undefined;
    const s = window.CrazyGames?.SDK;
    return s && s.environment !== 'disabled' && s.environment !== 'uninitialized' ? s : undefined;
};
/** SDK calls must never break the game: an ad blocker can remove the SDK, and CrazyGames throws when disabled. */
const safe = (f: () => void) => { try { f(); } catch { /* SDK missing or disabled */ } };

let ready: Promise<void> | null = null;
/** Initialise the portal SDK once. Resolves even when the SDK is blocked or fails, so the game always starts. */
export function initPortal(): Promise<void> {
    if (!isPortal) return Promise.resolve();
    if (ready) return ready;
    ready = (async () => {
        try {
            if (PORTAL === 'poki' && window.PokiSDK) await window.PokiSDK.init();
            if (PORTAL === 'crazygames' && window.CrazyGames?.SDK) {
                safe(() => window.CrazyGames!.SDK!.game.loadingStart());
                await window.CrazyGames.SDK.init();
            }
        } catch { /* blocked: play without ads */ }
    })();
    return ready;
}

/** The game is on screen and can be played. */
export function loadingFinished() {
    safe(() => poki()?.gameLoadingFinished());
    safe(() => crazy()?.game.loadingStop());
}

// The portals reject two starts or two stops in a row, so track the state here.
let playing = false;
export function gameplayStart() {
    if (!isPortal || playing) return;
    playing = true;
    safe(() => poki()?.gameplayStart());
    safe(() => crazy()?.game.gameplayStart());
}
export function gameplayStop() {
    if (!isPortal || !playing) return;
    playing = false;
    safe(() => poki()?.gameplayStop());
    safe(() => crazy()?.game.gameplayStop());
}
export function happytime() { safe(() => crazy()?.game.happytime()); }

let adMuteHandler: ((muted: boolean) => void) | null = null;
/** Lets the sound module mute itself while an ad plays. */
export function onAdMute(f: (muted: boolean) => void) { adMuteHandler = f; }

/**
 * Ask the portal for an ad break between games. The portal decides whether an ad really plays (and how often);
 * the promise resolves when play can go on. Never rejects and never waits more than 60 s.
 */
export function commercialBreak(): Promise<void> {
    if (!isPortal) return Promise.resolve();
    gameplayStop();
    const mute = (m: boolean) => safe(() => adMuteHandler?.(m));
    const run = new Promise<void>(resolve => {
        const p = poki();
        if (p) {
            try { p.commercialBreak(() => mute(true)).then(() => resolve(), () => resolve()); } catch { resolve(); }
            return;
        }
        const c = crazy();
        if (c) {
            try {
                c.ad.requestAd('midgame', {
                    adStarted: () => mute(true),
                    adFinished: () => resolve(),
                    adError: () => resolve(),
                });
            } catch { resolve(); }
            return;
        }
        resolve();
    });
    const timeout = new Promise<void>(resolve => setTimeout(resolve, 60_000));
    return Promise.race([run, timeout]).finally(() => mute(false));
}

/** Invite link for a room: the portal's own shareable link, so friends open the game on the portal. */
export async function portalInviteLink(room: string): Promise<string> {
    const p = poki();
    if (p) { try { return await p.shareableURL({ room }); } catch { return ''; } }
    const c = crazy();
    if (c) { try { return c.game.inviteLink({ room }); } catch { return ''; } }
    return '';
}
/** Room code from an invite link opened on the portal, if any. */
export function portalInviteRoom(): string | null {
    const p = poki();
    if (p) { try { return p.getURLParam('room') || null; } catch { return null; } }
    const c = crazy();
    if (c) { try { return c.game.getInviteParam('room'); } catch { return null; } }
    return null;
}
/** Tell CrazyGames which room the player is in, so its own Invite / Join buttons work. */
export function portalRoom(room: string | null, joinable: boolean) {
    const c = crazy();
    if (!c) return;
    safe(() => {
        if (!room) c.game.leftRoom?.();
        else c.game.updateRoom?.({ roomId: room, isJoinable: joinable, inviteParams: { room } });
    });
}
