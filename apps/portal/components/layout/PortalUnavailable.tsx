import PortalError from "./PortalError";

/**
 * Shown when the portal can't load at all (bad link, unknown company, DB
 * down). We don't know whose number to show, so no phone here; `error` is
 * logged for us, never shown to the customer.
 */
const PortalUnavailable = ({ error }: { error?: string }) => {
    if (error) console.error("[portal] unavailable:", error);
    return <PortalError />;
};

export default PortalUnavailable;
