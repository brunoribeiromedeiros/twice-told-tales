import { describe, expect, it } from 'vitest';
import { GOLD, Wallet } from '../src/game/wallet.ts';
import type { SaveData } from '../src/game/save.ts';

const fresh = (): SaveData => ({
  version: 1,
  levels: {},
  gold: 0,
  keepsakes: [],
  earned: {},
  paid: [],
  met: [],
  shelves: [],
  settings: { sound: true, seenHelp: true, clue: 'passage', accent: 'american' },
});

describe('Wallet', () => {
  it('pays each word once, a character the first time they are met, and the chapter once', () => {
    const save = fresh();
    const wallet = new Wallet(save, () => {});
    const purse = wallet.chapter('c1', ['SCROOGE'], ['c1', 'c2'])!;
    expect(purse.word('FOG')).toEqual([{ kind: 'word', gold: GOLD.word }]);
    expect(purse.word('FOG')).toEqual([]);
    expect(purse.word('SCROOGE').map((r) => r.kind)).toEqual(['word', 'meet']);
    save.levels.c1 = { done: true };
    expect(purse.finish().map((r) => r.kind)).toEqual(['chapter']);
    expect(purse.finish()).toEqual([]);
    expect(wallet.gold).toBe(GOLD.word * 2 + GOLD.meet + GOLD.chapter);
    // Played again, or started over after erasing the book: nothing more.
    expect(wallet.chapter('c1', ['SCROOGE'], ['c1', 'c2'])).toBeNull();
    delete save.levels.c1;
    expect(wallet.chapter('c1', ['SCROOGE'], ['c1', 'c2'])).toBeNull();
  });

  it('pays for the whole book with its last chapter', () => {
    const save = fresh();
    save.levels.c1 = { done: true };
    const wallet = new Wallet(save, () => {});
    const purse = wallet.chapter('c2', [], ['c1', 'c2'])!;
    purse.word('END');
    expect(purse.finish().map((r) => r.kind)).toEqual(['chapter', 'book']);
  });

  it('charges for hints, but never blocks one', () => {
    const save = fresh();
    save.gold = GOLD.hint + 3;
    const wallet = new Wallet(save, () => {});
    expect(wallet.hint()).toBe(GOLD.hint);
    expect(wallet.hint()).toBe(0);
    expect(wallet.gold).toBe(3);
  });

  it('sells a keepsake only once its chapter is read, and only once', () => {
    const save = fresh();
    save.gold = 1000;
    const wallet = new Wallet(save, () => {});
    expect(wallet.buy('carol-knocker')).toBe(false);
    save.levels['carol-1-the-knocker'] = { done: true };
    expect(wallet.buy('carol-knocker')).toBe(true);
    expect(wallet.buy('carol-knocker')).toBe(false);
    expect(wallet.gold).toBe(940);
    expect(wallet.goal()?.id).toBe('rug');
  });
});
