import React from 'react';
import type { SkinDef } from '../game/types';

export function HeartIcon({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
      <path
        d="M12 21.2C11.5 21.2 3.2 15.6 3.2 8.9C3.2 5.7 5.6 3.4 8.5 3.4C10.2 3.4 11.4 4.3 12 5.5C12.6 4.3 13.8 3.4 15.5 3.4C18.4 3.4 20.8 5.7 20.8 8.9C20.8 15.6 12.5 21.2 12 21.2Z"
        fill={full ? '#E11D48' : '#131C24'}
        stroke="#070B10"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {full ? (
        <path
          d="M7.6 6.4C6.5 6.8 5.8 7.8 5.8 9"
          stroke="#FDA4AF"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          d="M9 10L12 13L15 9.5"
          stroke="#334155"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </svg>
  );
}

export function KeyIcon({ collected }: { collected: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <circle
        cx="7.5"
        cy="12"
        r="4.5"
        fill={collected ? '#FACC15' : '#131C24'}
        stroke="#070B10"
        strokeWidth="2"
      />
      <circle cx="7.5" cy="12" r="1.6" fill="#070B10" />
      <path
        d="M12 12H21M17.5 12V16M20.5 12V15"
        stroke={collected ? '#FACC15' : '#475569'}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CoinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#F59E0B" stroke="#070B10" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="6" fill="#FBBF24" />
      <path d="M9.5 8.5C10.5 7.7 12.2 7.6 13.5 8.2" stroke="#FEF3C7" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function GemIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <polygon
        points="12,2.5 20,9.5 12,21.5 4,9.5"
        fill="#38BDF8"
        stroke="#070B10"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <polygon points="12,5 16.5,9.5 12,13 7.5,9.5" fill="#E0F2FE" />
    </svg>
  );
}

export function StarIcon({ filled, className = 'w-4 h-4' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M12 2.6L14.9 8.5L21.4 9.4L16.7 14L17.8 20.5L12 17.4L6.2 20.5L7.3 14L2.6 9.4L9.1 8.5L12 2.6Z"
        fill={filled ? '#FACC15' : '#13202B'}
        stroke={filled ? '#070B10' : '#334E60'}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShadowEyeIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        d="M2.5 12C5 7.5 8.2 5.5 12 5.5C15.8 5.5 19 7.5 21.5 12C19 16.5 15.8 18.5 12 18.5C8.2 18.5 5 16.5 2.5 12Z"
        fill={active ? '#190814' : '#111A22'}
        stroke={active ? '#FB7185' : '#64748B'}
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="3.4" fill={active ? '#F43F5E' : '#475569'} />
      {active && <circle cx="13" cy="11" r="1.1" fill="#FFFFFF" />}
    </svg>
  );
}

export function SkinPortrait({ skin, size = 76 }: { skin: SkinDef; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className="shrink-0">
      <defs>
        <radialGradient id={`glow-${skin.id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={skin.lanternColor} stopOpacity="0.32" />
          <stop offset="100%" stopColor={skin.lanternColor} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="44" cy="42" r="34" fill={`url(#glow-${skin.id})`} />
      {/* Flowing scarf */}
      <path
        d="M36 40 C24 41 18 45 11 49"
        stroke="#070B10"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M36 40 C24 41 18 45 11 49"
        stroke={skin.scarfColor}
        strokeWidth="4.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Boots */}
      <path d="M34 58 L31 70 M45 58 L48 70" stroke="#070B10" strokeWidth="6" strokeLinecap="round" />
      {/* Cloak torso */}
      <path
        d="M25 60 L29 36 L50 36 L54 60 Q40 65 25 60 Z"
        fill={skin.cloakColor}
        stroke="#070B10"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M27 58 L31 38 L39 38 L36 59 Z" fill={skin.cloakShade} />
      {/* Hood */}
      <path
        d="M27 38 Q24 14 41 13 Q56 16 53 38 Z"
        fill={skin.cloakColor}
        stroke="#070B10"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Shadow face & eyes */}
      <ellipse
        cx="44"
        cy="29"
        rx="7"
        ry="8"
        fill={skin.crestStyle === 'mask' ? '#EDE9FE' : '#0A1016'}
      />
      <circle
        cx="46.5"
        cy="28.5"
        r="2.5"
        fill={skin.crestStyle === 'mask' ? '#7E22CE' : skin.eyeGlow}
      />
      {/* Distinct Character Crest */}
      {skin.crestStyle === 'ronin_hat' && (
        <path
          d="M14 22 L40 6 L66 22 Q40 27 14 22 Z"
          fill="#B45309"
          stroke="#070B10"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}
      {skin.crestStyle === 'horned_helm' && (
        <path
          d="M32 16 L22 5 M48 16 L58 5"
          stroke="#5EEAD4"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      )}
      {skin.crestStyle === 'halo_crown' && (
        <ellipse
          cx="40"
          cy="8"
          rx="14"
          ry="4.2"
          fill="none"
          stroke="#FDE047"
          strokeWidth="2.8"
        />
      )}
      {/* Held lantern */}
      <rect
        x="53"
        y="38"
        width="10"
        height="14"
        rx="2.5"
        fill={skin.lanternColor}
        stroke="#070B10"
        strokeWidth="2.4"
      />
      <rect x="56.5" y="42" width="3" height="6" rx="1" fill="#FFFFFF" />
    </svg>
  );
}

export function TitleCrestSvg({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex flex-col items-start">
      <svg
        viewBox="0 0 430 132"
        className="w-[300px] sm:w-[390px] md:w-[430px] h-auto overflow-visible"
        role="img"
        aria-label="SHADOW TRAP"
      >
        <defs>
          <linearGradient id="st-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="52%" stopColor="#F4B942" />
            <stop offset="100%" stopColor="#B4691E" />
          </linearGradient>
          <linearGradient id="st-silver" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <filter id="st-drop" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#03070B" floodOpacity="0.92" />
          </filter>
        </defs>

        {/* Carved emblem crest & lantern key motif above title */}
        <g transform="translate(0, 6)" filter="url(#st-drop)">
          <path d="M0 16 H56 L66 8 L76 16 H172" stroke="#F4B942" strokeWidth="1.6" strokeOpacity="0.65" fill="none" />
          <polygon points="66,2 72,12 66,22 60,12" fill="#E11D48" stroke="#070B10" strokeWidth="1.5" />
          <circle cx="66" cy="12" r="2.2" fill="#FEF3C7" />
        </g>

        {/* SHADOW */}
        <text
          x="0"
          y="74"
          className="font-display"
          fontSize="56"
          fontWeight="800"
          letterSpacing="5"
          fill="url(#st-silver)"
          stroke="#05090E"
          strokeWidth="6"
          paintOrder="stroke fill"
          filter="url(#st-drop)"
        >
          SHADOW
        </text>

        {/* TRAP */}
        <text
          x="2"
          y="122"
          className="font-display"
          fontSize="52"
          fontWeight="800"
          letterSpacing="11"
          fill="url(#st-gold)"
          stroke="#05090E"
          strokeWidth="6"
          paintOrder="stroke fill"
          filter="url(#st-drop)"
        >
          TRAP
        </text>
      </svg>
      <p className="mt-1.5 text-sm sm:text-[15px] text-[#B8C7D1] tracking-wide max-w-sm leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
