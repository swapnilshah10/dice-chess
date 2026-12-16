import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces/king')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="King in Dice Chess"
            intro="The king is on every die, can be forced to move, and is the only piece that decides the game. Understand it and you understand Dice Chess."
            related={["/pieces/pawn","/strategy","/glossary"]}>

            <h2>How the king moves</h2>
            <p>The king moves one square in any direction, and you may never move it onto a square an enemy piece attacks. The two kings can never stand next to each other. You can castle when a king die shows, if neither the king nor that rook has moved, the squares between are empty and the king does not start in, cross or land on an attacked square. See the <Link href="/rules">rules</Link>.</p>

            <h2>The king is always in the pool</h2>
            <p>While the game runs, your king is on the board, so king is one of the faces your dice can show. In the opening that is a 42.1% chance per roll, but a king roll on turn one gives no legal move because the king is boxed in. In the endgame, when few types remain, the king shows up all the time and becomes an active piece.</p>

            <h2>Forced king moves</h2>
            <p>If a king is the only matching piece with a legal move, you must move it. That is rarely a problem in the opening, but with an open board a forced king step can walk into a position where your opponent now has an attack. When you see a roll showing only the king, check whether that step leaves your position safe.</p>

            <h2>How a king is captured</h2>
            <p>When your king is in check you may make any move the dice allow, so you get a chance to run. A king can only be captured when its owner was attacked and did not escape. That is the whole game: attack the king when your opponent is unlikely to roll the right answer. Count their possible answers: moving the king, capturing the attacker, or blocking. The odds of rolling one of them are on the <Link href="/odds-calculator">calculator</Link>.</p>

            <h2>Keeping your king safe</h2>
            <ul>
                <li>Keep at least two different piece types able to save your king. Two types give about 70% odds, three about 88%.</li>
                <li>Do not leave the king on a rank or file with open lines to an enemy rook or queen.</li>
                <li>Watch for knights: their checks cannot be blocked.</li>
                <li>Use the king in the endgame, but keep it away from the enemy king, which can never touch yours.</li>
            </ul>
        </ArticlePage>
    );
}
