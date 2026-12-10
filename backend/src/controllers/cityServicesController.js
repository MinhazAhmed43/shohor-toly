import {
  Category,
  Area,
  Place,
  TransportRoute,
  TransportStop,
  TransportSchedule,
  TransportFare,
  CommunityReport,
  Event,
  EmergencyContact
} from '../models/index.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

// Categories
export async function getCategories(_req, res, next) {
  try {
    const data = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getCategoryById(req, res, next) {
  try {
    const { id } = req.params;
    const query = isValidObjectId(id) ? { _id: id } : { slug: id.toLowerCase() };
    const item = await Category.findOne(query).lean();
    if (!item) return res.status(404).json({ success: false, message: 'Category not found.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

// Areas
export async function getAreas(_req, res, next) {
  try {
    const data = await Area.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getAreaById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid area ID.' });
    const item = await Area.findById(id).lean();
    if (!item) return res.status(404).json({ success: false, message: 'Area not found.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

// Places
export async function getPlaces(req, res, next) {
  try {
    const { category, area } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = new RegExp(`^${category}$`, 'i');
    if (area && area !== 'All Narayanganj') filter.area = new RegExp(`^${area}$`, 'i');
    const data = await Place.find(filter).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPlaceById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid place ID.' });
    const item = await Place.findById(id).lean();
    if (!item) return res.status(404).json({ success: false, message: 'Place not found.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

// Transport APIs (Includes source, lastVerifiedAt, dataStatus)
export async function getTransportRoutes(req, res, next) {
  try {
    const { transportType, from, to } = req.query;
    const filter = { isActive: true };
    if (transportType && transportType !== 'all') filter.transportType = transportType.toLowerCase();
    if (from) filter.departureLocation = new RegExp(from.trim(), 'i');
    if (to) filter.arrivalLocation = new RegExp(to.trim(), 'i');
    const data = await TransportRoute.find(filter).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTransportRouteById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid route ID.' });
    const route = await TransportRoute.findById(id).lean();
    if (!route) return res.status(404).json({ success: false, message: 'Transport route not found.' });

    const [schedules, fares] = await Promise.all([
      TransportSchedule.find({ route: id }).lean(),
      TransportFare.find({ route: id }).lean()
    ]);

    res.json({ success: true, data: { ...route, schedules, fares } });
  } catch (err) {
    next(err);
  }
}

export async function getTransportStops(req, res, next) {
  try {
    const { transportType, area } = req.query;
    const filter = {};
    if (transportType) filter.transportType = transportType.toLowerCase();
    if (area) filter.area = new RegExp(area.trim(), 'i');
    const data = await TransportStop.find(filter).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTransportSchedules(req, res, next) {
  try {
    const { route } = req.query;
    const filter = {};
    if (route && isValidObjectId(route)) filter.route = route;
    const data = await TransportSchedule.find(filter)
      .populate('route', 'name transportType departureLocation arrivalLocation')
      .lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTransportFares(req, res, next) {
  try {
    const { route, fromStop, toStop } = req.query;
    const filter = {};
    if (route && isValidObjectId(route)) filter.route = route;
    if (fromStop) filter.fromStop = new RegExp(fromStop.trim(), 'i');
    if (toStop) filter.toStop = new RegExp(toStop.trim(), 'i');
    const data = await TransportFare.find(filter)
      .populate('route', 'name transportType')
      .lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// Community Reports
export async function getReports(req, res, next) {
  try {
    const { category, area } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = category;
    if (area && area !== 'All Narayanganj') filter.area = new RegExp(`^${area}$`, 'i');
    const data = await CommunityReport.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getReportById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid report ID.' });
    const item = await CommunityReport.findById(id).lean();
    if (!item) return res.status(404).json({ success: false, message: 'Report not found.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function createReport(req, res, next) {
  try {
    const { title, description, category, area, location, images } = req.body;
    const report = await CommunityReport.create({
      title,
      description,
      category,
      area,
      location,
      images: Array.isArray(images) ? images : [],
      status: 'pending',
      source: 'Community Submission (Dev)'
    });
    res.status(201).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

// Events
export async function getEvents(req, res, next) {
  try {
    const { category } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = new RegExp(`^${category}$`, 'i');
    const data = await Event.find(filter).sort({ startDate: 1 }).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getEventById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });
    const item = await Event.findById(id).lean();
    if (!item) return res.status(404).json({ success: false, message: 'Event not found.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

// Emergency Directory
export async function getEmergencyContacts(req, res, next) {
  try {
    const { category } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = category.toLowerCase();
    const data = await EmergencyContact.find(filter).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getEmergencyContactById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    const item = await EmergencyContact.findById(id).lean();
    if (!item) return res.status(404).json({ success: false, message: 'Emergency contact not found.' });
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}