import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Event from "../src/models/Event.js";
import EventRegistration from "../src/models/EventRegistration.js";

const validObjectId = () => new mongoose.Types.ObjectId();

test("event model requires core fields and enforces endsAt > startsAt", async () => {
  const missingDoc = new Event({});
  const missingErr = missingDoc.validateSync();
  assert.ok(missingErr);
  for (const field of ["community", "createdBy", "title", "description", "startsAt", "endsAt"]) {
    assert.ok(missingErr.errors[field], `Expected error for ${field}`);
  }

  const start = new Date("2027-01-10T10:00:00.000Z");
  const badEndDoc = new Event({
    community: validObjectId(),
    createdBy: validObjectId(),
    title: "Community Meetup",
    description: "Monthly sync",
    startsAt: start,
    endsAt: start,
    capacity: 0,
  });
  await assert.rejects(() => badEndDoc.validate(), (err) => {
    assert.ok(err.errors.endsAt);
    assert.ok(err.errors.capacity);
    return true;
  });
});

test("event registration defaults status and enforces unique event-user index", () => {
  const reg = new EventRegistration({
    event: validObjectId(),
    user: validObjectId(),
  });
  assert.equal(reg.status, "registered");

  const indexes = EventRegistration.schema.indexes();
  assert.ok(
    indexes.some(
      ([fields, options]) =>
        fields.event === 1 && fields.user === 1 && options.unique === true
    )
  );
});
