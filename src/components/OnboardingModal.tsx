import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  EquipmentId,
  Language,
  Program,
  TraineeProfile,
  TrainingLocation,
  WeightUnit,
} from '../types';
import { getT } from '../i18n';
import { deriveExperienceLevel, recommendPrograms } from '../utils/recommendations';

interface OnboardingModalProps {
  profile: TraineeProfile;
  programs: Program[];
  onSave: (updated: TraineeProfile) => void;
  onClose: () => void;
}

const ALL_EQUIPMENT: EquipmentId[] = [
  'bodyweight',
  'dumbbells',
  'barbell',
  'kettlebells',
  'bands',
  'machines',
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  profile,
  programs,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(profile.name);
  const [language, setLanguage] = useState<Language>(profile.language);
  const [yearsExperience, setYearsExperience] = useState<number>(profile.yearsExperience);
  const [location, setLocation] = useState<TrainingLocation>(profile.location);
  const [equipment, setEquipment] = useState<EquipmentId[]>(profile.equipment);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(profile.weightUnit);

  const t = getT(language);
  const experienceLevel = deriveExperienceLevel(yearsExperience);

  const recommendations = useMemo(
    () => recommendPrograms(programs, experienceLevel, location, equipment),
    [programs, experienceLevel, location, equipment]
  );

  const topMatch = recommendations[0];
  const [selectedProgramId, setSelectedProgramId] = useState<string>(
    topMatch?.program.id ?? profile.activeProgramId
  );

  const toggleEquipment = (item: EquipmentId) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenId =
      recommendations.find((r) => r.program.id === selectedProgramId)?.program.id ??
      topMatch?.program.id ??
      profile.activeProgramId;

    onSave({
      ...profile,
      name: name.trim() || profile.name,
      language,
      yearsExperience,
      experienceLevel,
      location,
      equipment: equipment.length > 0 ? equipment : ['bodyweight'],
      weightUnit,
      activeProgramId: chosenId,
      onboardingCompleted: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl my-8 overflow-hidden shadow-xl">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t.profile.setupTitle}</h2>
            <p className="text-sm text-slate-600 mt-0.5">{t.profile.setupSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.profile.cancel}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                {t.profile.nameLabel}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                {t.profile.languageLabel}
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                {(['en', 'es'] as const).map((langOption) => (
                  <button
                    key={langOption}
                    type="button"
                    onClick={() => setLanguage(langOption)}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                      language === langOption
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {langOption === 'en' ? 'English' : 'Español'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                {t.profile.experienceLabel}:{' '}
                <span className="font-mono tabular-nums text-blue-600">
                  {yearsExperience} {t.profile.yearsUnit}
                </span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: '< 1 yr', val: 0.5, desc: t.profile.expBeginner },
                  { label: '1–3 yrs', val: 2, desc: t.profile.expIntermediate },
                  { label: '3+ yrs', val: 4, desc: t.profile.expAdvanced },
                ].map((opt) => {
                  const active =
                    (opt.val < 1 && yearsExperience < 1) ||
                    (opt.val === 2 && yearsExperience >= 1 && yearsExperience <= 3) ||
                    (opt.val > 3 && yearsExperience > 3);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setYearsExperience(opt.val)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                {t.profile.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                {(['kg', 'lbs'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setWeightUnit(unit)}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold uppercase transition-colors ${
                      weightUnit === unit
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              {t.profile.locationLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'home', label: t.profile.locHome },
                  { id: 'gym', label: t.profile.locGym },
                  { id: 'outdoors', label: t.profile.locOutdoors },
                ] as const
              ).map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setLocation(loc.id)}
                  className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-semibold text-left flex items-center justify-between transition-colors ${
                    location === loc.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span>{loc.label}</span>
                  {location === loc.id && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              {t.profile.equipmentLabel}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ALL_EQUIPMENT.map((item) => {
                const checked = equipment.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleEquipment(item)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors ${
                      checked
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">{t.profile.equipmentNames[item]}</span>
                    {checked && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Program Recommendation */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              {t.profile.recommendedTitle}
            </h3>
            <div className="space-y-3">
              {recommendations.map((match, idx) => {
                const isSelected =
                  selectedProgramId === match.program.id ||
                  (!recommendations.some((r) => r.program.id === selectedProgramId) && idx === 0);
                return (
                  <button
                    key={match.program.id}
                    type="button"
                    onClick={() => setSelectedProgramId(match.program.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs font-medium text-slate-500 mb-1">
                          {idx === 0 ? `${t.profile.recommendedTitle} · ` : ''}
                          <span className="font-mono tabular-nums text-blue-700">
                            {match.score}% {t.profile.matchScore}
                          </span>
                        </div>
                        <p className="text-base font-bold text-slate-900">
                          {match.program.title[language]}
                        </p>
                        <p className="text-sm text-slate-600 mt-1">
                          {match.program.description[language]}
                        </p>
                        {match.reasons.length > 0 && (
                          <p className="text-xs text-slate-500 mt-2">
                            {match.reasons.map((r) => r[language]).join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                        {match.program.weeks}w · {match.program.daysPerWeek}d/wk
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {t.profile.cancel}
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              {t.profile.saveAndStart}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
