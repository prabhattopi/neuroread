import { countSyllables } from './bionic';
import type { JargonHit, ReadabilityReport } from './types';

/**
 * Offline plain-English glossary for frequent STEM, academic, and legal jargon.
 * Gives instant zero-latency tooltips even without an internet connection or API quota.
 */
const LOCAL_JARGON_GLOSSARY: Record<string, string> = {
  ubiquitous: 'found everywhere at the same time',
  epistemology: 'the study of how we know what is true',
  stochastic: 'driven by random probability rather than fixed rules',
  paradigm: 'a standard model or way of thinking about something',
  mitigate: 'make less severe, harmful, or painful',
  ameliorate: 'make a bad situation better',
  extrapolate: 'predict unknown outcomes using known trends',
  heuristic: 'a practical rule-of-thumb shortcut for solving problems',
  ambiguous: 'open to more than one meaning; unclear',
  dichotomy: 'a sharp split between two opposite things',
  synthesize: 'combine separate ideas or parts into one whole',
  superposition: 'existing in multiple possible states until measured',
  entanglement: 'a deep link where two particles share states instantly',
  decoherence: 'loss of fragile quantum state due to outside noise',
  neuroplasticity: 'the brain’s ability to rewire and form new connections',
  cognitive: 'related to thinking, understanding, and memory',
  proprioception: 'your body’s sense of where its parts are in space',
  homeostasis: 'keeping internal body conditions steady and balanced',
  pathophysiology: 'how a disease changes normal body functions',
  indemnify: 'protect someone from legal or financial loss',
  fiduciary: 'legally required to act in someone else’s best interest',
  unilateral: 'done by only one side without agreement from others',
  corroborate: 'confirm or back up with extra evidence',
  juxtaposition: 'placing two contrasting things side by side',
  exponential: 'growing faster and faster as the amount increases',
  algorithmic: 'following a step-by-step rule set',
  asynchronous: 'happening independently without waiting in line',
  immutable: 'impossible to change once created',
  orthographic: 'related to spelling and writing systems',
  phonological: 'related to speech sounds and how words are pronounced',
  saccade: 'a quick jump of the eyes from one word to the next',
  fixation: 'briefly pausing your eyes on a single spot while reading',
  halation: 'bright-on-dark glare effect that blurs text edges',
};

const COMPLEX_SUFFIX_REGEX = /(?:tion|sion|ization|ology|graphy|metric|morph|cally|ness|ity)$/i;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Analyzes text locally in <5ms for reading difficulty, estimated read time,
 * and academic jargon words.
 */
export function analyzeReadability(text: string, wordsPerMinute = 180): ReadabilityReport {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      avgWordsPerSentence: 0,
      fleschReadingEase: 100,
      fleschKincaidGrade: 0,
      difficulty: 'easy',
      estimatedMinutes: 0,
      jargonHits: [],
    };
  }

  const words = trimmed.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) ?? [];
  const sentences = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const wordCount = words.length;
  const sentenceCount = Math.max(1, sentences.length);

  if (wordCount === 0) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      avgWordsPerSentence: 0,
      fleschReadingEase: 100,
      fleschKincaidGrade: 0,
      difficulty: 'easy',
      estimatedMinutes: 0,
      jargonHits: [],
    };
  }

  let syllableCount = 0;
  const seenJargon = new Set<string>();
  const jargonHits: JargonHit[] = [];

  for (const rawWord of words) {
    const lower = rawWord.toLowerCase();
    const syllables = countSyllables(lower);
    syllableCount += syllables;

    if (seenJargon.has(lower)) continue;

    const glossaryMeaning = LOCAL_JARGON_GLOSSARY[lower];
    if (glossaryMeaning) {
      seenJargon.add(lower);
      jargonHits.push({
        word: rawWord,
        plainMeaning: glossaryMeaning,
        source: 'local-glossary',
      });
    } else if (syllables >= 4 && lower.length >= 10 && COMPLEX_SUFFIX_REGEX.test(lower)) {
      seenJargon.add(lower);
      jargonHits.push({
        word: rawWord,
        plainMeaning: 'Dense multi-syllable term — click Simplify for AI context',
        source: 'complexity-heuristic',
      });
    }
  }

  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllableCount / wordCount;

  const fleschReadingEase = clamp(
    Math.round((206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord) * 10) / 10,
    0,
    100,
  );
  const fleschKincaidGrade = clamp(
    Math.round((0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59) * 10) / 10,
    0,
    20,
  );

  const difficulty: ReadabilityReport['difficulty'] =
    fleschReadingEase >= 65 ? 'easy' : fleschReadingEase >= 42 ? 'moderate' : 'dense';

  const safeWpm = Math.max(60, wordsPerMinute);
  const estimatedMinutes = Math.max(1, Math.ceil(wordCount / safeWpm));

  return {
    wordCount,
    sentenceCount,
    syllableCount,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    fleschReadingEase,
    fleschKincaidGrade,
    difficulty,
    estimatedMinutes,
    jargonHits: jargonHits.slice(0, 12),
  };
}

/**
 * Breaks dense "wall-of-text" paragraphs into calm, digestible 1-2 sentence micro-chunks
 * to reduce visual crowding and working-memory overload.
 */
export function chunkParagraphs(text: string, maxSentencesPerChunk = 2): string[] {
  const clean = text.trim();
  if (!clean) return [];

  const rawParagraphs = clean
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  const step = Math.max(1, maxSentencesPerChunk);

  for (const para of rawParagraphs) {
    const sentences = para.match(/[^.!?]+(?:[.!?]+|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [
      para,
    ];
    if (sentences.length <= step) {
      chunks.push(para);
      continue;
    }
    for (let i = 0; i < sentences.length; i += step) {
      chunks.push(sentences.slice(i, i + step).join(' '));
    }
  }

  return chunks;
}
