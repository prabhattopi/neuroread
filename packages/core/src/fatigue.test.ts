import { describe, expect, it } from 'vitest';
import { evaluateCognitiveLoad } from './fatigue';

describe('cognitive load & fatigue engine', () => {
  it('reports optimal state and high battery for healthy reading telemetry', () => {
    const result = evaluateCognitiveLoad({
      blinkRatePerMin: 15,
      squintRatio: 0.05,
      headDriftDeg: 4,
      gazeOffScreenMs: 500,
      reReadScrollLoops: 0,
      sessionMinutes: 10,
    });

    expect(result.state).toBe('optimal');
    expect(result.cognitiveBattery).toBeGreaterThanOrEqual(80);
    expect(result.triggers).toHaveLength(0);
    expect(result.recommendation.enableFocusRuler).toBe(false);
  });

  it('triggers overload interventions when eye strain and re-reading spike', () => {
    const result = evaluateCognitiveLoad({
      blinkRatePerMin: 34,
      squintRatio: 0.65,
      headDriftDeg: 22,
      gazeOffScreenMs: 6000,
      reReadScrollLoops: 4,
      sessionMinutes: 35,
    });

    expect(result.state).toBe('overload');
    expect(result.cognitiveLoadScore).toBeGreaterThanOrEqual(68);
    expect(result.triggers.length).toBeGreaterThanOrEqual(4);
    expect(result.recommendation.enableFocusRuler).toBe(true);
    expect(result.recommendation.enableMicroChunking).toBe(true);
    expect(result.recommendation.suggestPlainEnglish).toBe(true);
    expect(result.recommendation.suggestMicroBreak).toBe(true);
  });
});
