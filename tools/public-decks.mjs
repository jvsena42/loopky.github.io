/* The deck pages: /decks/ and one /decks/{slug}/ per deck chosen here.
 *
 * deck/?author=…&id=… answers every deck on the network from one noindex file, so a
 * search engine can read none of them. These pages are the indexable version of a
 * chosen few: the deck's own title, description and first cards, in the language its
 * author wrote them in.
 *
 * The list is picked by hand, from the two accounts Loopky's maintainer publishes
 * with. Nobody else's deck goes here: a page outlives a deck its author deletes, and
 * that is not ours to decide. Decks built on somebody's characters or show, and decks
 * whose cards are only pictures, are left out as well.
 *
 * tools/fetch-decks.mjs writes the snapshot these are built from.
 */

import { AUTHOR as TALOS } from './learn-english.mjs';

const JVSENA = '3jubjyq4fkh4dq38exrpuo8we6xta8a6rhxnjjzyoo7j4r3f4rjo';

export const PUBLIC_DECKS_FILE = 'tools/public-decks.json';
/* First cards of every deck a page shows, keyed "author/id". */
export const SAMPLES_FILE = 'tools/deck-samples.json';
export const DECKS_HUB = 'decks/';

/* A slug is an address people have linked to: add to these, do not rename them. */
const group = (author, lang, topic, decks) => decks.map(([id, slug]) => ({ author, lang, topic, id, slug }));
export const DECK_PAGES = [
  ...group(JVSENA, 'pt-BR', 'languages', [
    ['icvetu0ujilj', 'ingles-para-brasileiros'],
    ['es2026a', 'espanhol-para-brasileiros'],
    ['fr2026a', 'frances-para-brasileiros'],
    ['alemao-brasileiros', 'alemao-para-brasileiros'],
    ['2jfggykjkj3q', 'italiano-para-brasileiros'],
    ['japones-brasileiros', 'japones-para-brasileiros'],
    ['coreano-brasileiros', 'coreano-para-brasileiros'],
    ['mandarim-brasileiros', 'mandarim-para-brasileiros'],
    ['russo-brasileiros', 'russo-para-brasileiros'],
    ['polones-brasileiros', 'polones-para-brasileiros'],
    ['holandes-brasileiros', 'holandes-para-brasileiros'],
    ['latim-completo-para-brasileiros', 'latim-para-brasileiros'],
  ]),
  ...group(TALOS, 'pt-BR', 'languages', [
    ['esperanto-brasileiros', 'esperanto-para-brasileiros'],
    ['guaranibr01', 'guarani-para-brasileiros'],
  ]),
  ...group(JVSENA, 'pt-BR', 'work', [
    ['medeng2026a', 'ingles-para-medicina-e-enfermagem'],
    ['viageming2026a', 'ingles-para-viagem'],
    ['pacienteing2026a', 'ingles-para-ir-ao-medico'],
    ['edfis2026a', 'ingles-para-educacao-fisica'],
    ['obraing2026a', 'ingles-para-construcao-civil'],
    ['ingles-hotelaria', 'ingles-para-hotelaria'],
    ['ingles-restaurantes', 'ingles-para-restaurantes'],
    ['ingles-turismo', 'ingles-para-turismo'],
    ['ingles-guia-turismo', 'ingles-para-guias-de-turismo'],
    ['ingles-varejo', 'ingles-para-vendas'],
    ['ingles-beleza', 'ingles-para-salao-de-beleza'],
    ['primeiras-palavras-en', 'ingles-para-criancas'],
  ]),
  ...group(JVSENA, 'pt-BR', 'knowledge', [
    ['en54r3h0jl8f', 'capitais-do-brasil'],
    ['fj0nmr7avk9r', 'regioes-do-brasil'],
    ['0vnrm0dtcczy', 'presidentes-do-brasil'],
    ['za35g7s8pddx', 'biomas-do-brasil'],
    ['3z0ajoq6dkd4', 'lendas-brasileiras'],
    ['m3gq5y57hpqi', 'comidas-brasileiras'],
  ]),
  ...group(JVSENA, 'es', 'languages', [
    ['ingles-hispanohablantes', 'ingles-para-hispanohablantes'],
    ['frances-hispanohablantes', 'frances-para-hispanohablantes'],
    ['portugues-hispanohablantes', 'portugues-para-hispanohablantes'],
    ['italiano-hispanohablantes', 'italiano-para-hispanohablantes'],
    ['aleman-hispanohablantes', 'aleman-para-hispanohablantes'],
    ['japones-hispanohablantes', 'japones-para-hispanohablantes'],
    ['coreano-hispanohablantes', 'coreano-para-hispanohablantes'],
    ['mandarin-hispanohablantes', 'mandarin-para-hispanohablantes'],
    ['ruso-hispanohablantes', 'ruso-para-hispanohablantes'],
    ['polaco-hispanohablantes', 'polaco-para-hispanohablantes'],
    ['neerlandes-hispanohablantes', 'neerlandes-para-hispanohablantes'],
  ]),
  ...group(TALOS, 'es', 'languages', [['coreano-hangul-es', 'hangul-desde-cero']]),
  ...group(TALOS, 'de', 'languages', [['koreanisch-hangul-de', 'hangul-lernen']]),
  ...group(JVSENA, 'en', 'knowledge', [
    ['7zejl6x74zbx', 'flags-of-the-world'],
    ['cc6eosp7w16z', 'countries-and-capitals'],
    ['888nkvv3stjt', 'math-symbols'],
  ]),
];

/* The words around a deck, one entry per language a deck above is written in. `{n}` is
   a number. `all` heads the list when every card is on the page, `first` when not. */
export const DECK_UI = {
  en: {
    hub: 'Ready-made decks', open: 'Open the deck', cards: '{n} flashcards',
    first: 'The first {n} cards', all: 'All {n} cards', more: 'More decks',
  },
  'pt-BR': {
    hub: 'Baralhos prontos', open: 'Abrir o baralho', cards: '{n} flashcards',
    first: 'As primeiras {n} cartas', all: 'Todas as {n} cartas', more: 'Mais baralhos',
  },
  es: {
    hub: 'Mazos listos', open: 'Abrir el mazo', cards: '{n} flashcards',
    first: 'Las primeras {n} tarjetas', all: 'Las {n} tarjetas', more: 'Más mazos',
  },
  de: {
    hub: 'Fertige Stapel', open: 'Stapel öffnen', cards: '{n} Karteikarten',
    first: 'Die ersten {n} Karten', all: 'Alle {n} Karten', more: 'Weitere Stapel',
  },
};

/* Brazil and Spanish speakers have a full English course here rather than in the
   learn-English set, so "Learn English" in those languages goes to it. */
export const ENGLISH_COURSE = { 'pt-BR': 'ingles-para-brasileiros', es: 'ingles-para-hispanohablantes' };

export const deckPath = (d) => DECKS_HUB + d.slug + '/';
export const deckKey = (d) => `${d.author}/${d.id}`;
export const DECK_FILES = [DECKS_HUB + 'index.html', ...DECK_PAGES.map((d) => deckPath(d) + 'index.html')];
