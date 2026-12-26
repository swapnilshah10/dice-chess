import Link from 'next/link';
import type { ReactNode } from 'react';
import { JsonLd } from './JsonLd';
import { AUTHOR, ORG, ORG_REF, PAGES, type PageInfo, SITE_NAME, SITE_URL, UPDATED, canonical, pageDates } from '@/lib/site';

// Header dropdowns. The links stay in the HTML (hidden by CSS), so crawlers still see them.
const MENUS: [string, [string, string][]][] = [
    ['Play', [['/', 'New game'], ['/dice-chess-vs-stockfish', 'vs Stockfish'], ['/daily', 'Daily challenge'], ['/play-online-with-friends', 'With friends'], ['/leaderboard', 'Leaderboard']]],
    ['Learn', [['/how-to-play', 'How to play'], ['/rules', 'Rules'], ['/strategy', 'Strategy'], ['/pieces', 'Pieces'], ['/faq', 'FAQ']]],
    ['Tools', [['/odds-calculator', 'Odds calculator'], ['/opening-rolls', 'Opening rolls'], ['/glossary', 'Glossary'], ['/about', 'About']]],
];

export function SiteNav() {
    return (
        <>
            <a href="#main" className="dc-skip">Skip to content</a>
            <header className="dc-header">
                <div className="max-w-5xl mx-auto px-4 flex items-center gap-2 min-h-[56px]">
                    <Link href="/" className="order-first font-black text-xl text-white tracking-tight mr-auto md:mr-4 min-h-[44px] inline-flex items-center" aria-label="DiceChess home">
                        <span className="text-[#81b64c]">Dice</span>Chess
                    </Link>
                    <nav aria-label="Main" className="hidden md:flex items-center gap-1 text-sm mr-auto">
                        {MENUS.map(([name, items]) => (
                            <div key={name} className="dc-drop">
                                <button type="button" className="dc-navlink gap-1 font-bold">{name} <span aria-hidden className="text-[10px]">▼</span></button>
                                <div className="dc-drop-menu">
                                    {items.map(([href, label]) => <Link key={href} href={href} prefetch={false} className="dc-navlink">{label}</Link>)}
                                </div>
                            </div>
                        ))}
                    </nav>
                    <Link href="/" className="dc-btn text-sm !min-h-[40px]">Play</Link>
                    <details className="md:hidden relative">
                        <summary className="list-none dc-navlink !px-3" aria-label="Open menu">Menu</summary>
                        <nav aria-label="Mobile" className="absolute right-0 mt-2 w-60 max-h-[75dvh] overflow-y-auto bg-[#262421] border border-[#403d39] rounded-lg p-2 shadow-xl flex flex-col">
                            {MENUS.map(([name, items]) => (
                                <div key={name} className="flex flex-col">
                                    <p className="px-2.5 pt-2 text-xs font-bold uppercase tracking-wider text-[#989693]">{name}</p>
                                    {items.map(([href, label]) => <Link key={href} href={href} prefetch={false} className="dc-navlink">{label}</Link>)}
                                </div>
                            ))}
                        </nav>
                    </details>
                </div>
            </header>
        </>
    );
}

export function SiteFooter() {
    const groups: PageInfo['group'][] = ['Play', 'Learn', 'Pieces', 'Numbers', 'Blog', 'Site'];
    return (
        <footer className="mt-12 pt-6 border-t border-[#3d3b39] text-sm text-[#989693]">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {groups.map(g => (
                    <div key={g}>
                        <p className="font-bold text-[#c3c0bb] mb-2">{g === 'Site' ? 'Dice Chess' : g}</p>
                        <ul className="space-y-1.5">
                            {g === 'Site' && <li><Link href="/" className="hover:text-white inline-block py-1">Play now</Link></li>}
                            {PAGES.filter(p => p.group === g && (g === 'Pieces' || !p.parent)).map(p => <li key={p.path}><Link href={p.path} prefetch={false} className="hover:text-white inline-block py-1">{p.nav}</Link></li>)}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="mt-6">
                <p className="font-bold text-[#c3c0bb] mb-2">More from the maker</p>
                <ul className="flex flex-wrap gap-x-5 gap-y-1">
                    <li><a href="https://atomreaction.in/" className="hover:text-white inline-block py-1">Atom Reaction (multiplayer)</a></li>
                    <li><a href="https://ultimatetictactoe.silentkillerop.me" className="hover:text-white inline-block py-1">Ultimate Tic-Tac-Toe</a></li>
                    <li><a href="https://personal.silentkillerop.me" className="hover:text-white inline-block py-1">Swapnil Shah, developer</a></li>
                    <li><a href="https://github.com/swapnilshah10/dice-chess" className="hover:text-white inline-block py-1">Source on GitHub</a></li>
                    <li><a href="https://www.youtube.com/@DiceChessGame" rel="me noopener" target="_blank" className="hover:text-white inline-block py-1">Watch on YouTube</a></li>
                </ul>
            </div>
            <p className="mt-6 flex flex-wrap gap-x-4"><Link href="/ru" hrefLang="ru" lang="ru" className="hover:text-white inline-block py-1">Русский</Link><Link href="/pt" hrefLang="pt" lang="pt" className="hover:text-white inline-block py-1">Português</Link></p>
            <p className="mt-2">© {new Date(UPDATED).getFullYear()} {SITE_NAME}. Free to play, no account needed.</p>
        </footer>
    );
}

/** Article page: header/nav, breadcrumb, JSON-LD (Article + BreadcrumbList), body, CTA, footer. */
export function ArticlePage({ path, title, h1, intro, children, related, ldExtra }: {
    path: string; title: string; h1: string; intro: string; children: ReactNode; related?: string[]; ldExtra?: object[];
}) {
    const url = canonical(path);
    const page = PAGES.find(p => p.path === path)!;
    const dates = pageDates(path);
    const parent = page.parent ? PAGES.find(p => p.path === page.parent) : undefined;
    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': page.schemaType ?? 'Article', ...(page.schemaType ? { name: title } : { headline: title }), description: page.description, url, mainEntityOfPage: url,
                inLanguage: 'en', dateModified: dates.modified, datePublished: dates.published,
                author: page.schemaType ? ORG_REF : AUTHOR, publisher: ORG_REF,
                image: `${SITE_URL}/opengraph-image`,
            },
            ORG,
            ...(ldExtra ?? []),
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Dice Chess', item: SITE_URL },
                    ...(parent ? [{ '@type': 'ListItem', position: 2, name: parent.nav, item: canonical(parent.path) }] : []),
                    { '@type': 'ListItem', position: parent ? 3 : 2, name: page.nav, item: url },
                ],
            },
        ],
    };
    const relatedPages = PAGES.filter(p => related?.includes(p.path));
    return (
        <div className="min-h-screen bg-[#312e2b] text-[#c3c0bb] font-sans">
            <JsonLd data={ld} />
            <SiteNav />
            <div className="max-w-3xl mx-auto px-4 pb-6">
                <nav aria-label="Breadcrumb" className="mt-6 text-sm text-[#a9a6a1]">
                    <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> {parent && <><Link href={parent.path} className="hover:text-white">{parent.nav}</Link> <span aria-hidden>›</span> </>}<span>{page.nav}</span>
                </nav>
                <main id="main" className="dc-prose mt-3">
                    {page.parent === '/pieces' && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/pieces/w-${page.path.split('/').pop()}.svg`} alt="" aria-hidden="true" width={64} height={64} className="mb-2" />
                    )}
                    <h1>{h1}</h1>
                    <p className="lead">{intro}</p>
                    {children}
                    <div className="dc-cta">
                        <p><b>Ready to roll?</b> Start a game against a friend. No sign-up, just share the link.</p>
                        <div className="flex flex-wrap gap-3"><Link href="/#play-computer" className="dc-btn">Play vs Stockfish</Link><Link href="/" className="dc-btn dc-btn-ghost">Play a friend</Link></div>
                    </div>
                    {relatedPages.length > 0 && (
                        <section aria-labelledby="related">
                            <h2 id="related">Keep reading</h2>
                            <div className="grid sm:grid-cols-2 gap-3 mt-3">{relatedPages.map(p => <Link key={p.path} href={p.path} className="dc-card"><b>{p.nav}</b><span className="block text-sm text-[#b5b2ad] mt-1">{p.description}</span></Link>)}</div>
                        </section>
                    )}
                    <p className="updated">By <a href="https://personal.silentkillerop.me" rel="author">Swapnil Shah</a>, creator of Dice Chess. Published {dates.published}. Last updated {dates.modified}.</p>
                </main>
                <SiteFooter />
            </div>
        </div>
    );
}
