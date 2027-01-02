import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/beginner-mistakes')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Common Dice Chess mistakes"
            intro="Eight things new players do that cost them games, and the simple fix for each one."
            related={["/strategy","/rules","/pieces"]}>

            <h2>1. Leaving the king with only one way to be saved</h2>
            <p>If your king is attacked and only one piece type can help, you survive only 42.1% of the time with six types. Keep two or three different ways to respond: king squares, capturing pieces, and blockers. See the <Link href="/odds-calculator">calculator</Link>.</p>

            <h2>2. Ignoring pins</h2>
            <p>A pinned piece cannot move at all. New players count a pinned piece as a defender or as a piece to roll, and then it does nothing. Check what stands between your king and enemy rooks, bishops and queens before every plan.</p>

            <h2>3. Running pawns to the last rank</h2>
            <p>A pawn that reaches the far rank promotes to a queen, rook, bishop or knight, but you need a pawn die for every step. Advance pawns with a plan, and do not leave them hanging on the way.</p>

            <h2>4. Bringing the queen out too early</h2>
            <p>The queen shows up as often as a pawn, so you will roll her a lot. If she is already on a square where a pawn can attack her, a forced queen roll can make things worse. Develop knights and open diagonals first.</p>

            <h2>5. Leaving bishops and rooks boxed in</h2>
            <p>Your first roll always includes a pawn, but from the second turn on a roll of boxed-in pieces leaves you with nothing to move. Open a diagonal for a bishop and a file for a rook in your first few turns so more rolls help you.</p>

            <h2>6. Forgetting that knight checks cannot be blocked</h2>
            <p>Against a knight check you must capture the knight or move the king. If your capturing piece has gone, you may have only the king move, which needs a king die. Keep a defender near your king.</p>

            <h2>7. Trading off types without thinking</h2>
            <p>Each type you trade away makes the remaining ones show up more often. Sometimes that helps, since you are skipped less, but it also makes your rolls more predictable. Trade because it improves your position, not just because a trade is available.</p>

            <h2>8. Planning for one roll</h2>
            <p>A plan that needs exactly one piece type will stall 58% of the time. Choose moves that remain good with at least two types, so a bad roll does not ruin your turn.</p>

            <p>Next, read the <Link href="/strategy">strategy guide</Link> or check the <Link href="/rules">rules</Link> if any of these terms are new.</p>
        </ArticlePage>
    );
}
