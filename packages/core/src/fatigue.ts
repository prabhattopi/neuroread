import type { AdaptiveRecommendation, CognitiveAssessment, CognitiveTelemetryInput } from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes a live Cognitive Load Score (0-100) and adaptive UI interventions from
 * privacy-preserving on-device eye, posture, and scroll telemetry.
 */
export function evaluateCognitiveLoad(input: CognitiveTelemetryInput): CognitiveAssessment {
  const triggers: string[] = [];
  let load = 12; // baseline attentive reading load

  // 1. Blink rate anomalies: staring (<7/min) or eye fatigue rapid blinking (>25/min)
  if (input.blinkRatePerMin > 25) {
    const excess = Math.min(28, (input.blinkRatePerMin - 25) * 1.8);
    load += excess;
    triggers.push('Rapid blinking detected (eye strain)');
  } else if (input.blinkRatePerMin > 0 && input.blinkRatePerMin < 7) {
    load += 16;
    triggers.push('Low blink rate detected (screen stare fatigue)');
  }

  // 2. Squinting / visual struggle
  const squint = clamp(input.squintRatio, 0, 1);
  if (squint >= 0.35) {
    load += Math.round(squint * 32);
    triggers.push('Sustained squinting detected (visual crowding / small text)');
  }

  // 3. Head posture / attention drift
  const drift = Math.abs(input.headDriftDeg);
  if (drift >= 14) {
    load += Math.min(20, Math.round((drift - 14) * 0.9));
    triggers.push('Posture drift / head tilt detected');
  }

  // 4. Gaze off-screen distraction
  if (input.gazeOffScreenMs >= 3500) {
    load += Math.min(22, Math.round(input.gazeOffScreenMs / 400));
    triggers.push('Frequent gaze drift away from text');
  }

  // 5. Re-read scroll loops (comprehension friction)
  if (input.reReadScrollLoops >= 2) {
    load += Math.min(24, input.reReadScrollLoops * 7);
    triggers.push('Repeated re-reading scroll loop');
  }

  // 6. Continuous session fatigue (gradual buildup after 20 mins)
  if (input.sessionMinutes > 20) {
    load += Math.min(18, Math.round((input.sessionMinutes - 20) * 0.6));
    triggers.push('Extended continuous reading session');
  }

  const cognitiveLoadScore = clamp(Math.round(load), 0, 100);
  const cognitiveBattery = 100 - cognitiveLoadScore;

  const state: CognitiveAssessment['state'] =
    cognitiveLoadScore >= 68
      ? 'overload'
      : cognitiveLoadScore >= 38
        ? 'mild_strain'
        : 'optimal';

  const recommendation: AdaptiveRecommendation =
    state === 'overload'
      ? {
          lineHeight: 2.0,
          letterSpacingEm: 0.08,
          enableFocusRuler: true,
          enableBionic: true,
          enableMicroChunking: true,
          suggestPlainEnglish: true,
          suggestVoiceReadout: true,
          suggestMicroBreak: input.sessionMinutes >= 20 || cognitiveLoadScore >= 82,
        }
      : state === 'mild_strain'
        ? {
            lineHeight: 1.8,
            letterSpacingEm: 0.05,
            enableFocusRuler: true,
            enableBionic: true,
            enableMicroChunking: false,
            suggestPlainEnglish: false,
            suggestVoiceReadout: false,
            suggestMicroBreak: false,
          }
        : {
            lineHeight: 1.65,
            letterSpacingEm: 0.02,
            enableFocusRuler: false,
            enableBionic: false,
            enableMicroChunking: false,
            suggestPlainEnglish: false,
            suggestVoiceReadout: false,
            suggestMicroBreak: false,
          };

  return {
    cognitiveLoadScore,
    cognitiveBattery,
    state,
    triggers,
    recommendation,
  };
}
