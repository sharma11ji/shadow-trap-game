import React, { useState } from 'react';
import { Download, Play, RotateCw, Settings, ShoppingBag, User } from 'lucide-react';
import { SKIN_BY_ID, TITLE_BG_IMAGE } from '../game/constants';
import type { SaveData } from '../game/types';
import { WEAPON_BY_ID } from '../game/v3data';
import { AnimatedHeroShowcase, MinimalTitleLogoSvg } from './GameIcons';
import { UI } from './uiTokens';

interface TitleScreenProps {
  save: SaveData;
  onPlay: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  showInstallApp?: boolean;
  onInstallApp?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  onPlay,
  onContinue,
  onOpenSettings,
  onOpenProfile,
  onOpenShop,
  showInstallApp = false,
  onInstallApp,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hi = save.language === 'hi';
  const skin = SKIN_BY_ID[save.selectedSkin];
  const weapon = WEAPON_BY_ID[save.equippedWeapon];

  return (
    <main
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#09090F] text-[#F8FAFC] flex flex-col justify-between safe-area-inset"
      aria-label="SHADOW TRAP Main Menu"
    >
      {/* Atmospheric Dark Fantasy Backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_BG_IMAGE}
          alt="Moonlit dark fantasy shadow forest atmosphere"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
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

      {/* Clean Vignette Scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(12,12,22,0.34) 0%, rgba(9,9,15,0.78) 68%, rgba(7,7,12,0.96) 100%)',
        }}
      />

      {/* TOP BAR: Small logo (centered on sm+, left-aligned on narrow portrait to avoid overlap) + Profile & Shop icon buttons */}
      <header className="relative z-10 w-full flex items-center justify-between sm:justify-center pt-1 sm:pt-3 min-h-[52px]">
        <MinimalTitleLogoSvg className="w-[152px] sm:w-[216px] shrink-0" />

        <div className="sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2 flex items-center gap-2 sm:gap-2.5 shrink-0">
          {showInstallApp && onInstallApp && (
            <button
              type="button"
              data-testid="menu-install-app-btn"
              onClick={onInstallApp}
              aria-label={hi ? 'ऐप इंस्टॉल करें' : 'Install App'}
              title={hi ? 'ऐप इंस्टॉल करें' : 'Install App'}
              className={UI.btnIcon}
            >
              <Download className="w-5 h-5 text-[#A78BFA]" />
            </button>
          )}

          <button
            type="button"
            data-testid="open-profile-btn"
            onClick={onOpenProfile}
            aria-label={hi ? 'प्रोफ़ाइल' : 'Profile'}
            title={hi ? 'प्रोफ़ाइल' : 'Profile'}
            className={UI.btnIcon}
          >
            <User className="w-5 h-5 text-[#E2E8F0]" />
          </button>

          <button
            type="button"
            data-testid="open-shop-btn"
            onClick={onOpenShop}
            aria-label={hi ? 'शॉप' : 'Shop'}
            title={hi ? 'शॉप' : 'Shop'}
            className={UI.btnIcon}
          >
            <ShoppingBag className="w-5 h-5 text-[#38BDF8]" />
          </button>
        </div>
      </header>

      {/* CENTER STAGE: Animated Character */}
      <section className="relative z-10 flex-1 flex items-center justify-center min-h-0">
        <AnimatedHeroShowcase
          skin={skin}
          bladeColor={weapon.bladeColor}
          bladeGlow={weapon.bladeGlow}
          hiltColor={weapon.hiltColor}
        />
      </section>

      {/* BOTTOM ACTION BAR: PLAY · CONTINUE · SETTINGS */}
      <nav
        aria-label="Main Menu Actions"
        className="relative z-10 w-full max-w-lg mx-auto pb-2 sm:pb-6 grid grid-cols-3 gap-2 sm:gap-3.5"
      >
        <button
          type="button"
          data-testid="menu-play-btn"
          onClick={onPlay}
          className={`${UI.btnPrimary} w-full px-2 sm:px-6 text-[12px] sm:text-sm`}
        >
          <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0" />
          <span>{hi ? 'खेलें' : 'PLAY'}</span>
        </button>

        <button
          type="button"
          data-start="true"
          data-testid="menu-continue-btn"
          onClick={onContinue}
          className={`${UI.btnSecondary} w-full px-2 sm:px-6 text-[12px] sm:text-sm`}
        >
          <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#38BDF8] shrink-0" />
          <span>{hi ? 'जारी रखें' : 'CONTINUE'}</span>
        </button>

        <button
          type="button"
          data-testid="menu-settings-btn"
          onClick={onOpenSettings}
          className={`${UI.btnSecondary} w-full px-2 sm:px-6 text-[12px] sm:text-sm`}
        >
          <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#94A3B8] shrink-0" />
          <span>{hi ? 'सेटिंग्स' : 'SETTINGS'}</span>
        </button>
      </nav>
    </main>
  );
};
