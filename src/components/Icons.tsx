import type { ClassId, EquipmentSlot, SkillId } from '../game/types';

/* ============================================================================
   DUNGEON ASCENSION — AUTHORIAL ILLUSTRATED DARK-FANTASY ICON LIBRARY
   Consistent forged-gold, dark-iron, warm leather & Núcleo arcane-violet art
   ============================================================================ */

export function DungeonTitleCrest() {
  return (
    <svg
      viewBox="0 0 476 168"
      className="w-full max-w-[454px] h-auto select-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.88)]"
      role="img"
      aria-label="Dungeon Ascension"
    >
      <defs>
        <linearGradient id="da-title-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff3c8" />
          <stop offset="32%" stopColor="#eab95a" />
          <stop offset="68%" stopColor="#bd852b" />
          <stop offset="100%" stopColor="#774d14" />
        </linearGradient>
        <linearGradient id="da-title-gold-sub" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef2cd" />
          <stop offset="50%" stopColor="#d9a545" />
          <stop offset="100%" stopColor="#85581b" />
        </linearGradient>
        <linearGradient id="da-title-crystal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="45%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
        <linearGradient id="da-title-bar" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8f6522" stopOpacity="0" />
          <stop offset="22%" stopColor="#d4a64a" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#f7de9c" />
          <stop offset="78%" stopColor="#d4a64a" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#8f6522" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Top Arcane Crystal Crown & Forged Gold Wings */}
      <g transform="translate(238, 30)">
        <path
          d="M-84 6 L-36 0 L-22 -12 L-14 0 M84 6 L36 0 L22 -12 L14 0"
          fill="none"
          stroke="url(#da-title-gold)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon points="-42,2 -32,-5 -22,2 -32,6" fill="#c99a45" stroke="#160f1d" strokeWidth="1.2" />
        <polygon points="42,2 32,-5 22,2 32,6" fill="#c99a45" stroke="#160f1d" strokeWidth="1.2" />
        <polygon
          points="0,-24 12,-4 0,14 -12,-4"
          fill="url(#da-title-crystal)"
          stroke="#f7de9c"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <polygon points="0,-24 5,-4 0,14 -5,-4" fill="#f5d0fe" fillOpacity="0.32" />
      </g>

      {/* DUNGEON Display Wordmark */}
      <text
        x="238"
        y="90"
        textAnchor="middle"
        fill="url(#da-title-gold)"
        stroke="#0b0810"
        strokeWidth="6"
        paintOrder="stroke fill"
        style={{
          fontFamily: "'Cinzel', Georgia, serif",
          fontSize: '46px',
          fontWeight: 800,
          letterSpacing: '0.13em',
        }}
      >
        DUNGEON
      </text>

      {/* ASCENSION Display Wordmark */}
      <text
        x="238"
        y="134"
        textAnchor="middle"
        fill="url(#da-title-gold-sub)"
        stroke="#0b0810"
        strokeWidth="5.5"
        paintOrder="stroke fill"
        style={{
          fontFamily: "'Cinzel', Georgia, serif",
          fontSize: '36px',
          fontWeight: 800,
          letterSpacing: '0.16em',
        }}
      >
        ASCENSION
      </text>

      {/* Ornate Bottom Gold Hairline + Arcane Crystal Diamond */}
      <g transform="translate(238, 152)">
        <rect x="-176" y="-1" width="352" height="2" fill="url(#da-title-bar)" />
        <polygon points="-132,0 -126,-4 -120,0 -126,4" fill="#e5bd6c" stroke="#120c18" strokeWidth="1" />
        <polygon points="132,0 126,-4 120,0 126,4" fill="#e5bd6c" stroke="#120c18" strokeWidth="1" />
        <polygon
          points="0,-9 9,0 0,9 -9,0"
          fill="url(#da-title-crystal)"
          stroke="#f7de9c"
          strokeWidth="1.4"
        />
      </g>
    </svg>
  );
}

/* ============================================================================
   12 CORE ILLUSTRATED UI KIT ICONS (Matching Reference Kit Art Direction)
   ============================================================================ */

export function InventoryIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-pack-leather" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d4934f" />
          <stop offset="55%" stopColor="#9c5e27" />
          <stop offset="100%" stopColor="#5e3413" />
        </linearGradient>
        <linearGradient id="da-pack-flap" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e8ad66" />
          <stop offset="100%" stopColor="#8a4f1f" />
        </linearGradient>
      </defs>
      {/* Top leather handle */}
      <path d="M12.5 8.5V6.5C12.5 5 13.8 4 16 4C18.2 4 19.5 5 19.5 6.5V8.5" stroke="#e4b767" strokeWidth="2.2" strokeLinecap="round" />
      {/* Side pouches */}
      <rect x="4.5" y="15.5" width="4" height="8.5" rx="1.5" fill="#7c461a" stroke="#150d16" strokeWidth="1.3" />
      <rect x="23.5" y="15.5" width="4" height="8.5" rx="1.5" fill="#7c461a" stroke="#150d16" strokeWidth="1.3" />
      {/* Main body */}
      <path
        d="M7.5 11.5C7.5 9.2 9.5 7.5 12 7.5H20C22.5 7.5 24.5 9.2 24.5 11.5V24.5C24.5 26 23.2 27 21.5 27H10.5C8.8 27 7.5 26 7.5 24.5V11.5Z"
        fill="url(#da-pack-leather)"
        stroke="#150d16"
        strokeWidth="1.5"
      />
      {/* Front pocket */}
      <rect x="10.2" y="19" width="11.6" height="6.2" rx="1.5" fill="#7a451a" stroke="#150d16" strokeWidth="1.2" />
      {/* Top saddle flap */}
      <path
        d="M7.5 11.5C7.5 9.3 9.4 7.8 11.8 7.8H20.2C22.6 7.8 24.5 9.3 24.5 11.5V14.8C24.5 16.5 22.8 17.8 20.6 17.8H11.4C9.2 17.8 7.5 16.5 7.5 14.8V11.5Z"
        fill="url(#da-pack-flap)"
        stroke="#150d16"
        strokeWidth="1.4"
      />
      {/* Twin leather straps & gold buckles */}
      <rect x="10.6" y="14.5" width="2.6" height="9.2" fill="#4f2a0e" stroke="#150d16" strokeWidth="0.9" />
      <rect x="18.8" y="14.5" width="2.6" height="9.2" fill="#4f2a0e" stroke="#150d16" strokeWidth="0.9" />
      <rect x="10.2" y="16.5" width="3.4" height="3.2" rx="0.5" fill="#f5d37d" stroke="#150d16" strokeWidth="1" />
      <rect x="18.4" y="16.5" width="3.4" height="3.2" rx="0.5" fill="#f5d37d" stroke="#150d16" strokeWidth="1" />
    </svg>
  );
}

export function SkillsIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-bolt-arcane" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#fdf4ff" />
          <stop offset="35%" stopColor="#d88bff" />
          <stop offset="72%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#581c87" />
        </linearGradient>
      </defs>
      <path
        d="M18.6 3.5L7.8 17.2H15.2L12.6 28.5L24.4 14H16.8L18.6 3.5Z"
        fill="url(#da-bolt-arcane)"
        stroke="#150b21"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M17.2 7.5L11.2 15.6H16.8L15 23.2"
        stroke="#ffffff"
        strokeOpacity="0.65"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProfileIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-helm-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fae0a0" />
          <stop offset="48%" stopColor="#c99542" />
          <stop offset="100%" stopColor="#6e4b1c" />
        </linearGradient>
      </defs>
      {/* Plume / Crest ridge */}
      <path d="M16 4L18.5 7.5H13.5L16 4Z" fill="#f7de9c" stroke="#150d16" strokeWidth="1.2" />
      {/* Greathelm body */}
      <path
        d="M16 6C10.5 6 7 10 7 15.8V23.4L12.2 27.2L16 25.5L19.8 27.2L25 23.4V15.8C25 10 21.5 6 16 6Z"
        fill="url(#da-helm-gold)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Helmet center ridge highlight */}
      <path d="M16 6.8V24.5" stroke="#fff2c9" strokeOpacity="0.45" strokeWidth="1.2" />
      {/* Dark T-Visor */}
      <path
        d="M10.2 14.5H21.8V17.3H17.4V23.8H14.6V17.3H10.2V14.5Z"
        fill="#140d1b"
        stroke="#4f3312"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Cheekplate bolts */}
      <circle cx="10.2" cy="21" r="0.9" fill="#4f3312" />
      <circle cx="21.8" cy="21" r="0.9" fill="#4f3312" />
    </svg>
  );
}

export function AttributesIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-attr-shield" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f5d484" />
          <stop offset="55%" stopColor="#b88430" />
          <stop offset="100%" stopColor="#6b4816" />
        </linearGradient>
        <linearGradient id="da-attr-core" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#461b78" />
          <stop offset="100%" stopColor="#1b0b30" />
        </linearGradient>
      </defs>
      <path
        d="M16 4L25.5 7.8V15.5C25.5 21.5 21.4 25.8 16 28C10.6 25.8 6.5 21.5 6.5 15.5V7.8L16 4Z"
        fill="url(#da-attr-shield)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M16 7.2L22.5 9.8V15.4C22.5 19.7 19.6 22.8 16 24.5C12.4 22.8 9.5 19.7 9.5 15.4V9.8L16 7.2Z"
        fill="url(#da-attr-core)"
        stroke="#150d16"
        strokeWidth="1"
      />
      <polygon points="16,10.2 19.5,15.5 16,20.8 12.5,15.5" fill="#d88bff" stroke="#f7de9c" strokeWidth="1" />
    </svg>
  );
}

export function AudioIcon({ muted = false, className = 'w-6 h-6' }: { muted?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-audio-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fae2a2" />
          <stop offset="55%" stopColor="#c9933c" />
          <stop offset="100%" stopColor="#734d17" />
        </linearGradient>
      </defs>
      {/* Speaker body */}
      <path
        d="M5.5 12.2H10.5L17.2 6.8V25.2L10.5 19.8H5.5V12.2Z"
        fill="url(#da-audio-gold)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10.5 12.6V19.4" stroke="#613f12" strokeWidth="1.2" />
      {muted ? (
        <g stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round">
          <path d="M21 12L27.5 18.5" />
          <path d="M27.5 12L21 18.5" />
        </g>
      ) : (
        <g stroke="#d88bff" strokeWidth="2.1" strokeLinecap="round">
          <path d="M20.8 12C22.4 13.8 22.4 18.2 20.8 20" />
          <path d="M24.2 8.8C27.2 12.2 27.2 19.8 24.2 23.2" stroke="#b56bff" />
        </g>
      )}
    </svg>
  );
}

export function SettingsIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-cog-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fce4a6" />
          <stop offset="52%" stopColor="#ca943c" />
          <stop offset="100%" stopColor="#704a15" />
        </linearGradient>
      </defs>
      <path
        d="M13.6 4.5H18.4L19.2 7.8C20.2 8.1 21.1 8.6 21.9 9.2L25 7.8L27.4 11.9L24.8 14.1C24.9 14.7 25 15.3 25 16C25 16.7 24.9 17.3 24.8 17.9L27.4 20.1L25 24.2L21.9 22.8C21.1 23.4 20.2 23.9 19.2 24.2L18.4 27.5H13.6L12.8 24.2C11.8 23.9 10.9 23.4 10.1 22.8L7 24.2L4.6 20.1L7.2 17.9C7.1 17.3 7 16.7 7 16C7 15.3 7.1 14.7 7.2 14.1L4.6 11.9L7 7.8L10.1 9.2C10.9 8.6 11.8 8.1 12.8 7.8L13.6 4.5Z"
        fill="url(#da-cog-gold)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="5" fill="#171222" stroke="#150d16" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="2.2" fill="#e5b858" />
    </svg>
  );
}

export function PauseIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-pause-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fce4a6" />
          <stop offset="52%" stopColor="#c9933c" />
          <stop offset="100%" stopColor="#754e16" />
        </linearGradient>
      </defs>
      <rect x="8" y="6" width="5.8" height="20" rx="1" fill="url(#da-pause-gold)" stroke="#150d16" strokeWidth="1.5" />
      <rect x="18.2" y="6" width="5.8" height="20" rx="1" fill="url(#da-pause-gold)" stroke="#150d16" strokeWidth="1.5" />
      <line x1="10" y1="8.2" x2="10" y2="23.8" stroke="#fff4cf" strokeOpacity="0.45" strokeWidth="1" />
      <line x1="20.2" y1="8.2" x2="20.2" y2="23.8" stroke="#fff4cf" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

export function PlayIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-play-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff0bd" />
          <stop offset="55%" stopColor="#d49e3f" />
          <stop offset="100%" stopColor="#7c5317" />
        </linearGradient>
      </defs>
      <polygon
        points="9.5,6.2 25.5,16 9.5,25.8"
        fill="url(#da-play-gold)"
        stroke="#150d16"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RedeemIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-gift-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fae09e" />
          <stop offset="58%" stopColor="#c78e34" />
          <stop offset="100%" stopColor="#774d15" />
        </linearGradient>
        <linearGradient id="da-gift-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0abfc" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6b21a8" />
        </linearGradient>
      </defs>
      {/* Box base */}
      <rect x="6.5" y="13.5" width="19" height="13" rx="1.2" fill="url(#da-gift-gold)" stroke="#150d16" strokeWidth="1.5" />
      {/* Box lid */}
      <rect x="5" y="9.5" width="22" height="4.8" rx="1" fill="url(#da-gift-gold)" stroke="#150d16" strokeWidth="1.5" />
      {/* Purple vertical ribbon */}
      <rect x="13.6" y="9.5" width="4.8" height="17" fill="url(#da-gift-ribbon)" stroke="#150d16" strokeWidth="1.2" />
      {/* Purple bow */}
      <path d="M16 9.6C12 9.6 9.2 6.8 11 5C12.6 3.5 15.2 6.2 16 9.6Z" fill="url(#da-gift-ribbon)" stroke="#150d16" strokeWidth="1.2" />
      <path d="M16 9.6C20 9.6 22.8 6.8 21 5C19.4 3.5 16.8 6.2 16 9.6Z" fill="url(#da-gift-ribbon)" stroke="#150d16" strokeWidth="1.2" />
      <circle cx="16" cy="9.6" r="1.8" fill="#f5d0fe" stroke="#150d16" strokeWidth="1" />
    </svg>
  );
}

/** Alias preserving existing imports */
export function SecretKeyIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return <RedeemIcon className={className} />;
}

export function MapIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-map-parch" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4dfb3" />
          <stop offset="58%" stopColor="#d1ad6e" />
          <stop offset="100%" stopColor="#946e38" />
        </linearGradient>
      </defs>
      <path
        d="M5 9L12.5 6.5L19.5 9L27 6.5V23L19.5 25.5L12.5 23L5 25.5V9Z"
        fill="url(#da-map-parch)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12.5 6.8V22.8M19.5 9.2V25.2" stroke="#6d4c20" strokeOpacity="0.65" strokeWidth="1.1" />
      <path d="M8.5 19.5C11.5 17.5 13 18.8 16 16.5C18 15 19 13.8 21.5 13" stroke="#472d12" strokeWidth="1.4" strokeDasharray="2 2" strokeLinecap="round" />
      <path d="M20.5 10.6L24.2 14.3M24.2 10.6L20.5 14.3" stroke="#b91c1c" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function AchievementsIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-trophy-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff0bc" />
          <stop offset="48%" stopColor="#d49e3f" />
          <stop offset="100%" stopColor="#774f16" />
        </linearGradient>
      </defs>
      {/* Handles */}
      <path d="M9.5 8.5H6C5.5 13 7.5 16 10.5 16.5" stroke="#d49e3f" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M22.5 8.5H26C26.5 13 24.5 16 21.5 16.5" stroke="#d49e3f" strokeWidth="2.1" strokeLinecap="round" />
      {/* Cup */}
      <path
        d="M9.2 6H22.8V13.5C22.8 17.8 19.8 20.6 16 20.6C12.2 20.6 9.2 17.8 9.2 13.5V6Z"
        fill="url(#da-trophy-gold)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Stem & pedestal */}
      <rect x="14.2" y="20.2" width="3.6" height="4.2" fill="#b8842e" stroke="#150d16" strokeWidth="1.2" />
      <path d="M10.5 24.4H21.5L23 27.2H9L10.5 24.4Z" fill="url(#da-trophy-gold)" stroke="#150d16" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function StoryIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-book-page" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#faf0d7" />
          <stop offset="100%" stopColor="#d2b47c" />
        </linearGradient>
      </defs>
      {/* Leather cover */}
      <path d="M4.5 9.5L16 11.5L27.5 9.5V24.5L16 26.8L4.5 24.5V9.5Z" fill="#6b3d1e" stroke="#150d16" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Open parchment pages */}
      <path d="M6.2 7.5C10.5 7 14 8.2 16 10.2C18 8.2 21.5 7 25.8 7.5V22.2C21.5 21.8 18 22.8 16 24.5C14 22.8 10.5 21.8 6.2 22.2V7.5Z" fill="url(#da-book-page)" stroke="#150d16" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M16 10.2V24.4" stroke="#7c5628" strokeWidth="1.2" />
      {/* Ink script lines */}
      <path d="M8.8 12H13.6M8.8 15H13.6M8.8 18H12.5M18.4 12H23.2M18.4 15H23.2M18.4 18H22" stroke="#6f5331" strokeWidth="1.15" strokeLinecap="round" />
      {/* Purple silk bookmark ribbon */}
      <path d="M20.2 22V28L22.2 26.4L24.2 28V22" fill="#a855f7" stroke="#150d16" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
}

export function ShopIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Wooden counter base */}
      <rect x="6" y="16" width="20" height="10.5" fill="#7c4c22" stroke="#150d16" strokeWidth="1.5" />
      <rect x="7.5" y="19.5" width="17" height="5.5" fill="#4f2d13" stroke="#150d16" strokeWidth="1" />
      {/* Golden wares on counter */}
      <circle cx="13" cy="18.2" r="2" fill="#f7de9c" stroke="#150d16" strokeWidth="1" />
      <polygon points="19,15.5 21.5,18.2 19,20.5 16.5,18.2" fill="#c084fc" stroke="#150d16" strokeWidth="1" />
      {/* Striped Arcane Purple & Ivory Awning */}
      <path d="M4.5 13L7 6.5H25L27.5 13V15.2C27.5 16.4 26.4 17 25.2 17H6.8C5.6 17 4.5 16.4 4.5 15.2V13Z" fill="#9333ea" stroke="#150d16" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M10.5 6.8L9.5 16.6H13.8L14.2 6.8H10.5Z" fill="#f5e6c4" />
      <path d="M17.8 6.8L18.2 16.6H22.5L21.5 6.8H17.8Z" fill="#f5e6c4" />
    </svg>
  );
}

export function LeaderboardIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-crown-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff2c2" />
          <stop offset="52%" stopColor="#d49e3f" />
          <stop offset="100%" stopColor="#774d14" />
        </linearGradient>
      </defs>
      <path
        d="M5 23.5L7.5 10.5L12.5 16L16 8.2L19.5 16L24.5 10.5L27 23.5H5Z"
        fill="url(#da-crown-gold)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="6" y="23.5" width="20" height="3.2" rx="0.8" fill="#b8842e" stroke="#150d16" strokeWidth="1.3" />
      {/* Tip pearls */}
      <circle cx="7.5" cy="9.5" r="1.5" fill="#fff2c2" stroke="#150d16" strokeWidth="1" />
      <circle cx="16" cy="7.2" r="1.8" fill="#fff2c2" stroke="#150d16" strokeWidth="1" />
      <circle cx="24.5" cy="9.5" r="1.5" fill="#fff2c2" stroke="#150d16" strokeWidth="1" />
      {/* Central Arcane Crystal */}
      <polygon points="16,15 18.8,19 16,22.2 13.2,19" fill="#c084fc" stroke="#150d16" strokeWidth="1.1" />
    </svg>
  );
}

/* ============================================================================
   CURRENCIES, HUD & SYSTEM DARK-FANTASY ICONS (Replaces all Lucide Icons)
   ============================================================================ */

export function CrystalIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-cry-main" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="42%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      {/* Side shards */}
      <polygon points="8,14 12,26 5.5,24.5" fill="#7e22ce" stroke="#150b21" strokeWidth="1.2" strokeLinejoin="round" />
      <polygon points="24,13 26.5,24.5 20,26" fill="#6b21a8" stroke="#150b21" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Central crystal */}
      <polygon points="16,3.5 22.8,12.5 19.6,28 12.4,28 9.2,12.5" fill="url(#da-cry-main)" stroke="#150b21" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="16,3.5 19.2,12.5 16,28 12.8,12.5" fill="#f5d0fe" fillOpacity="0.32" />
      <path d="M9.5 12.5H22.5" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.9" />
    </svg>
  );
}

export function GoldCoinIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="da-coin-gold" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="48%" stopColor="#e2ad42" />
          <stop offset="100%" stopColor="#855615" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="12" fill="url(#da-coin-gold)" stroke="#1a110a" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="8.4" stroke="#754c13" strokeWidth="1.2" fill="none" />
      <polygon points="16,10.2 20,16 16,21.8 12,16" fill="#fff2c2" fillOpacity="0.65" stroke="#754c13" strokeWidth="1" />
    </svg>
  );
}

export function ShieldCrestIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.5L19.5 5.5V11.8C19.5 16.5 16.2 19.9 12 21.5C7.8 19.9 4.5 16.5 4.5 11.8V5.5L12 2.5Z"
        fill="#241b30"
        stroke="#e5bd6c"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 5.2V18.8" stroke="#e5bd6c" strokeOpacity="0.45" strokeWidth="1.2" />
    </svg>
  );
}

export function SkullBossIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path
        d="M14 4C8.8 4 5.5 7.5 5.5 12.2C5.5 15 6.8 17.3 8.8 18.6V22.5H19.2V18.6C21.2 17.3 22.5 15 22.5 12.2C22.5 7.5 19.2 4 14 4Z"
        fill="#e7dec8"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10.5" cy="12.8" r="2.2" fill="#b8292b" />
      <circle cx="17.5" cy="12.8" r="2.2" fill="#b8292b" />
      <polygon points="14,15 15.4,17.8 12.6,17.8" fill="#150d16" />
      <path d="M11.5 22.5V20M14 22.5V20M16.5 22.5V20" stroke="#150d16" strokeWidth="1.3" />
    </svg>
  );
}

export function DashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path d="M4.5 9.5H12.5M3.5 14H15.5M5.5 18.5H12.5" stroke="#d8b4fe" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M15.5 7.5L23.5 14L15.5 20.5V16.8H11V11.2H15.5V7.5Z" fill="#f3e8ff" stroke="#1b0b2e" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

export function LockIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M8 10V7.5C8 5.2 9.8 3.5 12 3.5C14.2 3.5 16 5.2 16 7.5V10" stroke="#c99a45" strokeWidth="2" strokeLinecap="round" />
      <rect x="5.5" y="10" width="13" height="10.5" rx="1.2" fill="#2a2434" stroke="#c99a45" strokeWidth="1.6" />
      <circle cx="12" cy="14.5" r="1.4" fill="#f7de9c" />
      <path d="M12 15.8V18" stroke="#f7de9c" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="square" />
    </svg>
  );
}

export function CheckIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M5 12.5L9.8 17.3L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WarningIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <polygon points="12,3 21,12 12,21 3,12" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 8V13.2M12 16.2V16.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function CloudSyncIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M7.5 18.5H17.2C19.6 18.5 21.5 16.8 21.5 14.5C21.5 12.4 19.9 10.7 17.8 10.5C17.2 7.5 14.6 5.5 11.5 5.5C8.2 5.5 5.5 8 5.2 11.2C3.6 11.8 2.5 13.2 2.5 15C2.5 17 4.2 18.5 6.4 18.5H7.5Z"
        fill="#c99a45"
        fillOpacity="0.24"
        stroke="#f4d58d"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="12,9.5 14.2,12.5 12,15.5 9.8,12.5" fill="#c084fc" />
    </svg>
  );
}

export function LogoutIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M10 4.5H5.5V19.5H10" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" />
      <path d="M10 12H19.5M16 8.5L19.5 12L16 15.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KeySigilIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="8" cy="12" r="4" fill="#c99a45" fillOpacity="0.28" stroke="#f4d58d" strokeWidth="1.8" />
      <path d="M12 12H20.5M18 12V15.5M15 12V14.5" stroke="#f4d58d" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MailScrollIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <rect x="3.5" y="6.5" width="21" height="15" rx="1" fill="#231c30" stroke="#e5bd6c" strokeWidth="1.6" />
      <path d="M4.2 7.2L14 15L23.8 7.2" stroke="#e5bd6c" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="14" cy="14.6" r="2.6" fill="#b8292b" stroke="#f7de9c" strokeWidth="1" />
    </svg>
  );
}

export function EyeToggleIcon({ visible, className = 'w-4 h-4' }: { visible: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M2.5 12C5 7.5 8.5 5.5 12 5.5C15.5 5.5 19 7.5 21.5 12C19 16.5 15.5 18.5 12 18.5C8.5 18.5 5 16.5 2.5 12Z" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.5" />
      {!visible && <path d="M4.5 4.5L19.5 19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />}
    </svg>
  );
}

export function RefreshSigilIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M19.5 12A7.5 7.5 0 1 1 17.3 6.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M17.5 3.5V7.5H13.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SpinnerSigilIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} animate-spin`} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="#c99a45" strokeOpacity="0.28" strokeWidth="2.2" />
      <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="#f7de9c" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ScrollFragmentIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path d="M7.5 5.5H20.5C22 5.5 23 6.5 23 8V10H19.5V20.5C19.5 22 18.5 23 17 23H7.5C6 23 5 22 5 20.5V8C5 6.5 6 5.5 7.5 5.5Z" fill="#d8b980" stroke="#150d16" strokeWidth="1.5" />
      <path d="M8.5 10.5H16M8.5 14H16M8.5 17.5H13.5" stroke="#5e3e1b" strokeWidth="1.3" strokeLinecap="round" />
      <polygon points="19.5,14 22.5,17 19.5,20 16.5,17" fill="#a855f7" stroke="#150d16" strokeWidth="1" />
    </svg>
  );
}

export function VisionFilmIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <polygon points="14,4 24,14 14,24 4,14" fill="#2d144d" stroke="#e5bd6c" strokeWidth="1.5" />
      <polygon points="12,10.2 18.5,14 12,17.8" fill="#f7de9c" stroke="#150d16" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
}

export function SparkleRuneIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 2.5L14.5 9.5L21.5 12L14.5 14.5L12 21.5L9.5 14.5L2.5 12L9.5 9.5L12 2.5Z" fill="#f7de9c" stroke="#150d16" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.2" fill="#a855f7" />
    </svg>
  );
}

export function PowerUpArrowIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path d="M14 4L22.5 13.5H17.5V23.5H10.5V13.5H5.5L14 4Z" fill="#f5d484" stroke="#150d16" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14 8.2L17.8 12.5H15.2V20.5H12.8V12.5H10.2L14 8.2Z" fill="#a855f7" fillOpacity="0.65" />
    </svg>
  );
}

export function SkipIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <polygon points="5,6 15,12 5,18" fill="currentColor" />
      <rect x="16.5" y="6" width="2.8" height="12" fill="currentColor" />
    </svg>
  );
}

export function FastForwardIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <polygon points="4,6.5 12,12 4,17.5" fill="currentColor" />
      <polygon points="12.5,6.5 20.5,12 12.5,17.5" fill="currentColor" />
    </svg>
  );
}

/* ============================================================================
   CLASS EMBLEMS (All 8 Classes — Shaded Dark-Fantasy Heraldry)
   ============================================================================ */

export function ClassIcon({ classId, className = 'w-6 h-6' }: { classId: ClassId; className?: string }) {
  switch (classId) {
    case 'warrior':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M22.5 4.5L23.5 5.5L12.5 16.5L10.5 14.5L21.5 3.5L22.5 4.5Z" fill="#f3e6cf" stroke="#150d16" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M22.5 4.5L11.5 15.5" stroke="#c99a45" strokeWidth="1" />
          <path d="M8 12.5L15.5 20L13.8 21.6L11.2 19L7 23.2L4.8 21L9 16.8L6.4 14.2L8 12.5Z" fill="#d49e3f" stroke="#150d16" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case 'assassin':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M23 5L11 17L9 15L21 3L23 5Z" fill="#d8b4fe" stroke="#150d16" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M5 5L17 17L19 15L7 3L5 5Z" fill="#c084fc" stroke="#150d16" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M6.5 21.5L10.5 17.5M21.5 21.5L17.5 17.5" stroke="#e5bd6c" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'mage':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M15.5 11.5L5.5 23.5" stroke="#c99a45" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="18.2" cy="8.8" r="5" fill="#9333ea" stroke="#f7de9c" strokeWidth="1.5" />
          <circle cx="17" cy="7.6" r="1.8" fill="#f5d0fe" />
          <path d="M18.2 1.8V3.4M25.2 8.8H23.6M23.2 3.8L22 5" stroke="#f7de9c" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'necromancer':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M14 4C9.2 4 6 7.5 6 12C6 14.8 7.3 17 9.2 18.2V22.5H18.8V18.2C20.7 17 22 14.8 22 12C22 7.5 18.8 4 14 4Z" fill="#cbd5e1" stroke="#150d16" strokeWidth="1.5" />
          <circle cx="10.8" cy="12.5" r="1.9" fill="#34d399" />
          <circle cx="17.2" cy="12.5" r="1.9" fill="#34d399" />
          <path d="M11.5 22.5V20M14 22.5V20M16.5 22.5V20" stroke="#150d16" strokeWidth="1.3" />
        </svg>
      );
    case 'archer':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M7 21C5.5 15 7.5 8 14 5.5" stroke="#d49e3f" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M7 21C13 22.5 20 20.5 22.5 14" stroke="#d49e3f" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 5.5L22.5 14" stroke="#9c9487" strokeWidth="1.2" />
          <path d="M6.5 21.5L22.5 5.5" stroke="#f3e6cf" strokeWidth="2" strokeLinecap="round" />
          <polygon points="23.5,4.5 18,5.5 22.5,10" fill="#4ade80" stroke="#150d16" strokeWidth="1" />
        </svg>
      );
    case 'slatt':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <circle cx="6.2" cy="13" r="3" fill="#b47132" stroke="#150d16" strokeWidth="1.3" />
          <circle cx="21.8" cy="13" r="3" fill="#b47132" stroke="#150d16" strokeWidth="1.3" />
          <circle cx="14" cy="14.5" r="7.5" fill="#c9823c" stroke="#150d16" strokeWidth="1.4" />
          <path d="M7.2 10.5H20.8" stroke="#facc15" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="11.2" cy="14" r="1.2" fill="#150d16" />
          <circle cx="16.8" cy="14" r="1.2" fill="#150d16" />
          <path d="M11 18C12.6 19.2 15.4 19.2 17 18" stroke="#150d16" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'farid':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M7.5 11.5C7.5 6.8 10.2 4.5 14 4.5C17.8 4.5 20.5 6.8 20.5 11.5" fill="#38bdf8" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="7" y="11" width="5.8" height="4.4" rx="1" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
          <rect x="15.2" y="11" width="5.8" height="4.4" rx="1" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
          <path d="M12.8 13.2H15.2" stroke="#e2e8f0" strokeWidth="1.5" />
          <path d="M7.8 16.5C8.5 20.5 11 23.2 14 23.2C17 23.2 19.5 20.5 20.2 16.5C18 17.8 16 18.2 14 18.2C12 18.2 10 17.8 7.8 16.5Z" fill="#cbd5e1" fillOpacity="0.35" stroke="#38bdf8" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'baldasso':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M8 13.5C8 8 10.6 4.8 14 4.8C17.4 4.8 20 8 20 13.5" fill="#fca5a5" fillOpacity="0.24" stroke="#ef4444" strokeWidth="1.7" />
          <path d="M11 7.6C12 6.8 13 6.5 14 6.5" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M8.8 11.6L12.8 13.1M19.2 11.6L15.2 13.1" stroke="#f8fafc" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M8.4 16.8C9 20.8 11.2 23.2 14 23.2C16.8 23.2 19 20.8 19.6 16.8C17.8 18 16 18.4 14 18.4C12 18.4 10.2 18 8.4 16.8Z" fill="#dc2626" fillOpacity="0.35" stroke="#ef4444" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
}

/* ============================================================================
   SKILL EMBLEMS (Richly Shaded Dark-Fantasy Spell & Combat Icons)
   ============================================================================ */

export function SkillIcon({ skillId, className = 'w-5 h-5' }: { skillId: SkillId; className?: string }) {
  switch (skillId) {
    case 'fireball':
    case 'meteor_shower':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path
            d="M14.5 3.5C18 7.5 21 10.8 21 15.2A7 7 0 0 1 7 15.2C7 12.6 8.2 10.2 10 8.2C10.3 10.2 11.4 11.6 12.8 12.2C13.4 9.2 14 6.2 14.5 3.5Z"
            fill="currentColor"
            fillOpacity="0.34"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M14 12.5C15.8 14.2 16.6 15.8 16.6 17.5A2.6 2.6 0 0 1 11.4 17.5C11.4 15.8 12.4 14.2 14 12.5Z" fill="#fff3c4" />
        </svg>
      );
    case 'chain_lightning':
    case 'electric_aura':
    case 'celestial_bolt':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path
            d="M16 3L6.5 15.5H13.5L11.5 25L21.5 12.5H14.5L16 3Z"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shadow_slash':
    case 'orbital_blades':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path
            d="M5 21C7.5 11.5 14 6 23 5C20.5 13 15 20 5 21Z"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M9.5 18.5C13.5 15.5 17 11.8 19.5 8.5" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'divine_shield':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path
            d="M14 3.5L22 6.8V13.2C22 18.6 18.4 22.6 14 24.5C9.6 22.6 6 18.6 6 13.2V6.8L14 3.5Z"
            fill="currentColor"
            fillOpacity="0.32"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M14 8V19M10 12.5H18" stroke="#fff3c4" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'regeneration':
    case 'life_drain':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path
            d="M14 23.5S5.5 18.2 5.5 11.5A4.8 4.8 0 0 1 14 8.4A4.8 4.8 0 0 1 22.5 11.5C22.5 18.2 14 23.5 14 23.5Z"
            fill="currentColor"
            fillOpacity="0.34"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'time_freeze':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M14 3V25M3 14H25M6.2 6.2L21.8 21.8M21.8 6.2L6.2 21.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <polygon points="14,9.5 18.5,14 14,18.5 9.5,14" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'black_hole':
    case 'arcane_blast':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="9.5" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4.5 3" />
          <circle cx="14" cy="14" r="5" fill="#12081f" stroke="currentColor" strokeWidth="2" />
          <circle cx="14" cy="14" r="2" fill="#f5d0fe" />
        </svg>
      );
    case 'shadow_summon':
    case 'demonic_fury':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M14 3.5L21 11.5L18.5 23.5H9.5L7 11.5L14 3.5Z" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="11.5" cy="13.2" r="1.4" fill="#fef08a" />
          <circle cx="16.5" cy="13.2" r="1.4" fill="#fef08a" />
        </svg>
      );
    case 'banana_bomb':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M6 17c4 2 10 0 12-7-3 3-7 4-11 2-1.5-.7-2 3.5-1 5z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
          <path d="M17.5 6.5L20 4m-3.5.5l.8-2.2M20 7.5l2-.6" strokeLinecap="round" />
        </svg>
      );
    case 'banana_peel':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 6c-3 2-6 6-8 10 3 0 6-1 8-4 2 3 5 4 8 4-2-4-5-8-8-10z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
          <path d="M12 10v8M6 19.5h12" strokeLinecap="round" />
        </svg>
      );
    case 'primate_fury':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M13 3L6 13h5l-1 8 8-11h-5l0-7z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
          <path d="M4 8l2 1m14 5l-2-1" strokeLinecap="round" />
        </svg>
      );
    case 'banana_rain':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 10c2 1 5 0 6-4-1.6 1.5-3.8 2.2-6 1.2z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
          <path d="M12 15c2.2 1 5.2 0 6.2-4-1.6 1.5-3.8 2.2-6.2 1.2z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
          <path d="M6 19c2 1 4.8 0 5.8-3.6-1.5 1.4-3.6 2-5.8 1z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
        </svg>
      );
    case 'primate_instinct':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 15c3.5 1.8 8.5 0 10.5-6-2.5 2.4-6 3.2-9.5 1.5" fill="currentColor" fillOpacity="0.28" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 19c3.5 1.8 8.5 0 10.5-6-2.5 2.4-6 3.2-9.5 1.5" fill="currentColor" fillOpacity="0.34" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'chute_tricolor':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="15.5" cy="8.5" r="5" fill="currentColor" fillOpacity="0.3" />
          <polygon points="15.5,6.2 17.5,7.8 16.7,10.2 14.3,10.2 13.5,7.8" fill="currentColor" />
          <path d="M3 16l6-4m-4 7l7-5m-1 5l4-3" strokeLinecap="round" />
        </svg>
      );
    case 'imortal_shield':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6l7-3z" fill="currentColor" fillOpacity="0.28" />
          <path d="M9 5.5v13M12 4v16.2M15 5.5v13" strokeOpacity="0.7" />
        </svg>
      );
    case 'avalanche_tricolor':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <circle cx="12" cy="12" r="6.5" strokeDasharray="4 2.5" />
          <circle cx="12" cy="12" r="10" strokeOpacity="0.65" />
        </svg>
      );
    case 'gloria_imortal':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="7" cy="9" r="3" fill="currentColor" fillOpacity="0.3" />
          <circle cx="16.5" cy="7.5" r="3" fill="currentColor" fillOpacity="0.3" />
          <circle cx="12.5" cy="16.5" r="3.4" fill="currentColor" fillOpacity="0.35" />
          <path d="M5 4l1.5 2M14.5 2.5l1.5 2M10 10.5l1.5 2.2" strokeLinecap="round" />
        </svg>
      );
    case 'espirito_imortal':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l2.6 5.4L20.5 9.2l-4.2 4.1 1 5.9L12 16.4 6.7 19.2l1-5.9-4.2-4.1 5.9-.8L12 3z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
        </svg>
      );
    case 'chute_colorado':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="14" cy="10" r="5" fill="currentColor" fillOpacity="0.32" />
          <polygon points="14,7.8 15.8,9.3 15.1,11.6 12.9,11.6 12.2,9.3" fill="currentColor" />
          <path d="M4 19c1.5-3.2 3.4-5.2 5.5-6.2M8 20c1.4-2.2 2.8-3.4 4.2-4M19.5 4.5L21 3" strokeLinecap="round" />
        </svg>
      );
    case 'muralha_colorada':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 6h16v12H4z" fill="currentColor" fillOpacity="0.28" strokeLinejoin="round" />
          <path d="M4 10h16M4 14h16M9 6v4M15 6v4M12 10v4M9 14v4M15 14v4" />
        </svg>
      );
    case 'furia_beira_rio':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3c3 3 5.5 5.8 5.5 9.8a5.5 5.5 0 11-11 0c0-2.1 1-4.1 2.4-5.8.3 1.8 1.2 2.9 2.3 3.4.3-2.6.6-5 .8-7.4z" fill="currentColor" fillOpacity="0.34" />
          <path d="M12 13v4m-2-2h4" strokeLinecap="round" />
        </svg>
      );
    case 'inferno_colorado':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <ellipse cx="12" cy="17.5" rx="8.5" ry="3.2" fill="currentColor" fillOpacity="0.28" />
          <path d="M7.5 16c0-2.6 1.5-4.5 2-6.5 1.2 1.8 2 3.2 2 5.2M12 15.5c0-3.4 2-5.8 2.6-8.5 1.5 2.4 2.4 4.6 2.4 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sangue_colorado':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3c3.8 5.2 6.5 8.5 6.5 12a6.5 6.5 0 11-13 0c0-3.5 2.7-6.8 6.5-12z" fill="currentColor" fillOpacity="0.34" strokeLinejoin="round" />
          <path d="M10 15.5c.3 1.2 1.2 2 2.4 2.2" strokeLinecap="round" />
        </svg>
      );
  }
}

/* ============================================================================
   EQUIPMENT SLOT ILLUSTRATED ICONS
   ============================================================================ */

export function EquipmentSlotIcon({ slot, className = 'w-5 h-5' }: { slot: EquipmentSlot; className?: string }) {
  switch (slot) {
    case 'weapon':
      return <ClassIcon classId="warrior" className={className} />;
    case 'armor':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M7 5L14 7.5L21 5L23.5 10.5L20 13V23H8V13L4.5 10.5L7 5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M14 7.5V22.5M9.5 12.5H18.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" />
        </svg>
      );
    case 'helmet':
      return <ProfileIcon className={className} />;
    case 'boots':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M8.5 5H15V15.5L21 17.8V22.5H7.2V19L8.5 5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8.5 9.5H15" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'ring':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <circle cx="14" cy="16.5" r="7" stroke="currentColor" strokeWidth="2.4" />
          <polygon points="14,4.5 18,8.5 14,11.5 10,8.5" fill="#c084fc" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case 'amulet':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <path d="M8 4.5C8 9.2 10.6 12 14 12C17.4 12 20 9.2 20 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <polygon points="14,12 19,17.8 14,23.8 9,17.8" fill="currentColor" fillOpacity="0.34" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'artifact':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
          <polygon points="14,3 23,9.5 19.5,23.5 8.5,23.5 5,9.5" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="14,8.5 18,14 14,19.5 10,14" fill="#c084fc" stroke="#f7de9c" strokeWidth="1.1" />
        </svg>
      );
  }
}

export function HallOfAscendantsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="da-hall-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff4c4" />
          <stop offset="48%" stopColor="#e2ad42" />
          <stop offset="100%" stopColor="#8f5d19" />
        </linearGradient>
      </defs>
      {/* Goblet / Throne Chalice with Twin Handles & Crown Rim */}
      <path
        d="M9 6.5H23V12.5C23 16.6 19.9 19.6 16 19.6C12.1 19.6 9 16.6 9 12.5V6.5Z"
        fill="url(#da-hall-gold)"
        stroke="#150d16"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.5H5.5C5.5 12.4 7 14.8 9.6 15.2M23 8.5H26.5C26.5 12.4 25 14.8 22.4 15.2"
        stroke="#f4d58d"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16 19.6V24.5" stroke="#e2ad42" strokeWidth="2.4" />
      <path
        d="M10.5 24.5H21.5L22.5 27.5H9.5L10.5 24.5Z"
        fill="#b8842e"
        stroke="#150d16"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon points="16,9.5 18.2,12.7 16,15.8 13.8,12.7" fill="#c084fc" stroke="#150d16" strokeWidth="1" />
    </svg>
  );
}

export function RankCrestIcon({
  rank,
  className = 'w-6 h-6',
}: {
  rank: 1 | 2 | 3;
  className?: string;
}) {
  const palette =
    rank === 1
      ? { top: '#fff5c4', mid: '#e5b244', dark: '#8d5b14', gem: '#c084fc' }
      : rank === 2
        ? { top: '#f8fafc', mid: '#cbd5e1', dark: '#64748b', gem: '#38bdf8' }
        : { top: '#fed7aa', mid: '#d97745', dark: '#7c3214', gem: '#fb923c' };

  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <polygon
        points="16,2.5 26,8.2 26,20.2 16,29.5 6,20.2 6,8.2"
        fill={palette.mid}
        stroke="#140d18"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon
        points="16,5 23.5,9.3 23.5,19.1 16,26.6 8.5,19.1 8.5,9.3"
        fill={palette.dark}
        fillOpacity="0.45"
        stroke={palette.top}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {rank === 1 ? (
        <path
          d="M10.5 18.5L11.5 11.5L14.5 14L16 9.8L17.5 14L20.5 11.5L21.5 18.5H10.5Z"
          fill={palette.top}
          stroke="#140d18"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      ) : (
        <polygon
          points="16,10 20.5,15 16,20.5 11.5,15"
          fill={palette.gem}
          stroke={palette.top}
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}

