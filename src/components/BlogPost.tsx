import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ArticlePage } from './SiteShell';
import { PAGES, canonical } from '@/lib/site';

export function blogMeta(path: string): Metadata {
    const info = PAGES.find(p => p.path === path)!;
    return {
        title: { absolute: info.title },
        description: info.description,
        alternates: { canonical: canonical(path) },
        openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
        twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
    };
}

/** Blog post shell: the same article layout as the guides, with title and description taken from PAGES. */
export function BlogPost({ path, h1, intro, related, children }: { path: string; h1: string; intro: string; related?: string[]; children: ReactNode }) {
    const info = PAGES.find(p => p.path === path)!;
    return <ArticlePage path={path} title={info.title} h1={h1} intro={intro} related={related}>{children}</ArticlePage>;
}
