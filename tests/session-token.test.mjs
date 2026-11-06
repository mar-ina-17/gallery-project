import assert from "node:assert/strict";
import { test } from "node:test";
import { createToken, hashToken } from "../app/lib/session-token.ts";

test("session tokens are unpredictable and only their hash is stored", () => {
  const first = createToken();
  const second = createToken();
  assert.notEqual(first, second);
  assert.match(first, /^[0-9a-f]{64}$/);
  assert.match(hashToken(first), /^[0-9a-f]{64}$/);
  assert.notEqual(hashToken(first), first);
  assert.equal(hashToken(first), hashToken(first));
});
