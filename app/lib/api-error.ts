export async function readApiError(response: Response, fallback: string): Promise<string> {
  if (response.status === 401) return "Your session expired. Please sign in again.";

  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "error" in body &&
        typeof body.error === "string" && body.error.trim()) {
      return body.error;
    }
  } catch {
    // A proxy or server failure may return HTML or plain text.
  }

  return fallback;
}
