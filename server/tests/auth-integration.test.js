import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";

process.env.JWT_SECRET = "communitylink-test-secret-keep-this-private";

test("registration, login and session restoration keep passwords private", async () => {
  const originalExists = User.exists;
  const originalCreate = User.create;
  const originalFindOne = User.findOne;
  const originalFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const password = "safe-test-password";
  let createdUser;
  let passwordHash;

  User.exists = async () => null;
  User.create = async (values) => {
    createdUser = values;
    return {
      _id: userId,
      id: userId.toString(),
      name: values.name,
      email: values.email,
      globalRole: "user",
    };
  };
  User.findOne = () => ({
    select: async () => ({
      _id: userId,
      id: userId.toString(),
      name: "Test Member",
      email: "member@example.test",
      globalRole: "user",
      isActive: true,
      password: passwordHash,
    }),
  });
  User.findById = () => ({
    select: async () => ({
      _id: userId,
      id: userId.toString(),
      name: "Test Member",
      email: "member@example.test",
      globalRole: "user",
      isActive: true,
    }),
  });

  const server = app.listen(0);
  try {
    const address = server.address();
    const registerResponse = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/register`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Test Member",
          email: " MEMBER@example.test ",
          password,
        }),
      }
    );

    assert.equal(registerResponse.status, 201);
    const registerBody = await registerResponse.json();
    assert.equal(registerBody.data.user.email, "member@example.test");
    assert.equal(registerBody.data.user.password, undefined);
    assert.ok(createdUser);
    assert.notEqual(createdUser.password, password);
    assert.equal(await bcrypt.compare(password, createdUser.password), true);

    passwordHash = createdUser.password;
    const loginResponse = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/login`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "member@example.test",
          password,
        }),
      }
    );

    assert.equal(loginResponse.status, 200);
    assert.equal((await loginResponse.json()).data.user.password, undefined);
    const cookie = (loginResponse.headers.get("set-cookie") || "").split(";")[0];
    assert.match(loginResponse.headers.get("set-cookie") || "", /HttpOnly/i);

    const sessionResponse = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/me`,
      { headers: { cookie } }
    );
    assert.equal(sessionResponse.status, 200);
    const sessionBody = await sessionResponse.json();
    assert.equal(sessionBody.data.user.id, userId.toString());
    assert.equal(sessionBody.data.user.password, undefined);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    User.exists = originalExists;
    User.create = originalCreate;
    User.findOne = originalFindOne;
    User.findById = originalFindById;
  }
});

test("invalid JSON receives a client error without exposing the submitted body", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/login`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: '{"password":"private-test-value"',
      }
    );

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      success: false,
      message: "Request body contains invalid JSON.",
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("mutation endpoints reject non-object JSON bodies", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/auth/login`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "[]",
      }
    );

    assert.equal(response.status, 400);
    assert.match((await response.json()).message, /JSON object/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("readiness endpoint remains unavailable until MongoDB is connected", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/ready`
    );

    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
      success: false,
      status: "database unavailable",
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
