
import cors from "cors";

const clientUrl =
  process.env.CLIENT_URL ||
  (process.env.NODE_ENV === "production" ? undefined : "http://localhost:5173");

if (!clientUrl) {
  throw new Error("CLIENT_URL is required in production.");
}

const allowedOrigins = clientUrl
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow requests without an Origin header (e.g. server-to-server tools).
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS."));
  },

  credentials: true,

  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "X-CSRF-Token"],

  optionsSuccessStatus: 204,
});

export default corsMiddleware;
