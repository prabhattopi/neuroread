import { describe, expect, it } from 'vitest';
import { simulateVisualStress } from './simulator';

describe('empathy visual stress simulator', () => {
  it('returns identical text when intensity is 0', () => {
    const text = 'Adaptive reading helps every student.';
    expect(
      simulateVisualStress(text, {
        intensity: 0,
        swapMiddleLetters: true,
        mirrorConfusablePairs: true,
        visualCrowding: true,
      }),
    ).toBe(text);
  });

  it('deterministically perturbs text when intensity is active', () => {
    const text = 'Understanding neuroplasticity requires patience and structured reading.';
    const opts = {
      intensity: 0.9,
      swapMiddleLetters: true,
      mirrorConfusablePairs: true,
      visualCrowding: true,
    };
    const first = simulateVisualStress(text, opts);
    const second = simulateVisualStress(text, opts);

    expect(first).toBe(second);
    expect(first).not.toBe(text);
  });
});
