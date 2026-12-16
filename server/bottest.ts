// e2e: play random human moves against the bot on a local server (PORT 5199, STOCKFISH_URL set). Usage: tsx server/bottest.ts [dice|chess] [easy|normal|hard]
import WebSocket from 'ws';
import { getLegalMoves } from '../src/lib/gameLogic';
import { legalMoves } from '../src/lib/chessRules';
import type { RoomSnapshot } from '../src/lib/protocol';

const variant = process.argv[2] === 'chess' ? 'chess' : 'dice', level = process.argv[3] ?? 'hard';
const ws = new WebSocket(process.env.WS_URL ?? 'ws://localhost:5199/ws', { headers: { origin: process.env.WS_ORIGIN ?? 'http://localhost' } });
let botMoves = 0, humanMoves = 0, last: RoomSnapshot | null = null;
const fail = (m: string) => { console.error('FAIL', m); process.exit(1); };
ws.on('open', () => ws.send(JSON.stringify({ t: 'create', variant, bot: level })));
ws.on('message', d => {
    const m = JSON.parse(d.toString());
    if (m.t === 'error') return console.log('server error', m.msg);
    if (m.t !== 'state') return;
    const s: RoomSnapshot = m.s; last = s;
    if (s.moves.length) botMoves = s.moves.filter(x => x.c === 'black').length;
    if (s.status === 'gameover') { console.log('game over', s.variant, s.reason, s.winner, 'moves', s.moves.length, 'bot moves', botMoves); process.exit(botMoves > 0 ? 0 : 1); }
    if (humanMoves >= 12) { console.log('OK: bot answered', botMoves, 'times in', s.moves.length, 'plies, bot=', s.bot, 'opponentConnected=', s.opponentConnected); process.exit(botMoves >= 10 ? 0 : 1); }
    if (s.turn !== 'white') return;
    if (variant === 'dice' && s.status === 'rolling') return ws.send(JSON.stringify({ t: 'roll' }));
    if (variant === 'dice' && !s.canMove) return ws.send(JSON.stringify({ t: 'skip' }));
    const cand: { from: any; to: any }[] = [];
    if (variant === 'dice') { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (s.board[r][c]?.player === 'white') for (const to of getLegalMoves(s.board, { row: r, col: c }, 'white', s.dice)) cand.push({ from: { row: r, col: c }, to }); }
    else for (const mv of legalMoves({ board: s.board, turn: 'white', castling: s.castling, ep: s.ep, halfmove: s.halfmove })) cand.push(mv);
    const pick = cand[Math.floor(Math.random() * cand.length)];
    humanMoves++;
    ws.send(JSON.stringify({ t: 'move', from: pick.from, to: pick.to }));
});
setTimeout(() => fail('timeout, last=' + JSON.stringify(last && { turn: last.turn, status: last.status, moves: last.moves.length })), 120000);
