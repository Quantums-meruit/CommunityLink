import test from "node:test";
import assert from "node:assert/strict";
import Business from "../src/models/Business.js";

const validBusiness = {
  name: "Community Cafe",
  description: "A neighborhood cafe.",
  category: "Food",
  createdBy: "507f1f77bcf86cd799439011",
};

test("business listings require non-empty core fields and a creator", () => {
  const error = new Business({
    name: "  ",
    description: " ",
    category: "",
  }).validateSync();

  assert.ok(error.errors.name);
  assert.ok(error.errors.description);
  assert.ok(error.errors.category);
  assert.ok(error.errors.createdBy);
});

test("business listings are pending by default and trim user-facing fields", () => {
  const business = new Business({
    ...validBusiness,
    name: " Community Cafe ",
    category: " Food ",
  });

  assert.equal(business.status, "pending");
  assert.equal(business.name, "Community Cafe");
  assert.equal(business.category, "Food");
  assert.equal(business.validateSync(), undefined);
});

test("business listing contact details must be valid", () => {
  const business = new Business({
    ...validBusiness,
    contactEmail: "not-an-email",
    website: "javascript:alert(1)",
  });
  const error = business.validateSync();

  assert.ok(error.errors.contactEmail);
  assert.ok(error.errors.website);
});

test("business listings only accept supported review statuses", () => {
  const business = new Business({
    ...validBusiness,
    status: "published",
  });

  assert.ok(business.validateSync().errors.status);
});
