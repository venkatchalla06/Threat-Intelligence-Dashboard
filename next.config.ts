import type { NextConfig } from "next";

const projectRoot = new URL(".", import.meta.url).pathname;

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
  turbopack: {
    root: projectRoot,
  },
  output: "standalone",
};

export default nextConfig;
