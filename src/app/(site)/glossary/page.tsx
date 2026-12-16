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

const TERMS: [string, string][] = [['Block', 'Putting a piece between an attacker and your king so the attack stops.'], ['Capture', 'Moving onto a square held by an enemy piece, removing it from the board.'], ['Check', 'When a king is attacked.'], ['Fork', 'One piece attacking two targets at once.'], ['Forced move', 'When the only matching piece with a legal move is a specific one, you must move it.'], ['King capture', 'The way the game is won.'], ['Legal move', 'A move that follows the piece movement and, unless your king is already in check, does not expose your own king.'], ['Matching piece', 'A piece of yours whose type appears on at least one die.'], ['Pin', 'When a piece cannot move because doing so would expose its own king to attack (does not apply while your king is in check).'], ['Pool', 'The set of piece types you still own.'], ['Skip turn', 'Passing the turn when none of your matching pieces has a legal move.'], ['Tempo', 'A turn of progress.']];

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess glossary"
            intro="Short definitions of the words you will see in the game and in our guides."
            related={["/rules","/how-to-play","/faq"]} ldExtra={[{ '@type': 'DefinedTermSet', name: 'Dice Chess glossary', url: canonical(info.path), hasDefinedTerm: TERMS.map(([n, d]) => ({ '@type': 'DefinedTerm', name: n, description: d, url: `${canonical(info.path)}#${n.toLowerCase().replace(/[^a-z]+/g, '-')}` })) }]}>

            <div>
                <section id="block"><h2>Block</h2><p>Putting a piece between an attacker and your king so the attack stops. Not possible against a knight.</p></section>
                <section id="capture"><h2>Capture</h2><p>Moving onto a square held by an enemy piece, removing it from the board.</p></section>
                <section id="check"><h2>Check</h2><p>When a king is attacked. In Dice Chess, when your king is in check you may make any move the dice allow, so you get a chance to run.</p></section>
                <section id="die-face"><h2>Die face</h2><p>The piece type shown on one of the three dice. See also <i>pool</i>.</p></section>
                <section id="fork"><h2>Fork</h2><p>One piece attacking two targets at once, often a knight attacking two valuable pieces.</p></section>
                <section id="forced-move"><h2>Forced move</h2><p>When the only matching piece with a legal move is a specific one, you must move it. Skipping is only allowed when you have no legal move at all.</p></section>
                <section id="game-code"><h2>Game code (room)</h2><p>The six-character code at the end of an invite link. It identifies one online game.</p></section>
                <section id="invite-link"><h2>Invite link</h2><p>The web address you send to a friend so they can join your game as black.</p></section>
                <section id="king-capture"><h2>King capture</h2><p>The way the game is won. There is no separate checkmate announcement.</p></section>
                <section id="legal-move"><h2>Legal move</h2><p>A move that follows the piece&apos;s movement and, unless your king is already in check, does not expose your own king.</p></section>
                <section id="matching-piece"><h2>Matching piece</h2><p>A piece of yours whose type appears on at least one die. Only matching pieces can move.</p></section>
                <section id="pin"><h2>Pin</h2><p>When a piece cannot move because doing so would expose its own king to attack (does not apply while your king is in check).</p></section>
                <section id="pool"><h2>Pool</h2><p>The set of piece types you still own. Each die picks from your pool, so losing a type removes its face from your dice.</p></section>
                <section id="rematch"><h2>Rematch</h2><p>A new game between the same two players after one ends, with colours swapped.</p></section>
                <section id="roll"><h2>Roll</h2><p>Rolling the three dice at the start of your turn.</p></section>
                <section id="seat"><h2>Seat</h2><p>Your place in an online game, white or black. Your browser remembers it so you can rejoin.</p></section>
                <section id="skip-turn"><h2>Skip turn</h2><p>Passing the turn when none of your matching pieces has a legal move.</p></section>
                <section id="stuck"><h2>Stuck</h2><p>A piece with no legal move, such as a rook behind its own pawns.</p></section>
                <section id="tempo"><h2>Tempo</h2><p>A turn of progress. A skipped turn loses a tempo.</p></section>
                <section id="type"><h2>Type</h2><p>The kind of piece: pawn, knight, bishop, rook, queen or king. Dice show types, not individual pieces.</p></section>
            </div>
            <p>New to the game? Start with <Link href="/how-to-play">how to play</Link> and the <Link href="/rules">rules</Link>.</p>
        </ArticlePage>
    );
}
