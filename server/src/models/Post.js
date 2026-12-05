import mongoose from "mongoose";

const { Schema, model, models } = mongoose;

const postSchema = new Schema(
  {
    community: {
      type: Schema.Types.ObjectId,
      ref: "Community",
      required: true,
      index: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    image: {
      type: String,
      trim: true,
    },
    visibility: {
      type: String,
      enum: ["community", "public"],
      default: "community",
    },
    // Store user IDs so likes persist across sessions and can be toggled safely.
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    status: {
      type: String,
      enum: ["published", "hidden", "removed"],
      default: "published",
      index: true,
    },
  },
  { timestamps: true }
);

postSchema.index({ community: 1, status: 1, createdAt: -1 });

export default models.Post || model("Post", postSchema);
