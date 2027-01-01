import type { ModuleId } from '../types/app';
import type {
  BackgroundStyle,
  CardStyle,
  CornerStyle,
  CustomizationData,
  FontStyle,
  ModuleColorMode,
  ModuleCustomization,
  ThemePresetId,
  ThemeStyleConfig,
} from '../types/customization';

export interface ThemePresetDefinition {
  id: Exclude<ThemePresetId, 'custom'>;
  name: string;
  tagline: string;
  config: ThemeStyleConfig;
  preferredColorMode?: 'light' | 'dark';
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const ALL_MODULE_IDS: ModuleId[] = ['todo', 'habits', 'focus', 'diary', 'music'];

export const ACCENT_SWATCHES: ColorSwatch[] = [
  { name: 'Yaru Orange', hex: '#e95420' },
  { name: 'Rose', hex: '#e11d48' },
  { name: 'Coral Pink', hex: '#ec4899' },
  { name: 'Violet', hex: '#7c3aed' },
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Ocean Blue', hex: '#0284c7' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Studio Green', hex: '#1db954' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber Gold', hex: '#d97706' },
  { name: 'Slate', hex: '#475569' },
];

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'ubuntu-yaru',
    name: 'Ubuntu Yaru',
    tagline: 'Warm orange & aubergine',
    config: {
      presetId: 'ubuntu-yaru',
      accentColor: '#e95420',
      secondaryColor: '#77216f',
      backgroundStyle: 'gradient',
      customBgTint: null,
      cardStyle: 'clean',
      cornerStyle: 'rounded',
      fontStyle: 'sans',
    },
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    tagline: 'Airy sky & cyan glass',
    config: {
      presetId: 'ocean-breeze',
      accentColor: '#0284c7',
      secondaryColor: '#06b6d4',
      backgroundStyle: 'glow',
      customBgTint: '#0ea5e9',
      cardStyle: 'glass',
      cornerStyle: 'rounded',
      fontStyle: 'sans',
    },
  },
  {
    id: 'forest-calm',
    name: 'Forest Calm',
    tagline: 'Fresh emerald & warm gold',
    config: {
      presetId: 'forest-calm',
      accentColor: '#10b981',
      secondaryColor: '#f59e0b',
      backgroundStyle: 'glow',
      customBgTint: '#059669',
      cardStyle: 'tinted',
      cornerStyle: 'rounded',
      fontStyle: 'sans',
    },
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    tagline: 'Deep violet & electric cyan',
    preferredColorMode: 'dark',
    config: {
      presetId: 'midnight-neon',
      accentColor: '#8b5cf6',
      secondaryColor: '#22d3ee',
      backgroundStyle: 'glow',
      customBgTint: '#312e81',
      cardStyle: 'glass',
      cornerStyle: 'soft',
      fontStyle: 'sans',
    },
  },
  {
    id: 'sunset-warmth',
    name: 'Sunset Warmth',
    tagline: 'Tangerine & coral elevation',
    config: {
      presetId: 'sunset-warmth',
      accentColor: '#f97316',
      secondaryColor: '#ec4899',
      backgroundStyle: 'gradient',
      customBgTint: '#fb923c',
      cardStyle: 'elevated',
      cornerStyle: 'soft',
      fontStyle: 'sans',
    },
  },
  {
    id: 'lavender-studio',
    name: 'Lavender Studio',
    tagline: 'Playful violet & dotted canvas',
    config: {
      presetId: 'lavender-studio',
      accentColor: '#7c3aed',
      secondaryColor: '#ec4899',
      backgroundStyle: 'dots',
      customBgTint: '#8b5cf6',
      cardStyle: 'tinted',
      cornerStyle: 'soft',
      fontStyle: 'sans',
    },
  },
  {
    id: 'rose-paper',
    name: 'Rose Paper',
    tagline: 'Editorial serif & rose ink',
    config: {
      presetId: 'rose-paper',
      accentColor: '#e11d48',
      secondaryColor: '#d97706',
      backgroundStyle: 'tinted',
      customBgTint: '#f43f5e',
      cardStyle: 'elevated',
      cornerStyle: 'rounded',
      fontStyle: 'serif',
    },
  },
  {
    id: 'emerald-studio',
    name: 'Emerald Studio',
    tagline: 'Vibrant audio green & teal',
    config: {
      presetId: 'emerald-studio',
      accentColor: '#1db954',
      secondaryColor: '#14b8a6',
      backgroundStyle: 'glow',
      customBgTint: '#10b981',
      cardStyle: 'clean',
      cornerStyle: 'rounded',
      fontStyle: 'sans',
    },
  },
  {
    id: 'slate-minimal',
    name: 'Slate Minimal',
    tagline: 'Crisp grid & mono precision',
    config: {
      presetId: 'slate-minimal',
      accentColor: '#475569',
      secondaryColor: '#0ea5e9',
      backgroundStyle: 'grid',
      customBgTint: '#64748b',
      cardStyle: 'clean',
      cornerStyle: 'sharp',
      fontStyle: 'mono',
    },
  },
];

export const PRESET_MAP: Record<Exclude<ThemePresetId, 'custom'>, ThemePresetDefinition> =
  Object.fromEntries(THEME_PRESETS.map((p) => [p.id, p])) as Record<
    Exclude<ThemePresetId, 'custom'>,
    ThemePresetDefinition
  >;

export const DEFAULT_MODULE_PRESETS: Record<ModuleId, Exclude<ThemePresetId, 'custom'>> = {
  todo: 'ubuntu-yaru',
  habits: 'forest-calm',
  focus: 'ocean-breeze',
  diary: 'rose-paper',
  music: 'emerald-studio',
};

export function createDefaultGlobalTheme(): ThemeStyleConfig {
  return { ...PRESET_MAP['ubuntu-yaru'].config };
}

export function createDefaultModuleCustomization(moduleId: ModuleId): ModuleCustomization {
  const preset = PRESET_MAP[DEFAULT_MODULE_PRESETS[moduleId]];
  return {
    ...preset.config,
    followGlobal: false,
    colorMode: 'global',
  };
}

export function createDefaultCustomizationData(): CustomizationData {
  return {
    global: createDefaultGlobalTheme(),
    modules: {
      todo: createDefaultModuleCustomization('todo'),
      habits: createDefaultModuleCustomization('habits'),
      focus: createDefaultModuleCustomization('focus'),
      diary: createDefaultModuleCustomization('diary'),
      music: createDefaultModuleCustomization('music'),
    },
  };
}

// --- Validation & Normalization ---

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_PRESETS = new Set<ThemePresetId>([
  'ubuntu-yaru',
  'ocean-breeze',
  'forest-calm',
  'midnight-neon',
  'sunset-warmth',
  'lavender-studio',
  'rose-paper',
  'emerald-studio',
  'slate-minimal',
  'custom',
]);
const VALID_BG_STYLES = new Set<BackgroundStyle>([
  'solid',
  'gradient',
  'glow',
  'dots',
  'grid',
  'tinted',
]);
const VALID_CARD_STYLES = new Set<CardStyle>(['clean', 'tinted', 'glass', 'elevated']);
const VALID_CORNER_STYLES = new Set<CornerStyle>(['sharp', 'rounded', 'soft']);
const VALID_FONT_STYLES = new Set<FontStyle>(['sans', 'serif', 'mono']);
const VALID_COLOR_MODES = new Set<ModuleColorMode>(['global', 'light', 'dark']);

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function normalizeHexColor(value: unknown, fallback: string): string {
  if (isValidHexColor(value)) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

export function normalizeThemeStyleConfig(
  raw: unknown,
  fallback: ThemeStyleConfig,
): ThemeStyleConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...fallback };
  }
  const c = raw as Partial<ThemeStyleConfig>;
  return {
    presetId: c.presetId && VALID_PRESETS.has(c.presetId) ? c.presetId : fallback.presetId,
    accentColor: normalizeHexColor(c.accentColor, fallback.accentColor),
    secondaryColor: normalizeHexColor(c.secondaryColor, fallback.secondaryColor),
    backgroundStyle:
      c.backgroundStyle && VALID_BG_STYLES.has(c.backgroundStyle)
        ? c.backgroundStyle
        : fallback.backgroundStyle,
    customBgTint:
      c.customBgTint === null
        ? null
        : isValidHexColor(c.customBgTint)
          ? c.customBgTint.trim().toLowerCase()
          : fallback.customBgTint,
    cardStyle:
      c.cardStyle && VALID_CARD_STYLES.has(c.cardStyle) ? c.cardStyle : fallback.cardStyle,
    cornerStyle:
      c.cornerStyle && VALID_CORNER_STYLES.has(c.cornerStyle)
        ? c.cornerStyle
        : fallback.cornerStyle,
    fontStyle:
      c.fontStyle && VALID_FONT_STYLES.has(c.fontStyle) ? c.fontStyle : fallback.fontStyle,
  };
}

export function normalizeCustomizationData(raw: unknown): CustomizationData {
  const defaults = createDefaultCustomizationData();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const candidate = raw as Partial<CustomizationData>;
  const global = normalizeThemeStyleConfig(candidate.global, defaults.global);
  const rawModules =
    candidate.modules && typeof candidate.modules === 'object'
      ? (candidate.modules as Partial<Record<ModuleId, Partial<ModuleCustomization>>>)
      : {};

  const modules = {} as Record<ModuleId, ModuleCustomization>;
  for (const modId of ALL_MODULE_IDS) {
    const defMod = defaults.modules[modId];
    const rawMod = rawModules[modId];
    if (!rawMod || typeof rawMod !== 'object') {
      modules[modId] = { ...defMod };
      continue;
    }
    const baseStyle = normalizeThemeStyleConfig(rawMod, defMod);
    modules[modId] = {
      ...baseStyle,
      followGlobal:
        typeof rawMod.followGlobal === 'boolean' ? rawMod.followGlobal : defMod.followGlobal,
      colorMode:
        rawMod.colorMode && VALID_COLOR_MODES.has(rawMod.colorMode)
          ? rawMod.colorMode
          : defMod.colorMode,
    };
  }

  return { global, modules };
}

// --- Color Math & WCAG Contrast Helpers ---

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = normalizeHexColor(hex, '#e95420').slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixHexColors(hexA: string, hexB: string, ratioA: number): string {
  const t = Math.max(0, Math.min(1, ratioA));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r * t + b.r * (1 - t),
    a.g * t + b.g * (1 - t),
    a.b * t + b.b * (1 - t),
  );
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${Number(clamped.toFixed(3))})`;
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getReadableTextOnColor(bgHex: string): '#ffffff' | '#111827' {
  const contrastWhite = getContrastRatio(bgHex, '#ffffff');
  const contrastDark = getContrastRatio(bgHex, '#111827');
  return contrastWhite >= contrastDark ? '#ffffff' : '#111827';
}

/**
 * Adjusts an accent hex so text rendered in it maintains >= 4.5:1 contrast
 * against a light or dark card surface.
 */
export function ensureAccessibleAccentText(
  accentHex: string,
  surfaceHex: string,
  isDark: boolean,
): string {
  if (getContrastRatio(accentHex, surfaceHex) >= 4.5) {
    return accentHex;
  }
  const target = isDark ? '#ffffff' : '#111827';
  for (let step = 1; step <= 12; step += 1) {
    const candidate = mixHexColors(target, accentHex, step / 12);
    if (getContrastRatio(candidate, surfaceHex) >= 4.5) {
      return candidate;
    }
  }
  return target;
}

// --- Typography & Radius Tokens ---

const FONT_FAMILIES: Record<FontStyle, string> = {
  sans: '"Ubuntu", "Cantarell", "Noto Sans", system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
  serif: '"Charter", "Georgia", "Noto Serif", "Liberation Serif", Cambria, ui-serif, serif',
  mono: '"Ubuntu Mono", "JetBrains Mono", "Liberation Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
};

const CORNER_RADII: Record<CornerStyle, { card: string; control: string }> = {
  sharp: { card: '6px', control: '4px' },
  rounded: { card: '14px', control: '8px' },
  soft: { card: '22px', control: '13px' },
};

// --- Theme Resolution ---

export interface ResolvedModuleTheme {
  moduleId: ModuleId;
  resolvedColorMode: 'light' | 'dark';
  isFollowingGlobal: boolean;
  effectiveConfig: ThemeStyleConfig;
  cssVars: Record<string, string>;
}

export function getEffectiveModuleStyle(
  customization: CustomizationData,
  moduleId: ModuleId,
): { config: ThemeStyleConfig; isFollowingGlobal: boolean; colorMode: ModuleColorMode } {
  const mod = customization.modules[moduleId];
  if (!mod) {
    return {
      config: customization.global,
      isFollowingGlobal: true,
      colorMode: 'global',
    };
  }
  if (mod.followGlobal) {
    return {
      config: customization.global,
      isFollowingGlobal: true,
      colorMode: mod.colorMode,
    };
  }
  const { followGlobal: _f, colorMode, ...style } = mod;
  return {
    config: style,
    isFollowingGlobal: false,
    colorMode,
  };
}

function buildCanvasBackground(
  style: BackgroundStyle,
  accent: string,
  secondary: string,
  tintHex: string,
  isDark: boolean,
): { bgImage: string; bgSize: string } {
  switch (style) {
    case 'solid':
      return { bgImage: 'none', bgSize: 'auto' };
    case 'gradient':
      return {
        bgImage: isDark
          ? `linear-gradient(135deg, ${hexToRgba(accent, 0.16)} 0%, ${hexToRgba(tintHex, 0.05)} 48%, ${hexToRgba(secondary, 0.15)} 100%)`
          : `linear-gradient(135deg, ${hexToRgba(accent, 0.11)} 0%, ${hexToRgba(tintHex, 0.03)} 50%, ${hexToRgba(secondary, 0.10)} 100%)`,
        bgSize: 'auto',
      };
    case 'glow':
      return {
        bgImage: isDark
          ? `radial-gradient(circle at 12% 10%, ${hexToRgba(accent, 0.24)} 0%, transparent 46%), radial-gradient(circle at 88% 86%, ${hexToRgba(secondary, 0.22)} 0%, transparent 50%), radial-gradient(circle at 55% 40%, ${hexToRgba(tintHex, 0.10)} 0%, transparent 55%)`
          : `radial-gradient(circle at 12% 8%, ${hexToRgba(accent, 0.16)} 0%, transparent 46%), radial-gradient(circle at 88% 88%, ${hexToRgba(secondary, 0.15)} 0%, transparent 50%), radial-gradient(circle at 55% 35%, ${hexToRgba(tintHex, 0.07)} 0%, transparent 55%)`,
        bgSize: 'auto',
      };
    case 'dots':
      return {
        bgImage: isDark
          ? `radial-gradient(${hexToRgba(accent, 0.26)} 1.25px, transparent 1.25px)`
          : `radial-gradient(${hexToRgba(accent, 0.22)} 1.25px, transparent 1.25px)`,
        bgSize: '20px 20px',
      };
    case 'grid':
      return {
        bgImage: isDark
          ? `linear-gradient(to right, ${hexToRgba(accent, 0.11)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(accent, 0.11)} 1px, transparent 1px)`
          : `linear-gradient(to right, ${hexToRgba(accent, 0.09)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(accent, 0.09)} 1px, transparent 1px)`,
        bgSize: '26px 26px',
      };
    case 'tinted':
      return {
        bgImage: isDark
          ? `linear-gradient(180deg, ${hexToRgba(tintHex, 0.20)} 0%, ${hexToRgba(secondary, 0.10)} 100%)`
          : `linear-gradient(180deg, ${hexToRgba(tintHex, 0.13)} 0%, ${hexToRgba(secondary, 0.07)} 100%)`,
        bgSize: 'auto',
      };
  }
}

export function resolveModuleTheme(
  customization: CustomizationData,
  moduleId: ModuleId,
  globalResolvedMode: 'light' | 'dark',
): ResolvedModuleTheme {
  const { config, isFollowingGlobal, colorMode } = getEffectiveModuleStyle(customization, moduleId);
  const resolvedColorMode: 'light' | 'dark' =
    colorMode === 'global' ? globalResolvedMode : colorMode;
  const isDark = resolvedColorMode === 'dark';

  const accent = normalizeHexColor(config.accentColor, '#e95420');
  const secondary = normalizeHexColor(config.secondaryColor, '#77216f');
  const tintHex = config.customBgTint ? normalizeHexColor(config.customBgTint, accent) : accent;

  // Base canvas & layer surfaces subtly harmonized with tint
  const baseCanvasNeutral = isDark ? '#16171d' : '#f5f4f3';
  const baseLayerNeutral = isDark ? '#1e2028' : '#faf9f8';
  const baseCardNeutral = isDark ? '#262934' : '#ffffff';

  const canvasTintWeight =
    config.backgroundStyle === 'tinted' ? (isDark ? 0.14 : 0.09) : isDark ? 0.07 : 0.035;
  const layerTintWeight = isDark ? 0.08 : 0.03;

  const bgCanvas = mixHexColors(tintHex, baseCanvasNeutral, canvasTintWeight);
  const bgLayer = mixHexColors(tintHex, baseLayerNeutral, layerTintWeight);

  let bgCard: string;
  let cardSurfaceForContrast: string;
  let cardShadow: string;
  let cardBackdrop = 'none';

  switch (config.cardStyle) {
    case 'tinted':
      bgCard = mixHexColors(accent, baseCardNeutral, isDark ? 0.13 : 0.065);
      cardSurfaceForContrast = bgCard;
      cardShadow = isDark
        ? '0 2px 8px rgba(0, 0, 0, 0.22)'
        : '0 1px 3px rgba(15, 23, 42, 0.05)';
      break;
    case 'glass':
      cardSurfaceForContrast = mixHexColors(baseCardNeutral, bgCanvas, 0.72);
      bgCard = isDark
        ? hexToRgba(mixHexColors(tintHex, '#1f2330', 0.12), 0.68)
        : hexToRgba('#ffffff', 0.74);
      cardShadow = isDark
        ? '0 8px 28px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.07)'
        : '0 6px 24px rgba(15, 23, 42, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.8)';
      cardBackdrop = 'blur(14px)';
      break;
    case 'elevated':
      bgCard = isDark ? mixHexColors(tintHex, '#282b36', 0.07) : '#ffffff';
      cardSurfaceForContrast = bgCard;
      cardShadow = isDark
        ? '0 10px 26px -6px rgba(0, 0, 0, 0.45), 0 2px 8px rgba(0, 0, 0, 0.25)'
        : '0 10px 24px -8px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.05)';
      break;
    case 'clean':
    default:
      bgCard = isDark ? mixHexColors(tintHex, '#252730', 0.05) : '#ffffff';
      cardSurfaceForContrast = bgCard;
      cardShadow = isDark
        ? '0 1px 2px rgba(0, 0, 0, 0.2)'
        : '0 1px 2px rgba(15, 23, 42, 0.04)';
      break;
  }

  const accentText = ensureAccessibleAccentText(accent, cardSurfaceForContrast, isDark);
  const secondaryText = ensureAccessibleAccentText(secondary, cardSurfaceForContrast, isDark);
  const accentContrast = getReadableTextOnColor(accent);
  const secondaryContrast = getReadableTextOnColor(secondary);
  const accentHover = isDark
    ? mixHexColors('#ffffff', accent, 0.16)
    : mixHexColors('#000000', accent, 0.14);

  const { bgImage, bgSize } = buildCanvasBackground(
    config.backgroundStyle,
    accent,
    secondary,
    tintHex,
    isDark,
  );

  // Also resolve Music's own accent for the persistent MusicPlayerBar
  const musicEffective = getEffectiveModuleStyle(customization, 'music').config;
  const musicAccent = normalizeHexColor(musicEffective.accentColor, '#1db954');
  const musicSecondary = normalizeHexColor(musicEffective.secondaryColor, '#14b8a6');
  const musicAccentText = ensureAccessibleAccentText(musicAccent, bgLayer, isDark);
  const musicAccentContrast = getReadableTextOnColor(musicAccent);

  const radii = CORNER_RADII[config.cornerStyle];

  const cssVars: Record<string, string> = {
    '--win-bg-canvas': bgCanvas,
    '--win-bg-layer': bgLayer,
    '--win-bg-card': bgCard,
    '--win-bg-subtle': isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(15, 23, 42, 0.04)',
    '--win-bg-hover': isDark ? 'rgba(255, 255, 255, 0.095)' : 'rgba(15, 23, 42, 0.065)',
    '--win-border': isDark
      ? hexToRgba(mixHexColors(accent, '#ffffff', 0.18), 0.12)
      : hexToRgba(mixHexColors(accent, '#0f172a', 0.16), 0.10),
    '--win-border-strong': isDark
      ? hexToRgba(mixHexColors(accent, '#ffffff', 0.22), 0.20)
      : hexToRgba(mixHexColors(accent, '#0f172a', 0.20), 0.17),
    '--win-text-primary': isDark ? '#f5f6fa' : '#18181b',
    '--win-text-secondary': isDark ? '#b8bcc8' : '#52525b',
    '--win-text-tertiary': isDark ? '#8b90a0' : '#71717a',
    '--win-accent': accent,
    '--win-accent-text': accentText,
    '--win-accent-contrast': accentContrast,
    '--win-accent-hover': accentHover,
    '--win-accent-soft': hexToRgba(accent, isDark ? 0.21 : 0.12),
    '--win-accent-secondary': secondary,
    '--win-accent-secondary-text': secondaryText,
    '--win-accent-secondary-contrast': secondaryContrast,
    '--win-accent-secondary-soft': hexToRgba(secondary, isDark ? 0.21 : 0.12),
    '--win-hero-gradient': `linear-gradient(135deg, ${accent} 0%, ${secondary} 100%)`,
    '--win-hero-wash': `linear-gradient(135deg, ${hexToRgba(accent, isDark ? 0.24 : 0.16)} 0%, ${hexToRgba(secondary, isDark ? 0.14 : 0.09)} 60%, ${bgCard} 100%)`,
    '--win-canvas-bg-image': bgImage,
    '--win-canvas-bg-size': bgSize,
    '--win-card-shadow': cardShadow,
    '--win-card-backdrop': cardBackdrop,
    '--win-radius-card': radii.card,
    '--win-radius-control': radii.control,
    '--win-font-family': FONT_FAMILIES[config.fontStyle],
    '--music-accent': musicAccent,
    '--music-accent-text': musicAccentText,
    '--music-accent-contrast': musicAccentContrast,
    '--music-accent-soft': hexToRgba(musicAccent, isDark ? 0.22 : 0.13),
    '--music-gradient': `linear-gradient(135deg, ${musicAccent} 0%, ${musicSecondary} 100%)`,
  };

  return {
    moduleId,
    resolvedColorMode,
    isFollowingGlobal,
    effectiveConfig: config,
    cssVars,
  };
}
