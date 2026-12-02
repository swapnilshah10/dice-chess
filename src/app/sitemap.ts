import type { MetadataRoute } from 'next';
import { PAGES, SITE_URL, UPDATED } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: SITE_URL, lastModified: UPDATED, changeFrequency: 'weekly', priority: 1 },
        ...PAGES.map(p => ({
            url: `${SITE_URL}${p.path}`, lastModified: UPDATED,
            changeFrequency: 'monthly' as const, priority: p.path === '/privacy' ? 0.3 : p.path === '/about' ? 0.4 : 0.8,
        })),
    ];
}
