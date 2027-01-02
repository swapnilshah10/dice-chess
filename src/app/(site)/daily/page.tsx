import type { Metadata } from 'next';
import { ArticlePage } from '@/components/SiteShell';
import { DailyBoard } from '@/components/DailyBoard';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/daily')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess daily challenge"
            intro="A new challenge every day against Stockfish, with the same dice for every player. Try as often as you like: your win in the fewest moves counts."
            related={['/dice-chess-vs-stockfish', '/strategy', '/leaderboard']}>
            <DailyBoard />
            <h2>How the daily challenge works</h2>
            <ul>
                <li><b>Same luck for everyone.</b> The dice are generated from today&apos;s date. The first roll, the second roll and so on are identical for every player, so the only difference is how you play them.</li>
                <li><b>You play White against Stockfish (Normal).</b> Win by capturing the king. A win records how many moves you made.</li>
                <li><b>Fewest moves ranks first.</b> You can try as often as you like, and your best win of the day counts. Anyone can watch the winning games with the Watch link.</li>
                <li><b>It resets at midnight UTC.</b> Each new day has a new dice sequence.</li>
            </ul>
            <h2>Tips</h2>
            <p>Think of the dice as a puzzle you can read ahead: the rolls repeat every try, so you learn which pieces you will be allowed to move on which turns. Keep your king safe, aim at the enemy king early and avoid wasting moves on pawns you do not need. See <a href="/strategy">the strategy guide</a> for the odds behind each roll.</p>
        </ArticlePage>
    );
}
