import type { Metadata } from 'next';
import Link from 'next/link';
import { HomeScreen } from '@/components/Home';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteShell';
import { ORG, SITE_NAME, SITE_URL, UPDATED, canonical } from '@/lib/site';
import { HREFLANG } from '@/lib/lang';

const title = 'Dice Chess Online: Play Free vs Stockfish or a Friend';
const description = 'Play Dice Chess online free in your browser: roll three dice, move the piece they name, capture the king. Play Stockfish or a friend. No sign-up.';

export const metadata: Metadata = {
    title: { absolute: title },
    description,
    alternates: { canonical: canonical('/'), languages: HREFLANG },
    openGraph: { type: 'website', title, description, url: SITE_URL, siteName: SITE_NAME, locale: 'en_US', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
};

const ld = {
    '@context': 'https://schema.org',
    '@graph': [
        { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: 'en' },
        {
            '@type': 'WebApplication', '@id': `${SITE_URL}/#app`, name: SITE_NAME, url: SITE_URL,
            description, applicationCategory: 'GameApplication', genre: 'Board game', operatingSystem: 'Any (web browser)',
            browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, inLanguage: 'en',
            image: `${SITE_URL}/opengraph-image`, screenshot: `${SITE_URL}/opengraph-image`, numberOfPlayers: { '@type': 'QuantitativeValue', value: 2 }, dateModified: UPDATED,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            publisher: { '@id': ORG['@id'] },
        },
        ORG,
    ],
};

export default function Home() {
    return (
        <>
            <JsonLd data={ld} />
            <HomeScreen nav={<SiteNav />} title={<h1 id="about-game" className="text-lg leading-snug sm:text-3xl font-bold text-white">Dice Chess: play Stockfish, or a friend, where the dice decide your piece</h1>}>
            <section className="bg-[#312e2b] text-[#c3c0bb] font-sans px-4 pb-12" aria-labelledby="about-game">
                <div className="max-w-5xl mx-auto dc-prose">
                    <p className="lead max-w-3xl">Roll three dice, move a piece that matches, and capture the enemy king. Play the <b>Stockfish</b> computer on Easy, Normal or Hard, warm up on Beginner, or send one link to a friend. Free, no account.</p>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
                        <div className="dc-card"><b>1. Roll</b><p className="!mt-1 text-sm">Three dice show which piece types you may move this turn. Each player gets 3 rerolls per game.</p></div>
                        <div className="dc-card"><b>2. Move</b><p className="!mt-1 text-sm">Pick a matching piece. It moves exactly like in chess.</p></div>
                        <div className="dc-card"><b>3. Protect your king</b><p className="!mt-1 text-sm">A king in check can still be left there, and you cannot always roll the answer.</p></div>
                        <div className="dc-card"><b>4. Capture the king</b><p className="!mt-1 text-sm">The first king captured ends the game.</p></div>
                    </div>
                    <div className="flex flex-wrap gap-3 mt-6">
                        <a href="#play-computer" className="dc-btn">Play vs Stockfish</a>
                        <Link href="/dice-chess-vs-stockfish" className="dc-btn dc-btn-ghost">About the Stockfish bot</Link><Link href="/how-to-play" className="dc-btn dc-btn-ghost">How to play</Link>
                    </div>

                    <h2 className="!mt-12">Why play Dice Chess?</h2>
                    <ul className="list-disc pl-5 space-y-2 max-w-3xl">
                        <li><b>Play Stockfish.</b> Start on Beginner, then choose Easy, Normal or Hard and face the chess engine in Dice Chess or in normal chess, with no account.</li>
                        <li><b>Every roll is a puzzle.</b> You rarely get the piece you want, so you plan around what the three dice can give you, not just what the board offers.</li>
                        <li><b>Same chess moves, new odds.</b> Pieces move exactly as in chess. Pawns, knights and kings show up most, and the dice odds change as pieces leave the board.</li>
                        <li><b>Play in seconds.</b> No account, no download. Start a game, send one invite link and your friend joins from any browser, on phone or desktop.</li>
                        <li><b>Fair for beginners.</b> Luck narrows the gap between a new player and a strong one, but good players still win more often over a few games.</li>
                    </ul>

                    <h2 className="!mt-12">Quick answers</h2>
                    <dl className="max-w-3xl space-y-3">
                        <div><dt className="text-white font-bold">Can I play Dice Chess against Stockfish?</dt><dd>Yes. Press Easy, Normal or Hard under Play vs Stockfish (Beginner is a simpler bot for a first game). The engine picks its best move among the ones your dice rolls allow. See <Link href="/dice-chess-vs-stockfish">playing Dice Chess vs Stockfish</Link>.</dd></div>
                        <div><dt className="text-white font-bold">Is Dice Chess free?</dt><dd>Yes. It is free, with no sign-up, no ads and no download.</dd></div>
                        <div><dt className="text-white font-bold">How do I play Dice Chess online with a friend?</dt><dd>Create a game, copy the invite link and send it. When your friend opens it, the game starts. See <Link href="/play-online-with-friends">playing online with friends</Link>.</dd></div>
                        <div><dt className="text-white font-bold">How is it different from normal chess?</dt><dd>Three dice decide which piece types you may move, and the game ends when a king is captured. Read the full <Link href="/dice-chess-vs-chess">Dice Chess vs chess</Link> comparison.</dd></div>
                        <div><dt className="text-white font-bold">Is check enforced in Normal chess?</dt><dd>No. You may ignore a check, step your king into an attacked square or move a pinned piece, and there is no checkmate: the game ends when a king is captured. Stalemate, insufficient material and the fifty-move rule are draws; repetition is not. Castling is blocked while your king is attacked or would cross or land on an attacked square. Stockfish only plays moves that keep its own king safe, unless the engine is unavailable and a simple fallback bot plays.</dd></div>
                        <div><dt className="text-white font-bold">What if my roll gives me no legal move?</dt><dd>You can spend one of your 3 rerolls per game to roll again before you move. If no roll gives you a legal move, you skip and the turn passes. It cannot happen on your first turn, because that roll always includes a pawn. See the <Link href="/opening-rolls">opening rolls odds</Link>.</dd></div>
                    </dl>

                    <h2 className="!mt-12">Learn the game</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                        {[
                            ['/dice-chess-vs-stockfish', 'Play vs Stockfish', 'Beginner, Easy, Normal and Hard, free.'],
                            ['/dice-chess-bot', 'How the bot works', 'Stockfish picks among the moves your dice allow.'],
                            ['/rules', 'Rules', 'Dice, moves, king safety and winning, with the odds.'],
                            ['/strategy', 'Strategy', 'Nine tips that follow from the dice odds.'],
                            ['/opening-rolls', 'Opening rolls', 'Your first roll always includes a pawn. What to play with it.'],
                            ['/pieces', 'The six pieces', 'How each piece moves and how it behaves when the dice choose.'],
                            ['/odds-calculator', 'Odds calculator', 'Your chance of rolling the piece you need.'],
                            ['/play-online-with-friends', 'Play with friends', 'Invite links, rejoining and troubleshooting.'],
                            ['/dice-chess-variants', 'Variants compared', 'One die, two dice or three: how they differ.'],
                            ['/dice-chess-simulation', 'Simulation data', '3,000 random games: skips, captures and length.'],
                        ].map(([href, name, text]) => (
                            <Link key={href} href={href} prefetch={false} className="dc-card"><b className="text-white">{name}</b><span className="block text-sm text-[#b5b2ad] mt-1">{text}</span></Link>
                        ))}
                    </div>
                    <SiteFooter />
                </div>
            </section>
            </HomeScreen>
        </>
    );
}
