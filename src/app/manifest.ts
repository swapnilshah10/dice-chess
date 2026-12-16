import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Dice Chess',
        short_name: 'Dice Chess',
        description: 'Chess where the dice pick your piece. Free, no sign-up, play a friend with one link.',
        id: '/',
        start_url: '/',
        scope: '/',
        categories: ['games', 'entertainment'],
        orientation: 'any',
        display: 'standalone',
        background_color: '#312e2b',
        theme_color: '#312e2b',
        icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/pieces/w-knight.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
    };
}
