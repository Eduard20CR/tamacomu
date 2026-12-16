export class HttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

// Paths are relative and start with /api: in development the Vite proxy sends
// them to the API.
export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new HttpError(response.status);
  }
  return (await response.json()) as T;
}
