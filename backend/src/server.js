import 'dotenv/config';
import { createServer } from 'node:http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { setupChatSocket } from './socket/chatSocket.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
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