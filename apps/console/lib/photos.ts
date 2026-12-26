/**
 * Turns a RepairPhoto.storage_key into a URL the browser can load.
 *
 * Photos live in a private bucket, so the real version will sign a
 * short-lived URL with the storage provider's SDK (which is why this is
 * async). Until uploads exist, only seed data has photos: its keys start
 * with "samples/" and are served from this app's public/ folder.
 */
export const resolvePhotoUrl = async (
    storageKey: string,
): Promise<string | null> => {
    if (storageKey.startsWith("samples/")) return `/${storageKey}`;

    // TODO: sign a URL from the storage provider once portal uploads exist.
    return null;
};
