import type { Player, Position, Variant } from '../types';
import { INITIAL_BOARD } from './constants';
import { notation, replay, type MoveRec } from './history';
import { encodeGif, nearest } from './gif';
import { encodeGame } from './gamecode';

export interface GameInfo { variant: Variant; moves: MoveRec[]; winner: Player | null; reason: string | null; over: boolean }

/** "1. Pe2-e4 e7-e5 2. ..." (dice games also list the dice that were rolled for each move). */
export function movesText(g: Pick<GameInfo, 'variant' | 'moves'>, withDice = false): string {
    const steps = replay(g.variant, INITIAL_BOARD, g.moves);
    const parts: string[] = [];
    g.moves.forEach((m, i) => {
        if (i % 2 === 0) parts.push(`${i / 2 + 1}.`);
        parts.push(notation(m, steps[i + 1]) + (withDice && g.variant === 'dice' && m.d.length ? ` {dice ${m.d.join(' ')}}` : ''));
    });
    return parts.join(' ');
}

const result = (g: GameInfo) => (!g.over ? '*' : g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '1/2-1/2');

/** PGN-like text: tag pairs, then the moves in long algebraic notation. Not importable by chess programs (the dice are a variant). */
export function pgnText(g: GameInfo): string {
    const tags: [string, string][] = [
        ['Event', g.variant === 'dice' ? 'Dice Chess game' : 'Chess game (check not enforced)'],
        ['Site', 'https://dicechess.silentkillerop.me'],
        ['Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.')],
        ['Variant', g.variant === 'dice' ? 'Dice Chess' : 'Normal chess, no check rule'],
        ['Result', result(g)],
        ...(g.over && g.reason ? [['Termination', g.reason] as [string, string]] : []),
    ];
    return tags.map(([k, v]) => `[${k} "${v}"]`).join('\n') + '\n\n' + movesText(g, true) + (g.moves.length ? ' ' : '') + result(g) + '\n';
}

/** Link that replays this game on any device. The whole game is inside the URL, nothing is stored. */
export const shareUrl = (g: GameInfo) => `${window.location.origin}/game?g=${encodeGame({ variant: g.variant, moves: g.moves, over: g.over, winner: g.winner })}`;

export function download(name: string, data: BlobPart, type: string) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const SQ = 40, SIZE = SQ * 8, MAX_FRAMES = 160;
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
const FILE: Record<string, string> = { white: 'w', black: 'b' };

/** Animated GIF of the whole game (start position, then one frame per move, last frame held longer). */
export async function gifReplay(g: Pick<GameInfo, 'variant' | 'moves'>): Promise<Uint8Array> {
    const steps = replay(g.variant, INITIAL_BOARD, g.moves);
    const stride = Math.max(1, Math.ceil((steps.length - 1) / MAX_FRAMES));
    const picks: number[] = [0];
    for (let i = stride; i < steps.length; i += stride) picks.push(i);
    if (picks[picks.length - 1] !== steps.length - 1) picks.push(steps.length - 1);

    const types = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
    const imgs: Record<string, HTMLImageElement> = {};
    await Promise.all(['white', 'black'].flatMap(p => types.map(async t => { imgs[`${p}-${t}`] = await loadImg(`/pieces/${FILE[p]}-${t}.svg`); })));

    const canvas = document.createElement('canvas');
    canvas.width = SIZE; canvas.height = SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const frames: Uint8Array[] = [];
    const delays: number[] = [];
    for (const idx of picks) {
        const s = steps[idx];
        const last: Position[] = [];
        const mv = idx > 0 ? g.moves[idx - 1] : null;
        if (mv?.f && mv.t) last.push(mv.f, mv.t);
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
            const dark = (r + c) % 2 === 1;
            const hl = last.some(p => p.row === r && p.col === c);
            ctx.fillStyle = hl ? (dark ? '#baca2b' : '#f6f669') : dark ? '#769656' : '#eeeed2';
            ctx.fillRect(c * SQ, r * SQ, SQ, SQ);
            const piece = s.board[r][c];
            if (piece) ctx.drawImage(imgs[`${piece.player}-${piece.type}`], c * SQ + 3, r * SQ + 3, SQ - 6, SQ - 6);
        }
        const rgba = ctx.getImageData(0, 0, SIZE, SIZE).data;
        const px = new Uint8Array(SIZE * SIZE);
        for (let i = 0; i < px.length; i++) px[i] = nearest(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
        frames.push(px);
        delays.push(idx === steps.length - 1 ? 250 : 70);
    }
    return encodeGif(SIZE, SIZE, frames, delays);
}
