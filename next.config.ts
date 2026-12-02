import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export', // fully static; served by server/index.ts on the VM
};

export default nextConfig;
