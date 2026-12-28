/**
 * Embeddable portal loader.
 *
 * Clients embed:
 *
 *   <script src="https://portal.example.com/loader.js"
 *           data-client-id="abc123" defer></script>
 *   <div id="firstfix-portal"></div>
 *
 * then show or hide it with `window.ff.open()`.
 *
 * It finds the mount point and injects the portal iframe.
 *
 * This file is the source of truth. Run `pnpm build:loader` to regenerate the
 * minified `public/loader.js` that clients actually load.
 */

interface ResizeMessage {
    type: "portal:resize";
    height: number;
}

const iframeId = "firstfix-portal-iframe";

class FirstFix {
    open() {
        const iframe = document.getElementById(iframeId);
        if (!iframe) {
            console.error(`Failed to find iframe with ID: ${iframeId}`);
            return;
        }
        if (iframe.style.visibility === "hidden") {
            iframe.style.visibility = "visible";
            iframe.style.zIndex = "9999";
        } else {
            iframe.style.visibility = "hidden";
            iframe.style.zIndex = "0";
        }
    }
}

(window as any).ff = new FirstFix();

(function () {
    const script = document.currentScript as HTMLScriptElement | null;
    const clientId = script && script.getAttribute("data-client-id");
    if (!script || !clientId) {
        console.error("[portal] missing data-client-id attribute");
        return;
    }

    const origin = new URL(script.src).origin;

    function mount(): void {
        const container = document.getElementById("firstfix-portal");
        if (!container) {
            console.error(
                "[portal] no element with id 'firstfix-portal' found",
            );
            return;
        }

        const iframe = document.createElement("iframe");
        iframe.id = iframeId;
        iframe.src = origin + "/?clientId=" + encodeURIComponent(clientId!);
        iframe.style.border = "0";
        iframe.style.width = "100vw";
        iframe.style.height = "100%";
        iframe.style.position = "fixed";
        iframe.style.top = "0";
        iframe.style.left = "0";
        iframe.style.right = "0";
        iframe.style.left = "0";
        iframe.style.visibility = "hidden";
        iframe.style.zIndex = "0";

        iframe.setAttribute("title", "Customer Portal");
        container.appendChild(iframe);

        window.addEventListener("message", (event: MessageEvent) => {
            if (event.origin !== origin) return;
            if (event.data === "close") (window as any).ff.open();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mount);
    } else {
        mount();
    }
})();
