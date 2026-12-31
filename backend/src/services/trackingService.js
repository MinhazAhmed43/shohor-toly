// FILE: backend/src/services/trackingService.js
import {
  TransportRoute,
  TransportStop,
  TransportSchedule,
  TransportVehicle,
  TransportTrackingUpdate
} from '../models/index.js';
import { TRACKING_CONFIG } from '../config/trackingConfig.js';
import { buildSequence } from '../utils/transportSearchHelpers.js';
import {
  bestState,
  computeScheduleEstimate,
  deriveVehicleStatus,
  generateDeviceKey,
  serializeUpdate,
  serializeVehicle,
  STATE_LABELS,
  validateGpsPayload,
  validateManualUpdate
} from '../utils/trackingHelpers.js';

// An error with an HTTP status. The controller turns it into a clean JSON answer.
export class TrackingError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const THRESHOLDS = Object.freeze({
  liveWindowSeconds: TRACKING_CONFIG.liveWindowSeconds,
  manualFreshMinutes: TRACKING_CONFIG.manualFreshMinutes,
  staleHours: TRACKING_CONFIG.staleHours
});

const MAX_REVISIONS = 10;

function isDuplicateError(error) {
  return error && error.code === 11000;
}

// ---------------------------------------------------
// Loading helpers
// ---------------------------------------------------

// Routes, route sequences (stops in order) and schedules for several routes in 3 queries
async function loadRouteContexts(routeIds) {
  const ids = [...new Set(routeIds.map(String))];
  if (ids.length === 0) return new Map();

  const [routes, stops, schedules] = await Promise.all([
    TransportRoute.find({ _id: { $in: ids } }).lean(),
    TransportStop.find({ route: { $in: ids } }).sort({ route: 1, order: 1 }).lean(),
    TransportSchedule.find({ route: { $in: ids }, status: { $ne: 'suspended' } }).lean()
  ]);

  const group = (items) => {
    const map = new Map();
    for (const item of items) {
      const key = String(item.route);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
    return map;
  };
  const stopsByRoute = group(stops);
  const schedulesByRoute = group(schedules);

  const contexts = new Map();
  for (const route of routes) {
    const key = String(route._id);
    contexts.set(key, {
      route,
      sequence: buildSequence(route, stopsByRoute.get(key) || []),
      schedules: schedulesByRoute.get(key) || []
    });
  }
  return contexts;
}

// The newest manual update (not voided) of each vehicle
async function loadLatestManualUpdates(vehicleIds) {
  if (vehicleIds.length === 0) return new Map();
  const rows = await TransportTrackingUpdate.aggregate([
    { $match: { vehicle: { $in: vehicleIds }, source: 'manual', voided: false } },
    { $sort: { recordedAt: -1 } },
    { $group: { _id: '$vehicle', doc: { $first: '$$ROOT' } } }
  ]);
  return new Map(rows.map((row) => [String(row._id), row.doc]));
}

// Status of many vehicles with a fixed number of database queries
async function buildStatuses(vehicles, { includeEstimate = true } = {}) {
  const contexts = await loadRouteContexts(vehicles.map((vehicle) => vehicle.route));
  const manualMap = await loadLatestManualUpdates(vehicles.map((vehicle) => vehicle._id));
  const now = new Date();

  return vehicles.map((vehicle) => {
    const context = contexts.get(String(vehicle.route));
    const status = deriveVehicleStatus({
      vehicle,
      manual: manualMap.get(String(vehicle._id)) || null,
      sequence: context ? context.sequence : [],
      schedules: context ? context.schedules : [],
      routeStartName: context ? context.route.departureLocation : '',
      now,
      includeEstimate
    });
    return { vehicle, status, context };
  });
}

const routeSummary = (route) => ({
  _id: route._id,
  name: route.name,
  transportType: route.transportType,
  departureLocation: route.departureLocation,
  arrivalLocation: route.arrivalLocation
});

// ---------------------------------------------------
// PUBLIC (read only)
// ---------------------------------------------------

export async function getRouteStatus(routeId) {
  const route = await TransportRoute.findOne({ _id: routeId, isActive: true }).lean();
  if (!route) throw new TrackingError(404, 'Transport route not found.');

  const vehicles = await TransportVehicle.find({ route: route._id, isActive: true })
    .sort({ vehicleCode: 1 })
    .lean();
  const items = await buildStatuses(vehicles);

  // Timetable information for the route itself (an estimate, never a position)
  const schedules = await TransportSchedule.find({ route: route._id, status: { $ne: 'suspended' } }).lean();
  const scheduleEstimate = computeScheduleEstimate(schedules, new Date(), route.departureLocation);

  const states = items.map((item) => item.status.state);
  return {
    route: routeSummary(route),
    generatedAt: new Date().toISOString(),
    thresholds: THRESHOLDS,
    vehicles: items.map((item) => ({ vehicle: serializeVehicle(item.vehicle), status: item.status })),
    scheduleEstimate,
    summary: { state: bestState(states), label: STATE_LABELS[bestState(states)], vehicleCount: items.length }
  };
}

export async function listPublicVehicles({ routeId = null, transportType = null, limit = 50 }) {
  const filter = { isActive: true };
  if (routeId) filter.route = routeId;
  if (transportType) filter.transportType = transportType;

  const vehicles = await TransportVehicle.find(filter).sort({ vehicleCode: 1 }).limit(limit).lean();
  const items = await buildStatuses(vehicles);

  return items
    .filter((item) => item.context && item.context.route.isActive)
    .map((item) => ({
      vehicle: serializeVehicle(item.vehicle),
      route: routeSummary(item.context.route),
      status: item.status
    }));
}

export async function getVehicleLocation(vehicleId) {
  const vehicle = await TransportVehicle.findOne({ _id: vehicleId, isActive: true }).lean();
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');

  const [item] = await buildStatuses([vehicle]);
  if (!item.context || !item.context.route.isActive) {
    throw new TrackingError(404, 'Vehicle not found.');
  }
  return {
    vehicle: serializeVehicle(vehicle),
    route: routeSummary(item.context.route),
    status: item.status,
    thresholds: THRESHOLDS
  };
}

// One small status per route, for the search result cards
export async function getStatusSummary(routeIds) {
  const routes = await TransportRoute.find({ _id: { $in: routeIds }, isActive: true }).lean();
  if (routes.length === 0) return [];

  const activeIds = routes.map((route) => route._id);
  const vehicles = await TransportVehicle.find({ route: { $in: activeIds }, isActive: true }).lean();
  const items = await buildStatuses(vehicles);
  const schedules = await TransportSchedule.find({
    route: { $in: activeIds },
    status: { $ne: 'suspended' }
  }).lean();

  const now = new Date();
  return routes.map((route) => {
    const own = items.filter((item) => String(item.vehicle.route) === String(route._id));
    const states = own.map((item) => item.status.state);

    let state = bestState(states);
    let updatedAt = null;
    let message = '';
    let outOfService = false;
    if (own.length > 0) {
      const best = own.find((item) => item.status.state === state);
      updatedAt = best ? best.status.updatedAt : null;
      message = best && state === 'verified_update' ? best.status.message : '';
      outOfService = Boolean(best && best.status.operationalStatus === 'out_of_service');
    } else {
      const routeSchedules = schedules.filter((schedule) => String(schedule.route) === String(route._id));
      const estimate = computeScheduleEstimate(routeSchedules, now, route.departureLocation);
      state = estimate.kind === 'upcoming' || estimate.kind === 'passed' ? 'estimated' : 'unavailable';
    }

    return {
      routeId: route._id,
      state,
      label: STATE_LABELS[state],
      vehicleCount: own.length,
      updatedAt,
      message,
      outOfService
    };
  });
}

// ---------------------------------------------------
// DEVICE: GPS ingestion
// ---------------------------------------------------
export async function ingestGps(vehicle, body) {
  if (!vehicle.isActive) throw new TrackingError(403, 'This vehicle is archived.', { code: 'VEHICLE_ARCHIVED' });
  if (!vehicle.trackingEnabled) {
    throw new TrackingError(403, 'GPS tracking is switched off for this vehicle.', { code: 'TRACKING_DISABLED' });
  }
  if (vehicle.operationalStatus === 'out_of_service') {
    throw new TrackingError(409, 'This vehicle is marked out of service.', { code: 'VEHICLE_OUT_OF_SERVICE' });
  }

  const now = new Date();
  const checked = validateGpsPayload(body, {
    now,
    lastRecordedAt: vehicle.lastGps ? vehicle.lastGps.recordedAt : null
  });
  if (checked.rejection) {
    const { status, message, code, errors } = checked.rejection;
    throw new TrackingError(status, message, { code, errors });
  }
  const position = checked.value;

  // One atomic step: the position is saved only if it is newer than the last one
  // and the minimum time between updates has passed (safe even if two requests arrive together).
  const earliestAllowed = new Date(now.getTime() - TRACKING_CONFIG.minUpdateIntervalSeconds * 1000);
  const updated = await TransportVehicle.findOneAndUpdate(
    {
      _id: vehicle._id,
      isActive: true,
      trackingEnabled: true,
      operationalStatus: 'in_service',
      $and: [
        { $or: [{ 'lastGps.receivedAt': null }, { 'lastGps.receivedAt': { $lte: earliestAllowed } }] },
        { $or: [{ 'lastGps.recordedAt': null }, { 'lastGps.recordedAt': { $lt: position.recordedAt } }] }
      ]
    },
    {
      $set: {
        lastGps: {
          latitude: position.latitude,
          longitude: position.longitude,
          speedKmh: position.speedKmh,
          heading: position.heading,
          accuracyMeters: position.accuracyMeters,
          recordedAt: position.recordedAt,
          receivedAt: now
        },
        deviceKeyLastUsedAt: now
      }
    },
    { new: true }
  );

  if (!updated) {
    const current = await TransportVehicle.findById(vehicle._id).lean();
    const receivedAt = current && current.lastGps ? current.lastGps.receivedAt : null;
    if (receivedAt && new Date(receivedAt) > earliestAllowed) {
      const wait = Math.ceil(
        (new Date(receivedAt).getTime() + TRACKING_CONFIG.minUpdateIntervalSeconds * 1000 - now.getTime()) / 1000
      );
      throw new TrackingError(429, 'Updates are coming too fast for this vehicle.', {
        code: 'TOO_FREQUENT',
        retryAfterSeconds: Math.max(wait, 1)
      });
    }
    throw new TrackingError(409, 'This update is not newer than the last accepted position.', {
      code: 'OUT_OF_ORDER'
    });
  }

  await TransportTrackingUpdate.create({
    vehicle: vehicle._id,
    route: vehicle.route,
    source: 'gps',
    status: 'position',
    latitude: position.latitude,
    longitude: position.longitude,
    speedKmh: position.speedKmh,
    heading: position.heading,
    accuracyMeters: position.accuracyMeters,
    recordedAt: position.recordedAt,
    receivedAt: now
  });

  return { recordedAt: position.recordedAt.toISOString(), receivedAt: now.toISOString() };
}

// ---------------------------------------------------
// ADMIN: vehicles
// ---------------------------------------------------
async function requireRoute(routeId) {
  const route = await TransportRoute.findById(routeId).lean();
  if (!route) throw new TrackingError(404, 'Transport route not found.');
  return route;
}

const DUPLICATE_MESSAGE = 'A vehicle with this code or registration number already exists.';

// Makes a new device key for the vehicle. The key is returned ONCE and only its hash is stored.
async function storeNewDeviceKey(vehicle) {
  const { key, hash, hint } = generateDeviceKey(String(vehicle._id));
  vehicle.deviceKeyHash = hash;
  vehicle.deviceKeyHint = hint;
  vehicle.deviceKeyCreatedAt = new Date();
  vehicle.deviceKeyLastUsedAt = null;
  await vehicle.save();
  return key;
}

export async function registerVehicle(body, user) {
  const route = await requireRoute(body.route);

  let vehicle;
  try {
    vehicle = await TransportVehicle.create({
      vehicleCode: body.vehicleCode,
      registrationNumber: body.registrationNumber || '',
      transportType: route.transportType,
      route: route._id,
      trackingEnabled: body.trackingEnabled !== false,
      createdBy: user._id
    });
  } catch (error) {
    if (isDuplicateError(error)) throw new TrackingError(409, DUPLICATE_MESSAGE);
    throw error;
  }

  let deviceKey = null;
  if (body.generateKey) {
    const withHash = await TransportVehicle.findById(vehicle._id).select('+deviceKeyHash');
    deviceKey = await storeNewDeviceKey(withHash);
  }

  const saved = await TransportVehicle.findById(vehicle._id).populate('route', 'name isActive').lean();
  return { vehicle: serializeVehicle(saved, { admin: true }), deviceKey };
}

export async function updateVehicle(id, body) {
  const vehicle = await TransportVehicle.findById(id);
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');

  if (body.vehicleCode !== undefined) vehicle.vehicleCode = body.vehicleCode;
  if (body.registrationNumber !== undefined) vehicle.registrationNumber = body.registrationNumber || '';

  // Moving a vehicle to another route keeps all its old history (each record has its own route)
  if (body.route !== undefined && String(body.route) !== String(vehicle.route)) {
    const route = await requireRoute(body.route);
    vehicle.route = route._id;
    vehicle.transportType = route.transportType;
  }

  try {
    await vehicle.save();
  } catch (error) {
    if (isDuplicateError(error)) throw new TrackingError(409, DUPLICATE_MESSAGE);
    throw error;
  }

  const saved = await TransportVehicle.findById(vehicle._id).populate('route', 'name isActive').lean();
  return serializeVehicle(saved, { admin: true });
}

export async function setVehicleStatus(id, body, user) {
  const vehicle = await TransportVehicle.findById(id);
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');

  const now = new Date();

  if (body.trackingEnabled !== undefined) vehicle.trackingEnabled = body.trackingEnabled;
  if (body.isActive !== undefined) vehicle.isActive = body.isActive;

  if (body.operationalStatus !== undefined && body.operationalStatus !== vehicle.operationalStatus) {
    vehicle.operationalStatus = body.operationalStatus;
    vehicle.operationalChangedAt = now;

    // Going out of service is also written to the history as a manual update
    if (body.operationalStatus === 'out_of_service') {
      await TransportTrackingUpdate.create({
        vehicle: vehicle._id,
        route: vehicle.route,
        source: 'manual',
        status: 'out_of_service',
        recordedAt: now,
        updatedBy: user._id,
        note: typeof body.note === 'string' ? body.note.trim().slice(0, 300) : ''
      });
    }
  }

  await vehicle.save();
  const saved = await TransportVehicle.findById(vehicle._id).populate('route', 'name isActive').lean();
  return serializeVehicle(saved, { admin: true });
}

export async function rotateDeviceKey(id) {
  const vehicle = await TransportVehicle.findById(id).select('+deviceKeyHash');
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');
  const deviceKey = await storeNewDeviceKey(vehicle);
  return deviceKey;
}

export async function revokeDeviceKey(id) {
  const vehicle = await TransportVehicle.findById(id).select('+deviceKeyHash');
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');
  vehicle.deviceKeyHash = null;
  vehicle.deviceKeyHint = '';
  vehicle.deviceKeyCreatedAt = null;
  vehicle.deviceKeyLastUsedAt = null;
  await vehicle.save();
}

export async function listAdminVehicles({ page = 1, limit = 20, routeId, status = 'active', search }) {
  const filter = {};
  if (status === 'active') filter.isActive = true;
  if (status === 'archived') filter.isActive = false;
  if (routeId) filter.route = routeId;
  if (search) {
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ vehicleCode: pattern }, { registrationNumber: pattern }];
  }

  const [total, vehicles] = await Promise.all([
    TransportVehicle.countDocuments(filter),
    TransportVehicle.find(filter)
      .sort({ vehicleCode: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('route', 'name isActive')
      .lean()
  ]);

  // Only the status without the timetable estimate (the admin list shows real information only)
  const items = await buildStatuses(
    vehicles.map((vehicle) => ({ ...vehicle, route: vehicle.route?._id || vehicle.route })),
    { includeEstimate: false }
  );

  return {
    items: items.map((item, index) => ({
      vehicle: serializeVehicle(vehicles[index], { admin: true }),
      status: item.status
    })),
    pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) }
  };
}

export async function getAdminVehicle(id) {
  const vehicle = await TransportVehicle.findById(id).populate('route', 'name isActive').lean();
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');

  const plain = { ...vehicle, route: vehicle.route?._id || vehicle.route };
  const [item] = await buildStatuses([plain]);

  return {
    vehicle: serializeVehicle(vehicle, { admin: true }),
    status: item.status,
    sequence: item.context ? item.context.sequence : [],
    thresholds: THRESHOLDS
  };
}

export async function getVehicleHistory(id, { page = 1, limit = 25, source = 'all', includeVoided = true }) {
  const vehicle = await TransportVehicle.findById(id).lean();
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');

  const filter = { vehicle: vehicle._id };
  if (source === 'gps' || source === 'manual') filter.source = source;
  if (!includeVoided) filter.voided = false;

  const pageSize = Math.min(limit, TRACKING_CONFIG.maxHistoryPageSize);
  const [total, rows] = await Promise.all([
    TransportTrackingUpdate.countDocuments(filter),
    TransportTrackingUpdate.find(filter)
      .sort({ recordedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('updatedBy', 'name')
      .lean()
  ]);

  return {
    items: rows.map(serializeUpdate),
    pagination: { page, limit: pageSize, total, pages: Math.max(Math.ceil(total / pageSize), 1) }
  };
}

// ---------------------------------------------------
// ADMIN: manual updates
// ---------------------------------------------------
async function loadSequence(routeId) {
  const route = await TransportRoute.findById(routeId).lean();
  if (!route) throw new TrackingError(404, 'Transport route not found.');
  const stops = await TransportStop.find({ route: route._id }).sort({ order: 1 }).lean();
  return buildSequence(route, stops);
}

function raiseValidation(errors) {
  throw new TrackingError(400, errors[0].message, { code: 'INVALID_PAYLOAD', errors });
}

export async function createManualUpdate(body, user) {
  const vehicle = await TransportVehicle.findOne({ _id: body.vehicle, isActive: true });
  if (!vehicle) throw new TrackingError(404, 'Vehicle not found.');

  if (vehicle.operationalStatus === 'out_of_service' && body.status !== 'out_of_service') {
    throw new TrackingError(409, 'This vehicle is out of service. Return it to service before adding updates.');
  }

  const sequence = await loadSequence(vehicle.route);
  const checked = validateManualUpdate(body, { sequence, now: new Date() });
  if (checked.errors) raiseValidation(checked.errors);

  const update = await TransportTrackingUpdate.create({
    vehicle: vehicle._id,
    route: vehicle.route,
    source: 'manual',
    ...checked.value,
    updatedBy: user._id
  });

  if (checked.value.status === 'out_of_service' && vehicle.operationalStatus !== 'out_of_service') {
    vehicle.operationalStatus = 'out_of_service';
    vehicle.operationalChangedAt = new Date();
    await vehicle.save();
  }

  return serializeUpdate(update.toObject ? update.toObject() : update);
}

export async function correctManualUpdate(id, body, user) {
  const update = await TransportTrackingUpdate.findOne({ _id: id, source: 'manual' });
  if (!update) throw new TrackingError(404, 'Manual update not found.');

  // Void: the update stays in the history but is ignored in the status
  if (body.voided === true) {
    if (update.voided) throw new TrackingError(409, 'This update is already voided.');
    const reason = typeof body.voidReason === 'string' ? body.voidReason.trim() : '';
    if (reason.length < 3) {
      throw new TrackingError(400, 'Please write a reason for voiding this update.', {
        code: 'INVALID_PAYLOAD',
        errors: [{ field: 'voidReason', message: 'Please write a reason (at least 3 characters).' }]
      });
    }
    update.voided = true;
    update.voidReason = reason;
    update.voidedBy = user._id;
    update.voidedAt = new Date();
    await update.save();
    return serializeUpdate(update.toObject());
  }

  if (update.voided) {
    throw new TrackingError(409, 'A voided update cannot be edited. Create a new update instead.');
  }

  const sequence = await loadSequence(update.route);
  const has = (field) => Object.prototype.hasOwnProperty.call(body, field);

  const checked = validateManualUpdate(
    {
      status: has('status') ? body.status : update.status,
      stop: has('stop') ? body.stop : update.stopKey,
      delayMinutes: has('delayMinutes') ? body.delayMinutes : update.delayMinutes,
      note: has('note') ? body.note : update.note,
      recordedAt: has('recordedAt') ? body.recordedAt : undefined
    },
    { sequence, now: new Date() }
  );
  if (checked.errors) raiseValidation(checked.errors);

  const next = checked.value;
  if (!has('recordedAt')) next.recordedAt = update.recordedAt;

  // Keep a copy of the old values
  update.revisions.push({
    editedBy: user._id,
    editedAt: new Date(),
    previous: {
      status: update.status,
      stopKey: update.stopKey,
      stopName: update.stopName,
      delayMinutes: update.delayMinutes,
      note: update.note,
      recordedAt: update.recordedAt
    }
  });
  if (update.revisions.length > MAX_REVISIONS) {
    update.revisions = update.revisions.slice(-MAX_REVISIONS);
  }
  update.editCount += 1;

  update.status = next.status;
  update.stopKey = next.stopKey;
  update.stopName = next.stopName;
  update.delayMinutes = next.delayMinutes;
  update.note = next.note;
  update.recordedAt = next.recordedAt;
  await update.save();

  if (next.status === 'out_of_service') {
    await TransportVehicle.updateOne(
      { _id: update.vehicle, operationalStatus: 'in_service' },
      { $set: { operationalStatus: 'out_of_service', operationalChangedAt: new Date() } }
    );
  }

  return serializeUpdate(update.toObject());
}