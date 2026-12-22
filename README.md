# Dice Chess 🎲♟️

A unique chess variant where your moves are determined by the roll of the dice. Built with **Next.js**, **TypeScript**, and **Zustand**.

**▶ Play free: [dicechess.silentkillerop.me](https://dicechess.silentkillerop.me)** · **[Play vs Stockfish](https://dicechess.silentkillerop.me/dice-chess-vs-stockfish)** · [How the bot works](https://dicechess.silentkillerop.me/dice-chess-bot) · [How to play](https://dicechess.silentkillerop.me/how-to-play) · [Rules](https://dicechess.silentkillerop.me/rules) · [Strategy](https://dicechess.silentkillerop.me/strategy) · [Odds calculator](https://dicechess.silentkillerop.me/odds-calculator)

Two modes: **Dice Chess** and **Normal chess** (full rules: check, checkmate, castling, en passant, promotion), each untimed or with a clock (1, 3, 5, 10, 15 min, optional increment).

Play on one screen, or click **Play with a friend** to get an invite link and play online (authoritative WebSocket server, no account needed). More games by the same developer: [Atom Reaction](https://atomreaction.silentkillerop.me) · [Ultimate Tic-Tac-Toe](https://ultimatetictactoe.silentkillerop.me) · [Portfolio](https://personal.silentkillerop.me)

![Dice Chess Screenshot](public/pieces/w-knight.svg)
*(Note: Replace with an actual screenshot of the game board if available)*

## 🎮 How to Play

1.  **Roll the Dice**: At the start of your turn, roll 3 dice.
2.  **Unlock Pieces**: The faces of the dice determine which pieces you can move (e.g., if you roll a Knight, Rook, and Pawn, you can only move one of those pieces).
3.  **Make a Move**: Select a valid piece and move it according to standard chess rules.
4.  **Skip Turn**: If you have no legal moves based on your roll, you must skip your turn.
5.  **Win Condition**: Capture the opponent's **King** to win immediately! (No check/checkmate logic).

## 🛠️ Tech Stack

-   **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **State Management**: [Zustand](https://zustand-demo.pmnd.rs/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
-   **Animations**: [Framer Motion](https://www.framer.com/motion/)
-   **Icons**: [Lucide React](https://lucide.dev/) & Custom SVGs

## 📂 Project Structure

Here's a quick overview of the key files in the project:

### Core Application
-   **`src/app/page.tsx`**: The main entry point for the game UI. Orchestrates the layout between the Board and the Sidebar.
-   **`src/app/layout.tsx`**: Root layout file. Handles global fonts (Geist), metadata (SEO), and global styles.
-   **`src/app/globals.css`**: Global CSS definitions, including Tailwind directives and custom theme colors.

### Components
-   **`src/components/Board.tsx`**: Renders the 8x8 chess board. Handles:
    -   Piece rendering (using SVG assets).
    -   Square highlighting (selected piece, legal moves, last move).
    -   User interaction (clicking squares to move).
-   **`src/components/Dice.tsx`**: Manages the dice rolling interface.
    -   Displays the current turn (White/Black).
    -   Shows animated dice rolls.
    -   Handles the "Skip Turn" logic when no moves are possible.

### Logic & State
-   **`src/lib/gameLogic.ts`**: The brain of the chess engine. Contains:
    -   `getLegalMoves`: Calculates valid moves for a piece.
    -   `isPathClear`: Checks for blocking pieces.
    -   `isKingInCheck` / `willMoveExposeKing`: Validates moves to prevent illegal states (skipped while the king is already in check, so the player can try to run; King capture ends the game).
-   **`src/store/useGameStore.ts`**: A global Zustand store that manages:
    -   `board`: The current state of the 8x8 grid.
    -   `turn`: Whose turn it is ('white' or 'black').
    -   `dice`: The current rolled values.
    -   `status`: Game phase ('rolling', 'moving', 'game-over').

### Assets
-   **`public/pieces/`**: High-quality SVG assets for all chess pieces (Cburnett style), ensuring crisp rendering at any screen size.

## 🚀 Getting Started

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/dice-chess.git
    cd dice-chess
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Run the development server**:
    ```bash
    npm run dev
    ```

4.  **Open the game**:
    Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## 📜 License

This project is open-source and available under the [MIT License](LICENSE).

## Portal builds (Poki, CrazyGames)

`npm run build:poki` and `npm run build:crazygames` build the game-only `/portal` screen into `dist/<portal>/`
(index.html at the root, relative paths, about 1.2 MB) and `dist/dice-chess-<portal>.zip` to upload.
The site build (`npm run build`, `out/`) is unchanged and nothing on the site links to `/portal`.

- The bundle opens the game socket at `wss://dicechess.silentkillerop.me/ws` (`PORTAL_WS_URL` overrides it for tests).
  The server must accept the portals' origins: `ALLOWED_ORIGIN_REGEX` in `server/docker-compose.yml`, live after a redeploy.
- `src/lib/portal.ts` wraps both SDKs: gameplay start on the first board or dock input, stop at game over,
  an ad break (`commercialBreak` / `requestAd('midgame')`) before each new game with game sound muted, portal invite links.
- Links to site pages (rankings, leaderboard, profile, share and watch links) are hidden in portal builds.
