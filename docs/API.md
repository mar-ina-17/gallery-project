# API reference

All routes below are served by the Next.js app at `http://localhost:3000`. The browser uses these routes rather than calling JSON Server directly. After login, the browser sends an HTTP-only `gallery_session` cookie. Most routes require that session; the exceptions are registration, login, and the API request to read a public album by ID. The album page itself requires sign-in. Error responses generally contain `{ "error": "message" }`.

## Accounts and sessions

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| `POST` | `/api/register` | Form data: `username`, `password`, `password_confirmation`, optional `avatar` file | `201` with public `user` |
| `POST` | `/api/login` | Form data: `username`, `password` | `200` with public `user`; sets session cookie |
| `POST` | `/api/logout` | Session cookie | `200`; clears session cookie |
| `GET` | `/api/session` | Session cookie | `{ "user": ... }` |
| `GET` | `/api/users/me` | Session cookie | `{ "user": ... }` |
| `PATCH` | `/api/users/me` | Form data: `username`, optional `avatar` file | Updated public `user` |
| `PATCH` | `/api/users/me/password` | JSON: `currentPassword`, `newPassword` | Signs out all sessions |
| `DELETE` | `/api/users/me` | JSON: `password`, `confirm: "DELETE"` | Deletes account and related gallery data |
| `GET` | `/api/users?search=name` | Username substring, up to 50 characters | Up to 8 users, excluding the requester |
| `GET` | `/api/users?ids=1,2` | 1–50 comma-separated IDs | Matching users |

Public user objects contain `id`, `username`, `avatar`, and `role`; password hashes are never included.

## Albums and photos

| Method | Path | Request and access | Success |
| --- | --- | --- | --- |
| `GET` | `/api/albums` | Signed-in user; owned albums, collaborated shared albums, and all public albums | Album array |
| `POST` | `/api/albums` | JSON: `collection_id`, optional `description`, `visibility`, and, for shared albums, `collaboratorUsernames` or `collaborators` | `201` with album |
| `GET` | `/api/albums/{id}` | Public album: anyone; otherwise owner or shared collaborator | Album object |
| `PATCH` | `/api/albums/{id}` | Owner only; JSON: `collection_id` | Updated album |
| `DELETE` | `/api/albums/{id}` | Owner only | Deletes album and its files |
| `POST` | `/api/albums/{id}/photos` | Form data: one `photo` file per request; owner or shared collaborator | `201` with `photo` and updated `album` |
| `DELETE` | `/api/albums/{id}/photos/{photoId}` | Photo uploader only | Updated `album` |
| `GET` | `/api/photos` | Signed-in user | Their uploaded photos, each with `album_id` |

`collection_id` is the album name (1–80 characters); `description` is at most 500 characters. `visibility` is `private`, `public`, or `shared` and defaults to `private`. Photo uploads accept JPG, PNG, or WebP files up to 10 MB. Files are uploaded individually even when the UI selects several.

Album responses from the album routes include an `ownerProfile` object and a `collaboratorProfiles` array. Each profile contains only `id`, `username`, and `avatar`; password hashes and roles are not exposed. `ownerProfile` is `null` if its user record is unavailable. `collaboratorProfiles` contains resolved users for shared albums and omits unavailable records.

For example, to create a private album after signing in through the browser:

```js
await fetch("/api/albums", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ collection_id: "Holiday", visibility: "private" }),
});
```

To rename an owned album:

```js
await fetch("/api/albums/123", {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ collection_id: "Renamed holiday album" }),
});
```

The rename route trims the submitted name and returns `400` when it is blank, not a string, or longer than 80 characters. It returns `403` when the signed-in user is not the album owner and `404` when the album does not exist.

Common failures include `400` for invalid input, `401` for a missing or expired session, `403` for insufficient permission, `404` for a missing album or photo, and `502` when a required storage operation fails. The API uses JSON Server as local persistence; see the [README](../README.md) for startup commands.
