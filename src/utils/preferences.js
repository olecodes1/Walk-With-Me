export function detectedTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch (error) {
    return "UTC";
  }
}

export function defaultPreferences() {
  return {
    theme: "system",
    preferredTranslation: "NIV",
    readingSite: "",
    timezone: detectedTimezone(),
    reminderEnabled: false,
    reminderTime: "07:00",
  };
}

export const TRANSLATIONS = [
  { id: "NIV", name: "New International Version" },
  { id: "ESV", name: "English Standard Version" },
  { id: "NLT", name: "New Living Translation" },
  { id: "NASB", name: "New American Standard Bible" },
  { id: "KJV", name: "King James Version" },
  { id: "WEB", name: "World English Bible (public domain)" },
];

export function translationName(id) {
  return TRANSLATIONS.find((item) => item.id === id)?.name || id;
}

/** Bible websites the reader can choose for "Read online". */
export const READING_SITES = [
  {
    id: "biblegateway",
    name: "Bible Gateway",
    hint: "Opens the full passage in your chosen translation.",
  },
  {
    id: "youversion",
    name: "YouVersion (Bible.com)",
    hint: "Opens the first chapter. On a phone, this link opens the YouVersion app if it is installed.",
  },
];

export function readingSiteName(id) {
  return READING_SITES.find((item) => item.id === id)?.name || "";
}

/** Opens the passage on Bible Gateway in the reader's chosen translation. */
export function bibleGatewayUrl(reference, translation = "NIV") {
  const cleaned = String(reference).replace(/–/g, "-").replace(/\s+/g, " ").trim();
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(cleaned)}&version=${encodeURIComponent(
    translation || "NIV"
  )}`;
}

const YOUVERSION_VERSION_IDS = {
  NIV: 111,
  ESV: 59,
  NLT: 116,
  NASB: 100,
  KJV: 1,
  WEB: 206,
};

const YOUVERSION_BOOK_CODES = {
  Genesis: "GEN",
  Exodus: "EXO",
  Leviticus: "LEV",
  Numbers: "NUM",
  Deuteronomy: "DEU",
  Joshua: "JOS",
  Judges: "JDG",
  Ruth: "RUT",
  "1 Samuel": "1SA",
  "2 Samuel": "2SA",
  "1 Kings": "1KI",
  "2 Kings": "2KI",
  "1 Chronicles": "1CH",
  "2 Chronicles": "2CH",
  Ezra: "EZR",
  Nehemiah: "NEH",
  Esther: "EST",
  Job: "JOB",
  Psalm: "PSA",
  Psalms: "PSA",
  Proverbs: "PRO",
  Ecclesiastes: "ECC",
  "Song of Solomon": "SNG",
  Isaiah: "ISA",
  Jeremiah: "JER",
  Lamentations: "LAM",
  Ezekiel: "EZK",
  Daniel: "DAN",
  Hosea: "HOS",
  Joel: "JOL",
  Amos: "AMO",
  Obadiah: "OBA",
  Jonah: "JON",
  Micah: "MIC",
  Nahum: "NAM",
  Habakkuk: "HAB",
  Zephaniah: "ZEP",
  Haggai: "HAG",
  Zechariah: "ZEC",
  Malachi: "MAL",
  Matthew: "MAT",
  Mark: "MRK",
  Luke: "LUK",
  John: "JHN",
  Acts: "ACT",
  Romans: "ROM",
  "1 Corinthians": "1CO",
  "2 Corinthians": "2CO",
  Galatians: "GAL",
  Ephesians: "EPH",
  Philippians: "PHP",
  Colossians: "COL",
  "1 Thessalonians": "1TH",
  "2 Thessalonians": "2TH",
  "1 Timothy": "1TI",
  "2 Timothy": "2TI",
  Titus: "TIT",
  Philemon: "PHM",
  Hebrews: "HEB",
  James: "JAS",
  "1 Peter": "1PE",
  "2 Peter": "2PE",
  "1 John": "1JN",
  "2 John": "2JN",
  "3 John": "3JN",
  Jude: "JUD",
  Revelation: "REV",
};

/**
 * Opens the first chapter of a reference on YouVersion (Bible.com).
 * The link also opens the YouVersion app on a phone when it is installed.
 */
export function youVersionUrl(reference, translation = "NIV") {
  const first = String(reference).split(";")[0].trim();
  const match = first.match(/^(.+?)\s+(\d+)/);
  if (!match) return "https://www.bible.com/bible";
  const code = YOUVERSION_BOOK_CODES[match[1]];
  if (!code) return "https://www.bible.com/bible";
  const versionId = YOUVERSION_VERSION_IDS[translation] || YOUVERSION_VERSION_IDS.NIV;
  const versionLabel = YOUVERSION_VERSION_IDS[translation] ? translation : "NIV";
  return `https://www.bible.com/bible/${versionId}/${code}.${match[2]}.${versionLabel}`;
}

/** URL for the reader's chosen Bible website. */
export function readingSiteUrl(siteId, reference, translation = "NIV") {
  if (siteId === "youversion") return youVersionUrl(reference, translation);
  return bibleGatewayUrl(reference, translation);
}
