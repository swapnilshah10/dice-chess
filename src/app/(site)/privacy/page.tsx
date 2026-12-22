import type { Metadata } from 'next';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/privacy')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Privacy policy"
            intro="What Dice Chess stores in your browser and on its server, in plain language."
            related={["/about","/faq"]}>

            <p>The short version: Dice Chess has no advertising. It uses two analytics services to count visits and games: Cloudflare Web Analytics (cookieless) and Google Analytics. It does not ask for your name, email or location.</p>

            <h2>What is stored in your browser</h2>
            <ul>
                <li><b>A game seat token.</b> When you start or join an online game, your browser saves the game code and a random token in local storage so you can rejoin the same seat after a refresh. You can remove it by leaving the game or clearing site data.</li>
                <li>The game itself sets no cookies. Google Analytics sets its own cookies (see Analytics below).</li>
            </ul>

            <h2>What the game server holds</h2>
            <ul>
                <li><b>Game state in memory:</b> the board, whose turn it is, the dice, and whether each player is connected. It lives in the server&apos;s memory only, is never written to a database, and is deleted two hours after both players have left or whenever the server restarts.</li>
                <li><b>Your IP address</b> is seen by the network provider that carries the traffic (Cloudflare) and by the server when a connection opens, as with any website. The game does not store it with your games or use it to identify you.</li>
            </ul>

            <h2>Analytics</h2>
            <p>The site uses <b>Cloudflare Web Analytics</b>, a cookieless analytics service, to see how many people visit, which pages they read, which countries and browsers they come from, and how fast pages load. We use it to improve the site and the guides.</p>
            <ul>
                <li>The Cloudflare script sets <b>no cookies</b> and does not use local storage, and it does not build a profile of you or follow you across other sites.</li>
                <li>It collects page address, referrer, browser and device type, approximate country and page-load timings. These are processed by Cloudflare, which also carries the site&apos;s traffic.</li>
                <li>It does not see your games, moves, game codes or anything you type.</li>
                <li>You can avoid it with a content or tracker blocker in your browser. The game works the same without it.</li>
            </ul>
            <p>More from the provider: <a href="https://www.cloudflare.com/web-analytics/" rel="noopener">Cloudflare Web Analytics</a>.</p>
            <p>The site also uses <b>Google Analytics 4</b> to count page views and games. It records which pages you view, the kind of game started or finished (against the computer and its level, against a friend, on one device or the daily challenge, and the variant), and general data such as country, device and browser. Google Analytics sets cookies. Advertising features and Google signals are turned off, and no moves, game codes or names are sent. The script loads after your first interaction and does not load if your browser sends Do Not Track or you use a tracker blocker. See <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses data</a>.</p>

            <h2>What we do not do</h2>
            <ul>
                <li>We do not use advertising or social tracking scripts. Google Analytics is used for statistics only.</li>
                <li>We do not sell your data, and we do not collect personal information such as your name or email.</li>
                <li>We do not show ads.</li>
            </ul>

            <h2>Children</h2>
            <p>The game collects no personal information from anyone, including children.</p>

            <h2>Changes and contact</h2>
            <p>If this policy changes, the date at the bottom of the page will change too. Questions can be raised through an issue on the <a href="https://github.com/swapnilshah10/dice-chess" rel="noopener">GitHub repository</a>.</p>
        </ArticlePage>
    );
}
