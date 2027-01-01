/* The "learn English" pages: one per language that has English decks, written in that
 * language, plus an English hub at /learn-english/ that lists them all.
 *
 * Search engines only see what is in the markup. The deck page answers every deck
 * through a query string and carries noindex, so a deck teaching English to Hausa or
 * Bengali speakers was invisible to someone searching in Hausa or Bengali. These
 * pages are the indexable version: the deck's own title and description, which its
 * author wrote in the learner's language, on a page with that language's lang,
 * canonical and hreflang.
 *
 * The decks come from tools/learn-english-decks.json, a snapshot of the author's
 * manifests that tools/fetch-decks.mjs refreshes. The build reads the snapshot,
 * never the network, so it is repeatable and tools/check.mjs can hold it to the
 * committed output. The few words the page adds around the decks live in LANGS
 * below; everything else on the page is the author's.
 */

/* The account that publishes the English decks. */
export const AUTHOR = '1kzgu8sshfqyaqqbm8hkxww18juw6mms8rszs1e8hrg8sy4uasio';

export const DECKS_FILE = 'tools/learn-english-decks.json';
export const HUB = 'learn-english/';

/* One entry per language a deck is written for, in the hub's order: Africa, then
 * Asia, then the rest. `front` is the deck's front_lang without its region, which is
 * how the snapshot is matched to a page. `dir` is the path segment and `code` the
 * hreflang. `flag` is a file in assets/img/flags/: the country most of the deck's readers
 * are in, so languages of one country share a flag, and Arabic, spoken in many, has the
 * Arab League's. The strings are short on purpose, and `cards` keeps {n} where the
 * number goes, since word order differs. A language here with no deck in the
 * snapshot is not built.
 */
export const LANGS = [
  { front: 'sw', code: 'sw', dir: 'sw', og: 'sw_KE', flag: 'tz', name: 'Kiswahili', en: 'Swahili',
    crumb: 'Jifunze Kiingereza', start: 'Anza kujifunza', cards: 'Kadi {n}',
    free: 'Bure. Bila matangazo.', other: 'Lugha nyingine',
    phrases: 'Misemo ya kwanza', words: 'Maneno yanayotumika zaidi' },
  { front: 'ha', code: 'ha', dir: 'ha', og: 'ha_NG', flag: 'ng', name: 'Hausa', en: 'Hausa',
    crumb: 'Koyi Turanci', start: 'Fara koyo', cards: 'Katuna {n}',
    free: 'Kyauta. Babu talla.', other: 'Wasu harsuna',
    phrases: 'Jimloli na farko', words: 'Kalmomin da aka fi amfani da su' },
  { front: 'yo', code: 'yo', dir: 'yo', og: 'yo_NG', flag: 'ng', name: 'Yorùbá', en: 'Yoruba',
    crumb: 'Kọ́ èdè Gẹ̀ẹ́sì', start: 'Bẹ̀rẹ̀ ẹ̀kọ́', cards: 'Káàdì {n}',
    free: 'Ọ̀fẹ́. Kò sí ìpolówó.', other: 'Àwọn èdè míràn',
    phrases: 'Àwọn gbólóhùn àkọ́kọ́', words: 'Àwọn ọ̀rọ̀ tí a máa ń lò jù' },
  { front: 'ig', code: 'ig', dir: 'ig', og: 'ig_NG', flag: 'ng', name: 'Igbo', en: 'Igbo',
    crumb: 'Mụta Bekee', start: 'Malite ịmụ', cards: 'Kaadị {n}',
    free: "N'efu. Enweghị mgbasa ozi.", other: 'Asụsụ ndị ọzọ',
    phrases: 'Nkebi okwu mbụ', words: 'Okwu ndị a kacha eji' },
  { front: 'am', code: 'am', dir: 'am', og: 'am_ET', flag: 'et', name: 'አማርኛ', en: 'Amharic',
    crumb: 'እንግሊዝኛ ይማሩ', start: 'መማር ይጀምሩ', cards: '{n} ካርዶች',
    free: 'ነፃ። ማስታወቂያ የለም።', other: 'ሌሎች ቋንቋዎች',
    phrases: 'የመጀመሪያ ሐረጎች', words: 'በጣም የተለመዱ ቃላት' },
  { front: 'om', code: 'om', dir: 'om', og: 'om_ET', flag: 'et', name: 'Afaan Oromoo', en: 'Oromo',
    crumb: 'Afaan Ingiliffaa baradhu', start: 'Barachuu jalqabi', cards: 'Kaardii {n}',
    free: 'Bilisa. Beeksisa hin qabu.', other: 'Afaanota biroo',
    phrases: 'Hima jalqabaa', words: 'Jechoota Ingiliffaa fi hiika isaanii' },
  { front: 'zu', code: 'zu', dir: 'zu', og: 'zu_ZA', flag: 'za', name: 'isiZulu', en: 'Zulu',
    crumb: 'Funda isiNgisi', start: 'Qala ukufunda', cards: 'Amakhadi angu-{n}',
    free: 'Mahhala. Azikho izikhangiso.', other: 'Ezinye izilimi',
    phrases: 'Imishwana yokuqala', words: 'Amagama asetshenziswa kakhulu' },
  { front: 'ar', code: 'ar', dir: 'ar', og: 'ar_AR', flag: 'arab-league', name: 'العربية', en: 'Arabic', rtl: true,
    crumb: 'تعلّم الإنجليزية', start: 'ابدأ التعلّم', cards: '{n} بطاقة',
    free: 'مجاني. بلا إعلانات.', other: 'لغات أخرى',
    phrases: 'العبارات الأولى', words: 'الكلمات الأكثر استخدامًا' },
  { front: 'hi', code: 'hi', dir: 'hi', og: 'hi_IN', flag: 'in', name: 'हिन्दी', en: 'Hindi',
    crumb: 'अंग्रेज़ी सीखें', start: 'सीखना शुरू करें', cards: '{n} कार्ड',
    free: 'मुफ़्त। कोई विज्ञापन नहीं।', other: 'दूसरी भाषाएँ',
    phrases: 'पहले फ्रेज़', words: 'सबसे ज़्यादा इस्तेमाल होने वाले शब्द' },
  { front: 'ur', code: 'ur', dir: 'ur', og: 'ur_PK', flag: 'pk', name: 'اردو', en: 'Urdu', rtl: true,
    crumb: 'انگریزی سیکھیں', start: 'سیکھنا شروع کریں', cards: '{n} کارڈز',
    free: 'مفت۔ کوئی اشتہار نہیں۔', other: 'دوسری زبانیں',
    phrases: 'ابتدائی جملے', words: 'سب سے زیادہ استعمال ہونے والے الفاظ' },
  { front: 'bn', code: 'bn', dir: 'bn', og: 'bn_BD', flag: 'bd', name: 'বাংলা', en: 'Bengali',
    crumb: 'ইংরেজি শিখুন', start: 'শেখা শুরু করুন', cards: '{n}টি কার্ড',
    free: 'বিনামূল্যে। কোনো বিজ্ঞাপন নেই।', other: 'অন্যান্য ভাষা',
    phrases: 'প্রথম বাক্যাংশ', words: 'সবচেয়ে বেশি ব্যবহৃত শব্দ' },
  { front: 'id', code: 'id', dir: 'id', og: 'id_ID', flag: 'id', name: 'Bahasa Indonesia', en: 'Indonesian',
    crumb: 'Belajar bahasa Inggris', start: 'Mulai belajar', cards: '{n} kartu',
    free: 'Gratis. Tanpa iklan.', other: 'Bahasa lain',
    phrases: 'Frasa pertama', words: 'Kata yang paling sering dipakai' },
  { front: 'th', code: 'th', dir: 'th', og: 'th_TH', flag: 'th', name: 'ไทย', en: 'Thai',
    crumb: 'เรียนภาษาอังกฤษ', start: 'เริ่มเรียน', cards: '{n} การ์ด',
    free: 'ฟรี ไม่มีโฆษณา', other: 'ภาษาอื่น',
    phrases: 'วลีแรกที่ควรรู้', words: 'คำที่ใช้บ่อยที่สุด' },
  { front: 'vi', code: 'vi', dir: 'vi', og: 'vi_VN', flag: 'vn', name: 'Tiếng Việt', en: 'Vietnamese',
    crumb: 'Học tiếng Anh', start: 'Bắt đầu học', cards: '{n} thẻ',
    free: 'Miễn phí. Không quảng cáo.', other: 'Ngôn ngữ khác',
    phrases: 'Những câu đầu tiên', words: 'Những từ thông dụng nhất' },
  { front: 'zh', code: 'zh-Hans', dir: 'zh-hans', og: 'zh_CN', flag: 'cn', name: '简体中文', en: 'Chinese',
    crumb: '学英语', start: '开始学习', cards: '{n} 张卡片',
    free: '免费，无广告。', other: '其他语言',
    phrases: '入门短语', words: '最常用的单词' },
  { front: 'ja', code: 'ja', dir: 'ja', og: 'ja_JP', flag: 'jp', name: '日本語', en: 'Japanese',
    crumb: '英語を学ぶ', start: '学習をはじめる', cards: 'カード {n} 枚',
    free: '無料、広告なし。', other: 'ほかの言語',
    phrases: '最初のフレーズ', words: 'よく使う単語' },
  { front: 'ko', code: 'ko', dir: 'ko', og: 'ko_KR', flag: 'kr', name: '한국어', en: 'Korean',
    crumb: '영어 공부', start: '학습 시작하기', cards: '카드 {n}장',
    free: '무료, 광고 없음.', other: '다른 언어',
    phrases: '첫 표현', words: '가장 많이 쓰는 단어' },
  { front: 'ru', code: 'ru', dir: 'ru', og: 'ru_RU', flag: 'ru', name: 'Русский', en: 'Russian',
    crumb: 'Учить английский', start: 'Начать учить', cards: 'Карточек: {n}',
    free: 'Бесплатно. Без рекламы.', other: 'Другие языки',
    phrases: 'Первые фразы', words: 'Самые частые слова' },
  { front: 'uk', code: 'uk', dir: 'uk', og: 'uk_UA', flag: 'ua', name: 'Українська', en: 'Ukrainian',
    crumb: 'Вивчати англійську', start: 'Почати вчити', cards: 'Карток: {n}',
    free: 'Безкоштовно. Без реклами.', other: 'Інші мови',
    phrases: 'Перші фрази', words: 'Найчастіші слова' },
  { front: 'de', code: 'de', dir: 'de', og: 'de_DE', flag: 'de', name: 'Deutsch', en: 'German',
    crumb: 'Englisch lernen', start: 'Jetzt lernen', cards: '{n} Karten',
    free: 'Kostenlos. Keine Werbung.', other: 'Andere Sprachen',
    phrases: 'Die ersten Sätze', words: 'Die häufigsten Wörter' },
  { front: 'fr', code: 'fr', dir: 'fr', og: 'fr_FR', flag: 'fr', name: 'Français', en: 'French',
    crumb: 'Apprendre l’anglais', start: 'Commencer à apprendre', cards: '{n} cartes',
    free: 'Gratuit. Sans publicité.', other: 'Autres langues',
    phrases: 'Les premières phrases', words: 'Les mots les plus fréquents' },
  { front: 'it', code: 'it', dir: 'it', og: 'it_IT', flag: 'it', name: 'Italiano', en: 'Italian',
    crumb: 'Impara l’inglese', start: 'Inizia a imparare', cards: '{n} carte',
    free: 'Gratis. Senza pubblicità.', other: 'Altre lingue',
    phrases: 'Le prime frasi', words: 'Le parole più usate' },
  { front: 'nl', code: 'nl', dir: 'nl', og: 'nl_NL', flag: 'nl', name: 'Nederlands', en: 'Dutch',
    crumb: 'Engels leren', start: 'Begin met leren', cards: '{n} kaarten',
    free: 'Gratis. Geen advertenties.', other: 'Andere talen',
    phrases: 'De eerste zinnen', words: 'De meest gebruikte woorden' },
  { front: 'pl', code: 'pl', dir: 'pl', og: 'pl_PL', flag: 'pl', name: 'Polski', en: 'Polish',
    crumb: 'Ucz się angielskiego', start: 'Zacznij naukę', cards: 'Liczba fiszek: {n}',
    free: 'Za darmo. Bez reklam.', other: 'Inne języki',
    phrases: 'Pierwsze zwroty', words: 'Najczęstsze słowa' },
  { front: 'cs', code: 'cs', dir: 'cs', og: 'cs_CZ', flag: 'cz', name: 'Čeština', en: 'Czech',
    crumb: 'Učte se anglicky', start: 'Začít se učit', cards: 'Počet kartiček: {n}',
    free: 'Zdarma. Bez reklam.', other: 'Další jazyky',
    phrases: 'První fráze', words: 'Nejčastější slova' },
  { front: 'ro', code: 'ro', dir: 'ro', og: 'ro_RO', flag: 'ro', name: 'Română', en: 'Romanian',
    crumb: 'Învață engleza', start: 'Începe să înveți', cards: 'Carduri: {n}',
    free: 'Gratuit. Fără reclame.', other: 'Alte limbi',
    phrases: 'Primele expresii', words: 'Cele mai folosite cuvinte' },
  { front: 'hu', code: 'hu', dir: 'hu', og: 'hu_HU', flag: 'hu', name: 'Magyar', en: 'Hungarian',
    crumb: 'Tanulj angolul', start: 'Kezdj el tanulni', cards: '{n} kártya',
    free: 'Ingyenes. Reklám nélkül.', other: 'Más nyelvek',
    phrases: 'Az első kifejezések', words: 'A leggyakoribb szavak' },
  { front: 'el', code: 'el', dir: 'el', og: 'el_GR', flag: 'gr', name: 'Ελληνικά', en: 'Greek',
    crumb: 'Μάθε αγγλικά', start: 'Ξεκίνα να μαθαίνεις', cards: '{n} κάρτες',
    free: 'Δωρεάν. Χωρίς διαφημίσεις.', other: 'Άλλες γλώσσες',
    phrases: 'Οι πρώτες φράσεις', words: 'Οι πιο συχνές λέξεις' },
  { front: 'tr', code: 'tr', dir: 'tr', og: 'tr_TR', flag: 'tr', name: 'Türkçe', en: 'Turkish',
    crumb: 'İngilizce öğren', start: 'Öğrenmeye başla', cards: '{n} kart',
    free: 'Ücretsiz. Reklamsız.', other: 'Diğer diller',
    phrases: 'İlk ifadeler', words: 'En sık kullanılan kelimeler' },
  { front: 'sv', code: 'sv', dir: 'sv', og: 'sv_SE', flag: 'se', name: 'Svenska', en: 'Swedish',
    crumb: 'Lär dig engelska', start: 'Börja lära dig', cards: '{n} kort',
    free: 'Gratis. Utan reklam.', other: 'Andra språk',
    phrases: 'De första fraserna', words: 'De vanligaste orden' },
];

/* Site-relative path of one language's page, with the trailing slash. */
export const learnPath = (lang) => HUB + lang.dir + '/';

/* Every page these produce, the hub first. Only languages with a deck in the
   snapshot are built, so the list is read from it rather than from LANGS alone. */
export function learnFiles(snapshot) {
  return [HUB + 'index.html', ...builtLangs(snapshot).map((l) => learnPath(l) + 'index.html')];
}

/* The front language of a deck, region dropped: "sw-KE" is "sw". */
const frontOf = (deck) => String(deck.front_lang || '').split('-')[0].toLowerCase();

export const decksFor = (snapshot, lang) => snapshot.decks
  .filter((d) => frontOf(d) === lang.front && /^en\b/i.test(d.back_lang || ''))
  /* The big deck leads the page; ties keep the snapshot's order. */
  .sort((a, b) => b.card_count - a.card_count);

export const builtLangs = (snapshot) => LANGS.filter((l) => decksFor(snapshot, l).length);
