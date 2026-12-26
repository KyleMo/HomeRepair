/**
 * Security headers sent with every response. These are applied by the Next
 * server (`next start`, Vercel and other Next-aware hosts). A static-only
 * host would need them set in its own config instead.
 *
 * There is deliberately no script Content-Security-Policy: a strict one needs
 * per-request nonces, which would make every page dynamic and slower.
 * frame-ancestors alone covers clickjacking.
 */
const securityHeaders = [
    // HTTPS only, for two years, including subdomains (demo.usefirstfix.com
    // and any others must serve HTTPS).
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Nobody may put this site in an iframe.
    { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
    // Overridable so `next build` can run without touching `.next`, which a
    // running `next dev` owns.
    //   NEXT_DIST_DIR=.next-build pnpm build
    distDir: process.env.NEXT_DIST_DIR || ".next",

    // Don't advertise the framework in an X-Powered-By header.
    poweredByHeader: false,

    async headers() {
        return [{ source: "/:path*", headers: securityHeaders }];
    },
};

export default nextConfig;
