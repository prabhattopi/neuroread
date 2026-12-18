import type { CognitiveAssessment, ReadabilityReport } from '@neuroread/core';
import { Activity, BookOpen, Brain, Eye, FileUp, Puzzle, Sparkles, Wand2 } from 'lucide-react';
import { SAMPLE_DOCUMENTS } from '../data/samples';

interface HeaderBarProps {
  activeSampleId: string;
  onSelectSample: (id: string) => void;
  onOpenInputModal: () => void;
  onOpenExtensionModal: () => void;
  readability: ReadabilityReport;
  assessment: CognitiveAssessment;
  webcamActive: boolean;
  onOpenFocusTab: () => void;
  empathyActive: boolean;
  onToggleEmpathy: () => void;
  onApplyNeuroFix: () => void;
}

export function HeaderBar({
  activeSampleId,
  onSelectSample,
  onOpenInputModal,
  onOpenExtensionModal,
  readability,
  assessment,
  webcamActive,
  onOpenFocusTab,
  empathyActive,
  onToggleEmpathy,
  onApplyNeuroFix,
}: HeaderBarProps) {
  const difficultyBadge =
    readability.difficulty === 'dense'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : readability.difficulty === 'moderate'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

  const batteryBadge =
    assessment.state === 'overload'
      ? 'bg-rose-500/20 text-rose-200 border-rose-400/50 animate-pulse'
      : assessment.state === 'mild_strain'
        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

  return (
    <header className="shrink-0 z-30 border-b border-slate-800/80 bg-[#0B1020]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Brand + Live Readability + Cognitive Battery */}
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Brain className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-tight text-white text-sm sm:text-base">
              NeuroRead
            </span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              Studio
            </span>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-[11px] px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800">
            <BookOpen className="w-3 h-3 text-slate-400" />
            <span className="text-slate-300">{readability.wordCount}w</span>
            <span className="text-slate-600">•</span>
            <span className={`px-1.5 py-0.5 rounded-md border capitalize ${difficultyBadge}`}>
              Grade {readability.fleschKincaidGrade}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenFocusTab}
            title="Open Cognitive Fatigue & Webcam HUD"
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-xl border transition cursor-pointer ${batteryBadge}`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Battery {assessment.cognitiveBattery}%</span>
            {webcamActive && <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />}
          </button>
        </div>

        {/* Sample Switcher + Paste/PDF */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 rounded-xl bg-slate-900 border border-slate-800 p-1">
            {SAMPLE_DOCUMENTS.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onSelectSample(doc.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  activeSampleId === doc.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {doc.title.split('&')[0]?.trim()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenInputModal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5 text-cyan-400" />
            Paste / PDF
          </button>

          <button
            type="button"
            onClick={onOpenExtensionModal}
            title="Download NeuroRead Chrome Extension (.zip)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-indigo-500/35 transition cursor-pointer"
          >
            <Puzzle className="w-3.5 h-3.5 text-indigo-400" />
            Extension
          </button>
        </div>

        {/* Empathy Simulator & NeuroRead Fix */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleEmpathy}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              empathyActive
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 shadow-sm'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-500/40 hover:text-amber-200'
            }`}
            title="Experience visual crowding & letter-swap barriers, then fix with NeuroRead"
          >
            <Eye className="w-3.5 h-3.5" />
            {empathyActive ? 'Simulating Stress' : 'Empathy'}
          </button>

          <button
            type="button"
            onClick={onApplyNeuroFix}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:opacity-95 text-white shadow-lg shadow-indigo-500/20 transition cursor-pointer"
          >
            {empathyActive ? (
              <Wand2 className="w-3.5 h-3.5" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Fix with NeuroRead
          </button>
        </div>
      </div>
    </header>
  );
}
