# loopky.github.io

The landing page for [Loopky](https://github.com/jvsena42/loopky), a flashcards app
with spaced repetition. Static HTML, CSS and JavaScript. No build step: GitHub Pages
serves this repository as it is.

## What is here

```
index.html            the landing page
deck/index.html       where a shared deck link lands
profile/index.html    where a shared profile link lands
recap/index.html      where a shared yearly recap lands
dashboard/index.html  adoption numbers, read live from Nexus and the homeserver;
                      noindex, unlinked, kept out of the sitemap
.well-known/assetlinks.json  lets Android open those links in the app
.well-known/apple-app-site-association  the same for iOS
assets/css/style.css  the app's own palette, from LoopkyColors.kt
assets/js/i18n.js     copy in the 11 languages the app ships
assets/js/discover.js the live Discover feed, and the deck and profile reads
assets/js/app.js      language switching, filtering, rendering
assets/js/link.js     the deck and profile pages
assets/js/recap-core.js  the recap's arithmetic, the same rules as the app's
assets/js/recap.js    the recap page: what it reads and how it draws it
assets/img/           icon, screenshots, share image
anki-alternative/ … faq/   the guide pages in English, one per kind of learner
pt-br/ es/ fr/ de/ it/ ja/ ko/ vi/ zh-hans/ zh-hant/
                      the same guides in the other ten languages
decks/                a page for each deck chosen in tools/public-decks.mjs, cards included
assets/js/apkg.js     the .apkg converter on /open-apkg-file/
tools/guides/*.json   the guides' words, one file per language
tools/build-guides.mjs  builds the guide pages and sitemap.xml from them
assets/img/guides/    app screenshots the guides show
assets/img/badges/    the stores' own badges, one per language (Apple Marketing Tools,
                      Google Play's badge generator); alt text is the badge's words
privacy/ terms/ support/  the privacy policy, the terms and the support page, English only
tools/legal/*.md      their text; privacy.md and terms.md are copies from the app repository
tools/legal.mjs       turns that Markdown into the three pages
tools/sync-legal.mjs  refreshes the two copies, and reports when they have drifted
llms.txt              a summary of Loopky for language models
llms-full.txt         every guide as plain text, for language models
tools/featured-decks.json  the decks Discover ships in its markup, a snapshot
tools/fetch-featured.mjs   refreshes that snapshot from the network
tools/check.mjs       the pre-flight CI runs
tools/layout-check.mjs  fails if the page scrolls sideways
tools/a11y-check.mjs  accessibility, from Chrome's own accessibility tree
tools/stamp-assets.mjs  content hashes on the asset URLs
tools/set-site-url.mjs  moves every published URL at once
```

## The Discover section is live

It is a port of `DiscoveryRepositoryImpl.decksByTagGlobalPage`, the app's global
browse, and it reads what that reads. Two public sources, both CORS-open and both
unauthenticated:

- **[Pubky Nexus](https://nexus.pubky.app)** answers which URIs carry the
  `loopky-deck` label, via `/v0/stream/resources`. That is all it answers: a deck
  manifest is a generic resource to the indexer, so there is no title in there. The
  stream is not scoped to an app: Nexus answers `app=` with a 400 since
  [pubky-nexus#1129](https://github.com/pubky/pubky-nexus/pull/1129), so it returns
  anything anyone labelled `loopky-deck`, web URLs included, and the page keeps only
  URIs shaped `pubky://{author}/pub/loopky/decks/{id}/manifest.json`.
- **The homeserver** serves the manifest itself over plain HTTPS. A deck's `pubky://`
  address names a homeserver and a path, and the homeserver takes the pubky in a
  `pubky-host` query parameter. It takes a `pubky-host` header too, but that is a
  custom header, so every read carrying it would need a CORS preflight first. Title,
  card count, topics and cover all live here. This is the app's
  `deckRepository.fetchRemote`, and the reason the page can show a real card count
  next to a real title.

That is a few hundred requests, one manifest per deck, so the walk waits until
Discover is about to scroll into view (1200px ahead). Until then the grid shows the
featured snapshot the page was built with, and a visitor who never reaches Discover
sends nothing. Author names come from Nexus `POST /v0/stream/users/by_ids`, a hundred
per request, rather than one `/v0/user` read per author. Nexus has nothing that
returns the manifests themselves, so those stay one read each.

The finished list is kept in `localStorage`: for 15 minutes it stands in for a walk, and
for a week it is what the grid shows while a new walk runs. A walk that missed decks is
shown but not kept.

Both servers speak HTTP/1.1, so a browser holds six connections to each and no more.
Asking for more at once does nothing; only fewer requests make these pages faster. The
dashboard works the same way: one `/pub/` listing per account in place of a listing per
folder, names and self-tags from `users/by_ids`, and tag records, whose id is a hash of
what they say, kept in IndexedDB between scans.

Three details are carried over from the app because each one is load-bearing:

- **`skip` advances by the window asked for, never by what came back.** It is an
  offset into the indexer's raw sorted set, and Nexus drops a subject whose details no
  longer resolve, so a page is routinely shorter than the limit with more behind it.
  Only an empty page means the end, and that is counted before the deck filter: a
  page of nothing but other apps' resources has more behind it too.
- **Paging is sorted by timeline, not by tagger count.** The tagger-count ordering
  shifts under paging.
- **A label proves nothing.** Anyone may tag any URI `loopky-deck`, so the URI has to
  parse as a deck manifest, the deck's own author has to be among that label's
  taggers, and the manifest has to fetch and parse. A forged entry is then useless
  rather than merely unlikely.

That last check is also what keeps deleted decks out. The first version of this
section read deck announcements from the post index instead, which was wrong three
ways at once: it found 15 of the 37 published decks, it had covers for 7 of them, and
five of the decks it showed had been deleted by their authors, because a post outlives
the deck it announces. Reading manifests gives all 36 that resolve, 33 covers, and a
card count for every one.

Decks are fetched six at a time and the grid fills as they land. Everything read back
was written by a stranger, so no network value reaches `innerHTML`. If the indexer is
unreachable the section says so, offers a retry, and the rest of the page is
unaffected.

**The grid ships with decks in it.** A reader that runs no script, or a browser
agent that looks before the indexer answers (it can take several seconds), used to
find an empty section. The home pages are now built with a snapshot of the top
twelve decks in `#disc-grid`, between `<!-- featured -->` markers, drawn the way
`app.js` draws a tile. `app.js` keeps them up while the live list loads, replaces
them when it lands, and puts them back if the network cannot be read. The snapshot is
picked by `discover.js` itself, so it passes the same checks and the same ranking as
the live grid. Refresh it by hand now and then:

```shell
node tools/fetch-featured.mjs
node tools/build-guides.mjs
```

**A deck without a picture has none to find.** A cover reaches the web only when its
author published one as an `https://` URL; an emoji cover, or a picture imported as a
blob from an `.apkg`, never leaves the homeserver. Those decks get their emoji on a
tint picked from the deck's own address, so a grid of them reads as a design rather
than as images that failed to load.

**One homeserver is hardcoded.** The app resolves each author's own through pkarr,
which needs a signed-packet parse and a second resolution this page should not carry.
Every account on the network today is on the public homeserver; a deck hosted
elsewhere is left out, the same as one that was deleted. If that stops being a
rounding error, `HOMESERVER` in `assets/js/discover.js` is the line to fix.

## The hero shows the visitor's own platform

The two phones in the hero are Android in the markup, and `data-ios-src` names the iOS
picture of the same screen. A script right under them swaps the pair on an iPhone, an
iPad or a Mac, before either is painted. A Mac still gets both store badges. All four files are 540 by 1200, so nothing moves. An
iPhone screenshot is slightly wider than that, so it is scaled to 1200 high and loses
1% at each side. Replace the four together, or the two platforms drift apart:
`shot-today.webp`, `shot-decks.webp` and their `-ios` twins in `assets/img/`.

The guides do the same for every picture: `tools/build-guides.mjs` gives each one a
`data-ios-src` naming its `-ios.webp` twin in `assets/img/guides/`, so a new screenshot
needs both files. The car pictures (`car-*.webp`) are the exception: Android Auto has no iOS
version, so they have no twin and every visitor sees the same one. Phones are 540 by 1200 on both sides. Tablets are 1280 wide, 800 high
on Android and 960 on an iPad, except the iPad's Today screen, which is cropped to 589.

## Guides, search and AI assistants

The home page is one page in eleven languages, which gives a search engine one
page to rank for everything. The guides give it one page per question people
actually type: *Anki alternative*, *flashcards for language learning*,
*studying while driving*, *flashcards for medical students*, *flashcards for law students* (with each
country's exam named: OAB, CRFPA, Staatsexamen, 司法試験 …), *flashcards for teachers*, *AI flashcard
maker*, *what is spaced repetition*, and a FAQ. The home page links to all of
them from its **Made for how you learn** section.

Each guide is short and visual: a screenshot of the app, a few feature cards, one
or two screenshot-and-text blocks, a table where one helps, and a few questions. They
exist in all eleven languages, each at its own address (`/anki-alternative/`,
`/pt-br/anki-alternative/`, `/ja/anki-alternative/` …) with `hreflang` between them,
because a language that only appears after a script runs is one a search engine
barely sees. The home page's guide links follow the chosen language.

The words live in `tools/guides/{lang}.json` and the layout (which screenshot, which
icon) in `tools/build-guides.mjs`, so a translation cannot move a picture. After
editing either, rebuild:

```shell
node tools/build-guides.mjs
```

That writes every guide page and `sitemap.xml`. `tools/check.mjs` runs the same
build in `--check` mode and fails when the output is stale, and it fails when a
language's JSON drifts from `en.json` (a missing key, a question too few). Adding a
guide means a slug in `tools/guides.mjs`, a layout entry, and the text in all eleven
files. The pages carry no script beyond the theme and the language picker, apart from
the copy button beside a prompt, the prompt builder on `/ai-flashcards/` and the
converter on `/open-apkg-file/`. The builder is the home page's: its ideas, words and
prompt are read from `index.html` and `i18n.js` at build time.

That converter (`assets/js/apkg.js`) reads an Anki `.apkg` in the browser and saves its
text as CSV or TXT. Nothing is uploaded, and the page says so, so keep it that way. It
unpacks the zip and walks the SQLite file itself, with no library. The newest Anki
format is zstd-compressed: it opens where the browser can unpack that, and elsewhere
the page asks for an export with "Support older Anki versions" ticked.

A question asked in some countries only gets a **local guide** instead.
`LOCAL_GUIDES` in `tools/guides.mjs` holds groups of them: one topic, one page per
country, each under the slug people there type, with its words in
`tools/guides/local/{code}.json` and its layout in `LAYOUT` under the group's id. The
pages of a group are each other's `hreflang` alternates, the picker sends a language
with no page in the group to its home page, and the other guides of each language link
to it. The first group is civil service exams: `/pt-br/concurso-publico/`,
`/es/oposiciones/`, `/fr/concours-fonction-publique/`, `/it/concorsi-pubblici/`,
`/ja/koumuin-shiken/`, `/ko/gongmuwon-siheom/`, `/vi/thi-cong-chuc/`,
`/zh-hans/gongwuyuan-kaoshi/` and `/zh-hant/gongzhi-kaoshi/`. English and German
have none. Each has
its own canonical, Open Graph card and JSON-LD (`Article` or `WebPage`,
`BreadcrumbList`, `FAQPage`).

**Every claim in a guide was checked against the app repository**, including
the ones that make Loopky look worse: fixed intervals rather than FSRS or SM-2,
no audio or LaTeX from Anki, decks are public. Assistants quote these pages, and
a wrong answer quoted with confidence costs more than an honest limit. Keep
them true when the app changes.

For language models there is `llms.txt` (the [llms.txt](https://llmstxt.org)
convention: a summary, key facts, and links) and `llms-full.txt` (the long version
of every guide, written by hand; the pages stay short, this keeps the detail). `robots.txt` names the AI crawlers as welcome. The home page also
ships the English topic list and AI prompt in its markup rather than only
painting them from script, so a reader that runs no JavaScript still sees them.

`tools/check.mjs` holds all of this in place: each guide is stamped, listed in
the sitemap, indexable, has one `<h1>`, a title and a description; every JSON-LD
block parses; every loopky.app address in the two llms files exists; and the
prompt and topic list in the markup match `i18n.js`.

## WebMCP

The home page registers [WebMCP](https://github.com/webmachinelearning/webmcp)
tools, so an agent running in the browser can call the page instead of scraping
it (`assets/js/webmcp.js`, #39). Read-only: `search_decks`, `get_deck`,
`build_ai_prompt`, `get_app_links`. Changing only what the visitor sees:
`show_decks` (fills the Discover search and chips) and `fill_ai_request` (fills
the For AI box). Nothing copies to the clipboard, opens another site, signs in or
writes to the network; those stay with the visitor.

Three rules keep it honest. The tools wrap the code the page already runs
(`loadDecks` is fetched once and shared with the grid, and `show_decks` drives the
same state the chips do), so a tool and the grid cannot disagree. Deck text is a
stranger's, so it comes back as JSON fields, and those tools carry
`untrustedContentHint`. And there is no polyfill: without native
`document.modelContext`, the only name the current draft defines, the file does
nothing.

Annotations follow the spec's IDL (`readOnlyHint`, `untrustedContentHint`,
`consequentialHint`), not MCP's `idempotentHint`/`destructiveHint`. `tools/check.mjs`
registers the tools against a stub and calls each with inputs it must refuse. To try
them for real, run Chrome with `--enable-features=WebMCP,WebMCPTesting` (or
`chrome://flags/#enable-webmcp-testing`) and call
`document.modelContext.getTools()` / `executeTool()` from DevTools.

**The origin-trial token expires on Mar 29, 2027** (the console's date; the
token itself says 2027-03-30 00:00 UTC), which is when the trial ends (Chrome 149
to 162). It is in a `<meta http-equiv="origin-trial">` in
`index.html`'s `<head>` (Pages cannot set the header), copied to the translated home
pages by `node tools/build-guides.mjs`. It is registered for `https://loopky.app`
only, no subdomains and no third-party matching, so a PR preview or any other host
does not get the tools. The token is public by design: it is signed for this origin
and grants nothing elsewhere. When it lapses the tools stop registering with nothing
reporting it, so `tools/check.mjs` decodes the token, notes it a month before the
expiry and fails after. To renew, extend the registration in the [Chrome Origin
Trials console](https://developer.chrome.com/origintrials/#/trials/active), replace
the `content` and the date here, and rebuild.

## Learn English pages

`/learn-english/` and one page per language under it (`/learn-english/sw/`,
`/learn-english/ha/`, `/learn-english/ar/` …) list the English decks published for
speakers of that language, in that language. The deck page is `noindex` and answers
every deck through a query string, so without these a Swahili or Bengali speaker
searching in their own language had nothing to find. Each page leads with the
deck's own title and description, which its author wrote in the learner's
language, and the pages point at each other with `hreflang`. Arabic and Urdu are
right to left.

The decks come from `tools/learn-english-decks.json`, a snapshot of the author's
manifests. The build never touches the network, so refresh the snapshot by hand
when the decks change, then rebuild:

```shell
node tools/fetch-decks.mjs
node tools/build-guides.mjs
```

The few words a page adds around the decks (the button, the card count, "other
languages") live in `tools/learn-english.mjs`, one entry per language. A deck in a
language with no entry there gets no page, and `tools/check.mjs` notes it. Those
strings were not written by native speakers; have them read before trusting them.

Each page prints the 200 most common words and the opening phrases of its big deck,
read from `tools/deck-samples.json`. Somebody who searches for what English words mean
in Oromo wants that list, not a description of it.

The flags in the language list are from [circle-flags](https://github.com/HatScripts/circle-flags)
(MIT, licence in `assets/img/flags/`). A new language needs its `flag` file there.

## Deck pages

`/decks/` lists the decks chosen in `tools/public-decks.mjs`, and each has a page of its
own, `/decks/{slug}/`, in the language it is written in: title, description, and its
first hundred cards, or every card when it is a list of facts. They exist for the same
reason as the learn-English pages: `deck/` is `noindex` and answers every deck.

Only the maintainer's own accounts are listed (jvsena42 and Talos). A static page
outlives a deck its author deletes, so nobody else's deck goes here. Decks built on
somebody's characters are left out, and so are decks whose cards are only pictures.

`node tools/fetch-decks.mjs` refreshes these too; rebuild after it. In Portuguese and
Spanish, where the full English course is one of these decks, "Learn English" links to
that page.

## Privacy, terms and support

`/privacy/`, `/terms/` and `/support/` are the three addresses the app stores and the
plugin directories ask for, and every footer on the site links them. They are English
only and say so: legal text in a language nobody reviewed is worse than English.

The policy and the terms are **not written here**. `PRIVACY.md` and `TERMS.md` in the
app repository are the source, `tools/legal/privacy.md` and `terms.md` are copies, and
each page links back to its file and carries its "Last updated" date. After either
changes there:

```shell
node tools/sync-legal.mjs      # or: node tools/sync-legal.mjs ../loopky
node tools/build-guides.mjs
```

`pages.yml` runs `node tools/sync-legal.mjs --check` and warns when the copies have
drifted, so drift never blocks a deploy. That only runs when this repository changes,
so `legal-drift.yml` asks again every Monday and **fails**, which emails the owner. Never edit the two copies by hand, since the next sync
overwrites them. `tools/legal/support.md` has no upstream and is edited here.

`tools/legal.mjs` reads a small subset of Markdown (headings, paragraphs, flat lists,
tables, links, bold, code), which is everything those files use. Anything else, a
`###` heading or a numbered list, fails the build instead of rendering as text. The privacy page is
exempt from the em dash rule because it is `PRIVACY.md` word for word.

## Shared links

The app shares a deck as `https://loopky.app/deck/?author={pubky}&id={deckId}` and a
person as `https://loopky.app/profile/?pubky={pubky}`, rather than the bare
`pubky://` address it used to. Nothing on the web linkifies `pubky://`, pubky.app's
markdown included, so the old link was text a reader had to copy. An `https` link is
clickable everywhere, and it does the right thing on both sides of the install:

- **Loopky installed, on Android.** The app declares these paths as verified App
  Links, and Android checks `.well-known/assetlinks.json` before it agrees. With
  that in place the tap opens the deck in the app and this site is never loaded.
- **Loopky not installed.** The link lands here, on the landing site with the deck
  or the person on top: the same top bar, language picker and theme switch, the
  deck's cover, title, card count, topics and description read live off the
  author's homeserver, and the Google Play button. A profile lists that person's
  decks, from a shallow listing of their deck directory, each tile linking to its
  own deck page. A deck that has been deleted says so and keeps the whole landing
  page under it, and a link with no usable pubky or deck id in it is sent straight
  to the home page, since it names nothing to show.

On an Android browser the page adds an **Open in Loopky** button. It is an
`intent://` link wrapping the `pubky://` address with the package named and Google
Play as the fallback, so one tap opens the app if it is there and the store if it
is not. That button matters where App Links do not fire, which is mostly in-app
browsers.

On iOS the same button is the bare `pubky://` address, which the app claims as a URL
scheme. There is no iOS link that falls back to a store, and a link to this same
domain never leaves Safari, so without the app the tap does nothing useful: the hint
under it names the App Store, and the Google Play button is hidden. Whoever sees the
page on an iPhone is someone the universal link did not catch, which is an in-app
browser or a Loopky installed after the page loaded.

On a desktop there is no Loopky to open (only the CLI), so the button is not drawn
and Google Play is the primary action.

**Query parameters, not paths**, because Pages is static. `/deck/{pubky}/{id}`
would exist only as a `404.html` fallback, served with a 404 status that link
preview bots and crawlers take at its word. `/deck/` is a real file and answers
200 whatever follows the `?`.

**The preview card is generic, and cannot be anything else here.** A link preview
reads the page's Open Graph tags without running its script, and on a static host
every deck gets the same file. Per-deck titles and covers in a preview need
something that renders at request time. Both pages carry `noindex` and stay out of
the sitemap for the same reason: each is a template that answers for every deck.

### assetlinks.json

It lists two certificates. The first, `09:81:13:…:80:48`, is the Play App Signing
certificate and also the upload key: Play Console shows that SHA-256 under *Test and
release › App integrity › App signing key certificate*, and the APK attached to
each GitHub release is signed with it too. So a Play install and a release APK both
verify. The second, `FB:07:11:…:4F:7C`, is a debug key.

A build signed with any other key, a debug build from a machine whose debug key is
not listed for one, is not verified, and every link opens the browser. That failure
is silent: the browser shows this web page, which looks like it works. On a device,
`adb shell pm get-app-links com.github.jvsena42.loopky` shows whether `loopky.app`
reads `verified`. If Play's signing key is ever rotated, the new SHA-256 has to be
added here.

The deploy uses `upload-pages-artifact@v3`, which keeps dot-directories in the
artifact. v4 drops them unless the step sets `include-hidden-files: true`, and
`tools/check.mjs` fails on that combination, because the result would be every App
Link quietly turning back into a web page.

### apple-app-site-association

The iOS equivalent. It names one app, `WFQWFBS5H7.com.github.jvsena42.loopky`
(the Apple Team ID, then the bundle identifier), for `/deck` and `/profile` with
or without anything after them. It has to agree with the app's
`applinks:loopky.app` entitlement and with the team that signs the build: a
TestFlight or App Store build from any other team, or one under another bundle
identifier, is not verified and the link opens this site instead.

It also lists the same app under `webcredentials`, paired with the app's
`webcredentials:loopky.app` entitlement. That is what lets the iOS app save a
recovery phrase to the Passwords app as a `loopky.app` entry and read it back.
There is no login form on this site and the entry is not for one.

Pages serves the extensionless file as `application/octet-stream`, which Apple
accepts, and without a redirect, which it does not. iOS does not fetch the file
from here: Apple's CDN does, and caches it for up to a day. What the CDN holds is
at `https://app-site-association.cdn-apple.com/a/v1/loopky.app`; check that after
changing the file, before blaming the app. `tools/check.mjs` validates it.

**Read without JavaScript, these pages explain where their data is.** An assistant
handed a deck link fetches it without running scripts, and used to get a page whose
heading was "Loading…". The deck, profile and recap pages now carry an `#agent-note`
section, hidden as soon as the page's script runs, that says which public JSON to
fetch, in the owner-in-the-path form the homeserver documents:
`https://homeserver.pubky.app/storage/{author}/pub/loopky/decks/{id}/manifest.json`,
the cards at `…/cards/{n}.json`, and the name at Nexus. `llms.txt` gives the same
addresses under "Reading a shared link". A plain GET needs no `pubky-host` header, which
fetch tools cannot send. With JavaScript, a deck page also shows its first eight cards
as a table, so an agent or a person can see what the deck is like without the app.

## The recap page

Each December the app offers a "Loopky Recap" of the year, and its share buttons hand
out `https://loopky.app/recap/?pubky={pubky}&year={year}`. That link lands on
`recap/index.html`.

**The link carries who and which year, and nothing else.** The numbers are worked out
on the page from the account's own public records: its deck manifests, the decks it
follows, every review-state chunk under `/pub/loopky/srs/`, and its settings record
for where "mastered" sits. So a link cannot be edited into a better year than the
account had, and nothing new is published to make the page work.

The name on the recap comes from Nexus, or, when Nexus has none, from the account's
own profile record: `/pub/social/v1/profile.json` for an account pubky.app has
migrated to the social/v1 layout, `/pub/pubky.app/profile.json` otherwise. A migrated
account keeps the old file, so the new one is read first.

**The arithmetic exists twice and has to agree.** `assets/js/recap-core.js` is
`YearRecap.from` from the app, ported. Three rules are there only to keep the two
equal: the recap counts review states rather than cards (the page will not fetch every
card to learn which were deleted), the year runs in UTC on both sides, and ties are
broken by code unit, never `localeCompare`. `tools/recap-fixture.json` is a
byte-for-byte copy of the file the app's `YearRecapFixtureJvmTest` reads, and
`node tools/recap.test.mjs` holds this side to it. Change a rule in both repositories,
with the fixture, or in neither.

**It is not an App Link**, unlike a deck or a profile. Someone holding the app already
has their recap in it. This page is for whoever was sent one, and what it asks of them
is the band underneath: get the app.

Like the deck and profile pages it is `noindex`, stays out of the sitemap, reads only
the one public homeserver, and shows every recap behind the same generic link preview
(`assets/img/og-recap.png`), since a static host cannot put one person's numbers in
the page a preview bot fetches. An account with nothing studied and nothing created
that year gets "Nothing to recap yet" rather than a row of zeroes, and a link without
a usable pubky and year goes to the home page.

## Caching

Pages serves the page and its assets with the same `max-age=600` and no
fingerprinting, and a browser expires each on its own clock. A deploy that adds a
string can therefore leave a returning visitor holding the new markup next to a
ten-minute-old `i18n.js`, which is how `feat.cli.t` once got painted into a card
where its title belonged.

Two things settle it, and both are wanted. The asset URLs carry a hash of their own
contents, so new markup names a script the cache has never seen:

```shell
node tools/stamp-assets.mjs
```

It covers `index.html`, `deck/index.html`, `profile/index.html`, `recap/index.html` and the guide pages. Run it after touching any file under `assets/`; an unchanged file keeps its stamp, so
it is safe to run always, and `tools/check.mjs` fails when a stamp and its file
disagree. And a key that resolves nowhere now leaves the markup's own English
standing rather than painting its name, so the worst case is an untranslated card
rather than a broken one.

## Language

English is the default. The picker covers the same languages as the app: English,
Português, Español, Français, Deutsch, Italiano, 日本語, 한국어, Tiếng Việt,
简体中文, 繁體中文.

Each language has its own home page: `/` in English, and `/pt-br/`, `/es/`, `/ja/`
and so on for the other ten. They are built from `index.html` by
`node tools/build-guides.mjs`, with that language's dictionary from `i18n.js`
applied at build time, so each page is real text in its language with its own
canonical and `hreflang`, not English that a script rewrites. Never edit a
translated copy: edit `index.html` or `i18n.js` and rebuild. `tools/check.mjs` fails
when a copy is stale.

`/` sends a visitor to their language's page when `?lang=`, an earlier choice in
`localStorage`, or the browser says so, which also keeps old `?lang=` links working.
A translated page never redirects: someone who searched in Portuguese stays on the
Portuguese page. The picker moves between the copies. The deck and profile pages
have one copy each and still repaint in place.

The slogan is the exception and stays English everywhere. `strings.xml` declares
`brand_tagline` as `translatable="false"` and the app shows the English line in every
locale, so `hero.title` and `cta.title` are one `SLOGAN` constant rather than eleven
strings. `tools/check.mjs` fails if any locale translates it.

## Light and dark

The top bar carries a switch with three states: system, light, dark. It cycles in
that order and the choice lives in `localStorage` under `loopky.theme`. It wears the
same pill as the language picker beside it and names the state it is in, because the
first version was an icon on its own and people walked past it. Under 420px the
label goes and the icon stands alone, which is where it was always easy to find: the
nav links are gone at that width and it sits next to the brand. No choice
stored means no `data-theme` attribute on `<html>`, and the page follows the
system, including when the system turns dark at sunset. A two-way switch has no way
back to that once it has been touched, which is why there are three.

An inline script in the `<head>` puts a stored choice on `<html>` before the first
paint. Without it the page draws the system theme and then flips in front of the
visitor.

The dark palette is therefore spelled twice in `assets/css/style.css`: once under
`@media (prefers-color-scheme: dark)` for the system, once under
`:root[data-theme="dark"]` for the choice. CSS cannot share one block between a
media query and an attribute, so `tools/check.mjs` compares the two and fails when
only one was edited. The media query is scoped to
`:root:not([data-theme="light"])`, so a visitor who picked light stays there on a
machine set to dark.

`color-scheme` follows along, which is what makes the native parts the browser
paints itself, the language dropdown and the scrollbars, match the page. The two
`theme-color` meta tags are keyed to the system in the markup; an explicit choice
flips one to `all` and the other to `not all`, so the address bar follows too.

## Working on it

```shell
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Before pushing, run the same check CI runs. It
needs nothing but Node:

```shell
node tools/check.mjs
```

It parses every script, holds the eleven dictionaries against each other and against
the page, confirms the AI prompt still names real CLI commands, checks that every
asset and `hreflang` the page references exists, holds the two dark palettes in the
stylesheet against each other, validates `assetlinks.json` and `apple-app-site-association`, and refuses an em dash in anything a visitor reads. It covers the deck and profile pages as well as the home page.

```shell
node tools/layout-check.mjs
```

That one loads the real pages (home, a real deck, its author's profile, every guide) in headless Chrome at four widths and fails if it scrolls
sideways. It exists because a wrapper around the topic chips once stretched that row
to 1679px at every viewport and took the page's width with it, and no screenshot
showed it: a cropped screenshot of an overflowing page looks exactly like a cropped
screenshot of a correct one. It skips with a note when no Chrome is installed.

```shell
node tools/a11y-check.mjs
```

That one reads Chrome's accessibility tree, which is what a screen reader reads and
what a browser agent reads in place of the pixels, on fourteen pages: three home
pages, a real deck, profile and recap, guides in English and Traditional Chinese, the
learn-English hub and its Arabic page, and the legal pages. With JavaScript it fails
on a control with no name, an emoji read out as text, two buttons with the same
name, a page without exactly one `<h1>`, a heading that skips a level, a missing
`main` landmark, a wrong `lang`, a broken skip link, and text below WCAG AA contrast
in either theme. Without JavaScript it fails when a page has no heading or next to no
text, when Discover ships fewer than six decks, and when a share page hides the note
on where its data is. It needs no packages: it talks to Chrome over the DevTools
protocol with Node's own WebSocket. Colour pairs that were already below AA when it
was added are listed in `KNOWN_LOW_CONTRAST` with where each is drawn; a new pair
fails, and a listed pair that stops being drawn is reported so its line can go. It
skips with a note when no Chrome is installed.

Adding a string means adding it to all eleven dictionaries, and
forgetting one is the mistake this repo invites: the page falls back to English
silently, so nothing looks broken. That is the check worth having.

## Where this serves

<https://loopky.app/>

The domain is a custom one, set three places that have to agree:

- `CNAME` at the repository root, holding the bare domain and nothing else. It is
  part of the published artifact, which is how GitHub learns the domain when the
  deploy is a workflow rather than a branch.
- DNS: four `A` and four `AAAA` records on the apex pointing at GitHub Pages, and
  `www` as a `CNAME` to `jvsena42.github.io.` so GitHub can redirect it to the apex.
  A `CAA` record narrows certificate issuance to Let's Encrypt, which is the CA Pages
  uses.
- Every absolute URL the page publishes about itself.

Only that last one lives in these files, and everything the browser loads is a
relative path, so the page itself works under any prefix untouched. What cares is the
part search engines read: the canonical link, the Open Graph and Twitter cards, the
eleven `hreflang` alternates, the JSON-LD, the sitemap and `robots.txt`. One command
moves them together:

```shell
node tools/set-site-url.mjs https://loopky.app/
```

`tools/check.mjs` fails if those addresses drift apart, which is what a half-applied
move looks like.

`.app` is on the HSTS preload list, so browsers refuse plain HTTP for it and there is
no insecure fallback while a certificate is being issued. A domain change means the
site is unreachable until Pages has one, usually minutes.

## IndexNow

After each deploy, `tools/indexnow.mjs` tells the IndexNow engines (Bing, Yandex,
Seznam, Naver and others) which pages the push changed, so they recrawl within
hours. It announces only HTML files the push touched, or the whole sitemap when it
cannot tell. The engines check that the site owns the key by fetching
`70747e102c8b7c4c31ffdd586a8ea820.txt` at the root, so that file keeps its name and
contents; `tools/check.mjs` fails if they drift from the key in the script. The step
only warns when it fails.

## CI and deploying

`.github/workflows/pages.yml` runs `tools/check.mjs`, the recap tests, the layout
check and the accessibility check on every push and pull request,
then deploys `main` to Pages. It also asks the indexer the two questions the Discover
section asks, and logs what came back. That one is a warning, never a failure: the
network being down is not a reason to block a deploy.

The deploy job turns Pages on itself the first time, via `enablement: true`, so the
repository needs no click in Settings. If you would rather serve the branch directly,
set **Settings → Pages → Source** to **Deploy from a branch** (`main`, `/`) and delete
the `deploy` job. The `check` job is worth keeping either way.

## Colours

Taken from `androidApp/.../ui/theme/LoopkyColors.kt` in the app repository, light
palette and dark, as CSS custom properties. A change there wants the same change in
`assets/css/style.css`, and a change to a dark token wants it in both of the two dark
blocks. See [Light and dark](#light-and-dark).
