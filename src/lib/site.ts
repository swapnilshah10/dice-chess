export const SITE_URL = 'https://dicechess.silentkillerop.me';
export const SITE_NAME = 'Dice Chess';
import DATES from './dates.json';

/** Most recent edit across the site (footer year, home page, translated pages). Derived from git, not hand-set. */
export const UPDATED = Object.values(DATES as Record<string, { modified: string }>).map(d => d.modified).sort().pop()!;
/** Real per-page dates from git history (scripts/page-dates.mjs). */
export const pageDates = (path: string) => (DATES as Record<string, { published: string; modified: string }>)[path] ?? { published: '2026-12-02', modified: UPDATED };

export interface PageInfo { path: string; title: string; nav: string; description: string; group: 'Learn' | 'Pieces' | 'Tools' | 'Blog' | 'Site'; inNav?: boolean; parent?: string; schemaType?: 'AboutPage' | 'WebPage' }

export const PAGES: PageInfo[] = [
    { path: '/blog', nav: 'Blog', group: 'Blog', inNav: false, title: 'Dice Chess Blog: New Features and How They Are Built',
      description: 'Release notes for Dice Chess with the reasoning behind each feature, how it is implemented and how to use it.' },
    { path: '/blog/game-persistence', nav: 'Dice Chess Games Now Survive Server Rest', group: 'Blog', parent: '/blog', title: 'Dice Chess Games Now Survive Server Restarts (Postgres)',
      description: 'How Dice Chess saves live games to Postgres so a deploy or crash no longer ends a match: what is stored, how the clocks are handled and what can still be lost.' },
    { path: '/blog/spectate-dice-chess-games', nav: 'Watch Live Dice Chess Games', group: 'Blog', parent: '/blog', title: 'Watch Live Dice Chess Games: How Spectator Links Work',
      description: 'New: share a watch link and anyone can follow a live Dice Chess game. How spectators are kept safe, what they can see and how it is built.' },
    { path: '/blog/dice-chess-ratings-and-accounts', nav: 'Dice Chess Ratings', group: 'Blog', parent: '/blog', title: 'Dice Chess Ratings: Anonymous Accounts and Elo Explained',
      description: 'Dice Chess now has ratings and a leaderboard without sign-up. How the anonymous account works, how Elo is calculated and what stops rating farming.' },
    { path: '/blog/dice-chess-daily-challenge-explained', nav: 'Daily Dice Chess Challenge', group: 'Blog', parent: '/blog', title: 'Daily Dice Chess Challenge: How Everyone Gets the Same Dice',
      description: 'How the daily challenge gives every player identical dice from a date-based seed, how results are ranked and why the bot is not fully repeatable.' },
    { path: '/blog/analyze-dice-chess-with-stockfish', nav: 'Analyze Dice Chess Games With Stockfish', group: 'Blog', parent: '/blog', title: 'Analyze Dice Chess Games With Stockfish: Eval Bar and Swing Graph',
      description: 'New game analysis: Stockfish scores every position, the replay shows an eval bar and graph and flags big swings. How it works and its limits for dice games.' },
    { path: '/blog/share-dice-chess-games', nav: 'Share Any Dice Chess Game as a Link With', group: 'Blog', parent: '/blog', title: 'Share Any Dice Chess Game as a Link With a Board Preview',
      description: 'Every finished game can be shared as a link that replays it and shows the final board in the preview. How the whole game fits in the URL, with no database.' },
    { path: '/blog/embed-dice-chess-widget', nav: 'How We Built the Dice Chess Embed Widget', group: 'Blog', parent: '/blog', title: 'How We Built the Dice Chess Embed Widget (One Iframe Line)',
      description: 'Put Dice Chess on any site with one iframe. How the embeddable build differs from the main page and how framing is allowed on one path only.' },
    { path: '/blog/dice-chess-quick-phrases', nav: 'Quick Phrases in Dice Chess', group: 'Blog', parent: '/blog', title: 'Quick Phrases in Dice Chess: Friendly Chat Without Moderation',
      description: 'Why Dice Chess uses preset emoji and phrases instead of free chat, how they travel over the wire as numbers and how spam is limited.' },
    { path: '/daily', nav: 'Daily challenge', group: 'Tools', title: 'Dice Chess Daily Challenge: Same Dice for Everyone, Fewest Moves Wins',
      description: 'A new Dice Chess puzzle every day: beat Stockfish with the same dice rolls as every other player and win in the fewest moves. Free, no account needed.' },
    { path: '/leaderboard', nav: 'Leaderboard', group: 'Tools', title: 'Dice Chess Leaderboard: Top Rated Players and How Elo Works',
      description: 'See the highest rated Dice Chess and chess players and how the Elo ratings work. Free anonymous accounts, no email, rated games against real people.' },
    { path: '/embed-dice-chess', nav: 'Embed the game', group: 'Tools', title: 'Embed Dice Chess on Your Website: Free Iframe Widget',
      description: 'Add a playable Dice Chess board to your blog or site with one iframe line. Free, no account or API key, works against Stockfish or a friend.' },
    { path: '/dice-chess-bot', nav: 'The bot', group: 'Tools', title: 'Dice Chess Bot: How the Stockfish AI Picks Moves',
      description: 'How the Dice Chess bot works: Stockfish searches only the moves your dice allow. Results from test games for each level, speed and limits.' },
    { path: '/dice-chess-vs-stockfish', nav: 'vs Stockfish', group: 'Learn', inNav: true, title: 'Dice Chess vs Stockfish: Easy, Normal and Hard Levels',
      description: 'Pick a Stockfish level for Dice Chess: how Easy, Normal and Hard differ, how the engine copes with the dice, and tips for beating it. Free, no sign-up.' },
    { path: '/how-to-play', nav: 'How to play', group: 'Learn', inNav: true, title: 'How to Play Dice Chess in 2 Minutes (Free, No Sign-Up)',
      description: 'Learn how to play Dice Chess in two minutes: roll three dice, move a piece that matches, and capture the enemy king. Play free online with a friend, no sign-up.' },
    { path: '/rules', nav: 'Rules', group: 'Learn', inNav: true, title: 'Dice Chess Rules: The Dice Pick Your Piece (Full Guide)',
      description: 'The complete Dice Chess rules: how the three dice work, which moves are legal, what happens when you cannot move, and how a game is won.' },
    { path: '/strategy', nav: 'Strategy', group: 'Learn', inNav: true, title: 'Dice Chess Strategy: 9 Tips That Win More Games',
      description: 'Practical Dice Chess strategy: how dice odds change as pieces disappear, when to trade, how to trap a king and how to avoid being skipped.' },
    { path: '/opening-rolls', nav: 'Opening rolls', group: 'Learn', title: 'Dice Chess Openings: Your First Roll Fails 30% of the Time',
      description: 'Your first Dice Chess roll leaves you with no legal move 29.6% of the time. Exact opening odds, the 20 legal first moves and which ones open your pieces.' },
    { path: '/beginner-mistakes', nav: 'Beginner mistakes', group: 'Learn', title: '8 Dice Chess Mistakes That Cost You the Game',
      description: 'The mistakes new Dice Chess players make most: ignoring pins, leaving the king with one escape type, pushing pawns to the last rank and more.' },
    { path: '/dice-chess-vs-chess', nav: 'Dice Chess vs chess', group: 'Learn', title: 'Dice Chess vs Chess: 6 Big Differences',
      description: 'How Dice Chess differs from standard chess: dice choose the piece, kings are captured, castling only on a king die, pawns promote, no en passant.' },
    { path: '/house-rules', nav: 'House rules', group: 'Learn', title: 'Dice Chess House Rules: 8 Fun Variants to Try',
      description: 'Ideas for house rules and handicaps for Dice Chess when you play on one screen: two dice, forced rolls, king insurance and more.' },
    { path: '/pieces', nav: 'Pieces', group: 'Pieces', inNav: true, title: 'Dice Chess Pieces: Which One Will the Dice Give You?',
      description: 'Guide to all six Dice Chess pieces: how often each appears, which ones can move on turn one, and what each is best at.' },
    { path: '/pieces/pawn', nav: 'Pawn', group: 'Pieces', parent: '/pieces', title: 'Pawn in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the pawn works in Dice Chess: promotion, 16 legal opening moves, why pawn rolls are the safest and when to hold pawns back.' },
    { path: '/pieces/knight', nav: 'Knight', group: 'Pieces', parent: '/pieces', title: 'Knight in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the knight works in Dice Chess: the only piece besides pawns that moves on turn one, why knight checks are hard to answer and how to use forks.' },
    { path: '/pieces/bishop', nav: 'Bishop', group: 'Pieces', parent: '/pieces', title: 'Bishops Move Diagonally in Chess (Dice Chess Twist)',
      description: 'A bishop moves any distance diagonally and never jumps. In Dice Chess the dice decide when you can use it: pins, the bishop pair and opening lines.' },
    { path: '/pieces/rook', nav: 'Rook', group: 'Pieces', parent: '/pieces', title: 'Rooks Move Straight in Chess: Dice Chess Twist',
      description: 'A rook moves any distance along a rank or file and never jumps. In Dice Chess a rook needs its die, castling on a king die and open files to matter.' },
    { path: '/pieces/queen', nav: 'Queen', group: 'Pieces', parent: '/pieces', title: 'Queen in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the queen works in Dice Chess: she shows as often as a pawn, how to avoid forced queen moves and when to trade her.' },
    { path: '/pieces/king', nav: 'King', group: 'Pieces', parent: '/pieces', title: 'King in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the king works in Dice Chess: it is on every dice, forced king moves, how kings are captured and how to keep yours safe.' },
    { path: '/odds-calculator', nav: 'Odds calculator', group: 'Tools', inNav: true, title: 'Dice Chess Odds Calculator: Chance of the Piece You Need',
      description: 'Free calculator for Dice Chess odds: pick how many piece types you own and how many would help, and see the chance your three dice give you a move.' },
    { path: '/statistics', nav: 'Statistics', group: 'Tools', title: 'Dice Chess Statistics: Real Skip Rates and Odds',
      description: 'Exact and simulated Dice Chess numbers: how often a turn is skipped, how many legal moves a roll gives and how the odds change during a game.' },
    { path: '/glossary', nav: 'Glossary', group: 'Tools', title: 'Dice Chess Glossary: Terms Explained',
      description: 'Plain-English definitions of Dice Chess terms: pool, skip, pin, check, fork, tempo, forced move, king capture, seat and rematch.' },
    { path: '/play-online-with-friends', nav: 'Play online', group: 'Tools', title: 'Play Dice Chess Online With Friends: One Link, No Sign-Up',
      description: 'How to play Dice Chess online with a friend: create a game, share the invite link, rejoin after a disconnect and fix common problems.' },
    { path: '/faq', nav: 'FAQ', group: 'Tools', inNav: true, title: 'Dice Chess FAQ: Rules, Online Play and Fixes',
      description: 'Answers to common Dice Chess questions: is it free, do I need an account, how do invite links work, what if I disconnect, and how do the dice work.' },
    { path: '/about', nav: 'About', group: 'Site', schemaType: 'AboutPage', title: 'About Dice Chess: A Chess Variant Played With Dice',
      description: 'What Dice Chess is, who built it and why, how the online multiplayer and Stockfish bot work, and how to report bugs or suggest rules. Open source.' },
    { path: '/privacy', nav: 'Privacy', group: 'Site', schemaType: 'WebPage', title: 'Privacy Policy: What Dice Chess Stores and What It Does Not',
      description: 'Dice Chess has no ads and counts visits and games with Cloudflare Web Analytics and Google Analytics. See exactly what is stored in your browser and on the server.' },
    { path: '/dice-chess-unblocked', nav: 'Unblocked', group: 'Learn', title: 'Dice Chess Unblocked: Play at School or Work (Free)',
      description: 'Dice Chess unblocked: free, no download, no sign-up. Works in any browser on phone, tablet or Chromebook. Play a friend online with one link.' },
    { path: '/dice-chess-app', nav: 'App', group: 'Learn', title: 'Dice Chess App: No Download, Play in Your Browser',
      description: 'Looking for a Dice Chess app? There is nothing to install. Play free in your browser on any device, or add it to your home screen in seconds.' },
    { path: '/dice-chess-variants', nav: 'Variants', group: 'Learn', title: 'Dice Chess Variants: One Die vs Three, Compared',
      description: 'Chess with dice comes in many forms: one die, two dice or three. See how each variant works, how the odds differ and which one this site uses.' },
    { path: '/how-chess-pieces-move', nav: 'How pieces move', group: 'Learn', title: 'How Chess Pieces Move: Quick Guide for Beginners',
      description: 'How does a rook move? What does a bishop do? A one-minute guide to how every chess piece moves and captures, plus a moves summary table.' },
    { path: '/dice-chess-simulation', nav: 'Simulation', group: 'Tools', title: 'Dice Chess Simulation: What 3,000 Random Games Show',
      description: 'We simulated 3,000 Dice Chess games with random legal moves. Game length, skip rate, captures and win rates, with the method and the code.' },
];

export const canonical = (path: string) => `${SITE_URL}${path === '/' ? '' : path}`;

export const ORG = {
    '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
    founder: { '@type': 'Person', name: 'Swapnil Shah', url: 'https://personal.silentkillerop.me' },
    sameAs: ['https://github.com/swapnilshah10/dice-chess', 'https://personal.silentkillerop.me', 'https://github.com/swapnilshah10'],
};
export const ORG_REF = { '@id': ORG['@id'] };
export const AUTHOR = ORG.founder;
