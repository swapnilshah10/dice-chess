import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces/rook')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Rook in Dice Chess"
            intro="Rooks start in the corners and take time to join in. This is how to get them into play and how rook checks work."
            related={["/pieces/queen","/pieces/pawn","/odds-calculator"]}>

            <h2>What is a rook in chess?</h2>
            <p>The rook is the piece shaped like a castle tower. It moves any number of squares in a straight line, along a rank or file, and cannot jump. Each side starts with two, in the corners. In Dice Chess it moves exactly the same way; only the dice decide when you may use it.</p>

            <h2>How the rook moves</h2>
            <p>The rook moves any number of squares along a rank or file and cannot jump. Castling needs a <b>king</b> die, so a rook die alone never castles. Otherwise a rook has to get into play by itself.</p>

            <h2>Slow starters</h2>
            <p>On turn one a rook roll gives no legal move because pawns and knights block the corners. A rook usually becomes active after the a or h pawn advances or a knight steps out. Compared with the pawn, which gives 16 opening moves, the rook needs preparation.</p>
            <p>Like every piece type, a rook shows on at least one die 42.1% of the time at the start of the game. If your rooks are still stuck behind their pawns when that happens, the die is wasted and you move a different piece or skip.</p>

            <h2>Open files and the seventh rank</h2>
            <p>A rook on an open file attacks along the whole board and can give checks your opponent has to answer with the right dice. Rooks are strongest after pawns have been traded and files have opened. On the seventh rank (the second rank from the enemy side) a rook attacks pawns that cannot easily be protected.</p>

            <h2>Answering a rook check</h2>
            <p>A rook check can be answered three ways: move the king, capture the rook, or block the line with a piece. More ways to respond means more piece types that save you. A rook check along a rank or file where you have several blockers is much easier to survive than one where only the king can move.</p>

            <h2>Habits to build</h2>
            <ul>
                <li>Free a rook with a pawn move or knight move early so a rook roll is not wasted.</li>
                <li>Double rooks on an open file only if your king is safe from checks of the same kind.</li>
                <li>Keep one rook back if your king has few escape squares.</li>
            </ul>
        </ArticlePage>
    );
}
