import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../src/app.js";
import Community from "../src/models/Community.js";
import Membership from "../src/models/Membership.js";
import Opportunity from "../src/models/Opportunity.js";
import User from "../src/models/User.js";

process.env.JWT_SECRET = "communitylink-test-secret-keep-this-private";

test("community listing includes private communities for active members", async () => {
  const originalFind = Community.find;
  const originalCountDocuments = Community.countDocuments;
  const originalDistinct = Membership.distinct;
  const originalFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const communityId = new mongoose.Types.ObjectId();
  const user = {
    _id: userId,
    id: userId.toString(),
    name: "Test Member",
    email: "member@example.test",
    globalRole: "user",
    isActive: true,
  };
  let communityFilter;
  let membershipFilter;

  Community.find = (filter) => {
    communityFilter = filter;
    return {
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      populate() {
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve([]).then(resolve, reject);
      },
    };
  };
  Community.countDocuments = async () => 0;
  Membership.distinct = async (field, filter) => {
    assert.equal(field, "community");
    membershipFilter = filter;
    return [communityId];
  };
  User.findById = () => ({
    select: async () => user,
  });

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/communities?search=test`,
      {
        headers: {
          cookie: `communitylink_token=${token}`,
        },
      }
    );

    assert.equal(response.status, 200);
    assert.deepEqual(membershipFilter, {
      user: user.id,
      status: "active",
    });
    const visibilityFilter = communityFilter.$and?.find((condition) =>
      condition.$or?.some((filter) => filter._id?.$in)
    );
    assert.ok(visibilityFilter);
    assert.ok(
      visibilityFilter.$or?.some((condition) =>
        condition._id?.$in?.some((id) => id.toString() === communityId.toString())
      )
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Community.find = originalFind;
    Community.countDocuments = originalCountDocuments;
    Membership.distinct = originalDistinct;
    User.findById = originalFindById;
  }
});

test("opportunity visibility is applied before pagination counts are produced", async () => {
  const originalFind = Opportunity.find;
  const originalCountDocuments = Opportunity.countDocuments;
  const originalDistinct = Membership.distinct;
  const originalFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const communityId = new mongoose.Types.ObjectId();
  const user = {
    _id: userId,
    id: userId.toString(),
    name: "Test Member",
    email: "member@example.test",
    globalRole: "user",
    isActive: true,
  };
  let opportunityFilter;
  let countFilter;

  Opportunity.find = (filter) => {
    opportunityFilter = filter;
    return {
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve([]).then(resolve, reject);
      },
    };
  };
  Opportunity.countDocuments = async (filter) => {
    countFilter = filter;
    return 1;
  };
  Membership.distinct = async () => [communityId];
  User.findById = () => ({
    select: async () => user,
  });

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/opportunities?search=test`,
      {
        headers: {
          cookie: `communitylink_token=${token}`,
        },
      }
    );

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.pagination.total, 1);
    assert.deepEqual(countFilter, opportunityFilter);
    const visibilityFilter = opportunityFilter.$and?.find((condition) =>
      condition.$or?.some((filter) => filter.community !== undefined)
    );
    assert.ok(visibilityFilter);
    assert.ok(
      visibilityFilter.$or.some((condition) =>
        condition.community?.$in?.some(
          (id) => id.toString() === communityId.toString()
        )
      )
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Opportunity.find = originalFind;
    Opportunity.countDocuments = originalCountDocuments;
    Membership.distinct = originalDistinct;
    User.findById = originalFindById;
  }
});

test("community moderators cannot suspend or demote the community owner", async () => {
  const originalFindOne = Membership.findOne;
  const originalCommunityFindById = Community.findById;
  const originalUserFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const communityId = new mongoose.Types.ObjectId();
  const moderator = {
    _id: userId,
    id: userId.toString(),
    isActive: true,
    globalRole: "user",
  };
  let saveCalled = false;
  let membershipLookup = 0;

  Membership.findOne = async () => {
    membershipLookup += 1;
    return membershipLookup === 1
      ? { role: "moderator" }
      : {
          user: ownerId,
          role: "owner",
          status: "active",
          save: async () => {
            saveCalled = true;
          },
        };
  };
  Community.findById = async () => ({ owner: ownerId });
  User.findById = () => ({
    select: async () => moderator,
  });

  const token = jwt.sign({ sub: moderator.id }, process.env.JWT_SECRET);
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/communities/${communityId}/members/${ownerId}`,
      {
        method: "PATCH",
        headers: {
          cookie: `communitylink_token=${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ status: "banned", role: "member" }),
      }
    );

    assert.equal(response.status, 403);
    assert.equal(saveCalled, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Membership.findOne = originalFindOne;
    Community.findById = originalCommunityFindById;
    User.findById = originalUserFindById;
  }
});
