import React, { useEffect, useState } from 'react';
import { ExternalLink, Pause, Play, RotateCcw, Video } from 'lucide-react';
import { Language, VideoAsset } from '../types';
import { getT } from '../i18n';
import { isSafeEmbedUrl, isSafeMediaUrl } from '../utils/videoEmbed';

interface VideoDemoPlayerProps {
  video: VideoAsset | undefined;
  language: Language;
}

export const VideoDemoPlayer: React.FC<VideoDemoPlayerProps> = ({ video, language }) => {
  const t = getT(language);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState<1 | 0.75>(1);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setImgFailed(false);
  }, [video?.id]);

  useEffect(() => {
    if (!isPlaying || video?.videoUrl) return;
    const intervalMs = speed === 0.75 ? 130 : 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 2.5));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, video?.videoUrl]);

  if (!video) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center text-slate-500 p-6">
        <Video className="w-8 h-8 mb-2 text-slate-400" />
        <p className="text-sm font-medium">{t.today.coachVideo}</p>
      </div>
    );
  }

  const phaseLabel =
    progress < 38
      ? language === 'es'
        ? 'Fase 1 · Descenso Controlado'
        : 'Phase 1 · Controlled Descent'
      : progress < 56
      ? language === 'es'
        ? 'Fase 2 · Pausa Isométrica'
        : 'Phase 2 · Isometric Pause'
      : language === 'es'
      ? 'Fase 3 · Empuje Potente'
      : 'Phase 3 · Concentric Drive';

  if (isSafeEmbedUrl(video.embedUrl)) {
    const safeExternalHref = isSafeMediaUrl(video.sourceUrl) ? video.sourceUrl : undefined;
    return (
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
        <div className="aspect-video w-full bg-slate-950">
          <iframe
            src={video.embedUrl}
            title={video.title[language]}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        </div>
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{video.title[language]}</p>
            <p className="text-xs text-slate-500 truncate">{video.movementCue[language]}</p>
          </div>
          {safeExternalHref && (
            <a
              href={safeExternalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 shrink-0"
            >
              <span>{t.coach.openExternal}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  if (isSafeMediaUrl(video.videoUrl)) {
    return (
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
        <video
          src={video.videoUrl}
          poster={video.thumbnailUrl}
          controls
          playsInline
          loop
          className="w-full aspect-video object-cover"
        />
        <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{video.title[language]}</p>
            <p className="text-xs text-slate-500 truncate">{video.movementCue[language]}</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
            {video.durationSec}s
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
      <div className="relative aspect-video bg-slate-900 overflow-hidden">
        {!imgFailed ? (
          <img
            src={video.thumbnailUrl}
            alt={video.title[language]}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover transition-transform duration-500 ${
              isPlaying ? 'scale-[1.03]' : 'scale-100'
            }`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex flex-col items-center justify-center text-white p-6">
            <Video className="w-10 h-10 mb-2 text-slate-300" />
            <p className="text-sm font-semibold">{video.title[language]}</p>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-white/95 bg-slate-950/65 backdrop-blur-sm px-2.5 py-1 rounded-lg">
            {video.muscleGroup[language]}
          </span>
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.75 : 1))}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-950/65 backdrop-blur-sm text-xs font-mono tabular-nums text-white hover:bg-slate-950/85 transition-colors whitespace-nowrap shrink-0"
          >
            {speed}x
          </button>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-blue-200 font-medium">{phaseLabel}</p>
            <p className="text-sm font-semibold text-white truncate">{video.title[language]}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setProgress(0);
                setIsPlaying(false);
              }}
              aria-label="Reset"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 backdrop-blur-sm text-white flex items-center justify-center hover:bg-white/25 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="min-h-[44px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-2 hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? t.today.pauseDemo : t.today.playDemo}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrubbable demonstration bar */}
      <div className="px-4 py-3 bg-white border-t border-slate-200">
        <div className="flex items-center gap-3 mb-2">
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => {
              setProgress(Number(e.target.value));
              setIsPlaying(false);
            }}
            aria-label={t.today.coachVideo}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <span className="text-xs font-mono tabular-nums text-slate-500 w-12 text-right shrink-0">
            {Math.round((progress / 100) * video.durationSec)}s/{video.durationSec}s
          </span>
        </div>
        <p className="text-xs text-slate-600">
          <span className="font-semibold text-slate-800">{t.today.tempoLabel}: </span>
          {video.movementCue[language]}
        </p>
      </div>
    </div>
  );
};
