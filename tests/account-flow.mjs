import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import path from "node:path";

const base = process.env.TEST_APP_URL ?? "http://localhost:3100";
const db = process.env.TEST_DB_URL ?? "http://localhost:3101";
const username = `test_${randomUUID().slice(0, 8)}`;
const renamed = `${username}_new`;
const oldPassword = "testPassword123!";
const newPassword = "newPassword123!";

async function call(path, options = {}, cookie) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: { ...options.headers, ...(cookie ? { cookie } : {}) },
  });
  const body = await response.json();
  return { response, body };
}

function form(fields) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

assert.equal((await call("/api/session")).response.status, 401);
assert.equal((await call("/api/session", {}, "gallery_session=forged")).response.status, 401);
assert.equal((await call("/api/albums/1")).response.status, 200);
assert.equal((await call("/api/albums/2")).response.status, 401);

const registered = await call("/api/register", {
  method: "POST", body: form({ username, password: oldPassword, password_confirmation: oldPassword }),
});
assert.equal(registered.response.status, 201, JSON.stringify(registered.body));

const login = await call("/api/login", {
  method: "POST", body: form({ username, password: oldPassword }),
});
assert.equal(login.response.status, 200, JSON.stringify(login.body));
const cookie = login.response.headers.get("set-cookie")?.split(";")[0];
assert.ok(cookie?.startsWith("gallery_session="));
assert.equal(login.response.headers.get("set-cookie")?.includes("HttpOnly"), true);
const userId = login.body.user.id;
const secondLogin = await call("/api/login", {
  method: "POST", body: form({ username, password: oldPassword }),
});
assert.equal(secondLogin.response.status, 200);
const secondCookie = secondLogin.response.headers.get("set-cookie")?.split(";")[0];

const session = await call("/api/session", {}, cookie);
assert.equal(session.body.user.username, username);
assert.equal("password" in session.body.user, false);

const forgedOwner = await call("/api/photos?owner=2", {}, cookie);
assert.equal(forgedOwner.response.status, 200);
assert.deepEqual(forgedOwner.body, []);

const foreignDelete = await call("/api/albums/1", { method: "DELETE" }, cookie);
assert.equal(foreignDelete.response.status, 403);

const profile = await call("/api/users/me", {
  method: "PATCH", body: form({ username: renamed }),
}, cookie);
assert.equal(profile.response.status, 200, JSON.stringify(profile.body));
assert.equal(profile.body.user.username, renamed);

const duplicate = await call("/api/users/me", {
  method: "PATCH", body: form({ username: "user1" }),
}, cookie);
assert.equal(duplicate.response.status, 409);
assert.equal((await call("/api/users/me", {}, cookie)).body.user.username, renamed);

const badAlbum = await call("/api/albums", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ collection_id: "bad-album", visibility: "shared", collaborators: "not-an-array" }),
}, cookie);
assert.equal(badAlbum.response.status, 400);

const rejectedAvatar = await call("/api/users/me", {
  method: "PATCH", body: form({ username: renamed, avatar: new File(["bad"], "bad.txt", { type: "text/plain" }) }),
}, cookie);
assert.equal(rejectedAvatar.response.status, 400);

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
const avatar = await call("/api/users/me", {
  method: "PATCH", body: form({ username: renamed, avatar: new File([png], "avatar.png", { type: "image/png" }) }),
}, cookie);
assert.equal(avatar.response.status, 200, JSON.stringify(avatar.body));
const avatarPath = path.join(process.cwd(), "public", avatar.body.user.avatar.slice(1));
await access(avatarPath);

const album = await call("/api/albums", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ collection_id: "test-album", owner: 2, visibility: "private" }),
}, cookie);
assert.equal(album.response.status, 201, JSON.stringify(album.body));
assert.equal(String(album.body.owner), String(userId));
const ownAlbums = await call("/api/albums", {}, cookie);
assert.equal(ownAlbums.response.status, 200);
assert.equal(ownAlbums.body.some((item) => String(item.id) === String(album.body.id)), true);

const sharedPhoto = { id: 99991, owner: userId, visibility: "shared", added_at: new Date().toISOString(), size: 512, location: "https://example.com/test.jpg" };
const sharedCreated = await fetch(`${db}/album`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    collection_id: `shared-${randomUUID()}`, owner: 2, visibility: "shared",
    description: "Test shared album", collaborators: [userId], photos: [sharedPhoto],
    created_at: new Date().toISOString(), size: 512,
  }),
});
assert.equal(sharedCreated.status, 201);
const sharedId = (await sharedCreated.json()).id;

const wrongPassword = await call("/api/users/me/password", {
  method: "PATCH", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ currentPassword: "wrong", newPassword }),
}, cookie);
assert.equal(wrongPassword.response.status, 403);

const changed = await call("/api/users/me/password", {
  method: "PATCH", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ currentPassword: oldPassword, newPassword }),
}, cookie);
assert.equal(changed.response.status, 200, JSON.stringify(changed.body));
assert.equal((await call("/api/session", {}, cookie)).response.status, 401);
assert.equal((await call("/api/session", {}, secondCookie)).response.status, 401);

const relogin = await call("/api/login", {
  method: "POST", body: form({ username: renamed, password: newPassword }),
});
assert.equal(relogin.response.status, 200, JSON.stringify(relogin.body));
const newCookie = relogin.response.headers.get("set-cookie")?.split(";")[0];
const logout = await call("/api/logout", { method: "POST" }, newCookie);
assert.equal(logout.response.status, 200);
assert.equal((await call("/api/session", {}, newCookie)).response.status, 401);

const finalLogin = await call("/api/login", {
  method: "POST", body: form({ username: renamed, password: newPassword }),
});
assert.equal(finalLogin.response.status, 200);
const finalCookie = finalLogin.response.headers.get("set-cookie")?.split(";")[0];

const wrongDelete = await call("/api/users/me", {
  method: "DELETE", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password: "wrong", confirm: "DELETE" }),
}, finalCookie);
assert.equal(wrongDelete.response.status, 403);

const deleted = await call("/api/users/me", {
  method: "DELETE", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password: newPassword, confirm: "DELETE" }),
}, finalCookie);
assert.equal(deleted.response.status, 200, JSON.stringify(deleted.body));
assert.equal((await call("/api/session", {}, finalCookie)).response.status, 401);

const remainingUsers = await (await fetch(`${db}/users?username=${renamed}`)).json();
const remainingAlbums = await (await fetch(`${db}/album?owner=${userId}`)).json();
const sharedAfter = await (await fetch(`${db}/album/${sharedId}`)).json();
assert.deepEqual(remainingUsers, []);
assert.deepEqual(remainingAlbums, []);
await assert.rejects(access(avatarPath));
assert.equal(sharedAfter.collaborators.some((id) => String(id) === String(userId)), false);
assert.equal(sharedAfter.photos.some((photo) => String(photo.owner) === String(userId)), false);
assert.equal((await fetch(`${db}/album/${sharedId}`, { method: "DELETE" })).status, 200);
console.log("Account flow passed");
