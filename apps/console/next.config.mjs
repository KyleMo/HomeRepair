/** @type {import('next').NextConfig} */
const nextConfig = {
    // Overridable so `next build` can run without touching `.next`, which a
    // running `next dev` owns. Building into it swaps out the dev server's
    // chunks mid-session (e.g. "Cannot find module ./vendor-chunks/...").
    //   NEXT_DIST_DIR=.next-build pnpm build
    distDir: process.env.NEXT_DIST_DIR || ".next",

    // Compile the shared packages' TypeScript source directly —
    // no separate build step needed for @homerepair workspace packages.
    transpilePackages: ["@homerepair/data", "@homerepair/utility"],
};

export default nextConfig;
