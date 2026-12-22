import type { Metadata } from 'next';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/rules')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess rules"
            intro="The complete rules: how the three dice work, how pieces move, how your king is protected, what happens when you cannot move, and how a game is won."
            related={["/how-to-play","/strategy","/faq"]}>

            <h2>The dice</h2>
            <ul>
                <li>At the start of your turn you roll <b>three dice</b>. Each die shows one chess piece type.</li>
                <li>Each die picks <b>independently</b> and <b>uniformly</b> from the piece types you still have on the board. Duplicates are possible, for example pawn, pawn, rook.</li>
                <li>You may move <b>one piece</b> whose type appears on <b>at least one die</b>. Showing twice does not give you two moves.</li>
            </ul>
            <p>Because only types you still own can be rolled, the dice never offer you a piece that is gone. The chance that a particular type shows up at least once in a roll depends on how many types you have left:</p>
            <table>
                <thead><tr><th>Types you still own</th><th>Chance a given type appears in a roll</th></tr></thead>
                <tbody>
                    <tr><td>6 (start of the game)</td><td>42%</td></tr>
                    <tr><td>5</td><td>49%</td></tr>
                    <tr><td>4</td><td>58%</td></tr>
                    <tr><td>3</td><td>70%</td></tr>
                    <tr><td>2</td><td>88%</td></tr>
                    <tr><td>1 (only a king)</td><td>100%</td></tr>
                </tbody>
            </table>
            <p>The formula is 1 − (1 − 1/n)³ for n types. Your king is always on the board during play, so it is always one of the types in the pool.</p>

            <h2>How pieces move</h2>
            <p>Every piece moves and captures like in standard chess:</p>
            <ul>
                <li><b>Pawn:</b> one square forward onto an empty square, or two squares forward from its starting rank if both squares are empty. It captures one square diagonally forward.</li>
                <li><b>Knight:</b> an L shape (two squares one way, one square at right angles). It jumps over pieces.</li>
                <li><b>Bishop:</b> any distance diagonally, without jumping.</li>
                <li><b>Rook:</b> any distance along a rank or file, without jumping.</li>
                <li><b>Queen:</b> any distance like a rook or a bishop.</li>
                <li><b>King:</b> one square in any direction.</li>
            </ul>
            <p>You cannot capture your own pieces. <b>En passant is not used.</b> <b>Pawn promotion is</b>: a pawn that reaches the far rank becomes a queen, rook, bishop or knight of your choice. <b>Castling is allowed</b> (see below).</p>

            <h2>Castling</h2>
            <p>You can castle when a <b>king</b> die shows. Move the king two squares toward a rook and that rook jumps to the other side of the king, as in chess. It works only if all of this is true:</p>
            <ul>
                <li>The king and that rook have <b>never moved</b> (a rook captured on its home square also ends the right).</li>
                <li>Every square between the king and the rook is empty.</li>
                <li>The king is <b>not attacked</b> now, does not pass over an attacked square and does not land on one.</li>
            </ul>
            <p>A rook die alone cannot castle, because the king is the piece that moves. Castling uses your turn, like any other move.</p>

            <h2>Your king and check</h2>
            <p>What the game checks depends on whether your king is attacked at the start of your turn.</p>
            <ul>
                <li><b>King not attacked:</b> a move is illegal if it would leave your own king attacked. A piece standing between your king and an enemy rook, bishop or queen is <b>pinned</b> and cannot move off that line, your king cannot step onto a square an enemy piece attacks, and the two kings can never stand next to each other.</li>
                <li><b>King attacked (in check):</b> this safety check is switched off. You may make <b>any move your dice allow</b>, including one that leaves your king attacked, so you always get a chance to run, block or capture. You are not forced to escape, and the rolled piece type and normal piece movement still apply. You cannot castle while your king is attacked.</li>
            </ul>
            <p>If your king is still attacked after your move, your opponent can capture it and win. In Dice Chess the dice may not offer you a piece that can escape, which is exactly how games are decided.</p>

            <h2>When you cannot move</h2>
            <p>Each player has three rerolls per game: spend one before you move to roll the dice again. Rerolls are not offered in the daily challenge.</p>
            <p>If none of the pieces that match your dice has a legal move, the game shows <i>No legal moves available</i> and you press <i>Skip Turn</i>. Your turn passes to the opponent, and nothing else changes. You can only skip when you truly have no legal move; in online games the server refuses a skip otherwise.</p>

            <h2>Winning</h2>
            <p>You win by <b>capturing the opposing king</b>. There is no separate checkmate announcement. If your king is in check you may make any move the dice allow, so you get a chance to run. A king can only be captured when its owner was attacked and did not escape. When that happens, the next player simply captures it and the game ends immediately.</p>
            <p>There is no draw by repetition, stalemate or move limit. A lone king can wander for a long time, so in practice most games end well before that.</p>

            <h2>Online play rules</h2>
            <ul>
                <li>The player who creates the game plays white and moves first. The player who opens the invite link plays black.</li>
                <li>The server rolls the dice and checks every move, so neither player can change a roll or play an illegal move.</li>
                <li>If you disconnect, your seat is held. Reopen the same link in the same browser to continue.</li>
                <li>After a finished game both players can accept a rematch. Colours swap and the board resets.</li>
                <li>An empty game is deleted two hours after both players have left.</li>
            </ul>
        </ArticlePage>
    );
}
