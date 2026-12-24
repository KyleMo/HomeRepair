/** @type {import('next').NextConfig} */
const nextConfig = {
    // Overridable so `next build` can run without touching `.next`, which a
    // running `next dev` owns. Building into it swaps out the dev server's
    // chunks mid-session (e.g. "Cannot find module ./vendor-chunks/...").
    //   NEXT_DIST_DIR=.next-build pnpm build
    distDir: process.env.NEXT_DIST_DIR || ".next",

    transpilePackages: ["@homerepair/data", "@homerepair/utility"],

    // The portal is embedded in an <iframe> on customers' websites, so it
    // must NOT send X-Frame-Options: DENY/SAMEORIGIN. Control embedding
    // with CSP frame-ancestors instead. In production, replace * with a
    // dynamic per-client allowlist (e.g. looked up in middleware).
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    {
                        key: "Content-Security-Policy",
                        value: "frame-ancestors *;",
                    },
                ],
            },
        ];
    },
};

export default nextConfig;
