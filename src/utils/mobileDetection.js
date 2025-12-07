/**
 * mobileDetection.js
 * Mobile device detection and optimization utilities for D&D VTT
 * 
 * Features:
 * - Touch device detection
 * - Screen size optimization
 * - Device capability detection
 * - Performance optimization for mobile
 */

export const MOBILE_BREAKPOINTS = {
  MOBILE: 768,
  TABLET: 1024,
  DESKTOP: 1200,
  LARGE_DESKTOP: 1920
};

export const DEVICE_TYPES = {
  MOBILE: 'mobile',
  TABLET: 'tablet',
  DESKTOP: 'desktop',
  TV: 'tv'
};

export const ORIENTATIONS = {
  PORTRAIT: 'portrait',
  LANDSCAPE: 'landscape'
};

/**
 * Detect if device supports touch
 */
export const isTouchDevice = () => {
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    navigator.msMaxTouchPoints > 0 ||
    // Check for touch-capable device via user agent
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  );
};

/**
 * Detect device type based on screen size and touch capability
 */
export const detectDeviceType = () => {
  const width = window.innerWidth;
  const hasTouch = isTouchDevice();
  
  if (width <= MOBILE_BREAKPOINTS.MOBILE || (hasTouch && width < 900)) {
    return DEVICE_TYPES.MOBILE;
  } else if (width <= MOBILE_BREAKPOINTS.TABLET) {
    return DEVICE_TYPES.TABLET;
  } else if (width >= 2400) {
    return DEVICE_TYPES.TV;
  } else {
    return DEVICE_TYPES.DESKTOP;
  }
};

/**
 * Get current screen orientation
 */
export const getScreenOrientation = () => {
  return window.innerHeight > window.innerWidth ? ORIENTATIONS.PORTRAIT : ORIENTATIONS.LANDSCAPE;
};

/**
 * Check if device is in portrait mode
 */
export const isPortrait = () => {
  return getScreenOrientation() === ORIENTATIONS.PORTRAIT;
};

/**
 * Check if device is in landscape mode
 */
export const isLandscape = () => {
  return getScreenOrientation() === ORIENTATIONS.LANDSCAPE;
};

/**
 * Get device pixel ratio
 */
export const getDevicePixelRatio = () => {
  return window.devicePixelRatio || 1;
};

/**
 * Check if device has high DPI display
 */
export const isHighDPI = () => {
  return getDevicePixelRatio() >= 2;
};

/**
 * Get safe area insets for devices with notches
 */
export const getSafeAreaInsets = () => {
  const style = getComputedStyle(document.documentElement);
  return {
    top: parseInt(style.getPropertyValue('--safe-area-inset-top') || '0'),
    right: parseInt(style.getPropertyValue('--safe-area-inset-right') || '0'),
    bottom: parseInt(style.getPropertyValue('--safe-area-inset-bottom') || '0'),
    left: parseInt(style.getPropertyValue('--safe-area-inset-left') || '0')
  };
};

/**
 * Detect device capabilities
 */
export const getDeviceCapabilities = () => {
  const capabilities = {
    hasTouch: isTouchDevice(),
    deviceType: detectDeviceType(),
    orientation: getScreenOrientation(),
    pixelRatio: getDevicePixelRatio(),
    isHighDPI: isHighDPI(),
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    hasAccelerometer: 'DeviceMotionEvent' in window,
    hasGyroscope: 'DeviceOrientationEvent' in window,
    hasVibration: 'vibrate' in navigator,
    hasWebGL: (() => {
      try {
        const canvas = document.createElement('canvas');
        return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
      } catch (e) {
        return false;
      }
    })(),
    supportsWebRTC: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    supportsServiceWorker: 'serviceWorker' in navigator,
    connectionType: 'connection' in navigator ? navigator.connection.effectiveType : 'unknown'
  };

  return capabilities;
};

/**
 * Optimize performance settings for device type
 */
export const getOptimizedSettings = () => {
  const capabilities = getDeviceCapabilities();
  const settings = {
    // Animation settings
    enableAnimations: true,
    animationDuration: 300,
    useGPUAcceleration: true,
    
    // Touch settings
    touchSensitivity: 1.0,
    enableTouchGestures: capabilities.hasTouch,
    enableTouchFeedback: capabilities.hasTouch,
    
    // Performance settings
    maxFPS: 60,
    enableVSync: true,
    textureQuality: 'high',
    shadowQuality: 'medium',
    
    // UI settings
    uiScale: 1.0,
    hudScale: 1.0,
    enableResponsiveUI: true,
    
    // Network settings
    preloadAssets: true,
    enableImageCompression: false,
    cacheStrategy: 'memory'
  };

  // Mobile-specific optimizations
  if (capabilities.deviceType === DEVICE_TYPES.MOBILE) {
    settings.maxFPS = 30; // Reduce FPS for battery
    settings.enableAnimations = false; // Disable for performance
    settings.useGPUAcceleration = false; // May cause issues on older devices
    settings.textureQuality = 'low'; // Reduce texture quality
    settings.shadowQuality = 'off'; // Disable shadows
    settings.uiScale = 1.2; // Slightly larger UI for touch
    settings.hudScale = 1.2;
    settings.preloadAssets = false; // Save bandwidth
    settings.enableImageCompression = true; // Compress images for faster loading
  }
  
  // Tablet optimizations
  if (capabilities.deviceType === DEVICE_TYPES.TABLET) {
    settings.uiScale = 1.1;
    settings.hudScale = 1.1;
    settings.maxFPS = 45; // Middle ground
  }

  // High DPI optimizations
  if (capabilities.isHighDPI) {
    settings.textureQuality = 'high';
    settings.enableImageCompression = false; // Don't compress high DPI images
  }

  // Low-end device detection
  if (capabilities.connectionType === 'slow-2g' || capabilities.connectionType === '2g') {
    settings.preloadAssets = false;
    settings.enableImageCompression = true;
    settings.textureQuality = 'low';
    settings.maxFPS = 24;
  }

  return settings;
};

/**
 * Check if device meets minimum requirements for D&D VTT
 */
export const meetsMinimumRequirements = () => {
  const capabilities = getDeviceCapabilities();
  
  // Minimum requirements
  const requirements = {
    hasWebGL: capabilities.hasWebGL,
    minWidth: Math.min(capabilities.screenWidth, capabilities.screenHeight) >= 480,
    minTouchPoints: capabilities.hasTouch ? navigator.maxTouchPoints >= 1 : true,
    hasServiceWorker: capabilities.supportsServiceWorker
  };

  return requirements;
};

/**
 * Get performance recommendations for current device
 */
export const getPerformanceRecommendations = () => {
  const capabilities = getDeviceCapabilities();
  const recommendations = [];
  
  // Check screen size
  if (capabilities.screenWidth < 768) {
    recommendations.push({
      type: 'warning',
      message: 'Screen is quite small for optimal gameplay',
      solution: 'Consider rotating device to landscape mode for better experience'
    });
  }

  // Check for touch support
  if (!capabilities.hasTouch && (capabilities.deviceType === DEVICE_TYPES.MOBILE || capabilities.deviceType === DEVICE_TYPES.TABLET)) {
    recommendations.push({
      type: 'info',
      message: 'Touch input not detected',
      solution: 'Connect a touch screen or use mouse/keyboard for input'
    });
  }

  // Check connection speed
  if (capabilities.connectionType === 'slow-2g' || capabilities.connectionType === '2g') {
    recommendations.push({
      type: 'warning',
      message: 'Slow internet connection detected',
      solution: 'Consider downloading maps for offline play or using Wi-Fi'
    });
  }

  // Check for acceleration
  if (!capabilities.hasWebGL) {
    recommendations.push({
      type: 'error',
      message: 'WebGL not supported',
      solution: 'Update your browser or try a different one (Chrome, Firefox, Safari)'
    });
  }

  return recommendations;
};

/**
 * Auto-apply mobile optimizations
 */
export const applyMobileOptimizations = () => {
  const deviceType = detectDeviceType();
  
  // Add device class to body for CSS targeting
  document.body.classList.add(`device-${deviceType}`);
  
  // Add orientation class
  document.body.classList.add(`orientation-${getScreenOrientation()}`);
  
  // Add touch class if device has touch
  if (isTouchDevice()) {
    document.body.classList.add('touch-device');
  }

  // Set CSS custom properties for safe areas
  const safeArea = getSafeAreaInsets();
  document.documentElement.style.setProperty('--safe-area-inset-top', `${safeArea.top}px`);
  document.documentElement.style.setProperty('--safe-area-inset-right', `${safeArea.right}px`);
  document.documentElement.style.setProperty('--safe-area-inset-bottom', `${safeArea.bottom}px`);
  document.documentElement.style.setProperty('--safe-area-inset-left', `${safeArea.left}px`);

  // Set viewport meta tag for mobile devices
  if (deviceType === DEVICE_TYPES.MOBILE || deviceType === DEVICE_TYPES.TABLET) {
    let viewport = document.querySelector('meta[name=viewport]');
    if (!viewport) {
      viewport = document.createElement('meta');
      viewport.name = 'viewport';
      document.head.appendChild(viewport);
    }
    viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
  }
};

/**
 * Monitor device orientation changes
 */
export const onOrientationChange = (callback) => {
  const handleOrientationChange = () => {
    // Delay callback to ensure dimensions are updated
    setTimeout(() => {
      callback({
        orientation: getScreenOrientation(),
        width: window.innerWidth,
        height: window.innerHeight,
        deviceType: detectDeviceType()
      });
    }, 100);
  };

  window.addEventListener('orientationchange', handleOrientationChange);
  window.addEventListener('resize', handleOrientationChange);

  // Return cleanup function
  return () => {
    window.removeEventListener('orientationchange', handleOrientationChange);
    window.removeEventListener('resize', handleOrientationChange);
  };
};

/**
 * Check if device supports immersive fullscreen
 */
export const supportsImmersiveFullscreen = () => {
  return 'webkitDisplayingFullscreen' in document ||
         'mozDisplayingFullscreen' in document ||
         'msDisplayingFullscreen' in document;
};

/**
 * Request fullscreen for mobile devices
 */
export const requestMobileFullscreen = () => {
  const element = document.documentElement;
  
  if (element.requestFullscreen) {
    return element.requestFullscreen();
  } else if (element.webkitRequestFullscreen) {
    return element.webkitRequestFullscreen();
  } else if (element.mozRequestFullScreen) {
    return element.mozRequestFullScreen();
  } else if (element.msRequestFullscreen) {
    return element.msRequestFullscreen();
  }
  
  return Promise.reject(new Error('Fullscreen not supported'));
};

/**
 * Exit fullscreen
 */
export const exitFullscreen = () => {
  if (document.exitFullscreen) {
    return document.exitFullscreen();
  } else if (document.webkitExitFullscreen) {
    return document.webkitExitFullscreen();
  } else if (document.mozCancelFullScreen) {
    return document.mozCancelFullScreen();
  } else if (document.msExitFullscreen) {
    return document.msExitFullscreen();
  }
  
  return Promise.reject(new Error('Exit fullscreen not supported'));
};

// Export constants and default utility
export default {
  isTouchDevice,
  detectDeviceType,
  getScreenOrientation,
  isPortrait,
  isLandscape,
  getDeviceCapabilities,
  getOptimizedSettings,
  meetsMinimumRequirements,
  getPerformanceRecommendations,
  applyMobileOptimizations,
  onOrientationChange,
  supportsImmersiveFullscreen,
  requestMobileFullscreen,
  exitFullscreen,
  MOBILE_BREAKPOINTS,
  DEVICE_TYPES,
  ORIENTATIONS
};