import { Eye, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface EyeResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteReset: () => void;
}

/**
 * 20-20-20 Rule guided eye & breathing micro-break modal.
 * Dismissible via X, Escape, or backdrop click.
 */
export function EyeResetModal({ isOpen, onClose, onCompleteReset }: EyeResetModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(20);

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(20);
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-md w-full rounded-2xl border border-emerald-400/40 bg-slate-900 p-6 shadow-2xl text-center space-y-4"
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
          <Eye className="w-7 h-7" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-white">20-20-20 Visual Reset</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Look away from your screen at something 20 feet away, relax your shoulders, and blink
            slowly.
          </p>
        </div>

        <div className="py-3">
          <span className="text-4xl font-bold tabular-nums text-emerald-300">
            {secondsLeft}s
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            onCompleteReset();
            onClose();
          }}
          className="w-full py-2.5 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {secondsLeft === 0 ? 'I Feel Refreshed — Resume Reading' : 'Resume & Reset Strain Score'}
        </button>
      </div>
    </div>
  );
}
