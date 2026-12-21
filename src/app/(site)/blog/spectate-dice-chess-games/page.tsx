import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/spectate-dice-chess-games');

export default function Page() {
    return (
        <BlogPost path="/blog/spectate-dice-chess-games" h1='Watch live Dice Chess games with a spectator link' intro='Any online game can now be watched by anyone you send a link to, without being able to touch the board.' related={['/blog/game-persistence', '/blog/analyze-dice-chess-with-stockfish', '/play-online-with-friends']}>
            <h2>What is new</h2>
            <p>When a human game has both players, the sidebar shows a <b>Let others watch</b> link. Anyone who opens it sees the live board, the move list, the clocks and the result, and sees every move as it happens. They cannot move, roll, resign or react. The players see how many people are watching.</p>
            <h2>How to use it</h2>
            <ol>
                <li>Start an online game and wait until your opponent joins.</li>
                <li>Copy the watch link and send it to friends, a stream chat or a coach.</li>
                <li>Watchers can leave at any time with <b>Stop watching</b>. When the game ends they see the result.</li>
            </ol>
            <h2>Why it is a separate link</h2>
            <p>The game code in the invite link (<code>?room=</code>) is what lets a person take the open seat. If watching used the same code, anyone who could watch could also sit down. So every room also gets a random watch id (<code>?watch=</code>). The code can never be used to watch and the watch id can never be used to play. Players get the watch id in their own state; spectators do not receive it.</p>
            <h2>How it is built</h2>
            <ul>
                <li>The server already sent each player a state snapshot after every change. Spectators get the same snapshot with <code>spectator: true</code>, <code>canMove: false</code> and no opponent flags.</li>
                <li>A spectator socket is kept in a separate set, never in the table that maps sockets to seats. Every action the server handles first looks up the sender&apos;s seat, so a spectator&apos;s move or resign is rejected before it reaches the rules code.</li>
                <li>A room accepts at most 100 spectators, and watching counts against the same per-IP connection and join limits as playing.</li>
                <li>Watching needs no database, but with persistence on, the watch id is stored with the room, so a watch link keeps working across a server restart.</li>
            </ul>
            <h2>Tested</h2>
            <p>The test checks that the room code is refused as a watch id, that the watcher sees moves live, that its attempt to move or resign changes nothing, and that players see the count go from one to zero when it leaves.</p>
            <h2>What is next</h2>
            <p>Computer games are not offered for watching yet, and there is no public list of live games. Those are the natural next steps now that the plumbing exists.</p>
        </BlogPost>
    );
}
