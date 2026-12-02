'use client';

import { useState } from 'react';

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

export function OddsCalculator() {
    const [types, setTypes] = useState(6);
    const [good, setGood] = useState(2);
    const g = Math.min(good, types);
    const p = 1 - Math.pow(1 - g / types, 3);
    const none = Math.pow(1 - g / types, 3);
    return (
        <div className="bg-[#262421] border border-[#403d39] rounded-lg p-5 my-6 not-prose">
            <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-sm text-[#c3c0bb]">Piece types you still own
                    <select value={types} onChange={e => setTypes(Number(e.target.value))} className="mt-1 w-full bg-[#312e2b] border border-[#403d39] rounded px-3 py-2 text-white">
                        {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
                <label className="block text-sm text-[#c3c0bb]">Types that would give you a good move
                    <select value={g} onChange={e => setGood(Number(e.target.value))} className="mt-1 w-full bg-[#312e2b] border border-[#403d39] rounded px-3 py-2 text-white">
                        {Array.from({ length: types }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
            </div>
            <p className="mt-4 text-sm text-[#989693]">Chance at least one good type shows in your three dice</p>
            <p className="text-4xl font-black text-white" aria-live="polite">{pct(p)}</p>
            <p className="text-sm text-[#989693]">Chance you get none of them: {pct(none)}</p>
        </div>
    );
}
