import Link from 'next/link';
import { JsonLd } from './JsonLd';
import { SiteFooter, SiteNav } from './SiteShell';
import { SITE_NAME, SITE_URL, UPDATED, canonical } from '@/lib/site';

export interface LangContent {
    lang: 'ru' | 'pt'; path: string; title: string; description: string; h1: string; intro: string;
    sections: { h2: string; items?: string[]; p?: string }[]; cta: string; play: string; guide: string; updated: string;
}

export function LangPage({ c }: { c: LangContent }) {
    const url = canonical(c.path);
    const ld = {
        '@context': 'https://schema.org',
        '@type': 'Article', headline: c.title, description: c.description, url, mainEntityOfPage: url,
        inLanguage: c.lang, dateModified: UPDATED, datePublished: '2026-12-15',
        author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
        image: `${SITE_URL}/opengraph-image`,
    };
    return (
        <div className="min-h-screen bg-[#312e2b] text-[#c3c0bb] font-sans">
            <JsonLd data={ld} />
            <SiteNav />
            <div className="max-w-3xl mx-auto px-4 pb-6">
                <main id="main" lang={c.lang} className="dc-prose mt-6">
                    <h1>{c.h1}</h1>
                    <p className="lead">{c.intro}</p>
                    {c.sections.map(s => (
                        <section key={s.h2}>
                            <h2>{s.h2}</h2>
                            {s.p && <p>{s.p}</p>}
                            {s.items && <ul>{s.items.map(i => <li key={i}>{i}</li>)}</ul>}
                        </section>
                    ))}
                    <div className="dc-cta">
                        <p><b>{c.cta}</b></p>
                        <Link href="/" className="dc-btn">{c.play}</Link>
                    </div>
                    <p><Link href="/how-to-play">{c.guide}</Link></p>
                    <p className="updated">{c.updated} {UPDATED}.</p>
                </main>
                <SiteFooter />
            </div>
        </div>
    );
}
