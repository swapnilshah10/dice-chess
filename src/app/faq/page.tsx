import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/faq')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess FAQ"
            intro="Quick answers about the rules, online play, disconnections and privacy."
            related={["/how-to-play","/rules","/about"]}>

            <h2>Playing and rules</h2>
            <details><summary>Is Dice Chess free?</summary><p>Yes. Dice Chess is free to play, with no ads, no sign-up and nothing to install. It runs in your browser on phones, tablets and computers.</p></details>
            <details><summary>Do I need an account to play online?</summary><p>No. Press Invite a friend, copy the link and send it. Your friend opens it and joins immediately. Nothing about you is collected.</p></details>
            <details><summary>How do I invite someone?</summary><p>Press Invite a friend on the home page. You get a link ending in ?room= followed by a six character code. Anyone who opens it takes the open black seat. You can also give them the code and they can type it into the Game code box.</p></details>
            <details><summary>How do the dice work?</summary><p>You roll three dice each turn. Each die independently shows one of the piece types you still have on the board. You may move one piece whose type shows on at least one die. See the rules page for the odds.</p></details>
            <details><summary>Why can I not move any piece?</summary><p>Either none of your pieces match the dice, or the matching pieces have no legal move. For example, a rook behind its own pawns, a pinned piece, or any move that would leave your king attacked. Press Skip Turn, which appears when there is truly nothing legal.</p></details>
            <details><summary>Is there castling, en passant or promotion?</summary><p>No. Pieces move as in standard chess except for those three special rules. A pawn that reaches the last rank stays a pawn and cannot move again.</p></details>
            <details><summary>How do you win?</summary><p>By capturing the enemy king. There is no checkmate announcement. You can never make a move that leaves your own king attacked, so a king can only be captured when its owner was attacked and the dice gave no legal escape.</p></details>

            <h2>Online play</h2>
            <details><summary>What happens if I lose my connection or refresh?</summary><p>Your seat is held for you. Open the same link in the same browser and you are back in the game with the same colour. Your opponent sees that you are offline until you return. Empty games are deleted two hours after both players have left.</p></details>
            <details><summary>Can someone cheat by changing the dice?</summary><p>No. In online games the server rolls the dice and checks every move against the rules. The browser only sends requests like roll or move, so it cannot change a roll or make an illegal move.</p></details>
            <details><summary>What is a rematch?</summary><p>After a game ends, both players can accept a rematch. The board resets and the colours swap so the other player moves first.</p></details>
            <details><summary>How many players can join a game?</summary><p>Two. A third person who opens a full game link sees a message that the game already has two players.</p></details>
            <details><summary>Can I play on one screen with a friend?</summary><p>Yes. If you do not create an online game, both players use the same board and take turns. The Reset Board button starts a fresh game.</p></details>
            <details><summary>Does it work on a phone?</summary><p>Yes. The layout adapts to small screens, and the invite link opens straight into the game.</p></details>

            <h2>Privacy</h2>
            <details><summary>What does the site store about me?</summary><p>Nothing personal. The page remembers your seat for the current game in your browser so you can rejoin. See the privacy page for the full list.</p></details>
            <p>More detail: <Link href="/rules">rules</Link>, <Link href="/how-to-play">how to play</Link>, <Link href="/privacy">privacy</Link>.</p>
        </ArticlePage>
    );
}
