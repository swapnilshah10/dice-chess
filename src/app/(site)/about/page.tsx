import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/about')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="About Dice Chess"
            intro="A chess variant where the dice choose your piece, playable free in the browser against a friend."
            related={["/how-to-play","/rules","/privacy"]}>

            <h2>What it is</h2>
            <p>Dice Chess is a chess variant where the roll of three dice decides which piece you may move. Everything else is chess: the same board, the same piece movement, and the same goal of reaching the enemy king. The dice add surprise and make every game different, so a beginner can beat a strong player on a lucky roll, and planning for several outcomes beats planning for one.</p>

            <h2>Why it exists</h2>
            <p>The game started as a small side project: could a dice roll make chess feel fresh without losing the tactics? It grew from a game you play on one screen into a game you can play with a friend anywhere, just by sharing a link.</p>

            <h2>Normal chess and clocks</h2>
            <p>Prefer plain chess? Open the game setup and switch from Dice Chess to Normal chess: normal piece moves with castling, en passant and promotion, but check is not enforced: you may ignore a check and the game ends when a king is captured. Both modes can be played untimed or against a clock (1, 3, 5, 10 or 15 minutes, with optional increment), on one screen or online with a friend. In online games the server keeps the time, so nobody can stop their clock.</p>

            <h2>How online play works</h2>
            <p>The website you are reading is served by the same small server that runs the games. When you create a game it keeps the board in memory and sends both players every change. The server rolls the dice and validates each move using the same rule code the board uses in your browser, which is why nobody can alter a roll. There is no database and no account system, and games are deleted shortly after both players leave.</p>

            <h2>Who made it</h2>
            <p>Dice Chess is built and run by <a href="https://personal.silentkillerop.me">Swapnil Shah</a>, a backend developer in Mumbai. The same developer also makes <a href="https://atomreaction.silentkillerop.me">Atom Reaction</a>, a realtime multiplayer chain-reaction game, and <a href="https://ultimatetictactoe.silentkillerop.me">Ultimate Tic-Tac-Toe</a>.</p>

            <h2>Watch</h2>
            <p>Gameplay clips, rules explainers and tips are on the <a href="https://www.youtube.com/@DiceChessGame" rel="me noopener" target="_blank">Dice Chess YouTube channel</a>.</p>

            <h2>Open source</h2>
            <p>The code is public on <a href="https://github.com/swapnilshah10/dice-chess" rel="noopener">GitHub</a>. Bug reports, rule suggestions and pull requests are welcome through GitHub issues.</p>

            <h2>Contact</h2>
            <p>The simplest way to reach the developer is to open an issue on the GitHub repository. For how your data is handled, see the <Link href="/privacy">privacy page</Link>.</p>
        </ArticlePage>
    );
}
