/** Minimal animated GIF writer: one fixed 256-colour palette, full-frame LZW, looping forever. */

/** Palette: 6x6x6 colour cube (216) plus 40 greys. */
export function buildPalette(): Uint8Array {
    const p = new Uint8Array(256 * 3);
    let i = 0;
    for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) { p[i++] = r * 51; p[i++] = g * 51; p[i++] = b * 51; }
    for (let k = 0; k < 40; k++) { const v = Math.round((k * 255) / 39); p[i++] = v; p[i++] = v; p[i++] = v; }
    return p;
}

/** Palette index of an RGB colour: nearest cube entry (exact for cube colours, close for the rest). */
export function nearest(r: number, g: number, b: number): number {
    return Math.round(r / 51) * 36 + Math.round(g / 51) * 6 + Math.round(b / 51);
}

function lzw(pixels: Uint8Array, minCode: number): number[] {
    const clear = 1 << minCode, eoi = clear + 1;
    const out: number[] = [];
    let acc = 0, nbits = 0;
    const emit = (code: number, size: number) => {
        acc |= code << nbits; nbits += size;
        while (nbits >= 8) { out.push(acc & 255); acc >>>= 8; nbits -= 8; }
    };
    let size = minCode + 1, next = eoi + 1;
    let dict = new Map<number, number>();
    emit(clear, size);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
        const c = pixels[i], key = prefix * 256 + c;
        const hit = dict.get(key);
        if (hit !== undefined) { prefix = hit; continue; }
        emit(prefix, size);
        if (next < 4096) {
            dict.set(key, next++);
            if (next - 1 === (1 << size) && size < 12) size++;
        } else {
            emit(clear, size);
            dict = new Map(); size = minCode + 1; next = eoi + 1;
        }
        prefix = c;
    }
    emit(prefix, size);
    emit(eoi, size);
    if (nbits > 0) out.push(acc & 255);
    return out;
}

/** frames: palette indices (width*height each); delays in 1/100 s. */
export function encodeGif(width: number, height: number, frames: Uint8Array[], delays: number[]): Uint8Array {
    const b: number[] = [];
    const w16 = (n: number) => b.push(n & 255, (n >> 8) & 255);
    for (const ch of 'GIF89a') b.push(ch.charCodeAt(0));
    w16(width); w16(height);
    b.push(0xf7, 0, 0); // global colour table, 256 entries
    b.push(...buildPalette());
    b.push(0x21, 0xff, 11); for (const ch of 'NETSCAPE2.0') b.push(ch.charCodeAt(0)); b.push(3, 1, 0, 0, 0); // loop forever
    frames.forEach((px, i) => {
        b.push(0x21, 0xf9, 4, 0, delays[i] & 255, (delays[i] >> 8) & 255, 0, 0); // graphic control: delay
        b.push(0x2c); w16(0); w16(0); w16(width); w16(height); b.push(0);
        b.push(8);
        const data = lzw(px, 8);
        for (let o = 0; o < data.length; o += 255) { const n = Math.min(255, data.length - o); b.push(n); for (let k = 0; k < n; k++) b.push(data[o + k]); }
        b.push(0);
    });
    b.push(0x3b);
    return Uint8Array.from(b);
}
