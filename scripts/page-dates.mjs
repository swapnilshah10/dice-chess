// Writes src/lib/dates.json: per-page published/modified dates taken from git history of each page file.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src/app/(site)';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const dirs = [];
const walk = (rel) => {
    for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
        if (!e.isDirectory()) continue;
        const r = `${rel}/${e.name}`;
        if (existsSync(join(root, r, 'page.tsx'))) dirs.push(r);
        walk(r);
    }
};
walk('');
// faq and glossary were moved between folders, so git sees a later first commit than their real launch.
const PUBLISHED_OVERRIDE = { '/faq': '2026-12-02', '/glossary': '2026-12-02' };
const out = {};
for (const p of dirs) {
    const f = `${root}/${p}/page.tsx`;
    const first = sh(`git log --follow --format=%ad --date=short -- "${f}"`).split('\n').filter(Boolean).pop();
    let last = sh(`git log -1 --format=%ad --date=short -- "${f}"`);
    if (sh(`git status --porcelain -- "${f}"`)) last = new Date().toISOString().slice(0, 10);
    if (!last) { if (existsSync('src/lib/dates.json')) process.exit(0); continue; }
    out[p] = { published: PUBLISHED_OVERRIDE[p] ?? (first || last), modified: last };
}
writeFileSync('src/lib/dates.json', JSON.stringify(out, null, 1) + '\n');
console.log(`page-dates: ${Object.keys(out).length} pages`);
