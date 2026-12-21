import { BlogPost, blogMeta } from '@/components/BlogPost';

export const metadata = blogMeta('/blog/embed-dice-chess-widget');

export default function Page() {
    return (
        <BlogPost path="/blog/embed-dice-chess-widget" h1='The Dice Chess embed widget' intro='You can now put a playable Dice Chess board on your blog or site with a single iframe line.' related={['/embed-dice-chess', '/blog/share-dice-chess-games', '/dice-chess-vs-stockfish']}>
            <h2>What is new</h2>
            <p>The <a href="/embed-dice-chess">embed page</a> has a snippet you can paste anywhere: one iframe pointing at <code>/embed</code>. Visitors can play Stockfish or send an invite link, exactly like on the main site, without leaving your page.</p>
            <h2>How it is built</h2>
            <ul>
                <li><b>Same game, no chrome.</b> The embed route renders the same game component as the home page but with its own layout, so there is no navigation, footer or long article around the board.</li>
                <li><b>Framing is allowed on one path only.</b> Every other page sends a policy that lets only our own sites put it in a frame, which protects people from click-jacking. The <code>/embed</code> path alone sends a policy that allows any site to frame it.</li>
                <li><b>Nothing runs on your site.</b> The game and the database stay on our server. There is no script to include, no API key and no cookie.</li>
                <li><b>Not indexed.</b> The embed page is marked noindex so search engines list the main pages, not the widget.</li>
            </ul>
            <h2>Tips</h2>
            <p>Give the iframe at least 820 pixels of height on narrow screens, and set <code>loading=&quot;lazy&quot;</code> so it does not slow your page down. The widget carries a small link back to Dice Chess.</p>
        </BlogPost>
    );
}
