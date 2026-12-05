// This origin allowlist must match the credentialed CORS configuration.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Reject cross-origin state changes unless the request comes from a configured
 * frontend. Requests without Origin are allowed for trusted server-side tools;
 * cookie-authenticated browser requests are still protected by SameSite cookies.
 */
export default function csrfOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");

  if (!origin || allowedOrigins.includes(origin)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Request origin is not allowed.",
  });
}
