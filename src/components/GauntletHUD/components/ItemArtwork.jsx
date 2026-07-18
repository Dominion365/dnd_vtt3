import React, { useEffect, useState } from 'react';
import { getCompendiumImageWithFallback } from '../../../utils/compendiumImageLoader';

const ItemArtwork = ({ item, fallback = '📦', alt = '' }) => {
  const [imagePath, setImagePath] = useState(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setImagePath(null);
    setImageFailed(false);

    getCompendiumImageWithFallback(item, 'items').then(path => {
      if (!cancelled) setImagePath(path);
    }).catch(() => {
      if (!cancelled) setImageFailed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [item?.name, item?.originalName, item?.source]);

  if (!imagePath || imageFailed) return fallback;

  return (
    <img
      src={imagePath}
      alt={alt}
      draggable="false"
      onError={() => setImageFailed(true)}
    />
  );
};

export default ItemArtwork;
