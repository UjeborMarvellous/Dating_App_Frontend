/**
 * Single source of truth for the "online" window. Set generously above the 30s heartbeat /
 * partner-poll cadence so one missed beat or a little clock skew doesn't flip the dot off.
 */
export const PRESENCE_ONLINE_THRESHOLD_MS = 75000;

/**
 * `lastSeen` is a millisecond epoch timestamp (the API's `last_seen_at` is in seconds — adapters
 * convert it to ms before it ever reaches here). Returns true when the partner was seen within
 * the online window.
 */
export function isOnline(lastSeen: number | null | undefined): boolean {
  if (!lastSeen) return false;
  return Date.now() - lastSeen < PRESENCE_ONLINE_THRESHOLD_MS;
}
