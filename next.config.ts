import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App interno, 100% dinâmico por usuário: sem Cache Components.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
