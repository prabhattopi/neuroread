import { describe, expect, it } from 'vitest';
import { analyzeReadability, chunkParagraphs } from './readability';

describe('readability & jargon analyzer', () => {
  it('handles empty text gracefully', () => {
    const report = analyzeReadability('   ');
    expect(report.wordCount).toBe(0);
    expect(report.difficulty).toBe('easy');
    expect(report.jargonHits).toEqual([]);
  });

  it('detects dense academic text and extracts local jargon meanings', () => {
    const denseText =
      'Quantum decoherence and superposition create ubiquitous epistemological challenges for stochastic algorithmic models.';
    const report = analyzeReadability(denseText);

    expect(report.difficulty).toBe('dense');
    expect(report.fleschReadingEase).toBeLessThan(45);
    expect(report.jargonHits.some((j) => j.word.toLowerCase() === 'superposition')).toBe(true);
    expect(report.jargonHits.some((j) => j.source === 'local-glossary')).toBe(true);
  });

  it('breaks long paragraphs into 2-sentence micro-chunks', () => {
    const longPara =
      'Sentence one is short. Sentence two explains more. Sentence three adds detail. Sentence four concludes.';
    const chunks = chunkParagraphs(longPara, 2);

    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toBe('Sentence one is short. Sentence two explains more.');
    expect(chunks[1]).toBe('Sentence three adds detail. Sentence four concludes.');
  });
});
