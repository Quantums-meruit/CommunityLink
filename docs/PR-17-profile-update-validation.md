# PR #17: Profile update validation

## Purpose

Validate profile changes before a database update while keeping the authenticated user's editable fields restricted.

## Changes

- Require a JSON object and reject empty or unknown-only updates.
- Validate name, bio and location types.
- Trim names and enforce the existing 80-character name and 500-character bio limits.
- Keep the editable-field allowlist to name, bio and location; protected fields such as avatar and globalRole are ignored.
- Extract payload validation into a pure helper so its behavior can be covered without a live database.
- Return a 404 if the authenticated user no longer exists.

## Tests

The profile tests cover malformed payloads, empty and unknown-only payloads, invalid field types, length limits, partial updates, protected-field filtering and User schema constraints.

Run `npm test` from the `server` directory.
