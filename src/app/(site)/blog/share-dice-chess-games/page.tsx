import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/share-dice-chess-games');

export default function Page() {
    return (
        <BlogPost path="/blog/share-dice-chess-games" h1='Share any game as a link, with a board preview' intro='The Share link button gives you a URL that replays the game and shows the final board when pasted into a chat or social feed.' related={['/blog/analyze-dice-chess-with-stockfish', '/blog/embed-dice-chess-widget', '/play-online-with-friends']}>
            <h2>What is new</h2>
            <p>In the move list there is now a <b>Share link</b> button. On phones it opens the share sheet; on a computer it copies the link. Whoever opens it sees the game on a board, with buttons and arrow keys to step through every move, and a button to play their own game. Pasted in a messenger or on social media the link shows a picture of the final position.</p>
            <h2>The whole game is in the link</h2>
            <p>We did not want a database of finished games or links that expire. So the link contains the game itself: one byte for the variant and result, then two bytes per move (the from square, the to square and a promotion piece packed into 15 bits), written in URL-safe base64. A typical 80 move game is about 215 characters. The server validates the link by replaying it, so a corrupt or invented link is refused rather than crashing anything.</p>
            <h2>How the preview image is made</h2>
            <p>Chat apps need a normal PNG, not a page. The game server draws one itself for each link: 64 squares, the pieces from sprites made once from our piece artwork, and a coloured frame for the winner. It writes the PNG with Node&apos;s built-in zlib, with no image library, so the locked-down container needs no extra packages and one image takes about 25 ms. Results are cached and each address can only ask for 60 images a minute.</p>
            <p>When a link is opened, the server adds the matching title and preview tags to the page, so the preview works even though the replay itself runs in your browser.</p>
            <h2>What it does not do</h2>
            <p>Share pages are marked noindex because they are made by users and would add thousands of thin pages to the site. The result in a link is stated by the link itself, so a person could hand-craft a link that claims a different winner; for that reason these links are for sharing, not for ratings, which come from the server.</p>
        </BlogPost>
    );
}
