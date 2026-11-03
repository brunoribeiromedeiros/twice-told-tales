import { KEEPSAKES, keepsake, type Keepsake } from '../core/keepsakes.ts';
import type { SaveData } from './save.ts';

/**
 * Gold: earned by playing, never lost. Nothing rates how a chapter was played; every word found
 * pays, and so does meeting a character, finishing a chapter and finishing a book. Each pays once:
 * a chapter played again earns nothing more. Gold buys hints and things for the reading room.
 */
export const GOLD = {
  word: 5,
  /** The first time a character's name is found, in any chapter. */
  meet: 15,
  chapter: 25,
  book: 200,
  /** Each step of a hint; free when the player has less. */
  hint: 10,
} as const;

export type Reward = { kind: 'word' | 'meet' | 'chapter' | 'book'; gold: number; name?: string };

export class Wallet {
  private readonly listeners = new Set<(gold: number) => void>();

  private readonly save: SaveData;
  private readonly persist: () => void;

  constructor(save: SaveData, persist: () => void) {
    this.save = save;
    this.persist = persist;
  }

  get gold(): number {
    return this.save.gold;
  }

  /** Calls `fn` with the balance now and on every change; returns how to stop. */
  watch(fn: (gold: number) => void): () => void {
    this.listeners.add(fn);
    fn(this.gold);
    return () => this.listeners.delete(fn);
  }

  private change(by: number): void {
    this.save.gold = Math.max(0, this.save.gold + by);
    this.persist();
    this.listeners.forEach((fn) => fn(this.save.gold));
  }

  private pay(rewards: Reward[]): Reward[] {
    const total = rewards.reduce((sum, r) => sum + r.gold, 0);
    if (total) this.change(total);
    return rewards;
  }

  /**
   * A chapter being played for the first time pays for what's found in it. `null` for a chapter
   * finished before: playing it again is for the story, not for gold.
   */
  chapter(id: string, names: readonly string[], bookChapters: readonly string[]): ChapterPurse | null {
    if (this.save.levels[id]?.done || this.save.paid.includes(id)) return null;
    const earned = (this.save.earned[id] ??= []);
    return {
      word: (word) => {
        if (earned.includes(word)) return [];
        earned.push(word);
        const rewards: Reward[] = [{ kind: 'word', gold: GOLD.word }];
        if (names.includes(word) && !this.save.met.includes(word)) {
          this.save.met.push(word);
          rewards.push({ kind: 'meet', gold: GOLD.meet, name: word });
        }
        return this.pay(rewards);
      },
      finish: () => {
        if (!(id in this.save.earned)) return [];
        delete this.save.earned[id];
        // Paid once and for all: starting the book again doesn't pay for it twice.
        this.save.paid.push(id);
        const rewards: Reward[] = [{ kind: 'chapter', gold: GOLD.chapter }];
        if (bookChapters.every((c) => c === id || this.save.levels[c]?.done)) rewards.push({ kind: 'book', gold: GOLD.book });
        return this.pay(rewards);
      },
    };
  }

  /** Pays for a step of a hint: what it cost (nothing when the player can't afford it). */
  hint(): number {
    if (this.gold < GOLD.hint) return 0;
    this.change(-GOLD.hint);
    return GOLD.hint;
  }

  owns(id: string): boolean {
    return this.save.keepsakes.includes(id);
  }

  /** In the shop: furniture always; a book's keepsake once its chapter is finished. */
  available(k: Keepsake): boolean {
    return !k.from || !!this.save.levels[k.from]?.done;
  }

  buy(id: string): boolean {
    const k = keepsake(id);
    if (!k || this.owns(id) || !this.available(k) || this.gold < k.price) return false;
    this.save.keepsakes.push(id);
    this.change(-k.price);
    return true;
  }

  /** The next thing to save up for: the cheapest on sale not yet bought. */
  goal(): Keepsake | undefined {
    return KEEPSAKES.filter((k) => !this.owns(k.id) && this.available(k)).sort((a, b) => a.price - b.price)[0];
  }
}

/** What a chapter played for the first time pays: each word once, then the chapter (and maybe the book). */
export interface ChapterPurse {
  word(word: string): Reward[];
  finish(): Reward[];
}
