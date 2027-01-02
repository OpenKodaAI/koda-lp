import type { NextConfig } from "next";

/** Pages of the previous documentation that have a counterpart; everything else goes to /docs. */
const moved: Record<string, string> = {
  "getting-started/introduction": "start/what-is-koda",
  "getting-started/install": "start/run",
  "getting-started/quickstart": "start/tour",
  "concepts/architecture": "inside/architecture",
  "concepts/platform-capabilities": "start/what-is-koda",
  "start/status": "start/what-is-koda",
  "concepts/runtime": "inside/runs",
  "concepts/memory": "team/memory",
  "team/memory-knowledge": "team/memory",
  "contribute/glossary": "reference/glossary",
  "skills/:page": "team/skills",
  "deployment/local": "start/run",
  "integrations/providers": "connect/providers",
  "operations/security": "safety/permissions",
  "operations/troubleshooting": "care/troubleshooting",
  "contributing/development-setup": "contribute/setup",
  "contributing/submitting-changes": "contribute/rules",
};

const oldSections = "concepts|deployment|integrations|api-reference|operations|governance";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,

  async redirects() {
    return [
      ...Object.entries(moved).map(([from, to]) => ({
        source: `/docs/${from}`,
        destination: `/docs/${to}`,
        permanent: true,
      })),
      { source: `/docs/:section(${oldSections})/:page*`, destination: "/docs", permanent: true },
    ];
  },

  async headers() {
    return [
      // The embedded app's assets carry a hash in their name. Screenshots do not, so they revalidate.
      {
        source: "/live/assets/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/screens/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      { source: "/live/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
