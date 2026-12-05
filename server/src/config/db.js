import mongoose from "mongoose";

/**
 * Connect to MongoDB before the HTTP server begins accepting requests.
 * MONGODB_URI is the preferred variable; MONGO_URI remains supported for
 * compatibility with existing deployment environments.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!uri || uri === "mongodb_connection_string") {
    throw new Error("Set MONGODB_URI to a valid MongoDB connection string.");
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected.");
  });

  mongoose.connection.on("error", (error) => {
    console.error("MongoDB error:", error.message);
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log("MongoDB connected.");
}

/** True only when Mongoose reports an established database connection. */
export const isDbReady = () => mongoose.connection.readyState === 1;
