export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

const LEFT_EYE_IDX = [33, 160, 158, 133, 153, 144] as const;
const RIGHT_EYE_IDX = [362, 385, 387, 263, 373, 380] as const;

function dist(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function eyeAspectRatio(
  landmarks: LandmarkPoint[],
  idx: readonly [number, number, number, number, number, number],
): number {
  const p1 = landmarks[idx[0]];
  const p2 = landmarks[idx[1]];
  const p3 = landmarks[idx[2]];
  const p4 = landmarks[idx[3]];
  const p5 = landmarks[idx[4]];
  const p6 = landmarks[idx[5]];
  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) return 0.3;
  const horiz = dist(p1, p4);
  if (horiz <= 1e-6) return 0.3;
  return (dist(p2, p6) + dist(p3, p5)) / (2 * horiz);
}

export function computeAverageEar(landmarks: LandmarkPoint[]): number {
  return (
    (eyeAspectRatio(landmarks, LEFT_EYE_IDX) + eyeAspectRatio(landmarks, RIGHT_EYE_IDX)) / 2
  );
}

export function computeSquintRatio(ear: number, neutralEar = 0.28): number {
  if (ear >= neutralEar - 0.02) return 0;
  if (ear < 0.16) return 0.4;
  return Math.min(1, Math.max(0, (neutralEar - 0.02 - ear) / 0.1));
}

export function computeHeadDriftDeg(landmarks: LandmarkPoint[]): number {
  const leftOuter = landmarks[33];
  const rightOuter = landmarks[263];
  const noseTip = landmarks[1];
  if (!leftOuter || !rightOuter || !noseTip) return 0;
  const rollDeg = Math.abs(
    (Math.atan2(rightOuter.y - leftOuter.y, rightOuter.x - leftOuter.x) * 180) / Math.PI,
  );
  const dLeft = Math.abs(noseTip.x - leftOuter.x);
  const dRight = Math.abs(rightOuter.x - noseTip.x);
  const span = dLeft + dRight;
  const yawDeg = span > 1e-5 ? (Math.abs(dLeft - dRight) / span) * 45 : 0;
  return Math.round(Math.max(rollDeg, yawDeg));
}
