import type { NextConfig } from "next";

/**
 * Security headers. CSP allows 'unsafe-inline' scripts because the App Router injects
 * inline bootstrapping scripts; moving to nonces is tracked in docs/OPEN_ITEMS.md.
 */
const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' only allows compiling WebAssembly: the 3D cup's mesh decoder needs it.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  // blob: is how the 3D loader reads the textures packed inside the cup file.
  "connect-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: pages that read live data opt into dynamic
  // rendering explicitly (see docs/DECISIONS.md, D-004).
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [
      { source: "/:dir(cup|knit|brand)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      // iPhones only open the AR viewer when the file is served with this type.
      { source: "/cup/:file*.usdz", headers: [{ key: "Content-Type", value: "model/vnd.usdz+zip" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
