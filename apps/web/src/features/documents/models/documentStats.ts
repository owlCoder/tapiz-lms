/** Average silent reading speed for prose, used for the estimate only. */
const WORDS_PER_MINUTE = 200;

/**
 * Paragraphs, sentences and reading time of a document's text blocks. Headings are not sentences:
 * they rarely end in punctuation. A run like "?!" ends one sentence, and a trailing fragment
 * without a terminator still counts.
 */
export function documentStats(blocks: { heading: boolean; text: string }[], words: number) {
  const prose = blocks.filter((block) => !block.heading).map((block) => block.text.trim()).filter(Boolean);
  const sentences = prose.reduce((total, text) => total + (text.match(/[.!?…]+(\s|$)/g)?.length || 1), 0);

  return { words, paragraphs: prose.length, sentences, minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)) };
}
