import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-variants')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice chess variants compared"
            intro="Many chess variants use dice, and they differ mainly in how many dice you roll and what each die means. Here is how the common approaches compare with the version played on this site."
            related={["/dice-chess-vs-chess", "/rules", "/odds-calculator"]}>

            <h2>The main ways to put dice in chess</h2>
            <table>
                <thead><tr><th>Approach</th><th>How a turn works</th><th>Effect</th></tr></thead>
                <tbody>
                    <tr><td>One die, one piece type</td><td>Roll one die. Each face stands for a piece type (a common mapping is 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king). You move that type.</td><td>Very random. You are often forced to make a move you do not want, and some rolls give no legal move.</td></tr>
                    <tr><td>Two dice</td><td>Two dice give two piece types and you pick one.</td><td>A little more choice, still frequently restricted.</td></tr>
                    <tr><td><b>Three dice (this site)</b></td><td>Roll three dice that each show a piece type you still own. Move any one piece whose type appears.</td><td>More choice each turn. Your first roll always includes a pawn, and you are rarely stuck later.</td></tr>
                    <tr><td>Dice for moves, not pieces</td><td>Dice give a number of squares or a direction instead of a piece.</td><td>Closer to a race or board game than to chess.</td></tr>
                </tbody>
            </table>
            <p>Rules for informal variants vary between sets and groups, so check the rules before you play someone else. This table describes common patterns, not an official standard.</p>

            <h2>How this version differs</h2>
            <ul>
                <li>Each die is drawn from the piece types you <b>still have</b>, so the dice never offer a captured piece. See the <Link href="/rules">rules</Link>.</li>
                <li>You win by <b>capturing the king</b>. There is no checkmate announcement.</li>
                <li>Castling only on a king die. Pawns promote to the piece you choose. No en passant.</li>
                <li>You skip only when you truly have no legal move.</li>
            </ul>
            <p>The odds are worked out exactly on the <Link href="/odds-calculator">odds calculator</Link> and the <Link href="/statistics">statistics page</Link>.</p>

            <h2>Is this the same as dicechess.com?</h2>
            <p>No. This site is an independent, free game made by one developer and it is not affiliated with any other website that uses a similar name. Rules can differ, so use the rules on this site when you play here.</p>

        </ArticlePage>
    );
}
