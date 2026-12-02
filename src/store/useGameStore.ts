import { create } from 'zustand';
import { GameState, Position, PieceType } from '../types';
import { INITIAL_BOARD, SIX_SIDED_DICE } from '../lib/constants';
import { getLegalMoves, isKingMissing, hasAnyLegalMoves } from '../lib/gameLogic';
import * as net from '../lib/online';
import type { ServerMsg } from '../lib/protocol';

const LOCAL_RESET = {
    board: INITIAL_BOARD,
    turn: 'white' as const,
    dice: [] as PieceType[],
    status: 'rolling' as const,
    winner: null,
    selectedPosition: null,
    legalMoves: [] as Position[],
    canMove: true,
};
const ONLINE_RESET = {
    mode: 'local' as const, myColor: null, room: null, connection: 'idle' as const,
    opponentConnected: false, rematchVotes: 0, iVotedRematch: false, lastMove: null, netError: null,
};

export const useGameStore = create<GameState>((set, get) => {
    const startNet = (hello: Parameters<typeof net.connect>[1], room: string | null) => {
        set({ ...LOCAL_RESET, ...ONLINE_RESET, mode: 'online', room, connection: 'connecting' });
        net.connect({
            onStatus: st => {
                if (st === 'open') set({ connection: 'online' });
                else if (st === 'connecting') set(s => ({ connection: s.myColor ? 'reconnecting' : 'connecting' }));
                else set({ connection: 'reconnecting', opponentConnected: false });
            },
            onMessage: (m: ServerMsg) => {
                if (m.t === 'joined') {
                    net.saveSession({ room: m.room, token: m.token });
                    net.setHello({ t: 'join', room: m.room, token: m.token });
                    set(s => ({ myColor: m.color, room: m.room, netError: null, iVotedRematch: s.myColor !== m.color ? false : s.iVotedRematch }));
                    try { window.history.replaceState(null, '', `?room=${m.room}`); } catch { /* ignore */ }
                } else if (m.t === 'state') {
                    const x = m.s;
                    set(s => ({
                        board: x.board, turn: x.turn, dice: x.dice, status: x.status, winner: x.winner, canMove: x.canMove,
                        opponentConnected: x.opponentConnected, rematchVotes: x.rematchVotes, lastMove: x.lastMove,
                        iVotedRematch: x.status === 'gameover' ? s.iVotedRematch : false,
                        selectedPosition: null, legalMoves: [],
                    }));
                } else if (m.t === 'error') {
                    if (m.code === 'no_room' || m.code === 'full') {
                        net.disconnect();
                        set({ ...LOCAL_RESET, ...ONLINE_RESET, mode: 'online', netError: m.msg });
                    } else {
                        set({ netError: m.msg });
                        setTimeout(() => set(s => (s.netError === m.msg ? { netError: null } : {})), 2500);
                    }
                }
            },
        }, hello);
    };

    return {
    ...LOCAL_RESET,
    ...ONLINE_RESET,

    createOnline: () => startNet({ t: 'create' }, null),
    joinOnline: (room: string) => {
        const saved = net.loadSession(room);
        startNet({ t: 'join', room, token: saved?.token }, room);
    },
    leaveOnline: () => {
        net.disconnect();
        net.clearSession();
        try { window.history.replaceState(null, '', window.location.pathname); } catch { /* ignore */ }
        set({ ...LOCAL_RESET, ...ONLINE_RESET });
    },
    requestRematch: () => { net.send({ t: 'rematch' }); set({ iVotedRematch: true }); },

    board: INITIAL_BOARD,
    turn: 'white',
    dice: [],
    status: 'rolling',
    winner: null,
    selectedPosition: null,
    legalMoves: [],
    canMove: true,

    rollDice: () => {
        const { status, board, turn, mode, myColor } = get();
        if (mode === 'online') {
            if (status === 'rolling' && turn === myColor) net.send({ t: 'roll' });
            return;
        }
        if (status !== 'rolling') return;

        // Smart Dice: Only roll pieces that exist on the board for the current player
        const availableTypes = new Set<PieceType>();
        board.forEach(row => {
            row.forEach(piece => {
                if (piece && piece.player === turn) {
                    availableTypes.add(piece.type);
                }
            });
        });

        const availableTypesArray = Array.from(availableTypes);
        // If for some reason no pieces (game should be over), fallback
        const pool = availableTypesArray.length > 0 ? availableTypesArray : SIX_SIDED_DICE;

        const newDice = [
            pool[Math.floor(Math.random() * pool.length)],
            pool[Math.floor(Math.random() * pool.length)],
            pool[Math.floor(Math.random() * pool.length)],
        ];

        const canMove = hasAnyLegalMoves(board, turn, newDice);

        set({ dice: newDice, status: 'moving', canMove });
    },

    selectPiece: (pos: Position) => {
        const { board, turn, dice, status, selectedPosition, mode, myColor } = get();
        if (status !== 'moving') return;
        if (mode === 'online' && turn !== myColor) return;

        // If clicking same piece, deselect
        if (selectedPosition && selectedPosition.row === pos.row && selectedPosition.col === pos.col) {
            set({ selectedPosition: null, legalMoves: [] });
            return;
        }

        const piece = board[pos.row][pos.col];

        // If clicking empty square or enemy piece (while not selecting), ignore
        if (!selectedPosition) {
            if (!piece || piece.player !== turn) return;
            if (!dice.includes(piece.type)) return; // Must match dice

            const moves = getLegalMoves(board, pos, turn, dice);
            set({ selectedPosition: pos, legalMoves: moves });
        } else {
            // Attempting to move
            const isLegal = get().legalMoves.some(m => m.row === pos.row && m.col === pos.col);
            if (isLegal) {
                get().movePiece(pos);
            } else {
                // If clicked another own piece, select it instead
                if (piece && piece.player === turn && dice.includes(piece.type)) {
                    const moves = getLegalMoves(board, pos, turn, dice);
                    set({ selectedPosition: pos, legalMoves: moves });
                } else {
                    set({ selectedPosition: null, legalMoves: [] });
                }
            }
        }
    },

    movePiece: (to: Position) => {
        const { board, selectedPosition, turn, mode } = get();
        if (!selectedPosition) return;
        if (mode === 'online') {
            net.send({ t: 'move', from: selectedPosition, to });
            set({ selectedPosition: null, legalMoves: [] });
            return;
        }

        const newBoard = board.map(row => [...row]);
        const piece = newBoard[selectedPosition.row][selectedPosition.col];
        newBoard[to.row][to.col] = piece;
        newBoard[selectedPosition.row][selectedPosition.col] = null;

        // Check win condition
        const winner = isKingMissing(newBoard);
        if (winner) {
            set({ board: newBoard, winner, status: 'gameover', selectedPosition: null, legalMoves: [] });
            return;
        }

        // Switch turn
        set({
            board: newBoard,
            turn: turn === 'white' ? 'black' : 'white',
            status: 'rolling',
            dice: [],
            selectedPosition: null,
            legalMoves: [],
            canMove: true,
        });
    },

    skipTurn: () => {
        const { turn, mode, myColor, status, canMove } = get();
        if (mode === 'online') {
            if (turn === myColor && status === 'moving' && !canMove) net.send({ t: 'skip' });
            return;
        }
        set({
            turn: turn === 'white' ? 'black' : 'white',
            status: 'rolling',
            dice: [],
            selectedPosition: null,
            legalMoves: [],
            canMove: true,
        });
    },

    resetGame: () => {
        if (get().mode === 'online') return;
        set({ ...LOCAL_RESET });
    },
    };
});
