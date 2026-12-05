import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const commentSchema = new Schema(
  {
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["published", "hidden", "removed"],
      default: "published",
    },
  },
  { timestamps: true }
);

// Supports loading all visible comments for a page of community posts.
commentSchema.index({ post: 1, status: 1, createdAt: 1 });

export default models.Comment || model("Comment", commentSchema);
