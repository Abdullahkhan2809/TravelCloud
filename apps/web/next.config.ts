import type { NextConfig } from "next";

// The browser calls same-origin /api/<service>/...; Next forwards to the service.
// Rewrites are fixed at build time, so the Docker build passes the Compose DNS names.
const service = (env: string, fallback: string) => `${process.env[env] ?? fallback}/:path*`;

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      { source: "/api/agency/:path*", destination: service("AGENCY_SERVICE_URL", "http://localhost:3001") },
      { source: "/api/packages/:path*", destination: service("PACKAGE_SERVICE_URL", "http://localhost:3002") },
      { source: "/api/bookings/:path*", destination: service("BOOKING_SERVICE_URL", "http://localhost:3003") },
    ];
  },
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
