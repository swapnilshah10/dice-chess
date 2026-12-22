'use client';

import { useEffect, useState } from 'react';
import { isPortal, portalInviteLink } from './portal';

/** Invite link for a room. On a game portal it is the portal's own link, so a friend opens the game there too. */
export function useInviteLink(room: string | null | undefined): string {
    const [portal, setPortal] = useState<{ room: string; link: string } | null>(null);
    useEffect(() => {
        if (!isPortal || !room) return;
        let live = true;
        void portalInviteLink(room).then(link => { if (live) setPortal({ room, link }); });
        return () => { live = false; };
    }, [room]);
    if (!room || typeof window === 'undefined') return '';
    if (!isPortal) return `${window.location.origin}/?room=${room}`;
    return portal?.room === room ? portal.link : '';
}
