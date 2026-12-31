import { CommunityReport, Notification, User } from '../models/index.js';
import { isValidObjectId } from '../middleware/securityMiddleware.js';

const PUBLIC_FIELDS = 'title description category area location images status createdAt';
const publicFilter = () => ({ status: { $ne: 'rejected' }, source: { $not: /demo/i } });
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const notFound = (res) => res.status(404).json({ success: false, message: 'Report not found.' });
const EDITABLE = ['title', 'description', 'category', 'area', 'location', 'images'];
const pick = (source) =>
  Object.fromEntries(EDITABLE.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));

export async function listPublicReports(req, res, next) {
  try {
    const { category, area, status, search } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const filter = publicFilter();
    if (typeof category === 'string' && category !== 'all') filter.category = category;
    if (typeof status === 'string' && !['all', 'rejected'].includes(status)) filter.status = status;
    if (typeof area === 'string' && area && area !== 'All Narayanganj') {
      filter.area = new RegExp(escapeRegex(area.slice(0, 120)), 'i');
    }
    if (typeof search === 'string' && search) {
      filter.title = new RegExp(escapeRegex(search.slice(0, 100)), 'i');
    }
    const [data, total] = await Promise.all([
      CommunityReport.find(filter).select(PUBLIC_FIELDS).sort({ createdAt: -1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      CommunityReport.countDocuments(filter)
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
}

export async function getPublicReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return notFound(res);
    const data = await CommunityReport.findOne({ ...publicFilter(), _id: req.params.id })
      .select(PUBLIC_FIELDS).lean();
    if (!data) return notFound(res);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createCommunityReport(req, res, next) {
  try {
    const report = await CommunityReport.create({ ...pick(req.body), reportedBy: req.user._id });
    try {
      const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
      await Notification.insertMany(admins.map((admin) => ({
        recipient: admin._id,
        type: 'report_new',
        title: 'New community report',
        message: report.title,
        relatedReport: report._id
      })));
    } catch (notifyError) {
      console.error(`[Notification] ${notifyError.message}`);
    }
    res.status(201).json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}

export async function listMyReports(req, res, next) {
  try {
    const data = await CommunityReport.find({ reportedBy: req.user._id })
      .select('-reviewedBy').sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateMyReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return notFound(res);
    const data = await CommunityReport.findOneAndUpdate(
      { _id: req.params.id, reportedBy: req.user._id, status: 'pending' },
      { $set: pick(req.body) },
      { new: true, runValidators: true }
    );
    if (!data) return notFound(res);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function withdrawMyReport(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return notFound(res);
    const data = await CommunityReport.findOneAndDelete({
      _id: req.params.id, reportedBy: req.user._id, status: 'pending'
    });
    if (!data) return notFound(res);
    res.json({ success: true, message: 'Report withdrawn.' });
  } catch (err) {
    next(err);
  }
}

export async function listMyReportNotifications(req, res, next) {
  try {
    const data = await Notification.find({ recipient: req.user._id, relatedReport: { $ne: null } })
      .sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markReportNotificationRead(req, res, next) {
  try {
    const data = isValidObjectId(req.params.id)
      ? await Notification.findOneAndUpdate(
          { _id: req.params.id, recipient: req.user._id },
          { isRead: true, readAt: new Date() },
          { new: true }
        )
      : null;
    if (!data) return res.status(404).json({ success: false, message: 'Notification not found.' });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}