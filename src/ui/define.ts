import { BOOKS } from '../core/books.ts';
import { lookUp, type DictionaryData, type Definition } from '../core/dictionary.ts';
import { t } from '../i18n/index.ts';
import { buzz } from '../native.ts';
import { h } from './dom.ts';

/**
 * The dictionary, as on a Kindle: press and hold a word of a scene (or right-click it) and a card
 * says what it means. Tapping a word already does something (open the reader, read from there), so
 * holding is what looks it up; the tap that ends the hold is swallowed.
 */

const HOLD_MS = 450;
/** A finger that moves this far is scrolling, not holding. */
const SLOP_PX = 10;

let data: Promise<DictionaryData> | null = null;
/** The words (public/dictionary.json, built by `npm run dictionary`), loaded the first time one is held. */
const dictionary = () =>
  (data ??= fetch('dictionary.json')
    .then((r) => {
      if (!r.ok) throw new Error(`dictionary: ${r.status}`);
      return r.json() as Promise<DictionaryData>;
    })
    .catch((error: unknown) => {
      data = null; // try again on the next hold
      throw error;
    }));

/** Lets words be held to look them up, in the book they're from. */
export function holdToDefine(words: readonly HTMLElement[], book: string): void {
  for (const el of words) {
    let timer = 0;
    let start: { x: number; y: number } | null = null;
    let shown = false;
    const cancel = () => {
      clearTimeout(timer);
      start = null;
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      shown = false;
      start = { x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => {
        shown = true;
        start = null;
        swallowClick();
        void define(el, book);
      }, HOLD_MS);
    });
    el.addEventListener('pointermove', (e) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP_PX) cancel();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => el.addEventListener(type, cancel));
    // A right-click, or a phone's own long-press menu: the card instead.
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      cancel();
      if (!shown) void define(el, book);
      shown = false;
    });
  }
}

/** The click a hold ends with isn't a tap. */
function swallowClick(): void {
  const stop = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
    done();
  };
  const done = () => {
    window.removeEventListener('click', stop, true);
    clearTimeout(timer);
  };
  window.addEventListener('click', stop, true);
  const timer = window.setTimeout(done, 1500);
}

let current: { layer: HTMLElement; word: HTMLElement; off: () => void } | null = null;

/** Closes the card, if one is open. */
export function closeDefinition(): void {
  if (!current) return;
  const { layer, word, off } = current;
  current = null;
  off();
  word.classList.remove('is-looked-up');
  if (layer.matches(':popover-open')) layer.hidePopover();
  layer.remove();
}

async function define(word: HTMLElement, book: string): Promise<void> {
  closeDefinition();
  buzz('light');
  const token = word.textContent ?? '';
  let found: Definition | null = null;
  try {
    found = lookUp(await dictionary(), token, book);
  } catch {
    found = null;
  }
  show(word, card(token, found, book));
}

function card(token: string, found: Definition | null, book: string): HTMLElement {
  const label = t('define.label', { word: token });
  const box = h('div', { class: 'define-card', role: 'dialog', 'aria-label': label });
  if (!found || found.kind !== 'entry') {
    const line = !found ? t('define.failed') : found.kind === 'name' ? t('define.name', { book: BOOKS[book]?.title ?? '' }) : t('define.none');
    box.append(h('p', { class: 'define-head' }, token), h('p', { class: 'define-note define-note--soft' }, line));
    return box;
  }
  const form = token.toLowerCase().replace(/[’']s$/, '');
  box.append(
    h('p', { class: 'define-head' }, found.head, form !== found.head.toLowerCase() ? h('span', { class: 'define-form' }, t('define.from', { word: form })) : null),
  );
  if (found.note) box.append(h('p', { class: 'define-note' }, found.note));
  if (found.senses.length) {
    box.append(
      h(
        'ol',
        { class: 'define-senses' },
        ...found.senses.map(([pos, meaning, of]) =>
          h('li', {}, h('i', { class: 'define-pos' }, pos), of ? h('b', { class: 'define-of' }, `${of}: `) : null, meaning),
        ),
      ),
    );
  }
  return box;
}

/**
 * Shows the card by the word: below it, or above when there's no room. It sits in the top layer (a
 * popover), so it shows over the reader's dialog too; anywhere else closes it, without the tap
 * reaching what's beneath.
 */
function show(word: HTMLElement, box: HTMLElement): void {
  const layer = h('div', { class: 'define-layer' }, box);
  const popover = 'showPopover' in layer;
  if (popover) layer.setAttribute('popover', 'manual');
  (word.closest('dialog') ?? document.body).append(layer);
  if (popover) layer.showPopover();
  word.classList.add('is-looked-up');

  const place = () => {
    const r = word.getBoundingClientRect();
    const w = box.offsetWidth;
    const hgt = box.offsetHeight;
    const left = Math.min(Math.max(16, r.left + r.width / 2 - w / 2), window.innerWidth - 16 - w);
    const below = r.bottom + 10;
    const top = below + hgt <= window.innerHeight - 16 ? below : Math.max(16, r.top - 10 - hgt);
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
  };
  place();

  const onLayer = (e: Event) => {
    if (box.contains(e.target as Node)) return;
    e.stopPropagation();
    closeDefinition();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    // Before the reader's dialog takes it as its own close.
    e.preventDefault();
    e.stopPropagation();
    closeDefinition();
  };
  layer.addEventListener('click', onLayer);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', closeDefinition);
  window.addEventListener('popstate', closeDefinition);
  const parent = word.closest('dialog');
  parent?.addEventListener('close', closeDefinition);
  current = {
    layer,
    word,
    off: () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', closeDefinition);
      window.removeEventListener('popstate', closeDefinition);
      parent?.removeEventListener('close', closeDefinition);
    },
  };
}
