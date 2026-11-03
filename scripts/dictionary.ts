/**
 * Builds the dictionary a player opens by pressing and holding a word in a scene, as on a Kindle.
 *   npm run dictionary
 *
 * Every word of every passage is looked up in WordNet (Princeton's lexical database, free to use and
 * share; see the licence in docs/dictionary.md) by scripts/dictionary.py, and the hand-written notes
 * in scripts/glossary.ts are laid over it: what an old word meant in its book, where today's sense
 * would mislead. Writes public/dictionary.json, which the game loads the first time a word is held.
 *
 * Also writes .tmp/dictionary/rare.txt: the rarer words with no note yet, to review for one.
 * Needs the dictionary's Python environment once:
 *   uv venv .venv-dict --python 3.12 && uv pip install --python .venv-dict nltk wordfreq
 *   .venv-dict/Scripts/python -c "import nltk; [nltk.download(c) for c in ('wordnet', 'omw-1.4', 'stopwords')]"
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOOKS } from '../src/core/books.ts';
import { endsSentence, passageParts, passageText } from '../src/core/passage.ts';
import type { LevelDef } from '../src/core/types.ts';
import { dictionaryWords, wordsPrint, type DictionaryData, type Note, type Sense } from '../src/core/dictionary.ts';
import { GLOSSARY, NAMES } from './glossary.ts';

const root = join(import.meta.dirname, '..');
const levelsDir = join(root, 'src', 'levels');
const work = join(root, '.tmp', 'dictionary');
const python = join(root, '.venv-dict', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
mkdirSync(work, { recursive: true });

// Every word of the passages, the books it's read in, and whether it's ever written in lower case
// (a word only ever capitalised mid-sentence is a name: Folly the dog, the Crown inn). The two halves
// of a word split at an accent (Ad|èle) aren't words.
const books = new Map<string, Set<string>>();
const lower = new Set<string>();
const capital = new Set<string>();
const names = new Set<string>();
for (const f of readdirSync(levelsDir).filter((f) => f.endsWith('.json'))) {
  const def = JSON.parse(readFileSync(join(levelsDir, f), 'utf8')) as LevelDef;
  const bookNames = BOOKS[def.book].names.map((n) => n.toLowerCase());
  for (const n of bookNames) [n, `${n}s`, `${n}es`].forEach((k) => names.add(k));
  const text = passageText(passageParts(def.story.text, BOOKS[def.book].names));
  for (const { token, key, index } of dictionaryWords(text)) {
    if (/^[a-z]/.test(token)) lower.add(key);
    else if (!endsSentence(text.slice(0, index))) capital.add(key);
    if (!books.has(key)) books.set(key, new Set());
    books.get(key)!.add(def.book);
  }
}
const proper = (w: string) => capital.has(w) && !lower.has(w);
for (const w of NAMES) names.add(w);

const job = join(work, 'words.json');
const looked = join(work, 'entries.json');
writeFileSync(job, JSON.stringify([...books.keys()].sort().map((word) => ({ word, proper: proper(word) }))));
const run = spawnSync(python, ['-I', join(root, 'scripts', 'dictionary.py'), job, looked], { stdio: 'inherit' });
if (run.status !== 0) process.exit(run.status ?? 1);
const found = JSON.parse(readFileSync(looked, 'utf8')) as Record<string, { zipf: number; entry?: { head: string; senses: Sense[] } }>;

// A note is for a word as the passages write it, or for its headword (every form of it).
const heads = new Map([...books.keys()].map((w) => [w, found[w].entry?.head ?? w]));
const known = new Set([...books.keys(), ...heads.values()]);
const unused = [...Object.keys(GLOSSARY), ...NAMES].filter((w) => !known.has(w));
if (unused.length) {
  console.error(`Notes or names for words no passage uses: ${unused.join(', ')}`);
  process.exit(1);
}
const BOOK_IDS = new Set(Object.keys(BOOKS));
for (const [w, note] of Object.entries(GLOSSARY)) {
  if (typeof note !== 'object') continue;
  for (const b of Object.keys(note)) if (b !== '*' && !BOOK_IDS.has(b)) throw new Error(`${w}: no book ${b}`);
  if (!note['*']) throw new Error(`${w}: a note by book needs one for the rest ('*')`);
}

// Entries are shared: every form of a word that reads the same points at one. A name gets no
// entry (WordNet's Westons are a photographer), unless it has a note: the Crown is an inn.
const data: DictionaryData = { forms: {}, entries: [], names: [], print: wordsPrint(books.keys()) };
const index = new Map<string, number>();
const rare: string[] = [];
for (const word of [...books.keys()].sort()) {
  const { zipf } = found[word];
  const note: Note | undefined = GLOSSARY[word] ?? GLOSSARY[heads.get(word)!];
  // A book's names count even at a sentence's start (Topper); other words only if never in lower case.
  const isName = !lower.has(word) && (names.has(word) || (capital.has(word) && !found[word].entry));
  if (isName && !note) {
    data.names.push(word);
    continue;
  }
  const entry = found[word].entry;
  if (!entry && !note) continue;
  // A word only ever written as a name keeps its capital: India, Devonshire.
  const head = entry?.head ?? word;
  const value = { head: proper(word) && head === word ? head[0].toUpperCase() + head.slice(1) : head, senses: note ? [] : entry!.senses, ...(note ? { note } : {}) };
  const json = JSON.stringify(value);
  if (!index.has(json)) {
    index.set(json, data.entries.length);
    data.entries.push(value);
  }
  data.forms[word] = index.get(json)!;
  if (!note && zipf < 3.2) rare.push(`${zipf.toFixed(2)}  ${word}  [${[...books.get(word)!].join(', ')}]  ${entry ? entry.senses.map((s) => s[1]).join(' | ') : '(no entry)'}`);
}

const out = join(root, 'public', 'dictionary.json');
writeFileSync(out, JSON.stringify(data));
writeFileSync(join(work, 'rare.txt'), rare.sort().join('\n') + '\n');
const missing = [...books.keys()].filter((w) => data.forms[w] === undefined && !data.names.includes(w));
console.log(`${Object.keys(data.forms).length} words, ${data.entries.length} entries, ${Object.keys(GLOSSARY).length} notes, ${data.names.length} names → public/dictionary.json`);
console.log(`${missing.length} words without an entry; ${rare.length} rarer words without a note (.tmp/dictionary/rare.txt)`);
