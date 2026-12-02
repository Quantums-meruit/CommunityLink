# API documentation

Base URL: `/api/v1`. Responses use `{ success, data }` on success and
`{ success: false, message }` on failure. Collection endpoints accept `page`
and `limit` where applicable. Authentication endpoints: POST `/auth/register`,
POST `/auth/login`, POST `/auth/logout`, GET `/auth/me`. The protected
`GET /admin/dashboard` endpoint also returns daily new-user, community and post
