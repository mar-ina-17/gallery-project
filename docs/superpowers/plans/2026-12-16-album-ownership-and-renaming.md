# Album Ownership and Renaming Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add owner-only album renaming and show safe owner/collaborator profiles on album cards and album details.

**Architecture:** Server-side helpers validate album names and enrich albums from the users collection using safe profile fields. Album routes reuse those helpers; the client list owns the rename dialog and a reusable people component renders ownership data consistently.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Vitest, Tailwind CSS/DaisyUI, JSON Server

**Spec:** `docs/superpowers/specs/2026-12-16-album-ownership-and-renaming-design.md`

## Global Constraints

- Only an album owner can rename that album.
- Album names are trimmed and must contain 1–80 characters.
- Browser-visible profiles contain only `id`, `username`, and `avatar`.
- Missing user records are omitted without hiding an otherwise accessible album.
- Existing uncommitted user data in `data/db.json` must not be overwritten.

## Review Focus

- Blank, whitespace-only, non-string, and over-80-character names return 400 without updating JSON Server (Task 2 tests).
- An authenticated collaborator or unrelated user receives 403 when attempting to rename (Task 2 tests).
- A missing album receives 404 rather than an authorization or upstream error (Task 2 tests).
- Mixed numeric/string user IDs resolve to the correct profiles without leaking passwords (Task 1 tests).
- Missing owner or collaborator records do not crash album rendering or remove accessible album data (Task 1 and Task 3 tests).

---

### Task 1: Album profile and validation helpers

**Files:**
- Create: `app/lib/album-details.ts`
- Create: `app/lib/album-details.test.ts`
- Modify: `app/types/index.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Create: `vitest.config.ts`

**Interfaces:**
- Produces: `validateAlbumName(value: unknown): { name: string } | { error: string }`
- Produces: `enrichAlbum(album: Album, users: User[]): AlbumDetails`
- Produces: `AlbumPerson` and `AlbumDetails` types with safe `ownerProfile` and `collaboratorProfiles` fields.

- [ ] **Step 1: Add Vitest and the `test` script, then create failing helper tests**

Test that `validateAlbumName` trims a valid name and rejects blank, non-string, and 81-character values. Test that `enrichAlbum` resolves mixed string/number IDs, returns only safe profile fields, preserves the album, and omits missing users.

- [ ] **Step 2: Run the helper tests and verify RED**

Run: `pnpm test app/lib/album-details.test.ts`
Expected: FAIL because `app/lib/album-details.ts` does not exist.

- [ ] **Step 3: Implement the types and helpers**

Implement the two exact interfaces above with ID comparison through `String(id)` and no mutation of input objects.

- [ ] **Step 4: Run the helper tests and verify GREEN**

Run: `pnpm test app/lib/album-details.test.ts`
Expected: all helper tests PASS.

### Task 2: Enriched album APIs and owner-only rename endpoint

**Files:**
- Create: `app/lib/album-route.ts`
- Create: `app/lib/album-route.test.ts`
- Modify: `app/api/albums/route.ts`
- Modify: `app/api/albums/[id]/route.ts`

**Interfaces:**
- Consumes: `validateAlbumName`, `enrichAlbum`, `AlbumDetails` from Task 1.
- Produces: `renameAlbum(request, id)` route service returning a `Response`.
- Produces: enriched `GET /api/albums` and `GET /api/albums/[id]` payloads.
- Produces: `PATCH /api/albums/[id]` accepting `{ collection_id: unknown }`.

- [ ] **Step 1: Write failing route-service tests**

Test 401 for no session, 400 for every invalid name class, 404 for a missing album, 403 for collaborator/non-owner users, 502 for failed upstream reads/writes, and 200 with a trimmed renamed/enriched album for the owner. Use injected user lookup and fetch dependencies so assertions cover real service responses and outgoing JSON payloads.

- [ ] **Step 2: Run route tests and verify RED**

Run: `pnpm test app/lib/album-route.test.ts`
Expected: FAIL because the rename service does not exist.

- [ ] **Step 3: Implement the rename service and PATCH handler**

Add the exact service interface above, serialize only `{ collection_id: name }` in the upstream PATCH, and delegate the route handler to it.

- [ ] **Step 4: Enrich existing GET and POST responses**

Fetch users once per request, call `enrichAlbum` for every visible/created album, and retain all existing access checks and status codes.

- [ ] **Step 5: Run all API/helper tests and verify GREEN**

Run: `pnpm test`
Expected: all tests PASS with no unhandled errors.

### Task 3: Owner and shared-user presentation

**Files:**
- Create: `app/components/AlbumPeople.tsx`
- Create: `app/components/AlbumPeople.test.tsx`
- Modify: `app/(protected)/albums/page.tsx`
- Modify: `app/(protected)/albums/[id]/page.tsx`

**Interfaces:**
- Consumes: `AlbumDetails`, `AlbumPerson` from Task 1.
- Produces: `AlbumPeople({ album, compact? }: { album: AlbumDetails; compact?: boolean })`.

- [ ] **Step 1: Add React testing support and write failing component tests**

Add the minimal Vitest jsdom/Testing Library dependencies. Test owner username/avatar rendering, collaborator rendering for shared albums, no collaborator section for non-shared albums, and graceful rendering when profiles are missing.

- [ ] **Step 2: Run component tests and verify RED**

Run: `pnpm test app/components/AlbumPeople.test.tsx`
Expected: FAIL because `AlbumPeople` does not exist.

- [ ] **Step 3: Implement `AlbumPeople` and add it to both views**

Use accessible labels and avatar fallbacks; use compact styling on cards and expanded styling on the details page. Update list/detail album typing to `AlbumDetails`. In the server-rendered details page, fetch the users collection alongside the album and call `enrichAlbum` before rendering so it receives the same safe profile shape as the API.

- [ ] **Step 4: Run component tests and verify GREEN**

Run: `pnpm test app/components/AlbumPeople.test.tsx`
Expected: all component tests PASS.

### Task 4: Rename album interaction

**Files:**
- Modify: `app/(protected)/albums/page.tsx`
- Create: `app/lib/rename-album.ts`
- Create: `app/lib/rename-album.test.ts`

**Interfaces:**
- Consumes: `AlbumDetails` from Task 1 and `PATCH /api/albums/[id]` from Task 2.
- Produces: `requestAlbumRename(albumId: Album["id"], name: string): Promise<AlbumDetails>`.

- [ ] **Step 1: Write failing rename-client tests**

Test that the helper URL-encodes the album ID, sends PATCH JSON with `collection_id`, returns the enriched album, and surfaces API error text on failure.

- [ ] **Step 2: Run rename-client tests and verify RED**

Run: `pnpm test app/lib/rename-album.test.ts`
Expected: FAIL because the client helper does not exist.

- [ ] **Step 3: Implement the client helper and rename dialog**

Add **Rename Album** only to owner menus. Pre-fill the dialog, disable duplicate submissions, call the helper, replace the matching album in state, close on success, and use the existing toast style for success/error feedback.

- [ ] **Step 4: Run the complete test suite and verify GREEN**

Run: `pnpm test`
Expected: all tests PASS.

### Task 5: Documentation and final verification

**Files:**
- Modify: `docs/API.md`
- Modify: `docs/USAGE.md`

**Interfaces:**
- Consumes: completed behavior from Tasks 1–4.
- Produces: user/API documentation for owner display, shared-user display, and album renaming.

- [ ] **Step 1: Document the feature**

Describe the owner-only rename action in `docs/USAGE.md` and the PATCH request, responses, and enriched safe-profile fields in `docs/API.md`.

- [ ] **Step 2: Run fresh complete verification**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: exit code 0 for tests, lint, and production build.

- [ ] **Step 3: Review the final diff**

Run: `git diff --check && git status --short`
Expected: no whitespace errors; only planned files plus the user's existing `data/db.json` modification are present.

