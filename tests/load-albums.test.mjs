import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAlbums } from "../app/lib/load-albums.ts";

test("concurrent album loads share one request and later loads refresh", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  let finishFirst;

  try {
    globalThis.fetch = () => {
      calls++;
      if (calls === 1) return new Promise((resolve) => { finishFirst = resolve; });
      return Promise.resolve({ ok: true, json: async () => [{ id: 2 }] });
    };

    const first = loadAlbums();
    const duplicate = loadAlbums();
    assert.equal(calls, 1);
    finishFirst({ ok: true, json: async () => [{ id: 1 }] });
    assert.deepEqual(await first, [{ id: 1 }]);
    assert.deepEqual(await duplicate, [{ id: 1 }]);

    assert.deepEqual(await loadAlbums(), [{ id: 2 }]);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
