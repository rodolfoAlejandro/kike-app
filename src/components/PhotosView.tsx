import React, { useState } from 'react';
import { Camera, Lock, Trash2, Upload } from 'lucide-react';
import { Language, ProgressPhoto, WeightUnit } from '../types';
import { getT } from '../i18n';

interface PhotosViewProps {
  photos: ProgressPhoto[];
  language: Language;
  weightUnit: WeightUnit;
  onAddPhoto: (photo: ProgressPhoto) => void;
  onDeletePhoto: (id: string) => void;
}

export const PhotosView: React.FC<PhotosViewProps> = ({
  photos,
  language,
  weightUnit,
  onAddPhoto,
  onDeletePhoto,
}) => {
  const t = getT(language);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [weight, setWeight] = useState('');
  const [note, setNote] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [compareMode, setCompareMode] = useState<'side' | 'slider'>('side');
  const [sliderPos, setSliderPos] = useState(50);

  const sortedPhotos = [...photos].sort((a, b) => a.date.localeCompare(b.date));
  const [beforeId, setBeforeId] = useState<string>(sortedPhotos[0]?.id ?? '');
  const [afterId, setAfterId] = useState<string>(
    sortedPhotos[sortedPhotos.length - 1]?.id ?? ''
  );

  const beforePhoto =
    sortedPhotos.find((p) => p.id === beforeId) ?? sortedPhotos[0];
  const afterPhoto =
    sortedPhotos.find((p) => p.id === afterId) ??
    sortedPhotos[sortedPhotos.length - 1];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl) return;
    const newPhoto: ProgressPhoto = {
      id: `photo-${Date.now()}`,
      date,
      imageUrl: previewUrl,
      weight: weight ? Number(weight) : undefined,
      note: note.trim(),
      isPrivate: true,
    };
    onAddPhoto(newPhoto);
    setAfterId(newPhoto.id);
    setPreviewUrl('');
    setWeight('');
    setNote('');
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.photos.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
            <span>{t.photos.privacyNote}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">{t.photos.uploadTitle}</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.photos.dateLabel}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.photos.weightLabel} ({weightUnit})
            </label>
            <input
              type="number"
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="64.5"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.photos.noteLabel}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Morning check-in"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer text-sm font-semibold text-slate-700 transition-colors">
              <Upload className="w-4 h-4" />
              <span>{t.photos.chooseImage}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <div className="mt-3 rounded-xl overflow-hidden border border-slate-200 aspect-[3/4] max-h-64 mx-auto bg-slate-100">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!previewUrl}
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {t.photos.savePhoto}
          </button>
        </form>

        {/* Before vs After Comparison */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">{t.photos.compareTitle}</h2>
            <div className="flex items-center p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setCompareMode('side')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  compareMode === 'side'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {t.photos.sideBySide}
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('slider')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  compareMode === 'slider'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {t.photos.sliderMode}
              </button>
            </div>
          </div>

          {sortedPhotos.length >= 2 && beforePhoto && afterPhoto ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {t.photos.beforeSelect}
                  </label>
                  <select
                    value={beforePhoto.id}
                    onChange={(e) => setBeforeId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {sortedPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} {p.weight ? `(${p.weight} ${weightUnit})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {t.photos.afterSelect}
                  </label>
                  <select
                    value={afterPhoto.id}
                    onChange={(e) => setAfterId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {sortedPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} {p.weight ? `(${p.weight} ${weightUnit})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {compareMode === 'side' ? (
                <div className="grid grid-cols-2 gap-4">
                  {[beforePhoto, afterPhoto].map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                    >
                      <div className="aspect-[3/4] bg-slate-100">
                        <img
                          src={item.imageUrl}
                          alt={item.date}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3">
                        <p className="text-xs font-mono tabular-nums font-bold text-slate-900">
                          {item.date}
                          {item.weight ? ` · ${item.weight} ${weightUnit}` : ''}
                        </p>
                        {item.note && (
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative aspect-[3/4] max-w-md mx-auto rounded-2xl overflow-hidden border border-slate-200 select-none">
                    <img
                      src={afterPhoto.imageUrl}
                      alt={afterPhoto.date}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ width: `${sliderPos}%` }}
                    >
                      <img
                        src={beforePhoto.imageUrl}
                        alt={beforePhoto.date}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover max-w-none"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
                      style={{ left: `${sliderPos}%` }}
                    />
                  </div>
                  <div className="max-w-md mx-auto">
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={sliderPos}
                      onChange={(e) => setSliderPos(Number(e.target.value))}
                      aria-label={t.photos.sliderHint}
                      className="w-full accent-blue-600"
                    />
                    <p className="text-xs text-center text-slate-500">{t.photos.sliderHint}</p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-10 text-center text-slate-500">
              <Camera className="w-8 h-8 mx-auto mb-2 text-slate-400" />
              <p className="text-sm">{t.photos.noPhotos}</p>
            </div>
          )}

          {/* Gallery Thumbnails with Delete */}
          {sortedPhotos.length > 0 && (
            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {sortedPhotos.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-white"
                >
                  <div className="aspect-square bg-slate-100">
                    <img
                      src={p.imageUrl}
                      alt={p.date}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-2 flex items-center justify-between gap-1">
                    <span className="text-[11px] font-mono tabular-nums text-slate-700 truncate">
                      {p.date}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePhoto(p.id)}
                      aria-label={t.photos.deletePhoto}
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
