import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';
import { HREFLANG } from '@/lib/lang';

const info = PAGES.find(p => p.path === '/how-to-play')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path), languages: HREFLANG },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="How to play Dice Chess"
            intro="Roll three dice, move a piece that matches, and capture the enemy king. Here is everything you need to play your first game in about two minutes."
            related={["/rules","/strategy","/faq"]}>

            <h2>The idea in one minute</h2>
            <p>Dice Chess is chess with one twist: <b>you do not choose which piece to move. The dice do.</b> Every turn you roll three dice. Each die shows a chess piece, and you may only move a piece of a type that appeared. The goal is simple: <b>capture the enemy king</b>.</p>

            <h2>Step by step</h2>
            <ol>
                <li><b>Roll.</b> Press <i>Roll Dice</i>. Three dice appear, each showing one piece type (pawn, knight, bishop, rook, queen or king) in your colour.</li>
                <li><b>Pick a matching piece.</b> Click any of your pieces whose type is showing on at least one die. Pieces that do not match cannot be selected. Legal squares for the selected piece are marked with dots; captures are marked with a ring.</li>
                <li><b>Move.</b> Click a marked square. The piece moves exactly as it does in normal chess, and the turn passes to your opponent.</li>
                <li><b>No legal move?</b> If none of the matching pieces can move legally, the game tells you and you press <i>Skip Turn</i>.</li>
                <li><b>Win.</b> The moment a king is captured, the game ends and the capturing side wins.</li>
            </ol>

            <h2>A worked example</h2>
            <p>It is the start of the game and you roll <b>knight, pawn, pawn</b>. You may move either knight or any one pawn, but not a rook, bishop, queen or king. You play a knight to f3. Your opponent now rolls <b>queen, queen, bishop</b>. Their queen and bishops are blocked behind their pawns, so they have no legal move and must skip. This is the rhythm of the game: sometimes the dice hand you a perfect move, sometimes they take your plan away.</p>

            <h2>How the dice choose</h2>
            <p>Each die independently picks one of the <b>piece types you still own</b>, with equal chance for each type. It is the type that is chosen, not an individual piece, so your single queen shows up exactly as often as your eight pawns. When you lose your last knight, knights stop appearing on your dice. Details and odds are on the <Link href="/rules">rules page</Link>.</p>

            <h2>Playing with a friend online</h2>
            <ol>
                <li>On the <Link href="/">home page</Link> press <i>Invite a friend</i>. You play white.</li>
                <li>Copy the invite link and send it by message or chat.</li>
                <li>Your friend opens the link and joins as black. The game starts as soon as both of you are connected.</li>
                <li>If either of you refreshes the page or loses connection, opening the same link puts you back in your seat. After a game, both players can accept a rematch and the colours swap.</li>
            </ol>
            <p>You can also play on one screen with someone next to you: just use the board without creating an online game. No account or download is needed for either mode.</p>

            <h2>Tips for your first games</h2>
            <ul>
                <li>While your king is not in check, you cannot leave it attacked, so a piece standing between your king and an enemy rook, bishop or queen is <b>pinned</b> and cannot move. When your king is in check, any move the dice allow is legal, so you get a chance to run, but you cannot castle. See the <Link href="/rules">full rules</Link>.</li>
                <li>Do not worry about being skipped now and then. It happens to both sides.</li>
                <li>Read the <Link href="/strategy">strategy guide</Link> once you know the basics.</li>
            </ul>
        </ArticlePage>
    );
}
