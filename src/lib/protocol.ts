import { Board, Castling, ClockSnap, GameStatus, PieceType, Player, Position, Variant } from '../types';
import type { PromoType } from './chessRules';
import type { MoveRec } from './history';

export type BotLevel = 'easy' | 'normal' | 'hard';

// Messages the browser sends to the server.
export type ClientMsg =
    | { t: 'create'; variant?: Variant; time?: string; bot?: BotLevel }
    | { t: 'join'; room: string; token?: string }
    | { t: 'roll' }
    | { t: 'move'; from: Position; to: Position; promo?: PromoType }
    | { t: 'resign' }
    | { t: 'skip' }
    | { t: 'rematch' }
    | { t: 'takeback' }                       // ask the opponent to undo your last move
    | { t: 'takeback_answer'; ok: boolean }   // opponent accepts or declines
    | { t: 'takeback_cancel' }
    | { t: 'draw' }                           // offer a draw
    | { t: 'draw_answer'; ok: boolean }      // opponent accepts or declines
    | { t: 'draw_cancel' }
    | { t: 'react'; n: number };              // index into REACTIONS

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
}

export type ServerMsg =
    | { t: 'joined'; room: string; color: Player; token: string }
    | { t: 'state'; s: RoomSnapshot }
    | { t: 'reaction'; n: number; from: Player }
    | { t: 'error'; code: 'no_room' | 'full' | 'bad_request' | 'illegal' | 'busy'; msg: string };
