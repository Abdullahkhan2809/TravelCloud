import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Pages load data in the browser after a client-side auth check, so implicit
    // instant-navigation validation flags every one of them; validate only opted-in segments.
    instantInsights: { validationLevel: "manual-warning" },
  },
  // shortcut: landing photos hotlinked from Unsplash, self-host or move to our own storage before production
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  cacheComponents: true,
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
