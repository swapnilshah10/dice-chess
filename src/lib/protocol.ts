import { Board, Castling, ClockSnap, GameStatus, PieceType, Player, Position, Variant } from '../types';
import type { PromoType } from './chessRules';
import type { MoveRec } from './history';

/** Computer levels, weakest first. The order is also the ladder players climb (src/lib/ladder.ts). */
export const BOT_LEVELS = ['beginner', 'easy', 'normal', 'hard'] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

// Messages the browser sends to the server.
export type ClientMsg =
    | { t: 'create'; variant?: Variant; time?: string; bot?: BotLevel; daily?: boolean; pid?: string; name?: string; embed?: string; engine?: boolean } // embed = host name of the site whose page frames the game; engine = this browser already runs Stockfish
    | { t: 'join'; room: string; token?: string; pid?: string; name?: string }
    | { t: 'watch'; id: string }              // spectate with the public watch id (not the room code)
    | { t: 'roll' }
    | { t: 'move'; from: Position; to: Position; promo?: PromoType }
    | { t: 'resign' }
    | { t: 'skip' }
    | { t: 'reroll' }                         // spend one of your rerolls on the current dice
    | { t: 'rematch' }
    | { t: 'takeback' }                       // ask the opponent to undo your last move
    | { t: 'takeback_answer'; ok: boolean }   // opponent accepts or declines
    | { t: 'takeback_cancel' }
    | { t: 'draw' }                           // offer a draw
    | { t: 'draw_answer'; ok: boolean }      // opponent accepts or declines
    | { t: 'draw_cancel' }
    | { t: 'react'; n: number }               // index into REACTIONS
    | { t: 'engine'; ok: boolean }            // computer games: this browser can (or no longer can) run Stockfish
    | { t: 'engine_move'; id: number; best: string | null }; // answer to 'think' (null = Stockfish has no move among these)

// Authoritative game snapshot. The server is the only thing that rolls dice or applies moves.
export interface RoomSnapshot {
    room: string;
    you: Player;
    board: Board;
    turn: Player;
    dice: PieceType[];
    status: GameStatus;
    winner: Player | null;
    canMove: boolean;
    rerolls: Record<Player, number>;
    opponentConnected: boolean;
    rematchVotes: number; // 0..2
    lastMove: { from: Position; to: Position } | null;
    variant: Variant;
    timeId: string;
    clock: ClockSnap | null;
    castling: Castling;
    ep: Position | null;
    halfmove: number;
    reason: string | null;
    moves: MoveRec[];
    takeback: Player | null; // who has an open takeback request
    draw: Player | null;     // who has an open draw offer
    bot: BotLevel | null;    // set when the opponent is the computer
    players: Record<Player, { name: string; rating: number | null } | null>; // nickname and Elo (null until the player has rated games)
    daily: string | null;    // 'YYYY-MM-DD' when this is the daily challenge
    spectator: boolean;      // true for people watching: they see the game but can do nothing
    watchers: number;        // how many people are watching
    watchId: string | null;  // players only: the id for the public watch link
}

export type ServerMsg =
    | { t: 'joined'; room: string; color: Player; token: string; engine?: true } // engine = the browser may pick the computer's moves in this game
    | { t: 'think'; id: number; fen: string; moves: string[]; depth: number; skill: number } // pick the computer's move among these (UCI)
    | { t: 'watching'; id: string }
    | { t: 'state'; s: RoomSnapshot }
    | { t: 'reaction'; n: number; from: Player }
    | { t: 'error'; code: 'no_room' | 'full' | 'bad_request' | 'illegal' | 'busy'; msg: string };
