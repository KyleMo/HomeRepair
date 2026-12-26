// Outside links shown across the marketing site.
export const DEMO_URL = "https://demo.usefirstfix.com";
// Google Calendar appointment page for demo calls.
export const BOOK_DEMO_HREF = "https://calendar.app.google/oqRhD5thmJk7WJ4S8";

// Canonical origin for metadata, sitemap and structured data. Override per
// environment (e.g. preview deploys) with NEXT_PUBLIC_SITE_URL.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://usefirstfix.com").replace(/\/$/, "");
export const SITE_NAME = "FirstFix";

type PageMetaInput = {
    title: string;
    description: string;
    path: string;
    ogType?: "website" | "article";
    twitterCard?: "summary" | "summary_large_image";
};

/**
 * Per-page metadata. Next replaces (doesn't merge) a layout's openGraph and
 * twitter objects when a page sets them, so every field is spelled out here.
 */
export function pageMeta({
    title,
    description,
    path,
    ogType = "website",
    twitterCard = "summary_large_image",
}: PageMetaInput) {
    return {
        title: { absolute: title },
        description,
        alternates: { canonical: path },
        openGraph: { title, description, type: ogType, url: path, siteName: SITE_NAME, locale: "en_US" },
        twitter: { card: twitterCard, title, description },
    };
}
