// Drives the real browser store (zustand) over the network from Node, to test client wiring.
// Terminal 1: npx tsx server/clientplay.ts create    Terminal 2: npx tsx server/clientplay.ts join ROOM
import { useGameStore } from '../src/store/useGameStore';
import { getLegalMoves } from '../src/lib/gameLogic';

const [, , cmd, room] = process.argv;
const st = () => useGameStore.getState();
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
(async () => {
    if (cmd === 'create') st().createOnline(); else st().joinOnline(room);
    while (!st().myColor) await wait(50);
    if (cmd === 'create') console.log('ROOM', st().room);
    while (!st().opponentConnected) await wait(50);
    console.log(`${cmd} seated as ${st().myColor}`);
    let plies = 0;
    while (plies < 12 && st().status !== 'gameover') {
        const s = st();
        if (s.turn === s.myColor) {
            console.log(cmd, 'my turn', s.status, 'plies', plies, 'dice', s.dice.join(','), 'err', s.netError, 'conn', s.connection, 'opp', s.opponentConnected);
            if (s.status === 'rolling') st().rollDice();
            else if (!s.canMove) { st().skipTurn(); plies++; }
            else {
                // click a piece, then a destination, exactly as the board would
                let done = false;
                for (let r = 0; r < 8 && !done; r++) for (let c = 0; c < 8 && !done; c++) {
                    const p = s.board[r][c];
                    if (p?.player === s.myColor && s.dice.includes(p.type)) {
                        const m = getLegalMoves(s.board, { row: r, col: c }, s.turn, s.dice);
                        if (m.length) { st().selectPiece({ row: r, col: c }); st().selectPiece(m[0]); done = true; plies++; }
                    }
                }
            }
            await wait(150);
        } else {
            // Out-of-turn clicks must be ignored.
            st().rollDice(); st().skipTurn();
            await wait(60);
        }
    }
    await wait(500);
    const b = st().board.map(r => r.map(p => (p ? p.player[0] + p.type[0] : '..')).join(' ')).join('\n');
    console.log(`${cmd} done plies=${plies} turn=${st().turn}\n${b}`);
    process.exit(0);
})();
