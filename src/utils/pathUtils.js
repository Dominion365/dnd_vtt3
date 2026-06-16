/**
 * Normalizes a file path for use in the renderer.
 * Converts absolute filesystem paths to local:// URLs for Electron compatibility,
 * or /local-source/ paths for browser compatibility (via Vite middleware).
 * 
 * @param {string} path - The path to normalize
 * @returns {string} The normalized path
 */
/**
 * Returns true if the given URL is resolvable by remote clients
 * (i.e. served by the game server, or a data URL, or external HTTP).
 */
export const isShareablePath = (path) => {
    if (!path) return true; // nothing to share; treat as shareable (no-op)
    if (path.startsWith('data:')) return true;
    if (path.startsWith('http://') || path.startsWith('https://')) return true;
    // Anything the production server serves under /assets/, /public/, etc.
    // /local-source/ is ONLY served by the GM's Vite dev middleware.
    if (path.startsWith('/local-source/')) return false;
    if (path.startsWith('local://')) return false;
    if (path.startsWith('/')) return true;
    return false;
};

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsDataURL(blob);
});

/**
 * Re-encode an image blob as WebP using an HTMLImageElement + canvas.
 * Falls back to the original blob if the browser/canvas cannot produce WebP
 * or if the conversion would actually make the file larger.
 */
const reencodeImageBlobAsWebp = async (blob, quality = 0.85) => {
    if (!blob || !blob.type || !blob.type.startsWith('image/')) return blob;
    if (blob.type === 'image/webp') return blob;

    const objectUrl = URL.createObjectURL(blob);
    try {
        const img = await new Promise((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = () => reject(new Error('image decode failed'));
            i.src = objectUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const webpBlob = await new Promise((resolve) => {
            canvas.toBlob(resolve, 'image/webp', quality);
        });
        if (!webpBlob) return blob;
        return webpBlob.size < blob.size ? webpBlob : blob;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
};

/**
 * If `mapPath` is a local-only URL (local:// or /local-source/), fetch it and
 * return a base64 data URL that any client can load. Shareable URLs are
 * returned unchanged. If `convertImagesToWebp` is true, image files are
 * re-encoded as WebP before being embedded. Returns `null` on failure.
 */
export const inlineLocalMapAsDataUrl = async (mapPath, options = {}) => {
    if (!mapPath) return mapPath;
    if (isShareablePath(mapPath)) return mapPath;

    const response = await fetch(mapPath);
    if (!response.ok) {
        throw new Error(`Failed to read local map (${response.status})`);
    }
    let blob = await response.blob();

    if (options.convertImagesToWebp && blob.type.startsWith('image/')) {
        try {
            blob = await reencodeImageBlobAsWebp(blob, options.webpQuality ?? 0.85);
        } catch (err) {
            console.warn('[inlineLocalMapAsDataUrl] WebP conversion failed, using original:', err);
        }
    }
    return await blobToDataUrl(blob);
};

export const normalizePathForRenderer = (path) => {
    if (!path) return '';

    const isElectron = !!(window.electronAPI || navigator.userAgent.includes('Electron'));
    const protocol = isElectron ? 'local://' : '/local-source/';

    // If it's already a web relative path, a data URL, or a local:// URL, leave it alone
    if (path.startsWith('/') || path.startsWith('http') || path.startsWith('data:') || path.startsWith('local://')) {
        // Special case: if it starts with a drive letter but also a slash (like /D:\...)
        if (path.startsWith('/') && path.match(/^\/[A-Za-z]:[\\/]/)) {
            const rawPath = path.slice(1).replace(/\\/g, '/');
            return isElectron ? `local://${rawPath}` : `/local-source/${rawPath}`;
        }
        return path;
    }

    // Check if it's a Windows-style absolute path (e.g., C:\... or D:\...)
    if (path.match(/^[A-Za-z]:[\\/]/)) {
        // Normalize to forward slashes and prepend the appropriate protocol/prefix
        const rawPath = path.replace(/\\/g, '/');
        return isElectron ? `local://${rawPath}` : `/local-source/${rawPath}`;
    }

    return path;
};
