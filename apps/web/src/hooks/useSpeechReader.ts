import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeechReaderState {
  supported: boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  activeCharIndex: number | null;
  rate: number;
  setRate: (rate: number) => void;
  play: (text: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

/**
 * Synchronized Word-by-Word Text-to-Speech hook using Web Speech Synthesis.
 * Tracks exact charIndex via `onboundary` (with smart timer estimation fallback
 * if a system voice doesn't emit word boundary events).
 */
export function useSpeechReader(): SpeechReaderState {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeCharIndex, setActiveCharIndex] = useState<number | null>(null);
  const [rate, setRate] = useState<number>(1.0);

  const fallbackTimerRef = useRef<number | null>(null);
  const boundarySeenRef = useRef<boolean>(false);

  const clearFallbackTimer = () => {
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const stop = useCallback(() => {
    clearFallbackTimer();
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveCharIndex(null);
  }, [supported]);

  const play = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return;
      stop();

      const cleanText = text.trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = rate;

      // Prefer clear natural English voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.startsWith('en') && v.name.toLowerCase().includes('natural')) ??
        voices.find((v) => v.lang.startsWith('en-US')) ??
        voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;

      boundarySeenRef.current = false;

      utterance.onboundary = (event) => {
        if (event.name === 'word' || typeof event.charIndex === 'number') {
          boundarySeenRef.current = true;
          clearFallbackTimer();
          setActiveCharIndex(event.charIndex);
        }
      };

      utterance.onend = () => {
        clearFallbackTimer();
        setIsSpeaking(false);
        setIsPaused(false);
        setActiveCharIndex(null);
      };

      utterance.onerror = () => {
        clearFallbackTimer();
        setIsSpeaking(false);
        setIsPaused(false);
        setActiveCharIndex(null);
      };

      setIsSpeaking(true);
      setIsPaused(false);
      setActiveCharIndex(0);
      window.speechSynthesis.speak(utterance);

      // Estimate character progression only if voice never emits onboundary
      const wordMatches = [...cleanText.matchAll(/\S+/g)];
      let wordPtr = 0;
      const msPerWord = Math.round(350 / rate);
      fallbackTimerRef.current = window.setInterval(() => {
        if (boundarySeenRef.current || window.speechSynthesis.paused) return;
        wordPtr += 1;
        const match = wordMatches[wordPtr];
        if (match && typeof match.index === 'number') {
          setActiveCharIndex(match.index);
        }
      }, msPerWord);
    },
    [supported, rate, stop],
  );

  const pause = useCallback(() => {
    if (!supported || !isSpeaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [supported, isSpeaking]);

  const resume = useCallback(() => {
    if (!supported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [supported, isPaused]);

  useEffect(() => stop, [stop]);

  return {
    supported,
    isSpeaking,
    isPaused,
    activeCharIndex,
    rate,
    setRate,
    play,
    pause,
    resume,
    stop,
  };
}
