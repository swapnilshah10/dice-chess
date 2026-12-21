'use client';

import React, { useEffect, useState } from 'react';

interface Row { id: string; name: string; rating: number; games: number; wins: number; losses: number; draws: number }

export function Leaderboard() {
    const [variant, setVariant] = useState<'dice' | 'chess'>('dice');
    const [rows, setRows] = useState<Row[] | null>(null);
    const [err, setErr] = useState(false);
    useEffect(() => {
        let live = true;
        fetch(`/api/leaderboard?variant=${variant}`).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { if (live) { setRows(d.rows); setErr(false); } }).catch(() => { if (live) { setRows(null); setErr(true); } });
        return () => { live = false; };
    }, [variant]);
    const tab = (on: boolean) => `px-4 py-2 rounded-lg text-sm font-bold border ${on ? 'bg-[#4a7a24] border-[#6b9a3a] text-white' : 'bg-[#262421] border-[#403d39] text-[#c3c0bb] hover:bg-[#3d3b39]'}`;
    return (
        <div>
            <div role="radiogroup" aria-label="Game type" className="flex gap-2 mb-4">
                <button role="radio" aria-checked={variant === 'dice'} onClick={() => setVariant('dice')} className={tab(variant === 'dice')}>Dice Chess</button>
                <button role="radio" aria-checked={variant === 'chess'} onClick={() => setVariant('chess')} className={tab(variant === 'chess')}>Normal chess</button>
            </div>
            {err && <p className="text-[#fa7369]">The leaderboard is not available right now.</p>}
            {rows && rows.length === 0 && <p className="text-[#989693]">Nobody is ranked yet. Play three rated games against another person to appear here.</p>}
            {rows && rows.length > 0 && (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead><tr className="text-left text-[#989693]"><th className="py-2 pr-3">#</th><th className="pr-3">Player</th><th className="pr-3">Rating</th><th className="pr-3">Games</th><th className="pr-3">W</th><th className="pr-3">D</th><th>L</th></tr></thead>
                        <tbody>{rows.map((r, i) => (
                            <tr key={r.id} className="border-t border-[#403d39]"><td className="py-2 pr-3">{i + 1}</td><td className="pr-3 font-bold text-white">{r.name}</td><td className="pr-3 font-bold text-[#81b64c]">{r.rating}</td><td className="pr-3">{r.games}</td><td className="pr-3">{r.wins}</td><td className="pr-3">{r.draws}</td><td>{r.losses}</td></tr>
                        ))}</tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
