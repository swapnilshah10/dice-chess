import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'Dice Chess: chess where the dice choose your piece';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const svg = (f: string) => `data:image/svg+xml;base64,${readFileSync(join(process.cwd(), 'public/pieces', f)).toString('base64')}`;

export default function Image() {
    const dice = ['w-knight.svg', 'w-queen.svg', 'w-rook.svg'].map(svg);
    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', background: '#312e2b', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 70 }}>
                <div style={{ display: 'flex', fontSize: 120, fontWeight: 900, color: '#fff', lineHeight: 1 }}>
                    <span style={{ color: '#81b64c' }}>Dice</span>&nbsp;Chess
                </div>
                <div style={{ display: 'flex', marginTop: 36 }}>
                    {dice.map((src, i) => (
                        <div key={i} style={{ display: 'flex', width: 150, height: 150, background: '#f0eee9', borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginRight: 28, boxShadow: '0 8px 0 #1f1e1c', transform: `rotate(${(i - 1) * 7}deg)` }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} width={104} height={104} alt="" />
                        </div>
                    ))}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', marginLeft: 20, fontSize: 46, color: '#c3c0bb', lineHeight: 1.25 }}>
                        <span>Roll 3 dice.</span>
                        <span>Move that piece.</span>
                        <span style={{ color: '#fff', fontWeight: 800 }}>Capture the king.</span>
                    </div>
                </div>
                <div style={{ display: 'flex', fontSize: 34, color: '#81b64c', marginTop: 44 }}>Play vs Stockfish · or a friend · free, no sign-up</div>
            </div>
        ),
        size,
    );
}
