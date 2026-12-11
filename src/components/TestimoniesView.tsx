import React, { useState } from 'react';
import { Check, ShieldCheck, ShieldOff } from 'lucide-react';
import { Language, ProgressPhoto, Testimony, TraineeProfile } from '../types';
import { getT } from '../i18n';

interface TestimoniesViewProps {
  profile: TraineeProfile;
  photos: ProgressPhoto[];
  testimonies: Testimony[];
  language: Language;
  onAddTestimony: (item: Testimony) => void;
  onTogglePermission: (id: string, grant: boolean) => void;
}

export const TestimoniesView: React.FC<TestimoniesViewProps> = ({
  profile,
  photos,
  testimonies,
  language,
  onAddTestimony,
  onTogglePermission,
}) => {
  const t = getT(language);
  const [comment, setComment] = useState('');
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [shareName, setShareName] = useState(true);
  const [shareProfilePicture, setShareProfilePicture] = useState(true);
  const [adPermissionGranted, setAdPermissionGranted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const togglePhoto = (url: string) => {
    setSelectedPhotos((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() && selectedPhotos.length === 0) {
      setErrorMsg(t.testimonies.needContentError);
      return;
    }
    setErrorMsg(null);
    const newItem: Testimony = {
      id: `test-${Date.now()}`,
      traineeName: profile.name,
      traineeAvatarUrl: profile.avatarUrl,
      createdAt: new Date().toISOString().slice(0, 10),
      comment: comment.trim(),
      photoUrls: selectedPhotos,
      shareName,
      shareProfilePicture,
      adPermissionGranted,
    };
    onAddTestimony(newItem);
    setComment('');
    setSelectedPhotos([]);
    setAdPermissionGranted(false);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {t.testimonies.title}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t.testimonies.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-5"
        >
          <h2 className="text-lg font-bold text-slate-900">{t.testimonies.createTitle}</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.testimonies.commentLabel}
            </label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.testimonies.commentPlaceholder}
              className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {photos.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                {t.testimonies.attachPhotosLabel}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {photos.map((photo) => {
                  const chosen = selectedPhotos.includes(photo.imageUrl);
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => togglePhoto(photo.imageUrl)}
                      className={`relative aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all ${
                        chosen ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-slate-200'
                      }`}
                    >
                      <img
                        src={photo.imageUrl}
                        alt={photo.date}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {chosen && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Granular Privacy & Social Ad Permissions */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-800">
              {t.testimonies.privacyControlsTitle}
            </p>

            <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={shareName}
                onChange={(e) => setShareName(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span>{t.testimonies.shareNameToggle}</span>
            </label>

            <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={shareProfilePicture}
                onChange={(e) => setShareProfilePicture(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              <span>{t.testimonies.shareAvatarToggle}</span>
            </label>

            <label className="flex items-start gap-3 pt-2 border-t border-slate-200 cursor-pointer text-sm font-medium text-slate-900">
              <input
                type="checkbox"
                checked={adPermissionGranted}
                onChange={(e) => setAdPermissionGranted(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-blue-600 rounded shrink-0"
              />
              <span>{t.testimonies.adConsentLabel}</span>
            </label>

            {!adPermissionGranted && (
              <p className="text-xs text-slate-500">{t.testimonies.needConsentNote}</p>
            )}
          </div>

          {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            {t.testimonies.submitBtn}
          </button>
        </form>

        {/* Submitted Testimonies & Revoke Controls */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">{t.testimonies.mySubmissions}</h2>

          {testimonies.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              {t.testimonies.noSubmissions}
            </div>
          ) : (
            testimonies.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {item.shareProfilePicture ? (
                      <img
                        src={item.traineeAvatarUrl}
                        alt={item.traineeName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold">
                        {item.shareName ? item.traineeName.slice(0, 2).toUpperCase() : 'AN'}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {item.shareName ? item.traineeName : t.testimonies.anonymousLabel}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {item.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {item.adPermissionGranted ? (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4" />
                        {t.testimonies.statusApproved}
                      </span>
                    ) : item.permissionRevokedAt ? (
                      <span className="text-amber-700 flex items-center gap-1">
                        <ShieldOff className="w-4 h-4" />
                        {t.testimonies.statusRevoked}
                      </span>
                    ) : (
                      <span className="text-slate-600">{t.testimonies.statusPrivate}</span>
                    )}
                  </div>
                </div>

                {item.comment && (
                  <p className="text-sm leading-relaxed text-slate-700">{item.comment}</p>
                )}

                {item.photoUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {item.photoUrls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt="Progress"
                        referrerPolicy="no-referrer"
                        className="aspect-[3/4] w-full rounded-xl object-cover border border-slate-200"
                      />
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {item.shareName
                      ? t.coach.nameIncluded
                      : t.coach.nameHidden}{' '}
                    ·{' '}
                    {item.shareProfilePicture
                      ? t.coach.avatarIncluded
                      : t.coach.avatarHidden}
                  </span>

                  {item.adPermissionGranted ? (
                    <button
                      type="button"
                      onClick={() => onTogglePermission(item.id, false)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap"
                    >
                      {t.testimonies.revokeBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onTogglePermission(item.id, true)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      {t.testimonies.restoreBtn}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
