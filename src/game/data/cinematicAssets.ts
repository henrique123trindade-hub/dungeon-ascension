import aetherionCitadelImg from '../../assets/images/cinematic_aetherion_citadel_1795901909553.jpg';
import sevenSovereignsImg from '../../assets/images/cinematic_seven_sovereigns_1795901911992.jpg';
import towerAbyssImg from '../../assets/images/cinematic_tower_abyss_1795901913752.jpg';
import fallenAscendantsImg from '../../assets/images/cinematic_fallen_ascendants_1795901914645.jpg';
import ascendantAwakeningImg from '../../assets/images/cinematic_ascendant_awakening_1795901916344.jpg';
import celestialThroneImg from '../../assets/images/cinematic_celestial_throne_1795901916990.jpg';

export type CinematicArtworkKey =
  | 'aetherion_citadel'
  | 'seven_sovereigns'
  | 'tower_abyss'
  | 'fallen_ascendants'
  | 'ascendant_awakening'
  | 'celestial_throne';

export interface CinematicArtworkAsset {
  key: CinematicArtworkKey;
  src: string;
  alt: string;
  fallbackGradient: string;
  focalPoint: string;
}

export const CINEMATIC_ARTWORKS: Record<CinematicArtworkKey, CinematicArtworkAsset> = {
  aetherion_citadel: {
    key: 'aetherion_citadel',
    src: aetherionCitadelImg,
    alt: 'A cidadela branca de Aetherion sob o crepúsculo, com o Núcleo da Ascensão flutuando em seu arco central',
    fallbackGradient:
      'radial-gradient(ellipse at 52% 38%, rgba(212, 166, 74, 0.35) 0%, rgba(42, 28, 22, 0.85) 45%, #07060a 100%)',
    focalPoint: '55% 42%',
  },
  seven_sovereigns: {
    key: 'seven_sovereigns',
    src: sevenSovereignsImg,
    alt: 'Os Sete Soberanos reunidos em círculo ritual enquanto o Núcleo da Ascensão se rompe em relâmpagos carmesim e violeta',
    fallbackGradient:
      'radial-gradient(ellipse at 50% 35%, rgba(220, 38, 38, 0.35) 0%, rgba(58, 16, 44, 0.88) 46%, #060409 100%)',
    focalPoint: '50% 42%',
  },
  tower_abyss: {
    key: 'tower_abyss',
    src: towerAbyssImg,
    alt: 'A colossal Torre do Abismo erguendo-se em obsidiana e fendas arcanas violetas das ruínas incendiadas de Aetherion',
    fallbackGradient:
      'radial-gradient(ellipse at 52% 40%, rgba(147, 51, 234, 0.38) 0%, rgba(24, 14, 40, 0.9) 50%, #050408 100%)',
    focalPoint: '54% 46%',
  },
  fallen_ascendants: {
    key: 'fallen_ascendants',
    src: fallenAscendantsImg,
    alt: 'Nave subterrânea tomada por névoa, estandartes rasgados e espadas quebradas de Ascendentes caídos',
    fallbackGradient:
      'radial-gradient(ellipse at 50% 50%, rgba(99, 102, 241, 0.25) 0%, rgba(18, 20, 30, 0.92) 55%, #050508 100%)',
    focalPoint: '50% 54%',
  },
  ascendant_awakening: {
    key: 'ascendant_awakening',
    src: ascendantAwakeningImg,
    alt: 'Um Ascendente solitário empunhando sua lâmina diante dos portões de obsidiana iluminados por braseiros das Ruínas Abandonadas',
    fallbackGradient:
      'radial-gradient(ellipse at 55% 46%, rgba(168, 85, 247, 0.28) 0%, rgba(28, 18, 22, 0.9) 52%, #050407 100%)',
    focalPoint: '52% 48%',
  },
  celestial_throne: {
    key: 'celestial_throne',
    src: celestialThroneImg,
    alt: 'O santuário celestial partido no topo do centésimo andar, com feixes dourados abrindo uma escadaria infinita',
    fallbackGradient:
      'radial-gradient(ellipse at 45% 32%, rgba(234, 179, 8, 0.35) 0%, rgba(30, 20, 48, 0.9) 52%, #06050a 100%)',
    focalPoint: '48% 40%',
  },
};

export const ALL_CINEMATIC_ARTWORK_KEYS: CinematicArtworkKey[] = Object.keys(
  CINEMATIC_ARTWORKS
) as CinematicArtworkKey[];

const decodedArtworkImages = new Map<CinematicArtworkKey, HTMLImageElement>();
const inflightPreloads = new Map<CinematicArtworkKey, Promise<boolean>>();

export function isCinematicArtworkReady(key: CinematicArtworkKey): boolean {
  const cached = decodedArtworkImages.get(key);
  return Boolean(cached && cached.complete && cached.naturalWidth > 0);
}

/**
 * Fetches and decodes a cinematic artwork into an in-memory HTMLImageElement cache
 * so scene transitions never wait on network/decode or flash solid backgrounds.
 */
export function preloadCinematicArtwork(key: CinematicArtworkKey): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (isCinematicArtworkReady(key)) {
    return Promise.resolve(true);
  }
  const existing = inflightPreloads.get(key);
  if (existing) {
    return existing;
  }

  const asset = CINEMATIC_ARTWORKS[key];
  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    const finish = (ok: boolean) => {
      if (ok && img.naturalWidth > 0) {
        decodedArtworkImages.set(key, img);
      }
      inflightPreloads.delete(key);
      resolve(ok);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(img.naturalWidth > 0));
      } else {
        finish(img.naturalWidth > 0);
      }
    };

    img.onerror = () => finish(false);
    img.src = asset.src;

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    }
  });

  inflightPreloads.set(key, promise);
  return promise;
}

export function preloadCinematicArtworks(
  keys: CinematicArtworkKey[] = ALL_CINEMATIC_ARTWORK_KEYS
): Promise<boolean[]> {
  const unique = Array.from(new Set(keys));
  return Promise.all(unique.map((k) => preloadCinematicArtwork(k)));
}

