import type { BionicOptions, BionicToken } from './types';

const TOKEN_REGEX = /([A-Za-z]+(?:'[A-Za-z]+)?)|(\s+)|([^\w\s]+|\d+)/g;

/**
 * Counts approximate English syllables in a word using vowel-cluster heuristics.
 * Used for both syllable-assisted reading and Flesch-Kincaid scoring.
 */
export function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  const trimmed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

/**
 * Splits a long word (>= 8 chars) into visual syllable-like chunks with middot hints
 * so dyslexic readers can decode unfamiliar academic terms without losing flow.
 */
export function splitIntoSyllableHint(word: string): string {
  if (word.length < 8 || !/^[A-Za-z]+$/.test(word)) {
    return word;
  }
  const chunks = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/gi);
  if (!chunks || chunks.length <= 1) {
    return word;
  }
  const joined = chunks.join('');
  if (joined.length < word.length) {
    chunks[chunks.length - 1] = `${chunks[chunks.length - 1]}${word.slice(joined.length)}`;
  }
  return chunks.join('·');
}

function clampFixation(ratio: number | undefined): number {
  if (ratio === undefined || Number.isNaN(ratio)) return 0.45;
  return Math.min(0.7, Math.max(0.25, ratio));
}

/**
 * Converts plain text into safe structured Bionic tokens (no raw HTML injection).
 * Both React UI and Chrome Extension DOM renderer consume these tokens directly.
 */
export function tokenizeBionic(text: string, options: BionicOptions = {}): BionicToken[] {
  if (!text) return [];

  const fixationRatio = clampFixation(options.fixationRatio);
  const saccadeStep = Math.max(1, Math.floor(options.saccadeStep ?? 1));
  const syllableAssist = options.syllableAssist ?? false;

  const tokens: BionicToken[] = [];
  let wordIndex = 0;

  for (const match of text.matchAll(TOKEN_REGEX)) {
    const raw = match[0];
    if (match[1]) {
      const shouldBold = wordIndex % saccadeStep === 0;
      wordIndex += 1;

      const leadLen = shouldBold
        ? raw.length <= 2
          ? 1
          : Math.max(1, Math.ceil(raw.length * fixationRatio))
        : 0;

      tokens.push({
        type: 'word',
        raw,
        lead: raw.slice(0, leadLen),
        rest: raw.slice(leadLen),
        syllableHint: syllableAssist ? splitIntoSyllableHint(raw) : undefined,
      });
    } else if (match[2]) {
      tokens.push({ type: 'whitespace', raw, lead: '', rest: raw });
    } else {
      tokens.push({ type: 'punctuation', raw, lead: '', rest: raw });
    }
  }

  return tokens;
}
