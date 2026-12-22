/** Synthesised sound effects (Web Audio, no audio files). Muting is remembered in localStorage. */
export type Sfx = 'roll' | 'move' | 'capture' | 'check' | 'win' | 'lose' | 'draw' | 'react';

const KEY = 'dicechess-sound';
let ctx: AudioContext | null = null;
let muted: boolean | null = null;
const subs = new Set<() => void>();
// Muted while a portal ad plays (not saved, unlike the player's own mute).
let adMuted = false;
export const setAdMuted = (m: boolean) => {
    adMuted = m;
    if (ctx) void (m ? ctx.suspend() : ctx.resume()).catch(() => {});
};

export const isMuted = (): boolean => {
    if (muted === null) {
        try { muted = typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '0'; } catch { muted = false; }
    }
    return muted;
};
export const setMuted = (m: boolean) => {
    muted = m;
    try { localStorage.setItem(KEY, m ? '0' : '1'); } catch { /* storage blocked */ }
    subs.forEach(f => f());
};
export const subscribeMuted = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

function audio(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        try { ctx = new AC(); } catch { return null; }
    }
    if (ctx.state === 'suspended' && !adMuted) void ctx.resume().catch(() => {});
    return ctx;
}

function tone(c: AudioContext, t0: number, f0: number, f1: number, dur: number, type: OscillatorType, vol: number) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
}

function noise(c: AudioContext, t0: number, dur: number, vol: number) {
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf;
    g.gain.value = vol;
    s.connect(g).connect(c.destination);
    s.start(t0);
}

export function play(name: Sfx) {
    if (isMuted() || adMuted) return;
    const c = audio();
    if (!c) return;
    const t = c.currentTime + 0.005;
    switch (name) {
        case 'roll': for (let i = 0; i < 4; i++) { tone(c, t + i * 0.06, 320 + Math.random() * 260, 180, 0.05, 'triangle', 0.18); noise(c, t + i * 0.06, 0.03, 0.08); } break;
        case 'move': tone(c, t, 240, 110, 0.09, 'sine', 0.35); noise(c, t, 0.02, 0.12); break;
        case 'capture': tone(c, t, 170, 60, 0.16, 'square', 0.16); tone(c, t, 240, 100, 0.1, 'sine', 0.3); noise(c, t, 0.06, 0.2); break;
        case 'check': tone(c, t, 880, 880, 0.1, 'sine', 0.22); tone(c, t + 0.11, 1175, 1175, 0.16, 'sine', 0.22); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(c, t + i * 0.11, f, f, 0.2, 'triangle', 0.25)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(c, t + i * 0.14, f, f, 0.24, 'triangle', 0.22)); break;
        case 'draw': tone(c, t, 440, 440, 0.18, 'triangle', 0.22); tone(c, t + 0.2, 440, 440, 0.22, 'triangle', 0.22); break;
        case 'react': tone(c, t, 600, 980, 0.09, 'sine', 0.25); break;
    }
}
