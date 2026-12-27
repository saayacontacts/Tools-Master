export const QR_IDLE_TIMEOUT_MS = 5 * 60 * 1000; // Close QR session after 5 minutes without interaction

// Hard replay-safety cap for the QR URL fragment itself. The desktop tab stays
// authoritative and closes the session immediately on 5-minute inactivity,
// manual close, or leaving/closing the website.
export const QR_SESSION_MAX_LINK_TTL_MS = 24 * 60 * 60 * 1000;

const DISCRETE_ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart'] as const;
const CONTINUOUS_ACTIVITY_EVENTS = ['mousemove', 'wheel', 'scroll'] as const;

export interface ActivityListenerOptions {
  /** Minimum ms between firing for continuous events like mousemove/scroll. */
  continuousThrottleMs?: number;
  /** Minimum ms between firing for discrete events like click/keydown/tap. */
  discreteThrottleMs?: number;
}

/**
 * Listens for real user interactions across the page (including scrollable
 * containers and modals via capture phase) and invokes `onActivity` throttled.
 */
export function attachUserActivityListeners(
  onActivity: () => void,
  options: ActivityListenerOptions = {}
): () => void {
  const continuousThrottleMs = options.continuousThrottleMs ?? 1000;
  const discreteThrottleMs = options.discreteThrottleMs ?? 250;
  let lastFiredAt = 0;

  const trigger = (minGapMs: number) => {
    const now = Date.now();
    if (now - lastFiredAt < minGapMs) return;
    lastFiredAt = now;
    onActivity();
  };

  const handleDiscrete = () => trigger(discreteThrottleMs);
  const handleContinuous = () => trigger(continuousThrottleMs);

  const listenerOpts: AddEventListenerOptions = { passive: true, capture: true };

  for (const eventName of DISCRETE_ACTIVITY_EVENTS) {
    window.addEventListener(eventName, handleDiscrete, listenerOpts);
  }
  for (const eventName of CONTINUOUS_ACTIVITY_EVENTS) {
    window.addEventListener(eventName, handleContinuous, listenerOpts);
  }

  return () => {
    for (const eventName of DISCRETE_ACTIVITY_EVENTS) {
      window.removeEventListener(eventName, handleDiscrete, listenerOpts);
    }
    for (const eventName of CONTINUOUS_ACTIVITY_EVENTS) {
      window.removeEventListener(eventName, handleContinuous, listenerOpts);
    }
  };
}
