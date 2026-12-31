// FILE: backend/src/controllers/civicAdminController.js (NEW)
import { CommunityReport, Event, EmergencyContact, CityInformation, Notification } from '../models/index.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const RESOURCES = {
  events: {
    Model: Event,
    fields: ['title', 'description', 'category', 'venue', 'area', 'location', 'startDate', 'endDate',
      'images', 'organizer', 'contactInfo', 'status', 'isPublished']
  },
  emergency: {
    Model: EmergencyContact,
    fields: ['name', 'category', 'phone', 'altPhone', 'address', 'area', 'services', 'openingHours',
      'location', 'is24x7', 'verificationStatus', 'lastVerifiedAt', 'isActive']
  },
  city: {
    Model: CityInformation,
    fields: ['title', 'description', 'category', 'address', 'area', 'image', 'location', 'contactInfo', 'isPublished']
  }
};
const CONTACT_FIELDS = ['name', 'phone', 'altPhone', 'address', 'openingHours', 'is24x7'];

const notFound = (res) => res.status(404).json({ success: false, message: 'Record not found.' });
const getResource = (type) => (Object.hasOwn(RESOURCES, type) ? RESOURCES[type] : null);
const pick = (body = {}, fields) =>
  Object.fromEntries(fields.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

async function paginate(Model, filter, query, populate) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  let finder = Model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  if (populate) finder = finder.populate(populate, 'name email');
  const [data, total] = await Promise.all([finder.lean(), Model.countDocuments(filter)]);
  return { success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function adminListReports(req, res, next) {
  try {
    const filter = {};
    for (const key of ['status', 'category']) {
      const value = req.query[key];
      if (typeof value === 'string' && value && value !== 'all') filter[key] = value;
    }
    res.json(await paginate(CommunityReport, filter, req.query, 'reportedBy'));
  } catch (err) {
    next(err);
  }
}

export async function adminReviewReport(req, res, next) {
  try {
    const report = isValidObjectId(req.params.id) ? await CommunityReport.findById(req.params.id) : null;
    if (!report) return notFound(res);

    const { status, adminResponse } = req.body;
    const statusChanged = status !== undefined && status !== report.status;
    const responseChanged = adminResponse !== undefined && adminResponse !== report.adminResponse;
    if (statusChanged) report.status = status;
    if (responseChanged) report.adminResponse = adminResponse;
    report.reviewedBy = req.user._id;
    await report.save();

    if (report.reportedBy && (statusChanged || (responseChanged && adminResponse))) {
      try {
        await Notification.create({
          recipient: report.reportedBy,
          type: statusChanged ? 'report_status' : 'report_response',
          title: statusChanged ? 'Report status updated' : 'Admin replied to your report',
          message: `${report.title} (${report.status.replace('_', ' ')})`,
          relatedReport: report._id
        });
      } catch (notifyError) {
        console.error(`[Notification] ${notifyError.message}`);
      }
    }
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

export async function adminList(req, res, next) {
  try {
    const resource = getResource(req.params.type);
    if (!resource) return notFound(res);
    res.json(await paginate(resource.Model, {}, req.query));
  } catch (err) {
    next(err);
  }
}

export async function adminCreate(req, res, next) {
  try {
    const resource = getResource(req.params.type);
    if (!resource) return notFound(res);
    const values = pick(req.body, resource.fields);
    if (values.verificationStatus === 'verified' && !values.lastVerifiedAt) values.lastVerifiedAt = new Date();
    const data = await resource.Model.create(values);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdate(req, res, next) {
  try {
    const resource = getResource(req.params.type);
    if (!resource || !isValidObjectId(req.params.id)) return notFound(res);
    const item = await resource.Model.findById(req.params.id);
    if (!item) return notFound(res);

    const values = pick(req.body, resource.fields);
    item.set(values);

    if (req.params.type === 'emergency') {
      if (values.verificationStatus === 'verified') {
        item.lastVerifiedAt = values.lastVerifiedAt || new Date();
      } else if (values.verificationStatus === undefined && CONTACT_FIELDS.some((k) => item.isModified(k))) {
        // Changed contact details must be verified again
        item.verificationStatus = 'unverified';
      }
    }

    await item.save();
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function adminDelete(req, res, next) {
  try {
    const resource = getResource(req.params.type);
    if (!resource || !isValidObjectId(req.params.id)) return notFound(res);
    const item = await resource.Model.findByIdAndDelete(req.params.id);
    if (!item) return notFound(res);
    res.json({ success: true, message: 'Record deleted.' });
  } catch (err) {
    next(err);
  }
}