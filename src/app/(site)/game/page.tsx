import type { Metadata } from 'next';
import { SiteFooter, SiteNav } from '@/components/SiteShell';
import { SharedGame } from '@/components/SharedGame';

// Share links are user-made, so they are for people and link previews, not for the search index.
export const metadata: Metadata = {
    title: 'Shared Dice Chess game',
    description: 'Replay a shared Dice Chess game move by move.',
    robots: { index: false, follow: true },
    openGraph: { type: 'website', title: 'Shared Dice Chess game', siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: 'Shared Dice Chess game', images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <>
            <SiteNav />
            <main id="main" className="min-h-[60vh] bg-[#312e2b] font-sans text-[#c3c0bb] py-6"><SharedGame /></main>
            <SiteFooter />
        </>
    );
}
