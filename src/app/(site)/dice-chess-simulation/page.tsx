import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-simulation')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess simulation: what 3,000 random games show"
            intro="We played 3,000 Dice Chess games where both sides picked a random legal move, using the same rules engine as the live game. The results show how the dice shape a game, and what random play cannot do."
            related={["/statistics", "/opening-rolls", "/strategy"]}>

            <h2>Method</h2>
            <p>Each game starts from the normal position. On every turn the program rolls three dice from the piece types the player still owns, lists every legal move for matching pieces (including castling when a king die shows), and plays one at random. Each side&apos;s first roll includes a pawn, as in the live game. Rerolls are not used: if no move exists the turn is skipped. A game ends when a king is captured, or after 800 turns (400 per side). The script is <code>scripts/gamelength.ts</code> in the <a href="https://github.com/swapnilshah10/dice-chess">source code</a>, and the numbers below come from one run, so rerunning it gives slightly different values.</p>

            <h2>Results</h2>
            <table>
                <thead><tr><th>Measure</th><th>Result</th></tr></thead>
                <tbody>
                    <tr><td>Games simulated</td><td>3,000</td></tr>
                    <tr><td>Games that ended with a king capture</td><td>2,760 (92%)</td></tr>
                    <tr><td>Games still going after 400 moves each</td><td>240 (8%)</td></tr>
                    <tr><td>Median length of finished games</td><td>70 moves per side</td></tr>
                    <tr><td>Fastest 10% finished within</td><td>27 moves per side</td></tr>
                    <tr><td>Slowest 10% (of finished) took more than</td><td>149 moves per side</td></tr>
                    <tr><td>Turns skipped for lack of a legal move</td><td>0.7% of all turns</td></tr>
                    <tr><td>Captures per game</td><td>about 18</td></tr>
                    <tr><td>White wins among finished games</td><td>50.9% (black 49.1%)</td></tr>
                </tbody>
            </table>

            <h2>What it tells us</h2>
            <ul>
                <li><b>Random play is slow to catch the king.</b> Most games do end with a king capture, but half of those take more than 70 moves per side, because nobody attacks on purpose. Real players aim at the king on purpose, so human games end much faster.</li>
                <li><b>Skips are rare after the opening.</b> The overall skip rate is 0.7%, and most skips come in the first ten turns, while bishops, rooks and the queen are boxed in. The first turn is never skipped, because that roll always includes a pawn. See <Link href="/opening-rolls">opening rolls</Link>.</li>
                <li><b>No measurable first-move edge.</b> White won 50.9% of the 2,760 finished games. With that sample size a difference of about two points is within chance, so these results do not show that either colour is better.</li>
                <li><b>Captures pile up.</b> About 18 captures per game means the board thins out and the dice odds climb, as shown on the <Link href="/statistics">statistics page</Link>.</li>
            </ul>
            <p>These are results for random players, not for people. Treat them as a measure of the dice mechanic, not as strategy advice. For that, read <Link href="/strategy">dice chess strategy</Link>.</p>

        </ArticlePage>
    );
}
