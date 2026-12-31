// FILE: frontend/src/services/trackingService.js
import apiClient from '../api/apiClient';

// The same limits as the server defaults. The server also sends its own limits with every answer.
export const DEFAULT_THRESHOLDS = {
  liveWindowSeconds: 120,
  manualFreshMinutes: 30,
  staleHours: 12
};

export const MANUAL_STATUS_LABELS = {
  departed: 'Departed',
  reached_stop: 'Reached a stop',
  at_stop: 'Currently at a stop',
  approaching_stop: 'Approaching the next stop',
  delayed: 'Delayed',
  completed: 'Journey completed',
  out_of_service: 'Out of service'
};

// ---------------- public API ----------------
export async function fetchRouteStatus(routeId) {
  const response = await apiClient.get(`/transport/routes/${routeId}/status`);
  return response.data;
}

// One small status per route (for the search result cards). Returns { summaries, thresholds }.
export async function fetchStatusSummary(routeIds) {
  const ids = [...new Set(routeIds)].slice(0, 30);
  if (ids.length === 0) return { summaries: [], thresholds: DEFAULT_THRESHOLDS };
  const response = await apiClient.get('/transport/status-summary', {
    params: { routeIds: ids.join(',') }
  });
  return {
    summaries: Array.isArray(response.data) ? response.data : [],
    thresholds: response.meta?.thresholds || DEFAULT_THRESHOLDS
  };
}

// ---------------- time helpers (Bangladesh time) ----------------
const DHAKA = 'Asia/Dhaka';

const dhakaDay = (date) =>
  date.toLocaleDateString('en-CA', { timeZone: DHAKA }); // YYYY-MM-DD

export function formatDhakaTime(iso, now = Date.now()) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = date.toLocaleTimeString('en-GB', {
    timeZone: DHAKA,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  if (dhakaDay(date) === dhakaDay(new Date(now))) return time;
  const day = date.toLocaleDateString('en-GB', { timeZone: DHAKA, day: 'numeric', month: 'short' });
  return `${day}, ${time}`;
}

export function formatDhakaClock(timestampMs) {
  return new Date(timestampMs).toLocaleTimeString('en-GB', {
    timeZone: DHAKA,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

// 45 -> "45 seconds ago", 200 -> "3 minutes ago"
export function formatAge(seconds) {
  if (seconds === null || seconds === undefined) return '';
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${Math.round(seconds)} seconds ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(seconds / 3600);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(seconds / 86400);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

// ---------------- keeping the label honest ----------------
// The server decides the status at the moment it answers. If the page cannot reach the server
// for a while (or the user keeps the page open), the old answer must not keep saying "LIVE".
// This downgrades the label on the user's device using the time that has passed since the answer.
export function applyClientFreshness(status, fetchedAtMs, nowMs, thresholds = DEFAULT_THRESHOLDS) {
  if (!status) return status;

  const extra = fetchedAtMs ? Math.max(0, Math.round((nowMs - fetchedAtMs) / 1000)) : 0;
  const withAge = (value) => (value === null || value === undefined ? value : value + extra);

  const next = {
    ...status,
    ageSeconds: withAge(status.ageSeconds),
    gps: status.gps
      ? {
          ...status.gps,
          ageSeconds: withAge(status.gps.ageSeconds),
          isLive: withAge(status.gps.ageSeconds) <= thresholds.liveWindowSeconds
        }
      : null,
    manual: status.manual ? { ...status.manual, ageSeconds: withAge(status.manual.ageSeconds) } : null,
    downgraded: false
  };

  // An "out of service" decision does not expire
  if (status.operationalStatus === 'out_of_service') return next;

  const staleSeconds = thresholds.staleHours * 3600;

  if (status.state === 'live_gps' && next.ageSeconds > thresholds.liveWindowSeconds) {
    return {
      ...next,
      state: 'stale',
      label: 'STALE',
      message: 'Last known GPS position. No newer update has arrived.',
      downgraded: true
    };
  }

  if (
    status.state === 'verified_update' &&
    next.ageSeconds > thresholds.manualFreshMinutes * 60
  ) {
    return {
      ...next,
      state: 'stale',
      label: 'STALE',
      message: `${status.message}. This is the last report and may be out of date.`,
      downgraded: true
    };
  }

  if (status.state === 'stale' && next.ageSeconds > staleSeconds) {
    return {
      ...next,
      state: 'unavailable',
      label: 'UNAVAILABLE',
      message: 'No recent information is available.',
      gps: null,
      stop: null,
      nextStop: null,
      downgraded: true
    };
  }

  return next;
}

// The best status of a list (used for the headline of a route)
const PRIORITY = ['live_gps', 'verified_update', 'stale', 'estimated', 'unavailable'];
export function bestStateOf(states) {
  return PRIORITY.find((state) => states.includes(state)) || 'unavailable';
}