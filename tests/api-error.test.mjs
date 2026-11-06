import assert from "node:assert/strict";
import { test } from "node:test";
import { readApiError } from "../app/lib/api-error.ts";

test("uses a server validation message when one is available", async () => {
  const response = Response.json({ error: "Current password is incorrect" }, { status: 403 });
  assert.equal(await readApiError(response, "Could not change password"), "Current password is incorrect");
});

test("explains an expired session", async () => {
  const response = Response.json({ error: "Unauthorized" }, { status: 401 });
  assert.equal(await readApiError(response, "Could not delete account"), "Your session expired. Please sign in again.");
});

test("uses a useful fallback when the server response is not JSON", async () => {
  const response = new Response("Bad gateway", { status: 502 });
  assert.equal(await readApiError(response, "Could not delete account"), "Could not delete account");
});
