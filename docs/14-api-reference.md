# CommunityLink API reference

## Base URLs

- Local development: `http://localhost:5000/api/v1`
- Production: the Render API origin followed by `/api/v1`
- Compatibility: the server also mounts the same routes under `/api`.

Health endpoints are outside the versioned route tree:

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Confirms that the HTTP API process is alive. |
| GET | `/api/ready` | Returns ready only while MongoDB is connected; otherwise returns 503. |

## Response format

Successful API responses use the envelope:

```json
{
  "success": true,
  "data": {}
}
```

Errors use `success: false` and a human-readable `message`. List endpoints return an `items` array and pagination metadata:

```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 0,
      "pages": 0
    }
  }
}
```

List endpoints accept `page` and `limit`; the server clamps page to at least 1 and limit to 1–50.

## Authentication

Authentication uses a JWT stored in an HTTP-only cookie named `communitylink_token` by default. The browser client must send credentialed requests. Do not read or store the token in frontend JavaScript or local storage.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register and create a session. |
| POST | `/auth/login` | Public | Authenticate and create a session. |
| POST | `/auth/logout` | Public | Clear the session cookie. |
| GET | `/auth/me` | Optional | Return the current user or `null`. |
| GET | `/users/me` | Authenticated | Read the current profile. |
| PATCH | `/users/me` | Authenticated | Update editable profile fields. |
| POST | `/users/me/avatar` | Authenticated | Upload a profile image as multipart form data using the `avatar` field. |

## Communities and membership

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/communities` | Public/optional | Browse visible communities. |
| POST | `/communities` | Authenticated | Create a community; creator becomes owner. |
| GET | `/communities/:id` | Public/optional | Read a community and the current user's membership, if any. |
| PATCH | `/communities/:id` | Owner/admin | Update community details. |
| DELETE | `/communities/:id` | Owner/admin | Archive a community. |
| POST | `/communities/:id/join` | Authenticated | Join a public community or request private access. |
| POST | `/communities/:id/leave` | Active member | Leave a community; owners must transfer ownership first. |
| GET | `/communities/:id/members` | Member/admin | List community members. |
| PATCH | `/communities/:id/members/:userId` | Community manager | Update a member's role or status, subject to owner protections. |

## Posts, comments and likes

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/communities/:id/posts` | Public/optional | Get a paginated community feed, including comments for that page of posts. |
| POST | `/communities/:id/posts` | Active member/admin | Publish a post. |
| GET | `/posts/:id` | Public/optional | Read a published post, subject to private-community visibility. |
| PATCH | `/posts/:id` | Author/community manager/admin | Edit a post. |
| DELETE | `/posts/:id` | Author/community manager/admin | Remove a post. |
| GET | `/posts/:id/comments` | Public/optional | Get published comments for a post. |
| POST | `/posts/:id/comments` | Authenticated | Add a comment; private-community membership is enforced. |
| PATCH | `/comments/:id` | Author/community manager/admin | Edit a comment. |
| DELETE | `/comments/:id` | Author/community manager/admin | Remove a comment. |
| POST | `/posts/:id/like` | Authenticated | Like a published post. Repeated requests do not create duplicate likes. |
| DELETE | `/posts/:id/like` | Authenticated | Remove the current user's like. Repeated requests are safe. |

The like endpoints return `data.liked` and `data.likeCount`. Likes are stored as user references on the post, so they persist across sessions. For private communities, like access requires active membership or global administrator access.

The community feed loads comments for all posts on the current page in one database query. The frontend uses those embedded comments and appends the newly created comment returned by the API, avoiding a separate comments request for each post.

## Other resources

The following route groups are also available:

- Events and registrations: `/events`, `/communities/:id/events`, `/events/:id/register`, and related detail/registration routes.
- Businesses: `/businesses` and administrator business status review.
- Opportunities and applications: `/opportunities`, `/opportunities/:id/applications`, and `/applications/me`.
- Reports: `/reports`, `/posts/:id/reports`, and `/comments/:id/reports`.
- Notifications: `/notifications`, `/notifications/:id/read`, and `/notifications/read-all`.
- Administration: `/admin/dashboard`, `/admin/users`, `/admin/reports`, and `/admin/content/:type/:id/status`.

All write operations enforce authentication and resource-level permissions in the API. Hiding a frontend control is not an authorization boundary.

## CORS, cookies and CSRF origin checks

For production deployments:

1. Set Render's `CLIENT_URL` to the exact Vercel origin, including scheme and hostname but no path or trailing slash.
2. Set `COOKIE_SAME_SITE=none` when the frontend and API are on different sites. Production cookies are marked `Secure`.
3. Keep credentialed CORS and the state-changing request origin allowlist aligned. Multiple allowed origins may be comma-separated.
4. Set `VITE_API_URL` in Vercel to the Render API base ending in `/api/v1`.
5. Never put `MONGODB_URI`, `JWT_SECRET`, or Cloudinary secrets in frontend variables.

See [the deployment guide](./13-deployment-guide.md) for environment setup and post-deployment verification.
