import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@stride/shared"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // The Expo web build lives in /public/app and is a single-page app: unknown /app routes load its index.html.
    return { beforeFiles: [], afterFiles: [], fallback: [{ source: "/app/:path*", destination: "/app/index.html" }] };
  },
};

export default nextConfig;
