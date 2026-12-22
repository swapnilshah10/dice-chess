import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { blogMeta } from '@/components/BlogPost';
import { PAGES, pageDates } from '@/lib/site';

export const metadata = blogMeta('/blog');

export default function Page() {
    const info = PAGES.find(p => p.path === '/blog')!;
    const posts = PAGES.filter(p => p.parent === '/blog').sort((a, b) => pageDates(b.path).published.localeCompare(pageDates(a.path).published));
    return (
        <ArticlePage path="/blog" title={info.title} h1="Dice Chess blog" intro="What is new in Dice Chess, why we built it that way, how it works under the hood and how to use it.">
            <ul className="not-prose space-y-4">
                {posts.map(p => (
                    <li key={p.path} className="dc-card">
                        <Link href={p.path} className="text-lg font-bold text-white hover:underline">{p.title}</Link>
                        <p className="text-sm mt-1">{p.description}</p>
                        <p className="text-xs text-[#989693] mt-1">{pageDates(p.path).published}</p>
                    </li>
                ))}
            </ul>
        </ArticlePage>
    );
}
