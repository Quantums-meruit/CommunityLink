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

The profile route tests cover missing and malformed bodies, non-object bodies, empty and unknown-only updates, invalid name/bio/location values, and a valid partial update including its response shape. They authenticate with a signed test cookie and stub the user model, so they do not require a database.

Run `npm test` from the repository root to execute the complete server suite.

## Scope

Authentication and profiles only. Avatar changes remain restricted to the dedicated authenticated upload endpoint.
