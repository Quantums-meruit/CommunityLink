import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import app from "../src/app.js";
import Comment from "../src/models/Comment.js";
import Community from "../src/models/Community.js";
import Post from "../src/models/Post.js";

test("community feed returns comments in one batched query", async () => {
  const originalCommunityFindById = Community.findById;
  const originalPostFind = Post.find;
  const originalPostCountDocuments = Post.countDocuments;
  const originalCommentFind = Comment.find;
  const communityId = new mongoose.Types.ObjectId();
  const postId = new mongoose.Types.ObjectId();
  const authorId = new mongoose.Types.ObjectId();
  const commentId = new mongoose.Types.ObjectId();
  let commentFilter;
  let commentQueryCount = 0;

  const post = {
    _id: postId,
    id: postId.toString(),
    author: { name: "Post author" },
    likes: [],
    toObject() {
      return {
        _id: postId,
        author: this.author,
        likes: this.likes,
      };
    },
  };
  const comment = {
    _id: commentId,
    post: postId,
    author: { name: "Comment author" },
    content: "A useful reply",
  };

  Community.findById = async () => ({
    id: communityId.toString(),
    visibility: "public",
  });
  Post.find = () => {
    const query = {
      sort() { return this; },
      skip() { return this; },
      limit() { return this; },
      populate() { return this; },
      then(resolve, reject) {
        return Promise.resolve([post]).then(resolve, reject);
      },
    };
    return query;
  };
  Post.countDocuments = async () => 1;
  Comment.find = (filter) => {
    commentQueryCount += 1;
    commentFilter = filter;
    return {
      populate() { return this; },
      sort() { return this; },
      then(resolve, reject) {
        return Promise.resolve([comment]).then(resolve, reject);
      },
    };
  };

  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/communities/${communityId}/posts`
    );
    assert.equal(response.status, 200);

    const body = await response.json();
    assert.equal(commentQueryCount, 1);
    assert.deepEqual(commentFilter.post.$in, [postId]);
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.items[0].comments.length, 1);
    assert.equal(body.data.items[0].comments[0].content, "A useful reply");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    Community.findById = originalCommunityFindById;
    Post.find = originalPostFind;
    Post.countDocuments = originalPostCountDocuments;
    Comment.find = originalCommentFind;
  }
});
