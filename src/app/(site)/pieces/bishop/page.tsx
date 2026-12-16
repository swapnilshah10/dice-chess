import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces/bishop')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Bishop in Dice Chess"
            intro="Bishops start boxed in, but they are the best pinning pieces in the game. Learn when they get free and why keeping the pair pays off."
            related={["/pieces/queen","/pieces/knight","/strategy"]}>

            <h2>What does a bishop do in chess?</h2>
            <p>A bishop attacks and captures along diagonals, any distance, and cannot jump over pieces. Each one stays on its starting colour for the whole game. In Dice Chess it moves exactly the same way; only the dice decide when you may use it.</p>

            <h2>How the bishop moves</h2>
            <p>The bishop moves any number of squares diagonally and cannot jump. Each bishop stays on one colour of square for the whole game, so you have a light-squared and a dark-squared bishop.</p>

            <h2>Getting them out</h2>
            <p>On turn one a bishop roll gives you <b>no legal move</b>, because pawns block both bishops. The bishop on c1 is freed by moving the b or d pawn, and the bishop on f1 by moving the e or g pawn (black&apos;s bishops on c8 and f8 work the same way). After one of those pawn moves a bishop roll becomes a real option.</p>
            <p>A bishop appears on at least one die 42.1% of the time while you own all six types. If it cannot move when it shows up, that die is wasted, so open the diagonals before you need them.</p>

            <h2>Bishops and pins</h2>
            <p>A bishop pinning a piece to the enemy king is one of the strongest things you can do in Dice Chess. A pinned piece is not allowed to move at all, and your opponent cannot always roll the piece that would break the pin. Every turn the pin stays, the pinned piece is a face on their dice that does nothing.</p>

            <h2>The bishop pair</h2>
            <p>Two bishops cover both colours of squares. If you lose one, you lose half the board for that piece type, but you keep the face on the dice. If you lose both, bishop stops appearing for you and every other face shows up more often. Whether that is good depends on whether you want flexibility (you will almost never be skipped) or variety.</p>

            <h2>Habits to build</h2>
            <ul>
                <li>Open at least one bishop diagonal in your first three moves.</li>
                <li>Aim bishops at the squares around the enemy king, where one check can win the game.</li>
                <li>Do not put bishops on squares where a pawn can chase them away unless you gain something.</li>
            </ul>
        </ArticlePage>
    );
}
