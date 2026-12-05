import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

const isValidEmail = (value) =>
  !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const isHttpUrl = (value) => {
  if (!value) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 3000,
    },
    category: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    location: { type: String, trim: true, maxlength: 160 },
    contactEmail: {
      type: String,
      trim: true,
      maxlength: 254,
      validate: {
        validator: isValidEmail,
        message: "Enter a valid contact email address.",
      },
    },
    phone: { type: String, trim: true, maxlength: 40 },
    website: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: isHttpUrl,
        message: "Website must be a valid HTTP or HTTPS URL.",
      },
    },
    image: { type: String, trim: true, maxlength: 2048 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export default models.Business || model("Business", schema);
