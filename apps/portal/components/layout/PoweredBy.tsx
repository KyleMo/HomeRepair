import { Inter } from "next/font/google";
import styles from "./poweredby.module.css";

// The FirstFix wordmark is set in Inter. Not preloaded: it is only used by
// this badge, so it must never compete with the booking flow for bandwidth.
const inter = Inter({
    subsets: ["latin"],
    display: "swap",
    preload: false,
});

/**
 * The one piece of FirstFix branding in the otherwise white-labeled portal.
 * Fixed colors on its own white chip, so it stays legible whatever page
 * background the shop picks.
 */
const PoweredBy = () => (
    <p className={`${styles.badge} ${inter.className}`}>
        {/* Below 28px the brand guide calls for the raster mark, not the SVG. */}
        <img
            src="/firstfix-mark.png"
            alt=""
            width={14}
            height={14}
            className={styles.mark}
        />
        <span className={styles.label}>Powered by</span>
        <span className={styles.wordmark}>
            <span className={styles.first}>First</span>
            <span className={styles.fix}>Fix</span>
        </span>
    </p>
);

export default PoweredBy;
