export const SITE_URL = 'https://dice.silentkillerop.me';
export const SITE_NAME = 'Dice Chess';
export const UPDATED = '2026-12-02';

export interface PageInfo { path: string; title: string; nav: string; description: string }

export const PAGES: PageInfo[] = [
    { path: '/how-to-play', nav: 'How to play', title: 'How to Play Dice Chess: Roll, Pick a Piece, Capture the King',
      description: 'Learn how to play Dice Chess in two minutes: roll three dice, move a piece that matches, and capture the enemy king. Play free online with a friend, no sign-up.' },
    { path: '/rules', nav: 'Rules', title: 'Dice Chess Rules: Dice, Moves, Check and Winning Explained',
      description: 'The complete Dice Chess rules: how the three dice work, which moves are legal, what happens when you cannot move, and how a game is won.' },
    { path: '/strategy', nav: 'Strategy', title: 'Dice Chess Strategy: 9 Tips to Win More Games',
      description: 'Practical Dice Chess strategy: how dice odds change as pieces disappear, when to trade, how to trap a king and how to avoid being skipped.' },
    { path: '/faq', nav: 'FAQ', title: 'Dice Chess FAQ: Questions About Rules, Online Play and Privacy',
      description: 'Answers to common Dice Chess questions: is it free, do I need an account, how do invite links work, what if I disconnect, and how do the dice work.' },
    { path: '/about', nav: 'About', title: 'About Dice Chess: A Chess Variant Played With Dice',
      description: 'What Dice Chess is, why it was made, how the online multiplayer works, and how to get in touch.' },
    { path: '/privacy', nav: 'Privacy', title: 'Privacy Policy: What Dice Chess Stores and What It Does Not',
      description: 'Dice Chess has no accounts, no ads and no analytics. This page lists exactly what is stored in your browser and on the game server.' },
];

export const canonical = (path: string) => `${SITE_URL}${path === '/' ? '' : path}`;
