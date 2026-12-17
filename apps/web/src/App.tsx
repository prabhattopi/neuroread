import {
  analyzeReadability,
  READING_PRESETS,
  type EmpathySimulationOptions,
  type PresetId,
  type ReadingProfile,
} from '@neuroread/core';
import { useMemo, useState } from 'react';
import { ControlsSidebar } from './components/ControlsSidebar';
import { HeaderBar } from './components/HeaderBar';
import { ReaderCanvas } from './components/ReaderCanvas';
import { TextInputModal } from './components/TextInputModal';
import { SAMPLE_DOCUMENTS } from './data/samples';

export default function App() {
  const [activeSampleId, setActiveSampleId] = useState<string>(SAMPLE_DOCUMENTS[0]!.id);
  const [text, setText] = useState<string>(SAMPLE_DOCUMENTS[0]!.content);
  const [profile, setProfile] = useState<ReadingProfile>(READING_PRESETS.night_calm);
  const [empathy, setEmpathy] = useState<EmpathySimulationOptions>({
    intensity: 0,
    swapMiddleLetters: true,
    mirrorConfusablePairs: true,
    visualCrowding: true,
  });
  const [inputModalOpen, setInputModalOpen] = useState(false);

  const readability = useMemo(() => analyzeReadability(text), [text]);

  const handleSelectSample = (id: string) => {
    const found = SAMPLE_DOCUMENTS.find((d) => d.id === id);
    if (!found) return;
    setActiveSampleId(found.id);
    setText(found.content);
  };

  const handleSelectPreset = (id: PresetId) => {
    setProfile(READING_PRESETS[id]);
  };

  const handleUpdateProfile = (patch: Partial<ReadingProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateEmpathy = (patch: Partial<EmpathySimulationOptions>) => {
    setEmpathy((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleEmpathy = () => {
    setEmpathy((prev) => ({
      ...prev,
      intensity: prev.intensity > 0 ? 0 : 0.8,
    }));
  };

  const handleApplyNeuroFix = () => {
    setEmpathy((prev) => ({ ...prev, intensity: 0 }));
    setProfile(READING_PRESETS.dyslexia_comfort);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#0B1020] text-slate-100">
      <HeaderBar
        activeSampleId={activeSampleId}
        onSelectSample={handleSelectSample}
        onOpenInputModal={() => setInputModalOpen(true)}
        readability={readability}
        empathyActive={empathy.intensity > 0}
        onToggleEmpathy={handleToggleEmpathy}
        onApplyNeuroFix={handleApplyNeuroFix}
      />

      <main className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 xl:col-span-3 lg:h-full lg:min-h-0">
          <ControlsSidebar
            profile={profile}
            onSelectPreset={handleSelectPreset}
            onUpdateProfile={handleUpdateProfile}
            empathy={empathy}
            onUpdateEmpathy={handleUpdateEmpathy}
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-9 lg:h-full lg:min-h-0">
          <ReaderCanvas
            text={text}
            profile={profile}
            empathy={empathy}
            jargonHits={readability.jargonHits}
            onApplyNeuroFix={handleApplyNeuroFix}
          />
        </div>
      </main>

      {inputModalOpen && (
        <TextInputModal
          isOpen={inputModalOpen}
          initialText={text}
          onClose={() => setInputModalOpen(false)}
          onApplyText={(newText) => {
            setActiveSampleId('custom');
            setText(newText);
          }}
        />
      )}
    </div>
  );
}
