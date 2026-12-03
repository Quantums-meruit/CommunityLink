import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/User.js";
import { buildProfileUpdate } from "../src/utils/profileUpdate.js";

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

test("User schema rejects bios longer than 500 characters", async () => {
  const user = new User({ ...validUser, bio: "a".repeat(501) });
  await assert.rejects(user.validate(), { name: "ValidationError" });
});
