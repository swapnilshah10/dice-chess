import { deflateSync, inflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INITIAL_BOARD } from '../src/lib/constants';
import { replay } from '../src/lib/history';
import type { SharedGame } from '../src/lib/gamecode';

// 1200x630 PNG of the final position, drawn in pure Node (no fonts, no native deps; the distroless image has none).
const W = 1200, H = 630, SQ = 72, BOARD = SQ * 8, X0 = (W - BOARD) / 2, Y0 = (H - BOARD) / 2;
const ORDER = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
let sprites: Buffer | null = null;
const sprite = (player: string, type: string) => {
    sprites ??= inflateSync(readFileSync(join(__dirname, 'sprites.bin')));
    const i = (player === 'white' ? 0 : 6) + ORDER.indexOf(type);
    return sprites.subarray(i * SQ * SQ * 4, (i + 1) * SQ * SQ * 4);
};
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const LIGHT = hex('#eeeed2'), DARK = hex('#769656'), LAST_L = hex('#cdd26a'), LAST_D = hex('#aaa23a'), BG = hex('#312e2b');
const FRAME: Record<string, [number, number, number]> = { white: hex('#f5f5f0'), black: hex('#1c1b19'), draw: hex('#989693') };

let crcTable: Uint32Array | null = null;
function crc32(buf: Buffer): number {
    if (!crcTable) { crcTable = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } }
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}
const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
};

export function renderGamePng(g: SharedGame): Buffer {
    const steps = replay(g.variant, INITIAL_BOARD, g.moves);
    const board = steps[steps.length - 1].board;
    const last = g.moves.at(-1);
    const raw = Buffer.alloc((W * 3 + 1) * H); // filter byte 0 at the start of each row
    for (let y = 0; y < H; y++) {
        raw[y * (W * 3 + 1)] = 0;
        for (let x = 0; x < W; x++) {
            const o = y * (W * 3 + 1) + 1 + x * 3;
            let c = BG;
            if (x >= X0 && x < X0 + BOARD && y >= Y0 && y < Y0 + BOARD) {
                const col = Math.floor((x - X0) / SQ), row = Math.floor((y - Y0) / SQ);
                const dark = (row + col) % 2 === 1;
                const hl = last?.f && last.t && ((row === last.f.row && col === last.f.col) || (row === last.t.row && col === last.t.col));
                c = hl ? (dark ? LAST_D : LAST_L) : dark ? DARK : LIGHT;
                const p = board[row][col];
                if (p) {
                    const s = sprite(p.player, p.type), si = (((y - Y0) % SQ) * SQ + ((x - X0) % SQ)) * 4, a = s[si + 3] / 255;
                    if (a > 0) c = [Math.round(s[si] * a + c[0] * (1 - a)), Math.round(s[si + 1] * a + c[1] * (1 - a)), Math.round(s[si + 2] * a + c[2] * (1 - a))];
                }
            } else if (g.result && x >= X0 - 10 && x < X0 + BOARD + 10 && y >= Y0 - 10 && y < Y0 + BOARD + 10) c = FRAME[g.result]; // frame = winner's colour
            raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2];
        }
    }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
