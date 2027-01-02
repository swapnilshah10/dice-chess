import { embedHost, ident } from '../lib/identity';
import { recordWin } from '../lib/ladder';
import { recordOnce, showResult } from '../lib/stats';
import { create } from 'zustand';
import { GameState, Player, Position, PieceType, Variant } from '../types';
import { INITIAL_BOARD, REROLLS_PER_PLAYER, SIX_SIDED_DICE, timePreset } from '../lib/constants';
import { applyDiceMove, getLegalMoves, isKingMissing, hasAnyLegalMoves, openingDice } from '../lib/gameLogic';
import { applyMove, findLegalMove, INITIAL_CASTLING, legalMovesFrom, needsPromotion, outcome, type ChessPos } from '../lib/chessRules';
import { takebackSteps, undoState, type MoveRec } from '../lib/history';
import * as net from '../lib/online';
import { engineReady, engineRunning, pickMove } from '../lib/engine';
import type { BotLevel, ServerMsg } from '../lib/protocol';

// A new game or join that gets no answer from the server within this time is stopped and reported.
const CONNECT_TIMEOUT_MS = 8000;
const other = (p: Player): Player => (p === 'white' ? 'black' : 'white');

// Fresh local game for a variant + clock preset. Normal chess has no rolling phase, so it starts in 'moving'.
const localReset = (variant: Variant, timeId: string) => {
    const base = timePreset(timeId).base * 1000;
    return {
        board: INITIAL_BOARD,
        turn: 'white' as Player,
        dice: [] as PieceType[],
        status: (variant === 'chess' ? 'moving' : 'rolling') as 'moving' | 'rolling',
        winner: null as Player | null,
        selectedPosition: null as Position | null,
        legalMoves: [] as Position[],
        canMove: true,
        rerolls: { white: REROLLS_PER_PLAYER, black: REROLLS_PER_PLAYER } as Record<Player, number>,
        castling: { ...INITIAL_CASTLING },
        ep: null as Position | null,
        halfmove: 0,
        reason: null as string | null,
        pendingPromotion: null as { from: Position; to: Position } | null,
        moves: [] as MoveRec[],
        takeback: null as Player | null,
        draw: null as Player | null,
        reaction: null as { n: number; from: Player; id: number } | null,
        viewIndex: null as number | null,
        lastMove: null as { from: Position; to: Position } | null,
        clock: base ? { white: base, black: base, active: null as Player | null, at: Date.now() } : null,
    };
};
// Three dice for the side to move, drawn only from piece types it still has on the board ("smart dice").
const drawDice = (board: GameState['board'], turn: Player): PieceType[] => {
    const types = new Set<PieceType>();
    board.forEach(row => row.forEach(piece => { if (piece && piece.player === turn) types.add(piece.type); }));
    const pool = types.size > 0 ? Array.from(types) : SIX_SIDED_DICE; // no pieces left (game should be over): fall back to all six
    return [0, 1, 2].map(() => pool[Math.floor(Math.random() * pool.length)]);
};
const chessPosOf = (s: { board: GameState['board']; turn: Player; castling: GameState['castling']; ep: Position | null; halfmove: number }): ChessPos =>
    ({ board: s.board, turn: s.turn, castling: s.castling, ep: s.ep, halfmove: s.halfmove });
const ONLINE_RESET = {
    mode: 'local' as const, myColor: null, room: null, connection: 'idle' as const,
    opponentConnected: false, rematchVotes: 0, iVotedRematch: false, netError: null, netBusy: false, botLevel: null as BotLevel | null,
    spectating: false, watchers: 0, watchId: null as string | null,
    players: { white: null, black: null } as GameState['players'],
    daily: null as string | null,
};

export const useGameStore = create<GameState>((set, get) => {
    // Local clock helpers (online, the server owns the clock).
    const startLocalClock = () => {
        const { mode, clock } = get();
        if (mode === 'local' && clock && !clock.active) set({ clock: { ...clock, active: get().turn, at: Date.now() } });
    };
    // End of a local turn: charge the mover, add the increment, hand the clock to the other side.
    const switchLocalClock = (): GameState['clock'] => {
        const { clock, timeId } = get();
        if (!clock) return null;
        const now = Date.now();
        const c = { ...clock };
        if (c.active) { c[c.active] = c[c.active] - (now - c.at) + timePreset(timeId).inc * 1000; }
        c.active = c.active ? other(c.active) : null;
        c.at = now;
        return c;
    };
    const stopLocalClock = (): GameState['clock'] => {
        const { clock } = get();
        if (!clock) return null;
        const now = Date.now();
        const c = { ...clock };
        if (c.active) c[c.active] = Math.max(0, c[c.active] - (now - c.at));
        return { ...c, active: null, at: now };
    };
    const highlightMoves = (pos: Position): Position[] => {
        const s = get();
        return s.variant === 'chess' ? legalMovesFrom(chessPosOf(s), pos) : getLegalMoves(s.board, pos, s.turn, s.dice, s.castling);
    };
    const canPick = (pos: Position): boolean => {
        const s = get();
        const piece = s.board[pos.row][pos.col];
        return !!piece && piece.player === s.turn && (s.variant === 'chess' || s.dice.includes(piece.type));
    };

    // Plays a move that the UI has already validated (promotion piece chosen if needed).
    const executeMove = (from: Position, to: Position, promo?: 'queen' | 'rook' | 'bishop' | 'knight') => {
        const s = get();
        if (s.mode === 'online') {
            net.send({ t: 'move', from, to, ...(promo ? { promo } : {}) });
            set({ selectedPosition: null, legalMoves: [], pendingPromotion: null });
            return;
        }
        if (s.variant === 'chess') {
            const m = findLegalMove(chessPosOf(s), from, to, promo);
            if (!m) return;
            const r = applyMove(chessPosOf(s), m);
            const o = outcome(r.pos);
            set({
                moves: [...s.moves, { c: s.turn, f: from, t: to, ...(m.promo ? { pr: m.promo } : {}), d: [] }], viewIndex: null,
                board: r.pos.board, turn: r.pos.turn, castling: r.pos.castling, ep: r.pos.ep, halfmove: r.pos.halfmove,
                lastMove: { from, to }, selectedPosition: null, legalMoves: [], pendingPromotion: null,
                ...(o.over
                    ? { status: 'gameover' as const, winner: o.winner, reason: o.reason, clock: stopLocalClock() }
                    : { clock: switchLocalClock() }),
            });
            return;
        }
        const pr = needsPromotion(s.board, from, to) ? (promo ?? 'queen') : undefined;
        const dm = applyDiceMove(s.board, s.castling, from, to, pr);
        const newBoard = dm.board;
        const rec = { c: s.turn, f: from, t: to, ...(pr ? { pr } : {}), d: [...s.dice] };
        const winner = isKingMissing(newBoard);
        if (winner) {
            set({ moves: [...s.moves, rec], viewIndex: null, board: newBoard, castling: dm.castling, winner, reason: 'King captured', status: 'gameover', lastMove: { from, to }, selectedPosition: null, legalMoves: [], pendingPromotion: null, clock: stopLocalClock() });
            return;
        }
        set({
            moves: [...s.moves, rec], viewIndex: null,
            board: newBoard, castling: dm.castling, turn: other(s.turn), status: 'rolling', dice: [], lastMove: { from, to },
            selectedPosition: null, legalMoves: [], pendingPromotion: null, canMove: true, clock: switchLocalClock(),
        });
    };

    let lastHello: { hello: Parameters<typeof net.connect>[1]; room: string | null } | null = null;
    let attempt = 0;
    const startNet = (hello: Parameters<typeof net.connect>[1], room: string | null) => {
        lastHello = { hello, room };
        const mine = ++attempt;
        // No clock until the server sends one: the local clock choice does not apply to computer, daily or joined games.
        set({ ...localReset(get().variant, get().timeId), ...ONLINE_RESET, mode: 'online', room, connection: 'connecting', clock: null });
        setTimeout(() => {
            const s = get();
            if (mine !== attempt || s.mode !== 'online' || s.myColor || s.spectating || s.netError) return;
            net.disconnect();
            set({ ...localReset(s.variant, s.timeId), ...ONLINE_RESET, mode: 'online', clock: null, netError: 'Could not reach the game server.', netBusy: true });
        }, CONNECT_TIMEOUT_MS);
        net.connect({
            onStatus: st => {
                if (st === 'open') set({ connection: 'online' });
                else if (st === 'connecting') set(s => ({ connection: s.myColor ? 'reconnecting' : 'connecting' }));
                else set({ connection: 'reconnecting', opponentConnected: false });
            },
            onMessage: (m: ServerMsg) => {
                if (m.t === 'joined') {
                    net.saveSession({ room: m.room, token: m.token });
                    net.setHello({ t: 'join', room: m.room, token: m.token, ...ident() });
                    set(s => ({ myColor: m.color, room: m.room, netError: null, iVotedRematch: s.myColor !== m.color ? false : s.iVotedRematch }));
                    try { window.history.replaceState(null, '', `?room=${m.room}`); } catch { /* ignore */ }
                    // The server lets this browser pick the computer's moves. Until the engine is ready (or when it cannot run), the server does it.
                    if (m.engine) void engineReady().then(ok => { if (ok && mine === attempt) net.send({ t: 'engine', ok }); });
                } else if (m.t === 'think') {
                    void pickMove(m).then(best => {
                        if (best === undefined || mine !== attempt) return;
                        net.send(best === 'broken' ? { t: 'engine', ok: false } : { t: 'engine_move', id: m.id, best });
                    });
                } else if (m.t === 'watching') {
                    set({ spectating: true, netError: null, room: null });
                } else if (m.t === 'state') {
                    const x = m.s;
                    if (x.bot && !x.daily && !x.spectator && x.status === 'gameover' && x.winner === x.you) recordWin(x.variant, x.bot);
                    if (x.status !== 'gameover') showResult(false);
                    else if (x.bot && x.you && !x.spectator) {
                        const turns = x.moves.filter(t => t.c === x.you).length; // given up before the first move: not a game
                        if (turns) recordOnce(`${x.room}|${x.you}|${x.moves.length}`, x.winner === x.you ? 'win' : x.winner ? 'loss' : 'draw', x.bot, turns, x.reason === 'Resignation' ? null : x.daily);
                    }
                    set(s => ({
                        spectating: x.spectator, watchers: x.watchers, watchId: x.watchId, players: x.players, daily: x.daily,
                        board: x.board, turn: x.turn, dice: x.dice, status: x.status, winner: x.winner, canMove: x.canMove, rerolls: x.rerolls,
                        botLevel: x.bot, opponentConnected: x.opponentConnected, rematchVotes: x.rematchVotes, lastMove: x.lastMove,
                        variant: x.variant, timeId: x.timeId, castling: x.castling, ep: x.ep, halfmove: x.halfmove, reason: x.reason,
                        clock: x.clock ? { ...x.clock, at: Date.now() } : null, pendingPromotion: null,
                        moves: x.moves, takeback: x.takeback, draw: x.draw,
                        viewIndex: s.viewIndex !== null && s.viewIndex < x.moves.length ? s.viewIndex : null,
                        iVotedRematch: x.status === 'gameover' ? s.iVotedRematch : false,
                        selectedPosition: null, legalMoves: [],
                    }));
                } else if (m.t === 'reaction') {
                    const id = Date.now();
                    set({ reaction: { n: m.n, from: m.from, id } });
                    setTimeout(() => set(s => (s.reaction?.id === id ? { reaction: null } : {})), 2600);
                } else if (m.t === 'error') {
                    if (m.code === 'busy' && !get().myColor && !get().spectating) {
                        // A new game was refused (too many open games on this network, rate limit, server full): say so and stop, instead of sitting on "Connecting".
                        net.disconnect();
                        set({ ...localReset(get().variant, get().timeId), ...ONLINE_RESET, mode: 'online', clock: null, netError: /open games/.test(m.msg) ? 'Too many games are already open on this network.' : m.msg, netBusy: true });
                    } else if (m.code === 'no_room' || m.code === 'full') {
                        net.disconnect();
                        set({ ...localReset(get().variant, get().timeId), ...ONLINE_RESET, mode: 'online', clock: null, netError: m.msg });
                    } else {
                        set({ netError: m.msg });
                        setTimeout(() => set(s => (s.netError === m.msg ? { netError: null } : {})), 2500);
                    }
                }
            },
        }, hello);
    };

    return {
    variant: 'dice' as Variant,
    timeId: 'none',
    ...localReset('dice', 'none'),
    ...ONLINE_RESET,

    setVariant: (v: Variant) => { if (get().mode === 'local') set({ variant: v, ...localReset(v, get().timeId) }); },
    setTimeId: (id: string) => { if (get().mode === 'local') set({ timeId: id, ...localReset(get().variant, id) }); },
    choosePromotion: t => { const p = get().pendingPromotion; if (p) executeMove(p.from, p.to, t); },
    cancelPromotion: () => set({ pendingPromotion: null }),
    resign: () => {
        const s = get();
        if (s.status === 'gameover') return;
        if (s.mode === 'online') { net.send({ t: 'resign' }); return; }
        set({ status: 'gameover', winner: other(s.turn), reason: 'Resignation', selectedPosition: null, legalMoves: [], pendingPromotion: null, clock: stopLocalClock() });
    },
    tickClock: () => {
        const s = get();
        if (s.mode !== 'local' || !s.clock?.active || s.status === 'gameover') return;
        const left = s.clock[s.clock.active] - (Date.now() - s.clock.at);
        if (left > 0) return;
        const loser = s.clock.active;
        set({
            status: 'gameover', winner: other(loser), reason: 'Timeout', selectedPosition: null, legalMoves: [], pendingPromotion: null,
            clock: { ...s.clock, [loser]: 0, active: null, at: Date.now() },
        });
    },

    createOnline: (bot?: BotLevel) => startNet({ t: 'create', variant: get().variant, time: bot ? 'none' : get().timeId, ...(bot ? { bot, engine: engineRunning() } : {}), ...ident(), ...embedHost() }, null),
    createDaily: () => startNet({ t: 'create', daily: true, ...ident(), ...embedHost() }, null),
    joinOnline: (room: string) => {
        const saved = net.loadSession(room);
        startNet({ t: 'join', room, token: saved?.token, ...ident() }, room);
    },
    watchOnline: (id: string) => startNet({ t: 'watch', id }, null),
    retryOnline: () => { if (lastHello) startNet(lastHello.hello, lastHello.room); },
    leaveOnline: () => {
        net.disconnect();
        net.clearSession();
        try { window.history.replaceState(null, '', window.location.pathname); } catch { /* ignore */ }
        set({ ...localReset(get().variant, get().timeId), ...ONLINE_RESET });
    },
    requestRematch: () => { net.send({ t: 'rematch' }); set({ iVotedRematch: true }); },

    rollDice: () => {
        if (get().viewIndex !== null) set({ viewIndex: null });
        const { status, board, turn, mode, myColor } = get();
        if (mode === 'online') {
            if (status === 'rolling' && turn === myColor) net.send({ t: 'roll' });
            return;
        }
        if (status !== 'rolling' || get().variant === 'chess') return;
        startLocalClock();

        const newDice = openingDice(drawDice(board, turn), board, turn, !get().moves.some(m => m.c === turn));
        const canMove = hasAnyLegalMoves(board, turn, newDice, get().castling);

        set({ dice: newDice, status: 'moving', canMove });
    },

    rerollDice: () => {
        const s = get();
        if (s.variant === 'chess' || s.status !== 'moving' || s.winner || s.rerolls[s.turn] <= 0) return;
        if (s.mode === 'online') {
            if (s.turn === s.myColor && !s.daily) net.send({ t: 'reroll' });
            return;
        }
        const newDice = openingDice(drawDice(s.board, s.turn), s.board, s.turn, !s.moves.some(m => m.c === s.turn));
        set({
            dice: newDice,
            canMove: hasAnyLegalMoves(s.board, s.turn, newDice, s.castling),
            rerolls: { ...s.rerolls, [s.turn]: s.rerolls[s.turn] - 1 },
            selectedPosition: null, legalMoves: [],
        });
    },

    selectPiece: (pos: Position) => {
        const { board, turn, status, selectedPosition, mode, myColor, pendingPromotion } = get();
        if (get().viewIndex !== null) { set({ viewIndex: null }); return; } // a tap on the board while browsing history returns to the live game
        if (status !== 'moving' || pendingPromotion) return;
        if (mode === 'online' && turn !== myColor) return;
        startLocalClock();

        // If clicking same piece, deselect
        if (selectedPosition && selectedPosition.row === pos.row && selectedPosition.col === pos.col) {
            set({ selectedPosition: null, legalMoves: [] });
            return;
        }

        if (!selectedPosition) {
            if (!canPick(pos)) return; // empty square, enemy piece, or a piece the dice did not unlock
            set({ selectedPosition: pos, legalMoves: highlightMoves(pos) });
        } else {
            const isLegal = get().legalMoves.some(m => m.row === pos.row && m.col === pos.col);
            if (isLegal) {
                get().movePiece(pos);
            } else if (board[pos.row][pos.col] && canPick(pos)) {
                set({ selectedPosition: pos, legalMoves: highlightMoves(pos) }); // switch to another own piece
            } else {
                set({ selectedPosition: null, legalMoves: [] });
            }
        }
    },

    movePiece: (to: Position) => {
        const { board, selectedPosition } = get();
        if (!selectedPosition) return;
        if (needsPromotion(board, selectedPosition, to)) {
            set({ pendingPromotion: { from: selectedPosition, to }, selectedPosition: null, legalMoves: [] });
            return;
        }
        executeMove(selectedPosition, to);
    },

    skipTurn: () => {
        const { turn, mode, myColor, status, canMove } = get();
        if (mode === 'online') {
            if (turn === myColor && status === 'moving' && !canMove) net.send({ t: 'skip' });
            return;
        }
        if (get().variant === 'chess') return;
        set({
            moves: [...get().moves, { c: turn, sk: true, d: [...get().dice] }], viewIndex: null,
            turn: turn === 'white' ? 'black' : 'white',
            status: 'rolling',
            dice: [],
            selectedPosition: null,
            legalMoves: [],
            canMove: true,
            lastMove: null,
            clock: switchLocalClock(),
        });
    },

    requestTakeback: () => {
        const s = get();
        if (s.status === 'gameover') return;
        if (s.mode === 'online') {
            if (s.myColor && !s.takeback && takebackSteps(s.moves, s.myColor)) net.send({ t: 'takeback' });
            return;
        }
        // Hot-seat: both players are at the same screen, so the last move is simply undone.
        if (!takebackSteps(s.moves, other(s.turn))) return;
        const u = undoState(s.variant, INITIAL_BOARD, s.moves, 1);
        const wasRunning = !!s.clock?.active;
        const stopped = stopLocalClock(); // charge the elapsed time, then hand the clock to the player who is back on move
        set({
            ...u, selectedPosition: null, legalMoves: [], pendingPromotion: null, reason: null, viewIndex: null,
            clock: stopped ? { ...stopped, active: wasRunning ? u.turn : null } : null,
        });
    },
    cancelTakeback: () => { if (get().mode === 'online') net.send({ t: 'takeback_cancel' }); },
    answerTakeback: (ok: boolean) => { if (get().mode === 'online') net.send({ t: 'takeback_answer', ok }); },
    sendReaction: (n: number) => { const s = get(); if (s.mode === 'online' && s.myColor && !s.botLevel) net.send({ t: 'react', n }); },
    offerDraw: () => {
        const s = get();
        if (s.status === 'gameover') return;
        if (s.mode === 'online') { if (s.myColor && !s.draw) net.send({ t: 'draw' }); return; }
        // Hot-seat: both players are at the same screen, so the page asks them once and ends the game.
        set({ status: 'gameover', winner: null, reason: 'Draw by agreement', selectedPosition: null, legalMoves: [], pendingPromotion: null, clock: stopLocalClock() });
    },
    cancelDraw: () => { if (get().mode === 'online') net.send({ t: 'draw_cancel' }); },
    answerDraw: (ok: boolean) => { if (get().mode === 'online') net.send({ t: 'draw_answer', ok }); },
    setView: (i: number | null) => {
        const n = get().moves.length;
        set({ viewIndex: i === null || i >= n ? null : Math.max(0, i) });
    },
    stepView: (delta: number) => {
        const { moves, viewIndex } = get();
        const cur = viewIndex ?? moves.length;
        const next = Math.max(0, Math.min(moves.length, cur + delta));
        set({ viewIndex: next >= moves.length ? null : next });
    },

    resetGame: () => {
        if (get().mode === 'online') return;
        set({ ...localReset(get().variant, get().timeId) });
    },
    };
});
