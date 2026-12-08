/**
 * Screenshots for the README, taken by a headless Chrome driven over the DevTools protocol.
 *
 *   npm run build && npm run preview -- --port 5183
 *   node scripts/capture-media.ts [http://localhost:5183/]
 *
 * Each shot starts from its own save (localStorage), plays the game the way a player would
 * (tapping the letters of words along their paths), and writes a JPEG to docs/media/.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const URL_BASE = process.argv[2] ?? 'http://localhost:5183/';
const OUT = 'docs/media';
const PORT = 9333;
const KEY = 'pages-and-pieces:v1';

const CHROMES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p): p is string => !!p);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A chapter's words, as paths of cells, read from its level file. */
function wordsOf(id: string): { text: string; path: number[] }[] {
  const file = readdirSync('src/levels').find((f) => f.endsWith(`-${id}.json`));
  if (!file) throw new Error(`no level ${id}`);
  return JSON.parse(readFileSync(join('src/levels', file), 'utf8')).words;
}

class Page {
  private id = 0;
  private readonly waiting = new Map<number, (v: unknown) => void>();
  private readonly ws: WebSocket;

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(String(e.data));
      if (msg.id && this.waiting.has(msg.id)) {
        this.waiting.get(msg.id)!(msg.error ? Promise.reject(new Error(msg.error.message)) : msg.result);
        this.waiting.delete(msg.id);
      }
    });
  }

  send<T = any>(method: string, params: object = {}): Promise<T> {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((r) => this.waiting.set(id, r as (v: unknown) => void));
  }

  async eval<T = unknown>(expression: string): Promise<T> {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value as T;
  }

  async size(width: number, height: number, mobile: boolean): Promise<void> {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile });
    await this.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  }

  /** Opens the game on a save of its own (none: a new player). */
  async open(save: object | null): Promise<void> {
    await this.send('Page.navigate', { url: URL_BASE });
    await sleep(600);
    await this.eval(`(${save ? `localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(save))})` : 'localStorage.clear()'}, history.replaceState(null, ''), true)`);
    await this.send('Page.reload', {});
    await sleep(1200);
    await this.eval('document.fonts.ready.then(() => true)');
  }

  click(selector: string): Promise<unknown> {
    return this.eval(`(document.querySelector(${JSON.stringify(selector)}).click(), true)`);
  }

  /** Taps the letters of a word one after another, as a player tracing it tap by tap. */
  trace(path: number[]): Promise<unknown> {
    return this.eval(`(() => {
      const b = document.querySelector('.board');
      const tiles = [...b.querySelectorAll('.tile')];
      const r = b.getBoundingClientRect();
      for (const c of ${JSON.stringify(path)}) {
        const t = tiles[c];
        const x = r.left + t.offsetLeft + t.offsetWidth / 2, y = r.top + t.offsetTop + t.offsetHeight / 2;
        for (const type of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true, isPrimary: true }));
      }
      return true;
    })()`);
  }

  async shot(name: string): Promise<void> {
    const { data } = await this.send<{ data: string }>('Page.captureScreenshot', { format: 'png' });
    const jpeg = await sharp(Buffer.from(data, 'base64')).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    writeFileSync(join(OUT, `${name}.jpg`), jpeg);
    console.log(`  ${OUT}/${name}.jpg (${Math.round(jpeg.length / 1024)} kB)`);
  }
}

/** A save with some chapters finished, the guide seen, and the book being read. */
const reading = (book: string, done: string[]) => ({
  version: 1,
  levels: Object.fromEntries(done.map((id) => [id, { done: true }])),
  settings: { sound: false, seenHelp: true, clue: 'passage', accent: 'american', lastBook: book },
});

const CAROL = ['carol-1-humbug', 'carol-1-the-knocker'];
const PLAYING = 'carol-1-marleys-ghost';

async function main(): Promise<void> {
  const chrome = CHROMES.find((p) => existsSync(p));
  if (!chrome) throw new Error('No Chrome found: set CHROME to its path.');
  mkdirSync(OUT, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), 'ttt-capture-'));
  const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  try {
    let targets: { type: string; webSocketDebuggerUrl: string }[] = [];
    for (let i = 0; i < 50 && !targets.length; i++) {
      await sleep(200);
      targets = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json(), () => []);
      targets = targets.filter((t) => t.type === 'page');
    }
    if (!targets.length) throw new Error('Chrome did not start');
    const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    const page = new Page(ws);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    const words = wordsOf(PLAYING);

    for (const [suffix, w, hgt, mobile] of [['', 1280, 820, false], ['-mobile', 390, 844, true]] as const) {
      console.log(mobile ? 'phone' : 'desktop');
      await page.size(w, hgt, mobile);

      // The first screen, for a new player.
      await page.open(null);
      await sleep(900);
      await page.shot(`shelf${suffix}`);

      // A chapter part-way through: three words found, their pieces of the picture showing.
      await page.open(reading('a-christmas-carol', CAROL));
      await page.click('.feature-go');
      await sleep(2600);
      for (const word of words.slice(0, 3)) {
        await page.trace(word.path);
        await sleep(900);
      }
      await sleep(1500);
      await page.shot(`chapter${suffix}`);

      // The rest of its words: the finished picture lifts onto the desk, beside the scene.
      for (const word of words.slice(3)) {
        await page.trace(word.path);
        await sleep(700);
      }
      await sleep(7000);
      await page.shot(`desk${suffix}`);

      // The book's chapters, the finished ones showing their pictures.
      await page.open(reading('a-christmas-carol', [...CAROL, PLAYING, 'carol-1-phantoms', 'carol-2-little-fan', 'carol-2-fezziwig']));
      await page.eval(`(document.querySelectorAll('.book')[1].click(), true)`);
      await sleep(2500);
      // From the top, with the book's title, rather than scrolled to the chapter to play.
      await page.eval(`(document.querySelector('.library').scrollTop = 0, true)`);
      await sleep(600);
      await page.shot(`chapters${suffix}`);
    }
    ws.close();
  } finally {
    proc.kill();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
