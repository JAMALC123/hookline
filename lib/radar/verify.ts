// Does a web page really say the words we quote? Used by `npm run radar:verify`, never by the site itself.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", pound: "£", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: "-", mdash: "-", hellip: "..." };

/** One plain form for both sides, so curly quotes, dashes, spaces and capitals never decide it. The words still have to match. */
export const flat = (t: string) =>
  t
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u200b\u00ad\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();

/** The words on a page, without its code. */
export function pageText(html: string): string {
  return flat(
    html
      .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      // A gap between paragraphs, none inside a sentence that has a link or bold words in it.
      .replace(/<\/?(?:p|div|br|li|ul|ol|h[1-6]|td|tr|section|article|blockquote)\b[^>]*>/gi, " ")
      .replace(/<[^>]*>/g, "")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
      .replace(/&([a-z]+);/gi, (all, n) => ENTITIES[n.toLowerCase()] ?? all),
  );
}

/** The quotes that aren't on the page, word for word. */
export const missing = (quotes: string[], html: string) => {
  const text = pageText(html);
  return quotes.filter((q) => !text.includes(flat(q)));
};
