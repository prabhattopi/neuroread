import { FileUp, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { extractTextFromFile } from '../utils/pdf';

interface TextInputModalProps {
  isOpen: boolean;
  initialText: string;
  onClose: () => void;
  onApplyText: (newText: string) => void;
}

export function TextInputModal({
  isOpen,
  initialText,
  onClose,
  onApplyText,
}: TextInputModalProps) {
  const [draft, setDraft] = useState(initialText);
  const [error, setError] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setLoadingPdf(true);
    try {
      const extracted = await extractTextFromFile(file);
      setDraft(extracted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read file.');
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleApply = () => {
    if (!draft.trim()) {
      setError('Please paste some text or upload a PDF first.');
      return;
    }
    onApplyText(draft.trim());
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Load Study Material (100% Private)</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-700 hover:border-indigo-400 bg-slate-950/60 p-4 text-xs text-slate-300 cursor-pointer transition">
          <FileUp className="w-4 h-4 text-cyan-400" />
          <span>
            {loadingPdf
              ? 'Extracting text from PDF in your browser...'
              : 'Click to upload a .PDF, .TXT, or .MD file (processed locally)'}
          </span>
          <input
            type="file"
            accept=".pdf,.txt,.md"
            onChange={handleFile}
            className="hidden"
          />
        </label>

        {error && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={9}
          placeholder="Paste lecture notes, textbook paragraphs, or research abstracts here..."
          className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
          >
            Load Into NeuroRead
          </button>
        </div>
      </div>
    </div>
  );
}
