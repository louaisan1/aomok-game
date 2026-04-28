export function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  ) || (window.innerWidth <= 768 && 'ontouchstart' in window);
}

export function supportsGyroscope(): boolean {
  return 'DeviceOrientationEvent' in window;
}

export function isLandscape(): boolean {
  return window.innerWidth > window.innerHeight;
}

export function getDevicePixelRatio(): number {
  const dpr = window.devicePixelRatio || 1;
  return Math.min(dpr, 2);
}

export function getPerformanceTier(): 'low' | 'medium' | 'high' {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) return 'low';

  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  if (debugInfo) {
    const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL).toLowerCase();
    if (renderer.includes('mali-4') || renderer.includes('adreno 3')) return 'low';
    if (renderer.includes('nvidia') || renderer.includes('radeon')) return 'high';
  }

  if (isMobileDevice()) return 'medium';
  return 'high';
}
