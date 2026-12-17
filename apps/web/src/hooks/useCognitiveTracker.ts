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

export function useCognitiveTracker() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const landmarkerRef = useRef<import('@mediapipe/tasks-vision').FaceLandmarker | null>(null);

  const [mode, setMode] = useState<TrackerMode>('standby');
  const [initializing, setInitializing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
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
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setFaceDetected(false);
    setInitializing(false);
    setMode((prev) => (prev === 'webcam' ? 'standby' : prev));
  }, []);

  const startWebcam = useCallback(async () => {
    setCameraError(null);
    setInitializing(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Webcam API is not available in this browser context.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;

      if (!landmarkerRef.current) {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks('/mediapipe/wasm');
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
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Could not start webcam. You can still use Demo Simulation mode.',
      );
    }
  }, [stopWebcam]);

  // Attach MediaStream to video element & run throttled ~10fps FaceLandmarker loop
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

      // Process at ~10 FPS to keep CPU/battery ultra-light while reading
      if (now - lastFrameTimeRef.current < 100) return;
      const dt = lastFrameTimeRef.current ? now - lastFrameTimeRef.current : 100;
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

      // Blink detection with hysteresis
      if (ear < 0.2 && !wasEyeClosedRef.current) {
        wasEyeClosedRef.current = true;
      } else if (ear >= 0.22 && wasEyeClosedRef.current) {
        wasEyeClosedRef.current = false;
        blinkTimestampsRef.current.push(now);
      }

      // Keep rolling 60-second blink window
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

  // Cleanup camera on unmount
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
        setTelemetry({
          blinkRatePerMin: 15,
          squintRatio: 0.05,
          headDriftDeg: 3,
          gazeOffScreenMs: 0,
          reReadScrollLoops: 0,
          sessionMinutes: 4,
        });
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

  const recordReReadLoop = useCallback(() => {
    setTelemetry((prev) => ({
      ...prev,
      reReadScrollLoops: Math.min(8, prev.reReadScrollLoops + 1),
    }));
  }, []);

  const resetFrictionCounters = useCallback(() => {
    offScreenAccumRef.current = 0;
    setTelemetry((prev) => ({
      ...prev,
      reReadScrollLoops: 0,
      gazeOffScreenMs: 0,
      squintRatio: 0.05,
      blinkRatePerMin: 15,
      headDriftDeg: 4,
    }));
  }, []);

  return {
    videoRef,
    mode,
    initializing,
    cameraError,
    faceDetected,
    liveEar,
    telemetry,
    assessment,
    startWebcam,
    stopWebcam,
    applySimulationPreset,
    setTelemetry,
    recordReReadLoop,
    resetFrictionCounters,
  };
}
