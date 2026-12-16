import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces/pawn')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Pawn in Dice Chess"
            intro="The pawn is your most reliable roll. Here is how it behaves under the dice, how promotion works, and when to hold pawns back."
            related={["/pieces/knight","/opening-rolls","/beginner-mistakes"]}>

            <h2>How the pawn moves</h2>
            <ul>
                <li>One square forward onto an empty square.</li>
                <li>Two squares forward from its starting rank if both squares ahead are empty.</li>
                <li>It captures one square diagonally forward, never straight ahead.</li>
                <li>There is <b>no en passant</b>. A pawn that reaches the far rank <b>promotes</b> to a queen, rook, bishop or knight of your choice.</li>
            </ul>

            <h2>The pawn die is your safety net</h2>
            <p>A pawn appears on at least one of your three dice 42.1% of the time at the start of the game. What makes it special is how many options it gives you: on turn one a pawn roll offers <b>16 legal moves</b> (eight pawns, one or two squares each). A knight roll offers only four. Even in the middlegame, a pawn roll almost always lets you do <i>something</i>, so pawn rolls are the ones that rescue you from a skipped turn.</p>
            <p>That also means pawns are valuable as a <i>type</i>, not just as material. Trading off your last pawn removes the most flexible face from your dice, and the remaining faces then come up more often, which makes your rolls easier for the opponent to predict.</p>

            <h2>Pawns and king safety</h2>
            <p>Pawns attack diagonally, so a pawn in front of your king covers squares your opponent&apos;s pieces might want. Moving the pawns next to your king also removes cover and creates squares an enemy queen or bishop can use. Remember that in this game a pinned piece cannot move, and an attacked king may have no pawn move that helps.</p>

            <h2>Tactics and habits</h2>
            <ul>
                <li><b>Open lines with a purpose.</b> Moving the e or d pawn two squares opens a bishop and the queen at once, so they can show up on later rolls and actually move.</li>
                <li><b>Promote when it is safe.</b> Every step needs a pawn die, so a runner often stalls. Escort it, and pick a queen unless a knight wins material at once.</li>
                <li><b>Keep a spare pawn move.</b> A pawn that still has a safe forward square is a safe thing to move on a bad roll.</li>
                <li><b>Use pawn captures to remove attackers.</b> A cheap pawn capturing an attacker is often the escape from a check when a pawn die shows up.</li>
            </ul>
        </ArticlePage>
    );
}
