
import multer from "multer";

// Keep uploaded files in memory temporarily.
// Cloudinary will receive the file directly; we won't save it to disk.
const storage = multer.memoryStorage();

// Only allow JPEG, PNG, and WebP images for profile photos.
function imageFileFilter(req, file, callback) {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  // Reject unsupported formats as client errors (HTTP 400).
  if (!allowedMimeTypes.includes(file.mimetype)) {
    const error = new Error(
      "Only JPEG, PNG, and WebP images are allowed."
    );

    error.statusCode = 400;

    return callback(error);
  }

  // Accept the file when its declared MIME type is allowed.
  callback(null, true);
}

// Confirm that the uploaded bytes match the declared image format.
export function hasValidImageSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer)) return false;

  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      );
  }

  if (mimeType === "image/webp") {
    return buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";
  }

  return false;
}

// Configure storage, file validation, and upload limits.
const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Maximum profile image size: 5 MB.
    files: 1, // Accept only one image per request.
  },
});

// Export middleware that accepts one file using the "avatar" field.
export const uploadProfileImage = upload.single("avatar");
