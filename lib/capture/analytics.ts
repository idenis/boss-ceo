/**
 * BOSS Capture — Analytics / Observability
 * Centralized event tracking for capture operations
 */

import type { CaptureAnalyticsEvent } from './types';

const events: CaptureAnalyticsEvent[] = [];

export function trackCaptureEvent(event: CaptureAnalyticsEvent) {
  events.push(event);
  console.log(`[Capture] ${event.type}`, event);

  // Future: send to BOSS runtime-events system
  // Future: PostHog / Sentry integration
}

export function getCaptureEvents(): CaptureAnalyticsEvent[] {
  return [...events];
}
