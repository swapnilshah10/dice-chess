import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/dice-chess-quick-phrases');

export default function Page() {
    return (
        <BlogPost path="/blog/dice-chess-quick-phrases" h1='Quick phrases: chat that needs no moderation' intro='Online games now have eight preset phrases next to the emoji reactions: Good luck, Nice move, Rematch and more.' related={['/blog/spectate-dice-chess-games', '/play-online-with-friends', '/privacy']}>
            <h2>What is new</h2>
            <p>The smiley button in an online game now opens two rows: eight emoji and eight phrases. Pick one and your opponent sees it as a bubble over your name for a few seconds. The phrases are Good luck!, Good game!, Nice move!, Oops!, Hurry up!, Thanks!, Well played and Rematch?</p>
            <h2>Why not a text box</h2>
            <p>A free text chat between strangers needs moderation, reporting and storage, and it invites harassment in a game that should be friendly and quick. Presets give you the useful 90 percent, such as saying hello, praising a move and asking for a rematch, with none of that cost.</p>
            <h2>How it is built</h2>
            <ul>
                <li>The wire carries only a number from 0 to 15. The text lives in the page, so the server never relays words anyone typed, and there is nothing to filter.</li>
                <li>The server checks that the number is in range and that the sender is seated, then forwards it to both players.</li>
                <li>Each connection can send five reactions every five seconds, so the picker cannot be used to spam.</li>
                <li>Phrases are not offered against the computer, which does not read them.</li>
            </ul>
            <h2>What is next</h2>
            <p>The list is short on purpose. If a phrase is missing, tell us, and it is one line to add.</p>
        </BlogPost>
    );
}
