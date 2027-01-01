/* The guide pages: which exist, and in which languages.
 *
 * English lives at /{slug}/ and every other language at /{dir}/{slug}/, so each
 * language is a real page a search engine can index on its own, with its own
 * hreflang. The words come from tools/guides/{code}.json and
 * tools/build-guides.mjs turns them into HTML.
 */

export const SLUGS = [
  'anki-alternative', 'open-apkg-file', 'language-learning', 'study-while-driving', 'medical-students',
  'law-students', 'teachers', 'ai-flashcards', 'spaced-repetition', 'compare', 'faq',
];

/* The same eleven the app and the home page ship. `dir` is the path segment,
   lowercased because URLs are case sensitive and people type them. */
export const LOCALES = [
  { code: 'en', dir: '', og: 'en_US', name: 'English' },
  { code: 'pt-BR', dir: 'pt-br', og: 'pt_BR', name: 'Português', also: ['pt'] },
  { code: 'es', dir: 'es', og: 'es_ES', name: 'Español' },
  { code: 'fr', dir: 'fr', og: 'fr_FR', name: 'Français' },
  { code: 'de', dir: 'de', og: 'de_DE', name: 'Deutsch' },
  { code: 'it', dir: 'it', og: 'it_IT', name: 'Italiano' },
  { code: 'ja', dir: 'ja', og: 'ja_JP', name: '日本語' },
  { code: 'ko', dir: 'ko', og: 'ko_KR', name: '한국어' },
  { code: 'vi', dir: 'vi', og: 'vi_VN', name: 'Tiếng Việt' },
  { code: 'zh-Hans', dir: 'zh-hans', og: 'zh_CN', name: '简体中文' },
  { code: 'zh-Hant', dir: 'zh-hant', og: 'zh_TW', name: '繁體中文' },
];

/* `also` names extra hreflang codes a page answers for. There is one Portuguese,
   written in Brazil, and without a plain `pt` a reader in Angola, Mozambique or
   Portugal is matched to no Portuguese page at all and gets English. */
export const hreflangs = (locale) => [locale.code, ...(locale.also ?? [])];

/* Site-relative path of one guide in one language, with the trailing slash. */
export const guidePath = (locale, slug) => (locale.dir ? locale.dir + '/' : '') + slug + '/';

/* The home page in every language but English, which is index.html itself. */
export const HOME_FILES = LOCALES.filter((l) => l.dir).map((l) => l.dir + '/index.html');

/* Guides that only some languages have, because the question is asked only in some
   countries. Each group is one topic; each of its pages is written for one country,
   under the slug people there would type, from tools/guides/local/{code}.json. The
   pages of a group are each other's hreflang alternates, and a language with no page
   in the group is sent to its home page. Civil service exams are a field of their own
   in Brazil, Spain, France, Italy, Japan, Korea, Vietnam, mainland China and Taiwan;
   not in Germany, where public servants are mostly hired through training schemes. */
export const LOCAL_GUIDES = [
  {
    id: 'civil-service', published: '2026-12-14',
    pages: [
      { code: 'pt-BR', slug: 'concurso-publico' },
      { code: 'es', slug: 'oposiciones' },
      { code: 'fr', slug: 'concours-fonction-publique' },
      { code: 'it', slug: 'concorsi-pubblici' },
      { code: 'ja', slug: 'koumuin-shiken' },
      { code: 'ko', slug: 'gongmuwon-siheom' },
      { code: 'vi', slug: 'thi-cong-chuc' },
      { code: 'zh-Hans', slug: 'gongwuyuan-kaoshi' },
      { code: 'zh-Hant', slug: 'gongzhi-kaoshi' },
    ],
  },
];
export const localeOf = (code) => LOCALES.find((l) => l.code === code);
/* Every local page, with its group beside it. */
export const LOCAL_PAGES = LOCAL_GUIDES.flatMap((g) => g.pages.map((p) => ({ ...p, group: g })));
export const LOCAL_FILES = LOCAL_PAGES.map((g) => guidePath(localeOf(g.code), g.slug) + 'index.html');

/* Every guide file, English first, then the local ones. */
export const GUIDE_FILES = [
  ...LOCALES.flatMap((l) => SLUGS.map((s) => guidePath(l, s) + 'index.html')),
  ...LOCAL_FILES,
];

/* The privacy policy, the terms and the support page: English only, one page each,
   built by tools/legal.mjs from the Markdown in tools/legal/. */
export const LEGAL = ['privacy', 'terms', 'support'];
export const LEGAL_FILES = LEGAL.map((s) => s + '/index.html');
