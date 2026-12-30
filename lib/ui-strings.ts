// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's own code uses, in the primary language. */
const primary = {
  menuLabel: "Menu",
  chooseFile: "Choose a photo or video",
  dropHint: "or drop it here — JPEG, PNG, WebP or MP4",
  readyLabel: "Strip labels & metadata",
  notReadyLabel: "Choose a file to strip",
  workingScan: "Reading the file for embedded labels…",
  workingClean: "Writing a clean copy in your browser…",
  workingNote: "Your file never leaves this tab.",
  trySample: "Try the sample photo",
  sampleCaption: "Sample: a PNG carrying EXIF, XMP and a Software tag",
  removedTitle: "Labels found and removed",
  noMeta: "No hidden labels found in this file. The clean copy is byte-identical — nothing was embedded.",
  reportNote: "Every label above was present in your file; the clean copy below has none of them.",
  cleanTitle: "Clean file",
  download: "Download clean file",
  startOver: "Strip another file",
  errorUnsupported: "This file type is not supported. Try a JPEG, PNG or WebP photo, or an MP4 video.",
  errorTooLarge: "This file is larger than 200 MB. Try a smaller file.",
  errorDecode: "This browser could not read that file. It may be damaged — try another file.",
  errorVideo: "This video's metadata sits where it cannot be removed without corrupting playback. Re-export the video without metadata instead.",
  reportDimensions: "Dimensions",
  reportSource: "Source file",
  reportResult: "Clean copy",
  sampleLabel: "Sample",
  freeLeft: "{n} of 3 free files left today",
  freeLimitTitle: "Daily free limit reached",
  freeLimitBody: "You have used all 3 free files for today. Paid plans lift the daily limit and remove it entirely.",
  freeLimitAction: "See plans",
  errorChooseFirst: "Choose a photo or video first — press Choose a photo or video (or drop a file in), then press the button again.",
  errorFreeLimit: "Today's 3 free files are used up. See plans to lift the limit.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
