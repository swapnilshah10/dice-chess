import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/play-online-with-friends')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Play Dice Chess online with friends"
            intro="Everything about online games: creating one, inviting a friend, coming back after a disconnect, and fixing the problems people run into."
            related={["/how-to-play","/faq","/privacy"]}>

            <h2>Start a game in four steps</h2>
            <ol>
                <li>Open the <Link href="/">game page</Link> and press <i>Invite a friend online</i>. You are white and will move first.</li>
                <li>Copy the invite link and send it to your friend by any chat or messaging app.</li>
                <li>Your friend opens the link on any phone, tablet or computer. They sit down as black.</li>
                <li>When both players are connected, the white player rolls and the game begins.</li>
            </ol>
            <p>You can also tell your friend the six-character game code, and they can type it into the <i>Game code</i> box on the home page.</p>

            <h2>What the status messages mean</h2>
            <ul>
                <li><b>Waiting for opponent</b>: nobody has joined your game yet.</li>
                <li><b>Connected</b> or <b>Reconnecting</b>: the state of your own connection to the game server.</li>
                <li><b>Opponent not connected</b>: your friend left or lost connection. They can rejoin with the same link.</li>
                <li><b>Opponent is rolling or moving</b>: it is not your turn.</li>
            </ul>

            <h2>Troubleshooting</h2>
            <h3>The link says the game does not exist or has expired</h3>
            <p>Games are deleted about two hours after both players have left. A server restart does not end a game. Start a new game and share the new link.</p>
            <h3>The link says the game already has two players</h3>
            <p>A game holds two players. Ask the person who created it to start another one, or check that you are not opening the link twice in different browsers.</p>
            <h3>I refreshed and lost my seat</h3>
            <p>Your seat is saved in your browser. Reopen the same link in the <i>same browser</i> on the same device. If you clear site data or switch browsers, the seat is lost and a returning player cannot reclaim it.</p>
            <h3>It keeps saying Reconnecting</h3>
            <p>Check your internet. Some corporate or school networks block WebSocket connections, so try mobile data. If the game server is restarting, wait a minute: your game is saved and continues.</p>
            <h3>My opponent disappeared in the middle of the game</h3>
            <p>Their seat is held until the game is deleted. If they do not return, simply leave and start a new game.</p>

            <h2>Fair play</h2>
            <p>The game server rolls all the dice and checks every move, so neither player can change a roll or play an illegal move. Read the <Link href="/privacy">privacy page</Link> for what the server stores. For questions about the rules, see the <Link href="/faq">FAQ</Link>.</p>
        </ArticlePage>
    );
}
