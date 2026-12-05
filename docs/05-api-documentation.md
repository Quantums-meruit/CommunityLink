# API documentation

Base URL: `/api/v1`. Responses use `{ success, data }` on success and `{ success: false, message }` on failure. Collection endpoints accept `page` and `limit` where applicable. Authentication endpoints: POST `/auth/register`, POST `/auth/login`, POST `/auth/logout`, GET `/auth/me`. See the project specification for the full endpoint and permission contract.
 feature/notifications
## Notifications

All notification endpoints require authentication. Users can only retrieve or update their own notifications.

- GET `/notifications` returns the authenticated user's 50 most recent notifications, newest first. Each notification includes its `type`, `message`, optional `resourceType` and `resourceId`, `isRead` status, and timestamps.
- PATCH `/notifications/:id/read` marks one of the authenticated user's notifications as read. Returns `{ notification }`, or a 404 response if the notification does not exist or belongs to another user.
- PATCH `/notifications/read-all` marks all unread notifications belonging to the authenticated user as read.

## Business directory

- `GET /businesses` is public and returns approved listings only. Optional `search` matches names and descriptions; optional `category` matches a category without case sensitivity.
- `GET /businesses/:id` is public and returns approved listings only.
- `POST /businesses` requires authentication. Name, description and category are required; optional contact details are validated. New submissions always enter `pending` review.
- `GET /admin/businesses` requires an administrator and returns pending submissions.
- `PATCH /businesses/:id/status` requires an administrator. Supported statuses are `pending`, `approved`, `rejected` and `suspended`. Only approved listings appear in public directory endpoints. main
