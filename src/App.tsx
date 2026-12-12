import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Camera,
  CreditCard,
  Dumbbell,
  MessageSquareQuote,
} from 'lucide-react';
import {
  AppMode,
  MembershipState,
  Program,
  ProgressPhoto,
  SkippedSessionState,
  Testimony,
  TraineeProfile,
  TraineeTab,
  VideoAsset,
  WorkoutSessionLog,
} from './types';
import {
  BEFORE_SAMPLE_URL,
  INITIAL_LOGS,
  INITIAL_MEMBERSHIP,
  INITIAL_PHOTOS,
  INITIAL_PROFILE,
  INITIAL_PROGRAMS,
  INITIAL_SKIPPED,
  INITIAL_TESTIMONIES,
  INITIAL_TRAINEES,
  INITIAL_VIDEOS,
} from './data/seedData';
import { getT } from './i18n';
import { Language } from './types';
import { TodayView } from './components/TodayView';
import { FollowUpView } from './components/FollowUpView';
import { PhotosView } from './components/PhotosView';
import { TestimoniesView } from './components/TestimoniesView';
import { MembershipView } from './components/MembershipView';
import { OnboardingModal } from './components/OnboardingModal';
import { CoachPanel } from './components/CoachPanel';
import { OfflineIndicator } from './components/PWAInstallButton';
import { AuthGate } from './components/AuthGate';
import { AuthUserRecord, logoutPocketBase, restoreSession } from './lib/pocketbase';

function usePersistentState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        return JSON.parse(saved) as T;
      }
    } catch {
      // ignore storage errors
    }
    return initialValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [key, state]);

  return [state, setState];
}

export function App() {
  const [mode, setMode] = useState<AppMode>('trainee');
  const [activeTab, setActiveTab] = useState<TraineeTab>('today');
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [trainees, setTrainees] = usePersistentState<TraineeProfile[]>(
    'kikefit_trainees_v1',
    INITIAL_TRAINEES
  );
  const [activeTraineeId, setActiveTraineeId] = usePersistentState<string>(
    'kikefit_active_trainee_v1',
    INITIAL_PROFILE.id
  );
  const [programs, setPrograms] = usePersistentState<Program[]>(
    'kikefit_programs_v1',
    INITIAL_PROGRAMS
  );
  const [videos, setVideos] = usePersistentState<VideoAsset[]>(
    'kikefit_videos_v1',
    INITIAL_VIDEOS
  );
  const [logs, setLogs] = usePersistentState<WorkoutSessionLog[]>(
    'kikefit_logs_v1',
    INITIAL_LOGS
  );
  const [skippedSession, setSkippedSession] = usePersistentState<SkippedSessionState | null>(
    'kikefit_skipped_v1',
    INITIAL_SKIPPED
  );
  const [photos, setPhotos] = usePersistentState<ProgressPhoto[]>(
    'kikefit_photos_v1',
    INITIAL_PHOTOS
  );
  const [testimonies, setTestimonies] = usePersistentState<Testimony[]>(
    'kikefit_testimonies_v1',
    INITIAL_TESTIMONIES
  );
  const [membership, setMembership] = usePersistentState<MembershipState>(
    'kikefit_membership_v1',
    INITIAL_MEMBERSHIP
  );

  const [authUser, setAuthUser] = useState<AuthUserRecord | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [guestLanguage, setGuestLanguage] = usePersistentState<Language>(
    'kikefit_guest_lang_v1',
    'en'
  );

  useEffect(() => {
    let active = true;
    restoreSession().then((restored) => {
      if (!active) return;
      if (restored) {
        setAuthUser(restored);
        setMode(restored.role === 'coach' ? 'coach' : 'trainee');
      }
      setAuthChecking(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const isCoach = authUser?.role === 'coach';
  const effectiveMode: AppMode = isCoach ? mode : 'trainee';

  const profile =
    trainees.find((item) => item.id === activeTraineeId) ?? trainees[0] ?? INITIAL_PROFILE;

  const updateActiveProfile = (updated: TraineeProfile) => {
    setTrainees((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleAssignRoutine = (
    traineeId: string,
    programId: string,
    dayId?: string,
    coachNote?: string
  ) => {
    setTrainees((prev) =>
      prev.map((item) =>
        item.id === traineeId
          ? {
              ...item,
              activeProgramId: programId,
              assignedDayId: dayId,
              coachNote: coachNote?.trim() || undefined,
            }
          : item
      )
    );
  };

  const handleAuthenticated = (user: AuthUserRecord, isNewAccount: boolean) => {
    setAuthUser(user);
    if (user.role === 'coach') {
      setMode('coach');
      setShowOnboarding(false);
      return;
    }
    setMode('trainee');
    const existing = trainees.find(
      (item) =>
        item.id === user.id ||
        (user.email && item.email.toLowerCase() === user.email.toLowerCase())
    );
    if (existing) {
      setActiveTraineeId(existing.id);
      if (!existing.onboardingCompleted) {
        setShowOnboarding(true);
      }
    } else {
      const newProfile: TraineeProfile = {
        id: user.id,
        name: user.name || user.username,
        email: user.email,
        language: guestLanguage,
        yearsExperience: 0.5,
        experienceLevel: 'beginner',
        location: 'home',
        equipment: ['bodyweight'],
        weightUnit: 'kg',
        activeProgramId: programs[0]?.id ?? 'prog-gym-hypertrophy',
        assignedDayId: programs[0]?.days[0]?.id,
        onboardingCompleted: false,
        avatarUrl: BEFORE_SAMPLE_URL,
      };
      setTrainees((prev) => [newProfile, ...prev]);
      setActiveTraineeId(newProfile.id);
      if (isNewAccount) {
        setShowOnboarding(true);
      }
    }
    setActiveTab('today');
  };

  const handleLogout = async () => {
    await logoutPocketBase();
    setAuthUser(null);
    setMode('trainee');
    setShowOnboarding(false);
  };

  const lang = authUser && !isCoach ? profile.language : guestLanguage;
  const t = getT(lang);

  const toggleLanguage = () => {
    if (!authUser || isCoach) {
      setGuestLanguage((prev) => (prev === 'en' ? 'es' : 'en'));
      return;
    }
    updateActiveProfile({
      ...profile,
      language: profile.language === 'en' ? 'es' : 'en',
    });
  };

  const navItems: { id: TraineeTab; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: t.nav.today, icon: <Dumbbell className="w-5 h-5" /> },
    { id: 'followup', label: t.nav.followup, icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'photos', label: t.nav.photos, icon: <Camera className="w-5 h-5" /> },
    { id: 'testimonies', label: t.nav.testimonies, icon: <MessageSquareQuote className="w-5 h-5" /> },
    { id: 'membership', label: t.nav.membership, icon: <CreditCard className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 5 single-line nav links — Zone 3 1 primary action */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              if (isCoach) {
                setMode('coach');
              } else {
                setActiveTab('today');
              }
            }}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Zone 2: Clean single-line navigation links (shown when trainee view is active for an authenticated user) */}
          {authUser && effectiveMode === 'trainee' ? (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                      active
                        ? 'text-slate-900 border-blue-600 font-semibold'
                        : 'border-transparent hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="hidden md:block text-sm font-medium text-slate-500 whitespace-nowrap">
              {t.coachTag}
            </div>
          )}

          {/* Zone 3: 1 primary action (Coach return button ONLY when coach is previewing a trainee; Log Out when signed in) */}
          <div className="flex items-center shrink-0">
            {isCoach && effectiveMode === 'trainee' ? (
              <button
                type="button"
                onClick={() => setMode('coach')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t.roleSwitch.toCoach}
              </button>
            ) : authUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {t.auth.logoutBtn}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
        {authChecking ? (
          <div className="py-16 text-center text-sm font-medium text-slate-500">
            {t.auth.loadingBtn}
          </div>
        ) : !authUser ? (
          <AuthGate
            language={lang}
            onToggleLanguage={toggleLanguage}
            onAuthenticated={handleAuthenticated}
          />
        ) : isCoach && effectiveMode === 'coach' ? (
          <CoachPanel
            language={lang}
            videos={videos}
            programs={programs}
            trainees={trainees}
            activeTraineeId={profile.id}
            testimonies={testimonies}
            onAssignRoutine={handleAssignRoutine}
            onPreviewTrainee={(traineeId) => {
              setActiveTraineeId(traineeId);
              setMode('trainee');
              setActiveTab('today');
            }}
            onAddVideo={(v) => setVideos((prev) => [v, ...prev])}
            onUpdateProgram={(updated) =>
              setPrograms((prev) =>
                prev.map((p) => (p.id === updated.id ? updated : p))
              )
            }
            onAddProgram={(newProg) => setPrograms((prev) => [...prev, newProg])}
            onToggleLanguage={toggleLanguage}
          />
        ) : (
          <>
            {activeTab === 'today' && (
              <TodayView
                profile={profile}
                programs={programs}
                videos={videos}
                logs={logs}
                skippedSession={skippedSession}
                onSaveSession={(newLog) => setLogs((prev) => [...prev, newLog])}
                onPauseSession={(state) => setSkippedSession(state)}
                onDismissSkipped={() => setSkippedSession(null)}
                onOpenProfileModal={() => setShowOnboarding(true)}
                onToggleLanguage={toggleLanguage}
                onLogout={handleLogout}
              />
            )}

            {activeTab === 'followup' && (
              <FollowUpView
                logs={logs}
                language={lang}
                weightUnit={profile.weightUnit}
              />
            )}

            {activeTab === 'photos' && (
              <PhotosView
                photos={photos}
                language={lang}
                weightUnit={profile.weightUnit}
                onAddPhoto={(photo) => setPhotos((prev) => [...prev, photo])}
                onDeletePhoto={(id) =>
                  setPhotos((prev) => prev.filter((p) => p.id !== id))
                }
              />
            )}

            {activeTab === 'testimonies' && (
              <TestimoniesView
                profile={profile}
                photos={photos}
                testimonies={testimonies}
                language={lang}
                onAddTestimony={(item) => setTestimonies((prev) => [item, ...prev])}
                onTogglePermission={(id, grant) =>
                  setTestimonies((prev) =>
                    prev.map((item) =>
                      item.id === id
                        ? {
                            ...item,
                            adPermissionGranted: grant,
                            permissionRevokedAt: grant
                              ? undefined
                              : new Date().toISOString().slice(0, 10),
                          }
                        : item
                    )
                  )
                }
              />
            )}

            {activeTab === 'membership' && (
              <MembershipView
                membership={membership}
                programs={programs}
                language={lang}
                onUpdateMembership={(next) => setMembership(next)}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      {authUser && effectiveMode === 'trainee' && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-blue-600' : 'text-slate-500'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {showOnboarding && (
        <OnboardingModal
          profile={profile}
          programs={programs}
          onSave={(updated) => {
            updateActiveProfile(updated);
            setShowOnboarding(false);
          }}
          onClose={() => setShowOnboarding(false)}
        />
      )}
      <OfflineIndicator language={lang} />
    </div>
  );
}

export default App;
