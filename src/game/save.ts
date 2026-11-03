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
  /** Gold (see game/wallet.ts), and the reading room's things bought with it (see core/keepsakes.ts). */
  gold: number;
  keepsakes: string[];
  /** Words already paid for in chapters being played for the first time, by chapter id. */
  earned: Record<string, string[]>;
  /** Chapters that have paid for being finished: never again, even after starting the book over. */
  paid: string[];
  /** The characters met (their names found), each paying once. */
  met: string[];
  /** The paid shelves the player owns (see SHELVES in core/books.ts). */
  shelves: string[];
  /**
   * `accent`: the narrator's voice, American or British (see VOICES in src/narration). `seenHelp`: the
   * first chapter's guide is done. `lastBook`: the book last opened, which the shelf offers to continue.
   */
  settings: { sound: boolean; seenHelp: boolean; clue: Clue; accent: Accent; lastBook?: string };
}

/**
 * What the player reads to find the words: the chapter's passage, unmarked (the hidden words are
 * somewhere in it), or the old list of the words themselves. Kept as a choice while both are playtested.
 */
export type Clue = 'passage' | 'list';

import type { Accent } from '../narration/index.ts';
import { keepStored, restoreStored } from '../native.ts';

const KEY = 'pages-and-pieces:v1';

const defaults = (): SaveData => ({
  version: 1,
  levels: {},
  gold: 0,
  keepsakes: [],
  earned: {},
  paid: [],
  met: [],
  shelves: [],
  settings: { sound: true, seenHelp: false, clue: 'passage', accent: 'american' },
});

export const emptyProgress = (): LevelProgress => ({ found: [], done: false, misses: 0, hints: 0 });

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const data = JSON.parse(raw) as { version?: number; levels?: Record<string, { done?: boolean }>; settings?: Partial<SaveData['settings']>; shelves?: unknown } & Partial<
      Record<'gold' | 'keepsakes' | 'earned' | 'paid' | 'met', unknown>
    >;
    if (data.version !== 1) return defaults();
    // Older saves also kept the words found in unfinished chapters: only the finished ones stay.
    const levels: SaveData['levels'] = {};
    for (const [id, p] of Object.entries(data.levels ?? {})) if (p?.done) levels[id] = { done: true };
    const { sound, seenHelp, clue, accent, lastBook } = { ...defaults().settings, ...data.settings };
    const shelves = Array.isArray(data.shelves) ? data.shelves.filter((s): s is string => typeof s === 'string') : [];
    const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
    const earned: SaveData['earned'] = {};
    if (data.earned && typeof data.earned === 'object') for (const [id, words] of Object.entries(data.earned)) earned[id] = strings(words);
    // A save from before gold: its finished chapters count as paid, so they don't pay again.
    const paid = data.paid === undefined ? Object.keys(levels) : strings(data.paid);
    const gold = typeof data.gold === 'number' && data.gold >= 0 ? Math.floor(data.gold) : 0;
    return { version: 1, levels, gold, keepsakes: strings(data.keepsakes), earned, paid, met: strings(data.met), shelves, settings: { sound, seenHelp, clue: clue === 'list' ? 'list' : 'passage', accent: accent === 'british' ? 'british' : 'american', ...(typeof lastBook === 'string' ? { lastBook } : {}) } };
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
