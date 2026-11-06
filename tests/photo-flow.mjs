import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import path from "node:path";

const base = process.env.TEST_APP_URL ?? "http://localhost:3100";
const db = process.env.TEST_DB_URL ?? "http://localhost:3101";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
const password = "photoTestPassword123!";

async function call(url, options = {}, cookie) {
  const response = await fetch(`${base}${url}`, {
    ...options, headers: { ...options.headers, ...(cookie ? { cookie } : {}) },
  });
  return { response, body: await response.json() };
}

async function makeUser() {
  const username = `photo_${randomUUID().slice(0, 8)}`;
  const data = new FormData();
  data.set("username", username);
  data.set("password", password);
  data.set("password_confirmation", password);
  const registered = await call("/api/register", { method: "POST", body: data });
  assert.equal(registered.response.status, 201, JSON.stringify(registered.body));
  const loginData = new FormData();
  loginData.set("username", username);
  loginData.set("password", password);
  const login = await call("/api/login", { method: "POST", body: loginData });
  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  return { id: login.body.user.id, cookie: login.response.headers.get("set-cookie").split(";")[0] };
}

function uploadBody(file = new File([png], "photo.png", { type: "image/png" })) {
  const data = new FormData();
  data.set("photo", file);
  return data;
}

const owner = await makeUser();
const collaborator = await makeUser();
const stranger = await makeUser();
const created = await call("/api/albums", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ collection_id: `photos-${randomUUID()}`, visibility: "shared", collaborators: [collaborator.id] }),
}, owner.cookie);
assert.equal(created.response.status, 201, JSON.stringify(created.body));
const albumId = created.body.id;
const endpoint = `/api/albums/${albumId}/photos`;
assert.equal((await call(endpoint, { method: "POST", body: uploadBody() })).response.status, 401);
assert.equal((await call(endpoint, { method: "POST", body: uploadBody() }, stranger.cookie)).response.status, 403);
const invalid = await call(endpoint, { method: "POST", body: uploadBody(new File(["hello"], "fake.png", { type: "image/png" })) }, owner.cookie);
assert.equal(invalid.response.status, 400, JSON.stringify(invalid.body));
assert.equal((await call(`/api/albums/${albumId}`, {}, owner.cookie)).body.photos.length, 0);

const added = await call(endpoint, { method: "POST", body: uploadBody() }, collaborator.cookie);
assert.equal(added.response.status, 201, JSON.stringify(added.body));
const photo = added.body.photo;
assert.equal(String(photo.owner), String(collaborator.id));
assert.equal(photo.size, png.length);
assert.equal(added.body.album.size, png.length);
const filePath = path.join(process.cwd(), "public", photo.location.slice(1));
await access(filePath);
assert.equal((await fetch(`${base}${photo.location}`)).status, 200);
assert.equal((await call(`${endpoint}/${photo.id}`, { method: "DELETE" }, stranger.cookie)).response.status, 403);
const removed = await call(`${endpoint}/${photo.id}`, { method: "DELETE" }, collaborator.cookie);
assert.equal(removed.response.status, 200, JSON.stringify(removed.body));
assert.equal(removed.body.album.photos.length, 0);
assert.equal(removed.body.album.size, 0);
await assert.rejects(access(filePath));

const ownerAdded = await call(endpoint, { method: "POST", body: uploadBody() }, owner.cookie);
assert.equal(ownerAdded.response.status, 201, JSON.stringify(ownerAdded.body));
const ownerPhoto = ownerAdded.body.photo;
assert.equal((await call(`${endpoint}/${ownerPhoto.id}`, { method: "DELETE" }, collaborator.cookie)).response.status, 403);
const collaboratorAdded = await call(endpoint, { method: "POST", body: uploadBody() }, collaborator.cookie);
assert.equal(collaboratorAdded.response.status, 201, JSON.stringify(collaboratorAdded.body));
const ownerRemoved = await call(`${endpoint}/${collaboratorAdded.body.photo.id}`, { method: "DELETE" }, owner.cookie);
assert.equal(ownerRemoved.response.status, 200, JSON.stringify(ownerRemoved.body));
await assert.rejects(access(path.join(process.cwd(), "public", collaboratorAdded.body.photo.location.slice(1))));
const albumDeleted = await call(`/api/albums/${albumId}`, { method: "DELETE" }, owner.cookie);
assert.equal(albumDeleted.response.status, 200, JSON.stringify(albumDeleted.body));
await assert.rejects(access(path.join(process.cwd(), "public", ownerPhoto.location.slice(1))));
assert.equal((await fetch(`${db}/album/${albumId}`)).status, 404);
const privateAlbum = await call("/api/albums", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ collection_id: `private-${randomUUID()}`, visibility: "private" }),
}, owner.cookie);
assert.equal(privateAlbum.response.status, 201, JSON.stringify(privateAlbum.body));
assert.equal((await call(`/api/albums/${privateAlbum.body.id}/photos`, { method: "POST", body: uploadBody() }, collaborator.cookie)).response.status, 403);
const parallelUploads = await Promise.all(Array.from({ length: 6 }, () =>
  call(`/api/albums/${privateAlbum.body.id}/photos`, { method: "POST", body: uploadBody() }, owner.cookie)));
assert.equal(parallelUploads.every(({ response }) => response.status === 201), true);
const afterParallel = await call(`/api/albums/${privateAlbum.body.id}`, {}, owner.cookie);
assert.equal(afterParallel.body.photos.length, 6, "Concurrent uploads must all remain in the album");
assert.equal((await call(`/api/albums/${privateAlbum.body.id}`, { method: "DELETE" }, owner.cookie)).response.status, 200);
console.log("Photo flow passed");
