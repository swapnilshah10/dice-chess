import type { MetadataRoute } from 'next';
import { PAGES, SITE_URL, UPDATED } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: SITE_URL, lastModified: UPDATED },
        ...PAGES.map(p => ({
            url: `${SITE_URL}${p.path}`, lastModified: UPDATED,
        })),
    ];
}
