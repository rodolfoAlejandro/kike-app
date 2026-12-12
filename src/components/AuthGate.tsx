import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, UserPlus, LogIn, ShieldCheck } from 'lucide-react';
import { Language } from '../types';
import { getT } from '../i18n';
import { COACH_AVATAR_URL } from '../data/seedData';
import {
  AuthUserRecord,
  COACH_EMAIL,
  claimCoachAccess,
  extractPocketBaseError,
  getCoachAuthStatus,
  isExternalPocketBase,
  loginAsCoach,
  loginWithPocketBase,
  loginWithPocketBaseOAuth,
  registerWithPocketBase,
} from '../lib/pocketbase';

interface AuthGateProps {
  language: Language;
  onToggleLanguage: () => void;
  onAuthenticated: (user: AuthUserRecord, isNewAccount: boolean) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  language,
  onToggleLanguage,
  onAuthenticated,
}) => {
  const t = getT(language);
  const [mode, setMode] = useState<'register' | 'login' | 'coach'>('register');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [coachEmail, setCoachEmail] = useState(COACH_EMAIL);
  const [coachNeedsSetup, setCoachNeedsSetup] = useState(false);
  const [coachEnvConfigured, setCoachEnvConfigured] = useState(false);
  const [coachStatusLoading, setCoachStatusLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'coach') return;
    let active = true;
    setCoachStatusLoading(true);
    getCoachAuthStatus()
      .then((status) => {
        if (active) {
          setCoachNeedsSetup(status.needsSetup);
          setCoachEnvConfigured(status.envConfigured);
        }
      })
      .finally(() => {
        if (active) setCoachStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode]);

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setOauthNotice(null);
    setLoading(true);
    try {
      if (mode === 'coach') {
        const user = coachNeedsSetup
          ? await claimCoachAccess(password, passwordConfirm)
          : await loginAsCoach(password, coachEmail);
        onAuthenticated(user, false);
      } else if (mode === 'register') {
        const user = await registerWithPocketBase({
          username,
          email: email.trim() || undefined,
          name,
          password,
          passwordConfirm,
        });
        onAuthenticated(user, true);
      } else {
        const user = await loginWithPocketBase(username, password);
        onAuthenticated(user, false);
      }
    } catch (err) {
      setErrorMsg(extractPocketBaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setErrorMsg(null);
    setOauthNotice(null);
    setLoading(true);
    try {
      const user = await loginWithPocketBaseOAuth(provider);
      onAuthenticated(user, false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.startsWith('OAUTH_PROVIDER_UNCONFIGURED:')) {
        const providerLabel = provider === 'google' ? 'Google' : 'Apple';
        setOauthNotice(
          language === 'es'
            ? `${providerLabel} OAuth2 requiere conectar tu servidor PocketBase (${
                isExternalPocketBase ? 'habilita el proveedor en PocketBase Admin -> Settings -> Auth providers' : 'configura VITE_POCKETBASE_URL con Google/Apple habilitados en PocketBase Admin'
              }). Puedes crear tu cuenta con usuario y contraseña arriba ahora mismo.`
            : `${providerLabel} OAuth2 requires your PocketBase server (${
                isExternalPocketBase ? 'enable the provider under PocketBase Admin -> Settings -> Auth providers' : 'set VITE_POCKETBASE_URL with Google/Apple enabled in PocketBase Admin'
              }). You can create your account with username and password above right now.`
        );
      } else {
        setErrorMsg(extractPocketBaseError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-8">
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand / Coach Context Column */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-blue-300">
                {t.coachTag}
              </span>
              <div className="flex items-center p-0.5 bg-white/10 rounded-lg">
                {(['en', 'es'] as const).map((langOpt) => (
                  <button
                    key={langOpt}
                    type="button"
                    onClick={() => {
                      if (language !== langOpt) onToggleLanguage();
                    }}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-semibold uppercase transition-colors ${
                      language === langOpt
                        ? 'bg-white text-slate-900'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {langOpt}
                  </button>
                ))}
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t.auth.heroTitle}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {t.auth.heroSubtitle}
            </p>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center gap-3.5">
            <img
              src={COACH_AVATAR_URL}
              alt="Enrique Castillo"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-white/20 shrink-0"
            />
            <div>
              <p className="text-sm font-bold text-white">Enrique Castillo</p>
              <p className="text-xs text-slate-300">{t.auth.coachRole}</p>
            </div>
          </div>
        </div>

        {/* Right Auth Form Column */}
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
          {mode === 'coach' ? (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setPassword('');
                  setPasswordConfirm('');
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.auth.backToTraineeAuth}</span>
              </button>

              <div className="space-y-1">
                <div className="flex items-center gap-2 text-slate-900">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  <h2 className="text-xl font-bold tracking-tight">
                    {coachNeedsSetup ? t.auth.coachSetupTitle : t.auth.coachLoginTitle}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {coachNeedsSetup ? t.auth.coachSetupSubtitle : t.auth.coachLoginSubtitle}
                </p>
              </div>

              {coachStatusLoading ? (
                <div className="py-8 text-center text-sm font-medium text-slate-500">
                  {t.auth.loadingBtn}
                </div>
              ) : (
                <form onSubmit={handlePasswordAuth} className="space-y-4">
                  {!coachNeedsSetup && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {t.auth.usernameOrEmailLabel}
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="username"
                        value={coachEmail}
                        onChange={(e) => setCoachEmail(e.target.value)}
                        placeholder={COACH_EMAIL}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.auth.coachPasswordLabel}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={coachNeedsSetup ? 8 : 1}
                      autoComplete={coachNeedsSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  {coachNeedsSetup && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {t.auth.confirmPasswordLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}

                  {coachEnvConfigured && !coachNeedsSetup && (
                    <p className="text-xs text-slate-500">
                      {language === 'es'
                        ? 'Usa la contraseña configurada en COACH_PASSCODE (Settings -> Secrets).'
                        : 'Use the password configured in COACH_PASSCODE (Settings -> Secrets).'}
                    </p>
                  )}

                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {loading
                        ? t.auth.loadingBtn
                        : coachNeedsSetup
                        ? t.auth.coachClaimSubmit
                        : t.auth.coachLoginSubmit}
                    </span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              {/* Segmented Register / Login Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                    setOauthNotice(null);
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.auth.createAccountTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                    setOauthNotice(null);
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.auth.signInTab}</span>
                </button>
              </div>

              <form onSubmit={handlePasswordAuth} className="space-y-4">
                {mode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {t.auth.fullNameLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Sofia Mendoza"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {t.auth.emailOptionalLabel}
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="sofia@example.com"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {mode === 'register'
                      ? t.auth.usernameLabel
                      : t.auth.usernameOrEmailLabel}
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={mode === 'register' ? 'sofia_fit' : 'sofia_fit'}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className={mode === 'register' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5' : ''}>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.auth.passwordLabel}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={mode === 'register' ? 8 : 1}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {t.auth.confirmPasswordLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {loading
                      ? t.auth.loadingBtn
                      : mode === 'register'
                      ? t.auth.registerSubmitBtn
                      : t.auth.loginSubmitBtn}
                  </span>
                </button>
              </form>

              {/* Divider */}
              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-slate-200" />
                <span className="bg-white px-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                  {t.auth.orContinueWith}
                </span>
              </div>

              {/* Google & Apple OAuth2 Providers (PocketBase) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleOAuth('google')}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 flex items-center justify-center gap-2.5 transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{t.auth.googleBtn}</span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleOAuth('apple')}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2.5 transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                  </svg>
                  <span>{t.auth.appleBtn}</span>
                </button>
              </div>

              {oauthNotice && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs leading-relaxed text-amber-900">
                  {oauthNotice}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode('coach');
                    setPassword('');
                    setPasswordConfirm('');
                    setErrorMsg(null);
                    setOauthNotice(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t.auth.coachPortalLink}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
