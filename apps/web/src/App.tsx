import { getCoreHealth } from '@neuroread/core';
import { Brain, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';

export default function App() {
  const health = getCoreHealth();

  return (
    <main className="min-h-screen bg-[#0B1020] text-slate-100 flex items-center justify-center p-6">
      <section className="max-w-2xl w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-11 w-11 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">NeuroRead Studio</h1>
            <p className="text-sm text-slate-400">
              Adaptive Cognitive &amp; Dyslexia Reading Lens • Phase 1 Shell
            </p>
          </div>
        </div>

        <p className="text-slate-300 leading-relaxed mb-6">
          Monorepo workspace connected. Shared cognitive engine is live and ready for Phase 2
          algorithm development.
        </p>

        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl bg-slate-800/60 border border-slate-700/60 p-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Engine: {health.ready ? 'Ready' : 'Offline'}</span>
          </div>
          <div className="rounded-xl bg-slate-800/60 border border-slate-700/60 p-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
            <span>100% On-Device Privacy</span>
          </div>
          <div className="rounded-xl bg-slate-800/60 border border-slate-700/60 p-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
            <span>v{health.version} Monorepo</span>
          </div>
        </div>
      </section>
    </main>
  );
}
