import {
  TransportRoute,
  TransportStop,
  TransportSchedule,
  TransportFare
} from '../models/index.js';
import { TRANSPORT_TYPES } from '../models/TransportModels.js';
import { searchRoutes } from '../services/transportSearchService.js';
import {
  buildSequence,
  composeLeg,
  parseJourneyDate,
  publicSchedule,
  normalizeText,
  resolveSelection,
  scheduleRunsOn
} from '../utils/transportSearchHelpers.js';

// --------------------------------------------------
// Small helpers
// --------------------------------------------------
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const ROUTE_FIELDS = [
  'name',
  'transportType',
  'departureLocation',
  'arrivalLocation',
  'operator',
  'routeDescription',
  'estimatedDurationMinutes',
  'image',
  'isActive',
  'dataStatus'
];
const STOP_FIELDS = ['name', 'order', 'area', 'address', 'dataStatus'];
const SCHEDULE_FIELDS = [
  'departureLocation',
  'destination',
  'departureTime',
  'arrivalTime',
  'operatingDays',
  'status',
  'effectiveFrom',
  'effectiveUntil',
  'notes',
  'dataStatus'
];
const FARE_FIELDS = ['fromStop', 'toStop', 'fare', 'passengerCategory', 'notes', 'dataStatus'];

function isId(value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value);
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, message });
}

// Wraps async handlers so any unexpected error goes to the central errorHandler
const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Only accept plain text from the query string (blocks arrays/objects)
function cleanQueryText(value, max = 100) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

function emptyToNull(value) {
  return value === '' || value === undefined ? null : value;
}

function applyVerification(data) {
  if (data.dataStatus === 'verified') {
    data.lastVerifiedAt = new Date();
  }
  return data;
}

function normalizeRouteData(body) {
  const data = pick(body, ROUTE_FIELDS);
  if ('operator' in data) data.operator = data.operator || null;
  if ('routeDescription' in data) data.routeDescription = data.routeDescription || '';
  if ('image' in data) data.image = data.image || '';
  if ('estimatedDurationMinutes' in data) {
    data.estimatedDurationMinutes = emptyToNull(data.estimatedDurationMinutes);
  }
  return applyVerification(data);
}

function normalizeStopData(body) {
  const data = pick(body, STOP_FIELDS);
  if ('area' in data) data.area = data.area || '';
  if ('address' in data) data.address = data.address || '';
  if (body.location && typeof body.location === 'object') {
    data.location = {
      latitude: emptyToNull(body.location.latitude),
      longitude: emptyToNull(body.location.longitude)
    };
  }
  return applyVerification(data);
}

function normalizeScheduleData(body) {
  const data = pick(body, SCHEDULE_FIELDS);
  if ('arrivalTime' in data) data.arrivalTime = emptyToNull(data.arrivalTime);
  if ('effectiveFrom' in data) data.effectiveFrom = emptyToNull(data.effectiveFrom);
  if ('effectiveUntil' in data) data.effectiveUntil = emptyToNull(data.effectiveUntil);
  if ('notes' in data) data.notes = data.notes || '';
  if (Array.isArray(data.operatingDays)) {
    data.operatingDays = [...new Set(data.operatingDays)];
  }
  return applyVerification(data);
}

function normalizeFareData(body) {
  const data = pick(body, FARE_FIELDS);
  if ('passengerCategory' in data) data.passengerCategory = data.passengerCategory || 'general';
  if ('notes' in data) data.notes = data.notes || '';
  return applyVerification(data);
}

// Adds stop count, schedule count and lowest fare to each route (for cards/lists)
async function attachRouteSummaries(routes) {
  if (routes.length === 0) return [];
  const ids = routes.map((route) => route._id);

  const [stopCounts, scheduleCounts, fareMins] = await Promise.all([
    TransportStop.aggregate([
      { $match: { route: { $in: ids } } },
      { $group: { _id: '$route', count: { $sum: 1 } } }
    ]),
    TransportSchedule.aggregate([
      { $match: { route: { $in: ids } } },
      { $group: { _id: '$route', count: { $sum: 1 } } }
    ]),
    TransportFare.aggregate([
      { $match: { route: { $in: ids } } },
      { $group: { _id: '$route', minFare: { $min: '$fare' } } }
    ])
  ]);

  const stopMap = new Map(stopCounts.map((item) => [String(item._id), item.count]));
  const scheduleMap = new Map(scheduleCounts.map((item) => [String(item._id), item.count]));
  const fareMap = new Map(fareMins.map((item) => [String(item._id), item.minFare]));

  return routes.map((route) => ({
    ...route,
    stopCount: stopMap.get(String(route._id)) || 0,
    scheduleCount: scheduleMap.get(String(route._id)) || 0,
    minFare: fareMap.has(String(route._id)) ? fareMap.get(String(route._id)) : null
  }));
}

async function loadRouteDetails(route) {
  const [stops, schedules, fares] = await Promise.all([
    TransportStop.find({ route: route._id }).sort({ order: 1 }).lean(),
    TransportSchedule.find({ route: route._id }).sort({ departureTime: 1 }).lean(),
    TransportFare.find({ route: route._id })
      .populate('fromStop', 'name order')
      .populate('toStop', 'name order')
      .sort({ fare: 1 })
      .lean()
  ]);
  return { ...route, stops, schedules, fares };
}

// Both stops must be different stops that belong to the given route
async function checkFareStops(routeId, fromStopId, toStopId) {
  if (String(fromStopId) === String(toStopId)) {
    return 'Starting stop and destination stop must be different.';
  }
  const count = await TransportStop.countDocuments({
    _id: { $in: [fromStopId, toStopId] },
    route: routeId
  });
  if (count !== 2) {
    return 'Both stops must belong to the selected route.';
  }
  return null;
}

// --------------------------------------------------
// PUBLIC APIs
// --------------------------------------------------

// GET /api/transport/routes?transportType=bus&from=...&to=...&search=...
export const getTransportRoutes = handle(async (req, res) => {
  const filter = { isActive: true };

  const type = cleanQueryText(req.query.transportType, 20).toLowerCase();
  if (type && type !== 'all') {
    if (!TRANSPORT_TYPES.includes(type)) {
      return sendError(res, 400, 'Invalid transport type.');
    }
    filter.transportType = type;
  }

  const from = cleanQueryText(req.query.from);
  const to = cleanQueryText(req.query.to);
  const search = cleanQueryText(req.query.search);

  if (from) filter.departureLocation = new RegExp(escapeRegex(from), 'i');
  if (to) filter.arrivalLocation = new RegExp(escapeRegex(to), 'i');
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { operator: pattern }];
  }

  const routes = await TransportRoute.find(filter)
    .sort({ transportType: 1, name: 1 })
    .lean();

  const data = await attachRouteSummaries(routes);
  res.json({ success: true, data });
});

// GET /api/transport/map?transportType=bus
// Light data for the overview map: active routes + their stops that have a map location.
export const getTransportMapData = handle(async (req, res) => {
  const filter = { isActive: true };

  const type = cleanQueryText(req.query.transportType, 20).toLowerCase();
  if (type && type !== 'all') {
    if (!TRANSPORT_TYPES.includes(type)) {
      return sendError(res, 400, 'Invalid transport type.');
    }
    filter.transportType = type;
  }

  const routes = await TransportRoute.find(filter)
    .select('name transportType operator departureLocation arrivalLocation estimatedDurationMinutes')
    .sort({ transportType: 1, name: 1 })
    .lean();

  if (routes.length === 0) {
    return res.json({ success: true, data: [] });
  }

  const stops = await TransportStop.find({
    route: { $in: routes.map((route) => route._id) },
    'location.latitude': { $ne: null },
    'location.longitude': { $ne: null }
  })
    .select('route order name area location')
    .sort({ route: 1, order: 1 })
    .lean();

  const stopsByRoute = new Map();
  for (const stop of stops) {
    const key = String(stop.route);
    if (!stopsByRoute.has(key)) stopsByRoute.set(key, []);
    stopsByRoute.get(key).push({
      _id: stop._id,
      order: stop.order,
      name: stop.name,
      area: stop.area,
      location: stop.location
    });
  }

  const data = routes.map((route) => ({
    ...route,
    stops: stopsByRoute.get(String(route._id)) || []
  }));

  res.json({ success: true, data });
});

// Reads "transportType" (or the short name "type") from the query string
function readTypeFilter(req, res) {
  const raw = req.query.transportType ?? req.query.type;
  if (raw === undefined || raw === '') return { type: null };
  if (typeof raw !== 'string') {
    sendError(res, 400, 'Invalid transport type.');
    return { failed: true };
  }
  const type = raw.trim().toLowerCase();
  if (type === 'all') return { type: null };
  if (!TRANSPORT_TYPES.includes(type)) {
    sendError(res, 400, 'Invalid transport type.');
    return { failed: true };
  }
  return { type };
}

// Reads the optional "date" (YYYY-MM-DD) from the query string
function readJourney(req, res) {
  const raw = req.query.date;
  if (raw === undefined || raw === '') return { journey: null };
  const journey = parseJourneyDate(typeof raw === 'string' ? raw.trim() : '');
  if (!journey) {
    sendError(res, 400, 'Journey date must be a real date in YYYY-MM-DD format.');
    return { failed: true };
  }
  return { journey };
}

// Reads the optional boarding/destination selection (stop ids, or the words "start" / "end")
function readSelection(req, res) {
  const rawFrom = req.query.fromStop;
  const rawTo = req.query.toStop;
  const hasFrom = rawFrom !== undefined && rawFrom !== '';
  const hasTo = rawTo !== undefined && rawTo !== '';

  if (!hasFrom && !hasTo) return { selection: null };
  if (!hasFrom || !hasTo) {
    sendError(res, 400, 'Please provide both fromStop and toStop.');
    return { failed: true };
  }

  const valid = (value) =>
    typeof value === 'string' && (value === 'start' || value === 'end' || isId(value));
  if (!valid(rawFrom) || !valid(rawTo)) {
    sendError(res, 400, 'fromStop and toStop must be valid stop IDs.');
    return { failed: true };
  }
  return { selection: { from: rawFrom, to: rawTo } };
}

// Loads stops, schedules and fares of one route (3 queries at the same time)
async function loadRouteParts(routeId) {
  return Promise.all([
    TransportStop.find({ route: routeId }).sort({ order: 1 }).lean(),
    TransportSchedule.find({ route: routeId }).sort({ departureTime: 1 }).lean(),
    TransportFare.find({ route: routeId })
      .populate('fromStop', 'name order')
      .populate('toStop', 'name order')
      .sort({ fare: 1 })
      .lean()
  ]);
}

// GET /api/transport/types  -> every transport type with the number of active routes
export const getTransportTypes = handle(async (_req, res) => {
  const counts = await TransportRoute.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$transportType', routeCount: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((item) => [item._id, item.routeCount]));
  const labels = { bus: 'Bus', train: 'Train', launch: 'Launch' };

  const data = TRANSPORT_TYPES.map((type) => ({
    type,
    label: labels[type],
    routeCount: countMap.get(type) || 0
  }));
  res.json({ success: true, data });
});

// GET /api/transport/routes/:id?fromStop=...&toStop=...&date=YYYY-MM-DD
// Route details. With fromStop + toStop it also returns the chosen trip:
// stops in between, schedules for the date and the real fare records for that stop pair.
export const getTransportRouteById = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid route ID.');

  const selectionResult = readSelection(req, res);
  if (selectionResult.failed) return;
  const journeyResult = readJourney(req, res);
  if (journeyResult.failed) return;
  const { journey } = journeyResult;

  const route = await TransportRoute.findOne({ _id: id, isActive: true }).lean();
  if (!route) return sendError(res, 404, 'Transport route not found.');

  const [stops, schedules, fares] = await loadRouteParts(route._id);
  const sequence = buildSequence(route, stops);

  const data = {
    ...route,
    stops,
    sequence,
    schedules: schedules.map((schedule) => ({
      ...schedule,
      ...(journey ? { runsOnDate: schedule.status !== 'suspended' && scheduleRunsOn(schedule, journey) } : {})
    })),
    fares,
    journey
  };

  if (selectionResult.selection) {
    const resolved = resolveSelection(
      sequence,
      selectionResult.selection.from,
      selectionResult.selection.to
    );
    if (resolved.error) return sendError(res, 400, resolved.error);

    const leg = composeLeg({
      route,
      sequence,
      fromIndex: resolved.fromIndex,
      toIndex: resolved.toIndex,
      schedules: schedules.filter((schedule) => schedule.status !== 'suspended'),
      fares,
      journey
    });
    data.selection = {
      segment: leg.segment,
      schedules: leg.schedules,
      scheduleSummary: leg.scheduleSummary,
      fares: leg.fares,
      fareAvailable: leg.fareAvailable
    };
  }

  res.json({ success: true, data });
});

async function findActiveRoute(req, res) {
  const { id } = req.params;
  if (!isId(id)) {
    sendError(res, 400, 'Invalid route ID.');
    return null;
  }
  const route = await TransportRoute.findOne({ _id: id, isActive: true }).lean();
  if (!route) {
    sendError(res, 404, 'Transport route not found.');
    return null;
  }
  return route;
}

// GET /api/transport/routes/:id/stops  (in correct order)
export const getRouteStops = handle(async (req, res) => {
  const route = await findActiveRoute(req, res);
  if (!route) return;
  const data = await TransportStop.find({ route: route._id }).sort({ order: 1 }).lean();
  res.json({ success: true, data });
});

// GET /api/transport/routes/:id/schedules?date=YYYY-MM-DD
// With a date: only schedules that run on that date (suspended ones are left out).
export const getRouteSchedules = handle(async (req, res) => {
  const journeyResult = readJourney(req, res);
  if (journeyResult.failed) return;
  const { journey } = journeyResult;

  const route = await findActiveRoute(req, res);
  if (!route) return;

  const schedules = await TransportSchedule.find({ route: route._id })
    .sort({ departureTime: 1 })
    .lean();

  const data = journey
    ? schedules
        .filter((schedule) => schedule.status !== 'suspended' && scheduleRunsOn(schedule, journey))
        .map((schedule) => publicSchedule(schedule, journey))
    : schedules;

  res.json({ success: true, data });
});

// GET /api/transport/routes/:id/fares?fromStop=...&toStop=...
// With both stops: the fare records for that stop pair only (empty list = no fare added).
export const getRouteFares = handle(async (req, res) => {
  const selectionResult = readSelection(req, res);
  if (selectionResult.failed) return;

  const route = await findActiveRoute(req, res);
  if (!route) return;

  const filter = { route: route._id };

  if (selectionResult.selection) {
    const stops = await TransportStop.find({ route: route._id }).sort({ order: 1 }).lean();
    const sequence = buildSequence(route, stops);
    const resolved = resolveSelection(
      sequence,
      selectionResult.selection.from,
      selectionResult.selection.to
    );
    if (resolved.error) return sendError(res, 400, resolved.error);

    const fromStopId = sequence[resolved.fromIndex].stopId;
    const toStopId = sequence[resolved.toIndex].stopId;
    if (!fromStopId || !toStopId) {
      return res.json({ success: true, data: [] });
    }
    filter.fromStop = fromStopId;
    filter.toStop = toStopId;
  }

  const data = await TransportFare.find(filter)
    .populate('fromStop', 'name order')
    .populate('toStop', 'name order')
    .sort({ fare: 1 })
    .lean();
  res.json({ success: true, data });
});

// GET /api/transport/search?from=...&to=...&transportType=bus&date=2026-12-12
// Finds active routes that really travel from "from" to "to" (intermediate stops included,
// destination must come after the boarding stop). "type" can be used instead of "transportType".
export const searchTransportRoutes = handle(async (req, res) => {
  if (typeof req.query.from !== 'string' || typeof req.query.to !== 'string') {
    return sendError(res, 400, 'Both starting location and destination are required.');
  }
  const from = req.query.from.trim().slice(0, 100);
  const to = req.query.to.trim().slice(0, 100);
  if (!from || !to) {
    return sendError(res, 400, 'Both starting location and destination are required.');
  }
  if (normalizeText(from) === normalizeText(to)) {
    return sendError(res, 400, 'Starting location and destination cannot be the same.');
  }

  const typeResult = readTypeFilter(req, res);
  if (typeResult.failed) return;
  const journeyResult = readJourney(req, res);
  if (journeyResult.failed) return;

  const options = await searchRoutes({
    from,
    to,
    transportType: typeResult.type,
    journey: journeyResult.journey
  });

  res.json({
    success: true,
    data: options,
    meta: {
      count: options.length,
      from,
      to,
      transportType: typeResult.type || 'all',
      date: journeyResult.journey ? journeyResult.journey.date : null,
      journeyDay: journeyResult.journey ? journeyResult.journey.day : null
    }
  });
});

// --------------------------------------------------
// ADMIN APIs - ROUTES
// --------------------------------------------------

// GET /api/admin/transport/routes
export const adminListRoutes = handle(async (req, res) => {
  const filter = {};

  const type = cleanQueryText(req.query.transportType, 20).toLowerCase();
  if (type && type !== 'all') {
    if (!TRANSPORT_TYPES.includes(type)) {
      return sendError(res, 400, 'Invalid transport type.');
    }
    filter.transportType = type;
  }

  const status = cleanQueryText(req.query.status, 10).toLowerCase();
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  const search = cleanQueryText(req.query.search);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { name: pattern },
      { operator: pattern },
      { departureLocation: pattern },
      { arrivalLocation: pattern }
    ];
  }

  const routes = await TransportRoute.find(filter).sort({ createdAt: -1 }).lean();
  const data = await attachRouteSummaries(routes);
  res.json({ success: true, data });
});

// GET /api/admin/transport/routes/:id  (works for inactive routes too)
export const adminGetRoute = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid route ID.');

  const route = await TransportRoute.findById(id).lean();
  if (!route) return sendError(res, 404, 'Transport route not found.');

  const data = await loadRouteDetails(route);
  res.json({ success: true, data });
});

// POST /api/admin/transport/routes
export const adminCreateRoute = handle(async (req, res) => {
  const route = await TransportRoute.create(normalizeRouteData(req.body));
  res.status(201).json({ success: true, message: 'Route created.', data: route });
});

// PUT /api/admin/transport/routes/:id
export const adminUpdateRoute = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid route ID.');

  const route = await TransportRoute.findById(id);
  if (!route) return sendError(res, 404, 'Transport route not found.');

  route.set(normalizeRouteData(req.body));

  if (route.departureLocation.trim().toLowerCase() === route.arrivalLocation.trim().toLowerCase()) {
    return sendError(res, 400, 'Starting location and destination cannot be the same.');
  }

  await route.save();
  res.json({ success: true, message: 'Route updated.', data: route });
});

// PATCH /api/admin/transport/routes/:id/status   body: { "isActive": true | false }
export const adminSetRouteStatus = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid route ID.');
  if (typeof req.body.isActive !== 'boolean') {
    return sendError(res, 400, 'isActive must be true or false.');
  }

  const route = await TransportRoute.findByIdAndUpdate(
    id,
    { isActive: req.body.isActive },
    { new: true }
  );
  if (!route) return sendError(res, 404, 'Transport route not found.');

  res.json({
    success: true,
    message: route.isActive ? 'Route activated.' : 'Route deactivated.',
    data: route
  });
});

// DELETE /api/admin/transport/routes/:id  (also deletes its stops, schedules and fares)
export const adminDeleteRoute = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid route ID.');

  const route = await TransportRoute.findById(id);
  if (!route) return sendError(res, 404, 'Transport route not found.');

  await TransportFare.deleteMany({ route: id });
  await TransportSchedule.deleteMany({ route: id });
  await TransportStop.deleteMany({ route: id });
  await route.deleteOne();

  res.json({ success: true, message: 'Route and all its stops, schedules and fares deleted.' });
});

// --------------------------------------------------
// ADMIN APIs - STOPS
// --------------------------------------------------

// POST /api/admin/transport/stops
export const adminCreateStop = handle(async (req, res) => {
  const route = await TransportRoute.findById(req.body.route).lean();
  if (!route) return sendError(res, 404, 'Transport route not found.');

  try {
    const stop = await TransportStop.create({
      ...normalizeStopData(req.body),
      route: route._id
    });
    res.status(201).json({ success: true, message: 'Stop added.', data: stop });
  } catch (err) {
    if (err?.code === 11000) {
      return sendError(res, 409, `Stop order ${req.body.order} is already used on this route.`);
    }
    throw err;
  }
});

// PUT /api/admin/transport/stops/:id
export const adminUpdateStop = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid stop ID.');

  const stop = await TransportStop.findById(id);
  if (!stop) return sendError(res, 404, 'Stop not found.');

  try {
    stop.set(normalizeStopData(req.body));
    await stop.save();
    res.json({ success: true, message: 'Stop updated.', data: stop });
  } catch (err) {
    if (err?.code === 11000) {
      return sendError(res, 409, `Stop order ${req.body.order} is already used on this route.`);
    }
    throw err;
  }
});

// DELETE /api/admin/transport/stops/:id
export const adminDeleteStop = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid stop ID.');

  const stop = await TransportStop.findById(id);
  if (!stop) return sendError(res, 404, 'Stop not found.');

  const fareCount = await TransportFare.countDocuments({
    $or: [{ fromStop: id }, { toStop: id }]
  });
  if (fareCount > 0) {
    return sendError(
      res,
      409,
      `This stop is used by ${fareCount} fare(s). Delete or change those fares first.`
    );
  }

  await stop.deleteOne();
  res.json({ success: true, message: 'Stop deleted.' });
});

// --------------------------------------------------
// ADMIN APIs - SCHEDULES
// --------------------------------------------------

// POST /api/admin/transport/schedules
export const adminCreateSchedule = handle(async (req, res) => {
  const route = await TransportRoute.findById(req.body.route).lean();
  if (!route) return sendError(res, 404, 'Transport route not found.');

  const schedule = await TransportSchedule.create({
    ...normalizeScheduleData(req.body),
    route: route._id
  });
  res.status(201).json({ success: true, message: 'Schedule added.', data: schedule });
});

// PUT /api/admin/transport/schedules/:id
export const adminUpdateSchedule = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid schedule ID.');

  const schedule = await TransportSchedule.findById(id);
  if (!schedule) return sendError(res, 404, 'Schedule not found.');

  schedule.set(normalizeScheduleData(req.body));
  await schedule.save();
  res.json({ success: true, message: 'Schedule updated.', data: schedule });
});

// DELETE /api/admin/transport/schedules/:id
export const adminDeleteSchedule = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid schedule ID.');

  const schedule = await TransportSchedule.findById(id);
  if (!schedule) return sendError(res, 404, 'Schedule not found.');

  await schedule.deleteOne();
  res.json({ success: true, message: 'Schedule deleted.' });
});

// --------------------------------------------------
// ADMIN APIs - FARES
// --------------------------------------------------

const DUPLICATE_FARE_MESSAGE =
  'A fare for this stop pair and passenger category already exists.';

// POST /api/admin/transport/fares
export const adminCreateFare = handle(async (req, res) => {
  const route = await TransportRoute.findById(req.body.route).lean();
  if (!route) return sendError(res, 404, 'Transport route not found.');

  const problem = await checkFareStops(route._id, req.body.fromStop, req.body.toStop);
  if (problem) return sendError(res, 400, problem);

  try {
    const fare = await TransportFare.create({
      ...normalizeFareData(req.body),
      route: route._id
    });
    res.status(201).json({ success: true, message: 'Fare added.', data: fare });
  } catch (err) {
    if (err?.code === 11000) return sendError(res, 409, DUPLICATE_FARE_MESSAGE);
    throw err;
  }
});

// PUT /api/admin/transport/fares/:id
export const adminUpdateFare = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid fare ID.');

  const fare = await TransportFare.findById(id);
  if (!fare) return sendError(res, 404, 'Fare not found.');

  fare.set(normalizeFareData(req.body));

  const problem = await checkFareStops(fare.route, fare.fromStop, fare.toStop);
  if (problem) return sendError(res, 400, problem);

  try {
    await fare.save();
    res.json({ success: true, message: 'Fare updated.', data: fare });
  } catch (err) {
    if (err?.code === 11000) return sendError(res, 409, DUPLICATE_FARE_MESSAGE);
    throw err;
  }
});

// DELETE /api/admin/transport/fares/:id
export const adminDeleteFare = handle(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) return sendError(res, 400, 'Invalid fare ID.');

  const fare = await TransportFare.findById(id);
  if (!fare) return sendError(res, 404, 'Fare not found.');

  await fare.deleteOne();
  res.json({ success: true, message: 'Fare deleted.' });
});