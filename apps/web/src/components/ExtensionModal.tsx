import { Download, Puzzle, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';

interface ExtensionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExtensionModal({ isOpen, onClose }: ExtensionModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full rounded-2xl border border-indigo-400/35 bg-slate-900 p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
              <Puzzle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">NeuroRead Chrome Extension (MV3)</h2>
              <p className="text-xs text-slate-400">
                Use Bionic Lens, Focus Ruler, AI Simplifier &amp; Webcam Tracker on any website
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close extension modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <a
          href="/downloads/neuroread-extension.zip"
          download="neuroread-extension.zip"
          className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:opacity-95 text-white shadow-lg shadow-indigo-500/20 inline-flex items-center justify-center gap-2 transition"
        >
          <Download className="w-4 h-4" />
          Download Extension (.zip • Free Direct Build)
        </a>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5 text-xs text-slate-300">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            3-Step Setup (30 seconds — No Chrome Web Store account needed):
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
            <li>
              Unzip the downloaded <code className="text-cyan-300">neuroread-extension.zip</code>{' '}
              folder.
            </li>
            <li>
              Open <code className="text-cyan-300">chrome://extensions</code> in Chrome and toggle{' '}
              <strong>Developer mode</strong> ON (top-right).
            </li>
            <li>
              Click <strong>Load unpacked</strong>, select the unzipped folder, then open any
              article (like Wikipedia) and click the <strong>NeuroRead</strong> icon!
            </li>
          </ol>
        </div>

        <p className="text-[11px] text-slate-400 text-center">
          Click outside or press Esc to return to NeuroRead Studio
        </p>
      </div>
    </div>
  );
}
