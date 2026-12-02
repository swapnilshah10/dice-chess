import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces/knight')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Knight in Dice Chess"
            intro="The knight is the only piece besides pawns that can move on turn one, and its checks are the hardest to answer. Here is how to use it."
            related={["/pieces/pawn","/pieces/bishop","/odds-calculator"]}>

            <h2>How the knight moves</h2>
            <p>The knight moves in an L shape: two squares in one direction and one at right angles. It is the only piece that <b>jumps</b> over others, so it is never blocked by your own pawns. It captures by landing on an enemy piece.</p>

            <h2>The opening piece</h2>
            <p>At the start of the game only pawns and knights have legal moves. A knight roll gives exactly <b>four</b> possible moves: the knight on b1 can hop to a3 or c3, and the knight on g1 can hop to f3 or h3. That is why a roll of knight, knight, knight does not give you much choice, but it also means you are never completely stuck while a knight has a free hop.</p>
            <p>A knight appears on at least one die 42.1% of the time with all six piece types on the board, and more often as types disappear. Because it starts hopping out immediately, the knight is also the best piece to develop first if you want your bishops and rooks to appear on later rolls with something to do.</p>

            <h2>Why knight checks are dangerous in Dice Chess</h2>
            <p>When your king is attacked, you must remove the attack: move the king, capture the attacker, or block the line. A knight check <b>cannot be blocked</b> because the knight jumps. That leaves only two ways out, and each needs the right piece type on your dice. If only one piece of yours can capture the knight, you survive that roll only 42.1% of the time, plus whatever the king move adds.</p>
            <p>Use the <Link href="/odds-calculator">odds calculator</Link> to see the real chance. Two usable types give you about 70%, three about 88%.</p>

            <h2>Forks win games</h2>
            <p>A knight that attacks two valuable pieces at once, or a king and a queen, creates a position your opponent cannot fix in one move. In normal chess they choose the best reply. Here they need the right dice as well. Look for forks on squares your opponent cannot easily cover with the piece types they still own.</p>

            <h2>Habits to build</h2>
            <ul>
                <li>Develop knights early so they can show up as useful rolls rather than dead ones.</li>
                <li>Keep a knight near your king: it is a defender nobody can block.</li>
                <li>Avoid trading your last knight too soon, since it removes a face from your dice.</li>
            </ul>
        </ArticlePage>
    );
}
