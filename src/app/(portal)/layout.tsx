import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import '@/app/globals.css';
import '@/app/portal.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = { title: 'Dice Chess', robots: { index: false, follow: false } };
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false, themeColor: '#312e2b' };

// Each portal build loads only its own SDK. The site build loads none (and nothing links to /portal).
const SDK: Record<string, string> = {
    poki: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js',
    crazygames: 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
};

export default function PortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const sdk = SDK[process.env.NEXT_PUBLIC_PORTAL ?? ''];
    return (
        <html lang="en">
            {/* eslint-disable-next-line @next/next/no-sync-scripts -- the portal SDK must load before the game starts */}
            <head>{sdk && <script src={sdk} />}</head>
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
        </html>
    );
}
