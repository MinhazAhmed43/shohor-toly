import 'dotenv/config';
import { createServer } from 'node:http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { setupChatSocket } from './socket/chatSocket.js';

const PORT = process.env.PORT || 5000;

function checkProductionEnv() {
  if (process.env.NODE_ENV !== 'production') return;
  const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'CLIENT_URL', 'PUBLIC_URL',
    'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  if (process.env.JWT_ACCESS_SECRET.length < 32) throw new Error('JWT_ACCESS_SECRET must be at least 32 characters.');
}

async function startServer() {
  try {
    checkProductionEnv();
    await connectDB();
    const server = createServer(app);
    setupChatSocket(server, app);
    server.listen(PORT, () => {
      console.log(`Shohor Toly Backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();