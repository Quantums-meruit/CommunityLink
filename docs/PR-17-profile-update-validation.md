# PR: Profile update validation

## Purpose

Harden the authenticated profile update endpoint so malformed payloads and invalid editable fields are rejected before a database update is attempted.

## Changes

- Require the request body to be a JSON object.
- Validate supplied names as non-empty strings within the existing 80-character model limit, then trim them.
- Validate bios as strings within the existing 500-character model limit.
- Require locations to be strings.
- Reject empty updates and preserve the existing editable-field allowlist: name, bio and location.
- Add focused User schema tests for valid profile data and the existing name and bio limits.

## Files

- `server/src/routes/index.js`
- `server/tests/profile.test.js`

## Verification

Run `npm test` from the `server` directory.

The added tests exercise the Mongoose User schema without requiring a database. The authenticated PATCH route has been reviewed, but an end-to-end authenticated route test has not been run.

## Scope

Authentication and profiles only. Avatar changes remain restricted to the dedicated authenticated upload endpoint.
