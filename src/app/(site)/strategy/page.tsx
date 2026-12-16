import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/strategy')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess strategy"
            intro="Nine ideas that follow directly from how the dice and rules work, including real odds you can use at the board."
            related={["/rules","/how-to-play","/faq"]}>

            <p>Dice Chess rewards chess sense, but the dice add odds you can actually reason about. These nine ideas come from how the rules work. They are guidelines rather than a solved game, so test them.</p>

            <h2>1. Remember that dice pick types, not pieces</h2>
            <p>Your lone queen is rolled exactly as often as your eight pawns, because each die chooses a piece <i>type</i>. A queen is therefore a weapon you can reach for almost as reliably as a pawn move, so keep it alive and active. Conversely, a pawn die gives you many possible moves, while a rook die gives you only a few.</p>

            <h2>2. Count your escape routes before you attack</h2>
            <p>When your king is attacked you can move it, capture the attacker or block, and each way needs a particular piece type on the dice. If two different types can save you, you survive a roll about 70% of the time; with three types about 88%; with only one, just 42% at the start of a game. Before you advance, check how many different types could rescue your king, and prefer positions with several.</p>

            <h2>3. Attack the king when its defenders are few</h2>
            <p>The mirror image of tip 2 wins games. A check that your opponent can only answer with one particular piece type is a coin flip that lands your way more often than not. Look for checks where the king has no free square, its attacker cannot be captured except by one piece, and nothing can block.</p>

            <h2>4. Think about which types you can afford to lose</h2>
            <p>Trading your last rook removes rooks from your dice, so every other face shows up more often. That makes you more flexible and less likely to be skipped, but also more predictable for your opponent. Early on, keep the variety that gives your king more ways to be saved; later, simplifying can be a deliberate plan.</p>

            <h2>5. Mobility is insurance against being skipped</h2>
            <p>A skipped turn costs you tempo. Pieces boxed in behind their own pawns cannot move when their type is rolled, which is exactly what happens to many opening rolls of queen, bishop or rook. Open lines for your bishops and queen early so more rolls give you a useful move.</p>

            <h2>6. Pins are stronger than in normal chess</h2>
            <p>A pinned piece may not move at all, and in this game your opponent cannot always roll the piece that unpins it. Putting a rook or bishop on a line through a defender to the king can freeze that defender for several turns. Equally, check your own pieces for pins before you count on them.</p>

            <h2>7. Do not push pawns to the last rank for nothing</h2>
            <p>There is no promotion. A pawn that reaches the far rank is stuck and can never move again, although it still counts as a pawn on the dice. Advance pawns to cramp the enemy or to open lines, not to chase a promotion that does not exist.</p>

            <h2>8. Use the king as a piece late in the game</h2>
            <p>Your king is always in the dice pool. In an ending with few types left, the king face appears often, and a king close to the action can attack loose pieces. Just remember kings may never touch, so you can use that to keep the enemy king out of squares.</p>

            <h2>9. Plan for the roll you did not get</h2>
            <p>Make moves that remain good after a bad roll. A position where only one piece type does something useful will stall 58% of the time at the start of a game, while a position with several useful types almost always lets you progress. Aim for plans that work with at least two different piece types.</p>
        </ArticlePage>
    );
}
