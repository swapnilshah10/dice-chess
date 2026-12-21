'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface Daily { day: string; top: { name: string; moves: number; code: string; you: boolean }[]; mine: { moves: number } | null }

export function DailyBoard() {
    const [d, setD] = useState<Daily | null>(null);
    const [err, setErr] = useState(false);
    useEffect(() => {
        const headers: Record<string, string> = {};
        try { const p = localStorage.getItem('dicechess:pid'); if (p) headers['x-pid'] = p; } catch { /* private mode */ }
        fetch('/api/daily', { headers }).then(r => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setErr(true));
    }, []);
    return (
        <div className="not-prose">
            <Link href="/?daily=1" className="dc-btn">Play today&apos;s challenge</Link>
            {err && <p className="mt-4 text-[#fa7369]">Rankings are not available right now.</p>}
            {d && (
                <div className="mt-5">
                    <p className="text-sm text-[#989693]">Challenge for {d.day} (UTC). {d.mine ? `Your best: won in ${d.mine.moves} moves.` : 'You have not won today yet.'}</p>
                    {d.top.length === 0 ? <p className="mt-3">Nobody has beaten today&apos;s challenge yet. Be the first.</p> : (
                        <table className="w-full text-sm mt-3">
                            <thead><tr className="text-left text-[#989693]"><th className="py-2 pr-3">#</th><th className="pr-3">Player</th><th className="pr-3">Moves</th><th>Replay</th></tr></thead>
                            <tbody>{d.top.map((r, i) => (
                                <tr key={i} className={`border-t border-[#403d39] ${r.you ? 'text-[#f7c631]' : ''}`}><td className="py-2 pr-3">{i + 1}</td><td className="pr-3 font-bold text-white">{r.name}</td><td className="pr-3">{r.moves}</td><td><Link href={`/game?g=${r.code}`} className="text-[#81b64c] hover:underline">Watch</Link></td></tr>
                            ))}</tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
}
