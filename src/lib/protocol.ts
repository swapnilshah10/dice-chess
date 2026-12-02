import { Board, GameStatus, PieceType, Player, Position } from '../types';

// Messages the browser sends to the server.
export type ClientMsg =
    | { t: 'create' }
    | { t: 'join'; room: string; token?: string }
    | { t: 'roll' }
    | { t: 'move'; from: Position; to: Position }
    | { t: 'skip' }
    | { t: 'rematch' };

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
}

export type ServerMsg =
    | { t: 'joined'; room: string; color: Player; token: string }
    | { t: 'state'; s: RoomSnapshot }
    | { t: 'error'; code: 'no_room' | 'full' | 'bad_request' | 'illegal' | 'busy'; msg: string };
