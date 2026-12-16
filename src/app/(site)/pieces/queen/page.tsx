import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces/queen')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Queen in Dice Chess"
            intro="In Dice Chess the queen appears as often as a pawn but does far more with each roll. Here is how to use her and how to avoid being forced to move her."
            related={["/pieces/rook","/pieces/bishop","/pieces/king"]}>

            <h2>How the queen moves</h2>
            <p>The queen combines the rook and the bishop: any number of squares along a rank, file or diagonal, without jumping. She is the most powerful piece on the board.</p>

            <h2>She is rolled as often as a pawn</h2>
            <p>The dice choose piece <i>types</i>. With all six types on the board, each die has a one in six chance of showing a queen, the same as a pawn, even though you have one queen and eight pawns. A queen therefore appears on at least one die 42.1% of the time, and more often as you lose other types. The queen face stays on your dice until she is captured, though a roll only helps if she has a legal move.</p>
            <p>Losing the queen removes that face from your dice, so every other face shows up more often. The material loss is big, but the odds change as well, and your opponent will notice that the queen can no longer be rolled.</p>

            <h2>Forced queen moves</h2>
            <p>You must move a piece whose type is showing if you can. If all three dice show a queen, you have to move the queen, even into danger, unless she has no legal move. This is one of the few ways Dice Chess forces your hand. Keep the queen on a square with at least one safe move, or keep other piece types alive so that a roll like queen, queen, pawn does not leave the queen as your only choice.</p>

            <h2>Queen on the attack</h2>
            <p>Checks with the queen are dangerous because she can attack along many lines at once, leaving the defender needing a specific type to answer. Look for a queen check where the king has no free square, the queen cannot be captured, and nothing can block. That is a coin flip at best for the defender.</p>

            <h2>Habits to build</h2>
            <ul>
                <li>Do not bring the queen out too early to squares where a pawn or knight can attack her.</li>
                <li>Trade queens when you are ahead, since fewer powerful rolls means fewer surprises.</li>
                <li>Keep the queen defended from at least two different piece types.</li>
            </ul>
        </ArticlePage>
    );
}
