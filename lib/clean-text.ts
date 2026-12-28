// Hidden characters scammers use to fool filters. Shared by the checker (lib/extract.ts) and the result
// screen (lib/highlight.ts), so the message on screen is the same text the red flags were quoted from.
export const ZERO_WIDTH = /[\u00AD\u180E\u200B-\u200D\u2060-\u2064\uFEFF]/g;
export const BIDI = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
export const TAG_CHARS = /[\u{E0000}-\u{E007F}]/gu;

/** Take out hidden characters, then turn styled letters (𝐏𝐚𝐲, ｐａｙ) into plain ones. It leaves £ and quotes alone. */
export const cleanText = (s: string) => s.replace(ZERO_WIDTH, "").replace(BIDI, "").replace(TAG_CHARS, "").normalize("NFKC");
