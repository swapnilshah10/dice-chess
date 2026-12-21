// Rasterises the 12 piece SVGs once into server/sprites.bin (zlib-deflated RGBA, SIZE x SIZE each, order below),
// so the game server can draw share-link preview images in pure Node (the distroless image has no sharp / no fonts).
import sharp from 'sharp';
import { deflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
const SIZE = 72, ORDER = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
const parts = [];
for (const c of ['w', 'b']) for (const t of ORDER) {
    const raw = await sharp(readFileSync(`public/pieces/${c}-${t}.svg`), { density: 300 }).resize(SIZE, SIZE).ensureAlpha().raw().toBuffer();
    parts.push(raw);
}
writeFileSync('server/sprites.bin', deflateSync(Buffer.concat(parts), { level: 9 }));
console.log('sprites.bin', Buffer.concat(parts).length, 'raw bytes');
