import {
  READING_PRESETS,
  type EmpathySimulationOptions,
  type FontFamilyId,
  type PresetId,
  type ReadingProfile,
  type TintId,
} from '@neuroread/core';
import { Eye, Focus, RotateCcw, Sliders, Sparkles, Type } from 'lucide-react';
import { useState } from 'react';
import { FONT_CLASS_MAP, TINT_STYLES } from '../data/samples';

type SidebarTab = 'assist' | 'style' | 'empathy';

interface ControlsSidebarProps {
  profile: ReadingProfile;
  onSelectPreset: (id: PresetId) => void;
  onUpdateProfile: (patch: Partial<ReadingProfile>) => void;
  empathy: EmpathySimulationOptions;
  onUpdateEmpathy: (patch: Partial<EmpathySimulationOptions>) => void;
}

export function ControlsSidebar({
  profile,
  onSelectPreset,
  onUpdateProfile,
  empathy,
  onUpdateEmpathy,
}: ControlsSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('assist');

  return (
    <aside className="rounded-2xl border border-slate-800 bg-slate-900/80 flex flex-col lg:h-full overflow-hidden">
      {/* Compact Tab Bar — No vertical page scrolling needed! */}
      <div className="p-2 border-b border-slate-800 grid grid-cols-3 gap-1 bg-slate-950/50 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('assist')}
          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'assist'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Profiles
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'style'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          Style
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('empathy')}
          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'empathy'
              ? empathy.intensity > 0
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-indigo-600 text-white shadow'
              : empathy.intensity > 0
                ? 'text-amber-300 bg-amber-500/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Empathy
        </button>
      </div>

      {/* Scrollable Inner Panel */}
      <div className="p-4 overflow-y-auto flex-1 space-y-4">
        {activeTab === 'assist' && (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Accessibility Profiles
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectPreset('standard')}
                  className="text-[11px] text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {(Object.keys(READING_PRESETS) as PresetId[]).map((id) => {
                  const preset = READING_PRESETS[id];
                  const active = profile.id === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectPreset(id)}
                      className={`text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                        active
                          ? 'bg-indigo-500/15 border-indigo-400/60 text-white'
                          : 'bg-slate-950/40 border-slate-800/80 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">{preset.name}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2.5">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Focus className="w-3.5 h-3.5 text-cyan-400" />
                Cognitive Assists
              </h2>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">Bionic Fixation Anchors</span>
                  <input
                    type="checkbox"
                    checked={profile.bionicEnabled}
                    onChange={(e) => onUpdateProfile({ bionicEnabled: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>

                {profile.bionicEnabled && (
                  <div className="pl-2 border-l-2 border-indigo-500/40 space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Fixation Strength</span>
                      <span>{Math.round(profile.bionicFixation * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={0.65}
                      step={0.05}
                      value={profile.bionicFixation}
                      onChange={(e) =>
                        onUpdateProfile({ bionicFixation: Number(e.target.value) })
                      }
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                )}

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">Line Focus Ruler (Mouse / ↑↓)</span>
                  <input
                    type="checkbox"
                    checked={profile.focusRulerEnabled}
                    onChange={(e) => onUpdateProfile({ focusRulerEnabled: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">Long-Word Syllable Hints</span>
                  <input
                    type="checkbox"
                    checked={profile.syllableAssist}
                    onChange={(e) => onUpdateProfile({ syllableAssist: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-200">2-Sentence Micro-Chunking</span>
                  <input
                    type="checkbox"
                    checked={profile.microChunking}
                    onChange={(e) => onUpdateProfile({ microChunking: e.target.checked })}
                    className="accent-indigo-500 h-4 w-4 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </>
        )}

        {activeTab === 'style' && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Typeface
              </label>
              <select
                value={profile.fontFamily}
                onChange={(e) => onUpdateProfile({ fontFamily: e.target.value as FontFamilyId })}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
              >
                {(Object.keys(FONT_CLASS_MAP) as FontFamilyId[]).map((fId) => (
                  <option key={fId} value={fId}>
                    {FONT_CLASS_MAP[fId].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Irlen Anti-Glare Tint ({TINT_STYLES[profile.tint].label})
              </label>
              <div className="flex items-center gap-2.5">
                {(Object.keys(TINT_STYLES) as TintId[]).map((tId) => (
                  <button
                    key={tId}
                    type="button"
                    title={TINT_STYLES[tId].label}
                    onClick={() => onUpdateProfile({ tint: tId })}
                    className={`h-8 w-8 rounded-full border-2 transition cursor-pointer ${
                      TINT_STYLES[tId].swatchClass
                    } ${
                      profile.tint === tId
                        ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-slate-900 scale-105'
                        : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Font Size</span>
                  <span className="text-slate-200 font-medium">{profile.fontSizePx}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={28}
                  step={1}
                  value={profile.fontSizePx}
                  onChange={(e) => onUpdateProfile({ fontSizePx: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Line Height</span>
                  <span className="text-slate-200 font-medium">
                    {profile.lineHeight.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1.35}
                  max={2.4}
                  step={0.05}
                  value={profile.lineHeight}
                  onChange={(e) => onUpdateProfile({ lineHeight: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Letter Spacing</span>
                  <span className="text-slate-200 font-medium">
                    {profile.letterSpacingEm.toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.14}
                  step={0.01}
                  value={profile.letterSpacingEm}
                  onChange={(e) => onUpdateProfile({ letterSpacingEm: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Word Spacing</span>
                  <span className="text-slate-200 font-medium">
                    {profile.wordSpacingEm.toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.28}
                  step={0.01}
                  value={profile.wordSpacingEm}
                  onChange={(e) => onUpdateProfile({ wordSpacingEm: Number(e.target.value) })}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'empathy' && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Visual Stress Simulator
              </h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
                Demo
              </span>
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              Experience how dense typography, letter mirroring, and visual crowding fatigue
              learners—then hit <strong>Fix with NeuroRead</strong> in the top bar.
            </p>

            <div className="space-y-3 text-xs pt-1">
              <div>
                <div className="flex justify-between text-[11px] text-amber-200/90 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Sliders className="w-3 h-3" /> Stress Intensity
                  </span>
                  <span>{Math.round(empathy.intensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={empathy.intensity}
                  onChange={(e) => onUpdateEmpathy({ intensity: Number(e.target.value) })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-amber-100/90 cursor-pointer">
                <span>Swap Middle Letters</span>
                <input
                  type="checkbox"
                  checked={empathy.swapMiddleLetters}
                  onChange={(e) => onUpdateEmpathy({ swapMiddleLetters: e.target.checked })}
                  className="accent-amber-400 h-4 w-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-amber-100/90 cursor-pointer">
                <span>Mirror b/d/p/q Pairs</span>
                <input
                  type="checkbox"
                  checked={empathy.mirrorConfusablePairs}
                  onChange={(e) => onUpdateEmpathy({ mirrorConfusablePairs: e.target.checked })}
                  className="accent-amber-400 h-4 w-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-amber-100/90 cursor-pointer">
                <span>Visual Crowding &amp; Jitter</span>
                <input
                  type="checkbox"
                  checked={empathy.visualCrowding}
                  onChange={(e) => onUpdateEmpathy({ visualCrowding: e.target.checked })}
                  className="accent-amber-400 h-4 w-4 cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
