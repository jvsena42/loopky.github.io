/* Refreshes the three snapshots the deck pages are built from:
 *
 *   tools/learn-english-decks.json  the English decks, for /learn-english/
 *   tools/public-decks.json         the decks listed in tools/public-decks.mjs
 *   tools/deck-samples.json         the first cards of each, which the pages print
 *
 *   node tools/fetch-decks.mjs
 *   node tools/build-guides.mjs
 *
 * The build never touches the network; this is the one step that does, and it is
 * run by hand when the decks change. It keeps only what the pages show, so the
 * snapshot changes when a title, a description or a card count does, not when the
 * app rewrites a manifest's bookkeeping. Nothing is written unless every deck was
 * read, so a bad connection cannot drop a page.
 */

import { writeFileSync } from 'node:fs';
import { AUTHOR, DECKS_FILE, LANGS, decksFor } from './learn-english.mjs';
import { DECK_PAGES, PUBLIC_DECKS_FILE, SAMPLES_FILE, deckKey } from './public-decks.mjs';

/* The same homeserver discover.js reads. */
const HOMESERVER = 'https://homeserver.pubky.app';

async function get(author, path) {
  const r = await fetch(HOMESERVER + path, { headers: { 'pubky-host': author } });
  if (!r.ok) throw new Error(`${path} -> ${r.status}`);
  return r;
}

/* Six at a time, in order: the homeserver gives a client six connections. */
async function pooled(items, work) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < items.length) { const i = next++; out[i] = await work(items[i]); }
  }));
  return out;
}

const manifest = async (author, id) =>
  (await get(author, `/pub/loopky/decks/${encodeURIComponent(id)}/manifest.json`)).json();
const entry = (id, m) => ({
  id,
  title: m.title,
  description: m.description ?? '',
  card_count: m.card_count,
  front_lang: m.front_lang ?? null,
  back_lang: m.back_lang ?? null,
  tags: m.tags ?? [],
  updated_at: m.updated_at,
});

/* A deck's cards from the top, as [front, back], until `enough` says so. A card that
   is only a picture on either side has nothing to print. */
async function cards(author, id, chunks, enough) {
  const out = [];
  for (const { n } of chunks) {
    const c = await (await get(author, `/pub/loopky/decks/${encodeURIComponent(id)}/cards/${n}.json`)).json();
    for (const { front, back } of c.cards) {
      const pair = [front?.text, back?.text].map((t) => String(t ?? '').trim());
      if (pair[0] && pair[1]) out.push(pair);
    }
    if (enough(out)) break;
  }
  return out;
}

const samples = {};

/* ---- the English decks ---- */

const listing = await (await get(AUTHOR, '/pub/loopky/decks/?shallow=true&limit=500')).text();
const ids = listing.split('\n')
  .map((line) => /\/pub\/loopky\/decks\/([^/\s]+)\/$/.exec(line.trim())?.[1])
  .filter(Boolean)
  .sort();
const decks = (await pooled(ids, async (id) => {
  const m = await manifest(AUTHOR, id);
  if (m.incomplete) { console.warn(`skipped ${id}: still uploading`); return null; }
  return { ...entry(id, m), chunks: m.chunks };
})).filter(Boolean);

/* Each learn-English page prints its big deck's opening phrases, then its words. The
   deck opens with phrases and turns to words at the card for "I". */
const WORDS = 200;
const isWord = ([, back]) => /^[a-z'-]+$/i.test(back);
const split = (all) => {
  const at = all.findIndex(([, back]) => back === 'I');
  return {
    /* The decks grew out of one for Russian speakers, and two phrases still say so. */
    phrases: all.slice(0, Math.max(at, 0)).filter(([, back]) => !/Russia/.test(back)),
    words: all.slice(Math.max(at, 0)).filter(isWord),
  };
};
await pooled(LANGS, async (l) => {
  const lead = decksFor({ decks }, l)[0];
  if (!lead) return;
  const { phrases, words } = split(await cards(AUTHOR, lead.id, lead.chunks, (c) => split(c).words.length >= WORDS));
  samples[`${AUTHOR}/${lead.id}`] = { phrases, words: words.slice(0, WORDS) };
});

/* ---- the decks with a page of their own ---- */

/* A deck of facts is the whole list, which is what people look for; a course is
   printed up to here. */
const FIRST = 100;
const pub = await pooled(DECK_PAGES, async (d) => {
  const m = await manifest(d.author, d.id);
  const most = d.topic === 'knowledge' ? Infinity : FIRST;
  const all = await cards(d.author, d.id, m.chunks, (c) => c.length >= most);
  samples[deckKey(d)] = { cards: all.slice(0, most) };
  return { author: d.author, ...entry(d.id, m) };
});

const write = (file, data) => writeFileSync(new URL(`../${file}`, import.meta.url), data + '\n');
write(DECKS_FILE, JSON.stringify({ author: AUTHOR, decks: decks.map(({ chunks, ...d }) => d) }, null, 2));
write(PUBLIC_DECKS_FILE, JSON.stringify({ decks: pub }, null, 2));
/* One card a line, so a changed card is a one-line diff. */
write(SAMPLES_FILE, '{\n' + Object.keys(samples).sort().map((k) => `${JSON.stringify(k)}: {\n` +
  Object.entries(samples[k]).map(([name, list]) => `${JSON.stringify(name)}: [\n${list.map((c) => JSON.stringify(c)).join(',\n')}\n]`).join(',\n') +
  '\n}').join(',\n') + '\n}');
console.log(`${decks.length} English decks and ${pub.length} deck pages written. Now run: node tools/build-guides.mjs`);
