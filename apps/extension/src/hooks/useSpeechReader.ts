import { useCallback, useEffect, useState } from 'react';

export function useSpeechReader() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(1.0);

  const stop = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, [supported]);

  const play = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return;
      stop();
      const utterance = new SpeechSynthesisUtterance(text.trim());
      utterance.rate = rate;
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      setIsSpeaking(true);
      setIsPaused(false);
      window.speechSynthesis.speak(utterance);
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

  return { supported, isSpeaking, isPaused, rate, setRate, play, pause, resume, stop };
}
