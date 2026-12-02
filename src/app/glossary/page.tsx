import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/glossary')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess glossary"
            intro="Short definitions of the words you will see in the game and in our guides."
            related={["/rules","/how-to-play","/faq"]}>

            <dl>
                <dt><b>Block</b></dt><dd>Putting a piece between an attacker and your king so the attack stops. Not possible against a knight.</dd>
                <dt><b>Capture</b></dt><dd>Moving onto a square held by an enemy piece, removing it from the board.</dd>
                <dt><b>Check</b></dt><dd>When a king is attacked. In Dice Chess you can never make a move that leaves your own king in check.</dd>
                <dt><b>Die face</b></dt><dd>The piece type shown on one of the three dice. See also <i>pool</i>.</dd>
                <dt><b>Fork</b></dt><dd>One piece attacking two targets at once, often a knight attacking two valuable pieces.</dd>
                <dt><b>Forced move</b></dt><dd>When the only matching piece with a legal move is a specific one, you must move it. Skipping is only allowed when you have no legal move at all.</dd>
                <dt><b>Game code (room)</b></dt><dd>The six-character code at the end of an invite link. It identifies one online game.</dd>
                <dt><b>Invite link</b></dt><dd>The web address you send to a friend so they can join your game as black.</dd>
                <dt><b>King capture</b></dt><dd>The way the game is won. There is no separate checkmate announcement.</dd>
                <dt><b>Legal move</b></dt><dd>A move that follows the piece's movement and does not leave your own king attacked.</dd>
                <dt><b>Matching piece</b></dt><dd>A piece of yours whose type appears on at least one die. Only matching pieces can move.</dd>
                <dt><b>Pin</b></dt><dd>When a piece cannot move because doing so would expose its own king to attack.</dd>
                <dt><b>Pool</b></dt><dd>The set of piece types you still own. Each die picks from your pool, so losing a type removes its face from your dice.</dd>
                <dt><b>Rematch</b></dt><dd>A new game between the same two players after one ends, with colours swapped.</dd>
                <dt><b>Roll</b></dt><dd>Rolling the three dice at the start of your turn.</dd>
                <dt><b>Seat</b></dt><dd>Your place in an online game, white or black. Your browser remembers it so you can rejoin.</dd>
                <dt><b>Skip turn</b></dt><dd>Passing the turn when none of your matching pieces has a legal move.</dd>
                <dt><b>Stuck</b></dt><dd>A piece with no legal move, such as a rook behind its own pawns.</dd>
                <dt><b>Tempo</b></dt><dd>A turn of progress. A skipped turn loses a tempo.</dd>
                <dt><b>Type</b></dt><dd>The kind of piece: pawn, knight, bishop, rook, queen or king. Dice show types, not individual pieces.</dd>
            </dl>
            <p>New to the game? Start with <Link href="/how-to-play">how to play</Link> and the <Link href="/rules">rules</Link>.</p>
        </ArticlePage>
    );
}
