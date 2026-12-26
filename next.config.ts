import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The checking prompts are read from disk at runtime (lib/prompt.ts); make sure
  // Vercel ships them with every server route.
  outputFileTracingIncludes: {
    "/**/*": ["./prompts/**/*"],
    // Spot the Scam reads its drill files at runtime too (lib/spot/scenario.ts).
    "/api/spot-the-scam": ["./scenarios/*.md"],
    "/spot-the-scam/**": ["./scenarios/*.md"],
  },
  partialPrefetching: true,
  // Basic security headers for every page (step 2.8).
  // The microphone is for the Spot the Scam voice call, our own pages only; the browser still asks the player first.
  // It has to be site-wide: moving between pages keeps the policy of the first page that was opened.
  // A full Content-Security-Policy needs nonces for Next's inline scripts; that's a later step.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=()" },
        ],
      },
    ];
  },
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
