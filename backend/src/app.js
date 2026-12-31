import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import apiRoutes from './routes/apiRoutes.js';
import authRoutes from './routes/authRoutes.js';
import civicRoutes from './routes/civicRoutes.js';
import neighborhoodRoutes from './routes/neighborhoodRoutes.js';
import neighborhoodCommunityRoutes from './routes/neighborhoodCommunityRoutes.js';
import neighborhoodEngagementRoutes from './routes/neighborhoodEngagementRoutes.js';
import neighborhoodInsightRoutes from './routes/neighborhoodInsightRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import marketplaceRoutes from './routes/marketplaceRoutes.js';
import uploadRoutes, { UPLOAD_DIR } from './routes/uploadRoutes.js';
import adminManagementRoutes from './routes/adminManagementRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/securityMiddleware.js';

const app = express();
app.disable('x-powered-by');
// Hosting providers put one proxy in front; needed for correct per-visitor rate limits
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Mount Auth, Profile, Merchant Application & Phase 1-5 API routes
app.use('/uploads', express.static(UPLOAD_DIR, {
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff')
}));
app.use('/api', uploadRoutes);
app.use('/api', authRoutes);
app.use('/api', civicRoutes);
app.use('/api', neighborhoodRoutes);
app.use('/api', neighborhoodCommunityRoutes);
app.use('/api', neighborhoodEngagementRoutes);
app.use('/api', neighborhoodInsightRoutes);
app.use('/api', marketplaceRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', adminManagementRoutes);
app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;