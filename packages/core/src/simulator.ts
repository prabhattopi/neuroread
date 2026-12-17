import type { EmpathySimulationOptions } from './types';

const MIRROR_MAP: Record<string, string> = {
  b: 'd',
  d: 'b',
  p: 'q',
  q: 'p',
};

function deterministicHash(str: string, index: number): number {
  let h = 2166136261 ^ index;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Deterministic Dyslexia & Visual-Stress Empathy Simulator.
 * Lets educators and judges experience letter transposition, b/d/p/q mirroring,
 * and visual crowding—then toggle NeuroRead's adaptive fix in 1 click.
 */
export function simulateVisualStress(
  text: string,
  options: EmpathySimulationOptions,
): string {
  const intensity = Math.min(1, Math.max(0, options.intensity));
  if (!text || intensity <= 0) return text;

  let wordIdx = 0;
  return text.replace(/[A-Za-z]+/g, (word) => {
    const idx = wordIdx;
    wordIdx += 1;

    if (word.length < 4) {
      if (options.mirrorConfusablePairs && intensity >= 0.4) {
        return word
          .split('')
          .map((ch, ci) => {
            const lower = ch.toLowerCase();
            if (MIRROR_MAP[lower] && deterministicHash(word, idx + ci) < intensity * 0.45) {
              const mapped = MIRROR_MAP[lower]!;
              return ch === ch.toUpperCase() ? mapped.toUpperCase() : mapped;
            }
            return ch;
          })
          .join('');
      }
      return word;
    }

    const chars = word.split('');

    if (options.swapMiddleLetters && deterministicHash(word, idx) < intensity * 0.75) {
      const swapAt = 1 + Math.floor(deterministicHash(word, idx + 7) * (chars.length - 3));
      const tmp = chars[swapAt]!;
      chars[swapAt] = chars[swapAt + 1]!;
      chars[swapAt + 1] = tmp;
    }

    if (options.mirrorConfusablePairs) {
      for (let i = 0; i < chars.length; i += 1) {
        const ch = chars[i]!;
        const lower = ch.toLowerCase();
        if (MIRROR_MAP[lower] && deterministicHash(word, idx * 31 + i) < intensity * 0.4) {
          const mapped = MIRROR_MAP[lower]!;
          chars[i] = ch === ch.toUpperCase() ? mapped.toUpperCase() : mapped;
        }
      }
    }

    return chars.join('');
  });
}
