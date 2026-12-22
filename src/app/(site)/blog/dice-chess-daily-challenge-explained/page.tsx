import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/dice-chess-daily-challenge-explained');

export default function Page() {
    return (
        <BlogPost path="/blog/dice-chess-daily-challenge-explained" h1='The daily challenge: one set of dice for everybody' intro='A new puzzle every day: beat Stockfish with the same dice as every other player and do it in as few moves as you can.' related={['/daily', '/blog/dice-chess-ratings-and-accounts', '/dice-chess-vs-stockfish']}>
            <h2>The idea</h2>
            <p>Normal Dice Chess is different every time because the dice are random. That is the fun, but it makes it hard to compare two players: one of you might simply roll better. The <a href="/daily">daily challenge</a> removes that. Everyone gets the same dice, in the same order, for the whole day, so the only thing that differs is what you do with them.</p>
            <h2>How to play</h2>
            <ol>
                <li>Press <b>Play today&apos;s challenge</b>. You are White against Stockfish on Normal.</li>
                <li>Win by capturing the black king. The number of moves you used is recorded.</li>
                <li>Lost or want fewer moves? Press <b>Try again</b>. You can retry as often as you like and your best win of the day counts.</li>
                <li>Open the rankings to see the fewest-move wins and watch their replays.</li>
            </ol>
            <h2>How everyone gets the same dice</h2>
            <p>For each roll the server hashes the text <code>dicechess-daily|&lt;UTC date&gt;|&lt;roll number&gt;</code> with SHA-256 and uses the first three bytes to pick the three dice from the pieces you still own. The first roll of the day is therefore always the same, the second roll is always the same, and so on. Nothing needs to be stored or shared: any server can recompute any roll from the date. The challenge resets at midnight UTC.</p>
            <p>Because the dice depend on the number of the roll and not on the position, a different line of play meets the same sequence of numbers. If you take back a move, you get the dice you had before. Rematch is switched off in daily games so you cannot change colour.</p>
            <h2>Is it exactly repeatable?</h2>
            <p>The dice are, the opponent is not. The Normal bot plays a random move about one time in twelve to stay beatable, so two identical tries can diverge. That is part of the challenge, not a bug.</p>
            <h2>How results are kept</h2>
            <p>When you win, the server stores one row per player per day with your move count and the whole game as a share code, replacing it only if the new win used fewer moves. That is why every ranked row has a Watch link: it opens the normal replay page.</p>
            <h2>Why a daily challenge</h2>
            <p>It gives a short reason to return and something to compare with friends, and it is cheap: one more flag on the room, one seeded dice function and one table.</p>
        </BlogPost>
    );
}
