import { describe, expect, it } from 'vitest';
import { countSyllables, splitIntoSyllableHint, tokenizeBionic } from './bionic';

describe('bionic engine', () => {
  it('tokenizes words, whitespace, and punctuation cleanly without dropping text', () => {
    const sample = "Cognitive load, isn't simple!";
    const tokens = tokenizeBionic(sample, { fixationRatio: 0.5 });

    expect(tokens.map((t) => t.raw).join('')).toBe(sample);
    const firstWord = tokens.find((t) => t.type === 'word');
    expect(firstWord?.lead).toBe('Cogni');
    expect(firstWord?.rest).toBe('tive');
  });

  it('respects saccadeStep by only bolding every Nth word', () => {
    const tokens = tokenizeBionic('one two three four', { saccadeStep: 2 });
    const words = tokens.filter((t) => t.type === 'word');
    expect(words[0]?.lead.length).toBeGreaterThan(0);
    expect(words[1]?.lead).toBe('');
    expect(words[2]?.lead.length).toBeGreaterThan(0);
    expect(words[3]?.lead).toBe('');
  });

  it('adds syllable hints only for long words when syllableAssist is enabled', () => {
    expect(splitIntoSyllableHint('cat')).toBe('cat');
    const hinted = splitIntoSyllableHint('neuroplasticity');
    expect(hinted).toContain('·');
    expect(hinted.replace(/·/g, '')).toBe('neuroplasticity');
  });

  it('counts syllables accurately for common academic words', () => {
    expect(countSyllables('cat')).toBe(1);
    expect(countSyllables('reading')).toBe(2);
    expect(countSyllables('cognitive')).toBe(3);
  });
});
