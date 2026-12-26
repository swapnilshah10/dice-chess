'use client';

import React from 'react';
import { useGameStore } from '../store/useGameStore';
import { Position } from '../types';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { inCheck } from '../lib/chessRules';
import { INITIAL_BOARD } from '../lib/constants';
import { replay } from '../lib/history';
import { getLegalMoves } from '../lib/gameLogic';

// Use filled variants for BOTH sides to achieve "fully filled" look, colored via CSS
// Use filled variants for BOTH sides to achieve "fully filled" look, colored via CSS

const PIECE_IMAGES: Record<string, string> = {
    'white-king': '/pieces/w-king.svg',
    'white-queen': '/pieces/w-queen.svg',
    'white-rook': '/pieces/w-rook.svg',
    'white-bishop': '/pieces/w-bishop.svg',
    'white-knight': '/pieces/w-knight.svg',
    'white-pawn': '/pieces/w-pawn.svg',
    'black-king': '/pieces/b-king.svg',
    'black-queen': '/pieces/b-queen.svg',
    'black-rook': '/pieces/b-rook.svg',
    'black-bishop': '/pieces/b-bishop.svg',
    'black-knight': '/pieces/b-knight.svg',
    'black-pawn': '/pieces/b-pawn.svg',
};

export const Board: React.FC = () => {
    const { board: liveBoard, turn: liveTurn, dice, status: liveStatus, selectedPosition: liveSel, legalMoves: liveLegal, selectPiece, myColor, mode, lastMove: liveLast, variant, pendingPromotion, choosePromotion, cancelPromotion, moves, viewIndex, castling, winner } = useGameStore();
    // Browsing history: show the replayed position, read-only (no selection, dots or live-only highlights).
    const viewing = viewIndex !== null;
    const steps = React.useMemo(() => (viewing ? replay(variant, INITIAL_BOARD, moves) : null), [viewing, variant, moves]);
    const at = viewing && steps ? steps[Math.min(viewIndex, steps.length - 1)] : null;
    const rec = viewing && viewIndex > 0 ? moves[viewIndex - 1] : null;
    const board = at ? at.board : liveBoard;
    const turn = at ? at.turn : liveTurn;
    const status = viewing ? 'rolling' : liveStatus;
    const selectedPosition = viewing ? null : liveSel;
    const legalMoves = viewing ? [] : liveLegal;
    const lastMove = viewing ? (rec && !rec.sk && rec.f && rec.t ? { from: rec.f, to: rec.t } : null) : liveLast;
    // Dice mode: the pieces the roll unlocks that have at least one legal move, for the side that can act now ("r-c" keys).
    const movable = React.useMemo(() => {
        const keys = new Set<string>();
        if (variant !== 'dice' || viewing || liveStatus !== 'moving' || winner) return keys;
        if (mode === 'online' && liveTurn !== myColor) return keys;
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
            const p = liveBoard[r][c];
            if (p && p.player === liveTurn && dice.includes(p.type) && getLegalMoves(liveBoard, { row: r, col: c }, liveTurn, dice, castling).length > 0) keys.add(`${r}-${c}`);
        }
        return keys;
    }, [variant, viewing, liveStatus, winner, mode, myColor, liveTurn, liveBoard, dice, castling]);
    // Normal chess: mark the king of the side to move when it is in check.
    let checkSq: Position | null = null;
    if (variant === 'chess' && (viewing ? !!at?.check : status !== 'gameover') && inCheck(board, turn)) {
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c]?.type === 'king' && board[r][c]?.player === turn) checkSq = { row: r, col: c };
    }
    // Black sees the board from their own side (rotated 180 degrees).
    const flipped = mode === 'online' && myColor === 'black';
    const order = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

    const isSquareDark = (r: number, c: number) => (r + c) % 2 === 1;

    const getSquareColor = (r: number, c: number, isSelected: boolean, isLegal: boolean, isLastMove: boolean) => {
        // Chess.com style colors
        const lightSquare = 'bg-[#eeeed2]';
        const darkSquare = 'bg-[#769656]';

        if (isSelected) return 'bg-[#bbc05c]'; // Selected piece
        if (isLastMove) return isSquareDark(r, c) ? 'bg-[#aaa23a]' : 'bg-[#cdd26a]';

        // For legal moves, we usually show a dot, but if we want to highlight the square:
        // if (isLegal) return 'ring-4 ring-black/10 inset'; 

        return isSquareDark(r, c) ? darkSquare : lightSquare;
    };

    return (
        <div className="select-none relative">
            <div className="grid grid-cols-8 border-4 border-[#312e2b] rounded-sm shadow-2xl overflow-hidden">
                {order.map((r, dr) =>
                    order.map((c, dc) => {
                        const piece = board[r][c];
                        const isSelected = selectedPosition?.row === r && selectedPosition?.col === c;
                        const isLegal = legalMoves.some((m) => m.row === r && m.col === c);
                        const isCapture = isLegal && piece; // Legal move onto a piece = capture

                        const canSelect =
                            status === 'moving' &&
                            piece?.player === turn &&
                            (variant === 'chess' || dice.includes(piece.type));

                        return (
                            <div
                                key={`${r}-${c}`}
                                onClick={() => selectPiece({ row: r, col: c })}
                                className={clsx(
                                    'w-[var(--dc-sq,min(calc((100vw-2.5rem)/8),5rem))] h-[var(--dc-sq,min(calc((100vw-2.5rem)/8),5rem))] flex items-center justify-center text-5xl sm:text-6xl cursor-pointer relative',
                                    getSquareColor(r, c, isSelected, isLegal, !!lastMove && ((lastMove.from.row === r && lastMove.from.col === c) || (lastMove.to.row === r && lastMove.to.col === c))),
                                    // Hover effect for valid pieces
                                    canSelect && !isSelected && 'hover:ring-[6px] hover:ring-black/10 hover:ring-inset',
                                    // Gold border: this piece matches the dice and can move.
                                    movable.has(`${r}-${c}`) && 'shadow-[inset_0_0_0_4px_#f7c631]'
                                )}
                            >
                                {/* Rank/File Coordinates (Chess.com style) */}
                                {dc === 0 && (
                                    <span className={clsx(
                                        "absolute top-0.5 left-1 text-[10px] font-bold",
                                        isSquareDark(r, c) ? "text-[#eeeed2]" : "text-[#769656]"
                                    )}>
                                        {8 - r}
                                    </span>
                                )}
                                {dr === 7 && (
                                    <span className={clsx(
                                        "absolute bottom-0.5 right-1 text-[10px] font-bold",
                                        isSquareDark(r, c) ? "text-[#eeeed2]" : "text-[#769656]"
                                    )}>
                                        {String.fromCharCode(97 + c)}
                                    </span>
                                )}

                                {piece && (
                                    <motion.div
                                        initial={{ scale: 0.8, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        className="w-full h-full flex items-center justify-center"
                                    >
                                        <img
                                            src={PIECE_IMAGES[`${piece.player}-${piece.type}`]}
                                            alt={`${piece.player} ${piece.type}`}
                                            width={64} height={64}
                                            className="w-[85%] h-[85%] object-contain drop-shadow-sm"
                                        />
                                    </motion.div>
                                )}

                                {checkSq?.row === r && checkSq?.col === c && (
                                    <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(235,64,52,0.85) 0%, rgba(235,64,52,0.45) 45%, rgba(235,64,52,0) 75%)' }} />
                                )}

                                {/* Legal Move Indicator (Dot) */}
                                {isLegal && !piece && (
                                    <div className="absolute w-[30%] h-[30%] bg-black/15 rounded-full" />
                                )}

                                {/* Capture Indicator (Ring) */}
                                {isCapture && (
                                    <div className="absolute inset-0 border-[6px] border-black/10 rounded-none" />
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {pendingPromotion && (
                <div className="absolute inset-0 z-30 bg-black/70 flex items-center justify-center p-3" role="dialog" aria-label="Choose promotion piece">
                    <div className="bg-[#262421] border border-[#403d39] rounded-xl p-4 text-center">
                        <p className="text-white font-bold mb-3">Promote to</p>
                        <div className="flex gap-2">
                            {(['queen', 'rook', 'bishop', 'knight'] as const).map(t => (
                                <button key={t} onClick={() => choosePromotion(t)} aria-label={t}
                                    className="w-16 h-16 rounded-lg bg-[#eeeed2] hover:bg-[#bbc05c] flex items-center justify-center transition-colors">
                                    <img src={PIECE_IMAGES[`${turn}-${t}`]} alt={t} width={64} height={64} className="w-[85%] h-[85%] object-contain" />
                                </button>
                            ))}
                        </div>
                        <button onClick={cancelPromotion} className="mt-3 text-sm text-[#989693] hover:text-white">Cancel</button>
                    </div>
                </div>
            )}
        </div>
    );
};
