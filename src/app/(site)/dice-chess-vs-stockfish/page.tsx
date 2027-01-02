import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-vs-stockfish')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

const QA: [string, string][] = [
    ['Can I play Dice Chess against Stockfish?', 'Yes. Open the game and press Easy, Normal or Hard under "Play vs Stockfish", or Beginner for a simpler bot. There is no sign-up and nothing to install.'],
    ['Is the Stockfish opponent free?', 'Yes. It is free, with no account, no ads and nothing to install. Stockfish runs in your browser when it can, and on the game server when it cannot.'],
    ['Does Stockfish know about the dice?', 'It does not roll or predict dice. Each turn the server rolls for it, works out which moves the dice allow, and asks Stockfish to pick the best one among only those moves.'],
    ['Can I play normal chess against Stockfish here?', 'Yes. Switch the game type to Normal chess before you start, and the same levels play chess with castling, en passant and promotion. Check is not enforced in this mode, for you and for the computer: you may ignore a check, step your king into an attacked square or move a pinned piece, and there is no checkmate. The game ends when a king is captured. Draws are stalemate (no piece can move), insufficient material and the fifty-move rule, with no draw by repetition. You still cannot castle out of, through or into an attacked square. Stockfish only picks among moves that keep its own king safe, as in textbook chess; if the engine is unavailable, a simple fallback bot plays and it may leave its king attacked.'],
    ['Can I beat it?', 'New players should start on Beginner, which is not Stockfish but a simple bot that makes many mistakes. On Easy and Normal, yes, often. On Hard it plays its best move every time, so expect to lose more in normal chess. In Dice Chess the dice add luck for both sides, so even Hard can be beaten.'],
    ['Which engine is the Dice Chess bot?', 'Stockfish, the open-source chess engine. On most devices a small build of Stockfish 19 (under 2 MB) runs in your browser. Otherwise, and always in the daily challenge, the server runs Stockfish 17.1. Both only choose among the moves your dice allow.'],
    ['Can I play the Dice Chess bot offline?', 'No. The server rolls the dice and keeps the game, so you need a connection. There is nothing to install.'],
    ['Can the bot cheat or see my dice?', 'The bot has no special information. It sees the board, as you do, and its own roll. It cannot change a roll or make an illegal move, because the server rolls and validates.'],
    ['Why does the bot sometimes make a bad move?', 'Easy and Normal play a random legal move on purpose some of the time (30% and 8%), and their engine strength is limited. Stockfish also judges positions as normal chess, so it does not weigh how the dice will fall next turn.'],
    ['How long does the bot take to move?', 'Usually about a second. Most of that is a short pause so you can follow the move; the engine itself is much faster.'],
    ['What happens if the engine is unavailable?', 'If Stockfish cannot run in your browser, the one on the server picks the move. If that is unavailable too, the bot falls back to a simple move: it takes the biggest capture if there is one, otherwise a random legal move. The game never freezes waiting for it.'],
    ['Can the bot castle, skip a turn or take back a move?', 'It castles when a king die allows it and the position is safe, skips when its dice give no legal move, and always accepts your takeback request. It also agrees to a rematch.'],
    ['Do I need to sign in to save my game?', 'No account is needed. Your seat is saved in your browser, so reopening the same game link in the same browser resumes the game.'],
];
const faqLd = { '@type': 'FAQPage', mainEntity: QA.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Play Dice Chess against Stockfish"
            intro="Roll three dice, move a piece they name, and try to capture the king of Stockfish, the world's strongest open-source chess engine. Free, instant, no account."
            related={["/dice-chess-bot", "/faq", "/strategy"]} ldExtra={[faqLd]}>

            <p><Link href="/#play-computer" className="dc-btn">Play vs Stockfish now</Link></p>

            <h2>Playing alone against the computer</h2>
            <ol>
                <li>Open the <Link href="/#play-computer">home page</Link>. Under <b>Play vs Stockfish</b>, press Beginner, Easy, Normal or Hard.</li>
                <li>You are White and move first. Press the dice, then move any piece whose type shows.</li>
                <li>The computer rolls its own dice and answers within about a second.</li>
                <li>Capture the enemy king to win. After the game you can rematch and the colours swap.</li>
            </ol>
            <p>The game server rolls the dice and keeps the game, so you need an internet connection. No account and nothing to install. If your connection drops, open the same link again in the same browser and your game resumes.</p>
            <h2>Pick the right level</h2>
            <ul>
                <li><b>Beginner</b> for your first game. It is a simple bot, not Stockfish, and it makes many mistakes.</li>
                <li><b>Easy</b> once you know the rules. It makes plenty of weak moves, so you can learn how the three dice shape your options.</li>
                <li><b>Normal</b> once you can plan around the dice. It plays sensibly and occasionally slips.</li>
                <li><b>Hard</b> when you want a serious test. It always plays its best move among the ones the dice allow.</li>
            </ul>

            <h2>How to start</h2>
            <ol>
                <li>Open the <Link href="/#play-computer">game</Link> and find <b>Play vs Stockfish</b>.</li>
                <li>Choose <b>Beginner</b>, <b>Easy</b>, <b>Normal</b> or <b>Hard</b>. You play White and move first.</li>
                <li>Roll the dice, then move a piece of a type that shows. Stockfish answers a moment later.</li>
                <li>Capture the enemy king to win. When the game ends, press rematch and the colours swap.</li>
            </ol>
            <p>Want normal chess instead? Switch the game type to <b>Normal chess</b> before you press a level. Computer games have no clock.</p>

            <h2>The levels</h2>
            <table>
                <thead><tr><th>Level</th><th>Engine setting</th><th>What to expect</th></tr></thead>
                <tbody>
                    <tr><td>Beginner</td><td>No engine: mostly random moves, and it often overlooks captures, even of your king</td><td>Made for a first game</td></tr>
                    <tr><td>Easy</td><td>Skill 2, depth 4, plays a random move 30% of the time</td><td>Good for learning the dice rules</td></tr>
                    <tr><td>Normal</td><td>Skill 10, depth 8, plays a random move 8% of the time</td><td>A fair fight for club players</td></tr>
                    <tr><td>Hard</td><td>Full strength skill 20, depth 12</td><td>Always plays its best option</td></tr>
                </tbody>
            </table>

            <p>Beat a level and the game offers the next one. The levels you have beaten are marked on the home page and remembered in your browser.</p>

            <h2>How the bot works with dice</h2>
            <p>Stockfish only understands standard chess, so the game server does the dice part. On the bot&apos;s turn the server rolls three dice from the piece types the bot still owns, then lists every legal move for those types. It sends that list to Stockfish with the UCI <code>searchmoves</code> command, so Stockfish can only choose among moves the dice allow. If the dice allow a king capture, the bot takes it at once (Beginner sometimes misses it).</p>
            <p>The bot cannot cheat: it uses the same rules and dice as a human player, and the server checks every move. It can also be slow or unavailable, and in that case it falls back to a simple capture-first move instead of freezing.</p>

            <h2>Honest limits</h2>
            <ul>
                <li>Stockfish picks the best move for <b>normal chess</b> among the allowed ones. It does not weigh how likely it is to roll the right piece next turn, so it can walk into positions where the dice hurt it.</li>
                <li>That makes Dice Chess against Stockfish winnable, because planning around the dice odds is exactly what the engine does not do. See <Link href="/strategy">the strategy guide</Link> and the <Link href="/odds-calculator">odds calculator</Link>.</li>
                <li>Normal chess against Hard is a real engine, not a toy.</li>
            </ul>

            <h2>Tips to beat it</h2>
            <ul>
                <li>Keep more piece <b>types</b> alive than the bot: each lost type removes a face from its dice.</li>
                <li>Attack the king when the bot owns few types, because it may roll nothing that can defend.</li>
                <li>Do not leave your own king with only one escape type. See <Link href="/beginner-mistakes">common mistakes</Link>.</li>
                <li>Know the <Link href="/rules">rules</Link> first, including castling on a king die.</li>
            </ul>

            <h2>Questions</h2>
            {QA.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </ArticlePage>
    );
}
