import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/game-persistence');

export default function Page() {
    return (
        <BlogPost path="/blog/game-persistence" h1='Games now survive server restarts' intro='Until now every deploy ended every running Dice Chess game. Live games are now saved to Postgres, so a restart is invisible to players.' related={['/blog/spectate-dice-chess-games', '/blog/dice-chess-ratings-and-accounts', '/play-online-with-friends']}>
            <h2>What was wrong</h2>
            <p>The game server kept every room in memory. That is fast and simple, but it meant that each time we shipped a new version, the process restarted and every game in progress vanished. Players saw &quot;that game does not exist&quot; in the middle of a match. It also blocked everything that needs memory of the past: ratings, spectators that reconnect, and a daily challenge.</p>
            <h2>What is saved</h2>
            <p>Each room is stored as one JSON document in a Postgres table: the board, whose turn it is, the dice, the full move list, castling and en passant state, the clocks, open takeback and draw offers, rematch votes and the two seat tokens. The tokens are the secrets your browser already keeps, so after a restart you rejoin the same seat without doing anything. A game against the computer is restored too, and the bot carries on from the same position.</p>
            <h2>How it works</h2>
            <ul>
                <li><b>Write-behind.</b> Every state change marks the room as dirty. A timer writes the dirty rooms every two seconds, so a busy game costs one small write per interval instead of one per click, and a slow database can never delay a move.</li>
                <li><b>Flush on shutdown.</b> A deploy sends the process a termination signal. The server writes every room before it exits, so a planned restart loses nothing.</li>
                <li><b>Clocks do not run while the server is down.</b> The stored time is what each player had left. When the room comes back, the running clock starts again from that moment, so nobody loses on time because of a deploy.</li>
                <li><b>Old rooms are cleaned up.</b> A room nobody has touched for two hours is deleted, the same rule as before.</li>
                <li><b>Optional by design.</b> With no database configured the server behaves exactly as it always did. Everything database related is best effort and logged, never fatal.</li>
            </ul>
            <h2>What can still be lost</h2>
            <p>If the process is killed hard (out of memory, power loss) rather than stopped politely, the last two seconds of moves may be missing. We think that trade is right: a write on every move would make every game depend on database latency.</p>
            <h2>The database itself</h2>
            <p>Postgres runs in its own container on the same private Docker network as the game. It has no published port and no internet access, the filesystem is read-only, it runs as an unprivileged user with every Linux capability dropped, and it is limited to 384 MB of memory. Only the game container can talk to it.</p>
            <h2>How we tested it</h2>
            <p>An automated test starts the server, plays a timed human game and starts a computer game, stops the server politely, starts it again and checks that both seats can rejoin with their old tokens, the board and move list match, and the clock did not lose time while the server was down. We also ran the whole thing in the final locked-down containers and restarted the game container by hand.</p>
            <h2>What you need to do</h2>
            <p>Nothing. If a game is open when we deploy, you may see &quot;Reconnecting&quot; for a few seconds and then the board is back exactly as you left it.</p>
        </BlogPost>
    );
}
