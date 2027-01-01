import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { TutorialVideo } from '@/components/TutorialVideo';
import { PAGES, canonical } from '@/lib/site';
import { HREFLANG } from '@/lib/lang';

const info = PAGES.find(p => p.path === '/how-to-play')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path), languages: HREFLANG },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="How to play Dice Chess"
            intro="Roll three dice, move a piece that matches, and capture the enemy king. Here is all you need for your first game."
            related={["/rules","/strategy","/faq"]}>

            <h2>Your turn</h2>
            <ol>
                <li><b>Roll three dice.</b> Auto-roll is on by default; turn it off to press <i>Roll Dice</i> yourself. Each die is one of the piece types you still have, each type equally likely.</li>
                <li><b>Move one matching piece.</b> It moves as in chess. Pieces that can move get a gold border; tap one, then tap a marked square. Then the turn passes.</li>
                <li><b>Do not like the roll?</b> Before moving, you may <i>Reroll</i>. You get 3 rerolls per game, none in the daily challenge.</li>
                <li><b>No legal move?</b> Reroll if you have one left, or press <i>Skip Turn</i>.</li>
            </ol>
            <p>On each side&apos;s first turn the roll always includes a pawn, so both players can open with a move.</p>

            <TutorialVideo />

            <h2>Winning</h2>
            <p><b>Capture the enemy king.</b> There is no checkmate to declare. A game also ends if a player resigns or runs out of clock time (the other side wins), or if both agree to a draw.</p>

            <h2>King safety and special moves</h2>
            <ul>
                <li>Not in check: you may not make a move that leaves your king attacked.</li>
                <li>In check: any move your dice allow is legal, even if your king stays attacked. Your opponent can then capture it.</li>
                <li><b>Castling</b> needs a king on the dice. As in chess, the king and rook must be unmoved with nothing between them, and the king cannot castle out of, through or into check.</li>
                <li><b>Promotion:</b> a pawn reaching the last rank becomes a queen, rook, bishop or knight, your choice.</li>
                <li>There is <b>no en passant</b>.</li>
            </ul>

            <h2>Ways to play</h2>
            <p>Pick one on the <Link href="/">home page</Link>. No account or download is needed.</p>
            <ul>
                <li><b>Computer:</b> Beginner, Easy, Normal or Hard. You play White. Win and the game suggests the next level, but you can pick any level at any time.</li>
                <li><b>Daily challenge:</b> the computer, with the same dice as everyone else today.</li>
                <li><b>Friend online:</b> press <i>Invite a friend online</i> and send the link or the game code. You play White. Opening the same link again puts you back in your seat, and a rematch swaps colours.</li>
                <li><b>Two players on one screen:</b> take turns on the same device.</li>
            </ul>
            <p>Before you start you can also choose Normal chess (no dice), except in the daily challenge. Friend and same-screen games can have a clock.</p>
            <p>Next: <Link href="/rules">full rules</Link>, <Link href="/strategy">strategy</Link>, <Link href="/odds-calculator">odds calculator</Link>.</p>
        </ArticlePage>
    );
}
