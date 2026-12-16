import React, { useState } from 'react';
import { AlertCircle, Globe, Loader2, ShieldCheck, WifiOff } from 'lucide-react';
import { SKIN_BY_ID, TITLE_BG_IMAGE } from '../game/constants';
import type { Language, SaveData } from '../game/types';
import { WEAPON_BY_ID } from '../game/v3data';
import { AnimatedHeroShowcase, MinimalTitleLogoSvg } from './GameIcons';
import { UI } from './uiTokens';

interface LoginScreenProps {
  save: SaveData;
  isOnline: boolean;
  busy: boolean;
  error: string | null;
  onSignInWithGoogle: () => Promise<void>;
  onChangeLanguage: (language: Language) => void;
}

/**
 * Minimal, premium first-time login screen for SHADOW TRAP.
 * Uses real Firebase Authentication (Google Sign-In) with persistent sessions;
 * returning signed-in players skip this screen automatically.
 */
export const LoginScreen: React.FC<LoginScreenProps> = ({
  save,
  isOnline,
  busy,
  error,
  onSignInWithGoogle,
  onChangeLanguage,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hi = save.language === 'hi';
  const skin = SKIN_BY_ID[save.selectedSkin];
  const weapon = WEAPON_BY_ID[save.equippedWeapon];

  return (
    <main
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#09090F] text-[#F8FAFC] flex flex-col justify-between safe-area-inset"
      aria-label={hi ? 'SHADOW TRAP साइन इन' : 'SHADOW TRAP Sign In'}
      data-testid="login-screen"
    >
      {/* Atmospheric Dark Fantasy Backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_BG_IMAGE}
          alt="Moonlit dark fantasy shadow forest"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, #1C1A32 0%, #0E0F1A 52%, #09090F 100%)',
          }}
        />
      )}

      {/* Vignette Scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(12,12,22,0.38) 0%, rgba(9,9,15,0.82) 66%, rgba(7,7,12,0.97) 100%)',
        }}
      />

      {/* Top Bar: Language Toggle */}
      <header className="relative z-10 w-full flex items-center justify-end min-h-[40px]">
        <button
          type="button"
          data-testid="login-language-toggle"
          onClick={() => onChangeLanguage(hi ? 'en' : 'hi')}
          aria-label={hi ? 'Switch to English' : 'हिंदी में बदलें'}
          className="h-9 px-3 rounded-xl bg-[#141522]/85 hover:bg-[#1F2134] border border-white/[0.09] text-xs font-medium text-[#CBD5E1] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>{hi ? 'English' : 'हिंदी'}</span>
        </button>
      </header>

      {/* Main Content: Responsive Two-Column on Landscape Mobile / Centered Stack on Tall Viewports */}
      <section className="relative z-10 flex-1 min-h-0 w-full max-w-4xl mx-auto flex flex-col landscape:flex-row md:flex-row items-center justify-center gap-4 sm:gap-8 lg:gap-12 px-2 sm:px-6">
        {/* Visual Character Showcase */}
        <div className="flex items-center justify-center shrink-0 scale-[0.72] sm:scale-90 lg:scale-100 -my-6 sm:my-0">
          <AnimatedHeroShowcase
            skin={skin}
            bladeColor={weapon.bladeColor}
            bladeGlow={weapon.bladeGlow}
            hiltColor={weapon.hiltColor}
          />
        </div>

        {/* Auth Card */}
        <div className="w-full max-w-sm rounded-2xl bg-[#12131F]/92 border border-white/[0.09] shadow-[0_24px_64px_rgba(0,0,0,0.72)] p-5 sm:p-7 flex flex-col gap-4 backdrop-blur-md">
          <div className="flex flex-col items-center text-center gap-2">
            <MinimalTitleLogoSvg className="w-[186px] sm:w-[220px]" />
            <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
              {hi
                ? '5 रहस्यमय दुनियाओं और 50 खतरनाक लेवल में अपनी ही छाया से आगे निकलें।'
                : 'Outrun your own deadly shadow across 5 worlds and 50 treacherous levels.'}
            </p>
          </div>

          {!isOnline && (
            <div
              role="status"
              data-testid="login-offline-notice"
              className="p-3 rounded-xl bg-amber-500/12 border border-amber-400/30 flex items-start gap-2.5 text-xs text-amber-200 leading-snug"
            >
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                {hi
                  ? 'साइन इन करने के लिए इंटरनेट कनेक्शन आवश्यक है।'
                  : 'An active internet connection is required to sign in.'}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              data-testid="login-error-banner"
              className="p-3 rounded-xl bg-rose-500/12 border border-rose-400/35 flex items-start gap-2.5 text-xs text-rose-200 leading-snug"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busy || !isOnline}
            data-testid="login-google-btn"
            onClick={() => void onSignInWithGoogle()}
            className={`${UI.btnPrimary} w-full h-12 text-sm disabled:opacity-55 disabled:cursor-not-allowed`}
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{hi ? 'साइन इन हो रहा है...' : 'Signing in...'}</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.73 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.11 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.15-1.48z"
                  />
                </svg>
                <span>{hi ? 'Google से जारी रखें' : 'Continue with Google'}</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#94A3B8] text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span>
              {hi
                ? 'Firebase द्वारा सुरक्षित · आपकी प्रगति स्वतः सहेजी जाती है'
                : 'Secured by Firebase · Progress synced automatically'}
            </span>
          </div>
        </div>
      </section>

      {/* Bottom spacer for vertical balance */}
      <div className="relative z-10 h-2 shrink-0" aria-hidden="true" />
    </main>
  );
};
