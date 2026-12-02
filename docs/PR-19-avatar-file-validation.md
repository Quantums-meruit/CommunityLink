# PR #19: Avatar file validation

## Purpose

Ensure profile image uploads contain bytes matching their declared JPEG, PNG or WebP format before sending them to Cloudinary.

## Changes

- Validate JPEG, PNG and WebP file signatures.
- Reject MIME/signature mismatches and truncated or non-buffer input.
- Keep the existing Multer MIME allowlist, 5 MB limit and single-file limit.
- Add focused tests for supported signatures and invalid inputs.

## Verification

Run `npm test` from the `server` directory. The tests have been added but have not yet been executed in this environment.

## Scope

Authentication and profiles only. No changes to other modules.
