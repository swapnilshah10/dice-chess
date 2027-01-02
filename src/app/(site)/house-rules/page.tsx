import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/house-rules')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess house rules"
            intro="The online game uses the standard rules, but if you play on one screen with a friend, you can agree on extra rules. These ideas are untested suggestions rather than features of the game."
            related={["/rules","/dice-chess-vs-chess","/play-online-with-friends"]}>

            <p>Everything below is optional and is <b>not enforced by the website</b>. Online games always use the standard rules. These are ways to change the feel when you are sitting together and agree to them.</p>

            <h2>Handicaps</h2>
            <ul>
                <li><b>Knight odds:</b> the stronger player starts without one knight. Their dice then show knight less often, and they have fewer opening moves.</li>
                <li><b>Skip tax:</b> the stronger player must make one extra pawn-only move after any skipped turn, or give up a pawn after every second skip.</li>
            </ul>

            <h2>Dice changes</h2>
            <ul>
                <li><b>Two dice:</b> roll only two dice and ignore the third. Odds of a given type fall to 30.6% with six types, so skips and surprises rise.</li>
                <li><b>Four dice:</b> an easier game with more flexibility.</li>
                <li><b>Rerolls:</b> each player gets three rerolls per game, spent before moving (also when the roll leaves no legal move).</li>
            </ul>

            <h2>King rules</h2>
            <ul>
                <li><b>King insurance:</b> your king cannot be captured on the turn it is first attacked, giving you one guaranteed escape attempt. This makes games longer and more tactical.</li>
                <li><b>Race ending:</b> if only kings and pawns remain, the first pawn to reach the far rank wins.</li>
            </ul>

            <h2>Time and format</h2>
            <ul>
                <li><b>Speed rolls:</b> roll and move within 10 seconds or skip.</li>
                <li><b>Best of five:</b> use the rematch button, which swaps colours each game, and play first to three wins.</li>
            </ul>
            <h2>How many dice? The odds</h2>
            <p>Each die picks one of the six piece types, so the chance that a type you want shows at least once is 1 - (5/6)<sup>n</sup> for n dice:</p>
            <table>
                <thead><tr><th>Dice</th><th>Chance a given type appears</th><th>Effect on the game</th></tr></thead>
                <tbody>
                    <tr><td>2</td><td>30.6%</td><td>More skipped turns and forced moves; sharper, shorter games</td></tr>
                    <tr><td>3 (standard)</td><td>42.1%</td><td>Balanced: usually a few options, rarely one</td></tr>
                    <tr><td>4</td><td>51.8%</td><td>More freedom; the dice matter less than the board</td></tr>
                </tbody>
            </table>
            <p>With three plain dice, 29.6% of first rolls would leave no legal move (see the <Link href="/statistics">statistics</Link>). That is why this site puts a pawn in each side&apos;s first roll. At a real board, use the same rule or allow a free reroll on the first turn.</p>

            <h2>How to run a house-rule game</h2>
            <ol>
                <li>Agree the rule before the first roll and say it out loud, so nobody changes it after a bad roll.</li>
                <li>Change one thing at a time. If you stack a handicap, a dice change and a king rule, you cannot tell which one made the game better or worse.</li>
                <li>Play two games and swap colours with the rematch button before judging a rule.</li>
                <li>Keep what both players enjoyed and drop the rest.</li>
            </ol>

            <h2>Rules that tend to backfire</h2>
            <ul>
                <li><b>Promotion:</b> a pawn that reaches the far rank promotes to a queen, rook, bishop or knight of your choice. It still needs a pawn die to get there.</li>
                <li><b>Ignoring the king die for castling:</b> castling only on a king die is part of the standard rules. Allowing it any time removes a reason to hold the king die.</li>
                <li><b>Unlimited rerolls:</b> removes the central idea that you plan around what the dice can give you.</li>
            </ul>

            <p>If you invent a house rule you love, tell us on GitHub (see the <Link href="/about">about page</Link>). Learn the standard game first in the <Link href="/rules">rules</Link>.</p>
        </ArticlePage>
    );
}
