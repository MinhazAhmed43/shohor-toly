import rateLimit from 'express-rate-limit';
import {
  TransportRoute,
  TransportStop,
  TransportSchedule,
  TransportFare,
  TransportRouteRequest
} from '../models/index.js';

// --------------------------------------------------
// Small helpers
// --------------------------------------------------
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const REQUEST_STATUSES = ['pending', 'approved', 'rejected'];
const MAX_PENDING_PER_USER = 10;

const isId = (value) => typeof value === 'string' && OBJECT_ID_REGEX.test(value);

const sendError = (res, status, message) => res.status(status).json({ success: false, message });

// Any unexpected error goes to the central errorHandler
const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const emptyToNull = (value) =>
  value === '' || value === undefined || value === null ? null : value;

// Limits how many requests one person can send per hour
export const transportRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'You are sending too many route requests. Please try again after an hour.'
  }
});

// Takes only the allowed fields from the request body (nothing else can be saved)
function buildRequestData(body) {
  const stops = (Array.isArray(body.stops) ? body.stops : []).map((stop) => ({
    name: stop.name,
    area: stop.area || '',
    latitude: emptyToNull(stop.latitude),
    longitude: emptyToNull(stop.longitude)
  }));

  const schedules = (Array.isArray(body.schedules) ? body.schedules : []).map((schedule) => ({
    departureTime: schedule.departureTime,
    arrivalTime: emptyToNull(schedule.arrivalTime),
    operatingDays: schedule.operatingDays,
    notes: schedule.notes || ''
  }));

  const fares = (Array.isArray(body.fares) ? body.fares : []).map((fare) => ({
    fromStop: fare.fromStop,
    toStop: fare.toStop,
    fare: fare.fare,
    passengerCategory: fare.passengerCategory || 'general',
    notes: fare.notes || ''
  }));

  return {
    contactPhone: body.contactPhone,
    contactEmail: body.contactEmail || '',
    transportType: body.transportType,
    name: body.name,
    operator: body.operator,
    departureLocation: body.departureLocation,
    arrivalLocation: body.arrivalLocation,
    routeDescription: body.routeDescription || '',
    estimatedDurationMinutes: emptyToNull(body.estimatedDurationMinutes),
    stops,
    schedules,
    fares
  };
}

// Every fare must use two different stops that exist in this request
function checkFareStops(stops, fares) {
  const names = new Set(stops.map((stop) => String(stop.name).trim().toLowerCase()));

  for (const fare of fares) {
    const from = String(fare.fromStop).trim().toLowerCase();
    const to = String(fare.toStop).trim().toLowerCase();

    if (!names.has(from) || !names.has(to)) {
      return `Fare "${fare.fromStop} → ${fare.toStop}" uses a stop that is not in your stop list.`;
    }
    if (from === to) {
      return `Fare "${fare.fromStop} → ${fare.toStop}" must use two different stops.`;
    }
  }
  return null;
}

// --------------------------------------------------
// Logged-in users
// --------------------------------------------------
export const createRouteRequest = handle(async (req, res) => {
  const pendingCount = await TransportRouteRequest.countDocuments({
    requestedBy: req.user._id,
    status: 'pending'
  });

  if (pendingCount >= MAX_PENDING_PER_USER) {
    return sendError(
      res,
      429,
      `You already have ${MAX_PENDING_PER_USER} requests waiting for review. Please wait for them to be reviewed first.`
    );
  }

  const data = buildRequestData(req.body);

  const fareProblem = checkFareStops(data.stops, data.fares);
  if (fareProblem) return sendError(res, 400, fareProblem);

  const request = await TransportRouteRequest.create({
    ...data,
    requestedBy: req.user._id,
    status: 'pending'
  });

  res.status(201).json({
    success: true,
    message: 'Your route request was sent. An admin will review it soon.',
    data: request
  });
});

export const getMyRouteRequests = handle(async (req, res) => {
  const data = await TransportRouteRequest.find({ requestedBy: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, data });
});

export const withdrawRouteRequest = handle(async (req, res) => {
  if (!isId(req.params.id)) return sendError(res, 400, 'Invalid request ID.');

  const request = await TransportRouteRequest.findOne({
    _id: req.params.id,
    requestedBy: req.user._id
  });

  if (!request) return sendError(res, 404, 'Request not found.');
  if (request.status !== 'pending') {
    return sendError(res, 409, 'Only requests that are still waiting for review can be withdrawn.');
  }

  await request.deleteOne();
  res.json({ success: true, message: 'Request withdrawn.' });
});

// --------------------------------------------------
// Admin
// --------------------------------------------------
export const adminListRouteRequests = handle(async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
  const filter = {};

  if (status !== 'all') {
    if (!REQUEST_STATUSES.includes(status)) {
      return sendError(res, 400, 'Status must be pending, approved, rejected or all.');
    }
    filter.status = status;
  }

  const data = await TransportRouteRequest.find(filter)
    .populate('requestedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.json({ success: true, data });
});

// Turns an approved request into a real route with stops, schedules and fares
async function publishRequest(request) {
  const created = { route: null, stops: [], schedules: [], fares: [] };

  try {
    created.route = await TransportRoute.create({
      name: request.name,
      transportType: request.transportType,
      departureLocation: request.departureLocation,
      arrivalLocation: request.arrivalLocation,
      operator: request.operator || null,
      routeDescription: request.routeDescription || '',
      estimatedDurationMinutes: request.estimatedDurationMinutes || null,
      isActive: true,
      source: 'User submitted request (approved by admin)',
      dataStatus: 'unverified'
    });

    const route = created.route;

    created.stops = await TransportStop.insertMany(
      request.stops.map((stop, index) => ({
        route: route._id,
        order: index + 1,
        name: stop.name,
        area: stop.area || '',
        location: {
          latitude: emptyToNull(stop.latitude),
          longitude: emptyToNull(stop.longitude)
        },
        source: 'User submitted request (approved by admin)',
        dataStatus: 'unverified'
      }))
    );

    created.schedules = await TransportSchedule.insertMany(
      request.schedules.map((schedule) => ({
        route: route._id,
        departureLocation: request.departureLocation,
        destination: request.arrivalLocation,
        departureTime: schedule.departureTime,
        arrivalTime: schedule.arrivalTime || null,
        operatingDays: schedule.operatingDays,
        notes: schedule.notes || '',
        source: 'User submitted request (approved by admin)',
        dataStatus: 'unverified'
      }))
    );

    // Fares are matched to the new stop records by stop name
    const stopIdByName = new Map();
    for (const stop of created.stops) {
      const key = stop.name.trim().toLowerCase();
      if (!stopIdByName.has(key)) stopIdByName.set(key, stop._id);
    }

    const seen = new Set();
    const fareDocs = [];
    for (const fare of request.fares) {
      const fromId = stopIdByName.get(String(fare.fromStop).trim().toLowerCase());
      const toId = stopIdByName.get(String(fare.toStop).trim().toLowerCase());
      if (!fromId || !toId || String(fromId) === String(toId)) continue;

      const category = fare.passengerCategory || 'general';
      const key = `${fromId}_${toId}_${category}`;
      if (seen.has(key)) continue; // same pair + category twice would break the unique index
      seen.add(key);

      fareDocs.push({
        route: route._id,
        fromStop: fromId,
        toStop: toId,
        fare: fare.fare,
        passengerCategory: category,
        notes: fare.notes || '',
        source: 'User submitted request (approved by admin)',
        dataStatus: 'unverified'
      });
    }

    if (fareDocs.length > 0) {
      created.fares = await TransportFare.insertMany(fareDocs);
    }

    return route;
  } catch (err) {
    // Something failed half-way: remove everything that was created so no broken route is left
    if (created.route) {
      await Promise.allSettled([
        TransportFare.deleteMany({ route: created.route._id }),
        TransportSchedule.deleteMany({ route: created.route._id }),
        TransportStop.deleteMany({ route: created.route._id }),
        TransportRoute.deleteOne({ _id: created.route._id })
      ]);
    }
    throw err;
  }
}

export const adminReviewRouteRequest = handle(async (req, res) => {
  if (!isId(req.params.id)) return sendError(res, 400, 'Invalid request ID.');

  const decision = req.body?.decision;
  if (!['approved', 'rejected'].includes(decision)) {
    return sendError(res, 400, 'Decision must be "approved" or "rejected".');
  }

  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (decision === 'rejected') {
    if (reason.length < 3) {
      return sendError(res, 400, 'Please write a short reason for rejecting (at least 3 characters).');
    }
    if (reason.length > 500) {
      return sendError(res, 400, 'The reason cannot be longer than 500 characters.');
    }
  }

  // Claim the request first, so two admins cannot approve the same request twice
  const request = await TransportRouteRequest.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    {
      status: decision,
      reviewNote: decision === 'rejected' ? reason : '',
      reviewedBy: req.user._id,
      reviewedAt: new Date()
    },
    { new: true }
  );

  if (!request) {
    const exists = await TransportRouteRequest.exists({ _id: req.params.id });
    return exists
      ? sendError(res, 409, 'This request was already reviewed.')
      : sendError(res, 404, 'Request not found.');
  }

  if (decision === 'rejected') {
    return res.json({ success: true, message: 'Request rejected.', data: request });
  }

  try {
    const route = await publishRequest(request);
    request.approvedRoute = route._id;
    await request.save();
  } catch (err) {
    // Publishing failed: put the request back to pending so the admin can try again
    await TransportRouteRequest.updateOne(
      { _id: request._id },
      { status: 'pending', reviewNote: '', reviewedBy: null, reviewedAt: null, approvedRoute: null }
    );
    throw err;
  }

  res.json({
    success: true,
    message: 'Request approved. The route is now published.',
    data: request
  });
});