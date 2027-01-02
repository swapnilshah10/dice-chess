import type { Metadata } from 'next';
import { ArticlePage } from '@/components/SiteShell';
import { Leaderboard } from '@/components/Leaderboard';
import { ProfileCard } from '@/components/ProfileCard';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/leaderboard')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess leaderboard"
            intro="The top rated Dice Chess and chess players. Everyone starts at 1200 and ratings move after every rated game against another person."
            related={['/play-online-with-friends', '/how-to-play', '/strategy']}>
            <Leaderboard />
            <div className="mt-6 max-w-sm"><ProfileCard standalone /></div>
            <h2>How ratings work</h2>
            <ul>
                <li><b>Elo, separate for each game.</b> You have one rating for Dice Chess and one for normal chess. Everyone starts at 1200.</li>
                <li><b>Only games against another person count.</b> Games against the Stockfish computer are saved but never rated.</li>
                <li><b>Rated game rules.</b> At least 10 moves must be played, the two players must be different accounts, and the same two players can have at most 5 rated games a day.</li>
                <li><b>Beating a stronger player is worth more.</b> The change is 32 points times the surprise of the result for your first 30 games, then 20.</li>
                <li><b>Appear on the board</b> after 3 rated games.</li>
            </ul>
            <h2>How to get a rating</h2>
            <p>Pick a nickname in the Your profile box on this page, then open the game and press Invite a friend online. You do not need an email or password: your account is a private random id kept in your browser, and the server only stores a hash of it. Clearing your browser data starts a new account.</p>
            <h2>Why ratings in Dice Chess are noisy</h2>
            <p>The dice add luck, so a single result says less about skill than in chess. Elo still works over many games because luck averages out, but expect bigger swings than in normal chess and give a new rating about 20 games to settle.</p>
        </ArticlePage>
    );
}
