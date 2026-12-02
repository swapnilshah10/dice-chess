import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'Dice Chess: chess where the dice choose your piece';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', background: '#312e2b', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80 }}>
                <div style={{ display: 'flex', fontSize: 110, fontWeight: 900, color: '#fff' }}>
                    <span style={{ color: '#81b64c' }}>Dice</span>&nbsp;Chess
                </div>
                <div style={{ fontSize: 44, color: '#c3c0bb', marginTop: 24 }}>Roll three dice. Move the piece that comes up. Capture the king.</div>
                <div style={{ fontSize: 34, color: '#81b64c', marginTop: 48 }}>Free · play a friend online · no sign-up</div>
            </div>
        ),
        size,
    );
}
