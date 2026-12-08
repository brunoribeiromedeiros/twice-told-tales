/**
 * Local persistence (per browser). Only finished chapters are kept: a chapter is either new or
 * done. Words found in an unfinished chapter live in memory while it's open (see App).
 */

/** A chapter being played: the words found so far, by text. */
export interface LevelProgress {
  found: string[];
  done: boolean;
  /** Traces that weren't a word. */
  misses: number;
  /** Hints taken (each step counts). */
  hints: number;
}

export interface LevelRecord {
  done: true;
}

export interface SaveData {
  version: 1;
  /** The finished chapters, by id. */
  levels: Record<string, LevelRecord>;
  /**
   * `accent`: the narrator's voice, American or British (see VOICES in src/narration). `guided`: the
   * books whose first chapter played has had its guide. `clueChosen`: the player (or a link) picked
   * the clue; until then it is the default. `lastBook`: the book last opened, which the shelf offers
   * to continue.
   */
  settings: { sound: boolean; guided: string[]; clue: Clue; clueChosen?: true; accent: Accent; lastBook?: string };
}

/**
 * What the player reads to find the words: the chapter's passage with the words to find marked in
 * it (`list`, the default: quick to pick up), or unmarked (`passage`: the hidden words are somewhere
 * in it, for the player to spot).
 */
export type Clue = 'passage' | 'list';

import type { Accent } from '../narration/index.ts';
import { keepStored, restoreStored } from '../native.ts';

const KEY = 'pages-and-pieces:v1';

const defaults = (): SaveData => ({
  version: 1,
  levels: {},
  settings: { sound: true, guided: [], clue: 'list', accent: 'american' },
});

export const emptyProgress = (): LevelProgress => ({ found: [], done: false, misses: 0, hints: 0 });

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const data = JSON.parse(raw) as { version?: number; levels?: Record<string, { done?: boolean }>; settings?: Partial<SaveData['settings']> };
    if (data.version !== 1) return defaults();
    // Older saves also kept the words found in unfinished chapters: only the finished ones stay.
    const levels: SaveData['levels'] = {};
    for (const [id, p] of Object.entries(data.levels ?? {})) if (p?.done) levels[id] = { done: true };
    const { sound, guided, clue, clueChosen, accent, lastBook } = { ...defaults().settings, ...data.settings };
    // Unmarked words were once the default: only a clue the player picked themselves is kept.
    const chosen = clueChosen === true;
    return {
      version: 1,
      levels,
      settings: {
        sound,
        guided: Array.isArray(guided) ? guided.filter((b): b is string => typeof b === 'string') : [],
        clue: chosen && clue === 'passage' ? 'passage' : 'list',
        ...(chosen ? { clueChosen: true as const } : {}),
        accent: accent === 'british' ? 'british' : 'american',
        ...(typeof lastBook === 'string' ? { lastBook } : {}),
      },
    };
  } catch {
    return defaults();
  }
}

/** In the phone app, brings back the save kept outside the WebView; call before the first loadSave. */
export const restoreSave = (): Promise<void> => restoreStored(KEY);

export function writeSave(data: SaveData): void {
  const raw = JSON.stringify(data);
  keepStored(KEY, raw);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // Storage unavailable (private mode, quota): the game still works for this session.
  }
}
