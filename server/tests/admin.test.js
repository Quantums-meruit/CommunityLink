import test from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";

test("admin dashboard requires an authenticated administrator", async () => {
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/admin/dashboard`
    );

    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});

test("community safety administration requires an authenticated administrator", async () => {
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/admin/communities`
    );

    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});

test("community content reports require a signed-in member", async () => {
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/reports`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "community",
          targetId: "507f1f77bcf86cd799439011",
          reason: "Adult or explicit content",
        }),
      }
    );

    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.success, false);
  } finally {
    server.close();
  }
});
