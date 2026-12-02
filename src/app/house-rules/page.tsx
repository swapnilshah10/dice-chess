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
                <li><b>Reroll token:</b> each player gets one reroll per game to use before moving.</li>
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
            <p>If you invent a house rule you love, tell us on GitHub (see the <Link href="/about">about page</Link>). Learn the standard game first in the <Link href="/rules">rules</Link>.</p>
        </ArticlePage>
    );
}
