import type { NextConfig } from "next";

/** Static export: `npm run build` writes a plain-file site to /out. */
const config: NextConfig = {
  output: "export",
  // Set when the site is served from a sub-folder, e.g. BASE_PATH=/mwi/out on WAMP.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
};
export default config;
