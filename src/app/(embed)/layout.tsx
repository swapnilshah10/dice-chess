import type { Metadata } from 'next';
import { RootHtml } from '@/components/RootHtml';
import './embed.css';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = { metadataBase: new URL(SITE_URL), title: 'Dice Chess', robots: { index: false, follow: false }, openGraph: { title: 'Dice Chess', images: ['/opengraph-image'] } };
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#312e2b' };

// Embeddable build of the game: no site navigation or footer. The server sends frame-ancestors * for /embed only.
export default function EmbedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return <RootHtml lang="en">{children}</RootHtml>;
}
