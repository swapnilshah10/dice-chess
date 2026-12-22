import type { Metadata } from 'next';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, SITE_URL, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/embed-dice-chess')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

const SNIPPET = `<iframe src="${SITE_URL}/embed" title="Dice Chess" width="100%" height="820" style="border:0;max-width:1100px" loading="lazy" allow="clipboard-write"></iframe>`;

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Embed Dice Chess on your website"
            intro="Put a playable Dice Chess game on your own page with one line of HTML. It is free and needs no account, key or script."
            related={['/dice-chess-vs-stockfish', '/play-online-with-friends', '/how-to-play']}>
            <h2>Copy this code</h2>
            <p>Paste it where the game should appear. Visitors can play the Stockfish computer or send an invite link to a friend, exactly like on this site.</p>
            <pre className="overflow-x-auto rounded-lg bg-[#262421] border border-[#403d39] p-3 text-sm"><code>{SNIPPET}</code></pre>
            <h2>Sizing</h2>
            <p>The widget fills the width you give it and shows the board and controls side by side from about 1000 px wide. On phones use <code>width=&quot;100%&quot;</code> and a height of at least 820.</p>
            <h2>Live preview</h2>
            <iframe src="/embed" title="Dice Chess" width="100%" height="820" style={{ border: 0, maxWidth: 1100 }} loading="lazy" />
            <h2>Good to know</h2>
            <ul>
                <li>Games are played on our server, so nothing runs or is stored on your site.</li>
                <li>The widget carries a small &quot;Dice Chess&quot; link back to this site.</li>
                <li>Cookies are not used. Your visitors&apos; seat in an online game is kept in their own browser storage.</li>
                <li>Replays: any finished game can be shared as a link of the form <code>{SITE_URL}/game?g=...</code> from the Share link button.</li>
            </ul>
        </ArticlePage>
    );
}
