import type { Metadata } from 'next';
import Link from 'next/link';
import { Game } from '@/components/Game';
import { JsonLd } from '@/components/JsonLd';
import { SiteFooter, SiteNav } from '@/components/SiteShell';
import { SITE_NAME, SITE_URL, UPDATED, canonical } from '@/lib/site';

const title = 'Dice Chess: Play Chess With Dice Online Free';
const description = 'Roll three dice, move the piece that comes up and capture the king. Dice Chess is a free chess variant: play a friend online with one invite link, no sign-up.';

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
            <h1 className="sr-only">Dice Chess: play chess with dice online</h1>
            <Game />
            <section className="bg-[#312e2b] text-[#c3c0bb] font-sans px-4 pb-10" aria-labelledby="about-game">
                <div className="max-w-3xl mx-auto dc-prose">
                    <h2 id="about-game">What is Dice Chess?</h2>
                    <p>Dice Chess is chess where <b>the dice choose your piece</b>. Each turn you roll three dice, and you may move any piece whose type shows up. Pieces move as in normal chess, you can never leave your own king attacked, and you win by <b>capturing the enemy king</b>. One roll can hand you a winning attack or leave you with no move at all, so every game is different.</p>
                    <h3>Play with a friend, free</h3>
                    <p>Press <i>Invite a friend</i>, send the link, and your friend joins as black. No account, no download. If anyone disconnects they can rejoin from the same link. Prefer one screen? Just play the board above.</p>
                    <h3>Learn the game</h3>
                    <ul>
                        <li><Link href="/how-to-play">How to play</Link>: your first game in two minutes</li>
                        <li><Link href="/rules">Rules</Link>: dice, moves, king safety and winning, with the odds</li>
                        <li><Link href="/strategy">Strategy</Link>: nine tips that follow from the dice odds</li>
                        <li><Link href="/faq">FAQ</Link>: online play, disconnects, privacy</li>
                    </ul>
                    <SiteFooter />
                </div>
            </section>
        </>
    );
}
