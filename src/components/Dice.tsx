'use client';

import React from 'react';
import { TakebackButton, TakebackPrompt } from './Takeback';
import { DockActions, DrawPrompt } from './DrawResign';
import { useGameStore } from '../store/useGameStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Dices, Flag, Handshake, Trophy } from 'lucide-react';
import clsx from 'clsx';
import { inCheck } from '../lib/chessRules';
import { levelAfter } from '../lib/ladder';
import { ResultNote } from './Stats';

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
    const { dice, status, rollDice, turn, winner, canMove, skipTurn, mode, myColor, opponentConnected } = useGameStore();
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
                                    width={64} height={64}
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

/** Game-over overlay; rendered once from Game so it covers the whole screen. "View board" lets players study the final position. */
export const WinnerModal: React.FC = () => {
    const { winner, status, reason, mode, myColor, opponentConnected, iVotedRematch, rematchVotes, requestRematch, leaveOnline, resetGame, spectating, daily, createDaily, botLevel, createOnline } = useGameStore();
    const online = mode === 'online';
    const [hiddenFor, setHiddenFor] = React.useState<string | null>(null);
    const key = `${status}|${winner}|${reason}`;
    const open = status === 'gameover' && hiddenFor !== key;
    const primary = React.useRef<HTMLButtonElement>(null);
    React.useEffect(() => {
        const show = () => setHiddenFor(null);
        window.addEventListener('dicechess:result', show);
        return () => window.removeEventListener('dicechess:result', show);
    }, []);
    React.useEffect(() => {
        if (!open) return;
        primary.current?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setHiddenFor(key); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, key]);
    const won = online && !spectating ? winner === myColor : !!winner;
    const lost = online && !spectating && !!winner && winner !== myColor;
    const title = !winner ? 'Draw' : online && !spectating ? (won ? 'You win!' : 'You lose') : `${winner === 'white' ? 'White' : 'Black'} wins!`;
    // Computer ladder: a win offers the next level first, and the rematch stays right below it.
    const beat = online && won && !daily ? botLevel : null;
    const nextLevel = beat && levelAfter(beat);
    const Icon = !winner ? Handshake : lost ? Flag : Trophy;
    const tone = !winner ? 'text-[#c3c0bb]' : lost ? 'text-[#fa7369]' : 'text-[#f7c631]';
    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-x-0 top-0 h-dvh z-50 bg-black/80 flex items-center justify-center p-4"
                    role="dialog" aria-modal="true" aria-labelledby="gameover-title"
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 16 }}
                        animate={{ scale: 1, y: 0 }}
                        className="dc-result bg-[#262421] p-6 sm:p-8 rounded-xl border border-[#403d39] text-center max-w-sm w-full shadow-2xl"
                    >
                        <Icon className={clsx('w-14 h-14 mx-auto mb-3', tone)} aria-hidden />
                        <h2 id="gameover-title" className="text-3xl font-black text-white mb-1">{title}</h2>
                        <p className="text-gray-400 mb-6">{reason ?? (winner ? '' : 'Draw')}</p>
                        {online && botLevel && !spectating && <ResultNote />}
                        {beat && <p className="-mt-4 mb-5 font-bold text-[#a3d16a]">{nextLevel ? <>You beat <span className="capitalize">{beat}</span>. Ready for <span className="capitalize">{nextLevel}</span>?</> : 'You beat Hard, the top level!'}</p>}
                        <div className="space-y-2">
                            {spectating ? (
                                <button ref={primary} onClick={leaveOnline} className="w-full min-h-12 py-3 rounded-lg font-bold text-lg bg-[#4a7a24] text-white hover:bg-[#3f6a1e]">Stop watching</button>
                            ) : daily ? (
                                <button ref={primary} onClick={() => { leaveOnline(); createDaily(); }} className="w-full min-h-12 py-3 rounded-lg font-bold text-lg bg-[#4a7a24] text-white hover:bg-[#3f6a1e]">{won ? 'Try for fewer moves' : 'Try again'}</button>
                            ) : online ? (<>
                                {nextLevel && <button ref={primary} onClick={() => createOnline(nextLevel)} className="w-full min-h-12 py-3 rounded-lg font-bold text-lg bg-[#4a7a24] text-white hover:bg-[#3f6a1e]">Play <span className="capitalize">{nextLevel}</span> next</button>}
                                <button
                                    ref={nextLevel ? undefined : primary}
                                    onClick={requestRematch}
                                    disabled={iVotedRematch}
                                    className={clsx('w-full min-h-12 py-3 rounded-lg font-bold text-lg text-white disabled:bg-[#403d39] disabled:text-[#989693] shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:translate-y-[4px] active:shadow-none transition-all', nextLevel ? 'bg-[#403d39] hover:bg-[#4a4743]' : 'bg-[#4a7a24] hover:bg-[#3f6a1e]')}
                                >
                                    {iVotedRematch ? (opponentConnected ? 'Waiting for opponent…' : 'Opponent left') : rematchVotes > 0 && !botLevel ? 'Accept rematch' : 'Rematch (swap colours)'}
                                </button>
                            </>) : (
                                <button
                                    ref={primary}
                                    onClick={resetGame}
                                    className="w-full min-h-12 py-3 rounded-lg font-bold text-lg bg-[#4a7a24] text-white hover:bg-[#3f6a1e] shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:translate-y-[4px] active:shadow-none transition-all"
                                >
                                    New game
                                </button>
                            )}
                            <button onClick={() => setHiddenFor(key)} className="w-full min-h-11 rounded-lg font-bold text-gray-200 border border-[#403d39] hover:bg-[#3d3b39]">View board</button>
                            {online && !spectating && <button onClick={leaveOnline} className="w-full min-h-11 text-[#989693] hover:text-white">Leave game</button>}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

/** Mobile-only bottom dock: turn, dice and the Roll / Skip button stay on screen without scrolling. */
const AUTO_ROLL_MS = 0;
const AUTO_ROLL_KEY = 'dicechess-autoroll';
/** Auto-roll preference: on by default, remembered in this browser. */
function useAutoRollSetting(): [boolean | null, (v: boolean) => void] {
    // null until the saved choice is read, so an opted-out player is never auto-rolled on first render.
    const [on, setOn] = React.useState<boolean | null>(null);
    React.useEffect(() => { try { setOn(localStorage.getItem(AUTO_ROLL_KEY) !== '0'); } catch { setOn(true); /* private mode */ } }, []);
    const set = (v: boolean) => { setOn(v); try { localStorage.setItem(AUTO_ROLL_KEY, v ? '1' : '0'); } catch { /* ignore */ } };
    return [on, set];
}

export const DiceDock: React.FC = () => {
    const variant = useGameStore(s => s.variant);
    return variant === 'chess' ? <ChessDock /> : <DiceDockInner />;
};

const DiceDockInner: React.FC = () => {
    const { dice, status, rollDice, rerollDice, rerolls, turn, winner, canMove, skipTurn, mode, myColor, room, opponentConnected, daily, netBusy } = useGameStore();
    const [copied, setCopied] = React.useState(false);
    const online = mode === 'online';
    const myTurn = !online || turn === myColor;
    const waiting = online && !winner && !opponentConnected;
    // Reroll before you move (also when the roll leaves no legal move). Not offered in the daily challenge, where the dice are fixed.
    const rerollButton = status === 'moving' && !winner && myTurn && !daily && rerolls[turn] > 0 && (
        <button onClick={rerollDice} className="shrink-0 h-14 px-3 rounded-lg font-bold text-sm bg-[#403d39] text-white hover:bg-[#4a4743] shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-[4px] transition-all">
            Reroll ({rerolls[turn]})
        </button>
    );
    const [autoRoll, setAutoRoll] = useAutoRollSetting();
    // Roll for the player as soon as their roll phase starts (0 ms = next tick).
    React.useEffect(() => {
        if (autoRoll !== true || status !== 'rolling' || winner || !myTurn || waiting) return;
        const id = setTimeout(rollDice, AUTO_ROLL_MS);
        return () => clearTimeout(id);
    }, [autoRoll, status, winner, myTurn, waiting, turn, rollDice]);
    const link = typeof window !== 'undefined' && room ? `${window.location.origin}/?room=${room}` : '';
    const copy = async () => {
        try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
    };
    const btn = 'w-full h-14 rounded-lg font-bold text-lg shadow-[0_4px_0_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-[4px] transition-all';

    return (
        <div className="dc-dock fixed bottom-0 inset-x-0 lg:inset-x-auto lg:left-auto lg:right-[max(1rem,calc((100vw-80rem)/2+1rem))] lg:w-[400px] lg:rounded-t-xl lg:border-x z-40 bg-[#262421] border-t border-[#3d3b39] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className={clsx(
                        'w-6 h-6 rounded flex items-center justify-center text-xs font-bold border-2',
                        turn === 'white' ? 'bg-white text-black border-white' : 'bg-black text-white border-gray-600'
                    )}>{turn === 'white' ? 'W' : 'B'}</div>
                    <span className="text-gray-200 font-bold text-sm">
                        {online && !myColor ? (netBusy ? 'Game not started' : 'Connecting…') : online ? (myTurn ? 'Your Turn' : "Opponent's Turn") : turn === 'white' ? "White's Turn" : "Black's Turn"}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {online && myColor && <span className="text-xs text-[#989693]">You: {myColor === 'white' ? 'White' : 'Black'}</span>}
                    <label className="flex items-center gap-1.5 text-sm text-[#989693] cursor-pointer select-none min-h-9 px-1" title="Roll the dice automatically at the start of your turn">
                        <input type="checkbox" checked={autoRoll !== false} onChange={e => setAutoRoll(e.target.checked)} className="accent-[#4a7a24] w-4 h-4" />
                        Auto-roll
                    </label>
                    <TakebackButton />
                </div>
            </div>
            <TakebackPrompt />
            <DrawPrompt />
            <div className="dc-dockrow flex items-center gap-2">
                <div className="flex gap-1.5 shrink-0" aria-live="polite">
                    {[0, 1, 2].map(i => dice[i] ? (
                        <motion.div
                            key={`${status}-${i}-${dice[i]}`}
                            initial={{ rotateX: 180, opacity: 0 }}
                            animate={{ rotateX: 0, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 250, damping: 20, delay: i * 0.1 }}
                            className="w-14 h-14 bg-[#312e2b] rounded-lg flex items-center justify-center border border-[#403d39]"
                        >
                            <img src={PIECE_IMAGES[`${turn}-${dice[i]}`]} alt={dice[i]} width={64} height={64} className="w-[80%] h-[80%] object-contain" />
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
                            <div className={clsx(btn, 'flex items-center justify-center bg-[#403d39] text-[#989693] text-sm text-center leading-tight shadow-none')}>{netBusy ? 'Game not started' : 'Connecting…'}</div>
                        )
                    ) : online && !winner && !myTurn ? (
                        <div className={clsx(btn, 'flex items-center justify-center bg-[#403d39] text-[#989693] text-sm text-center leading-tight shadow-none')}>
                            {status === 'rolling' ? 'Opponent is rolling…' : 'Opponent is moving…'}
                        </div>
                    ) : status === 'moving' && !canMove && !winner ? (
                        <div className="flex gap-2">
                            {rerollButton}
                            <button onClick={skipTurn} className={clsx(btn, 'flex-1 min-w-0 bg-[#fa7369] text-white hover:bg-[#e65a50]')}>Skip Turn</button>
                        </div>
                    ) : (
                        <div className="flex gap-2">
                            {rerollButton}
                            <button
                                onClick={rollDice}
                                disabled={status !== 'rolling' || !!winner}
                                className={clsx(btn, 'flex-1 min-w-0 flex items-center justify-center gap-2',
                                    status === 'rolling' && !winner ? 'bg-[#4a7a24] text-white hover:bg-[#3f6a1e]' : 'bg-[#403d39] text-[#75726f] cursor-not-allowed shadow-none',
                                    rerollButton && 'text-sm leading-tight sm:whitespace-nowrap')}
                            >
                                {winner ? 'Game Over' : status === 'rolling' ? 'Roll Dice' : 'Make a Move'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            {status === 'moving' && !canMove && !winner && myTurn && <p className="text-center text-[#fa7369] font-bold text-xs mt-1.5">No legal moves for this roll</p>}
            <DockActions />
        </div>
    );
};

function useChessInfo() {
    const { board, turn, status, mode, myColor, opponentConnected, room, netBusy } = useGameStore();
    const online = mode === 'online';
    const myTurn = !online || turn === myColor;
    const over = status === 'gameover';
    const check = !over && inCheck(board, turn);
    const waiting = online && !over && !opponentConnected;
    const label = online && !myColor ? (netBusy ? 'Game not started' : 'Connecting…') : online ? (myTurn ? 'Your move' : "Opponent's move") : turn === 'white' ? "White's move" : "Black's move";
    return { online, myTurn, over, check, waiting, label, room, turn, myColor, netBusy };
}

/** Desktop sidebar card for normal chess (no dice): whose move, check warning, resign. */
export const ChessPanel: React.FC = () => {
    const { over, check, waiting, label, turn, online } = useChessInfo();
    return (
        <div className="flex flex-col gap-4 w-full max-w-md bg-[#262421] p-6 rounded-lg shadow-lg border border-[#3d3b39]">
            <div className="flex items-center gap-3">
                <div className={clsx('w-8 h-8 rounded-md flex items-center justify-center text-lg font-bold border-2',
                    turn === 'white' ? 'bg-white text-black border-white' : 'bg-black text-white border-gray-600')}>
                    {turn === 'white' ? 'W' : 'B'}
                </div>
                <span className="text-gray-200 font-bold text-lg">{over ? 'Game over' : label}</span>
                {check && <span className="ml-auto text-[#fa7369] font-bold text-sm">Check!</span>}
            </div>
            {waiting && <p className="text-[#989693] text-sm">Waiting for opponent… share the invite link.</p>}
            <DrawPrompt />
            <DockActions />
            {!online && !over && <p className="text-xs text-[#989693]">Two players share this screen. Pawns promote to the piece you pick.</p>}
        </div>
    );
};

/** Mobile bottom dock for normal chess. */
export const ChessDock: React.FC = () => {
    const { over, check, waiting, label, room, turn, myColor, online, netBusy } = useChessInfo();
    const [copied, setCopied] = React.useState(false);
    const link = typeof window !== 'undefined' && room ? `${window.location.origin}/?room=${room}` : '';
    const copy = async () => {
        try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
    };
    return (
        <div className="dc-dock fixed bottom-0 inset-x-0 lg:inset-x-auto lg:left-auto lg:right-[max(1rem,calc((100vw-80rem)/2+1rem))] lg:w-[400px] lg:rounded-t-xl lg:border-x z-40 bg-[#262421] border-t border-[#3d3b39] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className={clsx('w-6 h-6 rounded flex items-center justify-center text-xs font-bold border-2',
                        turn === 'white' ? 'bg-white text-black border-white' : 'bg-black text-white border-gray-600')}>{turn === 'white' ? 'W' : 'B'}</div>
                    <span className="text-gray-200 font-bold text-sm">{over ? 'Game over' : label}</span>
                    {check && <span className="text-[#fa7369] font-bold text-sm">Check!</span>}
                </div>
                <div className="flex items-center gap-2">
                    {online && myColor && <span className="text-xs text-[#989693]">You: {myColor === 'white' ? 'White' : 'Black'}</span>}
                    <TakebackButton />
                </div>
            </div>
            <TakebackPrompt />
            <DrawPrompt />
            {waiting ? (
                <button onClick={copy} disabled={!link} className="w-full h-12 rounded-lg font-bold text-base bg-[#4a7a24] text-white disabled:bg-[#403d39] disabled:text-[#989693]">
                    {link ? (copied ? 'Link copied' : 'Copy invite link') : netBusy ? 'Game not started' : 'Connecting…'}
                </button>
            ) : (
                <DockActions />
            )}
        </div>
    );
};
