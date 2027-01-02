'use client';

import { useSyncExternalStore } from 'react';

// The video is private on YouTube until this time, so neither the embed nor the link is shown before it.
const PUBLIC_AT = Date.parse('2026-12-27T07:30:00Z');
const ID = '82zqHm3ZQm8';

function subscribe(onChange: () => void) {
    const wait = PUBLIC_AT - Date.now();
    if (wait <= 0) return () => {};
    const id = setTimeout(onChange, Math.min(wait, 2 ** 31 - 1));
    return () => clearTimeout(id);
}

export function TutorialVideo() {
    const live = useSyncExternalStore(subscribe, () => Date.now() >= PUBLIC_AT, () => false);
    if (!live) return null;
    return (
        <section aria-labelledby="video">
            <h2 id="video">Watch: how to play in 60 seconds</h2>
            {/* The video loads when it is scrolled near; until then the box says what it is. */}
            <div className="relative w-full max-w-[20rem] aspect-[9/16] rounded-lg border border-[#403d39] bg-[#262421] overflow-hidden">
                <p className="absolute inset-0 !m-0 flex items-center justify-center text-sm text-[#b5b2ad]" aria-hidden>Loading the video…</p>
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${ID}`} title="How to play DICE CHESS in 60 seconds" loading="lazy"
                    allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
                    className="relative w-full h-full"
                />
            </div>
            <p><a href={`https://youtube.com/shorts/${ID}`} target="_blank" rel="noopener">Watch on YouTube</a></p>
        </section>
    );
}
