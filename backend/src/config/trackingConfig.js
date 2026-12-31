// Time limits and policies of the vehicle tracking system (Phase 11).
// Every value has a safe default. You may change them with optional environment variables.

export const OPERATIONAL_STATUSES = ['in_service', 'out_of_service'];

// Statuses an administrator can report by hand
export const MANUAL_STATUSES = [
  'departed',
  'reached_stop',
  'at_stop',
  'approaching_stop',
  'delayed',
  'completed',
  'out_of_service'
];

function readNumber(name, fallback, min = 1) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= min ? value : fallback;
}

export const TRACKING_CONFIG = Object.freeze({
  // A GPS position counts as "LIVE GPS" when it is at most this old
  liveWindowSeconds: readNumber('TRACKING_LIVE_WINDOW_SECONDS', 120),

  // A manual admin update counts as "VERIFIED UPDATE" when it is at most this old
  manualFreshMinutes: readNumber('TRACKING_MANUAL_FRESH_MINUTES', 30),

  // Older information is shown as "STALE" (last known) until this age. After that it is ignored.
  staleHours: readNumber('TRACKING_STALE_HOURS', 12),

  // GPS history older than this is deleted automatically by the database
  gpsRetentionDays: readNumber('TRACKING_GPS_RETENTION_DAYS', 30),

  // A GPS update whose own timestamp is older than this is rejected
  gpsMaxAgeSeconds: readNumber('TRACKING_GPS_MAX_AGE_SECONDS', 600),

  // A GPS update whose timestamp is further in the future than this is rejected (clock mistakes)
  gpsFutureToleranceSeconds: 60,

  // The same vehicle may send at most one accepted update in this time
  minUpdateIntervalSeconds: readNumber('TRACKING_MIN_INTERVAL_SECONDS', 5),

  // Values above this are not realistic for a bus, train or launch
  maxSpeedKmh: 200,

  // A manual update may be dated at most this far back
  manualMaxBackdateHours: 24,

  maxHistoryPageSize: 100
});