import { BOOKS } from '../core/books.ts';
import { KEEPSAKES, type Keepsake } from '../core/keepsakes.ts';
import { t } from '../i18n/index.ts';
import type { Wallet } from '../game/wallet.ts';
import { buzz } from '../native.ts';
import { h } from './dom.ts';
import { openModal } from './overlay.ts';
import { ITEM_ART, ROOM_BASE, ROOM_H, ROOM_W, itemPicture } from './room-art.ts';
import type { Sfx } from './sfx.ts';

const COIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#f2c14e" stroke="#3b2b20" stroke-width="2.2"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="#b8862a" stroke-width="1.8"/></svg>';

const coin = (): HTMLElement => {
  const el = h('span', { class: 'coin', 'aria-hidden': 'true' });
  el.innerHTML = COIN;
  return el;
};

/** The player's gold, counting up (or down) as it changes, with a little hop when it does. */
export function goldCounter(wallet: Wallet): { el: HTMLElement; destroy(): void } {
  const value = h('span', { class: 'gold-value' }, '0');
  const el = h('span', { class: 'gold', role: 'status', 'aria-live': 'polite' }, coin(), value);
  let shown: number | null = null;
  let raf = 0;
  const stop = wallet.watch((gold) => {
    el.setAttribute('aria-label', t('gold.label', { gold }));
    if (shown === null) {
      shown = gold;
      value.textContent = String(gold);
      return;
    }
    const from = shown;
    shown = gold;
    el.classList.remove('is-hop');
    void el.offsetWidth;
    el.classList.add('is-hop');
    cancelAnimationFrame(raf);
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 450);
      value.textContent = String(Math.round(from + (gold - from) * k));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
  return { el, destroy: () => (cancelAnimationFrame(raf), stop()) };
}

/** “+5” rising from where gold was earned. */
export function floatGold(amount: number, from: Element, label?: string): void {
  const r = from.getBoundingClientRect();
  const el = h('span', { class: 'gold-float', 'aria-hidden': 'true' }, coin(), `+${amount}`, label ? h('small', {}, label) : '');
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top}px`;
  (from.closest('dialog') ?? document.body).append(el);
  el.addEventListener('animationend', () => el.remove());
}

/** The room as it stands: everything bought in its place, and a spot glowing where something can go. */
function roomPicture(wallet: Wallet, onSpot?: (k: Keepsake) => void): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const room = document.createElementNS(NS, 'svg');
  room.setAttribute('viewBox', `0 0 ${ROOM_W} ${ROOM_H}`);
  room.setAttribute('class', 'room-picture');
  room.setAttribute('role', 'img');
  const owned = KEEPSAKES.filter((k) => wallet.owns(k.id));
  room.setAttribute('aria-label', owned.length ? t('room.has', { things: owned.map((k) => k.name).join(', ') }) : t('room.empty'));
  const under = owned.filter((k) => ITEM_ART[k.id]?.under);
  const over = owned.filter((k) => !ITEM_ART[k.id]?.under);
  // The rug lies on the floor, under whatever stands on it.
  room.innerHTML = ROOM_BASE + under.map((k) => `<g data-item="${k.id}">${ITEM_ART[k.id].svg}</g>`).join('') + over.map((k) => `<g data-item="${k.id}">${ITEM_ART[k.id].svg}</g>`).join('');
  if (onSpot) {
    for (const k of KEEPSAKES) {
      const art = ITEM_ART[k.id];
      if (!art || wallet.owns(k.id) || !wallet.available(k)) continue;
      const [x, y, w, hgt] = art.box;
      const spot = document.createElementNS(NS, 'g');
      spot.setAttribute('class', `room-spot${wallet.gold >= k.price ? ' is-affordable' : ''}`);
      spot.innerHTML = `<circle cx="${x + w / 2}" cy="${y + hgt / 2}" r="7"/><path d="M${x + w / 2 - 3} ${y + hgt / 2} h6 M${x + w / 2} ${y + hgt / 2 - 3} v6"/>`;
      spot.addEventListener('click', (e) => {
        e.stopPropagation();
        onSpot(k);
      });
      room.append(spot);
    }
  }
  return room;
}

export interface RoomOptions {
  wallet: Wallet;
  sfx: Sfx;
}

/**
 * The player's reading room, at the top of the shelf: bare at first (a window, a fire), then
 * furnished with what their gold buys. Tapping it, or a glowing spot, opens the shop.
 */
export class Room {
  readonly el: HTMLElement;
  private readonly frame: HTMLElement;
  private readonly note: HTMLElement;

  private readonly opts: RoomOptions;

  constructor(opts: RoomOptions) {
    this.opts = opts;
    this.frame = h('button', { type: 'button', class: 'room-frame', 'aria-label': t('room.open'), onclick: () => this.openShop() });
    this.note = h('p', { class: 'room-note' });
    const shop = h('button', { type: 'button', class: 'btn btn--primary room-shop', onclick: () => this.openShop() }, t('room.shop'));
    this.el = h('section', { class: 'room', 'aria-label': t('room.title') }, this.frame, h('div', { class: 'room-foot' }, this.note, shop));
    this.draw();
  }

  private draw(placed?: string): void {
    const picture = roomPicture(this.opts.wallet, (k) => this.openShop(k.id));
    if (placed) picture.querySelector(`[data-item="${placed}"]`)?.classList.add('is-placed');
    this.frame.replaceChildren(picture);
    const goal = this.opts.wallet.goal();
    const gold = this.opts.wallet.gold;
    this.note.textContent = !goal
      ? t('room.allBought')
      : gold >= goal.price
        ? t('room.canBuy', { name: goal.name })
        : t('room.saving', { name: goal.name, gold: goal.price - gold });
  }

  /** The shop: the room's furniture, then each book's keepsakes, those still ahead in the story hidden. */
  openShop(focus?: string): void {
    const { wallet, sfx } = this.opts;
    const list = h('div', { class: 'shop' });
    const fill = () => {
      const card = (k: Keepsake) => {
        const owned = wallet.owns(k.id);
        const open = wallet.available(k);
        const short = k.price - wallet.gold;
        const pic = h('span', { class: `shop-pic${open ? '' : ' is-hidden'}` });
        pic.innerHTML = itemPicture(k.id);
        const action = owned
          ? h('span', { class: 'shop-owned' }, t('shop.owned'))
          : !open
            ? h('span', { class: 'shop-later' }, t('shop.later'))
            : h(
                'button',
                {
                  type: 'button',
                  class: `btn shop-buy${short > 0 ? '' : ' btn--primary'}`,
                  disabled: short > 0,
                  onclick: () => {
                    if (!wallet.buy(k.id)) return;
                    sfx.place();
                    buzz('land');
                    this.draw(k.id);
                    fill();
                  },
                },
                coin(),
                String(k.price),
              );
        return h(
          'li',
          { class: `shop-item${owned ? ' is-owned' : ''}`, 'data-id': k.id },
          pic,
          h('div', { class: 'shop-text' }, h('h3', {}, open ? k.name : t('shop.secret')), h('p', {}, open ? k.blurb : t('shop.secretBlurb', { book: BOOKS[k.book ?? '']?.title ?? '' })), short > 0 && open && !owned ? h('p', { class: 'shop-short' }, t('shop.short', { gold: short })) : ''),
          action,
        );
      };
      const groups = [{ title: t('shop.room'), items: KEEPSAKES.filter((k) => !k.book) }, ...[...new Set(KEEPSAKES.flatMap((k) => (k.book ? [k.book] : [])))].map((b) => ({ title: BOOKS[b].title, items: KEEPSAKES.filter((k) => k.book === b) }))];
      list.replaceChildren(...groups.map((g) => h('section', {}, h('h3', { class: 'shop-group' }, g.title), h('ul', { class: 'shop-list' }, ...g.items.map(card)))));
    };
    fill();
    const counter = goldCounter(wallet);
    openModal({
      title: t('shop.title'),
      className: 'modal--shop',
      body: h('div', {}, h('p', { class: 'shop-purse' }, t('shop.purse'), counter.el), list),
      onClose: () => counter.destroy(),
    });
    if (focus) list.querySelector(`[data-id="${focus}"]`)?.scrollIntoView({ block: 'center' });
  }

  destroy(): void {}
}
