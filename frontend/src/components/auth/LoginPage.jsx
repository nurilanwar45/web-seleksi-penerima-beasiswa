import { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  ClipboardCheck,
  KeyRound,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../ui/LoadingSpinner';
import OpeningScene3D from './OpeningScene3D';

export default function LoginPage() {
  const { login, user, loading: authLoading, sessionExpired } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showManualForm, setShowManualForm] = useState(false);
  const [loadingMode, setLoadingMode] = useState(null);

  useEffect(() => {
    if (sessionExpired || error) {
      setShowManualForm(true);
    }
  }, [sessionExpired, error]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--page-bg)]">
        <LoadingSpinner />
      </div>
    );
  }

  if (user) {
    const from = location.state?.from?.pathname || '/';
    return <Navigate to={from} replace />;
  }

  const executeLogin = async (targetEmail, targetPassword, mode) => {
    setError('');
    setLoadingMode(mode);
    try {
      await login(targetEmail, targetPassword);
    } catch (err) {
      const message = !err.response
        ? 'Tidak dapat terhubung ke server backend. Pastikan php artisan serve --port=8000 sedang berjalan.'
        : err.response?.data?.message ||
          'Login gagal. Periksa email dan kata sandi Anda.';
      setError(message);
    } finally {
      setLoadingMode(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }
    await executeLogin(email, password, 'form');
  };

  const handleQuickLogin = async (role) => {
    const credentials =
      role === 'admin'
        ? { email: 'admin@beasiswa.test', password: 'password' }
        : { email: 'penilai@beasiswa.test', password: 'password' };

    setEmail(credentials.email);
    setPassword(credentials.password);
    await executeLogin(credentials.email, credentials.password, role);
  };

  const isBusy = loadingMode !== null;

  return (
    <div className="min-h-screen bg-studio-stage relative overflow-hidden flex flex-col">
      {/* Sunlit Campus Atrium Window & Botanical Gobo Shadows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Subtle tactile plaster grain */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.045] mix-blend-multiply">
          <filter id="plasterGrain">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#plasterGrain)" />
        </svg>

        {/* Warm sunlit pool behind 3D stage & right side */}
        <div
          className="absolute -top-24 left-[18%] w-[680px] h-[540px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,248,232,0.75) 0%, rgba(223,188,115,0.14) 55%, transparent 78%)',
          }}
        />

        {/* Architectural window mullions + organic leaf shadows */}
        <svg
          className="absolute inset-0 w-full h-full animate-gobo-sway"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <filter id="goboSoft" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="6.5" />
            </filter>
            <filter id="goboDeep" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="11" />
            </filter>
          </defs>

          {/* Soft architectural window-frame shadow beams */}
          <g filter="url(#goboSoft)" fill="#182E40">
            {/* Upper-left diagonal pergola/window bars */}
            <polygon points="-120,60 440,-140 505,-85 -55,115" fillOpacity="0.11" />
            <polygon points="-120,185 520,-50 580,10 -60,245" fillOpacity="0.13" />
            <polygon points="-100,335 585,80 640,138 -45,393" fillOpacity="0.10" />
            <polygon points="-60,480 480,275 525,322 -15,527" fillOpacity="0.08" />

            {/* Cross transom shadow lines */}
            <polygon points="110,-60 155,-75 495,510 450,525" fillOpacity="0.09" />
            <polygon points="320,-90 355,-102 695,465 660,477" fillOpacity="0.07" />

            {/* Subtle lower-right architectural shadow edge */}
            <polygon points="940,940 1540,620 1600,760 1040,1040" fillOpacity="0.11" />
            <polygon points="1080,-80 1520,140 1475,215 1035,-5" fillOpacity="0.08" />
          </g>

          {/* Organic campus foliage / leaf silhouettes overlapping the light */}
          <g filter="url(#goboSoft)" fill="#182E40" fillOpacity="0.11">
            <ellipse cx="95" cy="175" rx="95" ry="22" transform="rotate(-24 95 175)" />
            <ellipse cx="185" cy="245" rx="115" ry="24" transform="rotate(-14 185 245)" />
            <ellipse cx="145" cy="335" rx="85" ry="18" transform="rotate(-32 145 335)" />
            <ellipse cx="320" cy="145" rx="90" ry="20" transform="rotate(-18 320 145)" />

            <ellipse cx="1325" cy="685" rx="110" ry="24" transform="rotate(-28 1325 685)" />
            <ellipse cx="1245" cy="765" rx="125" ry="25" transform="rotate(-16 1245 765)" />
            <ellipse cx="1370" cy="595" rx="88" ry="19" transform="rotate(-36 1370 595)" />
          </g>

          {/* Grounding emerald ambient tint under podium */}
          <g filter="url(#goboDeep)">
            <ellipse cx="430" cy="655" rx="310" ry="62" fill="#256C5E" fillOpacity="0.09" />
          </g>
        </svg>
      </div>

      {/* Top Navigation / Identity Bar */}
      <header className="relative z-20 flex items-center justify-between px-6 lg:px-14 pt-7 max-w-[1440px] w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[var(--sidebar-bg)] font-bold text-base shadow-xs">
            b.
          </div>
          <span className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
            beasiswa
          </span>
        </div>
      </header>

      {/* Main Split: 3D Stage on LEFT, Clean Login on RIGHT */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 items-center px-6 lg:px-14 pb-10 gap-6 lg:gap-10 max-w-[1440px] w-full mx-auto">
        {/* LEFT: Seamless Full-Bleed 3D Selection Stage */}
        <div className="lg:col-span-7 relative h-[320px] sm:h-[420px] lg:h-[600px]">
          <OpeningScene3D />
        </div>

        {/* RIGHT: Grounded Layered Login Card */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="relative w-full max-w-md animate-enter">
            {/* Subtle architectural offset backing plate */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-2xl bg-[var(--sidebar-bg)]/[0.08] border border-[var(--sidebar-bg)]/10"
            />

            <div className="relative bg-white rounded-2xl border border-[var(--border)] border-t-4 border-t-[var(--primary)] shadow-[0_18px_40px_rgba(24,46,64,0.08)] p-7 sm:p-9">
              {/* Editorial Kelompok 1 Eyebrow */}
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-6 h-0.5 bg-[var(--accent)]" />
                <span className="text-xs font-bold uppercase tracking-widest text-[var(--primary)]">
                  Kelompok 1 &middot; Metode SAW
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-snug mb-6">
                Ruang Seleksi Beasiswa
              </h1>

              {sessionExpired && !error && (
                <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                  Sesi berakhir. Silakan masuk kembali.
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Quick Role Entry Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleQuickLogin('admin')}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--sidebar-bg)] text-white text-sm font-semibold hover:bg-[#213d54] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)] flex-shrink-0" />
                  <span>
                    {loadingMode === 'admin' ? 'Masuk...' : 'Masuk Admin'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleQuickLogin('assessor')}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border border-[var(--border)] text-[var(--text-primary)] text-sm font-semibold hover:border-[var(--primary)] hover:text-[var(--primary)] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <ClipboardCheck className="w-4 h-4 text-[var(--primary)] flex-shrink-0" />
                  <span>
                    {loadingMode === 'assessor' ? 'Masuk...' : 'Masuk Penilai'}
                  </span>
                </button>
              </div>

              {/* Expandable Email & Password Form */}
              <div className="pt-4 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowManualForm((prev) => !prev)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#52697B] hover:text-[var(--primary)] transition-colors py-1"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Masuk dengan Email &amp; Kata Sandi
                  </span>
                  {showManualForm ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {showManualForm && (
                  <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 animate-enter">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                      >
                        Email
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-white
                          focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
                        placeholder="email@beasiswa.test"
                        autoComplete="email"
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                      >
                        Kata Sandi
                      </label>
                      <input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-[var(--border)] rounded-lg bg-white
                          focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
                        placeholder="••••••••"
                        autoComplete="current-password"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isBusy}
                      className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[var(--primary)] rounded-lg
                        hover:opacity-95 transition-opacity disabled:opacity-50"
                    >
                      {loadingMode === 'form' ? 'Memproses...' : 'Masuk'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
