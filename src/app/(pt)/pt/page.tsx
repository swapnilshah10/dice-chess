import type { Metadata } from 'next';
import { LangPage } from '@/components/LangPage';
import { HREFLANG, PT as C } from '@/lib/lang';
import { SITE_NAME, canonical } from '@/lib/site';

export const metadata: Metadata = {
    title: { absolute: C.title },
    description: C.description,
    alternates: { canonical: canonical(C.path), languages: HREFLANG },
    openGraph: { type: 'article', locale: 'pt', title: C.title, description: C.description, url: canonical(C.path), siteName: SITE_NAME, images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: C.title, description: C.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return <LangPage c={C} />;
}
