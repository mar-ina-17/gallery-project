# User Settings and Sessions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make account settings functional with server-verified, revocable login sessions.

**Architecture:** JSON Server stores users, albums, and hashed session tokens. An HTTP only cookie carries the opaque token. Current-user routes derive identity from the token; gallery routes enforce it at the server.

**Tech Stack:** Next.js 16 route handlers, TypeScript, React 19, bcryptjs, JSON Server.

**Spec:** `docs/superpowers/specs/2026-11-06-user-settings-sessions-design.md`

## Global Constraints

- Preserve existing uncommitted work.
- Follow `AGENTS.md` and local Next.js docs.
- JPG, PNG, WebP avatars; 5 MB maximum.
- Username 3–30 characters, password at least 8 characters, no bcrypt truncation.

## Review Focus

- Tampered or expired cookie returns 401 and cannot change another account.
- Duplicate username returns 409 and does not overwrite the avatar.
- Wrong current password leaves sessions and user data unchanged.
- Account deletion cleans albums, shared photos and collaborator entries.
- Failed multi-record deletion reports an error and remains retryable.

---

### Task 1: Session infrastructure

**Files:** `app/lib/session.ts`, `app/api/login/route.ts`, `app/api/logout/route.ts`, `app/api/session/route.ts`, `data/db.json`

**Interfaces:** `createSession(userId)` returns a cookie-bearing response helper; `getCurrentUser(request)` returns the server user or null; `revokeUserSessions(userId)` deletes stored sessions.

- [ ] Add a failing route test for login cookie, session lookup, logout, and invalid cookie.
- [ ] Run test and confirm the missing behavior fails.
- [ ] Implement random token, SHA-256 stored hash, 7-day expiry and HTTP only cookie.
- [ ] Run focused test and typecheck.

### Task 2: Current-user settings API

**Files:** `app/api/users/me/route.ts`, `app/api/users/me/password/route.ts`, `app/lib/avatar.ts`

**Interfaces:** GET/PATCH/DELETE `/api/users/me`, PATCH `/api/users/me/password`.

- [ ] Add failing tests for authorization, profile validation, password change and deletion cleanup.
- [ ] Run tests and confirm expected failures.
- [ ] Implement validated profile update, password verification/hash/revocation, and account deletion.
- [ ] Run focused tests and typecheck.

### Task 3: Browser flows and gallery access

**Files:** `app/components/Authorization.tsx`, `app/components/ui/Navbar.tsx`, `app/(protected)/layout.tsx`, `app/(protected)/settings/page.tsx`, gallery pages and API routes.

**Interfaces:** Settings uses current-user routes; gallery APIs enforce the current user.

- [ ] Add failing tests for gallery authorization and ownership.
- [ ] Run tests and confirm expected failures.
- [ ] Connect login/logout/settings to cookie-backed session and remove client user-ID trust in gallery routes.
- [ ] Run focused tests, lint, typecheck and build.
