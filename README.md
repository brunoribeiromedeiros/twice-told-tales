# Twice Told Tales

**A word puzzle that retells classic books, one illustrated chapter at a time.**

Read a short scene from *A Christmas Carol*, *Pride and Prejudice* or *Jane Eyre*, then find its key words hidden in a grid of letter tiles. Each word you trace uncovers a piece of the chapter's original illustration underneath, until the whole picture lifts off the board.

**[▶ Play it in your browser](https://brunoribeiromedeiros.github.io/twice-told-tales/)**: no sign-up, it works on a phone.

![The shelf: the game's first screen, the books on their shelves](docs/media/shelf.jpg)

## How it plays

1. **Read the scene.** A few lines retell the chapter in plain modern English, keeping the book's best-known lines. The words to find are marked in it. It can be read aloud too, word by word.
2. **Trace the words.** Every letter belongs to exactly one word. Words never cross or run diagonally, but they bend into L, Z and square shapes, like Tetris pieces. Stuck? The bulb lights a word's first letter, then its whole path. For more of a challenge, turn off *Mark the words to find* in the menu: the hidden words are then left for you to spot in the scene.
3. **Uncover the picture.** Each word found clears its piece of the board and shows that part of the illustration. When the last one falls into place, the finished plate lands on a desk beside the scene, and the next chapter opens.

![A chapter part-way through: the words to find marked in the passage, three of them found, their pieces of the illustration showing on the board](docs/media/chapter.jpg)

| The shelf | A chapter | Chapter done | A book's chapters |
|---|---|---|---|
| ![](docs/media/shelf-mobile.jpg) | ![](docs/media/chapter-mobile.jpg) | ![](docs/media/desk-mobile.jpg) | ![](docs/media/chapters-mobile.jpg) |

Finished chapters collect into **your edition** of the book: the scenes and their pictures, to read through from the start. Press and hold any word to see **what it means**, as on a Kindle. Nothing is scored or timed: no stars, no lives, no currency. The game is about reading the story again.

## The books

Seven books, 168 chapters, every text and picture in the public domain:

- **A Christmas Carol** (Charles Dickens, 1843): 16 scenes, with Arthur Rackham's 1915 colour plates and drawings.
- **Pride and Prejudice** (Jane Austen, 1813): 41 chapters, with Hugh Thomson's 1894 illustrations and C. E. Brock's from 1895.
- **Austen's Shelf**: **Persuasion** (17 scenes; Brock and Thomson), **Emma** (24; Thomson and Brock) and **Sense and Sensibility** (25; Thomson).
- **The Heroines**: **Jane Eyre** (15 scenes; F. H. Townsend, 1897) and **Little Women** (30 scenes, with *Good Wives*; Frank T. Merrill, 1880).

A kids' edition, *Alice's Adventures in Wonderland* (Tenniel's coloured *Nursery "Alice"*) and *The Three Little Pigs* (L. Leslie Brooke, for ages 6+, with small boards and words that bend once at most), is a preview: `npm run dev` shows it, and so does a build made with `VITE_KIDS_EDITION=true` (`src/levels/catalog.ts`).

## Under the hood

- **A puzzle generator with one answer.** Each chapter is written as a passage with its `{WORDS}` marked. The generator lays them out at random and keeps only boards where every word can be traced in exactly one place, preferring the bendiest. Young readers' books get straighter words that read forwards (`src/core/generate.ts`, `npm run levels:generate`).
- **The picture as the reward.** Each word's cells cut its own piece of the plate. Old page scans are cropped and whitened in the browser, and coloured plates keep their colours (`src/ui/picture.ts`).
- **Read aloud.** Every scene is recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open text-to-speech model, in an American and a British voice. Word timings let the passage light up as it's read ([docs/narration.md](docs/narration.md)).
- **A dictionary built from WordNet**, with hand-written notes where a modern sense would mislead (Austen's *engaged*, the Carol's *spirits*).
- **It behaves like an app.** Each screen has its own bar, the back button steps out one screen at a time, page turns between screens, haptics, sound made with the Web Audio API, and type that ships with the game. It also builds as an Android and iOS app with Capacitor ([docs/app.md](docs/app.md)).
- **A paper edition.** The same chapters print as A5 book spreads or loose A4 sheets (`book.html`, `print.html`).
- **No framework.** TypeScript, Vite and plain DOM, with Vitest checking every chapter (each word fits, each board has a single answer, names appear in the story before they're hidden).

## Running it

```bash
npm install
npm run dev
```

- `npm test`: core tests, plus validation of every chapter
- `npm run build`: production build in `dist/`
- `npm run deploy`: build and publish `dist/` to the `gh-pages` branch
- `node scripts/capture-media.ts`: the README's screenshots, from a running `npm run preview -- --port 5183`
- `npm run app:sync`: build and copy the game into the Android and iOS projects ([docs/app.md](docs/app.md))

The build ships only the pictures the game shows (`scripts/prune-art.ts`).

A link can set the game up, e.g. for playtests. The choice is kept as if made in the menu:

| Link | Sets |
|---|---|
| `?mode=words` | the words to find are marked in the passage (the default) |
| `?mode=story` | the passage is unmarked: spotting the hidden words is part of the puzzle |
| `?voice=american` / `?voice=british` | the narrator |

They combine: `https://brunoribeiromedeiros.github.io/twice-told-tales/?mode=words&voice=british`.

### Dictionary

As on a Kindle, pressing and holding any word of a scene (or right-clicking it) shows what it means, on the chapter's screen, in the full-screen reader and in the player's edition. `npm run dictionary` builds `public/dictionary.json` from every passage word: meanings from [WordNet 3.0](https://wordnet.princeton.edu/) (its licence ships as `public/licenses/wordnet.txt`), with hand-written notes in `scripts/glossary.ts` where WordNet's sense would mislead in the scene (Austen's *engaged*, the Carol's *spirits*, Alice's *tarts*). Run it again after changing passages; a test fails until you do. It needs a small Python environment once (see the top of `scripts/dictionary.ts`).

## Paper edition

Two printable prototypes, built from the same chapters:

- `book.html`: the book, shown as open spreads (each PDF page is two book pages side by side). Its pages are A5, so a spread prints on one A4 sheet in landscape; `size=large` makes them 19 × 23.5 cm. A chapter takes two spreads. First the scene with its blanks on the left, facing its grid on the right, so you read and search without turning. Then, overleaf, the whole scene on the left, facing the illustration on the right: the right-hand page is where the eye lands after a turn, and the picture's back is text, not a grid, so it never shows through while solving. Front matter (Thomson's 1894 title page facing ours, how to play), a part opening per volume, answers and notes at the back.
- `print.html`: loose A4 sheets for a home printer. One sheet per chapter, the puzzle on the front and its reward overleaf (print double-sided).

How much help a page gives is set in the toolbar (and kept in the URL): the word list shown, upside down at the foot, or only at the back (`list=above|foot|back`); one word per scene already written in and shaded on the grid (`given=1`); every word's first letter (`firsts=1`); start dots on the grid (`dots=1`). `levels=1-4` picks the chapters. Ready-made PDFs of the first four chapters are in `docs/print/` (the A5 book and the A4 sheets), each in two versions: A with the word list, B with story clues (list upside down, one word given, first letters).

## Chapters

Chapters are described in `scripts/level-specs.ts`: book, chapter number, title, grid size and the passage. Each `{WORD}` in the passage is a word to find, and their letters must add up to rows × cols exactly. The generator lays them out:

```bash
npm run levels:generate              # all chapters
npm run levels:generate -- 3 --seed 7   # redo only the third, with another layout
npm run levels:check -- emma            # letters against grid size, and words inside other words
```

It randomizes layouts and only accepts grids where each word can be traced in **exactly one place**. It keeps the bendiest valid layout; for a book marked `young`, it instead allows one bend per word at most and prefers words that read forwards and straight. Pick a grid shape close to the illustration's, so the reveal crops as little of it as possible. Most chapters use 6×7 to 7×8; on phones, 8 columns is the practical limit. A picture that is a scan of a whole page takes a `crop` (fractions of the image) to keep only the drawing.

Books are listed in `src/core/books.ts`, in shelf order, each with its cover picture (one no chapter reveals) and a line for the shelf. Chapter files are numbered across the whole shelf, a book at a time, in the order the books were added (`01`–`41` Pride and Prejudice, then Alice, the Pigs, A Christmas Carol, Persuasion, Emma, Sense and Sensibility, Jane Eyre, Little Women), so `levels:generate -- 42` is Alice's first scene. Files are numbered with three digits (`001-…`), since there are more than 99. A new book goes at the end of `SPECS`; its place on the shelf comes from `BOOKS`. A layout depends only on its scene's id, so inserting scenes into a book renumbers the files after it but leaves their boards as they were.

## Languages

All interface text goes through `t()` in `src/i18n/`. To add a language, add a catalog next to `en.ts` with the same keys. Counted messages use `_one` / `_other` keys, picked by `Intl.PluralRules`.

Book content (passages, and the words in the grid) is per language too. A translated chapter needs its own grid, because the words to find change.

## Rights

Only public-domain texts and illustrations: Austen's and Carroll's texts and the old folk tale; Thomson's 1894 drawings (he died in 1920), Brock's 1895 drawings (he died in 1938), Tenniel's 1865 drawings (he died in 1914) and Brooke's 1904 pictures (he died in 1940). The game serves its own copies from `public/art/`:

- all of Thomson's edition from Project Gutenberg (ebook #1342: every plate, chapter heading and illustrated initial), plus the Thomson and Brock scans on Wikimedia Commons;
- Tenniel's 42 drawings, from Wikimedia Commons' scans of the 1869 German edition, printed from the original woodblocks (black and white: kept for a printed book), and the 20 he coloured for *The Nursery "Alice"* (1890), whole-page scans on Wikimedia Commons, which the game uses;
- all of Brooke's *Story of the Three Little Pigs* from Project Gutenberg (ebook #18155). Its plates are only about 500 pixels tall; a better scan would sharpen the desk on large screens.

- the dictionary's meanings come from WordNet 3.0, copyright 2006 by Princeton University, free to use and share under its licence (`public/licenses/wordnet.txt`).
- for the books added later: Rackham’s *A Christmas Carol* (1915; he died in 1939, Gutenberg #24022), Thomson’s *Sense and Sensibility* (Gutenberg #21839), Townsend’s *Jane Eyre* (1897; he died in 1920, Gutenberg #1260), Merrill’s *Little Women* (1880; he died in 1936, Gutenberg #37106), and the Thomson and Brock *Persuasion* and *Emma* scans on Wikimedia Commons. Brock’s *Persuasion* plates are only 600 pixels tall there; better scans would sharpen them.

`npm run art:fetch` downloads them all again, and `npm run art:fetch -- tenniel brooke` only some (sources: `thomson`, `brock`, `tenniel`, `nursery`, `brooke`, `rackham`, `persuasion`, `emma`, `sense`, `townsend`, `merrill`). `public/art/catalog.json` records each picture's chapter, caption and source. Page scans are trimmed in the browser with each level's `crop`, and a yellowed black-and-white scan is whitened too; a coloured plate is marked `colour`, so it keeps its colours.
