import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { PUBLIC_URL } from '../utils/imageLink.js';

export const UPLOAD_DIR = fileURLToPath(new URL('../../uploads/', import.meta.url));

// Check the real file content, not the name or the header sent by the browser
const kind = (b) => {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
};

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'Too many uploads. Please try again later.' }
});

const router = Router();
router.post('/uploads', authenticateUser, limiter,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '3mb' }),
  async (req, res, next) => {
    try {
      const ext = Buffer.isBuffer(req.body) && kind(req.body);
      if (!ext) return res.status(400).json({ success: false, message: 'Choose a JPG, PNG or WEBP photo.' });
      const name = `${randomUUID()}.${ext}`;
      await mkdir(UPLOAD_DIR, { recursive: true });
      await writeFile(UPLOAD_DIR + name, req.body);
      res.status(201).json({ success: true, url: `${PUBLIC_URL()}/uploads/${name}` });
    } catch (err) {
      next(err);
    }
  });

export default router;