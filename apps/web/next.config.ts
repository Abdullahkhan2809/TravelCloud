import type { NextConfig } from "next";

// The browser calls same-origin /api/v1/<resource>/...; without APISIX (next dev, Compose) Next
// forwards it to the service as /<resource>/.... On Kubernetes APISIX answers these paths first.
// Rewrites are fixed at build time, so the Docker build passes the Compose DNS names.
const to = (env: string, fallback: string, resource: string) =>
  `${process.env[env] ?? fallback}/${resource}/:path*`;

const nextConfig: NextConfig = {
  output: "standalone",
  // Landing page photos (lib/utils.ts photo()).
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  async rewrites() {
    return [
      { source: "/api/v1/auth/:path*", destination: to("AGENCY_SERVICE_URL", "http://localhost:3001", "auth") },
      { source: "/api/v1/agencies/:path*", destination: to("AGENCY_SERVICE_URL", "http://localhost:3001", "agencies") },
      { source: "/api/v1/packages/:path*", destination: to("PACKAGE_SERVICE_URL", "http://localhost:3002", "packages") },
      { source: "/api/v1/bookings/:path*", destination: to("BOOKING_SERVICE_URL", "http://localhost:3003", "bookings") },
    ];
  },
  experimental: {
    agentFeedback: true,
    // Pages load data in the browser after a client-side auth check, so implicit
    // instant-navigation validation flags every one of them; validate only opted-in segments.
    instantInsights: { validationLevel: "manual-warning" },
  },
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
