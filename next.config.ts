import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export', // fully static; served by server/index.ts on the VM
  experimental: { globalNotFound: true }, // 404 page with its own <html>/metadata (route groups have separate root layouts)
};

export default nextConfig;
