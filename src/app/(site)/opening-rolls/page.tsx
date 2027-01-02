import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/opening-rolls')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess opening rolls"
            intro="Your first roll always includes a pawn, so you always have a move. Here are the exact odds, the 20 legal opening moves and the pawn moves that open your pieces."
            related={["/statistics","/pieces/pawn","/how-to-play"]}>

            <div className="dc-stats">
                <div className="dc-stat"><b>100%</b><span>of first rolls give you a move</span></div>
                <div className="dc-stat"><b>16</b><span>legal pawn moves</span></div>
                <div className="dc-stat"><b>4</b><span>legal knight moves</span></div>
                <div className="dc-stat"><b>20</b><span>legal opening moves in total</span></div>
            </div>
            <h2>The first roll in numbers</h2>
            <p>Only pawns and knights can move on turn one. So nobody starts with a skipped turn, the game guarantees a pawn on each side&apos;s first roll: if none of the three dice shows one, the first die becomes a pawn. Across the 216 possible rolls:</p>
            <ul>
                <li><b>65.3%</b> of first rolls (141 of 216) offer a pawn but no knight: <b>16</b> legal moves.</li>
                <li><b>34.7%</b> of first rolls (75 of 216) offer a pawn and a knight: all <b>20</b> legal moves.</li>
                <li>Without the rule, <b>29.6%</b> of first rolls (64 of 216, for example queen, rook, king) would leave you with no legal move.</li>
            </ul>
            <p>Black gets the same guarantee on their first roll. From the second turn on the dice are not adjusted, so a roll can leave you stuck: reroll if you have one left, or skip.</p>

            <h2>The 20 legal opening moves</h2>
            <table>
                <thead><tr><th>Piece</th><th>Moves</th></tr></thead>
                <tbody>
                    <tr><td>Pawn (16)</td><td>Any of the eight pawns forward one or two squares</td></tr>
                    <tr><td>Knight (4)</td><td>Knight b1 to a3 or c3, knight g1 to f3 or h3</td></tr>
                </tbody>
            </table>

            <h2>Which pawn moves open your pieces</h2>
            <ul>
                <li><b>e pawn (e2 to e3 or e4)</b> opens the bishop on f1 and gives the queen on d1 a diagonal.</li>
                <li><b>d pawn (d2 to d3 or d4)</b> opens the bishop on c1 and gives the queen a file. The b pawn also frees that bishop, and the g pawn also frees the bishop on f1.</li>
                <li><b>a or h pawn</b> gives the rook behind it a file to use.</li>
                <li><b>Knight moves</b> free the corner squares, so a rook can hop in later.</li>
            </ul>
            <p>Opening a piece does not make it move. It makes that piece type useful when its face shows up. A good opening opens several types so that most rolls give you something good. See the <Link href="/pieces/bishop">bishop</Link> and <Link href="/pieces/queen">queen</Link> guides for how those pieces use the space.</p>

            <h2>A simple plan for the first five turns</h2>
            <ol>
                <li>Use any pawn roll to move the e or d pawn two squares.</li>
                <li>Use a knight roll to develop a knight toward the centre.</li>
                <li>Use your first bishop roll to put a bishop on an active diagonal, not to chase pawns.</li>
                <li>Do not rush the queen. A queen out early can be attacked by pawns and knights, and a forced queen roll may move her again.</li>
                <li>Keep your king where it is until you understand the enemy&apos;s piece types. Castling needs a king die, so do not count on it.</li>
            </ol>
            <p>For skip frequency after the opening, see the <Link href="/statistics">statistics page</Link>.</p>
        </ArticlePage>
    );
}
