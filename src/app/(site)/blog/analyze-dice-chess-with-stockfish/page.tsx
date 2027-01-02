import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/analyze-dice-chess-with-stockfish');

export default function Page() {
    return (
        <BlogPost path="/blog/analyze-dice-chess-with-stockfish" h1='Analyze your games with Stockfish' intro='Open any shared game and press Analyze. Stockfish scores every position, and the replay shows an eval bar, a graph and the biggest swings.' related={['/blog/share-dice-chess-games', '/blog/spectate-dice-chess-games', '/dice-chess-bot']}>
            <h2>What is new</h2>
            <p>On a game replay page (open one with the <b>Share link</b> button in the move list) there is an <b>Analyze with Stockfish</b> button. A few seconds later you get an evaluation bar beside the board, a graph of the evaluation over the whole game that you can click to jump to any move, and a list of the moves that cost the most.</p>
            <h2>How it works</h2>
            <ol>
                <li>Your browser replays the game to get every position (up to 160 moves).</li>
                <li>For each position it asks the same Stockfish that powers the computer opponent, at depth 9, and converts the score to White&apos;s point of view in centipawns (100 = one pawn), clamped at plus or minus 20.</li>
                <li>Stockfish runs in your browser, so you see the graph fill in. If it cannot run there, the server does the analysis as a background job and the page asks for its progress about once a second.</li>
                <li>A move is flagged when it lowers the mover&apos;s evaluation by at least one pawn. Flagged moves are listed worst first.</li>
            </ol>
            <h2>The honest limits for Dice Chess</h2>
            <p>Stockfish plays normal chess and does not know which dice you rolled. In Dice Chess you often have no good piece to move, so a flagged move may be the best you could do with those dice. That is why dice games say <b>swing</b> and not blunder, and why the page says so. In normal chess games (where check is not enforced either) the labels are mistake and blunder.</p>
            <p>Positions Stockfish cannot take, such as a pawn on the back rank or a king that can already be captured, are scored by simple material count, or as a win when a king can be taken. Without those rules the engine could crash or answer a different question.</p>
            <h2>Protecting the server&apos;s engine</h2>
            <p>These limits apply only when the server does the analysis:</p>
            <ul>
                <li>Only two analyses run at a time and a person can start six every ten minutes.</li>
                <li>The same game is analysed once, then served from memory.</li>
                <li>The Stockfish service is only reachable from the game&apos;s private network and handles one search at a time.</li>
            </ul>
            <h2>Why we built it</h2>
            <p>After a game, the first question is &quot;where did it turn?&quot;. The answer is usually one or two moves, and a graph shows them better than a move list.</p>
        </BlogPost>
    );
}
