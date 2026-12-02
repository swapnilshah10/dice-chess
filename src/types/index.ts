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
    // Online play. mode 'local' = the original hot-seat game on one screen.
    mode: 'local' | 'online';
    myColor: Player | null;
    room: string | null;
    connection: Connection;
    opponentConnected: boolean;
    rematchVotes: number;
    iVotedRematch: boolean;
    lastMove: { from: Position; to: Position } | null;
    netError: string | null;
    createOnline: () => void;
    joinOnline: (room: string) => void;
    leaveOnline: () => void;
    requestRematch: () => void;
    rollDice: () => void;
    selectPiece: (pos: Position) => void;
    movePiece: (to: Position) => void;
    skipTurn: () => void;
    resetGame: () => void;
}
