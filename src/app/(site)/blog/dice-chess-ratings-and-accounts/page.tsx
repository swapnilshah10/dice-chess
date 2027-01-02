import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/dice-chess-ratings-and-accounts');

export default function Page() {
    return (
        <BlogPost path="/blog/dice-chess-ratings-and-accounts" h1='Dice Chess ratings without sign-up' intro='You can now have a nickname, a rating and a place on the leaderboard without an email address or a password.' related={['/leaderboard', '/blog/dice-chess-daily-challenge-explained', '/how-to-play']}>
            <h2>What is new</h2>
            <p>The <a href="/leaderboard">leaderboard page</a> has a <b>Your profile</b> box where you choose a nickname. Your name and rating show next to your pieces in online games. Two ratings are kept, one for Dice Chess and one for normal chess, and the leaderboard lists the top 50 of each.</p>
            <h2>Why anonymous accounts</h2>
            <p>Most people who try a casual browser game will not make an account first. So the account is made for you: your browser creates a random 48 character id the first time you play, keeps it in local storage, and sends it when you join a game. There is no email, no password and no tracking cookie. The trade is that the account lives in that browser: if you clear your site data you start again at 1200.</p>
            <h2>What the server stores</h2>
            <p>Only a SHA-256 hash of your id, your nickname and your results. The id itself is never written to the database, so even a database leak cannot be used to play as you. The leaderboard shows only a short public hash, never your id.</p>
            <h2>How ratings are calculated</h2>
            <ul>
                <li><b>Elo</b>, starting at 1200, separately for each game. The expected score is 1 / (1 + 10^((opponent - you) / 400)).</li>
                <li><b>K factor</b> 32 for your first 30 rated games and 20 after that, so new players find their level quickly.</li>
                <li><b>Only human against human.</b> Games against Stockfish are saved but never rated.</li>
            </ul>
            <h2>What stops rating farming</h2>
            <ul>
                <li>A game must have at least 10 moves, so &quot;join and resign&quot; does nothing.</li>
                <li>The two seats must be different accounts.</li>
                <li>The same two accounts can have at most 5 rated games against each other per day.</li>
                <li>You need 3 rated games to appear on the leaderboard.</li>
            </ul>
            <p>Nicknames are 2 to 20 letters, numbers, spaces, underscores or dashes and are checked against a short blocklist. It is not perfect moderation. If you see a name that should not be there, tell us and it is removed.</p>
            <h2>Luck and ratings</h2>
            <p>Dice add luck, so one Dice Chess result tells you less than a chess result. Elo still works, because luck averages out over many games, but expect bigger swings and give a new rating about 20 games to settle.</p>
            <h2>How it is built</h2>
            <p>Players, ratings and games are three small tables. A finished game is recorded exactly once, by the server, from the room&apos;s final state, so a client cannot report a result. The rating update happens in the same step. The server returns the new rating to both seats immediately.</p>
        </BlogPost>
    );
}
