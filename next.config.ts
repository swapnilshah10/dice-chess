import type { NextConfig } from "next";

// Portal builds (scripts/build-portal.mjs) use relative asset paths and their own output folder,
// because Poki and CrazyGames serve the game from a sub-folder of their own domains.
const portal = !!process.env.NEXT_PUBLIC_PORTAL;

const nextConfig: NextConfig = {
  output: 'export', // fully static; served by server/index.ts on the VM
  experimental: { globalNotFound: true }, // 404 page with its own <html>/metadata (route groups have separate root layouts)
  ...(portal ? { assetPrefix: '.', distDir: process.env.NEXT_DIST_DIR ?? '.next-portal' } : {}),
};

export default nextConfig;
