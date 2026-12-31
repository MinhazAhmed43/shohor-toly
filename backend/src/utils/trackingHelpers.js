// Pure helper functions for vehicle tracking (no database access here).
// Used by services/trackingService.js and tested without a database.
import crypto from 'node:crypto';
import { TRACKING_CONFIG, MANUAL_STATUSES } from '../config/trackingConfig.js';
import {
  WEEKDAY_BY_UTC_INDEX,
  findEntryIndex,
  scheduleRunsOn
} from './transportSearchHelpers.js';

export const STATE_LABELS = {
  live_gps: 'LIVE GPS',
  verified_update: 'VERIFIED UPDATE',
  estimated: 'ESTIMATED',
  stale: 'STALE',
  unavailable: 'UNAVAILABLE'
};

export const SOURCE_TEXT = {
  gps: 'GPS device on the vehicle',
  manual: 'Manual update by a Shohor Toly admin',
  schedule: 'Timetable (an estimate, not a real position)',
  none: ''
};

// ---------------------------------------------------
// Device keys (a GPS device proves which vehicle it is with a secret key)
// Key format:  <vehicleId>.<64 hex characters>
// ---------------------------------------------------
const DEVICE_KEY_REGEX = /^([a-f\d]{24})\.([a-f\d]{64})$/i;

export function hashSecret(secret) {
  return crypto.createHash('sha256').update(String(secret)).digest('hex');
}

export function generateDeviceKey(vehicleId) {
  const secret = crypto.randomBytes(32).toString('hex');
  return {
    key: `${vehicleId}.${secret}`,
    hash: hashSecret(secret),
    hint: secret.slice(-4)
  };
}

export function parseDeviceKey(value) {
  if (typeof value !== 'string') return null;
  const match = DEVICE_KEY_REGEX.exec(value.trim());
  return match ? { vehicleId: match[1], secret: match[2].toLowerCase() } : null;
}

export function verifyDeviceSecret(secret, storedHash) {
  if (typeof storedHash !== 'string' || storedHash.length === 0) return false;
  const given = Buffer.from(hashSecret(secret), 'hex');
  const stored = Buffer.from(storedHash, 'hex');
  return given.length === stored.length && crypto.timingSafeEqual(given, stored);
}

// ---------------------------------------------------
// GPS update validation
// Returns { value } for an accepted update, or { rejection: { status, code, message, errors? } }
//   400 INVALID_PAYLOAD      wrong or missing values
//   422 TIMESTAMP_IN_FUTURE  device clock is ahead
//   422 STALE_TIMESTAMP      position is too old
//   409 OUT_OF_ORDER         not newer than the last accepted position
// ---------------------------------------------------
const ISO_START = /^\d{4}-\d{2}-\d{2}T/;

function optionalNumber(value, field, min, max, errors, label) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    errors.push({ field, message: `${label} must be a number between ${min} and ${max}.` });
    return null;
  }
  return value;
}

export function validateGpsPayload(body, { now = new Date(), lastRecordedAt = null, config = TRACKING_CONFIG } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      rejection: {
        status: 400,
        code: 'INVALID_PAYLOAD',
        message: 'Send the position as a JSON object.',
        errors: [{ field: 'body', message: 'A JSON object is required.' }]
      }
    };
  }

  const errors = [];
  const { latitude, longitude } = body;

  if (typeof latitude !== 'number' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    errors.push({ field: 'latitude', message: 'Latitude must be a number between -90 and 90.' });
  }
  if (typeof longitude !== 'number' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    errors.push({ field: 'longitude', message: 'Longitude must be a number between -180 and 180.' });
  }
  if (errors.length === 0 && latitude === 0 && longitude === 0) {
    errors.push({ field: 'latitude', message: 'The position 0, 0 is not a real location.' });
  }

  const speedKmh = optionalNumber(body.speedKmh, 'speedKmh', 0, config.maxSpeedKmh, errors, 'Speed');
  let heading = optionalNumber(body.heading, 'heading', 0, 360, errors, 'Heading');
  if (heading === 360) heading = 0;
  const accuracyMeters = optionalNumber(body.accuracyMeters, 'accuracyMeters', 0, 100000, errors, 'Accuracy');

  let recordedAt = now;
  if (body.recordedAt !== undefined && body.recordedAt !== null) {
    const parsed =
      typeof body.recordedAt === 'string' && ISO_START.test(body.recordedAt)
        ? new Date(body.recordedAt)
        : null;
    if (!parsed || Number.isNaN(parsed.getTime())) {
      errors.push({ field: 'recordedAt', message: 'recordedAt must be an ISO 8601 date and time.' });
    } else {
      recordedAt = parsed;
    }
  }

  if (errors.length > 0) {
    return {
      rejection: { status: 400, code: 'INVALID_PAYLOAD', message: 'The GPS update is not valid.', errors }
    };
  }

  const ageSeconds = (now.getTime() - recordedAt.getTime()) / 1000;
  if (ageSeconds < -config.gpsFutureToleranceSeconds) {
    return {
      rejection: {
        status: 422,
        code: 'TIMESTAMP_IN_FUTURE',
        message: 'The GPS timestamp is in the future. Check the device clock.'
      }
    };
  }
  if (ageSeconds > config.gpsMaxAgeSeconds) {
    return {
      rejection: {
        status: 422,
        code: 'STALE_TIMESTAMP',
        message: `The GPS timestamp is older than ${Math.round(config.gpsMaxAgeSeconds / 60)} minutes, so it was rejected.`
      }
    };
  }
  if (lastRecordedAt && recordedAt.getTime() <= new Date(lastRecordedAt).getTime()) {
    return {
      rejection: {
        status: 409,
        code: 'OUT_OF_ORDER',
        message: 'This update is not newer than the last accepted position.'
      }
    };
  }

  return { value: { latitude, longitude, speedKmh, heading, accuracyMeters, recordedAt } };
}

// ---------------------------------------------------
// Manual update validation (the full set of values, also used when correcting an update)
// ---------------------------------------------------
const STOP_REQUIRED = ['reached_stop', 'at_stop', 'approaching_stop'];

export function validateManualUpdate(input, { sequence, now = new Date(), config = TRACKING_CONFIG }) {
  const errors = [];
  const status = input.status;

  if (!MANUAL_STATUSES.includes(status)) {
    errors.push({ field: 'status', message: 'Choose a valid status.' });
  }

  // Stop: a stop id of this route, or the words "start" / "end"
  let stopEntry = null;
  const hasStop = input.stop !== undefined && input.stop !== null && input.stop !== '';
  if (hasStop) {
    const index = typeof input.stop === 'string' ? findEntryIndex(sequence, input.stop) : -1;
    if (index === -1) {
      errors.push({ field: 'stop', message: "The selected stop is not part of this vehicle's route." });
    } else {
      stopEntry = sequence[index];
    }
  } else if (STOP_REQUIRED.includes(status)) {
    errors.push({ field: 'stop', message: 'Choose the stop for this status.' });
  }

  let delayMinutes = null;
  if (status === 'delayed' && input.delayMinutes !== undefined && input.delayMinutes !== null && input.delayMinutes !== '') {
    const minutes = Number(input.delayMinutes);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
      errors.push({ field: 'delayMinutes', message: 'Delay must be a whole number of minutes (0 to 1440).' });
    } else {
      delayMinutes = minutes;
    }
  }

  let note = '';
  if (input.note !== undefined && input.note !== null) {
    if (typeof input.note !== 'string' || input.note.trim().length > 300) {
      errors.push({ field: 'note', message: 'The note must be text of at most 300 characters.' });
    } else {
      note = input.note.trim();
    }
  }

  let recordedAt = now;
  if (input.recordedAt !== undefined && input.recordedAt !== null && input.recordedAt !== '') {
    const parsed = new Date(input.recordedAt);
    if (Number.isNaN(parsed.getTime())) {
      errors.push({ field: 'recordedAt', message: 'The time is not a valid date and time.' });
    } else {
      const ageHours = (now.getTime() - parsed.getTime()) / 3600000;
      if (parsed.getTime() - now.getTime() > config.gpsFutureToleranceSeconds * 1000) {
        errors.push({ field: 'recordedAt', message: 'The time cannot be in the future.' });
      } else if (ageHours > config.manualMaxBackdateHours) {
        errors.push({
          field: 'recordedAt',
          message: `The time cannot be more than ${config.manualMaxBackdateHours} hours ago.`
        });
      } else {
        recordedAt = parsed;
      }
    }
  }

  if (errors.length > 0) return { errors };

  return {
    value: {
      status,
      stopKey: stopEntry ? stopEntry.key : null,
      stopName: stopEntry ? stopEntry.name : '',
      delayMinutes,
      note,
      recordedAt
    }
  };
}

// ---------------------------------------------------
// Public status of a vehicle
// ---------------------------------------------------
const toIso = (value) => (value ? new Date(value).toISOString() : null);
const ageOf = (value, nowMs) => Math.max(0, Math.round((nowMs - new Date(value).getTime()) / 1000));

function entryInfo(entry) {
  return entry ? { key: entry.key, name: entry.name, position: entry.position } : null;
}

// What a manual update means, using the route's stop order (only the stops an admin named)
export function describeManual(manual, sequence, nowMs) {
  const index = manual.stopKey ? findEntryIndex(sequence, manual.stopKey) : -1;
  const entry = index >= 0 ? sequence[index] : null;
  const stopInfo = entry
    ? entryInfo(entry)
    : manual.stopName
      ? { key: manual.stopKey || null, name: manual.stopName, position: null }
      : null;
  const following = entry && index + 1 < sequence.length ? entryInfo(sequence[index + 1]) : null;
  const name = stopInfo ? stopInfo.name : '';

  let message = '';
  let stop = null;
  let nextStop = null;

  switch (manual.status) {
    case 'reached_stop':
      message = `Reported as reached ${name}`;
      stop = stopInfo;
      nextStop = following;
      break;
    case 'at_stop':
      message = `Reported at ${name}`;
      stop = stopInfo;
      nextStop = following;
      break;
    case 'approaching_stop':
      message = `Reported approaching ${name}`;
      nextStop = stopInfo;
      break;
    case 'departed':
      message = name ? `Reported departed from ${name}` : 'Reported departed';
      stop = stopInfo;
      nextStop = following;
      break;
    case 'delayed':
      message =
        'Reported delayed' +
        (manual.delayMinutes ? ` by about ${manual.delayMinutes} minutes` : '') +
        (name ? ` near ${name}` : '');
      stop = stopInfo;
      break;
    case 'completed':
      message = name ? `Reported journey completed at ${name}` : 'Reported journey completed';
      stop = stopInfo;
      break;
    case 'out_of_service':
      message = 'Reported out of service';
      break;
    default:
      message = 'Reported by an admin';
  }

  return {
    id: manual._id ? String(manual._id) : null,
    status: manual.status,
    message,
    stop,
    nextStop,
    delayMinutes: manual.delayMinutes ?? null,
    note: manual.note || '',
    recordedAt: toIso(manual.recordedAt),
    ageSeconds: ageOf(manual.recordedAt, nowMs)
  };
}

// Timetable-only information. It never says where the vehicle is.
// Times are in Bangladesh time (UTC+6, no daylight saving).
export function computeScheduleEstimate(schedules, now = new Date(), routeStartName = '') {
  const active = schedules.filter((schedule) => schedule.status !== 'suspended');
  if (active.length === 0) {
    return { kind: 'no_schedule', message: 'No schedule information is available.' };
  }

  const dhaka = new Date(now.getTime() + 6 * 3600 * 1000);
  const journey = { date: dhaka.toISOString().slice(0, 10), day: WEEKDAY_BY_UTC_INDEX[dhaka.getUTCDay()] };
  const minutesNow = dhaka.getUTCHours() * 60 + dhaka.getUTCMinutes();
  const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

  const today = active
    .filter((schedule) => scheduleRunsOn(schedule, journey))
    .sort((a, b) => a.departureTime.localeCompare(b.departureTime));

  if (today.length === 0) {
    return {
      kind: 'no_service_today',
      dateChecked: journey.date,
      message: 'No service is scheduled today.'
    };
  }

  const from = routeStartName ? ` from ${routeStartName}` : '';
  const upcoming = today.find((schedule) => toMinutes(schedule.departureTime) >= minutesNow);

  if (upcoming) {
    return {
      kind: 'upcoming',
      dateChecked: journey.date,
      nextDeparture: upcoming.departureTime,
      scheduledArrival: upcoming.arrivalTime || null,
      minutesUntil: toMinutes(upcoming.departureTime) - minutesNow,
      message: `Next scheduled departure today: ${upcoming.departureTime}${from}. This is from the timetable, not the vehicle's position.`
    };
  }

  const last = today[today.length - 1];
  return {
    kind: 'passed',
    dateChecked: journey.date,
    lastScheduledDeparture: last.departureTime,
    message: `Today's scheduled departures have passed (the last was at ${last.departureTime}${from}). There is no live or verified information about this vehicle.`
  };
}

// The status of ONE vehicle. Called every time the status is read, so it is never out of date.
//   vehicle  = vehicle record (lastGps, trackingEnabled, operationalStatus ...)
//   manual   = latest manual update that is not voided (or null)
//   sequence = route sequence (from buildSequence) to name stops
//   schedules = schedule records of the route (for the estimate)
export function deriveVehicleStatus({
  vehicle,
  manual = null,
  sequence = [],
  schedules = [],
  routeStartName = '',
  now = new Date(),
  config = TRACKING_CONFIG,
  includeEstimate = true
}) {
  const nowMs = now.getTime();
  const liveMs = config.liveWindowSeconds * 1000;
  const freshMs = config.manualFreshMinutes * 60 * 1000;
  const staleMs = config.staleHours * 3600 * 1000;
  const operationalStatus = vehicle.operationalStatus || 'in_service';

  const result = (state, source, extra) => ({
    state,
    label: STATE_LABELS[state],
    source,
    sourceText: SOURCE_TEXT[source],
    operationalStatus,
    generatedAt: now.toISOString(),
    updatedAt: null,
    ageSeconds: null,
    message: '',
    stop: null,
    nextStop: null,
    delayMinutes: null,
    note: '',
    gps: null,
    manual: null,
    estimate: null,
    ...extra
  });

  // Administrator decision: out of service. No position is shown.
  if (operationalStatus === 'out_of_service') {
    const changedAt = vehicle.operationalChangedAt || (manual && manual.recordedAt) || null;
    return result('verified_update', 'manual', {
      message: 'Out of service',
      updatedAt: toIso(changedAt),
      ageSeconds: changedAt ? ageOf(changedAt, nowMs) : null
    });
  }

  // GPS (only when tracking is switched on and the position is inside the stale window)
  let gps = null;
  const last = vehicle.lastGps;
  if (
    vehicle.trackingEnabled !== false &&
    last &&
    last.recordedAt &&
    typeof last.latitude === 'number' &&
    typeof last.longitude === 'number'
  ) {
    const age = ageOf(last.recordedAt, nowMs);
    if (age * 1000 <= staleMs) {
      gps = {
        latitude: last.latitude,
        longitude: last.longitude,
        speedKmh: last.speedKmh ?? null,
        heading: last.heading ?? null,
        accuracyMeters: last.accuracyMeters ?? null,
        recordedAt: toIso(last.recordedAt),
        ageSeconds: age,
        isLive: age * 1000 <= liveMs
      };
    }
  }

  // Manual update (an "out of service" report is only valid while the vehicle really is out of service)
  let manualInfo = null;
  if (manual && !manual.voided && manual.status !== 'out_of_service') {
    const described = describeManual(manual, sequence, nowMs);
    if (described.ageSeconds * 1000 <= staleMs) manualInfo = described;
  }

  const manualFields = (info) => ({
    stop: info.stop,
    nextStop: info.nextStop,
    delayMinutes: info.delayMinutes,
    note: info.note
  });

  if (gps && gps.isLive) {
    return result('live_gps', 'gps', {
      message: "Live position from the vehicle's GPS device.",
      updatedAt: gps.recordedAt,
      ageSeconds: gps.ageSeconds,
      gps,
      manual: manualInfo
    });
  }

  if (manualInfo && manualInfo.ageSeconds * 1000 <= freshMs) {
    return result('verified_update', 'manual', {
      message: manualInfo.message,
      updatedAt: manualInfo.recordedAt,
      ageSeconds: manualInfo.ageSeconds,
      ...manualFields(manualInfo),
      gps,
      manual: manualInfo
    });
  }

  // Old information: show the newest one as "last known", never as current
  const candidates = [];
  if (gps) candidates.push({ source: 'gps', ageSeconds: gps.ageSeconds });
  if (manualInfo) candidates.push({ source: 'manual', ageSeconds: manualInfo.ageSeconds });
  candidates.sort((a, b) => a.ageSeconds - b.ageSeconds);

  if (candidates.length > 0) {
    const newest = candidates[0];
    if (newest.source === 'gps') {
      return result('stale', 'gps', {
        message: 'Last known GPS position. The vehicle may have moved since then.',
        updatedAt: gps.recordedAt,
        ageSeconds: gps.ageSeconds,
        gps,
        manual: manualInfo
      });
    }
    return result('stale', 'manual', {
      message: `${manualInfo.message}. This is the last report and may be out of date.`,
      updatedAt: manualInfo.recordedAt,
      ageSeconds: manualInfo.ageSeconds,
      ...manualFields(manualInfo),
      gps,
      manual: manualInfo
    });
  }

  const estimate = includeEstimate ? computeScheduleEstimate(schedules, now, routeStartName) : null;
  if (estimate && (estimate.kind === 'upcoming' || estimate.kind === 'passed')) {
    return result('estimated', 'schedule', { message: estimate.message, estimate });
  }

  return result('unavailable', 'none', {
    message:
      estimate && estimate.kind === 'no_service_today'
        ? 'No service is scheduled today, and there is no live or verified information.'
        : 'No current status information is available.',
    estimate
  });
}

// The best state of several vehicles (used for one route)
const STATE_PRIORITY = ['live_gps', 'verified_update', 'stale', 'estimated', 'unavailable'];
export function bestState(states) {
  for (const state of STATE_PRIORITY) {
    if (states.includes(state)) return state;
  }
  return 'unavailable';
}

// ---------------------------------------------------
// What the API returns (never includes the device key or its hash)
// ---------------------------------------------------
export function serializeVehicle(vehicle, { admin = false } = {}) {
  const base = {
    _id: vehicle._id,
    vehicleCode: vehicle.vehicleCode,
    registrationNumber: vehicle.registrationNumber || '',
    transportType: vehicle.transportType,
    route: vehicle.route?._id ? vehicle.route._id : vehicle.route,
    operationalStatus: vehicle.operationalStatus
  };
  if (!admin) return base;

  return {
    ...base,
    routeInfo: vehicle.route?._id
      ? { _id: vehicle.route._id, name: vehicle.route.name, isActive: vehicle.route.isActive }
      : null,
    isActive: vehicle.isActive,
    trackingEnabled: vehicle.trackingEnabled,
    operationalChangedAt: vehicle.operationalChangedAt,
    hasDeviceKey: Boolean(vehicle.deviceKeyHint),
    deviceKeyHint: vehicle.deviceKeyHint || '',
    deviceKeyCreatedAt: vehicle.deviceKeyCreatedAt,
    deviceKeyLastUsedAt: vehicle.deviceKeyLastUsedAt,
    lastGps: vehicle.lastGps,
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt
  };
}

export function serializeUpdate(update) {
  const updatedBy = update.updatedBy;
  return {
    _id: update._id,
    vehicle: update.vehicle,
    route: update.route,
    source: update.source,
    status: update.status,
    latitude: update.latitude,
    longitude: update.longitude,
    speedKmh: update.speedKmh,
    heading: update.heading,
    accuracyMeters: update.accuracyMeters,
    stopKey: update.stopKey,
    stopName: update.stopName,
    delayMinutes: update.delayMinutes,
    note: update.note,
    recordedAt: update.recordedAt,
    receivedAt: update.receivedAt,
    updatedBy: updatedBy && updatedBy._id ? { _id: updatedBy._id, name: updatedBy.name } : updatedBy || null,
    voided: update.voided,
    voidReason: update.voidReason,
    voidedAt: update.voidedAt,
    editCount: update.editCount,
    revisions: (update.revisions || []).map((revision) => ({
      editedAt: revision.editedAt,
      previous: revision.previous
    }))
  };
}