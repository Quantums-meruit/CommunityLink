# Temporary team handoff notes

> Temporary working note. Keep it with the project during development.
> Remove it only when the team is ready to clean up temporary handoff notes
> before shipping.

These are coordination items noticed while working on the admin pages. They
are recorded for follow-up, not treated as confirmed faults or assigned blame.

## 1. Team ownership does not match across planning sources

**What I found:** `docs/10-team-allocation.md` assigns database architecture,
integration and deployment to Member 9. The proposed role split shared during
planning assigns database and integration work to Geff and Magda instead.

**Why it matters:** Contributors may make conflicting assumptions about who
owns integration, deployment, and changes to shared files.

**Follow-up:** Confirm which allocation is current with the team, then update
the agreed source of truth. Also confirm which integration branch the team is
using, as the GitHub workflow guide refers to an agreed branch without naming
it.

**Status:** Needs team confirmation.

## 2. Report review does not include a preview of the reported item

**What I found:** The admin reports endpoint populates the reporter's name and
email, but does not populate or otherwise return a safe preview of the
reported post, comment, business or opportunity. The report queue can show the
target ID, but an administrator cannot inspect the content from that response.

**Why it matters:** A moderator may not have enough context to decide whether
to resolve or dismiss a report without leaving the queue and finding the item
separately.

**Follow-up:** Ask the backend/API owner whether a safe target summary or
review link can be returned. Keep the existing server-side admin checks, and
avoid exposing private content in the queue.

**Status:** Confirmed API limitation; proposed API change needs owner review.

## 3. Resolution can succeed even when the reported item is no longer present

**What I found:** When resolving a report about content, the route updates the
report and then attempts to update the target item. It does not check whether
that target update matched an existing record, and still returns the resolved
report.

**Why it matters:** A report may appear successfully actioned even if the
content was deleted before the administrator reviewed it.

**Follow-up:** Confirm the intended behavior with the backend/API owner. The UI
could explain that the reported item is already unavailable, or the API could
return an explicit result while still allowing the administrator to record
their review.

**Status:** Needs expected-behavior decision.
