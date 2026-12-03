# API documentation

The API base URL is `/api/v1`. Successful responses use `{ success, data }`;
errors use `{ success: false, message }`. List endpoints accept `page` and
`limit` where applicable.

## Authentication

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`

Authentication uses an HTTP-only cookie. Administrator endpoints require a
signed-in account with the global `admin` role; the API checks this role on the
server for every request.

## Administration

| Method and path | Purpose |
|---|---|
| `GET /admin/dashboard` | Return platform counts and daily new-user, community and post totals for the last seven UTC days. |
| `GET /admin/reports?status=open&page=1&limit=10` | List reports for review. The `status` filter is optional. Each report includes the reporter's name and email. |
| `PATCH /admin/reports/:id` | Set a report to `reviewing`, `resolved` or `dismissed`. Send `status` and an optional `resolution` note. |
| `GET /admin/users?page=1&limit=10` | List accounts for administrator review. |
| `PATCH /admin/users/:id/status` | Activate or suspend an account with `{ "isActive": true }` or `{ "isActive": false }`. An administrator cannot suspend their own account. |
| `GET /admin/communities?page=1&limit=10` | List communities, including suspended communities, for platform review. |
| `PATCH /admin/communities/:id/status` | Set a community to `active` or `suspended`. |
| `GET /admin/businesses?page=1&limit=10` | List business submissions waiting for review. |
| `PATCH /admin/content/:type/:id/status` | Change the status of a post, comment, business, opportunity or community. |

Resolving a report automatically changes the status of a reported post or
comment to `hidden`, a business to `suspended`, or an opportunity to `removed`.
A report about a community suspends the community when resolved. Administrators
can restore a community using its status endpoint. A report about a user is
review-only; resolving it does not suspend that account. Use the separate
account-status endpoint if an account action is needed.

Authenticated members can report communities, channels, posts and comments through
`POST /reports` with `targetType`, `targetId`, `reason`, and optional `details`.
Community owners and moderators can manage member roles and remove posts or
comments using the community, post, and comment endpoints; platform admin
authorization remains enforced server-side.

Community owners and moderators can archive communities and manage channels.
Channels use moderated posts and comments and do not provide real-time chat.

| Method and path | Purpose |
|---|---|
| `GET /communities/:id/channels` | List active channels in a visible community. |
| `POST /communities/:id/channels` | Create a channel with `{ "name", "description" }`; requires community manager access. |
| `GET /channels/:id` | View a channel and its community. |
| `DELETE /channels/:id` | Archive a channel; requires community manager access. |
| `GET /channels/:id/posts` | List published channel posts. |
| `POST /channels/:id/posts` | Publish a post; requires active community membership. |

Community owners or administrators can archive communities with
`DELETE /communities/:id`. Event creators, community managers, or administrators
can cancel events with `DELETE /events/:id`. These actions change status rather
than permanently deleting records.

The public `/community-guidelines` page explains the product's current manual
reporting and moderation approach. It is not a legal Terms of Service or
Privacy Policy; qualified counsel should review those documents before launch.

## Other resources

Core API resources also include profiles, communities and memberships, posts
and comments, events and registrations, businesses, opportunities and
applications, reports, and notifications. Use the project specification for
their full request and permission details.
