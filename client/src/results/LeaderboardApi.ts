/** The player's best race time on a track, in milliseconds (one per player and track; together they make up the leaderboard). */
export interface TrackTime {
  readonly trackId: number;
  readonly timeMs: number;
  readonly achievedAt: string;
}

export interface SubmitTimeResult {
  /** Whether the submitted time beat the player's best and replaced it. */
  readonly improved: boolean;
  readonly trackTime: TrackTime;
}

/** The backend's leaderboard endpoints for the signed-in player (`GET /api/leaderboards/me`, `POST /api/leaderboards/{trackId}/me`); all need the access token. */
export class LeaderboardApi {
  constructor(private readonly baseUrl: string) {}

  /** The player's best time on every track they have finished. */
  async myTimes(accessToken: string): Promise<TrackTime[]> {
    const response = await fetch(`${this.baseUrl}/api/leaderboards/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
    return LeaderboardApi.json(response);
  }

  /** Reports a finished race; the backend keeps it only if it beats the player's best. */
  async submit(accessToken: string, trackId: number, timeMs: number): Promise<SubmitTimeResult> {
    const response = await fetch(this.url(trackId), {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ timeMs }),
    });
    return LeaderboardApi.json(response);
  }

  private url(trackId: number): string {
    return `${this.baseUrl}/api/leaderboards/${trackId}/me`;
  }

  private static async json<T>(response: Response): Promise<T> {
    if (!response.ok) throw new Error(`Leaderboard request failed: ${response.status}`);
    return (await response.json()) as T;
  }
}
