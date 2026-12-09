/** A published track in the list. */
export interface TrackSummary {
  readonly id: number;
  readonly name: string;
  readonly updatedAt: string;
}

/** A published track; `definition` is JSON in the shared track format. */
export interface TrackDetails extends TrackSummary {
  readonly definition: string;
}

/** The backend's public track endpoints (`/api/tracks`): published tracks only, in their published version. */
export class PublishedTracksApi {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
  ) {}

  list(): Promise<TrackSummary[]> {
    return this.get('/api/tracks');
  }

  details(id: number): Promise<TrackDetails> {
    return this.get(`/api/tracks/${id}`);
  }

  private async get<T>(path: string): Promise<T> {
    const response = await fetch(this.baseUrl + path, { signal: AbortSignal.timeout(this.timeoutMs) });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return (await response.json()) as T;
  }
}
