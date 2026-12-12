import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  LogOut,
  PauseCircle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Timer,
} from 'lucide-react';
import {
  Exercise,
  Program,
  SetLog,
  SkippedSessionState,
  TraineeProfile,
  VideoAsset,
  WorkoutSessionLog,
} from '../types';
import { getT } from '../i18n';
import { VideoDemoPlayer } from './VideoDemoPlayer';
import { PWAInstallButton } from './PWAInstallButton';

interface TodayViewProps {
  profile: TraineeProfile;
  programs: Program[];
  videos: VideoAsset[];
  logs: WorkoutSessionLog[];
  skippedSession: SkippedSessionState | null;
  onSaveSession: (log: WorkoutSessionLog) => void;
  onPauseSession: (state: SkippedSessionState) => void;
  onDismissSkipped: () => void;
  onOpenProfileModal: () => void;
  onToggleLanguage: () => void;
  onLogout: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  profile,
  programs,
  videos,
  logs,
  skippedSession,
  onSaveSession,
  onPauseSession,
  onDismissSkipped,
  onOpenProfileModal,
  onToggleLanguage,
  onLogout,
}) => {
  const lang = profile.language;
  const t = getT(lang);

  const activeProgram =
    programs.find((p) => p.id === profile.activeProgramId) ?? programs[0];

  const [selectedDayId, setSelectedDayId] = useState<string>(
    profile.assignedDayId ?? activeProgram?.days[0]?.id ?? ''
  );
  const [isShortVersion, setIsShortVersion] = useState(false);
  const [activeExerciseIndex, setActiveExerciseIndex] = useState(0);
  const [setsByExercise, setSetsByExercise] = useState<Record<string, SetLog[]>>({});
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [restRunning, setRestRunning] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!activeProgram) return;
    if (
      profile.assignedDayId &&
      activeProgram.days.some((d) => d.id === profile.assignedDayId)
    ) {
      setSelectedDayId(profile.assignedDayId);
      setActiveExerciseIndex(0);
      return;
    }
    if (!activeProgram.days.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(activeProgram.days[0]?.id ?? '');
      setActiveExerciseIndex(0);
    }
  }, [activeProgram, profile.assignedDayId]);

  const currentDay =
    activeProgram?.days.find((d) => d.id === selectedDayId) ?? activeProgram?.days[0];

  const visibleExercises = useMemo(() => {
    if (!currentDay) return [];
    if (!isShortVersion) return currentDay.exercises;
    const filtered = currentDay.exercises.filter((ex) => ex.includeInShortVersion);
    return filtered.length > 0 ? filtered : currentDay.exercises;
  }, [currentDay, isShortVersion]);

  const activeExercise: Exercise | undefined =
    visibleExercises[activeExerciseIndex] ?? visibleExercises[0];

  // Lookup last session metrics for a given exercise
  const getLastMetrics = (exerciseId: string) => {
    for (let i = logs.length - 1; i >= 0; i--) {
      const found = logs[i].exercises.find((e) => e.exerciseId === exerciseId);
      if (found && found.sets.length > 0) {
        return {
          date: logs[i].date,
          sets: found.sets,
        };
      }
    }
    return null;
  };

  // Ensure editable set rows exist for current exercise
  const getExerciseSets = (ex: Exercise): SetLog[] => {
    const targetSets = isShortVersion ? ex.shortSets : ex.sets;
    const existing = setsByExercise[ex.id];
    const last = getLastMetrics(ex.id);

    if (existing && existing.length === targetSets) {
      return existing;
    }

    return Array.from({ length: targetSets }, (_, idx) => {
      if (existing?.[idx]) return existing[idx];
      const prevSet = last?.sets[idx] ?? last?.sets[0];
      return {
        setNumber: idx + 1,
        weight: prevSet ? prevSet.weight : 20,
        reps: prevSet ? prevSet.reps : 10,
        completed: false,
      };
    });
  };

  const updateSetField = (
    ex: Exercise,
    setIdx: number,
    patch: Partial<SetLog>
  ) => {
    const currentRows = getExerciseSets(ex);
    const updated = currentRows.map((row, idx) =>
      idx === setIdx ? { ...row, ...patch } : row
    );
    setSetsByExercise((prev) => ({ ...prev, [ex.id]: updated }));
  };

  // Live Rest Timer
  useEffect(() => {
    if (!restRunning) return;
    const timer = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev === null || prev <= 1) {
          setRestRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning]);

  const startRestTimer = (seconds: number) => {
    setRestRemaining(seconds);
    setRestRunning(true);
  };

  const handleToggleSetDone = (ex: Exercise, idx: number, forceComplete?: boolean) => {
    const currentRows = getExerciseSets(ex);
    const currentRow = currentRows[idx];
    const nextDone = forceComplete !== undefined ? forceComplete : !currentRow?.completed;
    updateSetField(ex, idx, { completed: nextDone });
    if (nextDone) {
      startRestTimer(isShortVersion ? ex.shortRestSeconds : ex.restSeconds);
    }
  };

  const handleResumeSkipped = () => {
    if (!skippedSession) return;
    setSelectedDayId(skippedSession.dayId);
    setActiveExerciseIndex(skippedSession.resumeExerciseIndex);
    if (skippedSession.partialSets) {
      setSetsByExercise((prev) => ({ ...prev, ...skippedSession.partialSets }));
    }
    onDismissSkipped();
  };

  const handlePauseForLater = () => {
    if (!currentDay || !activeProgram) return;
    const completedCount = visibleExercises.filter((ex) =>
      getExerciseSets(ex).some((s) => s.completed)
    ).length;

    onPauseSession({
      dayId: currentDay.id,
      programId: activeProgram.id,
      dayTitle: currentDay.title,
      skippedDate: new Date().toISOString().slice(0, 10),
      resumeExerciseIndex: activeExerciseIndex,
      completedExercisesCount: completedCount,
      totalExercisesCount: visibleExercises.length,
      partialSets: setsByExercise,
    });
    setFeedbackBanner(t.today.pausedSaved);
    window.setTimeout(() => setFeedbackBanner(null), 4000);
  };

  const handleCompleteWorkout = () => {
    if (!currentDay || !activeProgram) return;
    const exerciseLogs = visibleExercises.map((ex) => ({
      exerciseId: ex.id,
      exerciseName: ex.name,
      sets: getExerciseSets(ex).map((s) => ({ ...s, completed: true })),
    }));

    const newLog: WorkoutSessionLog = {
      id: `log-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      programId: activeProgram.id,
      dayId: currentDay.id,
      dayTitle: currentDay.title,
      wasShortVersion: isShortVersion,
      durationMinutes: isShortVersion
        ? currentDay.shortMinutes
        : currentDay.estimatedMinutes,
      exercises: exerciseLogs,
    };

    onSaveSession(newLog);
    setFeedbackBanner(t.today.sessionSaved);
    window.setTimeout(() => setFeedbackBanner(null), 4500);
  };

  if (!activeProgram || !currentDay) {
    return null;
  }

  const activeVideo = activeExercise
    ? videos.find((v) => v.id === activeExercise.videoId)
    : undefined;
  const activeLastMetrics = activeExercise
    ? getLastMetrics(activeExercise.id)
    : null;
  const activeSets = activeExercise ? getExerciseSets(activeExercise) : [];
  const activeRestTarget = activeExercise
    ? isShortVersion
      ? activeExercise.shortRestSeconds
      : activeExercise.restSeconds
    : 60;

  return (
    <div className="space-y-6">
      {/* Workspace context bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {t.today.greeting}, {profile.name} · {activeProgram.title[lang]}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-0.5">
            {currentDay.title[lang]}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton language={lang} />

          <div className="flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={onToggleLanguage}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={onToggleLanguage}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                lang === 'es'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ES
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenProfileModal}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-slate-600" />
            <span>{t.profile.editProfile}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4 text-slate-500" />
            <span>{t.auth.logoutBtn}</span>
          </button>
        </div>
      </div>

      {feedbackBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center gap-2.5">
          <Check className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {profile.coachNote && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-blue-700">
              {t.today.coachNoteLabel}
            </p>
            <p className="text-sm text-slate-700 mt-0.5">{profile.coachNote}</p>
          </div>
        </div>
      )}

      {/* Skipped / Unfinished Session Resume Card */}
      {skippedSession && (
        <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-800">
              {t.today.skippedBannerTitle} · {skippedSession.skippedDate}
            </p>
            <p className="text-base font-bold text-slate-900 mt-0.5">
              {skippedSession.dayTitle[lang]}
            </p>
            <p className="text-sm text-slate-700 mt-0.5">
              {t.today.skippedBannerDesc}{' '}
              <span className="font-mono tabular-nums font-semibold">
                {skippedSession.completedExercisesCount}/{skippedSession.totalExercisesCount}
              </span>{' '}
              {t.today.exercisesCount}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDismissSkipped}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-amber-50 transition-colors whitespace-nowrap"
            >
              {t.today.dismissSkipped}
            </button>
            <button
              type="button"
              onClick={handleResumeSkipped}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.today.resumeWhereLeft}</span>
            </button>
          </div>
        </div>
      )}

      {/* Routine Controls: Day Selector + Full vs Short-Time Toggle */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {activeProgram.days.map((day) => {
            const active = day.id === currentDay.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => {
                  setSelectedDayId(day.id);
                  setActiveExerciseIndex(0);
                }}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {day.title[lang]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Clock className="w-4 h-4 text-slate-500" />
            <span>{t.today.estimated}:</span>
            <span className="font-mono tabular-nums font-bold text-slate-900">
              {isShortVersion ? currentDay.shortMinutes : currentDay.estimatedMinutes}{' '}
              {t.today.min}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {visibleExercises.length} {t.today.exercisesCount}
            </span>
          </div>

          <div className="flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setIsShortVersion(false)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                !isShortVersion
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.today.fullVersion} ({currentDay.estimatedMinutes}m)
            </button>
            <button
              type="button"
              onClick={() => setIsShortVersion(true)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                isShortVersion
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.today.shortVersion} ({currentDay.shortMinutes}m)
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-column Workout Layout: Left Exercise List / Right Active Video & Set Registration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Exercise Sequence List */}
        <div className="lg:col-span-5 space-y-3">
          {visibleExercises.map((ex, idx) => {
            const isActive = ex.id === activeExercise?.id;
            const rows = getExerciseSets(ex);
            const doneCount = rows.filter((r) => r.completed).length;
            const targetSets = isShortVersion ? ex.shortSets : ex.sets;
            const targetRest = isShortVersion ? ex.shortRestSeconds : ex.restSeconds;

            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setActiveExerciseIndex(idx)}
                className={`w-full text-left p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                  isActive
                    ? 'border-blue-600 bg-white ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums font-semibold text-slate-700">
                      0{idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {targetSets} × {ex.reps}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{targetRest}s</span>
                  </div>
                  <p className="text-base font-bold text-slate-900 mt-1 truncate">
                    {ex.name[lang]}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {doneCount}/{targetSets} {t.today.setsLabel}
                  </p>
                </div>

                <ChevronRight
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
              </button>
            );
          })}

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handlePauseForLater}
              className="flex-1 min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
            >
              <PauseCircle className="w-4 h-4 text-slate-600" />
              <span>{t.today.saveProgressPause}</span>
            </button>
            <button
              type="button"
              onClick={handleCompleteWorkout}
              className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>{t.today.completeSession}</span>
            </button>
          </div>
        </div>

        {/* Active Exercise Video + Bilingual Instructions + Set Logger */}
        {activeExercise && (
          <div className="lg:col-span-7 space-y-5">
            <VideoDemoPlayer video={activeVideo} language={lang} />

            {/* Instructions & Prescribed Parameters */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {activeExercise.name[lang]}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    {t.today.setsLabel}:{' '}
                    {isShortVersion ? activeExercise.shortSets : activeExercise.sets} ·{' '}
                    {t.today.repsLabel}: {activeExercise.reps} · {t.today.restLabel}:{' '}
                    {activeRestTarget}s
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => startRestTimer(activeRestTarget)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Timer className="w-4 h-4" />
                  <span>
                    {t.today.startRest} ({activeRestTarget}s)
                  </span>
                </button>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  {t.today.instructionsLabel}
                </p>
                <p className="text-sm leading-relaxed text-slate-700">
                  {activeExercise.instructions[lang]}
                </p>
              </div>

              {/* Previous Session Metrics */}
              <div className="pt-4 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  {t.today.lastSessionLabel}
                  {activeLastMetrics ? ` · ${activeLastMetrics.date}` : ''}
                </p>
                {activeLastMetrics ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {activeLastMetrics.sets.map((prevSet) => (
                      <div
                        key={prevSet.setNumber}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {t.today.setCol} {prevSet.setNumber}
                        </p>
                        <p className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                          {prevSet.weight} {profile.weightUnit} × {prevSet.reps}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">{t.today.noLastSession}</p>
                )}
              </div>

              {/* Active Training Registration Table */}
              <div className="pt-4 border-t border-slate-200">
                <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-slate-500 pb-2 px-1">
                  <div className="col-span-2">{t.today.setCol}</div>
                  <div className="col-span-3 sm:col-span-4">
                    {t.today.weightCol} ({profile.weightUnit})
                  </div>
                  <div className="col-span-3 sm:col-span-3">{t.today.repsCol}</div>
                  <div className="col-span-4 sm:col-span-3 text-right">{t.today.doneCol}</div>
                </div>

                <div className="space-y-2">
                  {activeSets.map((row, idx) => (
                    <div
                      key={row.setNumber}
                      className={`grid grid-cols-12 gap-2 items-center p-2 rounded-xl border ${
                        row.completed
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="col-span-2 font-mono tabular-nums text-sm font-bold text-slate-700 pl-2">
                        #{row.setNumber}
                      </div>

                      <div className="col-span-3 sm:col-span-4">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={row.weight}
                          onChange={(e) =>
                            updateSetField(activeExercise, idx, {
                              weight: Math.max(0, Number(e.target.value)),
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleToggleSetDone(activeExercise, idx, true);
                            }
                          }}
                          aria-label={`${t.today.weightCol} ${row.setNumber}`}
                          className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div className="col-span-3 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          value={row.reps}
                          onChange={(e) =>
                            updateSetField(activeExercise, idx, {
                              reps: Math.max(0, Number(e.target.value)),
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleToggleSetDone(activeExercise, idx, true);
                            }
                          }}
                          aria-label={`${t.today.repsCol} ${row.setNumber}`}
                          className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleToggleSetDone(activeExercise, idx)}
                          aria-label={`${t.today.doneCol} ${row.setNumber}`}
                          className={`min-h-[44px] px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            row.completed
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{t.today.doneCol}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Rest Countdown Banner directly below active sets */}
              {restRemaining !== null && (
                <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-300">{t.today.restTimerTitle}</p>
                      <p className="text-2xl font-mono tabular-nums font-bold mt-0.5">
                        {restRemaining === 0 ? t.today.restComplete : `${restRemaining}s`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (restRemaining === 0) {
                            startRestTimer(activeRestTarget);
                          } else {
                            setRestRunning((r) => !r);
                          }
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5"
                      >
                        {restRunning ? (
                          <PauseCircle className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                        <span>{restRunning ? t.today.pauseDemo : t.today.playDemo}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestRemaining((prev) => (prev ?? 0) + 15);
                          setRestRunning(true);
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-mono tabular-nums font-semibold"
                      >
                        {t.today.add15s}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestRunning(false);
                          setRestRemaining(null);
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100"
                      >
                        {t.today.skipRest}
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, (restRemaining / Math.max(1, activeRestTarget)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
