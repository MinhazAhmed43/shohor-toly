import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { randomUUID, createHash } from 'node:crypto';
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

// Production: Cloudinary (host disks are temporary). Without its variables, files stay on local disk.
async function toCloudinary(buffer, ext) {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  const params = `folder=shohor-toly&timestamp=${Math.floor(Date.now() / 1000)}`;
  const form = new FormData();
  for (const pair of params.split('&')) form.append(...pair.split('='));
  form.append('api_key', key);
  form.append('signature', createHash('sha1').update(params + secret).digest('hex'));
  form.append('file', new Blob([buffer]), `photo.${ext}`);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST', body: form, signal: AbortSignal.timeout(10000)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Cloudinary upload failed (${res.status})`);
  return data.secure_url;
}

const router = Router();
router.post('/uploads', authenticateUser, limiter,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '3mb' }),
  async (req, res, next) => {
    try {
      const ext = Buffer.isBuffer(req.body) && kind(req.body);
      if (!ext) return res.status(400).json({ success: false, message: 'Choose a JPG, PNG or WEBP photo.' });
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        return res.status(201).json({ success: true, url: await toCloudinary(req.body, ext) });
      }
      const name = `${randomUUID()}.${ext}`;
      await mkdir(UPLOAD_DIR, { recursive: true });
      await writeFile(UPLOAD_DIR + name, req.body);
      res.status(201).json({ success: true, url: `${PUBLIC_URL()}/uploads/${name}` });
    } catch (err) {
      next(err);
    }
  });

export default router;