# User settings and sessions

## Intent

Make every visible Settings control functional and replace browser-only login state with a server-verified session. Users must be able to update their username and avatar, change their password, and delete their account and associated gallery data.

## Goals and boundaries

- Login creates an HTTP only, same-site session cookie. Logout revokes the session and clears the cookie. Registration remains a separate action and does not automatically log in.
- The server derives the current user from the cookie for profile reads and writes. The browser may cache display information, but that cache grants no access.
- Settings loads current profile details from the server, shows save errors and success, and updates the visible avatar after saving.
- Username changes require a unique name of 3–30 characters. Avatar uploads allow JPG, PNG, or WebP up to 5 MB, following registration rules.
- Password change requires the current password, validates the replacement using registration rules, and revokes every session for that account. Account deletion requires the current password and an explicit confirmation.
- Deletion removes the user's owned albums, their photos from other albums, their collaborator references, their saved avatar, the user record, and their sessions.
- Existing gallery API routes that read or mutate private user data must verify the session and enforce ownership or collaboration permissions. Public gallery visibility remains available according to the existing data model.
- Never return password hashes or session secrets to the client. Session cookies use HTTP only, same-site, secure in production, and a bounded lifetime.

## Approaches

1. **Stored sessions (selected):** random opaque token in a cookie; store only its hash, user ID, and expiry in JSON Server. This supports immediate revocation. It adds database reads and writes, and JSON Server is still a development datastore.
2. **Signed cookie:** sign a user ID and expiry with `jose`. This avoids session records but logout and password-change revocation need additional state or short expiry.

## Implementation outline

Add a server session helper and login, logout, and current-session endpoints. Wire login, protected navigation, and Settings to server session checks. Add current-user profile, password, and deletion routes with strict validation, authorization, and safe avatar file handling. Update gallery routes to use the authenticated user rather than trusting client-supplied owner IDs. Add focused checks for unauthorized access, profile edits, password revocation, and deletion effects.

## Calls left to implementation

Use the current Next.js route-handler conventions and the existing JSON Server datastore. Prefer small shared helpers for user lookup, session validation, and avatar validation. If any multi-record deletion fails, report the failure and preserve enough state for a retry; JSON Server has no transaction support.
