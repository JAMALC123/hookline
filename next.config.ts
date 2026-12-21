import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The checking prompts are read from disk at runtime (lib/prompt.ts); make sure
  // Vercel ships them with every server route.
  outputFileTracingIncludes: {
    "/**/*": ["./prompts/**/*"],
  },
  partialPrefetching: true,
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
