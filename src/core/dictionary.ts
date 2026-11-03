import { SPOKEN_WORD } from './passage.ts';

/** A sense of a word: its part of speech and meaning, and the word it belongs to when that isn't the headword ("found", of find, can also be to found a city). */
export type Sense = [pos: string, meaning: string, of?: string];

/**
 * A hand-written meaning: what the word means in these old books, where today's sense (or the
 * dictionary's first) would mislead. One for every book, or one per book ('*' for the rest): a
 * Christmas Carol's spirits are ghosts, Austen's are moods.
 */
export type Note = string | Record<string, string>;

/** What the dictionary says of a word. */
export interface Entry {
  /** The word as a dictionary lists it: "sneer" for sneered. */
  head: string;
  /** Its commonest senses, first first (none where a note says it better). */
  senses: Sense[];
  note?: Note;
}

/** public/dictionary.json: each word as the passages write it, and its entry. */
export interface DictionaryData {
  forms: Record<string, number>;
  entries: Entry[];
  /** Words that are names in the stories (Bingley, the Westons, Folly the dog). */
  names: string[];
  /** The passages' words it was built from, as a fingerprint (see wordsPrint): stale when they change. */
  print: string;
}

/** What holding a word shows. */
export type Definition =
  | { kind: 'entry'; head: string; note?: string; senses: Sense[] }
  | { kind: 'name' }
  | { kind: 'none' };

/**
 * How a passage word is looked up: lower case, straight apostrophes, without a possessive ’s
 * (Scrooge’s is Scrooge). Empty for what's not a word.
 */
export function dictionaryKey(token: string): string {
  return token
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/'s$/, '')
    .replace(/[^a-z']/g, '');
}

/**
 * A passage's words for the dictionary, where they stand: every spoken word, except the halves of
 * one split at an accent (Ad|èle), which aren't words.
 */
export function* dictionaryWords(text: string): Generator<{ token: string; key: string; index: number }> {
  for (const m of text.matchAll(SPOKEN_WORD)) {
    const end = m.index + m[0].length;
    if (/\p{L}/u.test(text[m.index - 1] ?? '') || /\p{L}/u.test(text[end] ?? '')) continue;
    const key = dictionaryKey(m[0]);
    if (key) yield { token: m[0], key, index: m.index };
  }
}

/** A short fingerprint of a set of words (FNV-1a over them, sorted). */
export function wordsPrint(words: Iterable<string>): string {
  let hash = 0x811c9dc5;
  for (const ch of [...new Set(words)].sort().join(' ')) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/** The note for a book. */
export function noteFor(note: Note | undefined, book: string): string | undefined {
  if (note === undefined || typeof note === 'string') return note;
  return note[book] ?? note['*'];
}

export function lookUp(data: DictionaryData, token: string, book: string): Definition {
  const key = dictionaryKey(token);
  const at = data.forms[key];
  if (at !== undefined) {
    const e = data.entries[at];
    const note = noteFor(e.note, book);
    if (note || e.senses.length) return { kind: 'entry', head: e.head, note, senses: e.senses };
  }
  return data.names.includes(key) ? { kind: 'name' } : { kind: 'none' };
}
