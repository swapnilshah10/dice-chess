// Streaks and the daily result (src/lib/stats.ts). Usage: npx tsx server/statstest.ts
const store = new Map<string, string>();
let blocked = false;
(globalThis as any).localStorage = { getItem: (k: string) => { if (blocked) throw 0; return store.get(k) ?? null; }, setItem: (k: string, v: string) => { if (blocked) throw 0; store.set(k, v); } };
import { dayStreak, recordOnce, recordResult, type Stats } from '../src/lib/stats';
const get = (): Stats => JSON.parse(store.get('dicechess:stats')!);
let bad = 0;
const eq = (n: string, a: unknown, b: unknown) => { const v = JSON.stringify(a) === JSON.stringify(b); if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`); };
for (const r of ['win', 'win', 'draw', 'win', 'loss', 'win'] as const) recordResult(r, 'easy', 9, null);
let s = get();
eq('wins, losses, draws, streak, best', [s.wins, s.losses, s.draws, s.streak, s.best], [4, 1, 1, 1, 3]);
eq('normal games do not touch the daily', [s.day, s.days], ['', 0]);
recordResult('loss', 'normal', 20, '2027-02-27'); recordResult('win', 'normal', 14, '2027-02-28'); recordResult('win', 'normal', 17, '2027-02-28'); recordResult('win', 'normal', 12, '2027-02-28'); recordResult('loss', 'normal', 5, '2027-02-28');
s = get(); eq('two days in a row, best moves kept', [s.day, s.days, s.dayMoves], ['2027-02-28', 2, 12]);
recordResult('win', 'normal', 30, '2027-03-01'); s = get(); eq('over the end of a month', [s.days, s.dayMoves], [3, 30]);
recordResult('win', 'normal', 3, '2027-02-28'); s = get(); eq('a game finished after midnight leaves the newer day alone', [s.day, s.days, s.dayMoves], ['2027-03-01', 3, 30]);
eq('day streak today, tomorrow, later', ['2027-03-01', '2027-03-02', '2027-03-03'].map(d => dayStreak(s, d)), [3, 3, 0]);
recordResult('loss', 'normal', 8, '2027-03-05'); s = get(); eq('a missed day starts again, best kept', [s.days, s.bestDays, s.dayMoves], [1, 3, 0]);
for (const junk of ['x', 'null', '[]', '{"wins":-3,"streak":"9","day":5,"best":1.5}']) { store.set('dicechess:stats', junk); recordResult('win', 'easy', 5, null); s = get(); eq(`damaged storage ${junk}`, [s.wins, s.streak, s.best, s.day], [1, 1, 1, '']); }
blocked = true; recordResult('win', 'easy', 5, null); recordResult('win', 'easy', 5, null); blocked = false; eq('blocked storage does not throw', true, true);
s = get();
recordOnce('A|white|20', 'win', 'easy', 10, null); recordOnce('A|white|20', 'win', 'easy', 10, null); eq('a reload does not count a game twice', get().wins, s.wins + 1);
recordOnce('A|black|20', 'win', 'easy', 10, null); recordOnce('A|white|20', 'loss', 'easy', 10, null); eq('rematches count', [get().wins, get().losses, get().streak], [s.wins + 2, s.losses + 1, 0]);
console.log(bad ? 'FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
