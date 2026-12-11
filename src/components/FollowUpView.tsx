import React, { useMemo, useState } from 'react';
import { Language, WeightUnit, WorkoutSessionLog } from '../types';
import { getT } from '../i18n';

interface FollowUpViewProps {
  logs: WorkoutSessionLog[];
  language: Language;
  weightUnit: WeightUnit;
}

export const FollowUpView: React.FC<FollowUpViewProps> = ({
  logs,
  language,
  weightUnit,
}) => {
  const t = getT(language);

  // Build unique tracked exercises across logs
  const trackedExercises = useMemo(() => {
    const map = new Map<string, { id: string; name: { en: string; es: string } }>();
    logs.forEach((log) => {
      log.exercises.forEach((ex) => {
        if (!map.has(ex.exerciseId)) {
          map.set(ex.exerciseId, { id: ex.exerciseId, name: ex.exerciseName });
        }
      });
    });
    return Array.from(map.values());
  }, [logs]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    trackedExercises[0]?.id ?? ''
  );

  const activeExId = trackedExercises.some((e) => e.id === selectedExerciseId)
    ? selectedExerciseId
    : trackedExercises[0]?.id ?? '';

  // Compute aggregate KPIs
  const totalSessions = logs.length;
  const totalVolume = useMemo(() => {
    let sum = 0;
    logs.forEach((l) =>
      l.exercises.forEach((ex) =>
        ex.sets.forEach((s) => {
          sum += s.weight * s.reps;
        })
      )
    );
    return Math.round(sum);
  }, [logs]);

  const exerciseSeries = useMemo(() => {
    const points: { date: string; topWeight: number; totalReps: number }[] = [];
    logs.forEach((log) => {
      const match = log.exercises.find((e) => e.exerciseId === activeExId);
      if (match && match.sets.length > 0) {
        const topWeight = Math.max(...match.sets.map((s) => s.weight));
        const totalReps = match.sets.reduce((acc, s) => acc + s.reps, 0);
        points.push({ date: log.date, topWeight, totalReps });
      }
    });
    return points;
  }, [logs, activeExId]);

  const firstPoint = exerciseSeries[0];
  const latestPoint = exerciseSeries[exerciseSeries.length - 1];
  const weightDelta =
    firstPoint && latestPoint ? latestPoint.topWeight - firstPoint.topWeight : 0;
  const repDelta =
    firstPoint && latestPoint ? latestPoint.totalReps - firstPoint.totalReps : 0;

  // Chart geometry
  const maxWeight = Math.max(...exerciseSeries.map((p) => p.topWeight), 10);
  const minWeight = Math.min(...exerciseSeries.map((p) => p.topWeight), 0);
  const range = Math.max(maxWeight - minWeight, 5);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {t.followup.title}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t.followup.subtitle}</p>
      </div>

      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">{t.followup.sessionsCompleted}</p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {totalSessions}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">{t.followup.totalVolume}</p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {totalVolume.toLocaleString()} <span className="text-sm font-normal">{weightUnit}</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">{t.followup.repProgression}</p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {repDelta >= 0 ? `+${repDelta}` : repDelta}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">{t.followup.streakWeeks}</p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {Math.max(1, Math.ceil(totalSessions / 2))}
          </p>
        </div>
      </div>

      {/* Progression Chart Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.followup.chartTitle}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.followup.selectExercise}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {trackedExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExerciseId(ex.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeExId === ex.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {ex.name[language]}
              </button>
            ))}
          </div>
        </div>

        {exerciseSeries.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-xs text-slate-500">{t.followup.startBaseline}</p>
                <p className="text-base font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                  {firstPoint.topWeight} {weightUnit} · {firstPoint.totalReps} reps
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t.followup.latestMetric}</p>
                <p className="text-base font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                  {latestPoint.topWeight} {weightUnit} · {latestPoint.totalReps} reps
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t.followup.changeLabel}</p>
                <p className="text-base font-mono tabular-nums font-bold text-blue-700 mt-0.5">
                  {weightDelta >= 0 ? `+${weightDelta}` : weightDelta} {weightUnit} ·{' '}
                  {repDelta >= 0 ? `+${repDelta}` : repDelta} reps
                </p>
              </div>
            </div>

            {/* Clean SVG Progression Chart */}
            <div className="w-full overflow-x-auto">
              <div className="min-w-[460px] h-56 relative pt-4">
                <svg viewBox="0 0 600 180" className="w-full h-full overflow-visible">
                  {[0, 0.5, 1].map((step) => {
                    const y = 20 + step * 120;
                    const val = Math.round(maxWeight - step * range);
                    return (
                      <g key={step}>
                        <line
                          x1="44"
                          y1={y}
                          x2="580"
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="4 4"
                        />
                        <text
                          x="0"
                          y={y + 4}
                          className="fill-slate-400 text-[11px] font-mono"
                        >
                          {val}
                          {weightUnit}
                        </text>
                      </g>
                    );
                  })}

                  {exerciseSeries.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={exerciseSeries
                        .map((pt, i) => {
                          const x =
                            56 +
                            (i / Math.max(1, exerciseSeries.length - 1)) * 504;
                          const y =
                            140 - ((pt.topWeight - minWeight) / range) * 110;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {exerciseSeries.map((pt, i) => {
                    const x =
                      exerciseSeries.length === 1
                        ? 300
                        : 56 + (i / (exerciseSeries.length - 1)) * 504;
                    const y = 140 - ((pt.topWeight - minWeight) / range) * 110;
                    return (
                      <g key={`${pt.date}-${i}`}>
                        <circle
                          cx={x}
                          cy={y}
                          r="6"
                          fill="#FFFFFF"
                          stroke="#2563EB"
                          strokeWidth="3"
                        />
                        <text
                          x={x}
                          y={y - 12}
                          textAnchor="middle"
                          className="fill-slate-900 text-[11px] font-mono font-semibold"
                        >
                          {pt.topWeight}
                          {weightUnit} ({pt.totalReps}r)
                        </text>
                        <text
                          x={x}
                          y="168"
                          textAnchor="middle"
                          className="fill-slate-500 text-[11px] font-mono"
                        >
                          {pt.date.slice(5)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Session History List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">{t.followup.historyTitle}</h2>
        </div>
        <div className="divide-y divide-slate-200">
          {[...logs].reverse().map((session) => {
            const sessionVol = session.exercises.reduce(
              (acc, ex) =>
                acc + ex.sets.reduce((sAcc, s) => sAcc + s.weight * s.reps, 0),
              0
            );
            return (
              <div
                key={session.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-mono tabular-nums text-slate-500">
                    {session.date} · {session.durationMinutes} min ·{' '}
                    {session.wasShortVersion ? t.followup.shortTag : t.followup.fullTag}
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    {session.dayTitle[language]}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {session.exercises
                      .map((ex) => `${ex.exerciseName[language]} (${ex.sets.length})`)
                      .join(' · ')}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs text-slate-500">{t.followup.totalVolume}</p>
                  <p className="text-base font-mono tabular-nums font-bold text-slate-900">
                    {Math.round(sessionVol).toLocaleString()} {weightUnit}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
