# CommunityLink deployment guide

## Application configuration

The frontend reads `VITE_API_URL`. It defaults to `/api/v1`, which the local
Vite development server proxies to `http://localhost:5000`. In Vercel, set it
to the Render API origin including `/api/v1`, for example
`https://your-render-service.onrender.com/api/v1`.

Authentication uses an HTTP-only cookie and cross-origin requests with
credentials. In Render, set `CLIENT_URL` to the exact Vercel production origin
(scheme and hostname, no path or trailing slash). Multiple origins can be
comma-separated if preview deployments must also be allowed. The same
allowlist is used by CORS and the API's CSRF origin check.

The API uses MongoDB through `MONGODB_URI` (or the legacy `MONGO_URI`
environment variable). Profile image upload uses Cloudinary when all three
Cloudinary credentials are configured; without them, image upload is
unavailable.

## Render backend

The root `render.yaml` configures a Node Web Service:

- Root Directory: repository root (`.`), so npm uses the workspace lockfile.
- Build Command: `npm ci`
- Start Command: `npm start` (the root script starts the server workspace).
- Health Check Path: `/api/health`

Set or confirm these environment variables in Render:

- `NODE_ENV=production`
- `MONGODB_URI`: the Atlas connection string; do not expose it to Vercel.
- `JWT_SECRET`: generate a private random value of at least 32 characters.
- `CLIENT_URL`: the exact Vercel origin.
- `COOKIE_SAME_SITE=none`: required for the Vercel-to-Render cross-site
  authentication cookie. The cookie is also marked secure in production.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET`: optional unless profile image uploads are needed.

Render supplies `PORT`. Do not hard-code it in the dashboard. The server
refuses to start in production without `CLIENT_URL` and a valid `JWT_SECRET`.
In production it trusts the single reverse proxy in front of the Render web
service so request IP-based rate limits use the originating client address.

## Vercel frontend

1. Import the repository in Vercel and set Root Directory to `client`.
2. Select Vite as the framework. Use Install Command
   `cd .. && npm ci --workspace=client`, Build Command `npm run build`, and
   Output Directory `dist`. The install runs against the root workspace lockfile
   while the build runs from Vercel's `client` project root.
3. Set the Production environment variable
   `VITE_API_URL=https://your-render-service.onrender.com/api/v1`.
4. Redeploy after changing environment variables. `client/vercel.json` sends
   client-side routes to the Vite entry page, and the Vite base path is `/`.

`VITE_API_URL` is public client configuration, not a secret. Do not put database
credentials, Cloudinary secrets, or `JWT_SECRET` in Vercel.

## MongoDB Atlas

1. Create a database user with a strong unique password and only the database
   permissions the application needs.
2. In Atlas Network Access, allow Render's outbound IP addresses when
   available. If the Render plan uses changing addresses, prefer a static
   outbound IP option. `0.0.0.0/0` is a broader fallback and should only be
   used with strong credentials and least-privilege database access.
3. Put the Atlas connection string in Render's `MONGODB_URI`. Replace its
   placeholders and percent-encode special characters in the username or
   password. Never commit or expose the completed URI.

## Local environment files

- Copy `server/.env.example` to `server/.env` for local backend development.
- Copy `client/.env.example` to `client/.env` for local frontend development.
- `.env` files are ignored by Git. Keep production secrets in Render.

## Verification after deployment

Request `https://your-render-service.onrender.com/api/health` and expect a
successful JSON response. Then open the Vercel URL, reload a nested client
route, and exercise registration/login plus authenticated API operations.
Confirm browser API requests use the Render `/api/v1` URL and that the
production Vercel origin passes CORS and CSRF checks. No live deployment has
been created as part of this recovery.
