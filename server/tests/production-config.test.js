import assert from "node:assert/strict";
import test from "node:test";

process.env.NODE_ENV = "production";
process.env.CLIENT_URL = "https://communitylink.example";

const { default: app } = await import("../src/app.js");

test("production config trusts Render's single proxy and uses secure cookies", async () => {
  assert.equal(app.get("trust proxy"), 1);

  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/logout`,
      {
        method: "POST",
        headers: {
          origin: process.env.CLIENT_URL,
        },
      }
    );

    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      process.env.CLIENT_URL
    );
    assert.equal(response.headers.get("access-control-allow-credentials"), "true");

    const cookie = response.headers.get("set-cookie") || "";
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Secure/i);
    assert.match(cookie, /SameSite=None/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("production config rejects origins outside the exact allowlist", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/logout`,
      {
        method: "POST",
        headers: {
          origin: "https://attacker.example",
        },
      }
    );

    assert.equal(response.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
