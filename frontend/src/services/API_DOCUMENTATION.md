# Shohor Toly — REST API Documentation (Phase 5)

**Base URL:** `http://localhost:5000/api`  
**Response Format:** JSON (`{ "success": true, "data": ... }`)  
**Write Access Policy (Phase 5):** `POST`, `PUT`, and `DELETE` endpoints are restricted to controlled development environments (`NODE_ENV=development`) or requests carrying a valid `x-admin-key` header until JWT & Role-Based Authentication is implemented in Phase 6.

---

## 1. System Health

### `GET /api/health`
* **Purpose:** Verify server status and MongoDB connection state without exposing secrets.
* **Example Response (`200 OK`):**
```json
{
  "success": true,
  "service": "Shohor Toly Backend API",
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-08T12:00:31.142Z"
}