const pending = new Map<string, Promise<void>>();

// JSON Server stores the whole photo array, so mutations to one album must run in order.
export async function withAlbumLock<T>(id: string | number, operation: () => Promise<T>): Promise<T> {
  const key = String(id);
  const previous = pending.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => { release = resolve; });
  pending.set(key, current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (pending.get(key) === current) pending.delete(key);
  }
}
