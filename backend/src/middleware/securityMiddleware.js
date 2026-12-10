import mongoose from 'mongoose';
import { validationResult } from 'express-validator';

/**
 * Restricts data-mutating endpoints (POST/PUT/DELETE) to controlled development/admin access
 * until full JWT & Role-Based Authentication is implemented in Phase 6.
 */
export function requireDevAdminAccess(req, res, next) {
  const isDev = process.env.NODE_ENV === 'development';
  const providedKey = req.headers['x-admin-key'];
  const expectedKey = process.env.ADMIN_DEV_KEY;

  if (isDev || (expectedKey && providedKey === expectedKey)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'Write operations are restricted to controlled development/admin environments in Phase 5.'
  });
}

/**
 * Validates express-validator rules and returns clean 400 error payloads
 */
export function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg }))
    });
  }
  next();
}

/**
 * Validates MongoDB ObjectId safely to prevent CastError crashes
 */
export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * 404 Not Found Route Handler
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Centralized Error Handling Middleware (never leaks sensitive stack traces in production)
 */
export function errorHandler(err, req, res, _next) {
  console.error(`[API Error] ${err.message}`);

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid resource ID format.' });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.'
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
}