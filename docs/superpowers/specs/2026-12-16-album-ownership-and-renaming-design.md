# Album Ownership and Renaming Design

## Goal

Let people understand who owns an album and who shares it, while allowing only the album owner to rename it.

## User experience

- Album cards display the owner's username and avatar.
- Shared album cards also display the users with whom the album is shared.
- The album details page displays the same owner and shared-user information.
- An album owner sees a **Rename Album** action in the card menu.
- Selecting that action opens a small dialog pre-filled with the current name.
- A valid rename updates the card immediately and reports success.
- Collaborators can view ownership and sharing information but cannot rename the album.

## Rules

- Album names are trimmed and must contain 1–80 characters, matching album creation.
- The rename endpoint requires an authenticated user and checks that the user owns the album.
- The API returns only safe user profile fields: `id`, `username`, and `avatar`.
- Public and private albums display only the owner. Shared albums display the owner and every collaborator.
- Missing user records do not make an otherwise accessible album unusable; unresolved profiles are omitted.

## Architecture

Album API responses are enriched on the server with safe owner and collaborator profiles. A focused album helper owns name validation and profile enrichment so route behavior can be tested independently. `PATCH /api/albums/[id]` validates ownership and the new name before forwarding the update to JSON Server.

The album list remains the interactive management surface: owners rename from the existing action menu and state is updated from the successful response. The server-rendered album details page receives the enriched album through its API-facing server logic and renders a reusable people summary.

## Approaches considered

### Selected: server-enriched album responses

Resolve IDs once at the API boundary and return safe embedded profiles. This keeps both screens consistent, avoids duplicated requests, and prevents password fields from reaching the browser.

### Rejected: resolve users independently in each screen

This changes less route code but creates extra requests, duplicated loading/error states, and a greater chance that the card and details views disagree.

### Rejected: replace stored IDs with embedded user objects

This would simplify reads but duplicate mutable user data in `db.json`, require migration, and risk stale usernames and avatars.

## Verification

- Automated tests cover trimming/validation, safe profile enrichment, missing users, and owner-only rename authorization behavior.
- ESLint validates the changed UI and route code.
- A production build validates types and server/client boundaries.

