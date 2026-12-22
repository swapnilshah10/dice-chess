import { Board, PieceType } from '../types';

export const INITIAL_BOARD: Board = [
    [
        { type: 'rook', player: 'black' },
        { type: 'knight', player: 'black' },
        { type: 'bishop', player: 'black' },
        { type: 'queen', player: 'black' },
        { type: 'king', player: 'black' },
        { type: 'bishop', player: 'black' },
        { type: 'knight', player: 'black' },
        { type: 'rook', player: 'black' },
    ],
    Array(8).fill({ type: 'pawn', player: 'black' }),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill(null),
    Array(8).fill({ type: 'pawn', player: 'white' }),
    [
        { type: 'rook', player: 'white' },
        { type: 'knight', player: 'white' },
        { type: 'bishop', player: 'white' },
        { type: 'queen', player: 'white' },
        { type: 'king', player: 'white' },
        { type: 'bishop', player: 'white' },
        { type: 'knight', player: 'white' },
        { type: 'rook', player: 'white' },
    ],
];

export const DICE_FACES: PieceType[] = ['pawn', 'pawn', 'pawn', 'rook', 'knight', 'bishop', 'queen', 'king'];
// Weighted dice? Or standard 6-sided? 
// User said "containing all the pieces". 
// Standard chess pieces: P, R, N, B, Q, K (6 types).
// A 6-sided die fits perfectly.
export const SIX_SIDED_DICE: PieceType[] = ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king'];
/** Free rerolls each player gets per game (not in the daily challenge, where everyone shares the same dice). */
export const REROLLS_PER_PLAYER = 3;

export interface TimePreset { id: string; label: string; base: number; inc: number } // seconds
export const TIME_PRESETS: TimePreset[] = [
    { id: 'none', label: 'No clock', base: 0, inc: 0 },
    { id: '1+0', label: '1 min', base: 60, inc: 0 },
    { id: '3+0', label: '3 min', base: 180, inc: 0 },
    { id: '3+2', label: '3 | 2', base: 180, inc: 2 },
    { id: '5+0', label: '5 min', base: 300, inc: 0 },
    { id: '10+0', label: '10 min', base: 600, inc: 0 },
    { id: '15+10', label: '15 | 10', base: 900, inc: 10 },
];
export const timePreset = (id: string): TimePreset => TIME_PRESETS.find(t => t.id === id) ?? TIME_PRESETS[0];
