# Neighborhood API (Phase 13)

Base URL: `http://localhost:5000/api`

Auth: `Authorization: Bearer <accessToken>`

Success: `{ "success": true, "data": ... }`. Paginated lists also return `pagination: { page, limit, total, pages }` (limit: default 12, max 50).
Error: `{ "success": false, "message": "..." }`. Validation errors also return `errors`.

## Public
| Method | Path | Notes |
|---|---|---|
| GET | `/neighborhoods?search=&ward=&page=&limit=` | Active only; address is not returned |
| GET | `/neighborhoods/:slug` | Active only |

## Logged-in user
| Method | Path | Body / Notes |
|---|---|---|
| GET | `/neighborhoods/my` | All own memberships |
| GET | `/neighborhoods/notifications` | Latest 20 neighborhood notifications |
| GET | `/neighborhoods/:id/membership` | `data` is null if none |
| POST | `/neighborhoods/:id/join` | Reapply allowed after `left` or `rejected`; 409 otherwise |
| POST | `/neighborhoods/:id/verification` | `proofType`: neighbor_reference, in_person, utility_bill_shown, other. `method`: local_admin_visit, phone_call, neighbor_vouch. `note` optional (max 500). Pending requests only |
| DELETE | `/neighborhoods/:id/membership` | Leave (pending or approved) |

Join and verification share a limit of 10 requests per hour.

## Approved member or Main Admin
| Method | Path | Notes |
|---|---|---|
| GET | `/neighborhoods/:id/members` | Name and profile image only |

## Local Admin (own neighborhood) or Main Admin
| Method | Path | Body |
|---|---|---|
| GET | `/neighborhoods/:id/admin/memberships?status=&page=` | |
| PATCH | `/neighborhoods/:id/admin/memberships/:membershipId` | `action`: approve, reject, suspend, restore. `rejectionReason` optional |

Nobody can review their own membership. Only the Main Admin can change a Local Admin's membership.

## Main Admin
| Method | Path | Body |
|---|---|---|
| GET | `/admin/neighborhoods?search=&status=&ward=&page=` | Includes inactive and address |
| POST | `/admin/neighborhoods` | `name`, `ward`, `description` (min 10) required; `slug`, `city`, `area` (Area id), `address`, `coverImage` (https) optional |
| PUT | `/admin/neighborhoods/:id` | Same fields, all optional |
| PATCH | `/admin/neighborhoods/:id/status` | `status`: active, inactive |
| PATCH | `/admin/neighborhoods/:id/local-admins` | `userId`, `action`: assign, remove. Needs approved membership |

## Data notes
- `Area` is the existing location record; a neighborhood may optionally point to one.
- Verification details are stored on the membership record (no separate model, no document upload).