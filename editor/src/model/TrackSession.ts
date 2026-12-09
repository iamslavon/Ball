import type { LevelDef } from '@shared/levels/LevelDef';
import type { AdminTrackDetails, TracksApi } from '../api/TracksApi';
import type { TrackEditor } from './TrackEditor';
import { emptyTrack, toDoc, toLevelDef } from './TrackDoc';

export interface TrackStatus {
  /** Server id; null until first saved. */
  readonly id: number | null;
  readonly dirty: boolean;
  readonly published: boolean;
}

/** Which stored track is open, whether it has unsaved changes, and saving/publishing it. */
export class TrackSession {
  private id: number | null = null;
  private published = false;
  private savedJson: string;

  constructor(
    private readonly editor: TrackEditor,
    private readonly api: TracksApi,
  ) {
    this.savedJson = this.json();
  }

  get status(): TrackStatus {
    return { id: this.id, dirty: this.json() !== this.savedJson, published: this.published };
  }

  createNew(name: string): void {
    this.open(null, toDoc({ ...emptyTrack(name) }), false);
  }

  /** A track definition (e.g. an imported file) as a starting point: it becomes a new, unsaved track. */
  openTemplate(def: LevelDef): void {
    this.open(null, toDoc(def), false);
    this.savedJson = ''; // not on the server yet
  }

  async openStored(id: number): Promise<void> {
    const t = await this.api.get(id);
    this.open(t.id, toDoc({ ...(JSON.parse(t.definition) as LevelDef), name: t.name }), t.isPublished);
  }

  /** Creates the track on the server the first time, updates it after that. */
  async save(): Promise<void> {
    const def = toLevelDef(this.editor.doc);
    const json = JSON.stringify(def);
    const saved = this.id === null ? await this.api.create(def.name, json) : await this.api.update(this.id, def.name, json);
    this.accept(saved);
  }

  /** Saves, then makes this version the one players get. */
  async publish(): Promise<void> {
    await this.save();
    this.accept(await this.api.publish(this.id!));
  }

  /** The track as a JSON file (export). */
  json(): string {
    return JSON.stringify(toLevelDef(this.editor.doc), null, 2);
  }

  /** A track from a JSON file: like a template, it is new until saved. */
  importJson(text: string): void {
    const def = JSON.parse(text) as LevelDef;
    if (typeof def !== 'object' || !def || !Array.isArray(def.platforms) || !Array.isArray(def.gates) || !def.start) {
      throw new Error('This is not a track file (no platforms, gates or start).');
    }
    this.openTemplate({ ...def, name: def.name || 'Imported track' });
  }

  private open(id: number | null, doc: ReturnType<typeof toDoc>, published: boolean): void {
    this.id = id;
    this.published = published;
    this.editor.load(doc);
    this.savedJson = this.json();
  }

  private accept(saved: AdminTrackDetails): void {
    this.id = saved.id;
    this.published = saved.isPublished;
    this.savedJson = this.json();
  }
}
