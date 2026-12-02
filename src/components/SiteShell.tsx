import Link from 'next/link';
import type { ReactNode } from 'react';
import { JsonLd } from './JsonLd';
import { PAGES, SITE_NAME, SITE_URL, UPDATED, canonical } from '@/lib/site';

export function SiteNav() {
    return (
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Link href="/" className="font-black text-lg text-white tracking-tight"><span className="text-[#81b64c]">Dice</span>Chess</Link>
            <span className="grow" />
            {PAGES.filter(p => p.path !== '/privacy' && p.path !== '/about').map(p => (
                <Link key={p.path} href={p.path} className="text-[#c3c0bb] hover:text-white">{p.nav}</Link>
            ))}
            <Link href="/" className="px-3 py-1.5 rounded bg-[#81b64c] text-white font-bold hover:bg-[#75a742]">Play</Link>
        </nav>
    );
}

export function SiteFooter() {
    return (
        <footer className="mt-12 pt-6 border-t border-[#3d3b39] text-sm text-[#989693]">
            <div className="flex flex-wrap gap-x-5 gap-y-2">
                <Link href="/" className="hover:text-white">Play</Link>
                {PAGES.map(p => <Link key={p.path} href={p.path} className="hover:text-white">{p.nav}</Link>)}
            </div>
            <p className="mt-3">© {new Date(UPDATED).getFullYear()} {SITE_NAME}. Free to play, no account needed.</p>
        </footer>
    );
}

/** Article page: header/nav, breadcrumb, JSON-LD (Article + BreadcrumbList), body, CTA, footer. */
export function ArticlePage({ path, title, h1, intro, children, related }: {
    path: string; title: string; h1: string; intro: string; children: ReactNode; related?: string[];
}) {
    const url = canonical(path);
    const page = PAGES.find(p => p.path === path)!;
    const ld = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Article', headline: title, description: page.description, url, mainEntityOfPage: url,
                inLanguage: 'en', dateModified: UPDATED, datePublished: '2026-12-02',
                author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
                publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
                image: `${SITE_URL}/opengraph-image`,
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Dice Chess', item: SITE_URL },
                    { '@type': 'ListItem', position: 2, name: page.nav, item: url },
                ],
            },
        ],
    };
    const relatedPages = PAGES.filter(p => related?.includes(p.path));
    return (
        <div className="min-h-screen bg-[#312e2b] text-[#c3c0bb] font-sans">
            <JsonLd data={ld} />
            <div className="max-w-3xl mx-auto px-4 py-6">
                <SiteNav />
                <nav aria-label="Breadcrumb" className="mt-8 text-xs text-[#989693]">
                    <Link href="/" className="hover:text-white">Home</Link> <span aria-hidden>›</span> <span>{page.nav}</span>
                </nav>
                <main className="dc-prose mt-3">
                    <h1>{h1}</h1>
                    <p className="lead">{intro}</p>
                    {children}
                    <div className="dc-cta">
                        <p><b>Ready to roll?</b> Start a game against a friend. No sign-up, just share the link.</p>
                        <Link href="/">Play Dice Chess</Link>
                    </div>
                    {relatedPages.length > 0 && (
                        <section aria-labelledby="related">
                            <h2 id="related">Keep reading</h2>
                            <ul>{relatedPages.map(p => <li key={p.path}><Link href={p.path}>{p.nav}</Link>: {p.description}</li>)}</ul>
                        </section>
                    )}
                    <p className="updated">Last updated {UPDATED}.</p>
                </main>
                <SiteFooter />
            </div>
        </div>
    );
}
