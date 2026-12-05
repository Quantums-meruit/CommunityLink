import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../src/app.js";
import Post from "../src/models/Post.js";
import User from "../src/models/User.js";

process.env.JWT_SECRET = "communitylink-test-secret-keep-this-private";

async function withServer(run) {
  const server = app.listen(0);
  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("liking a post persists the user ID and returns the updated count", async () => {
  const originalFindById = Post.findById;
  const originalFindByIdAndUpdate = Post.findByIdAndUpdate;
  const originalUserFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const postId = new mongoose.Types.ObjectId();
  const communityId = new mongoose.Types.ObjectId();
  const user = {
    _id: userId,
    id: userId.toString(),
    name: "Test Member",
    email: "member@example.test",
    globalRole: "user",
    isActive: true,
  };
  let update;

  User.findById = () => ({ select: async () => user });
  Post.findById = () => ({
    populate: async () => ({
      id: postId.toString(),
      status: "published",
      community: {
        id: communityId.toString(),
        visibility: "public",
      },
    }),
  });
  Post.findByIdAndUpdate = (id, operation, options) => {
    update = { id, operation, options };
    return {
      select: async () => ({ likes: [userId] }),
    };
  };

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/posts/${postId}/like`, {
        method: "POST",
        headers: { cookie: `communitylink_token=${token}` },
      });
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.data.liked, true);
      assert.equal(body.data.likeCount, 1);
      assert.deepEqual(update.operation, { $addToSet: { likes: user.id } });
      assert.equal(update.options.new, true);
    });
  } finally {
    Post.findById = originalFindById;
    Post.findByIdAndUpdate = originalFindByIdAndUpdate;
    User.findById = originalUserFindById;
  }
});

test("unliking a post removes the user ID and returns the updated count", async () => {
  const originalFindById = Post.findById;
  const originalFindByIdAndUpdate = Post.findByIdAndUpdate;
  const originalUserFindById = User.findById;
  const userId = new mongoose.Types.ObjectId();
  const postId = new mongoose.Types.ObjectId();
  const communityId = new mongoose.Types.ObjectId();
  const user = {
    _id: userId,
    id: userId.toString(),
    name: "Test Member",
    email: "member@example.test",
    globalRole: "user",
    isActive: true,
  };
  let update;

  User.findById = () => ({ select: async () => user });
  Post.findById = () => ({
    populate: async () => ({
      id: postId.toString(),
      status: "published",
      community: {
        id: communityId.toString(),
        visibility: "public",
      },
    }),
  });
  Post.findByIdAndUpdate = (id, operation, options) => {
    update = { id, operation, options };
    return {
      select: async () => ({ likes: [] }),
    };
  };

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET);
  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/posts/${postId}/like`, {
        method: "DELETE",
        headers: { cookie: `communitylink_token=${token}` },
      });
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.data.liked, false);
      assert.equal(body.data.likeCount, 0);
      assert.deepEqual(update.operation, { $pull: { likes: user.id } });
      assert.equal(update.options.new, true);
    });
  } finally {
    Post.findById = originalFindById;
    Post.findByIdAndUpdate = originalFindByIdAndUpdate;
    User.findById = originalUserFindById;
  }
});
