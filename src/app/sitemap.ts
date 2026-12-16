import type { MetadataRoute } from 'next';
import { PAGES, SITE_URL, UPDATED, pageDates } from '@/lib/site';
import { HREFLANG } from '@/lib/lang';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: SITE_URL, lastModified: UPDATED, alternates: { languages: HREFLANG } },
        { url: `${SITE_URL}/ru`, lastModified: UPDATED, alternates: { languages: HREFLANG } },
        { url: `${SITE_URL}/pt`, lastModified: UPDATED, alternates: { languages: HREFLANG } },
        ...PAGES.map(p => ({
            url: `${SITE_URL}${p.path}`, lastModified: pageDates(p.path).modified,
        })),
    ];
}
