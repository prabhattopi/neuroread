export type PresetId =
  | 'standard'
  | 'dyslexia_comfort'
  | 'adhd_tunnel'
  | 'irlen_mint'
  | 'night_calm';

export type TintId = 'none' | 'cream' | 'mint' | 'sky' | 'night';

export type FontFamilyId = 'sans' | 'lexend' | 'opendyslexic' | 'atkinson' | 'mono';

export interface ReadingProfile {
  id: PresetId;
  name: string;
  description: string;
  fontFamily: FontFamilyId;
  fontSizePx: number;
  lineHeight: number;
  letterSpacingEm: number;
  wordSpacingEm: number;
  maxWidthCh: number;
  tint: TintId;
  bionicEnabled: boolean;
  bionicFixation: number; // 0.3 to 0.65
  focusRulerEnabled: boolean;
  syllableAssist: boolean;
  microChunking: boolean;
}

export interface BionicToken {
  type: 'word' | 'whitespace' | 'punctuation';
  raw: string;
  lead: string;
  rest: string;
  syllableHint?: string;
}

export interface BionicOptions {
  fixationRatio?: number;
  saccadeStep?: number;
  syllableAssist?: boolean;
}

export interface JargonHit {
  word: string;
  plainMeaning: string;
  source: 'local-glossary' | 'complexity-heuristic';
}

export interface ReadabilityReport {
  wordCount: number;
  sentenceCount: number;
  syllableCount: number;
  avgWordsPerSentence: number;
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  difficulty: 'easy' | 'moderate' | 'dense';
  estimatedMinutes: number;
  jargonHits: JargonHit[];
}

export type FatigueState = 'optimal' | 'mild_strain' | 'overload';

export interface CognitiveTelemetryInput {
  /** Normal resting blink rate ~12-18/min; >26 or <7 indicates strain/staring */
  blinkRatePerMin: number;
  /** 0 (wide open) to 1 (eyes nearly closed / heavy squinting) */
  squintRatio: number;
  /** Absolute head pitch/yaw drift in degrees from neutral reading posture */
  headDriftDeg: number;
  /** Milliseconds gaze spent away from reading area in last 30s */
  gazeOffScreenMs: number;
  /** Number of upward re-read scroll reversals in the last 45s */
  reReadScrollLoops: number;
  /** Continuous reading duration in minutes without a break */
  sessionMinutes: number;
}

export interface AdaptiveRecommendation {
  lineHeight: number;
  letterSpacingEm: number;
  enableFocusRuler: boolean;
  enableBionic: boolean;
  enableMicroChunking: boolean;
  suggestPlainEnglish: boolean;
  suggestVoiceReadout: boolean;
  suggestMicroBreak: boolean;
}

export interface CognitiveAssessment {
  cognitiveLoadScore: number; // 0 (relaxed) to 100 (overloaded)
  cognitiveBattery: number; // 100 (fresh) to 0 (drained)
  state: FatigueState;
  triggers: string[];
  recommendation: AdaptiveRecommendation;
}

export interface EmpathySimulationOptions {
  /** 0 (off) to 1 (strong dyslexia/visual-stress simulation) */
  intensity: number;
  swapMiddleLetters: boolean;
  mirrorConfusablePairs: boolean;
  visualCrowding: boolean;
}
