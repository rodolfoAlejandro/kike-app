import React, { useMemo, useState } from 'react';
import { Check, Download, ExternalLink, Film, Link2, Play, Plus, Upload, UserCheck, X } from 'lucide-react';
import {
  EquipmentId,
  ExperienceLevel,
  Language,
  Program,
  Testimony,
  TraineeProfile,
  TrainingLocation,
  VideoAsset,
} from '../types';
import { getT } from '../i18n';
import { COACH_AVATAR_URL, SQUAT_DEMO_URL } from '../data/seedData';
import { isSafeEmbedUrl, isSafeMediaUrl, parseExternalVideoUrl } from '../utils/videoEmbed';

interface CoachPanelProps {
  language: Language;
  videos: VideoAsset[];
  programs: Program[];
  trainees: TraineeProfile[];
  activeTraineeId: string;
  testimonies: Testimony[];
  onAssignRoutine: (
    traineeId: string,
    programId: string,
    dayId?: string,
    coachNote?: string
  ) => void;
  onPreviewTrainee: (traineeId: string) => void;
  onAddVideo: (video: VideoAsset) => void;
  onUpdateProgram: (program: Program) => void;
  onAddProgram: (program: Program) => void;
  onToggleLanguage: () => void;
}

type CoachSubTab = 'assign' | 'videos' | 'editor' | 'publish' | 'testimonies';

const ALL_EQUIPMENT: EquipmentId[] = [
  'bodyweight',
  'dumbbells',
  'barbell',
  'kettlebells',
  'bands',
  'machines',
];

export const CoachPanel: React.FC<CoachPanelProps> = ({
  language,
  videos,
  programs,
  trainees,
  activeTraineeId,
  testimonies,
  onAssignRoutine,
  onPreviewTrainee,
  onAddVideo,
  onUpdateProgram,
  onAddProgram,
  onToggleLanguage,
}) => {
  const t = getT(language);
  const [subTab, setSubTab] = useState<CoachSubTab>('assign');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  // --- Assign Routine to Trainee State ---
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>(
    activeTraineeId || trainees[0]?.id || ''
  );
  const selectedTrainee =
    trainees.find((tr) => tr.id === selectedTraineeId) ?? trainees[0];

  const [assignProgramId, setAssignProgramId] = useState<string>(
    selectedTrainee?.activeProgramId ?? programs[0]?.id ?? ''
  );
  const assignProgram =
    programs.find((p) => p.id === assignProgramId) ?? programs[0];
  const [assignDayId, setAssignDayId] = useState<string>(
    selectedTrainee?.assignedDayId ?? assignProgram?.days[0]?.id ?? ''
  );
  const [assignCoachNote, setAssignCoachNote] = useState<string>(
    selectedTrainee?.coachNote ?? ''
  );

  const selectTraineeForAssignment = (tr: TraineeProfile) => {
    setSelectedTraineeId(tr.id);
    const prog = programs.find((p) => p.id === tr.activeProgramId) ?? programs[0];
    setAssignProgramId(prog?.id ?? '');
    const validDay =
      prog?.days.find((d) => d.id === tr.assignedDayId)?.id ??
      prog?.days[0]?.id ??
      '';
    setAssignDayId(validDay);
    setAssignCoachNote(tr.coachNote ?? '');
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrainee || !assignProgram) return;
    const validDayId =
      assignProgram.days.find((d) => d.id === assignDayId)?.id ??
      assignProgram.days[0]?.id;
    onAssignRoutine(selectedTrainee.id, assignProgram.id, validDayId, assignCoachNote);
    showToast(t.coach.assignedToast);
  };

  // --- Video Upload & External Link State ---
  const [videoSourceMode, setVideoSourceMode] = useState<'upload' | 'link'>('upload');
  const [vidTitleEn, setVidTitleEn] = useState('');
  const [vidTitleEs, setVidTitleEs] = useState('');
  const [muscleEn, setMuscleEn] = useState('');
  const [muscleEs, setMuscleEs] = useState('');
  const [cueEn, setCueEn] = useState('');
  const [cueEs, setCueEs] = useState('');
  const [externalVideoUrl, setExternalVideoUrl] = useState('');
  const [videoFormError, setVideoFormError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | undefined>(undefined);
  const [uploadedThumbUrl, setUploadedThumbUrl] = useState<string>(SQUAT_DEMO_URL);
  const [previewingVideoId, setPreviewingVideoId] = useState<string | null>(null);

  const parsedExternalVideo = useMemo(
    () => parseExternalVideoUrl(externalVideoUrl),
    [externalVideoUrl]
  );

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setVideoFormError(null);
    if (file.type.startsWith('video/')) {
      const objUrl = URL.createObjectURL(file);
      setUploadedVideoUrl(objUrl);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadedThumbUrl(reader.result);
          setUploadedVideoUrl(undefined);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateVideo = (e: React.FormEvent) => {
    e.preventDefault();
    setVideoFormError(null);
    if (!vidTitleEn.trim() || !vidTitleEs.trim()) return;

    if (videoSourceMode === 'link') {
      if (!parsedExternalVideo) {
        setVideoFormError(t.coach.videoUrlInvalid);
        return;
      }
      const newVid: VideoAsset = {
        id: `vid-${Date.now()}`,
        title: { en: vidTitleEn.trim(), es: vidTitleEs.trim() },
        muscleGroup: {
          en: muscleEn.trim() || 'Full Body',
          es: muscleEs.trim() || 'Cuerpo Completo',
        },
        movementCue: {
          en: cueEn.trim() || 'Controlled tempo · full range of motion',
          es: cueEs.trim() || 'Ritmo controlado · rango completo',
        },
        durationSec: 45,
        thumbnailUrl: parsedExternalVideo.thumbnailUrl || uploadedThumbUrl,
        videoUrl: parsedExternalVideo.directUrl,
        embedUrl: parsedExternalVideo.embedUrl,
        sourceUrl: parsedExternalVideo.watchUrl,
        sourceType: parsedExternalVideo.kind,
        uploadedAt: new Date().toISOString().slice(0, 10),
      };
      onAddVideo(newVid);
    } else {
      const newVid: VideoAsset = {
        id: `vid-${Date.now()}`,
        title: { en: vidTitleEn.trim(), es: vidTitleEs.trim() },
        muscleGroup: {
          en: muscleEn.trim() || 'Full Body',
          es: muscleEs.trim() || 'Cuerpo Completo',
        },
        movementCue: {
          en: cueEn.trim() || 'Controlled tempo · full range of motion',
          es: cueEs.trim() || 'Ritmo controlado · rango completo',
        },
        durationSec: 38,
        thumbnailUrl: uploadedThumbUrl,
        videoUrl: uploadedVideoUrl,
        sourceType: 'upload',
        uploadedAt: new Date().toISOString().slice(0, 10),
      };
      onAddVideo(newVid);
    }

    setVidTitleEn('');
    setVidTitleEs('');
    setMuscleEn('');
    setMuscleEs('');
    setCueEn('');
    setCueEs('');
    setExternalVideoUrl('');
    setUploadedFileName(null);
    setUploadedVideoUrl(undefined);
    setUploadedThumbUrl(SQUAT_DEMO_URL);
    showToast(t.coach.savedToast);
  };

  // Count how many routines reuse each video
  const usageByVideoId = useMemo(() => {
    const counts: Record<string, string[]> = {};
    programs.forEach((p) =>
      p.days.forEach((d) =>
        d.exercises.forEach((ex) => {
          counts[ex.videoId] = counts[ex.videoId] ?? [];
          const label = `${p.title[language]} (${d.title[language]})`;
          if (!counts[ex.videoId].includes(label)) {
            counts[ex.videoId].push(label);
          }
        })
      )
    );
    return counts;
  }, [programs, language]);

  // --- Bilingual Exercise Editor State ---
  const [editProgId, setEditProgId] = useState(programs[0]?.id ?? '');
  const selectedProg = programs.find((p) => p.id === editProgId) ?? programs[0];
  const [editDayId, setEditDayId] = useState(selectedProg?.days[0]?.id ?? '');
  const selectedDay =
    selectedProg?.days.find((d) => d.id === editDayId) ?? selectedProg?.days[0];
  const [editExId, setEditExId] = useState(selectedDay?.exercises[0]?.id ?? '');
  const selectedEx =
    selectedDay?.exercises.find((e) => e.id === editExId) ??
    selectedDay?.exercises[0];

  const [exNameEn, setExNameEn] = useState(selectedEx?.name.en ?? '');
  const [exNameEs, setExNameEs] = useState(selectedEx?.name.es ?? '');
  const [exInstrEn, setExInstrEn] = useState(selectedEx?.instructions.en ?? '');
  const [exInstrEs, setExInstrEs] = useState(selectedEx?.instructions.es ?? '');
  const [exVideoId, setExVideoId] = useState(selectedEx?.videoId ?? videos[0]?.id ?? '');
  const [exSets, setExSets] = useState(selectedEx?.sets ?? 3);
  const [exReps, setExReps] = useState(selectedEx?.reps ?? '10');
  const [exRest, setExRest] = useState(selectedEx?.restSeconds ?? 60);

  const loadExerciseIntoEditor = (progId: string, dayId: string, exId: string) => {
    const p = programs.find((x) => x.id === progId);
    const d = p?.days.find((x) => x.id === dayId) ?? p?.days[0];
    const ex = d?.exercises.find((x) => x.id === exId) ?? d?.exercises[0];
    if (!p || !d || !ex) return;
    setEditProgId(p.id);
    setEditDayId(d.id);
    setEditExId(ex.id);
    setExNameEn(ex.name.en);
    setExNameEs(ex.name.es);
    setExInstrEn(ex.instructions.en);
    setExInstrEs(ex.instructions.es);
    setExVideoId(ex.videoId);
    setExSets(ex.sets);
    setExReps(ex.reps);
    setExRest(ex.restSeconds);
  };

  const handleSaveExerciseEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProg || !selectedDay || !selectedEx) return;
    const updatedProg: Program = {
      ...selectedProg,
      days: selectedProg.days.map((d) =>
        d.id !== selectedDay.id
          ? d
          : {
              ...d,
              exercises: d.exercises.map((ex) =>
                ex.id !== selectedEx.id
                  ? ex
                  : {
                      ...ex,
                      name: { en: exNameEn, es: exNameEs },
                      instructions: { en: exInstrEn, es: exInstrEs },
                      videoId: exVideoId,
                      sets: Number(exSets),
                      shortSets: Math.max(1, Number(exSets) - 1),
                      reps: exReps,
                      restSeconds: Number(exRest),
                    }
              ),
            }
      ),
    };
    onUpdateProgram(updatedProg);
    showToast(t.coach.savedToast);
  };

  // --- Publish New Program State ---
  const [progTitleEn, setProgTitleEn] = useState('');
  const [progTitleEs, setProgTitleEs] = useState('');
  const [progDescEn, setProgDescEn] = useState('');
  const [progDescEs, setProgDescEs] = useState('');
  const [progLevel, setProgLevel] = useState<ExperienceLevel>('intermediate');
  const [progLocation, setProgLocation] = useState<TrainingLocation>('gym');
  const [progEquipment, setProgEquipment] = useState<EquipmentId[]>(['dumbbells']);
  const [progWeeks, setProgWeeks] = useState(6);
  const [progDaysPerWeek, setProgDaysPerWeek] = useState(4);
  const [day1TitleEn, setDay1TitleEn] = useState('Day 1 · Foundational Strength');
  const [day1TitleEs, setDay1TitleEs] = useState('Día 1 · Fuerza Base');
  const [pickedVideoIds, setPickedVideoIds] = useState<string[]>(
    videos.slice(0, 2).map((v) => v.id)
  );

  const handlePublishProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!progTitleEn.trim() || !progTitleEs.trim()) return;
    const chosenVids = videos.filter((v) => pickedVideoIds.includes(v.id));
    const finalVids = chosenVids.length > 0 ? chosenVids : videos.slice(0, 2);

    const newProgram: Program = {
      id: `prog-${Date.now()}`,
      title: { en: progTitleEn.trim(), es: progTitleEs.trim() },
      description: {
        en: progDescEn.trim() || 'Published coaching block by Enrique Castillo.',
        es: progDescEs.trim() || 'Bloque de entrenamiento publicado por Enrique Castillo.',
      },
      experienceLevel: progLevel,
      location: progLocation,
      requiredEquipment: progEquipment.length > 0 ? progEquipment : ['bodyweight'],
      weeks: progWeeks,
      daysPerWeek: progDaysPerWeek,
      published: true,
      days: [
        {
          id: `day-${Date.now()}`,
          dayNumber: 1,
          title: { en: day1TitleEn.trim(), es: day1TitleEs.trim() },
          focus: {
            en: 'Coach-published block session',
            es: 'Sesión publicada por el coach',
          },
          estimatedMinutes: finalVids.length * 14,
          shortMinutes: finalVids.length * 8,
          exercises: finalVids.map((vid, idx) => ({
            id: `ex-pub-${Date.now()}-${idx}`,
            name: vid.title,
            instructions: vid.movementCue,
            videoId: vid.id,
            sets: 3,
            shortSets: 2,
            reps: '10–12',
            restSeconds: 75,
            shortRestSeconds: 45,
            includeInShortVersion: true,
          })),
        },
      ],
    };

    onAddProgram(newProgram);
    setProgTitleEn('');
    setProgTitleEs('');
    setProgDescEn('');
    setProgDescEs('');
    showToast(t.coach.publishedToast);
  };

  // --- Download Trainee-Approved Testimony Package ---
  const permittedTestimonies = testimonies.filter((item) => item.adPermissionGranted);

  const handleDownloadApproved = (item: Testimony) => {
    const approvedPayload = {
      approvedForSocialMedia: true,
      exportedAt: new Date().toISOString(),
      createdAt: item.createdAt,
      authorDisplayName: item.shareName ? item.traineeName : 'Anonymous Trainee',
      profilePictureIncluded: item.shareProfilePicture,
      profilePictureUrl: item.shareProfilePicture ? item.traineeAvatarUrl : null,
      comment: item.comment,
      approvedPhotoCount: item.photoUrls.length,
      approvedPhotos: item.photoUrls,
    };

    const blob = new Blob([JSON.stringify(approvedPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kikefit-approved-testimony-${item.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={COACH_AVATAR_URL}
            alt="Enrique Castillo"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.coach.title}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">{t.coach.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {(['en', 'es'] as const).map((langOpt) => (
            <button
              key={langOpt}
              type="button"
              onClick={() => {
                if (language !== langOpt) onToggleLanguage();
              }}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold uppercase transition-colors ${
                language === langOpt
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {langOpt}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-700" />
          <span>{toast}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            { id: 'assign', label: t.coach.tabs.assign },
            { id: 'videos', label: t.coach.tabs.videos },
            { id: 'editor', label: t.coach.tabs.editor },
            { id: 'publish', label: t.coach.tabs.publish },
            { id: 'testimonies', label: t.coach.tabs.testimonies },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 0: Assign Routine to Trainee */}
      {subTab === 'assign' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Trainee Roster */}
          <div className="lg:col-span-5 space-y-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h2 className="text-base font-bold text-slate-900">
                {t.coach.selectTrainee}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.coach.assignSubtitle}</p>
            </div>

            {trainees.map((tr) => {
              const isSelected = tr.id === selectedTrainee?.id;
              const currentProg = programs.find((p) => p.id === tr.activeProgramId);
              const currentDay = currentProg?.days.find(
                (d) => d.id === tr.assignedDayId
              );
              const isActivePreview = tr.id === activeTraineeId;

              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => selectTraineeForAssignment(tr)}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors space-y-2 ${
                    isSelected
                      ? 'border-blue-600 bg-white ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={tr.avatarUrl}
                        alt={tr.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {tr.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {tr.experienceLevel} · {tr.location} ·{' '}
                          {tr.equipment
                            .map((eq) => t.profile.equipmentNames[eq])
                            .join(', ')}
                        </p>
                      </div>
                    </div>

                    {isActivePreview && (
                      <span className="text-[11px] font-semibold text-blue-700 whitespace-nowrap shrink-0">
                        {t.coach.activeBadge}
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">
                      {t.coach.currentAssignment}:{' '}
                    </span>
                    <span>{currentProg?.title[language] ?? '—'}</span>
                    {currentDay ? ` · ${currentDay.title[language]}` : ''}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Assignment Form */}
          {selectedTrainee && (
            <form
              onSubmit={handleAssignSubmit}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t.coach.assignTitle}: {selectedTrainee.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedTrainee.email} · {selectedTrainee.yearsExperience}{' '}
                    {t.profile.yearsUnit} · {selectedTrainee.weightUnit.toUpperCase()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onPreviewTrainee(selectedTrainee.id)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <span>{t.coach.previewTraineeBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.coach.assignProgramLabel}
                  </label>
                  <select
                    value={assignProgram?.id ?? ''}
                    onChange={(e) => {
                      const nextProg = programs.find((p) => p.id === e.target.value);
                      setAssignProgramId(e.target.value);
                      setAssignDayId(nextProg?.days[0]?.id ?? '');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {programs
                      .filter((p) => p.published)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title[language]}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.coach.assignDayLabel}
                  </label>
                  <select
                    value={assignDayId}
                    onChange={(e) => setAssignDayId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {assignProgram?.days.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title[language]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {assignProgram && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    {assignProgram.title[language]} · {assignProgram.weeks}w ·{' '}
                    {assignProgram.daysPerWeek}d/wk
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {assignProgram.description[language]}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.coach.coachNoteInputLabel}
                </label>
                <textarea
                  rows={3}
                  value={assignCoachNote}
                  onChange={(e) => setAssignCoachNote(e.target.value)}
                  placeholder={t.coach.coachNotePlaceholder}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto min-h-[48px] px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{t.coach.assignBtn}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 1: Reusable Video Library */}
      {subTab === 'videos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateVideo}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {t.coach.uploadVideoTitle}
            </h2>

            {/* Source selector: Upload File vs YouTube / Video Link */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setVideoSourceMode('upload');
                  setVideoFormError(null);
                }}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  videoSourceMode === 'upload'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.coach.videoSourceUpload}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setVideoSourceMode('link');
                  setVideoFormError(null);
                }}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  videoSourceMode === 'link'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{t.coach.videoSourceLink}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.coach.videoTitleEn}
                </label>
                <input
                  type="text"
                  required
                  value={vidTitleEn}
                  onChange={(e) => setVidTitleEn(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.coach.videoTitleEs}
                </label>
                <input
                  type="text"
                  required
                  value={vidTitleEs}
                  onChange={(e) => setVidTitleEs(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.coach.muscleEn}
                </label>
                <input
                  type="text"
                  value={muscleEn}
                  onChange={(e) => setMuscleEn(e.target.value)}
                  placeholder="Hamstrings & Glutes"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.coach.muscleEs}
                </label>
                <input
                  type="text"
                  value={muscleEs}
                  onChange={(e) => setMuscleEs(e.target.value)}
                  placeholder="Isquiotibiales y Glúteos"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.coach.cueEn}
                </label>
                <input
                  type="text"
                  value={cueEn}
                  onChange={(e) => setCueEn(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.coach.cueEs}
                </label>
                <input
                  type="text"
                  value={cueEs}
                  onChange={(e) => setCueEs(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {videoSourceMode === 'link' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  {t.coach.videoUrlLabel}
                </label>
                <input
                  type="url"
                  required
                  value={externalVideoUrl}
                  onChange={(e) => {
                    setExternalVideoUrl(e.target.value);
                    setVideoFormError(null);
                  }}
                  placeholder={t.coach.videoUrlPlaceholder}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
                {parsedExternalVideo && (
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    {parsedExternalVideo.thumbnailUrl && (
                      <img
                        src={parsedExternalVideo.thumbnailUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-16 h-10 rounded-lg object-cover shrink-0 bg-slate-900"
                      />
                    )}
                    <div className="text-xs text-emerald-900 min-w-0">
                      <p className="font-semibold">
                        {t.coach.videoUrlValid} {parsedExternalVideo.providerLabel}
                      </p>
                      <p className="truncate text-emerald-700">{parsedExternalVideo.watchUrl}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-sm font-semibold text-slate-700">
                  <Upload className="w-4 h-4" />
                  <span>{t.coach.uploadFile}</span>
                  <input
                    type="file"
                    accept="video/*,image/*"
                    onChange={handleVideoFile}
                    className="hidden"
                  />
                </label>
                {uploadedFileName && (
                  <p className="text-xs text-slate-600 truncate">
                    <span className="font-semibold">{t.coach.fileAttached}</span> {uploadedFileName}
                  </p>
                )}
              </div>
            )}

            {videoFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {videoFormError}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t.coach.saveVideo}</span>
            </button>
          </form>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {videos.map((vid) => {
              const usedIn = usageByVideoId[vid.id] ?? [];
              const hasEmbed = isSafeEmbedUrl(vid.embedUrl);
              const hasDirectVideo = isSafeMediaUrl(vid.videoUrl);
              const isPreviewing = previewingVideoId === vid.id;
              const safeExternalHref = isSafeMediaUrl(vid.sourceUrl) ? vid.sourceUrl : undefined;
              const sourceLabel =
                vid.sourceType === 'youtube'
                  ? 'YouTube'
                  : vid.sourceType === 'vimeo'
                  ? 'Vimeo'
                  : vid.sourceType === 'direct'
                  ? 'Video URL'
                  : null;

              return (
                <div
                  key={vid.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-slate-900 relative">
                    {isPreviewing && hasEmbed ? (
                      <iframe
                        src={vid.embedUrl}
                        title={vid.title[language]}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                        className="w-full h-full border-0"
                      />
                    ) : isPreviewing && hasDirectVideo ? (
                      <video
                        src={vid.videoUrl}
                        poster={vid.thumbnailUrl}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title[language]}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.src !== SQUAT_DEMO_URL) {
                              e.currentTarget.src = SQUAT_DEMO_URL;
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                        {(hasEmbed || hasDirectVideo) && (
                          <button
                            type="button"
                            onClick={() => setPreviewingVideoId(vid.id)}
                            aria-label={t.coach.previewVideo}
                            className="absolute inset-0 bg-slate-950/30 hover:bg-slate-950/45 flex items-center justify-center transition-colors"
                          >
                            <span className="min-h-[44px] px-4 rounded-xl bg-slate-900/90 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                              <Play className="w-3.5 h-3.5" />
                              <span>{t.coach.previewVideo}</span>
                            </span>
                          </button>
                        )}
                      </>
                    )}
                    {isPreviewing && (
                      <button
                        type="button"
                        onClick={() => setPreviewingVideoId(null)}
                        aria-label={t.coach.closePreview}
                        className="absolute top-2 right-2 min-h-[32px] min-w-[32px] rounded-lg bg-slate-950/80 text-white flex items-center justify-center hover:bg-slate-950"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {vid.muscleGroup[language]}
                        {sourceLabel ? ` · ${sourceLabel}` : ''} ·{' '}
                        <span className="font-mono tabular-nums">{vid.durationSec}s</span>
                      </p>
                      <p className="text-base font-bold text-slate-900 mt-0.5">
                        {vid.title[language]}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {vid.movementCue[language]}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Film className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">
                          {t.coach.usedInRoutines}: {usedIn.length}
                        </span>
                      </div>
                      {safeExternalHref && (
                        <a
                          href={safeExternalHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold shrink-0"
                        >
                          <span>{t.coach.openExternal}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Bilingual Routine & Exercise Editor */}
      {subTab === 'editor' && (
        <form
          onSubmit={handleSaveExerciseEdit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-slate-900">
            {t.coach.editInstructionsTitle}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.coach.selectProgram}
              </label>
              <select
                value={selectedProg?.id}
                onChange={(e) => {
                  const p = programs.find((x) => x.id === e.target.value);
                  if (p && p.days[0]?.exercises[0]) {
                    loadExerciseIntoEditor(
                      p.id,
                      p.days[0].id,
                      p.days[0].exercises[0].id
                    );
                  }
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.coach.selectDay}
              </label>
              <select
                value={selectedDay?.id}
                onChange={(e) => {
                  const d = selectedProg?.days.find((x) => x.id === e.target.value);
                  if (selectedProg && d && d.exercises[0]) {
                    loadExerciseIntoEditor(
                      selectedProg.id,
                      d.id,
                      d.exercises[0].id
                    );
                  }
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {selectedProg?.days.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {t.coach.selectExercise}
              </label>
              <select
                value={selectedEx?.id}
                onChange={(e) => {
                  if (selectedProg && selectedDay) {
                    loadExerciseIntoEditor(
                      selectedProg.id,
                      selectedDay.id,
                      e.target.value
                    );
                  }
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {selectedDay?.exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name[language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.nameEn}
              </label>
              <input
                type="text"
                value={exNameEn}
                onChange={(e) => setExNameEn(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.nameEs}
              </label>
              <input
                type="text"
                value={exNameEs}
                onChange={(e) => setExNameEs(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.instrEn}
              </label>
              <textarea
                rows={4}
                value={exInstrEn}
                onChange={(e) => setExInstrEn(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.instrEs}
              </label>
              <textarea
                rows={4}
                value={exInstrEs}
                onChange={(e) => setExInstrEs(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.assignedVideo}
              </label>
              <select
                value={exVideoId}
                onChange={(e) => setExVideoId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {videos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title[language]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.setsCount}
              </label>
              <input
                type="number"
                min={1}
                value={exSets}
                onChange={(e) => setExSets(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.restSec}
              </label>
              <input
                type="number"
                min={15}
                step={5}
                value={exRest}
                onChange={(e) => setExRest(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            {t.coach.saveChanges}
          </button>
        </form>
      )}

      {/* TAB 3: Publish New Program */}
      {subTab === 'publish' && (
        <form
          onSubmit={handlePublishProgram}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-slate-900">{t.coach.publishTitle}</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.progTitleEn}
              </label>
              <input
                type="text"
                required
                value={progTitleEn}
                onChange={(e) => setProgTitleEn(e.target.value)}
                placeholder="Upper-Lower Performance Block"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.progTitleEs}
              </label>
              <input
                type="text"
                required
                value={progTitleEs}
                onChange={(e) => setProgTitleEs(e.target.value)}
                placeholder="Bloque Torso-Pierna Rendimiento"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.progDescEn}
              </label>
              <textarea
                rows={2}
                value={progDescEn}
                onChange={(e) => setProgDescEn(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.progDescEs}
              </label>
              <textarea
                rows={2}
                value={progDescEs}
                onChange={(e) => setProgDescEs(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.experienceLabel}
              </label>
              <select
                value={progLevel}
                onChange={(e) => setProgLevel(e.target.value as ExperienceLevel)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.profile.locationLabel}
              </label>
              <select
                value={progLocation}
                onChange={(e) => setProgLocation(e.target.value as TrainingLocation)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="gym">{t.profile.locGym}</option>
                <option value="home">{t.profile.locHome}</option>
                <option value="outdoors">{t.profile.locOutdoors}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.weeksLabel}
              </label>
              <input
                type="number"
                min={1}
                value={progWeeks}
                onChange={(e) => setProgWeeks(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.daysPerWeekLabel}
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={progDaysPerWeek}
                onChange={(e) => setProgDaysPerWeek(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              {t.profile.equipmentLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_EQUIPMENT.map((eq) => {
                const active = progEquipment.includes(eq);
                return (
                  <button
                    key={eq}
                    type="button"
                    onClick={() =>
                      setProgEquipment((prev) =>
                        prev.includes(eq)
                          ? prev.filter((x) => x !== eq)
                          : [...prev, eq]
                      )
                    }
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {t.profile.equipmentNames[eq]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.firstDayTitleEn}
              </label>
              <input
                type="text"
                value={day1TitleEn}
                onChange={(e) => setDay1TitleEn(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.coach.firstDayTitleEs}
              </label>
              <input
                type="text"
                value={day1TitleEs}
                onChange={(e) => setDay1TitleEs(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              {t.coach.pickExercises}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {videos.map((v) => {
                const selected = pickedVideoIds.includes(v.id);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      setPickedVideoIds((prev) =>
                        prev.includes(v.id)
                          ? prev.filter((x) => x !== v.id)
                          : [...prev, v.id]
                      )
                    }
                    className={`min-h-[44px] p-3 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <span className="truncate">{v.title[language]}</span>
                    {selected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            {t.coach.publishBtn}
          </button>
        </form>
      )}

      {/* TAB 4: Permitted Testimonies & Approved Download */}
      {subTab === 'testimonies' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-lg font-bold text-slate-900">
              {t.coach.testimoniesTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t.coach.testimoniesSubtitle}</p>
          </div>

          {permittedTestimonies.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              {t.coach.noPermitted}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {permittedTestimonies.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      {item.shareProfilePicture ? (
                        <img
                          src={item.traineeAvatarUrl}
                          alt="Approved avatar"
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold">
                          AN
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {item.shareName
                            ? item.traineeName
                            : t.testimonies.anonymousLabel}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-500">
                          {item.createdAt} ·{' '}
                          {item.shareName ? t.coach.nameIncluded : t.coach.nameHidden} ·{' '}
                          {item.shareProfilePicture
                            ? t.coach.avatarIncluded
                            : t.coach.avatarHidden}
                        </p>
                      </div>
                    </div>

                    {item.comment && (
                      <p className="text-sm leading-relaxed text-slate-700">
                        {item.comment}
                      </p>
                    )}

                    {item.photoUrls.length > 0 && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {item.photoUrls.map((url, idx) => (
                          <img
                            key={idx}
                            src={url}
                            alt="Approved progress"
                            referrerPolicy="no-referrer"
                            className="aspect-[3/4] w-full rounded-xl object-cover border border-slate-200"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadApproved(item)}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>{t.coach.downloadApproved}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
