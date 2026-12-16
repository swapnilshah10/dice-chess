import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';
import { OddsCalculator } from '@/components/OddsCalculator';

const info = PAGES.find(p => p.path === '/odds-calculator')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess odds calculator"
            intro="Work out the chance that your three dice give you the piece you need, whether you are defending your king or planning an attack."
            related={["/statistics","/strategy","/rules"]}>

            <OddsCalculator />
            <h2>How to use it</h2>
            <p>First count how many piece types you still own (for example, if you have lost both your rooks, you own five types). Then count how many of those types would give you a good move: for instance, the types that could capture the piece attacking your king, plus the king itself if it can step to safety. The calculator shows the chance that at least one of those types appears in your three dice.</p>

            <h2>The formula</h2>
            <p>Each die independently picks one of your n types, so one die misses all k good types with chance (1 − k/n). All three dice miss with chance (1 − k/n)³. Your chance of at least one good type is 1 − (1 − k/n)³.</p>

            <h2>Reference table: chance of at least one good type</h2>
            <table>
                <thead><tr><th>Types you own</th><th>1 good type</th><th>2 good types</th><th>3 good types</th></tr></thead>
                <tbody>
                    <tr><td>6</td><td>42.1%</td><td>70.4%</td><td>87.5%</td></tr>
                    <tr><td>5</td><td>48.8%</td><td>78.4%</td><td>93.6%</td></tr>
                    <tr><td>4</td><td>57.8%</td><td>87.5%</td><td>98.4%</td></tr>
                    <tr><td>3</td><td>70.4%</td><td>96.3%</td><td>100%</td></tr>
                    <tr><td>2</td><td>87.5%</td><td>100%</td><td>n/a</td></tr>
                </tbody>
            </table>

            <h2>Using the numbers</h2>
            <ul>
                <li><b>Defending:</b> if your king is attacked and only one type can save it, you have a 42% chance with six types. Add a second defender type and it jumps to 70%.</li>
                <li><b>Attacking:</b> an attack that forces your opponent to find one specific type is a gamble that favours you.</li>
                <li><b>Trading:</b> trading away a type raises the chance of each remaining type, which can help you or hurt you depending on which types you keep.</li>
            </ul>
            <p>These numbers describe a single roll. They do not include whether the good piece has a legal move once it appears, so treat them as an upper bound. For the opening in particular, see the <Link href="/opening-rolls">opening rolls guide</Link>.</p>
        </ArticlePage>
    );
}
