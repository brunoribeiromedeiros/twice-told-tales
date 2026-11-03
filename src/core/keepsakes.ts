/**
 * What gold buys: things for the player's reading room. Furniture can be bought any time; a book's
 * keepsakes come into the shop as the story reaches them (`from`, a chapter's id), so they never give
 * the story away. Prices rise through a book: its set costs a little less than playing it earns, so
 * there is always gold left for hints. Each item stands in a spot of its own in the room (see
 * src/ui/room.ts, which draws them).
 */
export interface Keepsake {
  id: string;
  name: string;
  /** One line: where it comes from in the story, or what it brings to the room. */
  blurb: string;
  price: number;
  /** A book's keepsake: its book, and the chapter that brings it into the shop. */
  book?: string;
  from?: string;
}

export const KEEPSAKES: Keepsake[] = [
  // The room's furniture: on sale from the start, so the first gold has somewhere to go.
  { id: 'rug', name: 'Hearth rug', blurb: 'Warm under the feet, red as a robin.', price: 40 },
  { id: 'armchair', name: 'Wing armchair', blurb: 'The best seat by the fire, for long chapters.', price: 120 },
  { id: 'lamp', name: 'Reading lamp', blurb: 'Oil and a green shade: light to read by.', price: 90 },
  { id: 'bookcase', name: 'Bookcase', blurb: 'For the stories you have opened.', price: 160 },
  { id: 'clock', name: 'Wall clock', blurb: 'It ticks, and chimes the hours away.', price: 110 },
  { id: 'cat', name: 'Sleeping cat', blurb: 'Curled up on the hearth, and not moving for anyone.', price: 220 },

  // A Christmas Carol.
  { id: 'carol-knocker', name: 'Marley’s knocker', blurb: 'The door knocker that turned into Marley’s face.', price: 60, book: 'a-christmas-carol', from: 'carol-1-the-knocker' },
  { id: 'carol-chain', name: 'Marley’s chain', blurb: 'Cash-boxes, keys and padlocks: forged link by link, in life.', price: 100, book: 'a-christmas-carol', from: 'carol-1-marleys-ghost' },
  { id: 'carol-fiddle', name: 'The fiddler’s fiddle', blurb: 'It played at old Fezziwig’s ball.', price: 150, book: 'a-christmas-carol', from: 'carol-2-fezziwig' },
  { id: 'carol-holly', name: 'Garland of holly', blurb: 'Green and bright, as in the second Spirit’s room.', price: 180, book: 'a-christmas-carol', from: 'carol-3-the-second-spirit' },
  { id: 'carol-pudding', name: 'The Christmas pudding', blurb: 'Mrs. Cratchit’s, blazing in brandy, holly stuck on top.', price: 220, book: 'a-christmas-carol', from: 'carol-3-the-cratchits' },
  { id: 'carol-turkey', name: 'The prize turkey', blurb: 'The one twice the size of Tiny Tim.', price: 280, book: 'a-christmas-carol', from: 'carol-5-christmas-day' },
  { id: 'carol-crutch', name: 'Tiny Tim’s crutch', blurb: 'Laid by the fire: he did not die.', price: 340, book: 'a-christmas-carol', from: 'carol-5-every-one' },
];

export const keepsake = (id: string): Keepsake | undefined => KEEPSAKES.find((k) => k.id === id);
