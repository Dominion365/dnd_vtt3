const STORAGE_KEY = 'tokenCrops.v1';

const loadAll = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveAll = (all) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota / private-mode failures
  }
};

export const getTokenCrop = (sourceImage) => {
  if (!sourceImage) return null;
  return loadAll()[sourceImage] || null;
};

export const setTokenCrop = (sourceImage, crop) => {
  if (!sourceImage) return;
  const all = loadAll();
  all[sourceImage] = crop;
  saveAll(all);
};

export const clearTokenCrop = (sourceImage) => {
  if (!sourceImage) return;
  const all = loadAll();
  delete all[sourceImage];
  saveAll(all);
};

export const renderCroppedDataUrl = (sourceImage, crop) =>
  new Promise((resolve, reject) => {
    if (!sourceImage || !crop) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sx = Math.max(0, Math.round(crop.x * img.naturalWidth));
        const sy = Math.max(0, Math.round(crop.y * img.naturalHeight));
        const sSize = Math.max(
          1,
          Math.round(crop.size * Math.min(img.naturalWidth, img.naturalHeight))
        );
        const outSize = Math.min(512, sSize);
        const canvas = document.createElement('canvas');
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, outSize, outSize);
        resolve(canvas.toDataURL('image/webp', 0.9));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = reject;
    img.src = sourceImage;
  });
