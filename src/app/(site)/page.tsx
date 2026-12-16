import type { Metadata } from 'next';
import Link from 'next/link';
import { Game } from '@/components/Game';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteShell';
import { ORG, SITE_NAME, SITE_URL, UPDATED, canonical } from '@/lib/site';
import { HREFLANG } from '@/lib/lang';

const title = 'Dice Chess: Roll the Dice, Capture the King (Play Free)';
const description = 'Chess where the dice pick your piece. Play Dice Chess free: one invite link, no sign-up, no download. Roll, move, capture the king. Can you beat the dice?';

export const metadata: Metadata = {
    title: { absolute: title },
    description,
    alternates: { canonical: canonical('/'), languages: HREFLANG },
    openGraph: { type: 'website', title, description, url: SITE_URL, siteName: SITE_NAME },
    twitter: { card: 'summary_large_image', title, description },
};

const ld = {
    '@context': 'https://schema.org',
    '@graph': [
        { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: 'en' },
        {
            '@type': 'WebApplication', '@id': `${SITE_URL}/#app`, name: SITE_NAME, url: SITE_URL,
            description, applicationCategory: 'GameApplication', genre: 'Board game', operatingSystem: 'Any (web browser)',
            browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, inLanguage: 'en',
            numberOfPlayers: { '@type': 'QuantitativeValue', value: 2 }, dateModified: UPDATED,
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
            <SiteNav />
            <Game />
            <section className="bg-[#312e2b] text-[#c3c0bb] font-sans px-4 pb-12" aria-labelledby="about-game">
                <div className="max-w-5xl mx-auto dc-prose">
                    <h1 id="about-game" className="!text-3xl !mt-6">Dice Chess: chess where the dice decide your piece</h1>
                    <p className="lead max-w-3xl">Roll three dice, move a piece that matches, and capture the enemy king. Same board, same moves, a lot more surprise. Free, no account, and you can play a friend with one link.</p>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
                        <div className="dc-card"><b>1. Roll</b><p className="!mt-1 text-sm">Three dice show which piece types you may move this turn.</p></div>
                        <div className="dc-card"><b>2. Move</b><p className="!mt-1 text-sm">Pick a matching piece. It moves exactly like in chess.</p></div>
                        <div className="dc-card"><b>3. Protect your king</b><p className="!mt-1 text-sm">You can never leave your king attacked, and you cannot always roll the answer.</p></div>
                        <div className="dc-card"><b>4. Capture the king</b><p className="!mt-1 text-sm">The first king captured ends the game.</p></div>
                    </div>
                    <div className="flex flex-wrap gap-3 mt-6">
                        <a href="#main" className="dc-btn">Play now</a>
                        <Link href="/how-to-play" className="dc-btn dc-btn-ghost">How to play</Link>
                    </div>

                    <h2 className="!mt-12">Why play Dice Chess?</h2>
                    <ul className="list-disc pl-5 space-y-2 max-w-3xl">
                        <li><b>Every roll is a puzzle.</b> You rarely get the piece you want, so you plan around what the three dice can give you, not just what the board offers.</li>
                        <li><b>Same chess moves, new odds.</b> Pieces move exactly as in chess. Pawns, knights and kings show up most, and the dice odds change as pieces leave the board.</li>
                        <li><b>Play in seconds.</b> No account, no download. Start a game, send one invite link and your friend joins from any browser, on phone or desktop.</li>
                        <li><b>Fair for beginners.</b> Luck narrows the gap between a new player and a strong one, but good players still win more often over a few games.</li>
                    </ul>

                    <h2 className="!mt-12">Quick answers</h2>
                    <dl className="max-w-3xl space-y-3">
                        <div><dt className="text-white font-bold">Is Dice Chess free?</dt><dd>Yes. It is free, with no sign-up, no ads and no download.</dd></div>
                        <div><dt className="text-white font-bold">How do I play Dice Chess online with a friend?</dt><dd>Create a game, copy the invite link and send it. When your friend opens it, the game starts. See <Link href="/play-online-with-friends">playing online with friends</Link>.</dd></div>
                        <div><dt className="text-white font-bold">How is it different from normal chess?</dt><dd>Three dice decide which piece types you may move, and the game ends when a king is captured. Read the full <Link href="/dice-chess-vs-chess">Dice Chess vs chess</Link> comparison.</dd></div>
                        <div><dt className="text-white font-bold">What if my roll gives me no legal move?</dt><dd>Your turn is skipped. About 30% of first rolls do this. See the <Link href="/opening-rolls">opening rolls odds</Link>.</dd></div>
                    </dl>

                    <h2 className="!mt-12">Learn the game</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                        {[
                            ['/rules', 'Rules', 'Dice, moves, king safety and winning, with the odds.'],
                            ['/strategy', 'Strategy', 'Nine tips that follow from the dice odds.'],
                            ['/opening-rolls', 'Opening rolls', 'Why 29.6% of first rolls leave you stuck, and what to play.'],
                            ['/pieces', 'The six pieces', 'How each piece behaves when the dice choose.'],
                            ['/odds-calculator', 'Odds calculator', 'Your chance of rolling the piece you need.'],
                            ['/play-online-with-friends', 'Play with friends', 'Invite links, rejoining and troubleshooting.'],
                            ['/how-chess-pieces-move', 'How pieces move', 'A one-minute guide to every chess piece.'],
                            ['/dice-chess-variants', 'Variants compared', 'One die, two dice or three: how they differ.'],
                            ['/dice-chess-simulation', 'Simulation data', '3,000 random games: skips, captures and length.'],
                        ].map(([href, name, text]) => (
                            <Link key={href} href={href} prefetch={false} className="dc-card"><b className="text-white">{name}</b><span className="block text-sm text-[#b5b2ad] mt-1">{text}</span></Link>
                        ))}
                    </div>
                    <SiteFooter />
                </div>
            </section>
        </>
    );
}
