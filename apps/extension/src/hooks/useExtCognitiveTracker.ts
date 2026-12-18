import {
  evaluateCognitiveLoad,
  type CognitiveAssessment,
  type CognitiveTelemetryInput,
} from '@neuroread/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { computeAverageEar, computeHeadDriftDeg, computeSquintRatio } from '../utils/visionMath';

export type TrackerMode = 'standby' | 'webcam' | 'simulated';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const DEFAULT_TELEMETRY: CognitiveTelemetryInput = {
  blinkRatePerMin: 15,
  squintRatio: 0.05,
  headDriftDeg: 4,
  gazeOffScreenMs: 0,
  reReadScrollLoops: 0,
  sessionMinutes: 2,
};

export function useExtCognitiveTracker() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const landmarkerRef = useRef<import('@mediapipe/tasks-vision').FaceLandmarker | null>(null);

  const [mode, setMode] = useState<TrackerMode>('standby');
  const [initializing, setInitializing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [needsTabPermission, setNeedsTabPermission] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [liveEar, setLiveEar] = useState<number>(0.29);
  const [telemetry, setTelemetry] = useState<CognitiveTelemetryInput>(DEFAULT_TELEMETRY);

  const blinkTimestampsRef = useRef<number[]>([]);
  const wasEyeClosedRef = useRef(false);
  const offScreenAccumRef = useRef(0);
  const lastFrameTimeRef = useRef<number>(0);

  const assessment: CognitiveAssessment = useMemo(
    () => evaluateCognitiveLoad(telemetry),
    [telemetry],
  );

  const stopWebcam = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setFaceDetected(false);
    setInitializing(false);
    setMode((prev) => (prev === 'webcam' ? 'standby' : prev));
  }, []);

  const startWebcam = useCallback(async () => {
    setCameraError(null);
    setNeedsTabPermission(false);
    setInitializing(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Webcam API unavailable in this view.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 400 }, height: { ideal: 300 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;

      if (!landmarkerRef.current) {
        const vision = await import('@mediapipe/tasks-vision');
        const wasmUrl = (browser.runtime.getURL as (path: string) => string)('/mediapipe/wasm');
        const fileset = await vision.FilesetResolver.forVisionTasks(wasmUrl);
        try {
          landmarkerRef.current = await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numFaces: 1,
          });
        } catch {
          landmarkerRef.current = await vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
            runningMode: 'VIDEO',
            numFaces: 1,
          });
        }
      }

      setMode('webcam');
      setInitializing(false);
    } catch (err) {
      stopWebcam();
      const msg = err instanceof Error ? err.message : 'Camera permission needed';
      if (msg.toLowerCase().includes('dismiss') || msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('notallowed')) {
        setNeedsTabPermission(true);
      }
      setCameraError(msg);
    }
  }, [stopWebcam]);

  useEffect(() => {
    if (mode !== 'webcam') return;
    const video = videoRef.current;
    const stream = streamRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !stream || !landmarker) return;

    video.srcObject = stream;
    void video.play().catch(() => undefined);

    let active = true;
    const tick = (now: number) => {
      if (!active) return;
      rafRef.current = requestAnimationFrame(tick);
      if (now - lastFrameTimeRef.current < 110) return;
      const dt = lastFrameTimeRef.current ? now - lastFrameTimeRef.current : 110;
      lastFrameTimeRef.current = now;
      if (video.readyState < 2) return;

      const result = landmarker.detectForVideo(video, now);
      const landmarks = result.faceLandmarks?.[0];
      if (!landmarks) {
        setFaceDetected(false);
        offScreenAccumRef.current = Math.min(12000, offScreenAccumRef.current + dt);
        setTelemetry((prev) => ({
          ...prev,
          gazeOffScreenMs: Math.round(offScreenAccumRef.current),
        }));
        return;
      }

      setFaceDetected(true);
      offScreenAccumRef.current = Math.max(0, offScreenAccumRef.current - dt * 1.5);
      const ear = computeAverageEar(landmarks);
      setLiveEar(Math.round(ear * 100) / 100);

      if (ear < 0.2 && !wasEyeClosedRef.current) {
        wasEyeClosedRef.current = true;
      } else if (ear >= 0.22 && wasEyeClosedRef.current) {
        wasEyeClosedRef.current = false;
        blinkTimestampsRef.current.push(now);
      }

      const cutoff = now - 60_000;
      blinkTimestampsRef.current = blinkTimestampsRef.current.filter((t) => t >= cutoff);
      const blinkRate = Math.max(12, blinkTimestampsRef.current.length);
      const squint = computeSquintRatio(ear);
      const drift = computeHeadDriftDeg(landmarks);

      setTelemetry((prev) => ({
        ...prev,
        blinkRatePerMin: blinkRate,
        squintRatio: Math.round((prev.squintRatio * 0.7 + squint * 0.3) * 100) / 100,
        headDriftDeg: drift,
        gazeOffScreenMs: Math.round(offScreenAccumRef.current),
      }));
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [mode]);

  useEffect(() => {
    return () => {
      stopWebcam();
      landmarkerRef.current?.close();
    };
  }, [stopWebcam]);

  const applySimulationPreset = useCallback(
    (preset: 'optimal' | 'mild' | 'overload') => {
      if (mode === 'webcam') stopWebcam();
      setMode('simulated');
      if (preset === 'optimal') {
        setTelemetry(DEFAULT_TELEMETRY);
      } else if (preset === 'mild') {
        setTelemetry({
          blinkRatePerMin: 27,
          squintRatio: 0.42,
          headDriftDeg: 15,
          gazeOffScreenMs: 2200,
          reReadScrollLoops: 2,
          sessionMinutes: 18,
        });
      } else {
        setTelemetry({
          blinkRatePerMin: 34,
          squintRatio: 0.68,
          headDriftDeg: 24,
          gazeOffScreenMs: 5800,
          reReadScrollLoops: 4,
          sessionMinutes: 32,
        });
      }
    },
    [mode, stopWebcam],
  );

  return {
    videoRef,
    mode,
    initializing,
    cameraError,
    needsTabPermission,
    faceDetected,
    liveEar,
    telemetry,
    assessment,
    startWebcam,
    stopWebcam,
    applySimulationPreset,
  };
}
