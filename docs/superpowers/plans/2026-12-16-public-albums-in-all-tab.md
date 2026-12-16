# Public Albums in All Albums Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Include every public album in the existing All Albums tab for signed-in users while preserving private, shared, and owner-action restrictions.

**Architecture:** A pure `canUserAccessAlbum` helper becomes the API list authorization rule. The client renders the already-authorized API result and applies only search and visibility filters.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Node test runner, Tailwind CSS/DaisyUI, JSON Server

**Spec:** `docs/superpowers/specs/2026-12-16-public-albums-in-all-tab-design.md`

## Global Constraints

- The Albums gallery remains restricted to signed-in users.
- Every public album appears in All Albums and the Public filter.
- Private albums remain owner-only.
- Shared albums remain visible only to owners and listed collaborators.
- Rename and delete actions remain owner-only.
- The existing `data/db.json` modification must not be staged or overwritten.

## Review Focus

- An unrelated signed-in user can see a public album (Task 1 test).
- An unrelated signed-in user cannot see another user's private album (Task 1 test).
- Shared albums are visible to their owner and collaborators but not unrelated users (Task 1 tests).
- Missing or malformed collaborator arrays do not crash access checks (Task 1 test).
- Numeric and string forms of the same user ID compare as equal (Task 1 test).

---

### Task 1: Public album list access and presentation

**Files:**
- Create: `app/lib/album-access.ts`
- Create: `app/lib/album-access.test.ts`
- Modify: `app/api/albums/route.ts`
- Modify: `app/(protected)/albums/page.tsx`
- Modify: `docs/API.md`
- Modify: `docs/USAGE.md`

**Interfaces:**
- Produces: `canUserAccessAlbum(album: Album, userId: string | number): boolean`.
- Consumes: the helper in `GET /api/albums`; the UI consumes the resulting authorized `AlbumDetails[]`.

- [ ] **Step 1: Write failing access-helper tests**

Test unrelated public access, owner private access, unrelated private denial, shared owner/collaborator access, unrelated shared denial, missing collaborators, and mixed string/number IDs.

- [ ] **Step 2: Run the access test and verify RED**

Run: `pnpm test app/lib/album-access.test.ts`
Expected: FAIL because `app/lib/album-access.ts` does not exist.

- [ ] **Step 3: Implement the helper and use it in the API**

Implement the exact interface above. Replace the inline `GET /api/albums` filter with it while retaining authentication, error responses, and safe profile enrichment.

- [ ] **Step 4: Remove the duplicate client access filter**

Filter the API result only by search and selected visibility. Use all returned albums for totals and empty states, and label the unfiltered result heading **Available Albums** while keeping the tab label **All Albums**.

- [ ] **Step 5: Document the list behavior**

Document that signed-in users receive owned albums, collaborated shared albums, and all public albums; explain that All Albums includes all three groups.

- [ ] **Step 6: Run complete verification**

Run: `pnpm test && pnpm lint && pnpm exec next build --webpack`
Expected: all tests pass, lint has zero errors, and the production build exits 0.

- [ ] **Step 7: Commit**

Commit only the planned files and leave `data/db.json` untouched.
