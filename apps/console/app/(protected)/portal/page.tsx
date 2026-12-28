"use client";
import Script from "next/script";

export default function PortalPreview() {
    return (
        <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
            <h1>Portal Preview</h1>
            <div>
                <button
                    onClick={() => {
                        if (window && (window as any).ff) {
                            (window as any).ff.open();
                        }
                    }}
                >
                    Show
                </button>
            </div>
            <div>
                <Script
                    src="http://localhost:3001/loader.js"
                    data-client-id="kyles_company_1"
                    defer
                />
                <div id="firstfix-portal"></div>
            </div>
        </main>
    );
}
