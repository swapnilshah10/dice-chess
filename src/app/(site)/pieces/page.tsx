import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/pieces')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess pieces"
            intro="Six piece types, six very different roles. Because the dice choose which one you move, knowing how each behaves under the dice matters more than in normal chess."
            related={["/rules","/odds-calculator","/opening-rolls"]}>

            <h2>The six pieces at a glance</h2>
            <div className="grid sm:grid-cols-2 gap-3 not-prose">
                {[
                    ['pawn', 'Pawn', '16 opening moves', 'Your safe roll; almost never stuck'],
                    ['knight', 'Knight', '4 opening moves', 'Jumps; the only other piece that opens the game'],
                    ['bishop', 'Bishop', '0 opening moves', 'Needs a pawn moved first; great for pins'],
                    ['rook', 'Rook', '0 opening moves', 'Slow to start; strong on open files'],
                    ['queen', 'Queen', '0 opening moves', 'Shows as often as a pawn'],
                    ['king', 'King', '0 opening moves', 'On every die; must stay safe'],
                ].map(([slug, name, moves, role]) => (
                    <Link key={slug} href={`/pieces/${slug}`} className="dc-card flex gap-4 items-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/pieces/w-${slug}.svg`} alt="" aria-hidden="true" width={56} height={56} />
                        <span><b className="text-white text-lg">{name}</b><span className="block text-sm text-[#a3d16a] font-bold">{moves}</span><span className="block text-sm text-[#b5b2ad]">{role}</span></span>
                    </Link>
                ))}
            </div>

            <h2>How each piece moves</h2>
            <p>The moves are the same as in normal chess. The dice only decide which piece type you may move.</p>
            <dl>
                <dt><b>How does a rook move?</b></dt>
                <dd>Any number of squares in a straight line along a row or column, as long as nothing is in the way. It captures the first enemy piece it reaches. See the <Link href="/pieces/rook">rook guide</Link>.</dd>
                <dt><b>What does a bishop do?</b></dt>
                <dd>It moves any number of squares diagonally and never leaves the colour of square it started on. Each side has one bishop on light squares and one on dark. See the <Link href="/pieces/bishop">bishop guide</Link>.</dd>
                <dt><b>How does a knight move?</b></dt>
                <dd>Two squares in one direction and one square at a right angle, an L shape. It is the only piece that jumps over others. See the <Link href="/pieces/knight">knight guide</Link>.</dd>
                <dt><b>How does the queen move?</b></dt>
                <dd>Like a rook and a bishop combined: any distance along a row, column or diagonal. See the <Link href="/pieces/queen">queen guide</Link>.</dd>
                <dt><b>What are the king&apos;s rules?</b></dt>
                <dd>One square in any direction. In Dice Chess a king that is not in check may not step onto a square an enemy piece attacks (see the <Link href="/rules">rules</Link>). See the <Link href="/pieces/king">king guide</Link>.</dd>
                <dt><b>How do pawns move?</b></dt>
                <dd>One square forward, or two from the starting row, and they capture one square diagonally forward. See the <Link href="/pieces/pawn">pawn guide</Link>.</dd>
            </dl>
            <table>
                <thead><tr><th>Piece</th><th>Moves</th><th>Jumps?</th></tr></thead>
                <tbody>
                    <tr><td>King</td><td>1 square, any direction</td><td>No</td></tr>
                    <tr><td>Queen</td><td>Any distance, straight or diagonal</td><td>No</td></tr>
                    <tr><td>Rook</td><td>Any distance, row or column</td><td>No</td></tr>
                    <tr><td>Bishop</td><td>Any distance, diagonal</td><td>No</td></tr>
                    <tr><td>Knight</td><td>L shape (2 + 1)</td><td>Yes</td></tr>
                    <tr><td>Pawn</td><td>1 forward (2 from start), captures diagonally</td><td>No</td></tr>
                </tbody>
            </table>

            <h2>Why the dice change a piece&apos;s value</h2>
            <p>In normal chess a queen is worth nine pawns because she can do more in one move. In Dice Chess your three dice each show a piece <b>type</b>, so a single queen appears on a die exactly as often as your eight pawns together. That does not make a pawn and a queen equal, since the queen still does far more with a roll, but it does mean that <b>every piece type you keep is a face on your dice</b>.</p>
            <p>At the start of a game you own all six types, so each type has a 42.1% chance of appearing in a roll. As you lose types, the remaining ones appear more often. Use the <Link href="/odds-calculator">odds calculator</Link> to see the exact numbers for any position.</p>

            <h2>What happens on turn one</h2>
            <p>Only pawns and knights can move at the very start. That is why each side&apos;s first roll always includes a pawn: without it, 29.6% of first rolls (for example queen, rook, bishop) would leave you with no legal move at all. The <Link href="/opening-rolls">opening rolls guide</Link> has the full breakdown.</p>

            <h2>Pick a piece to learn first</h2>
            <p>New players get the most value from reading the <Link href="/pieces/pawn">pawn</Link> and <Link href="/pieces/king">king</Link> guides, because pawns decide your mobility and the king decides the game. After that, the <Link href="/strategy">strategy guide</Link> shows how to combine them.</p>
        </ArticlePage>
    );
}
