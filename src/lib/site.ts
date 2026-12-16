export const SITE_URL = 'https://dicechess.silentkillerop.me';
export const SITE_NAME = 'Dice Chess';
export const UPDATED = '2026-12-16';

export interface PageInfo { path: string; title: string; nav: string; description: string; group: 'Learn' | 'Pieces' | 'Tools' | 'Site'; inNav?: boolean; parent?: string }

export const PAGES: PageInfo[] = [
    { path: '/dice-chess-vs-stockfish', nav: 'vs Stockfish', group: 'Learn', inNav: true, title: 'Play Dice Chess vs Stockfish: Free Computer Opponent',
      description: 'Play Dice Chess against Stockfish for free: roll three dice, move the piece they name and capture the king. Easy, Normal and Hard levels, no sign-up.' },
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
      description: 'How Dice Chess differs from standard chess: dice choose the piece, kings are captured, castling only on a king die, no en passant or promotion, and skipped turns.' },
    { path: '/house-rules', nav: 'House rules', group: 'Learn', title: 'Dice Chess House Rules: 8 Fun Variants to Try',
      description: 'Ideas for house rules and handicaps for Dice Chess when you play on one screen: two dice, forced rolls, king insurance and more.' },
    { path: '/pieces', nav: 'Pieces', group: 'Pieces', inNav: true, title: 'Dice Chess Pieces: Which One Will the Dice Give You?',
      description: 'Guide to all six Dice Chess pieces: how often each appears, which ones can move on turn one, and what each is best at.' },
    { path: '/pieces/pawn', nav: 'Pawn', group: 'Pieces', parent: '/pieces', title: 'Pawn in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the pawn works in Dice Chess: no promotion, 16 legal opening moves, why pawn rolls are the safest and when to hold pawns back.' },
    { path: '/pieces/knight', nav: 'Knight', group: 'Pieces', parent: '/pieces', title: 'Knight in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the knight works in Dice Chess: the only piece besides pawns that moves on turn one, why knight checks are hard to answer and how to use forks.' },
    { path: '/pieces/bishop', nav: 'Bishop', group: 'Pieces', parent: '/pieces', title: 'Bishop in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the bishop works in Dice Chess: opening its lines, using pins and why keeping both bishops matters when the dice choose your piece.' },
    { path: '/pieces/rook', nav: 'Rook', group: 'Pieces', parent: '/pieces', title: 'Rook in Dice Chess: How It Moves, Odds and Tactics',
      description: 'How the rook works in Dice Chess: castling on a king die, getting it into play, files and ranks and how a rook check can be answered.' },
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
    { path: '/about', nav: 'About', group: 'Site', title: 'About Dice Chess: A Chess Variant Played With Dice',
      description: 'What Dice Chess is, why it was made, how the online multiplayer works, and how to get in touch.' },
    { path: '/privacy', nav: 'Privacy', group: 'Site', title: 'Privacy Policy: What Dice Chess Stores and What It Does Not',
      description: 'Dice Chess has no accounts, no ads and no analytics. This page lists exactly what is stored in your browser and on the game server.' },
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
    sameAs: ['https://github.com/swapnilshah10/dice-chess', 'https://personal.silentkillerop.me'],
};
export const ORG_REF = { '@id': ORG['@id'] };
