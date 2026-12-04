# API documentation

Base URL: `/api/v1`. Responses use `{ success, data }` on success and `{ success: false, message }` on failure. Collection endpoints accept `page` and `limit` where applicable. Authentication endpoints: POST `/auth/register`, POST `/auth/login`, POST `/auth/logout`, GET `/auth/me`. See the project specification for the full endpoint and permission contract.

## Notifications

All notification endpoints require authentication. Users can only retrieve or update their own notifications.

- GET `/notifications` returns the authenticated user's 50 most recent notifications, newest first. Each notification includes its `type`, `message`, optional `resourceType` and `resourceId`, `isRead` status, and timestamps.
- PATCH `/notifications/:id/read` marks one of the authenticated user's notifications as read. Returns `{ notification }`, or a 404 response if the notification does not exist or belongs to another user.
- PATCH `/notifications/read-all` marks all unread notifications belonging to the authenticated user as read.
