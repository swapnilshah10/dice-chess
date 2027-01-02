import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-bot')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="The Dice Chess bot: how Stockfish picks a move"
            intro="Stockfish is built for normal chess, where you can move any piece. Dice Chess limits you to the piece types the dice show. Here is how the bot bridges that gap, plus results from 60 test games."
            related={["/dice-chess-vs-stockfish", "/dice-chess-simulation"]}>

            <h2>Step by step: one bot turn</h2>
            <ol>
                <li><b>Roll.</b> The server rolls three dice for the bot, drawn from the piece types it still owns. The bot sees its roll the same moment you would see yours.</li>
                <li><b>List the legal moves.</b> It collects every move of a matching piece that does not leave its own king attacked, including castling when a king die shows.</li>
                <li><b>Shortcut.</b> If one of those moves captures your king, it plays it at once (Beginner sees it only about a third of the time).</li>
                <li><b>Ask Stockfish.</b> The server sends the position (as a FEN string) and the allowed moves to Stockfish, using the UCI command <code>searchmoves</code>. Stockfish runs in your browser when it can, otherwise (and always in the daily challenge) on the server. Stockfish searches only those moves and returns the best.</li>
                <li><b>Play it.</b> The server checks that the move is allowed and applies the move through the same code path as a human move, so the rules and move list stay identical.</li>
            </ol>
            <p>If nothing matches, the bot skips, exactly as you would.</p>

            <h2>The levels</h2>
            <table>
                <thead><tr><th>Level</th><th>Stockfish skill</th><th>Search depth</th><th>Deliberate random move</th></tr></thead>
                <tbody>
                    <tr><td>Beginner</td><td>not used</td><td>none</td><td>most turns</td></tr>
                    <tr><td>Easy</td><td>2 of 20</td><td>4</td><td>30% of turns</td></tr>
                    <tr><td>Normal</td><td>10 of 20</td><td>8</td><td>8% of turns</td></tr>
                    <tr><td>Hard</td><td>20 of 20</td><td>12</td><td>never</td></tr>
                </tbody>
            </table>

            <p>These are the server&apos;s settings. The smaller Stockfish that runs in your browser uses skill 1 and depth 3 on Easy, because in our test games that matched the strength of the server&apos;s Easy.</p>

            <h2>Test results: bot against a random mover</h2>
            <p>To check that the levels behave, we played each Stockfish level against a player that picks a random legal move. Each level played 20 games, 10 as White and 10 as Black, on the live rules (dice, castling, king capture). A game was called unfinished after 150 turns each. Skipped turns count as turns.</p>
            <table>
                <thead><tr><th>Level</th><th>Bot wins</th><th>Random wins</th><th>Unfinished</th><th>Avg game length (turns)</th><th>Avg time per bot move</th></tr></thead>
                <tbody>
                    <tr><td>Easy</td><td>18</td><td>1</td><td>1</td><td>68</td><td>0.24 s</td></tr>
                    <tr><td>Normal</td><td>20</td><td>0</td><td>0</td><td>65</td><td>0.37 s</td></tr>
                    <tr><td>Hard</td><td>20</td><td>0</td><td>0</td><td>46</td><td>0.38 s</td></tr>
                </tbody>
            </table>
            <p><b>What this shows:</b> even Easy beats random play most of the time, and Hard wins faster (46 turns on average against 65 to 68), which fits an engine that goes straight for the king. <b>What it does not show:</b> how the bot does against people. A random mover is a very low bar, and 20 games per level is a small sample, so treat the numbers as a sanity check, not a rating. Unlike the 3,000-game <Link href="/dice-chess-simulation">random simulation</Link>, these games include a strong player. They were played with the server&apos;s Stockfish.</p>
            <p>The script, <code>server/botsim.ts</code>, is in the <a href="https://github.com/swapnilshah10/dice-chess">source code</a>. Running it again gives different numbers because the dice are random.</p>

            <h2>Where the bot is weak</h2>
            <ul>
                <li><b>It ignores the dice odds.</b> Stockfish assumes it can move any piece next turn. It does not ask whether the dice will give it a defender, so it can leave its king short of escape types.</li>
                <li><b>It plans in normal chess.</b> Its lines can include moves that the dice would not allow, so its score for a position is an estimate.</li>
                <li><b>Promotion.</b> When the bot gets a pawn to the last rank it always promotes to a queen.</li>
            </ul>
            <p>These are the gaps to aim at. Read the <Link href="/strategy">strategy guide</Link>, keep more piece types than the bot, and attack when its pool is small.</p>

            <h2>Engine and licence</h2>
            <p>The engine in your browser is Stockfish.js 19, free software under the GPL version 3. The <a href="/engine/sf-19.0.2/README.txt">licence and source code links</a> are next to the engine files.</p>

            <h2>Fair play</h2>
            <p>The bot gets no hidden help: the server rolls its dice and validates its moves. Its only special ability is a strong engine. See the <Link href="/dice-chess-vs-stockfish">Stockfish page</Link> for the FAQ, or <Link href="/#play-computer">play it now</Link>.</p>
        </ArticlePage>
    );
}
