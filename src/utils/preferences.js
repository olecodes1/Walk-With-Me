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

/** Opens the passage on Bible Gateway in the reader's chosen translation. */
export function bibleGatewayUrl(reference, translation = "NIV") {
  const cleaned = String(reference).replace(/–/g, "-").replace(/\s+/g, " ").trim();
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(cleaned)}&version=${encodeURIComponent(
    translation || "NIV"
  )}`;
}
