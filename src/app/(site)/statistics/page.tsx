import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/statistics')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess statistics"
            intro="Real numbers from the game engine: exact opening odds and simulated skip rates and move counts. The method is explained at the bottom so you can check it."
            related={["/odds-calculator","/opening-rolls","/rules"]}>

            <div className="dc-stats">
                <div className="dc-stat"><b>29.6%</b><span>of first rolls leave you with no move</span></div>
                <div className="dc-stat"><b>42.1%</b><span>chance a given piece shows in a roll</span></div>
                <div className="dc-stat"><b>13.4</b><span>average legal moves per roll</span></div>
                <div className="dc-stat"><b>~2%</b><span>of random games end in 60 turns</span></div>
            </div>
            <h2>Exact numbers (all 216 possible rolls)</h2>
            <p>There are six piece types and three dice, so 6 × 6 × 6 = 216 equally likely rolls on turn one. Using the game&apos;s own move generator we checked every one.</p>
            <table>
                <thead><tr><th>Question</th><th>Answer</th></tr></thead>
                <tbody>
                    <tr><td>First roll leaves the player with no legal move</td><td>64 of 216 = <b>29.6%</b></td></tr>
                    <tr><td>First roll has at least one pawn or knight (a legal move exists)</td><td>152 of 216 = <b>70.4%</b></td></tr>
                    <tr><td>A given piece type appears at least once in a roll (six types)</td><td>91 of 216 = <b>42.1%</b></td></tr>
                    <tr><td>Legal moves when the roll offers only pawns</td><td><b>16</b></td></tr>
                    <tr><td>Legal moves when the roll offers only knights</td><td><b>4</b></td></tr>
                </tbody>
            </table>
            <p>Both players face the same opening odds, because black owns the same six types as white.</p>

            <h2>Simulated numbers (3,000 games, random legal moves)</h2>
            <p>We played 3,000 games of 60 turns each, where each player picked a random legal move from the roll. This shows how the game feels when nobody plays well, which is a decent picture of casual play.</p>
            <table>
                <thead><tr><th>Turns</th><th>Share of turns with no legal move</th></tr></thead>
                <tbody>
                    <tr><td>1 to 10</td><td>13.3%</td></tr>
                    <tr><td>11 to 20</td><td>2.5%</td></tr>
                    <tr><td>21 to 30</td><td>1.9%</td></tr>
                    <tr><td>31 to 40</td><td>1.7%</td></tr>
                    <tr><td>41 to 50</td><td>1.8%</td></tr>
                    <tr><td>51 to 60</td><td>1.9%</td></tr>
                </tbody>
            </table>
            <p>On average a roll that allowed a move offered <b>13.4</b> different legal moves.</p>

            <h2>What the numbers tell us</h2>
            <ul>
                <li><b>Skips are an opening problem.</b> Almost all skipped turns happen in the first ten turns, while bishops, rooks and the queen are still boxed in. After that, skipping is rare.</li>
                <li><b>You usually have choices.</b> With around 13 legal moves per roll, the dice narrow your options but rarely force one move.</li>
                <li><b>King captures need intent.</b> Only about 2% of the random games ended with a captured king in 60 turns. The rule that you cannot expose your own king makes captures rare unless a player deliberately attacks.</li>
            </ul>

            <h2>Method</h2>
            <p>The exact figures enumerate all 216 rolls against the opening board using the game&apos;s legal move code. The simulation uses the same code: each turn it rolls the dice from the piece types the player still owns, lists every legal move for pieces matching the dice, and plays one at random. A turn counts as skipped if the list is empty. Random play understates how often strong players find checks, so treat the king capture rate as a floor. See the <Link href="/odds-calculator">odds calculator</Link> to apply the odds to your own position.</p>
        </ArticlePage>
    );
}
