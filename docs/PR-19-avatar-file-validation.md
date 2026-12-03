# PR #19: Avatar MIME and signature validation

## Purpose

Reject avatar uploads whose declared JPEG, PNG or WebP MIME type does not match the file's leading signature bytes.

## Changes

- Keep the JPEG, PNG and WebP MIME allowlist.
- Compare uploaded buffer signatures with the declared MIME type before forwarding the upload.
- Preserve the existing one-file and 5 MB limits.
- Persist the avatar URL only after Cloudinary successfully processes the image and returns a secure URL.

## Validation boundary

A signature check is not a complete image decoder. This PR does not claim to prove that a file is complete or decodable before it reaches Cloudinary. Cloudinary performs full image processing; the application updates the profile only after that operation succeeds.

## Tests

- Matching JPEG, PNG and WebP signatures.
- MIME/signature mismatches.
- Unsupported MIME types and non-buffer input.

Run `npm test` from the `server` directory.
