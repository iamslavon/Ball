/** A track in the admin list. */
export interface AdminTrackSummary {
  readonly id: number;
  readonly name: string;
  readonly updatedAt: string;
  readonly isPublished: boolean;
}

/** A whole stored track; `definition` is JSON in the shared track format (the working copy, not necessarily published). */
export interface AdminTrackDetails extends AdminTrackSummary {
  readonly definition: string;
  readonly publishedAt: string | null;
}

/** A request the backend refused, with a message for the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** The backend's admin track endpoints (`/api/admin/tracks`). */
export class TracksApi {
  constructor(private readonly baseUrl: string) {}

  list(): Promise<AdminTrackSummary[]> {
    return this.request('GET', '');
  }

  get(id: number): Promise<AdminTrackDetails> {
    return this.request('GET', `/${id}`);
  }

  create(name: string, definition: string): Promise<AdminTrackDetails> {
    return this.request('POST', '', { name, definition });
  }

  update(id: number, name: string, definition: string): Promise<AdminTrackDetails> {
    return this.request('PUT', `/${id}`, { name, definition });
  }

  /** Makes the current working copy the version players get. */
  publish(id: number): Promise<AdminTrackDetails> {
    return this.request('POST', `/${id}/publish`);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(this.baseUrl + path, {
        method,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'Server unreachable. Start the backend (dotnet run in backend/src/Ball.Api).');
    }
    if (response.ok) return (await response.json()) as T;
    throw new ApiError(response.status, await TracksApi.message(response));
  }

  private static async message(r: Response): Promise<string> {
    if (r.status === 404) return 'Track not found (it may have been deleted).';
    if (r.status === 409) return 'A track with this name already exists. Choose another name.';
    if (r.status >= 500 || r.status === 502 || r.status === 504) return `Server unreachable or server error (${r.status}).`;
    try {
      const problem = (await r.json()) as { title?: string; detail?: string; errors?: Record<string, string[]> };
      const details = problem.errors ? Object.values(problem.errors).flat().join(' ') : problem.detail;
      return details || problem.title || `Error ${r.status}`;
    } catch {
      return `Error ${r.status}`;
    }
  }
}
