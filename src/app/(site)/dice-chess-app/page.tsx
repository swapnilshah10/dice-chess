import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-app')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess app: no download needed"
            intro="There is no Dice Chess app to download, and you do not need one. The game runs in your browser on any phone, tablet or computer, and you can pin it to your home screen like an app."
            related={["/how-to-play", "/play-online-with-friends", "/dice-chess-unblocked"]}>

            <h2>Why there is no app</h2>
            <p>An app store listing would add an account, an install and updates, and a download that has to be approved before it appears. A web page loads instantly and is always the latest version. Online games also work between different devices, for example an iPhone playing a Windows laptop, because both open the same page.</p>

            <h2>Add it to your home screen</h2>
            <ul>
                <li><b>iPhone or iPad (Safari):</b> tap Share, then <i>Add to Home Screen</i>.</li>
                <li><b>Android (Chrome):</b> open the menu, then <i>Add to Home screen</i> or <i>Install app</i> if shown.</li>
                <li><b>Computer (Chrome or Edge):</b> open the browser menu, choose <i>Save and share</i> (or <i>More tools</i>), then <i>Create shortcut</i>.</li>
            </ul>
            <p>This creates a shortcut to <b>dicechess.silentkillerop.me</b>. Menus differ a little between browser versions.</p>

            <h2>What you get</h2>
            <ul>
                <li>Two-player games on one screen or online with an invite link.</li>
                <li>Normal chess (check is not enforced, capture the king to win) and the Dice Chess variant, with optional time controls.</li>
                <li>Takeback requests and a move list you can step through.</li>
                <li>No account and no ads.</li>
            </ul>

            <h2>App or browser: what changes</h2>
            <table>
                <thead><tr><th></th><th>Store app</th><th>Dice Chess in the browser</th></tr></thead>
                <tbody>
                    <tr><td>Install</td><td>Download, permissions, storage</td><td>None. Optional home-screen shortcut</td></tr>
                    <tr><td>Updates</td><td>Wait for the store, update by hand</td><td>Always the latest version on load</td></tr>
                    <tr><td>Account</td><td>Often required</td><td>Never. Your seat is a token in your browser</td></tr>
                    <tr><td>Cross-device games</td><td>Depends on the app</td><td>Any phone, tablet or computer can join the same invite link</td></tr>
                    <tr><td>Needs internet</td><td>Usually</td><td>Yes: online games and the Stockfish bot run on the game server</td></tr>
                </tbody>
            </table>

            <h2>Playing on a phone</h2>
            <ul>
                <li>The Roll button and dice sit in a bar fixed at the bottom of the screen, so you never scroll to roll.</li>
                <li>Roll, then pick one of the highlighted pieces and its destination. Only pieces matching a die can move.</li>
                <li>Use the move list to step back through the game and the takeback button to ask for an undo (up to five requests per player in an online game).</li>
                <li>If the connection drops, reopen the same invite link in the same browser. Your seat is kept.</li>
            </ul>

            <h2>Playing against the computer</h2>
            <p>No friend online? Press <b>Beginner</b>, <b>Easy</b>, <b>Normal</b> or <b>Hard</b> under <i>Play vs Stockfish</i> on the home page. The engine moves only among the choices your dice leave it, so it plays fast. Details are on the <Link href="/dice-chess-vs-stockfish">Stockfish page</Link>.</p>

            <h2>Common questions</h2>
            <dl>
                <dt><b>Is there an iPhone or Android app in a store?</b></dt>
                <dd>No. The web page is the only version, so any app listing with this name is not from this site.</dd>
                <dt><b>Does it work offline?</b></dt>
                <dd>No. The dice are rolled and moves checked on the server, which keeps games fair, so you need a connection.</dd>
                <dt><b>Does it cost anything?</b></dt>
                <dd>No. There are no purchases, ads or sign-ups.</dd>
            </dl>
            <p>Not sure how the dice work? Read <Link href="/how-to-play">how to play</Link>.</p>

        </ArticlePage>
    );
}
