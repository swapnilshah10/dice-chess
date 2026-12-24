import type { BotLevel } from '../lib/protocol';
import type { MoveRec } from '../lib/history';

export type Player = 'white' | 'black';

export type PieceType = 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king';

export interface Piece {
    type: PieceType;
    player: Player;
}

export type Board = (Piece | null)[][];

export interface Position {
    row: number;
    col: number;
}

export type Variant = 'dice' | 'chess';

export interface ClockSnap { white: number; black: number; active: Player | null } // ms

export interface Castling { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean }

export type GameStatus = 'rolling' | 'moving' | 'gameover';

export type Connection = 'idle' | 'connecting' | 'online' | 'reconnecting';

export interface GameState {
    board: Board;
    turn: Player;
    dice: PieceType[];
    status: GameStatus;
    winner: Player | null;
    selectedPosition: Position | null;
    legalMoves: Position[];
    canMove: boolean;
    rerolls: Record<Player, number>; // rerolls each side has left this game
    // Game setup: dice variant or normal chess, and a clock preset (see TIME_PRESETS). Online, these mirror the room.
    variant: Variant;
    timeId: string;
    clock: (ClockSnap & { at: number }) | null; // `at` = local Date.now() when the values were taken
    castling: Castling;
    ep: Position | null;
    halfmove: number;
    reason: string | null;
    pendingPromotion: { from: Position; to: Position } | null;
    // Move history (everything else is replayed from it), the open takeback request, and which past position is on screen (null = live).
    moves: MoveRec[];
    takeback: Player | null;
    draw: Player | null;
    viewIndex: number | null;
    requestTakeback: () => void;
    cancelTakeback: () => void;
    answerTakeback: (ok: boolean) => void;
    reaction: { n: number; from: Player; id: number } | null;
    sendReaction: (n: number) => void;
    offerDraw: () => void;
    cancelDraw: () => void;
    answerDraw: (ok: boolean) => void;
    setView: (i: number | null) => void;
    stepView: (delta: number) => void;
    setVariant: (v: Variant) => void;
    setTimeId: (id: string) => void;
    choosePromotion: (t: 'queen' | 'rook' | 'bishop' | 'knight') => void;
    cancelPromotion: () => void;
    resign: () => void;
    tickClock: () => void;
    // Online play. mode 'local' = the original hot-seat game on one screen.
    mode: 'local' | 'online';
    myColor: Player | null;
    room: string | null;
    connection: Connection;
    opponentConnected: boolean;
    rematchVotes: number;
    players: Record<Player, { name: string; rating: number | null } | null>;
    daily: string | null;
    createDaily: () => void;
    spectating: boolean;
    watchers: number;
    watchId: string | null;
    watchOnline: (id: string) => void;
    iVotedRematch: boolean;
    lastMove: { from: Position; to: Position } | null;
    netError: string | null;
    netBusy: boolean;
    createOnline: (bot?: BotLevel) => void;
    botLevel: BotLevel | null;
    joinOnline: (room: string) => void;
    leaveOnline: () => void;
    retryOnline: () => void;
    requestRematch: () => void;
    rollDice: () => void;
    selectPiece: (pos: Position) => void;
    movePiece: (to: Position) => void;
    skipTurn: () => void;
    rerollDice: () => void;
    resetGame: () => void;
}
