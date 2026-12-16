import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticlePage } from '@/components/SiteShell';
import { PAGES, canonical } from '@/lib/site';

const info = PAGES.find(p => p.path === '/dice-chess-app')!;
export const metadata: Metadata = {
    title: { absolute: info.title },
    description: info.description,
    alternates: { canonical: canonical(info.path) },
    openGraph: { type: 'article', title: info.title, description: info.description, url: canonical(info.path), siteName: 'Dice Chess', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: info.title, description: info.description, images: ['/opengraph-image'] },
};

export default function Page() {
    return (
        <ArticlePage path={info.path} title={info.title} h1="Dice Chess app: no download needed"
            intro="There is no Dice Chess app to download, and you do not need one. The game runs in your browser on any phone, tablet or computer, and you can pin it to your home screen like an app."
            related={["/how-to-play", "/play-online-with-friends", "/dice-chess-unblocked"]}>

            <h2>Why there is no app</h2>
            <p>An app store listing would add an account, an install and updates, and a download that has to be approved before it appears. A web page loads instantly and is always the latest version. Online games also work between different devices, for example an iPhone playing a Windows laptop, because both open the same page.</p>

            <h2>Add it to your home screen</h2>
            <ul>
                <li><b>iPhone or iPad (Safari):</b> tap Share, then <i>Add to Home Screen</i>.</li>
                <li><b>Android (Chrome):</b> open the menu, then <i>Add to Home screen</i> or <i>Install app</i> if shown.</li>
                <li><b>Computer (Chrome or Edge):</b> open the browser menu, choose <i>Save and share</i> (or <i>More tools</i>), then <i>Create shortcut</i>.</li>
            </ul>
            <p>This creates a shortcut to <b>dicechess.silentkillerop.me</b>. Menus differ a little between browser versions.</p>

            <h2>What you get</h2>
            <ul>
                <li>Two-player games on one screen or online with an invite link.</li>
                <li>Standard chess and the Dice Chess variant, with optional time controls.</li>
                <li>Takeback requests and a move list you can step through.</li>
                <li>No account and no ads.</li>
            </ul>
            <p>Not sure how the dice work? Read <Link href="/how-to-play">how to play</Link>.</p>

        </ArticlePage>
    );
}
