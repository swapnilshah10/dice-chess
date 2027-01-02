import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-unblocked')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess unblocked: play in any browser"
            intro="Dice Chess is a normal website. There is nothing to install, no account to create and no plugin to load, so it runs in any modern browser on a phone, tablet or computer."
            related={["/how-to-play", "/play-online-with-friends", "/dice-chess-app"]}>

            <h2>Why it works almost anywhere</h2>
            <ul>
                <li><b>No download.</b> The whole game loads as an ordinary web page.</li>
                <li><b>No sign-up.</b> Open the page and press Roll. Nothing is stored except a small token in your browser so you can rejoin a game.</li>
                <li><b>No ads and no pop-ups.</b> See the <Link href="/privacy">privacy page</Link> for exactly what is stored.</li>
                <li><b>Light on devices.</b> It runs on school laptops, Chromebooks, older phones and tablets.</li>
            </ul>

            <h2>If the page does not open</h2>
            <p>Some schools and workplaces block whole categories of sites, and that can include games. If Dice Chess does not load on your network, the block is set by whoever runs it. Please follow your school or workplace rules and ask them to allow the site, or play at home or on your own connection instead.</p>
            <ul>
                <li>Check the address: <b>dicechess.silentkillerop.me</b>.</li>
                <li>Try another browser, or a private window, in case an extension is blocking it.</li>
                <li>Try your phone on mobile data, which is a different network.</li>
            </ul>

            <h2>Play with a friend</h2>
            <p>Start an online game, copy the invite link and send it. Your friend opens the link and the game starts, on any device. Both of you roll three dice each turn and move a piece that matches. The <Link href="/play-online-with-friends">online play guide</Link> covers rejoining and common problems.</p>

            <h2>No friend nearby? Play the computer</h2>
            <p>Press <b>Beginner</b>, <b>Easy</b>, <b>Normal</b> or <b>Hard</b> under <i>Play vs Stockfish</i> on the home page to start a game alone. The engine only considers moves your dice roll allows, so each game is still a puzzle. Read <Link href="/dice-chess-vs-stockfish">how the levels differ</Link>.</p>

            <h2>Troubleshooting by symptom</h2>
            <table>
                <thead><tr><th>What you see</th><th>Likely cause</th><th>What to try</th></tr></thead>
                <tbody>
                    <tr><td>Page never loads</td><td>The network filters the address</td><td>Use another network, or ask the administrator to allow the site</td></tr>
                    <tr><td>Page loads but online games fail</td><td>Network blocks WebSocket connections, which online play needs</td><td>Play one screen with a friend, or play the computer from a different network</td></tr>
                    <tr><td>Board is blank</td><td>JavaScript is disabled or blocked</td><td>Enable JavaScript for the site, or use another browser</td></tr>
                    <tr><td>Lost your seat after a refresh</td><td>Site data was cleared or a private window was closed</td><td>Reopen the invite link in the same browser; start a rematch if the game is gone</td></tr>
                </tbody>
            </table>

            <h2>What the site asks of your device</h2>
            <p>The site loads about a dozen small scripts and the piece images, and uses no plugins. It counts visits with Cloudflare Web Analytics and Google Analytics (the second sets cookies and loads after your first click); the <Link href="/privacy">privacy page</Link> lists everything. Chess is a short, quiet game, so it also suits a break between classes or meetings, within whatever rules your school or workplace sets.</p>

            <p>New to the rules? <Link href="/how-to-play">How to play</Link> takes about two minutes.</p>

        </ArticlePage>
    );
}
