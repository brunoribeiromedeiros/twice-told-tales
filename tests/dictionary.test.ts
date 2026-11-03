import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOOKS } from '../src/core/books.ts';
import { dictionaryKey, dictionaryWords, lookUp, wordsPrint, type DictionaryData } from '../src/core/dictionary.ts';
import { passageParts, passageText } from '../src/core/passage.ts';
import type { LevelDef } from '../src/core/types.ts';

const root = join(import.meta.dirname, '..');
const data = JSON.parse(readFileSync(join(root, 'public', 'dictionary.json'), 'utf8')) as DictionaryData;

describe('dictionaryKey', () => {
  it('looks a word up in lower case, without a possessive', () => {
    expect(dictionaryKey('Scrooge’s')).toBe('scrooge');
    expect(dictionaryKey("Darcy's")).toBe('darcy');
    expect(dictionaryKey('Sneered')).toBe('sneered');
    expect(dictionaryKey('don’t')).toBe("don't");
  });
});

describe('lookUp', () => {
  it('finds a word under its headword', () => {
    const found = lookUp(data, 'felt', 'emma');
    expect(found.kind === 'entry' && found.head).toBe('feel');
  });

  it('gives a hand-written note instead of a misleading sense', () => {
    const tarts = lookUp(data, 'tarts', 'alice-in-wonderland');
    expect(tarts.kind === 'entry' && tarts.note).toMatch(/pies/);
    expect(tarts.kind === 'entry' && tarts.senses).toEqual([]);
  });

  it('reads a note for the book: the Carol’s spirits are ghosts, Austen’s are moods', () => {
    const carol = lookUp(data, 'spirits', 'a-christmas-carol');
    const austen = lookUp(data, 'spirits', 'persuasion');
    expect(carol.kind === 'entry' && carol.note).toMatch(/Ghosts/);
    expect(austen.kind === 'entry' && austen.note).toMatch(/mood/);
  });

  it('knows names, plurals and possessives too', () => {
    expect(lookUp(data, 'Scrooge’s', 'a-christmas-carol').kind).toBe('name');
    expect(lookUp(data, 'Westons', 'emma').kind).toBe('name');
  });

  it('has nothing to say of the little words', () => {
    expect(lookUp(data, 'the', 'emma').kind).toBe('none');
  });
});

describe('the dictionary', () => {
  const words = new Set<string>();
  for (const f of readdirSync(join(root, 'src', 'levels')).filter((f) => f.endsWith('.json'))) {
    const def = JSON.parse(readFileSync(join(root, 'src', 'levels', f), 'utf8')) as LevelDef;
    for (const { key } of dictionaryWords(passageText(passageParts(def.story.text, BOOKS[def.book].names)))) words.add(key);
  }

  it('is up to date with the passages: run npm run dictionary after changing them', () => {
    expect(data.print).toBe(wordsPrint(words));
  });

  it('knows most of the passages’ longer words', () => {
    const known = [...words].filter((w) => w.length >= 5 && (data.forms[w] !== undefined || data.names.includes(w)));
    expect(known.length / [...words].filter((w) => w.length >= 5).length).toBeGreaterThan(0.95);
  });

  it('shows no sense unfit for a family game', () => {
    const unfit = data.entries.flatMap((e) => e.senses.map((s) => s[1])).filter((m) => /prostitut|sexual|obscen|genital|slang/i.test(m));
    expect(unfit).toEqual([]);
  });
});
