/**
 * Resource loading utility with error handling and cache management
 */

/**
 * Safely load a script with error handling
 * @param {string} src - Script source URL
 * @returns {Promise} - Promise that resolves when script is loaded or rejects on error
 */
export const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    
    script.onload = () => resolve(script);
    script.onerror = () => {
      console.error(`Failed to load script: ${src}`);
      reject(new Error(`Failed to load script: ${src}`));
    };
    
    document.head.appendChild(script);
  });
};

/**
 * Safely load a stylesheet with error handling
 * @param {string} href - Stylesheet URL
 * @returns {Promise} - Promise that resolves when stylesheet is loaded or rejects on error
 */
export const loadStylesheet = (href) => {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    
    link.onload = () => resolve(link);
    link.onerror = () => {
      console.error(`Failed to load stylesheet: ${href}`);
      reject(new Error(`Failed to load stylesheet: ${href}`));
    };
    
    document.head.appendChild(link);
  });
};

/**
 * Safely load an image with error handling
 * @param {string} src - Image source URL
 * @returns {Promise} - Promise that resolves when image is loaded or rejects on error
 */
export const loadImage = (src) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.error(`Failed to load image: ${src}`);
      reject(new Error(`Failed to load image: ${src}`));
    };
    
    img.src = src;
  });
};

/**
 * Add cache-busting parameter to a URL
 * @param {string} url - Original URL
 * @returns {string} - URL with cache-busting parameter
 */
export const addCacheBuster = (url) => {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}_cb=${Date.now()}`;
};

/**
 * Handle resource loading errors gracefully
 * @param {Error} error - The error object
 * @param {string} resourceType - Type of resource (script, stylesheet, image, etc.)
 * @param {string} resourceUrl - URL of the failed resource
 */
export const handleResourceError = (error, resourceType, resourceUrl) => {
  console.error(`Resource loading error (${resourceType}): ${resourceUrl}`, error);
  
  // You can add more sophisticated error handling here:
  // - Show a user-friendly notification
  // - Retry loading with a different approach
  // - Fall back to alternative resources
  
  // For now, we'll just log the error and prevent it from crashing the app
  return null;
};

/**
 * Safely load a module with error handling and retry logic
 * @param {string} modulePath - Path to the module to import
 * @param {number} retryCount - Number of retries (default: 3)
 * @returns {Promise} - Promise that resolves with the module or rejects on error
 */
export const safeImport = async (modulePath, retryCount = 3) => {
  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      const module = await import(/* @vite-ignore */ modulePath);
      return module;
    } catch (error) {
      console.warn(`Import attempt ${attempt} failed for ${modulePath}:`, error);
      
      if (attempt === retryCount) {
        console.error(`Failed to import module after ${retryCount} attempts: ${modulePath}`, error);
        throw error;
      }
      
      // Wait before retrying with exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
    }
  }
};

/**
 * Global error handler for unhandled resource loading errors
 */
export const setupGlobalResourceErrorHandler = () => {
  // Handle unhandled promise rejections (including resource loading failures)
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason && event.reason.message &&
        (event.reason.message.includes('Failed to load') ||
         event.reason.message.includes('ERR_CACHE_READ_FAILURE') ||
         event.reason.message.includes('Import'))) {
      console.error('Unhandled resource loading error:', event.reason);
      event.preventDefault(); // Prevent the error from showing in the console
    }
  });
  
  // Handle script loading errors
  window.addEventListener('error', (event) => {
    if (event.target && (event.target.tagName === 'SCRIPT' || event.target.tagName === 'LINK')) {
      const resourceType = event.target.tagName.toLowerCase();
      const resourceUrl = event.target.src || event.target.href;
      console.error(`Resource loading error (${resourceType}): ${resourceUrl}`);
      event.preventDefault();
    }
  }, true);
};
