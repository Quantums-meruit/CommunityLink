import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";
import { buildProfileUpdate } from "../src/utils/profileUpdate.js";

process.env.JWT_SECRET = "communitylink-profile-route-test-secret-32-chars";

const validUser = {
  name: "Evans Wairimu",
  email: "evans@example.com",
  password: "valid-password",
};

test("profile update requires a JSON object", () => {
  for (const body of [null, undefined, "name", 42, []]) {
    assert.equal(buildProfileUpdate(body).ok, false);
  }
});

test("profile update rejects empty and unknown-only payloads", () => {
  assert.equal(buildProfileUpdate({}).ok, false);
  assert.equal(buildProfileUpdate({ avatar: "https://example.com/a.png" }).ok, false);
  assert.equal(buildProfileUpdate({ globalRole: "admin" }).ok, false);
});

test("profile update trims valid names and keeps allowed partial fields", () => {
  assert.deepEqual(buildProfileUpdate({ name: "  Evans Wairimu  " }), {
    ok: true,
    update: { name: "Evans Wairimu" },
  });
  assert.deepEqual(buildProfileUpdate({ bio: "About me", location: "Nairobi" }), {
    ok: true,
    update: { bio: "About me", location: "Nairobi" },
  });
});

test("profile update ignores protected fields when an editable field is present", () => {
  assert.deepEqual(buildProfileUpdate({ name: "Evans", globalRole: "admin", avatar: "x" }), {
    ok: true,
    update: { name: "Evans" },
  });
});

test("profile update rejects invalid names", () => {
  for (const name of ["", "   ", 12, null, "a".repeat(81)]) {
    assert.equal(buildProfileUpdate({ name }).ok, false);
  }
});

test("profile update rejects invalid bios and locations", () => {
  assert.equal(buildProfileUpdate({ bio: 12 }).ok, false);
  assert.equal(buildProfileUpdate({ bio: "a".repeat(501) }).ok, false);
  assert.equal(buildProfileUpdate({ location: null }).ok, false);
});

test("User schema accepts valid profile values", async () => {
  const user = new User({ ...validUser, bio: "A short introduction.", location: "Nairobi" });
  await assert.doesNotReject(user.validate());
});

test("User schema rejects names longer than 80 characters", async () => {
  const user = new User({ ...validUser, name: "a".repeat(81) });
  await assert.rejects(user.validate(), { name: "ValidationError" });
});

test("profile update route rejects malformed, empty and invalid payloads", async () => {
  const originalFindById = User.findById;
  const originalFindByIdAndUpdate = User.findByIdAndUpdate;
  let updateCalls = 0;
  const userId = "507f1f77bcf86cd799439011";
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const server = app.listen(0);

  User.findById = () => ({
    select: async () => ({
      id: userId,
      isActive: true,
    }),
  });
  User.findByIdAndUpdate = () => {
    updateCalls += 1;
    throw new Error("Invalid profile data reached the database update.");
  };

  try {
    const address = server.address();
    const url = `http://127.0.0.1:${address.port}/api/v1/users/me`;
    const cases = [
      { name: "missing body", init: { method: "PATCH" } },
      {
        name: "malformed JSON",
        init: {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: "{",
        },
      },
      { name: "null body", body: null },
      { name: "string body", body: "not an object" },
      { name: "array body", body: [] },
      { name: "empty update", body: {} },
      {
        name: "unknown fields only",
        body: { avatar: "https://example.com/avatar.png" },
      },
      { name: "non-string name", body: { name: 7 } },
      { name: "blank name", body: { name: "  " } },
      { name: "overlong name", body: { name: "n".repeat(81) } },
      { name: "non-string bio", body: { bio: false } },
      { name: "overlong bio", body: { bio: "b".repeat(501) } },
      { name: "non-string location", body: { location: 42 } },
    ];

    for (const { name, body, init = {} } of cases) {
      const request = {
        ...init,
        method: "PATCH",
        headers: {
          ...(init.headers ||
            (body === undefined ? {} : { "content-type": "application/json" })),
          cookie: `communitylink_token=${token}`,
        },
        ...(body === undefined || init.body !== undefined
          ? {}
          : { body: JSON.stringify(body) }),
      };
      const response = await fetch(url, request);
      const result = await response.json();

      assert.equal(response.status, 400, `${name} should return 400`);
      assert.equal(result.success, false, `${name} should return a failure response`);
      assert.equal(typeof result.message, "string", `${name} should explain the failure`);
    }

    assert.equal(updateCalls, 0, "invalid requests must not attempt a database update");
  } finally {
    User.findById = originalFindById;
    User.findByIdAndUpdate = originalFindByIdAndUpdate;
    server.close();
  }
});

test("profile update route saves valid partial updates and returns the user response", async () => {
  const originalFindById = User.findById;
  const originalFindByIdAndUpdate = User.findByIdAndUpdate;
  const userId = "507f1f77bcf86cd799439012";
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET);
  const updateCalls = [];
  let selectedFields;
  const server = app.listen(0);

  User.findById = () => ({
    select: async () => ({
      id: userId,
      isActive: true,
    }),
  });
  User.findByIdAndUpdate = (id, update, options) => {
    updateCalls.push({ id, update, options });
    return {
      select: async (fields) => {
        selectedFields = fields;
        return {
          id,
          name: update.name,
          email: "evans@example.com",
          globalRole: "user",
          bio: update.bio,
          location: "Nairobi",
        };
      },
    };
  };

  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/users/me`,
      {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie: `communitylink_token=${token}`,
        },
        body: JSON.stringify({ name: "  Updated Name  ", bio: "Updated bio" }),
      }
    );
    const result = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(updateCalls, [
      {
        id: userId,
        update: { name: "Updated Name", bio: "Updated bio" },
        options: { new: true, runValidators: true },
      },
    ]);
    assert.equal(selectedFields, "-password");
    assert.deepEqual(result, {
      success: true,
      data: {
        user: {
          id: userId,
          name: "Updated Name",
          email: "evans@example.com",
          globalRole: "user",
          bio: "Updated bio",
          location: "Nairobi",
        },
      },
    });
  } finally {
    User.findById = originalFindById;
    User.findByIdAndUpdate = originalFindByIdAndUpdate;
    server.close();
  }
});

test("User schema rejects bios longer than 500 characters", async () => {
  const user = new User({ ...validUser, bio: "a".repeat(501) });
  await assert.rejects(user.validate(), { name: "ValidationError" });
});
