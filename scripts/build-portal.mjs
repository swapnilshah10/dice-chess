// Build the game-only bundle for a game portal: node scripts/build-portal.mjs poki|crazygames
// Output: dist/<portal>/ (index.html at the root, relative paths only) and dist/dice-chess-<portal>.zip.
// The site build (npm run build, out/) is not touched. PORTAL_WS_URL overrides the game server address (tests).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const portal = process.argv[2];
if (portal !== 'poki' && portal !== 'crazygames') { console.error('usage: node scripts/build-portal.mjs poki|crazygames'); process.exit(1); }

const root = path.resolve(import.meta.dirname, '..');
const build = path.join(root, `.next-portal-${portal}`);
const dist = path.join(root, 'dist', portal);
const ws = process.env.PORTAL_WS_URL ?? 'wss://dicechess.silentkillerop.me/ws';

execSync('npx next build', {
    cwd: root, stdio: 'inherit',
    env: { ...process.env, NEXT_PUBLIC_PORTAL: portal, NEXT_PUBLIC_WS_URL: ws, NEXT_DIST_DIR: path.basename(build) },
});

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.cpSync(path.join(build, '_next', 'static'), path.join(dist, '_next', 'static'), { recursive: true });
fs.cpSync(path.join(root, 'public', 'pieces'), path.join(dist, 'pieces'), { recursive: true });

// The portal hosts the page, so drop the site's favicon and app manifest links.
let html = fs.readFileSync(path.join(build, 'portal.html'), 'utf8');
html = html.replace(/<link rel="(icon|manifest|apple-touch-icon)"[^>]*>/g, '');
fs.writeFileSync(path.join(dist, 'index.html'), html);

// Piece images are referenced as /pieces/...: make them relative to index.html.
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const f of walk(dist).filter(f => /\.(js|css|html)$/.test(f))) {
    const s = fs.readFileSync(f, 'utf8');
    const t = s.replace(/(["'`])\/pieces\//g, '$1./pieces/');
    if (t !== s) fs.writeFileSync(f, t);
}

// Portals serve the game from a sub-folder, so no root-relative asset may remain in the page.
const absolute = [...html.matchAll(/(?:src|href)="(\/[^"]*)"/g)].map(m => m[1]);
if (absolute.length) { console.error('root-relative paths left in index.html:', absolute); process.exit(1); }

const files = walk(dist);
const bytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);
const zip = path.join(root, 'dist', `dice-chess-${portal}.zip`);
fs.rmSync(zip, { force: true });
execSync(`zip -qr ${JSON.stringify(zip)} .`, { cwd: dist });
console.log(`${portal}: ${files.length} files, ${(bytes / 1048576).toFixed(2)} MB -> ${path.relative(root, dist)}/ and ${path.relative(root, zip)} (game server ${ws})`);
