export interface TextStats {
  words: number;
  characters: number;
  readingMinutes: number;
}

const WORDS_PER_MINUTE = 200;

export function textStats(texts: string[]): TextStats {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
  let words = 0;
  let characters = 0;
  for (const text of texts) {
    characters += [...text].length;
    for (const part of segmenter.segment(text)) {
      if (part.isWordLike) words++;
    }
  }
  return {
    words,
    characters,
    readingMinutes: Math.ceil(words / WORDS_PER_MINUTE),
  };
}
