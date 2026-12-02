export function triggerHaptic(intensity: 'light' | 'medium' = 'light'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(intensity === 'medium' ? 16 : 8);
  } catch {
    // Ignore restricted vibration contexts
  }
}
