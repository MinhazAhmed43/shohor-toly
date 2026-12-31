# Shohor Toly: Production Guide

## Environment variables (শুধু নাম)
Backend (required): NODE_ENV=production, MONGODB_URI, JWT_ACCESS_SECRET (32+ অক্ষর), CLIENT_URL, PUBLIC_URL, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
Backend (optional): PORT, JWT_ACCESS_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_DAYS, COOKIE_SECURE, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM
Frontend: VITE_API_BASE_URL

CLIENT_URL = frontend-এর address, PUBLIC_URL = backend-এর address (দুটোতেই শেষে / নয়)।
Development-এ আগের `.env` ফাইলই চলবে। Production-এর মান hosting dashboard-এ দেবে, Git-এ নয়।

## Database (MongoDB Atlas)
1. Production-এর জন্য আলাদা database ও user (শুধু readWrite)।
2. Network Access-এ backend host-এর outbound IP দাও।
3. `npm run seed` production-এ চালাবে না (demo data)।
4. Migration: schema বদলায়নি। পুরোনো `http://localhost:5000/uploads/...` ছবির link live site-এ ভাঙবে। পুরোনো data নিলে ছবি আবার upload করতে হবে।

## Backup ও restore
Free tier-এ automatic backup ধরে নিও না। MongoDB Database Tools দিয়ে প্রতি সপ্তাহে ও প্রতিটা বড় পরিবর্তনের আগে:
    mongodump --uri="<MONGODB_URI>" --archive=backup.gz --gzip
Restore আগে আলাদা test database-এ যাচাই করো:
    mongorestore --uri="<TEST_URI>" --archive=backup.gz --gzip
Backup ফাইল Git-এ রাখবে না।

## Backend (Render Web Service)
Root Directory: backend | Build: npm ci --omit=dev | Start: npm start | Health check: /api/health
একটাই instance রাখো (rate limit ও Socket.IO memory-তে চলে)।

## Frontend (Vercel)
Root Directory: frontend | Build: npm run build | Output: dist | Env: VITE_API_BASE_URL=https://<backend>/api
`vercel.json` থাকায় nested route refresh করলে 404 হবে না।
নিজের PC-তে build করতে `frontend/.env.production.local`-এ VITE_API_BASE_URL দাও।

## Troubleshooting
- Server start হয় না: log-এ কোন variable নেই দেখো।
- CORS error: CLIENT_URL হুবহু frontend address কিনা দেখো।
- Refresh দিলে logout: browser third-party cookie আটকাচ্ছে। একই domain-এর subdomain ব্যবহার করো (app.example.com, api.example.com)।
- Email যায় না: Render free plan SMTP port 25, 465, 587 আটকায়।
- প্রথম request ধীর: free service ঘুমিয়ে যায়।
- Upload fail: তিনটা Cloudinary variable দেখো।