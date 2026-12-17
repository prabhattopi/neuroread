import { splitIntoSyllableHint, type JargonHit } from '@neuroread/core';
import { BookMarked, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';

interface JargonPopoverProps {
  selectedWord: JargonHit | null;
  allHits: JargonHit[];
  drawerOpen: boolean;
  onSelectWord: (hit: JargonHit) => void;
  onCloseWord: () => void;
  onCloseDrawer: () => void;
}

/**
 * Dismissible floating word decoder + slide-over glossary drawer.
 * Closes cleanly via X button, clicking anywhere on the backdrop, or pressing Escape.
 */
export function JargonOverlay({
  selectedWord,
  allHits,
  drawerOpen,
  onSelectWord,
  onCloseWord,
  onCloseDrawer,
}: JargonPopoverProps) {
  useEffect(() => {
    if (!selectedWord && !drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseWord();
        onCloseDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWord, drawerOpen, onCloseWord, onCloseDrawer]);

  return (
    <>
      {/* 1. Floating Word Popup (when clicking an underlined word in the text) */}
      {selectedWord && (
        <div
          onClick={onCloseWord}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-2xl border border-indigo-400/40 bg-slate-900 p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Instant Plain-English Decoder
                </span>
                <h3 className="text-xl font-bold text-white mt-0.5">{selectedWord.word}</h3>
                {splitIntoSyllableHint(selectedWord.word) !== selectedWord.word && (
                  <p className="text-xs text-cyan-300 mt-0.5 font-mono">
                    {splitIntoSyllableHint(selectedWord.word)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onCloseWord}
                aria-label="Close definition"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-sm text-slate-200 leading-relaxed">
              {selectedWord.plainMeaning}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                {selectedWord.source === 'local-glossary'
                  ? 'Offline Glossary (0ms)'
                  : 'Complex Term Flagged'}
              </span>
              <span>Click outside or press Esc to close</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Slide-Over Glossary Drawer (all detected jargon terms) */}
      {drawerOpen && (
        <div
          onClick={onCloseDrawer}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex justify-end"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold text-white">
                  Jargon Glossary ({allHits.length} terms)
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Close glossary drawer"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2.5">
              {allHits.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No complex jargon detected — this passage is already clear and readable!
                </p>
              ) : (
                allHits.map((hit) => (
                  <button
                    key={hit.word}
                    type="button"
                    onClick={() => {
                      onCloseDrawer();
                      onSelectWord(hit);
                    }}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 hover:border-indigo-500/50 transition cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{hit.word}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300">
                        {hit.source === 'local-glossary' ? 'Offline' : 'AI Ready'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{hit.plainMeaning}</p>
                  </button>
                ))
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-800 text-[11px] text-slate-400 text-center">
              Click anywhere outside or press Esc to return to reading
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
