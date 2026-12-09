/** A player's best race time on a track, in milliseconds. */
export interface BestTime {
  readonly trackId: number;
  readonly timeMs: number;
  readonly achievedAt: string;
}

export interface SubmitTimeResult {
  /** Whether the submitted time became the new best. */
  readonly improved: boolean;
  readonly best: BestTime;
}

/** The backend's best-time endpoints (`/api/me/best-times/{trackId}`); all need the player's access token. */
export class BestTimesApi {
  constructor(private readonly baseUrl: string) {}

  /** Null if the player has not finished this track yet. */
  async get(accessToken: string, trackId: number): Promise<BestTime | null> {
    const response = await fetch(this.url(trackId), { headers: { Authorization: `Bearer ${accessToken}` } });
    if (response.status === 404) return null;
    return BestTimesApi.json(response);
  }

  async submit(accessToken: string, trackId: number, timeMs: number): Promise<SubmitTimeResult> {
    const response = await fetch(this.url(trackId), {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ timeMs }),
    });
    return BestTimesApi.json(response);
  }

  private url(trackId: number): string {
    return `${this.baseUrl}/api/me/best-times/${trackId}`;
  }

  private static async json<T>(response: Response): Promise<T> {
    if (!response.ok) throw new Error(`Best time request failed: ${response.status}`);
    return (await response.json()) as T;
  }
}
