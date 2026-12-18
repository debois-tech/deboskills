import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Sample data must never reach the live site. Local production builds (for e2e) are allowed; a deployment that sets APP_ENV=production is not.
if (process.env.SAMPLE_DATA === "1" && process.env.APP_ENV === "production") {
  throw new Error("SAMPLE_DATA=1 is not allowed when APP_ENV=production.");
}

const supabaseHost = (() => { try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host; } catch { return ""; } })();
// The Google Analytics id can be set in /admin/integrations as well as in the environment, so these origins are always allowed. Nothing loads without an id.

/**
 * Content-Security-Policy. Fonts are self-hosted by next/font. Admin auth and every database call run on the server,
 * so the browser only talks to this origin (plus Google Analytics).
 * Next.js writes small inline scripts into each page, so script-src needs 'unsafe-inline'; everything else is locked down.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseHost ? ` https://${supabaseHost}` : ""} https://www.google-analytics.com`,
  "font-src 'self' data:",
  `connect-src 'self'${supabaseHost ? ` https://${supabaseHost}` : ""} https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com${isDev ? " ws://localhost:* http://localhost:*" : ""}`,
  "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Server Action bodies are capped at 1 MB by default. The media library accepts 2 MB images, plus multipart overhead.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  trailingSlash: false,
  images: { remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }] : [] },
  // The Final PRD names the legal page /privacy-policy; keep the old address working for anyone who bookmarked it.
  async redirects() {
    return [
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      // Admins and students share one login page.
      { source: "/admin/login", destination: "/login", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/admin/:path*", "/login", "/signup", "/account", "/account/:path*", "/auth/:path*"].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }, { key: "Cache-Control", value: "no-store" }] })),
    ];
  },
  turbopack: { root: __dirname },
};

export default nextConfig;
