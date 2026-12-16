import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-computer-faq')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

const QA: [string, string][] = [
    ['Is there a single player mode in Dice Chess?', 'Yes. Press Easy, Normal or Hard under "Play vs Stockfish" on the home page. You play White against the computer, with no account.'],
    ['Which engine is the Dice Chess bot?', 'Stockfish, the open-source chess engine. The server runs Stockfish 17.1 and asks it to choose among the moves your dice allow.'],
    ['Can I play the Dice Chess bot offline?', 'No. The engine runs on the game server, so you need a connection. Nothing needs to be downloaded or installed.'],
    ['Does the bot get the same dice rules as me?', 'Yes. The server rolls three dice for it from the piece types it still owns, and it can only move a piece whose type shows. The same server checks every move for both sides.'],
    ['Can the bot cheat or see my dice?', 'The bot has no special information. It sees the board, as you do, and its own roll. It cannot change a roll or make an illegal move, because the server rolls and validates.'],
    ['Why does the bot sometimes make a bad move?', 'Easy and Normal play a random legal move on purpose some of the time (30% and 8%), and their engine strength is limited. Stockfish also judges positions as normal chess, so it does not weigh how the dice will fall next turn.'],
    ['How long does the bot take to move?', 'Usually about half a second of thinking plus a short pause so you can follow the move. In our test games the engine averaged roughly 0.35 to 0.4 seconds per move on Easy and Normal.'],
    ['What happens if the engine is unavailable?', 'The bot falls back to a simple move: it takes the biggest capture if there is one, otherwise a random legal move. The game never freezes waiting for it.'],
    ['Can the bot castle, skip a turn or take back a move?', 'It castles when a king die allows it and the position is safe, skips when its dice give no legal move, and always accepts your takeback request. It also agrees to a rematch.'],
    ['Can I play the bot in normal chess?', 'Yes. Choose Normal chess in the game setup before pressing a level. The same three levels then play chess with castling, en passant and promotion. Check is not enforced: you may ignore a check, and the game ends when a king is captured.'],
    ['Do I need to sign in to save my game?', 'No account is needed. Your seat is saved in your browser, so reopening the same game link in the same browser resumes the game.'],
    ['Is it free?', 'Yes. There are no ads, no sign-up and no limit on games.'],
];
const faqLd = { '@type': 'FAQPage', mainEntity: QA.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess computer opponent: FAQ"
            intro="Answers about playing Dice Chess against the computer: single player, the Stockfish bot, levels, fairness and what to do when something looks wrong."
            related={["/dice-chess-vs-stockfish", "/dice-chess-single-player", "/faq"]} ldExtra={[faqLd]}>
            {QA.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            <p>More: <Link href="/dice-chess-vs-stockfish">play Dice Chess vs Stockfish</Link>, <Link href="/dice-chess-bot">how the bot picks its move</Link> and the general <Link href="/faq">game FAQ</Link>.</p>
        </ArticlePage>
    );
}
