import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-vs-chess')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess vs chess"
            intro="Dice Chess uses the same board and pieces as chess, but a handful of rule changes make it play very differently. Here is every difference."
            related={["/rules","/strategy","/how-to-play"]}>

            <h2>Side by side</h2>
            <table>
                <thead><tr><th>Topic</th><th>Standard chess</th><th>Dice Chess</th></tr></thead>
                <tbody>
                    <tr><td>Choosing a move</td><td>Any legal move with any piece</td><td>Roll three dice; move a piece whose type shows</td></tr>
                    <tr><td>Winning</td><td>Checkmate</td><td>Capture the king</td></tr>
                    <tr><td>Check</td><td>Must be answered; the game announces checkmate</td><td>You cannot step into a new pin, but when in check any move is allowed, and the king is captured if the dice give no answer</td></tr>
                    <tr><td>Passing</td><td>Not allowed</td><td>Allowed only when no matching piece has a legal move</td></tr>
                    <tr><td>Castling</td><td>Yes</td><td>Yes, but only when a king die shows</td></tr>
                    <tr><td>En passant</td><td>Yes</td><td>No</td></tr>
                    <tr><td>Pawn promotion</td><td>Yes</td><td>Yes: you pick the new piece, but only a pawn die moves the pawn</td></tr>
                    <tr><td>Draws</td><td>Stalemate, repetition, fifty moves</td><td>None built in</td></tr>
                    <tr><td>Luck</td><td>None</td><td>Dice decide your options each turn</td></tr>
                </tbody>
            </table>

            <h2>What stays the same</h2>
            <p>The board, the starting position, the way every piece moves and captures, and the fact that you cannot move your king into attack are all unchanged. If you can play chess you can play Dice Chess within a minute.</p>

            <h2>Why the differences matter</h2>
            <p><b>Dice replace choice.</b> You still choose between matching pieces and squares, but the dice remove options. A queen cannot swoop in unless a queen shows. That makes planning probabilistic: good players plan for several possible rolls.</p>
            <p><b>King capture replaces checkmate.</b> A king is captured when its owner was attacked and the dice offered no legal escape. Having several different ways to escape check (king moves, captures, blocks) matters because each way needs a specific piece type.</p>
            <p><b>Promotion works, but dice slow it down.</b> A pawn that reaches the far rank becomes a queen, rook, bishop or knight of your choice. Each step needs a pawn die, so a pawn race is far less certain than in normal chess.</p>

            <h2>Who should play which</h2>
            <p>If you love deep calculation and no luck, standard chess is better. If you want games where a beginner can beat a stronger player and every game is different, Dice Chess is more fun. Many players enjoy both. Try the <Link href="/how-to-play">how to play guide</Link>, then look at the <Link href="/strategy">strategy tips</Link>.</p>
        </ArticlePage>
    );
}
