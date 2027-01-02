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

const QA: [string, string][] = [
    ["Is Dice Chess free?", "Yes. Dice Chess is free to play, with no ads, no sign-up and nothing to install. It runs in your browser on phones, tablets and computers."],
    ["Do I need an account to play online?", "No. Press Invite a friend online, copy the link and send it. Your friend opens it and joins immediately. Nothing about you is collected."],
    ["How do I invite someone?", "Press Invite a friend online on the home page. You get a link ending in ?room= followed by a six character code. Anyone who opens it takes the open black seat. You can also give them the code and they can type it into the Game code box."],
    ["How do the dice work?", "You roll three dice each turn. Each die independently shows one of the piece types you still have on the board. You may move one piece whose type shows on at least one die. See the rules page for the odds."],
    ["Why can I not move any piece?", "Either none of your pieces match the dice, or the matching pieces have no legal move. For example, a rook behind its own pawns, or a pinned piece (when your king is not in check). Press Skip Turn, which appears when there is truly nothing legal."],
    ["Is there castling, en passant or promotion?", "Castling is allowed in Dice Chess when a king die shows: the king and that rook must not have moved, the squares between them must be empty, and the king cannot start in check, cross an attacked square or land on one. En passant is not used. Promotion is: a pawn that reaches the last rank becomes a queen, rook, bishop or knight of your choice."],
    ["How do you win?", "By capturing the enemy king. There is no checkmate announcement. A king can only be captured when its owner was attacked and did not escape. If your king is in check you may make any move the dice allow, so you get a chance to run."],
    ["What happens if I lose my connection or refresh?", "Your seat is held for you. Open the same link in the same browser and you are back in the game with the same colour. Your opponent sees that you are offline until you return. Empty games are deleted two hours after both players have left."],
    ["Can someone cheat by changing the dice?", "No. In online games the server rolls the dice and checks every move against the rules. The browser only sends requests like roll or move, so it cannot change a roll or make an illegal move."],
    ["What is a rematch?", "After a game ends, both players can accept a rematch. The board resets and the colours swap so the other player moves first."],
    ["How many players can join a game?", "Two. A third person who opens a full game link sees a message that the game already has two players."],
    ["Can I play on one screen with a friend?", "Yes. If you do not create an online game, both players use the same board and take turns. The Reset Board button starts a fresh game."],
    ["Does it work on a phone?", "Yes. The layout adapts to small screens, and the invite link opens straight into the game."],
    ["What does the site store about me?", "Nothing personal. The page remembers your seat for the current game in your browser so you can rejoin. The site also uses Cloudflare Web Analytics and Google Analytics to count visits and games. See the privacy page for the full list."],
];
const qa = (i: number) => <details key={i}><summary>{QA[i][0]}</summary><p>{QA[i][1]}</p></details>;
const faqLd = { '@type': 'FAQPage', mainEntity: QA.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess FAQ"
            intro="Quick answers about the rules, online play, disconnections and privacy."
            related={["/how-to-play","/rules","/about"]} ldExtra={[faqLd]}>

            <h2>Playing and rules</h2>
            {qa(0)}
            {qa(1)}
            {qa(2)}
            {qa(3)}
            {qa(4)}
            {qa(5)}
            {qa(6)}

            <h2>Online play</h2>
            {qa(7)}
            {qa(8)}
            {qa(9)}
            {qa(10)}
            {qa(11)}
            {qa(12)}

            <h2>Privacy</h2>
            {qa(13)}
            <p>More detail: <Link href="/rules">rules</Link>, <Link href="/how-to-play">how to play</Link>, <Link href="/privacy">privacy</Link>.</p>
        </ArticlePage>
    );
}
