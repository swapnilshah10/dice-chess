'use client';

import React from 'react';
import { useGameStore } from '../store/useGameStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Dices, SkipForward } from 'lucide-react';
import clsx from 'clsx';
import { PieceType } from '../types';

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

export const Dice: React.FC = () => {
    const { dice, status, rollDice, turn, winner, canMove, skipTurn, mode, myColor, opponentConnected, rematchVotes, iVotedRematch, requestRematch, leaveOnline } = useGameStore();
    const online = mode === 'online';
    const myTurn = !online || turn === myColor;

    return (
        <div className="flex flex-col items-center gap-6 w-full max-w-md bg-[#262421] p-6 rounded-lg shadow-lg border border-[#3d3b39]">

            {/* Header / Turn Info */}
            <div className="w-full flex items-center justify-between border-b border-[#3d3b39] pb-4">
                <div className="flex items-center gap-3">
                    <div className={clsx(
                        "w-8 h-8 rounded-md flex items-center justify-center text-lg font-bold border-2",
                        turn === 'white' ? "bg-white text-black border-white" : "bg-black text-white border-gray-600"
                    )}>
                        {turn === 'white' ? 'W' : 'B'}
                    </div>
                    <span className="text-gray-200 font-bold text-lg">
                        {online ? (myTurn ? 'Your Turn' : "Opponent's Turn") : turn === 'white' ? "White's Turn" : "Black's Turn"}
                    </span>
                </div>
                {status === 'rolling' && !winner && myTurn && (
                    <span className="text-[#a3d16a] text-sm font-bold">Ready to Roll</span>
                )}
            </div>

            {/* Dice Container */}
            <div className="flex gap-3 justify-center py-2 min-h-[90px]">
                <AnimatePresence mode='wait'>
                    {dice.length > 0 ? (
                        dice.map((face, i) => (
                            <motion.div
                                key={`${status}-${i}`}
                                initial={{ rotateX: 180, opacity: 0, y: -10 }}
                                animate={{ rotateX: 0, opacity: 1, y: 0 }}
                                transition={{ type: "spring", stiffness: 250, damping: 20, delay: i * 0.1 }}
                                className="w-20 h-20 bg-[#312e2b] rounded-lg flex items-center justify-center shadow-md border border-[#403d39]"
                            >
                                <img
                                    src={PIECE_IMAGES[`${turn}-${face}`]}
                                    alt={face}
                                    className="w-[80%] h-[80%] object-contain drop-shadow-sm"
                                />
                            </motion.div>
                        ))
                    ) : (
                        <div className="flex items-center text-[#a9a6a1] gap-2">
                            <Dices className="w-6 h-6" />
                            <span className="font-medium">Roll to see available pieces</span>
                        </div>
                    )}
                </AnimatePresence>
            </div>

            {/* Action Button */}
            <div className="w-full">
                {online && !winner && (!opponentConnected || !myTurn) ? (
                    <div className="w-full py-4 rounded-lg font-bold text-lg text-center bg-[#403d39] text-[#989693]">
                        {!opponentConnected ? 'Waiting for opponent…' : status === 'rolling' ? 'Opponent is rolling…' : 'Opponent is moving…'}
                    </div>
                ) : status === 'moving' && !canMove ? (
                    <div className="space-y-3">
                        <div className="text-center text-[#fa7369] font-bold text-sm">
                            No legal moves available
                        </div>
                        <button
                            onClick={skipTurn}
                            className="w-full py-4 rounded-lg font-bold text-xl shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-[4px] transition-all bg-[#fa7369] text-white hover:bg-[#e65a50]"
                        >
                            Skip Turn
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={rollDice}
                        disabled={status !== 'rolling' || !!winner}
                        className={clsx(
                            'w-full py-4 rounded-lg font-bold text-xl shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-[4px] transition-all flex items-center justify-center gap-3',
                            status === 'rolling' && !winner
                                ? 'bg-[#4a7a24] text-white hover:bg-[#3f6a1e]'
                                : 'bg-[#403d39] text-[#75726f] cursor-not-allowed'
                        )}
                    >
                        {winner ? 'Game Over' : status === 'rolling' ? 'Roll Dice' : 'Make a Move'}
                    </button>
                )}
            </div>
        </div>
    );
};

/** Game-over overlay; rendered once from Game so it covers the whole screen. */
export const WinnerModal: React.FC = () => {
    const { winner, mode, myColor, opponentConnected, iVotedRematch, rematchVotes, requestRematch, leaveOnline } = useGameStore();
    const online = mode === 'online';
    return (
        <>
        {/* Winner Modal Overlay */}
        <AnimatePresence>
            {winner && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ scale: 0.8, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        className="bg-[#262421] p-8 rounded-xl border border-[#403d39] text-center max-w-sm w-full shadow-2xl"
                    >
                        <div className="text-6xl mb-4">🏆</div>
                        <h2 className="text-3xl font-black text-white mb-2">{winner.toUpperCase()} WINS!</h2>
                        <p className="text-gray-400 mb-6">
                            {online ? (winner === myColor ? 'You captured the King!' : 'Your King was captured.') : 'The King has been captured.'}
                        </p>
                        {online ? (
                            <div className="space-y-3">
                                <button
                                    onClick={requestRematch}
                                    disabled={iVotedRematch}
                                    className="w-full py-3 rounded-lg font-bold text-lg bg-[#4a7a24] text-white hover:bg-[#3f6a1e] disabled:bg-[#403d39] disabled:text-[#989693] shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:translate-y-[4px] active:shadow-none transition-all"
                                >
                                    {iVotedRematch ? (opponentConnected ? 'Waiting for opponent…' : 'Opponent left') : rematchVotes > 0 ? 'Accept Rematch' : 'Rematch (swap colours)'}
                                </button>
                                <button onClick={leaveOnline} className="w-full py-2 text-[#989693] hover:text-white">Leave game</button>
                            </div>
                        ) : (
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full py-3 rounded-lg font-bold text-lg bg-[#4a7a24] text-white hover:bg-[#3f6a1e] shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:translate-y-[4px] active:shadow-none transition-all"
                        >
                            New Game
                        </button>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
        </>
    );
};

/** Mobile-only bottom dock: turn, dice and the Roll / Skip button stay on screen without scrolling. */
export const DiceDock: React.FC = () => {
    const { dice, status, rollDice, turn, winner, canMove, skipTurn, mode, myColor, room, opponentConnected } = useGameStore();
    const [copied, setCopied] = React.useState(false);
    const online = mode === 'online';
    const myTurn = !online || turn === myColor;
    const waiting = online && !winner && !opponentConnected;
    const link = typeof window !== 'undefined' && room ? `${window.location.origin}/?room=${room}` : '';
    const copy = async () => {
        try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
    };
    const btn = 'w-full h-14 rounded-lg font-bold text-lg shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-[4px] transition-all';

    return (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#262421] border-t border-[#3d3b39] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className={clsx(
                        'w-6 h-6 rounded flex items-center justify-center text-xs font-bold border-2',
                        turn === 'white' ? 'bg-white text-black border-white' : 'bg-black text-white border-gray-600'
                    )}>{turn === 'white' ? 'W' : 'B'}</div>
                    <span className="text-gray-200 font-bold text-sm">
                        {online ? (myTurn ? 'Your Turn' : "Opponent's Turn") : turn === 'white' ? "White's Turn" : "Black's Turn"}
                    </span>
                </div>
                {online && myColor && <span className="text-xs text-[#989693]">You: {myColor === 'white' ? 'White' : 'Black'}</span>}
            </div>
            <div className="flex items-center gap-2">
                <div className="flex gap-1.5 shrink-0" aria-live="polite">
                    {[0, 1, 2].map(i => dice[i] ? (
                        <motion.div
                            key={`${status}-${i}-${dice[i]}`}
                            initial={{ rotateX: 180, opacity: 0 }}
                            animate={{ rotateX: 0, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 250, damping: 20, delay: i * 0.1 }}
                            className="w-14 h-14 bg-[#312e2b] rounded-lg flex items-center justify-center border border-[#403d39]"
                        >
                            <img src={PIECE_IMAGES[`${turn}-${dice[i]}`]} alt={dice[i]} className="w-[80%] h-[80%] object-contain" />
                        </motion.div>
                    ) : (
                        <div key={`empty-${i}`} className="w-14 h-14 rounded-lg border border-dashed border-[#403d39] flex items-center justify-center text-[#5c5a57]">
                            <Dices className="w-5 h-5" />
                        </div>
                    ))}
                </div>
                <div className="flex-1 min-w-0">
                    {waiting ? (
                        link ? (
                            <button onClick={copy} className={clsx(btn, 'bg-[#4a7a24] text-white text-base')}>{copied ? 'Link copied' : 'Copy invite link'}</button>
                        ) : (
                            <div className={clsx(btn, 'flex items-center justify-center bg-[#403d39] text-[#989693] text-sm shadow-none')}>Connecting…</div>
                        )
                    ) : online && !winner && !myTurn ? (
                        <div className={clsx(btn, 'flex items-center justify-center bg-[#403d39] text-[#989693] text-sm text-center leading-tight shadow-none')}>
                            {status === 'rolling' ? 'Opponent is rolling…' : 'Opponent is moving…'}
                        </div>
                    ) : status === 'moving' && !canMove && !winner ? (
                        <button onClick={skipTurn} className={clsx(btn, 'bg-[#fa7369] text-white hover:bg-[#e65a50]')}>Skip Turn</button>
                    ) : (
                        <button
                            onClick={rollDice}
                            disabled={status !== 'rolling' || !!winner}
                            className={clsx(btn, 'flex items-center justify-center gap-2',
                                status === 'rolling' && !winner ? 'bg-[#4a7a24] text-white hover:bg-[#3f6a1e]' : 'bg-[#403d39] text-[#75726f] cursor-not-allowed shadow-none')}
                        >
                            {winner ? 'Game Over' : status === 'rolling' ? 'Roll Dice' : 'Make a Move'}
                        </button>
                    )}
                </div>
            </div>
            {status === 'moving' && !canMove && !winner && myTurn && <p className="text-center text-[#fa7369] font-bold text-xs mt-1.5">No legal moves for this roll</p>}
        </div>
    );
};
