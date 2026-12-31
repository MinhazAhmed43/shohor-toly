import apiClient from '../api/apiClient';

// --------------------------------------------------
// Constants
// --------------------------------------------------
export const TRANSPORT_TABS = [
  { id: 'all', label: 'All Modes' },
  { id: 'bus', label: 'Bus' },
  { id: 'train', label: 'Train' },
  { id: 'launch', label: 'Launch' }
];

export const TYPE_LABELS = {
  bus: 'Bus',
  train: 'Train',
  launch: 'Launch'
};

// Bangladesh week order (Saturday first)
export const WEEKDAYS = [
  { id: 'saturday', short: 'Sat', label: 'Saturday' },
  { id: 'sunday', short: 'Sun', label: 'Sunday' },
  { id: 'monday', short: 'Mon', label: 'Monday' },
  { id: 'tuesday', short: 'Tue', label: 'Tuesday' },
  { id: 'wednesday', short: 'Wed', label: 'Wednesday' },
  { id: 'thursday', short: 'Thu', label: 'Thursday' },
  { id: 'friday', short: 'Fri', label: 'Friday' }
];

export const PASSENGER_CATEGORY_LABELS = {
  general: 'General',
  student: 'Student',
  child: 'Child',
  senior: 'Senior'
};

const DATA_STATUS_INFO = {
  verified: { label: 'Verified', variant: 'green' },
  estimated: { label: 'Estimated', variant: 'orange' },
  unverified: { label: 'Unverified', variant: 'gray' }
};

const SCHEDULE_STATUS_INFO = {
  active: { label: 'Active', variant: 'green' },
  seasonal: { label: 'Seasonal', variant: 'orange' },
  suspended: { label: 'Suspended', variant: 'red' }
};

export function getDataStatusInfo(status) {
  return DATA_STATUS_INFO[status] || DATA_STATUS_INFO.unverified;
}

export function getScheduleStatusInfo(status) {
  return SCHEDULE_STATUS_INFO[status] || SCHEDULE_STATUS_INFO.active;
}

// --------------------------------------------------
// Formatting helpers
// --------------------------------------------------

// "14:30" -> "2:30 PM"
export function formatTime(value) {
  if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value || '—';
  const [hours, minutes] = value.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

// 95 -> "1h 35m"
export function formatDuration(totalMinutes) {
  const minutes = Number(totalMinutes);
  if (!minutes || minutes < 1) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${hours}h ${rest}m`;
  if (hours) return `${hours}h`;
  return `${rest}m`;
}

export function formatFare(amount) {
  const value = Number(amount);
  if (Number.isNaN(value)) return '—';
  return `৳${value}`;
}

export function summarizeDays(days) {
  if (!Array.isArray(days) || days.length === 0) return 'No days set';
  if (days.length === 7) return 'Every day';
  return WEEKDAYS.filter((day) => days.includes(day.id))
    .map((day) => day.short)
    .join(', ');
}

// Today's date as YYYY-MM-DD (device local time)
export function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// "2026-12-12" -> "Saturday, 12 Dec 2026"
export function formatJourneyDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function formatVerifiedDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// --------------------------------------------------
// API calls (public)
// --------------------------------------------------
function cleanParams(params) {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (!text || text === 'all') return;
    cleaned[key] = text;
  });
  return cleaned;
}

export async function fetchTransportRoutes({ transportType, from, to, search } = {}) {
  const response = await apiClient.get('/transport/routes', {
    params: cleanParams({ transportType, from, to, search })
  });
  return Array.isArray(response.data) ? response.data : [];
}

// Direct route search. Returns { options, meta }.
// Every option has a "legs" list (a direct route has exactly one leg).
export async function searchTransportRoutes({ from, to, transportType, date } = {}) {
  const response = await apiClient.get('/transport/search', {
    params: cleanParams({ from, to, transportType, date })
  });
  return {
    options: Array.isArray(response.data) ? response.data : [],
    meta: response.meta || {}
  };
}

// Route details. With fromStop + toStop (a stop id, or "start" / "end") the answer also
// contains the chosen trip: stops in between, schedules for the date and the fare.
export async function fetchTransportRouteById(id, { fromStop, toStop, date } = {}) {
  const response = await apiClient.get(`/transport/routes/${id}`, {
    params: cleanParams({ fromStop, toStop, date })
  });
  return response.data;
}

// Every transport type with the number of active routes
export async function fetchTransportTypes() {
  const response = await apiClient.get('/transport/types');
  return Array.isArray(response.data) ? response.data : [];
}

// Active routes + their stops that have a map location (for the overview map)
export async function fetchTransportMapData({ transportType } = {}) {
  const response = await apiClient.get('/transport/map', {
    params: cleanParams({ transportType })
  });
  return Array.isArray(response.data) ? response.data : [];
}

// --------------------------------------------------
// Search helpers (Phase 10)
// --------------------------------------------------

// The first (and for now the only) leg of a search result
export function getPrimaryLeg(option) {
  return option?.legs?.[0] || null;
}

// Link to the route details page, remembering the chosen stops and travel date
export function buildRouteDetailsPath(routeId, { fromStop, toStop, date } = {}) {
  const params = new URLSearchParams();
  if (fromStop && toStop) {
    params.set('fromStop', fromStop);
    params.set('toStop', toStop);
  }
  if (date) params.set('date', date);
  const query = params.toString();
  return `/transport/${routeId}${query ? `?${query}` : ''}`;
}

// "  Gulistan,  DHAKA " -> "gulistan dhaka"
export function normalizePlace(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

// Checks the search form. Returns an object with one message per wrong field (empty = valid).
// Both fields empty is allowed: it simply shows all routes.
export function validateSearchInput({ from, to, date }) {
  const errors = {};
  const cleanFrom = (from || '').trim();
  const cleanTo = (to || '').trim();

  if (!cleanFrom && !cleanTo) return errors;

  if (!cleanFrom) errors.from = 'Enter the starting location.';
  if (!cleanTo) errors.to = 'Enter the destination.';
  if (cleanFrom.length > 100) errors.from = 'Starting location is too long.';
  if (cleanTo.length > 100) errors.to = 'Destination is too long.';

  if (cleanFrom && cleanTo && normalizePlace(cleanFrom) === normalizePlace(cleanTo)) {
    errors.to = 'Starting location and destination cannot be the same.';
  }

  if (date && cleanFrom && cleanTo) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = 'Choose a valid date.';
    else if (date < todayISO()) errors.date = 'Choose today or a later date.';
  }

  return errors;
}

// The weakest data status of a list of records, so an unverified record is never shown as verified
export function worstDataStatus(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  if (items.some((item) => !item.dataStatus || item.dataStatus === 'unverified')) return 'unverified';
  if (items.some((item) => item.dataStatus === 'estimated')) return 'estimated';
  return 'verified';
}