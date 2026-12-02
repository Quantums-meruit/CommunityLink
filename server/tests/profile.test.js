import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/User.js";

const validUser = {
  name: "Evans Wairimu",
  email: "evans@example.com",
  password: "valid-password",
};

test("user profile accepts valid name and bio values", async () => {
  const user = new User({
    ...validUser,
    bio: "A short introduction.",
    location: "Nairobi",
  });

  await assert.doesNotReject(user.validate());
});

test("user profile rejects names longer than 80 characters", async () => {
  const user = new User({ ...validUser, name: "a".repeat(81) });

  await assert.rejects(user.validate(), { name: "ValidationError" });
});

test("user profile rejects bios longer than 500 characters", async () => {
  const user = new User({ ...validUser, bio: "a".repeat(501) });

  await assert.rejects(user.validate(), { name: "ValidationError" });
});
