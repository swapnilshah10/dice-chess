import type { Metadata } from 'next';
import Link from 'next/link';
import { Game } from '@/components/Game';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteShell';
import { SITE_NAME, SITE_URL, UPDATED, canonical } from '@/lib/site';

const title = 'Dice Chess: Roll the Dice, Capture the King (Play Free)';
const description = 'Chess where the dice pick your piece. Play Dice Chess free: one invite link, no sign-up, no download. Roll, move, capture the king. Can you beat the dice?';

export const metadata: Metadata = {
    title: { absolute: title },
    description,
    alternates: { canonical: canonical('/') },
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
        },
    ],
};

export default function Home() {
    return (
        <>
            <JsonLd data={ld} />
            <SiteNav />
            <h1 className="sr-only">Dice Chess: play chess with dice online</h1>
            <Game />
            <section className="bg-[#312e2b] text-[#c3c0bb] font-sans px-4 pb-12" aria-labelledby="about-game">
                <div className="max-w-5xl mx-auto dc-prose">
                    <h2 id="about-game" className="!text-3xl !mt-6">Chess, but the dice decide your piece</h2>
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

                    <h2 className="!mt-12">Learn the game</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                        {[
                            ['/rules', 'Rules', 'Dice, moves, king safety and winning, with the odds.'],
                            ['/strategy', 'Strategy', 'Nine tips that follow from the dice odds.'],
                            ['/opening-rolls', 'Opening rolls', 'Why 29.6% of first rolls leave you stuck, and what to play.'],
                            ['/pieces', 'The six pieces', 'How each piece behaves when the dice choose.'],
                            ['/odds-calculator', 'Odds calculator', 'Your chance of rolling the piece you need.'],
                            ['/play-online-with-friends', 'Play with friends', 'Invite links, rejoining and troubleshooting.'],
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
