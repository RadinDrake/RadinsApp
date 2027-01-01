import type { ModuleId } from './app';

export type ModuleColorMode = 'global' | 'light' | 'dark';

export type BackgroundStyle =
  | 'solid'
  | 'gradient'
  | 'glow'
  | 'dots'
  | 'grid'
  | 'tinted';

export type CardStyle = 'clean' | 'tinted' | 'glass' | 'elevated';

export type CornerStyle = 'sharp' | 'rounded' | 'soft';

export type FontStyle = 'sans' | 'serif' | 'mono';

export type ThemePresetId =
  | 'ubuntu-yaru'
  | 'ocean-breeze'
  | 'forest-calm'
  | 'midnight-neon'
  | 'sunset-warmth'
  | 'lavender-studio'
  | 'rose-paper'
  | 'emerald-studio'
  | 'slate-minimal'
  | 'custom';

export interface ThemeStyleConfig {
  presetId: ThemePresetId;
  accentColor: string;
  secondaryColor: string;
  backgroundStyle: BackgroundStyle;
  customBgTint: string | null;
  cardStyle: CardStyle;
  cornerStyle: CornerStyle;
  fontStyle: FontStyle;
}

export interface ModuleCustomization extends ThemeStyleConfig {
  followGlobal: boolean;
  colorMode: ModuleColorMode;
}

export interface CustomizationData {
  global: ThemeStyleConfig;
  modules: Record<ModuleId, ModuleCustomization>;
}
