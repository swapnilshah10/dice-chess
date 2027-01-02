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

            <p>The short version: Dice Chess has no advertising. It uses two analytics services to count visits and games: Cloudflare Web Analytics (cookieless) and Google Analytics. It does not ask for your name, email or location. Playing online or the daily challenge creates an anonymous profile (a random secret kept in your browser, plus an optional nickname), described below.</p>

            <h2>What is stored in your browser</h2>
            <ul>
                <li><b>A game seat token.</b> When you start or join an online game, your browser saves the game code and a random token in local storage so you can rejoin the same seat after a refresh. You can remove it by leaving the game or clearing site data.</li>
                <li><b>Your anonymous profile.</b> The first time you start or join an online or computer game, or open your profile box, your browser makes a long random secret (a player id) and saves it in local storage. It is your login: there is no password and no email. You can also choose a nickname, which is saved in the same place. Clear your site data and the profile is gone from this browser, and nobody can get it back for you.</li>
                <li><b>Computer levels you have beaten</b>, so the home page can suggest the next one. This list stays in your browser.</li>
                <li><b>Your record against the computer:</b> wins, win streaks and days in a row with the daily challenge. It also stays in your browser.</li>
                <li>The game itself sets no cookies. Google Analytics sets its own cookies (see Analytics below).</li>
            </ul>

            <h2>What the game server holds</h2>
            <ul>
                <li><b>Open games:</b> the board, whose turn it is, the dice, the moves so far and each seat&apos;s token. They are saved in the server&apos;s database so a game survives a server restart, and are deleted about two hours after the last activity with nobody in the game. The record of an open game also holds the IP address of the person who created it, only so the server can limit how many games one network keeps open. It is deleted with the game.</li>
                <li><b>Your profile:</b> only a SHA-256 hash of your secret id is stored, never the id itself, so the server and anyone who got a copy of the database cannot play as you. Next to the hash the server keeps your nickname (or a random one such as BraveKnight1234 if you never chose one), when you were created and last seen, and one rating per game type (Dice Chess and Normal chess) with your games, wins, losses and draws.</li>
                <li><b>Saved games:</b> when a game finishes, the server saves its result: the game type, the hashed ids of the two players (a computer opponent has none), the winner, how it ended, the level of the computer if there was one, the time, whether it was rated, and a game code that holds every move so the game can be replayed or analysed. Only games between two different people count for ratings. These saved results are kept and have no automatic deletion.</li>
                <li><b>Game starts:</b> for every online or computer game, finished or not, the server keeps one line: the game type, computer level, when it started and was last active, how many moves were made, how it ended, your hashed id, and where it was started (this site, a game portal, or the host name of a site that embeds the game). This shows us where players stop. These lines are kept and have no automatic deletion.</li>
                <li><b>Daily challenge:</b> if you win the daily puzzle, the server keeps the day, your hashed id, your move count and the game code of your win.</li>
                <li><b>Leaderboard:</b> the public leaderboards and the daily results list your nickname, rating or move count, and a short code that is the first part of your id hash. They never show your secret id. Anyone can see your nickname there, so do not use your real name.</li>
                <li><b>Your IP address</b> is seen by the network provider that carries the traffic (Cloudflare) and by the server when a connection opens, as with any website. Apart from the open-game limit above, the game does not store it with your games, saved results or profile, and does not use it to identify you.</li>
                <li><b>Removing your data:</b> there is no delete button yet. To ask for your profile, ratings and saved results to be removed, open an issue on the GitHub repository linked at the bottom and give your nickname. Never post your secret id in a public issue.</li>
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
