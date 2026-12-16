import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/how-chess-pieces-move')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="How chess pieces move"
            intro="A one-minute guide to how each chess piece moves and captures. These moves are the same in normal chess and in Dice Chess."
            related={["/pieces", "/rules", "/how-to-play"]}>

            <h2>Quick answers</h2>
            <dl>
                <dt><b>How does a rook move?</b></dt>
                <dd>Any number of squares in a straight line along a row or column, as long as nothing is in the way. It captures the first enemy piece it reaches. See the <Link href="/pieces/rook">rook guide</Link>.</dd>
                <dt><b>What does a bishop do in chess?</b></dt>
                <dd>It moves any number of squares diagonally and never leaves the colour of square it started on. Each side has one bishop on light squares and one on dark. See the <Link href="/pieces/bishop">bishop guide</Link>.</dd>
                <dt><b>How does a knight move?</b></dt>
                <dd>Two squares in one direction and one square at a right angle, an L shape. It is the only piece that jumps over others. See the <Link href="/pieces/knight">knight guide</Link>.</dd>
                <dt><b>How does the queen move?</b></dt>
                <dd>Like a rook and a bishop combined: any distance along a row, column or diagonal. See the <Link href="/pieces/queen">queen guide</Link>.</dd>
                <dt><b>What are the king&apos;s rules in chess?</b></dt>
                <dd>One square in any direction, and never onto a square an enemy piece attacks. See the <Link href="/pieces/king">king guide</Link>.</dd>
                <dt><b>How do pawns move?</b></dt>
                <dd>One square forward, or two from the starting row, and they capture one square diagonally forward. See the <Link href="/pieces/pawn">pawn guide</Link>.</dd>
            </dl>

            <h2>Moves summary</h2>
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

            <h2>Now try it with dice</h2>
            <p>In <Link href="/">Dice Chess</Link> the same moves apply, but three dice decide which piece type you may move each turn. Read the <Link href="/how-to-play">two-minute guide</Link> or just press Roll.</p>

        </ArticlePage>
    );
}
