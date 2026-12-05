# CommunityLink — Recovery and Verification Report

## Recovery branch

This report describes the isolated branch `recovery/communitylink-quality-fixes`. The `main` branch has not been modified by this recovery work. Changes are kept separate so they can be reviewed before merge or deployment.

## Corrections made in this branch

### Community feed and interactions

- Aligned the post composer with the backend's active-membership rule. A signed-in user is prompted to join first; the composer is shown to active members and global administrators.
- Added persistent post likes using user references on the Post model.
- Added authenticated `POST /posts/:id/like` and `DELETE /posts/:id/like` endpoints. MongoDB `$addToSet` and `$pull` make repeated like/unlike requests safe.
- Added frontend like/unlike controls with an accessible pressed state and an updated like count.
- Changed community feed loading to fetch comments for the current page of posts in one database query instead of issuing one comments request per post.
- The comment creation endpoint now returns the populated author, allowing the frontend to append the new comment without refetching the entire comment list.
- Added compound indexes for community post feeds and batched post-comment retrieval.

### Accessibility and maintainability

- Added visible keyboard focus styles, disabled-button feedback and reduced-motion support.
- Added accessible labels to post and comment inputs and live status announcements for interaction messages.
- Updated shared loading feedback to announce loading states to assistive technology.
- Reformatted the server startup, database connection and request-origin middleware into readable, documented modules.
- Added a dedicated API reference covering response envelopes, authentication, membership, posts/comments/likes, health checks, CORS and deployment configuration.

### CORS and deployment configuration

- The API's CORS allowlist and state-changing request origin check both use the comma-separated `CLIENT_URL` setting.
- Health and readiness endpoints remain available at `/api/health` and `/api/ready`.
- The frontend API base remains configurable through `VITE_API_URL`; production should point to the Render API origin ending in `/api/v1`.
- The repository's root `package-lock.json` is present and matches the npm workspace layout. Use `npm ci` from the repository root for reproducible installation.

## Automated verification

GitHub Actions workflow `.github/workflows/ci.yml` runs:

1. `npm ci`
2. `npm test` (backend test suite)
3. `npm run build` (frontend production build)

The workflow completed successfully for the code changes at commit `02a3c6bddc5eab5098ca2b99703c099b60ec5c1d`. The documentation-only API reference commit was added afterward. This is automated build/test evidence; it is not a live production integration test.

New backend tests cover:
- Persistent like and unlike behavior, including the MongoDB update operators and returned like count.
- Batched comment retrieval for a community feed.

## Verification boundaries and remaining work

- No live Render, Vercel or MongoDB Atlas deployment was changed or tested as part of this branch.
- Production cookie behavior, CORS origin configuration, Atlas connectivity and real-user post/comment/like workflows still require verification against the deployed domains.
- Accessibility improvements here are targeted fixes, not a claim of a complete WCAG audit.
- The API route definitions remain consolidated in `server/src/routes/index.js`. The repository's controller/service module structure should be reconciled with the team's module ownership before a larger modular refactor; avoid moving route logic without confirming integration contracts and team ownership.
- The project proposal and technical blueprint describe broader intended scope. The deployed implementation should be described based on verified features, not by treating every proposal item as already delivered.

## Deployment environment checklist

### Render API

- `NODE_ENV=production`
- `MONGODB_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: private random secret of at least 32 characters
- `CLIENT_URL`: exact Vercel production origin, without path or trailing slash
- `COOKIE_SAME_SITE=none` for cross-site Vercel-to-Render cookie authentication
- Optional Cloudinary credentials for profile image uploads

### Vercel frontend

- Root directory: `client`
- `VITE_API_URL`: Render API origin ending in `/api/v1`
- Redeploy after changing environment variables

Never commit real secrets or place backend credentials in `VITE_*` variables. See [the deployment guide](./docs/13-deployment-guide.md) and [the API reference](./docs/14-api-reference.md).
