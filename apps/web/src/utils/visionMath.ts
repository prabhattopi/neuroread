export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

// MediaPipe FaceMesh / FaceLandmarker canonical 6-point eye contours
const LEFT_EYE_IDX = [33, 160, 158, 133, 153, 144] as const;
const RIGHT_EYE_IDX = [362, 385, 387, 263, 373, 380] as const;

function dist(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function eyeAspectRatio(landmarks: LandmarkPoint[], idx: readonly [number, number, number, number, number, number]): number {
  const p1 = landmarks[idx[0]];
  const p2 = landmarks[idx[1]];
  const p3 = landmarks[idx[2]];
  const p4 = landmarks[idx[3]];
  const p5 = landmarks[idx[4]];
  const p6 = landmarks[idx[5]];
  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0.3;

  const horiz = dist(p1, p4);
  if (horiz <= 1e-6) return 0.3;
  const vert = dist(p2, p6) + dist(p3, p5);
  return vert / (2 * horiz);
}

/**
 * Computes averaged Eye Aspect Ratio (EAR) from 468/478 MediaPipe FaceLandmarker points.
 * Typical relaxed open eye EAR is ~0.27–0.34; blink dips below ~0.20; squint sits ~0.20–0.24.
 */
export function computeAverageEar(landmarks: LandmarkPoint[]): number {
  const left = eyeAspectRatio(landmarks, LEFT_EYE_IDX);
  const right = eyeAspectRatio(landmarks, RIGHT_EYE_IDX);
  return (left + right) / 2;
}

/**
 * Estimates squint ratio (0 = relaxed open eyes, 1 = heavy squint/strain)
 * relative to a neutral baseline EAR (~0.28).
 */
export function computeSquintRatio(ear: number, neutralEar = 0.28): number {
  if (ear >= neutralEar - 0.02) return 0;
  // Exclude full blink dips (< 0.16) from sustained squint calculation
  if (ear < 0.16) return 0.4;
  const ratio = (neutralEar - 0.02 - ear) / 0.1;
  return Math.min(1, Math.max(0, ratio));
}

/**
 * Estimates head roll/yaw drift in degrees using outer eye corners (33, 263)
 * and nose bridge (1) symmetry—runs locally with zero heavy matrix math.
 */
export function computeHeadDriftDeg(landmarks: LandmarkPoint[]): number {
  const leftOuter = landmarks[33];
  const rightOuter = landmarks[263];
  const noseTip = landmarks[1];
  if (!leftOuter || !rightOuter || !noseTip) return 0;

  // Roll angle from eye line
  const rollRad = Math.atan2(rightOuter.y - leftOuter.y, rightOuter.x - leftOuter.x);
  const rollDeg = Math.abs((rollRad * 180) / Math.PI);

  // Horizontal yaw asymmetry from nose-to-eye distances
  const dLeft = Math.abs(noseTip.x - leftOuter.x);
  const dRight = Math.abs(rightOuter.x - noseTip.x);
  const span = dLeft + dRight;
  const yawDeg = span > 1e-5 ? (Math.abs(dLeft - dRight) / span) * 45 : 0;

  return Math.round(Math.max(rollDeg, yawDeg));
}
