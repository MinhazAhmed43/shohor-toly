import rateLimit from 'express-rate-limit';
import { TRANSPORT_TYPES } from '../models/TransportModels.js';
import {
  TrackingError,
  correctManualUpdate,
  createManualUpdate,
  getAdminVehicle,
  getRouteStatus,
  getStatusSummary,
  getVehicleHistory,
  getVehicleLocation,
  ingestGps,
  listAdminVehicles,
  listPublicVehicles,
  registerVehicle,
  revokeDeviceKey,
  rotateDeviceKey,
  setVehicleStatus,
  THRESHOLDS,
  updateVehicle
} from '../services/trackingService.js';
import { parseDeviceKey } from '../utils/trackingHelpers.js';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const isId = (value) => typeof value === 'string' && OBJECT_ID_REGEX.test(value);

// Wraps a handler: tracking errors become clean JSON answers, anything else goes to errorHandler
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (error) {
    if (error instanceof TrackingError) {
      const { errors, code, retryAfterSeconds } = error.extra;
      if (retryAfterSeconds) res.set('Retry-After', String(retryAfterSeconds));
      return res.status(error.status).json({
        success: false,
        message: error.message,
        ...(code ? { code } : {}),
        ...(errors ? { errors } : {}),
        ...(retryAfterSeconds ? { retryAfterSeconds } : {})
      });
    }
    return next(error);
  }
};

const badId = (res, label = 'ID') =>
  res.status(400).json({ success: false, message: `Invalid ${label}.` });

const toPositiveInt = (value, fallback, max = Infinity) => {
  const number = Number.parseInt(value, 10);
  if (!Number.isInteger(number) || number < 1) return fallback;
  return Math.min(number, max);
};

// ---------------------------------------------------
// Rate limits for the GPS endpoint
// ---------------------------------------------------
export const gpsIpLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many GPS requests from this network. Please slow down.' }
});

// One bucket per vehicle (taken from the device key), so one vehicle cannot flood the server
export const gpsVehicleLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const parsed = parseDeviceKey(req.headers['x-device-key']);
    return parsed ? parsed.vehicleId : 'unknown-device';
  },
  message: { success: false, message: 'Too many GPS updates for this vehicle. Please slow down.' }
});

// ---------------------------------------------------
// DEVICE
// ---------------------------------------------------

// POST /api/transport/tracking/gps   (header X-Device-Key)
export const receiveGpsUpdate = handle(async (req, res) => {
  const result = await ingestGps(req.vehicle, req.body);
  res.status(201).json({ success: true, message: 'Position accepted.', data: result });
});

// ---------------------------------------------------
// PUBLIC (read only)
// ---------------------------------------------------

// GET /api/transport/routes/:id/status
export const getPublicRouteStatus = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'route ID');
  const data = await getRouteStatus(req.params.id);
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data });
});

// GET /api/transport/vehicles?routeId=&transportType=
export const getPublicVehicles = handle(async (req, res) => {
  const routeId = typeof req.query.routeId === 'string' && req.query.routeId ? req.query.routeId : null;
  if (routeId && !isId(routeId)) return badId(res, 'route ID');

  const rawType = typeof req.query.transportType === 'string' ? req.query.transportType.toLowerCase() : '';
  const transportType = TRANSPORT_TYPES.includes(rawType) ? rawType : null;

  const data = await listPublicVehicles({ routeId, transportType });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data });
});

// GET /api/transport/vehicles/:id/location
export const getPublicVehicleLocation = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');
  const data = await getVehicleLocation(req.params.id);
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data });
});

// GET /api/transport/status-summary?routeIds=a,b,c   (at most 30 routes)
export const getPublicStatusSummary = handle(async (req, res) => {
  const raw = typeof req.query.routeIds === 'string' ? req.query.routeIds : '';
  const ids = [...new Set(raw.split(',').map((id) => id.trim()).filter(Boolean))];
  if (ids.length === 0 || ids.length > 30 || !ids.every(isId)) {
    return res
      .status(400)
      .json({ success: false, message: 'Send between 1 and 30 valid route IDs in routeIds.' });
  }
  const data = await getStatusSummary(ids);
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data, meta: { thresholds: THRESHOLDS } });
});

// ---------------------------------------------------
// ADMIN
// ---------------------------------------------------

// GET /api/admin/transport/vehicles
export const adminListVehicles = handle(async (req, res) => {
  const routeId = typeof req.query.routeId === 'string' && req.query.routeId ? req.query.routeId : undefined;
  if (routeId && !isId(routeId)) return badId(res, 'route ID');

  const status = ['active', 'archived', 'all'].includes(req.query.status) ? req.query.status : 'active';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 60) : '';

  const data = await listAdminVehicles({
    page: toPositiveInt(req.query.page, 1),
    limit: toPositiveInt(req.query.limit, 20, 100),
    routeId,
    status,
    search
  });
  res.json({ success: true, data: data.items, pagination: data.pagination });
});

// GET /api/admin/transport/vehicles/:id
export const adminGetVehicle = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');
  const data = await getAdminVehicle(req.params.id);
  res.json({ success: true, data });
});

// POST /api/admin/transport/vehicles
export const adminRegisterVehicle = handle(async (req, res) => {
  const data = await registerVehicle(req.body, req.user);
  res.status(201).json({
    success: true,
    message: data.deviceKey
      ? 'Vehicle registered. Copy the device key now, it will not be shown again.'
      : 'Vehicle registered.',
    data
  });
});

// PUT /api/admin/transport/vehicles/:id
export const adminUpdateVehicle = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');
  const data = await updateVehicle(req.params.id, req.body);
  res.json({ success: true, message: 'Vehicle updated.', data });
});

// PATCH /api/admin/transport/vehicles/:id/status
export const adminSetVehicleStatus = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');
  const { operationalStatus, trackingEnabled, isActive } = req.body;
  if (operationalStatus === undefined && trackingEnabled === undefined && isActive === undefined) {
    return res.status(400).json({
      success: false,
      message: 'Send operationalStatus, trackingEnabled or isActive.'
    });
  }
  const data = await setVehicleStatus(req.params.id, req.body, req.user);
  res.json({ success: true, message: 'Vehicle status updated.', data });
});

// POST /api/admin/transport/vehicles/:id/device-key   (create or replace the key)
export const adminRotateDeviceKey = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');
  const deviceKey = await rotateDeviceKey(req.params.id);
  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    message: 'New device key created. Copy it now, it will not be shown again.',
    data: { deviceKey }
  });
});

// DELETE /api/admin/transport/vehicles/:id/device-key   (the device stops working)
export const adminRevokeDeviceKey = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');
  await revokeDeviceKey(req.params.id);
  res.json({ success: true, message: 'Device key revoked. The device can no longer send positions.' });
});

// GET /api/admin/transport/vehicles/:id/history?page=&limit=&source=&includeVoided=
export const adminGetVehicleHistory = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'vehicle ID');

  const source = ['gps', 'manual', 'all'].includes(req.query.source) ? req.query.source : 'all';
  const data = await getVehicleHistory(req.params.id, {
    page: toPositiveInt(req.query.page, 1),
    limit: toPositiveInt(req.query.limit, 25, 100),
    source,
    includeVoided: req.query.includeVoided !== 'false'
  });
  res.json({ success: true, data: data.items, pagination: data.pagination });
});

// POST /api/admin/transport/manual-updates
export const adminCreateManualUpdate = handle(async (req, res) => {
  const data = await createManualUpdate(req.body, req.user);
  res.status(201).json({ success: true, message: 'Manual update recorded.', data });
});

// PATCH /api/admin/transport/manual-updates/:id   (correct it, or void it with "voided": true)
export const adminCorrectManualUpdate = handle(async (req, res) => {
  if (!isId(req.params.id)) return badId(res, 'update ID');
  const data = await correctManualUpdate(req.params.id, req.body, req.user);
  res.json({
    success: true,
    message: req.body.voided === true ? 'Update voided.' : 'Update corrected.',
    data
  });
});