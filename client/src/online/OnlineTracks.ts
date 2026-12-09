import type { LevelDef } from '@shared/levels/LevelDef';
import type { PublishedTracksApi } from './PublishedTracksApi';

/** A track from the backend: its id there (for saving times) and its layout. */
export interface OnlineTrack {
  readonly id: number;
  readonly level: LevelDef;
}

/** Loads the published tracks, in the backend's order. */
export class OnlineTracks {
  constructor(private readonly api: PublishedTracksApi) {}

  /** Null if the backend can't be reached (offline, server down). */
  async load(): Promise<OnlineTrack[] | null> {
    try {
      const summaries = await this.api.list();
      const details = await Promise.all(summaries.map((s) => this.api.details(s.id)));
      return details.flatMap((d) => {
        const level = OnlineTracks.parse(d.definition, d.name);
        return level ? [{ id: d.id, level }] : [];
      });
    } catch (e) {
      console.warn('Tracks unavailable', e);
      return null;
    }
  }

  /** The stored name wins over the one inside the definition (tracks are renamed in the editor). Unusable definitions are skipped. */
  private static parse(definition: string, name: string): LevelDef | null {
    try {
      const level = JSON.parse(definition) as LevelDef;
      if (typeof level?.start !== 'object' || !Array.isArray(level.platforms) || !Array.isArray(level.gates)) return null;
      return { ...level, name };
    } catch {
      return null;
    }
  }
}
