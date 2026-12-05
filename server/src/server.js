import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;
let server;

function validateEnvironment() {
  const secret = process.env.JWT_SECRET;

  if (
    !secret ||
    secret.length < 32 ||
    /(change|replace|example|placeholder)/i.test(secret)
  ) {
    throw new Error(
      "Set JWT_SECRET to a private random value of at least 32 characters."
    );
  }

  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL) {
    throw new Error("CLIENT_URL is required in production.");
  }
}

async function start() {
  try {
    validateEnvironment();
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(`CommunityLink API listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received; shutting down CommunityLink API.`);

  if (!server) {
    await mongoose.disconnect();
    process.exit(0);
  }

  server.close(async (error) => {
    if (error) {
      console.error("HTTP server shutdown failed:", error.message);
      process.exit(1);
    }

    await mongoose.disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

start();
