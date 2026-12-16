import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-single-player')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess single player: play solo against the computer"
            intro="No friend online? You can play Dice Chess on your own against Stockfish, the open-source chess engine. Here is how single player works, what each level is like and how to get better."
            related={["/dice-chess-vs-stockfish", "/dice-chess-bot", "/strategy"]}>

            <p><Link href="/#play-computer" className="dc-btn">Start a single-player game</Link></p>

            <h2>How to play alone</h2>
            <ol>
                <li>Open the <Link href="/#play-computer">home page</Link>. Under <b>Play vs Stockfish</b>, press Easy, Normal or Hard.</li>
                <li>You are White and move first. Press the dice, then move any piece whose type shows.</li>
                <li>The computer rolls its own dice and answers within about a second.</li>
                <li>Capture the enemy king to win. After the game you can rematch and the colours swap.</li>
            </ol>

            <h2>Is it offline?</h2>
            <p>No. The computer opponent runs on the game server, so you need an internet connection. The page needs nothing else: no account, no download and no install. If your connection drops, open the same link again in the same browser and your game resumes.</p>
            <p>There is also a screen-sharing mode: if you do not press a Stockfish level or the invite button, two people can take turns on one device. That is two humans, not single player.</p>

            <h2>Pick the right level</h2>
            <ul>
                <li><b>Easy</b> for your first games. It makes plenty of weak moves, so you can learn how the three dice shape your options.</li>
                <li><b>Normal</b> once you can plan around the dice. It plays sensibly and occasionally slips.</li>
                <li><b>Hard</b> when you want a serious test. It always plays its best move among the ones the dice allow.</li>
            </ul>
            <p>The details of each level are on the <Link href="/dice-chess-vs-stockfish">Stockfish page</Link>, and the <Link href="/dice-chess-bot">bot article</Link> shows how often each level beats a random player in simulated games.</p>

            <h2>Practice ideas for solo play</h2>
            <ul>
                <li>Play ten games on Easy and write down how often you were skipped. It teaches you why <Link href="/opening-rolls">opening rolls</Link> matter.</li>
                <li>Try to win without losing a piece type. Each type you keep is one more face on your dice.</li>
                <li>Use the <Link href="/odds-calculator">odds calculator</Link> before a risky move to check your chance of rolling a defender.</li>
                <li>Switch to <b>Normal chess</b> in the game setup to play chess against the same engine, with an optional clock. Normal chess here does not enforce check: you may ignore a check, and the game ends when a king is captured.</li>
            </ul>
        </ArticlePage>
    );
}
