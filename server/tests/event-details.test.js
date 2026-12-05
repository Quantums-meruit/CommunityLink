import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../src/app.js";
import Event from "../src/models/Event.js";
import EventRegistration from "../src/models/EventRegistration.js";
import User from "../src/models/User.js";

process.env.JWT_SECRET = "communitylink-test-secret-keep-this-private";

test("event detail returns only the authenticated user's registration", async () => {
  const originalEventFindById = Event.findById;
  const originalRegistrationFindOne = EventRegistration.findOne;
  const originalUserFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();
  const registrationId = new mongoose.Types.ObjectId();
  const user = {
    _id: userId,
    id: userId.toString(),
    name: "Test Member",
    email: "member@example.test",
    globalRole: "user",
    isActive: true,
  };
  const event = {
    _id: eventId,
    id: eventId.toString(),
    title: "Test event",
    status: "upcoming",
    startsAt: new Date(Date.now() + 60_000),
    community: {
      id: new mongoose.Types.ObjectId().toString(),
      visibility: "public",
    },
    createdBy: userId,
  };
  let registrationFilter;

  Event.findById = () => ({
    populate() {
      return this;
    },
    then(resolve, reject) {
      return Promise.resolve(event).then(resolve, reject);
    },
  });
  EventRegistration.findOne = async (filter) => {
    registrationFilter = filter;
    return {
      _id: registrationId,
      status: "registered",
    };
  };
  User.findById = () => ({
    select: async () => user,
  });

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/events/${eventId}`,
      {
        headers: {
          cookie: `communitylink_token=${token}`,
        },
      }
    );

    assert.equal(response.status, 200);
    assert.deepEqual(registrationFilter, {
      event: eventId.toString(),
      user: user.id,
    });
    const body = await response.json();
    assert.equal(body.data.registration._id, registrationId.toString());
    assert.equal(body.data.registration.status, "registered");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Event.findById = originalEventFindById;
    EventRegistration.findOne = originalRegistrationFindOne;
    User.findById = originalUserFindById;
  }
});
