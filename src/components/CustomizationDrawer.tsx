import {
  Check,
  Copy,
  Globe,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { APP_MODULES } from '../modules/registry';
import { useAppStore } from '../store/useAppStore';
import type { ModuleId, ThemePreference } from '../types/app';
import type {
  BackgroundStyle,
  CardStyle,
  CornerStyle,
  FontStyle,
  ModuleColorMode,
} from '../types/customization';
import {
  ACCENT_SWATCHES,
  getEffectiveModuleStyle,
  hexToRgba,
  THEME_PRESETS,
} from '../utils/themeEngine';

type CustomizeScope = 'global' | ModuleId;

const BACKGROUND_OPTIONS: { id: BackgroundStyle; label: string }[] = [
  { id: 'solid', label: 'Clean Solid' },
  { id: 'gradient', label: 'Soft Gradient' },
  { id: 'glow', label: 'Ambient Glow' },
  { id: 'dots', label: 'Subtle Dots' },
  { id: 'grid', label: 'Fine Grid' },
  { id: 'tinted', label: 'Tinted Wash' },
];

const CARD_OPTIONS: { id: CardStyle; label: string; hint: string }[] = [
  { id: 'clean', label: 'Clean', hint: 'Crisp surface' },
  { id: 'tinted', label: 'Soft Tinted', hint: 'Subtle accent' },
  { id: 'glass', label: 'Frosted Glass', hint: 'Translucent blur' },
  { id: 'elevated', label: 'Elevated', hint: 'Floating shadow' },
];

const CORNER_OPTIONS: { id: CornerStyle; label: string; radius: string }[] = [
  { id: 'sharp', label: 'Sharp', radius: '3px' },
  { id: 'rounded', label: 'Rounded', radius: '8px' },
  { id: 'soft', label: 'Soft', radius: '14px' },
];

const FONT_OPTIONS: { id: FontStyle; label: string; family: string }[] = [
  {
    id: 'sans',
    label: 'Sans',
    family: '"Ubuntu", "Cantarell", system-ui, sans-serif',
  },
  {
    id: 'serif',
    label: 'Editorial Serif',
    family: '"Charter", "Georgia", ui-serif, serif',
  },
  {
    id: 'mono',
    label: 'Mono',
    family: '"Ubuntu Mono", "JetBrains Mono", ui-monospace, monospace',
  },
];

export function CustomizationDrawer() {
  const {
    data,
    activeModule,
    setActiveModule,
    isCustomizeOpen,
    setCustomizeOpen,
    updateSettings,
    updateGlobalCustomization,
    applyGlobalPreset,
    updateModuleCustomization,
    applyModulePreset,
    setModuleFollowGlobal,
    resetModuleCustomization,
    copyModuleCustomizationToAll,
    applyGlobalToAllModules,
    resetAllCustomization,
  } = useAppStore();

  const [scope, setScope] = useState<CustomizeScope>(activeModule);
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  // Default to the currently active feature when opened
  useEffect(() => {
    if (isCustomizeOpen) {
      setScope(activeModule);
    }
  }, [isCustomizeOpen]);

  // Keep feature tab synced when navigating in ModuleRail while editing a feature
  useEffect(() => {
    if (isCustomizeOpen && scope !== 'global') {
      setScope(activeModule);
    }
  }, [activeModule, isCustomizeOpen]);

  // Reset drawer scroll position when switching scope tabs
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [scope, isCustomizeOpen]);

  // Escape closes the customization drawer
  useEffect(() => {
    if (!isCustomizeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCustomizeOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCustomizeOpen, setCustomizeOpen]);

  if (!isCustomizeOpen) return null;

  const isGlobalScope = scope === 'global';
  const activeFeatureDef = isGlobalScope
    ? null
    : APP_MODULES.find((m) => m.id === scope) ?? null;

  const moduleConfig = isGlobalScope ? null : data.customization.modules[scope];
  const displayedConfig = isGlobalScope
    ? data.customization.global
    : getEffectiveModuleStyle(data.customization, scope).config;

  const independentCount = APP_MODULES.map((m) => m.id).filter(
    (id) => !data.customization.modules[id].followGlobal,
  ).length;

  const handleSelectScope = (nextScope: CustomizeScope) => {
    setScope(nextScope);
    if (nextScope !== 'global') {
      setActiveModule(nextScope);
    }
  };

  const handleStylePatch = (patch: Partial<typeof displayedConfig>) => {
    if (isGlobalScope) {
      updateGlobalCustomization(patch);
    } else {
      updateModuleCustomization(scope, patch);
    }
  };

  const handlePresetClick = (presetId: (typeof THEME_PRESETS)[number]['id']) => {
    if (isGlobalScope) {
      applyGlobalPreset(presetId);
    } else {
      applyModulePreset(scope, presetId);
    }
  };

  return (
    <aside
      role="dialog"
      aria-label="Customize appearance"
      className="customize-drawer fixed top-11 bottom-[76px] right-0 z-40 w-[378px] max-w-[92vw] flex flex-col border-l shadow-2xl overflow-hidden"
      style={{
        backgroundColor: 'var(--win-bg-layer)',
        borderColor: 'var(--win-border-strong)',
      }}
    >
      {/* Drawer Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b shrink-0"
        style={{ borderColor: 'var(--win-border)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-xs"
            style={{
              background: 'var(--win-hero-gradient)',
              color: 'var(--win-accent-contrast)',
            }}
          >
            <Palette className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2
              className="text-sm font-semibold leading-tight"
              style={{ color: 'var(--win-text-primary)' }}
            >
              Customize Appearance
            </h2>
            <p className="text-[11px] truncate" style={{ color: 'var(--win-text-secondary)' }}>
              {isGlobalScope
                ? 'Editing Global default theme'
                : `Styling ${activeFeatureDef?.shortName ?? scope} independently`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCustomizeOpen(false)}
          aria-label="Close customization panel"
          className="p-1.5 rounded-md hover:bg-[var(--win-bg-hover)] cursor-pointer"
          style={{ color: 'var(--win-text-secondary)' }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scope Tabs: Global + 5 Independent Features */}
      <div
        className="px-3 py-2.5 border-b shrink-0"
        style={{
          borderColor: 'var(--win-border)',
          backgroundColor: 'var(--win-bg-subtle)',
        }}
      >
        <div
          role="tablist"
          aria-label="Customization scope"
          className="grid grid-cols-3 gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isGlobalScope}
            onClick={() => handleSelectScope('global')}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer"
            style={{
              backgroundColor: isGlobalScope ? 'var(--win-accent)' : 'var(--win-bg-card)',
              borderColor: isGlobalScope ? 'var(--win-accent)' : 'var(--win-border)',
              color: isGlobalScope ? 'var(--win-accent-contrast)' : 'var(--win-text-primary)',
            }}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>Global</span>
          </button>

          {APP_MODULES.map((mod) => {
            const selected = scope === mod.id;
            const eff = getEffectiveModuleStyle(data.customization, mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSelectScope(mod.id)}
                className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: selected ? 'var(--win-accent)' : 'var(--win-bg-card)',
                  borderColor: selected ? 'var(--win-accent)' : 'var(--win-border)',
                  color: selected ? 'var(--win-accent-contrast)' : 'var(--win-text-primary)',
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0 border border-white/40"
                  style={{
                    backgroundColor: selected
                      ? 'var(--win-accent-contrast)'
                      : eff.config.accentColor,
                  }}
                />
                <span className="truncate">{mod.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Customization Controls */}
      <div ref={scrollBodyRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Per-Feature Independence Toggle & Color Mode OR Global Mode */}
        {!isGlobalScope && moduleConfig ? (
          <section className="space-y-3">
            <div
              className="p-3 rounded-xl border space-y-2.5"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold"
                  style={{ color: 'var(--win-text-primary)' }}
                >
                  {activeFeatureDef?.shortName} Style Mode
                </span>
                <div
                  className="inline-flex items-center p-0.5 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--win-bg-layer)',
                    borderColor: 'var(--win-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setModuleFollowGlobal(scope, false)}
                    aria-pressed={!moduleConfig.followGlobal}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: !moduleConfig.followGlobal
                        ? 'var(--win-accent)'
                        : 'transparent',
                      color: !moduleConfig.followGlobal
                        ? 'var(--win-accent-contrast)'
                        : 'var(--win-text-secondary)',
                    }}
                  >
                    Custom
                  </button>
                  <button
                    type="button"
                    onClick={() => setModuleFollowGlobal(scope, true)}
                    aria-pressed={moduleConfig.followGlobal}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: moduleConfig.followGlobal
                        ? 'var(--win-accent)'
                        : 'transparent',
                      color: moduleConfig.followGlobal
                        ? 'var(--win-accent-contrast)'
                        : 'var(--win-text-secondary)',
                    }}
                  >
                    Follow Global
                  </button>
                </div>
              </div>

              <p className="text-[11px] leading-snug" style={{ color: 'var(--win-text-secondary)' }}>
                {moduleConfig.followGlobal
                  ? `${activeFeatureDef?.shortName} mirrors your Global theme. Pick any preset or color below to customize it independently.`
                  : `Changes here only affect ${activeFeatureDef?.shortName} — your other features stay untouched.`}
              </p>

              {/* Per-Feature Light / Dark Override */}
              <div className="pt-1 border-t space-y-1.5" style={{ borderColor: 'var(--win-border)' }}>
                <span
                  className="block text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--win-text-tertiary)' }}
                >
                  {activeFeatureDef?.shortName} Color Mode
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'global', label: 'Global', icon: Monitor },
                      { id: 'light', label: 'Light', icon: Sun },
                      { id: 'dark', label: 'Dark', icon: Moon },
                    ] as { id: ModuleColorMode; label: string; icon: typeof Sun }[]
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = moduleConfig.colorMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateModuleCustomization(scope, { colorMode: opt.id })}
                        aria-pressed={active}
                        className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? 'var(--win-accent-soft)'
                            : 'var(--win-bg-layer)',
                          borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                          color: active ? 'var(--win-accent-text)' : 'var(--win-text-secondary)',
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-2.5">
            <div
              className="p-3 rounded-xl border space-y-2.5"
              style={{
                backgroundColor: 'var(--win-bg-card)',
                borderColor: 'var(--win-border)',
              }}
            >
              <span
                className="block text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--win-text-tertiary)' }}
              >
                Global Color Mode
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'system', label: 'System', icon: Monitor },
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                  ] as { id: ThemePreference; label: string; icon: typeof Sun }[]
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = data.settings.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSettings({ theme: opt.id })}
                      aria-pressed={active}
                      className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? 'var(--win-accent-soft)'
                          : 'var(--win-bg-layer)',
                        borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                        color: active ? 'var(--win-accent-text)' : 'var(--win-text-secondary)',
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {independentCount > 0 && (
                <div
                  className="flex items-center justify-between gap-2 pt-2 border-t text-[11px]"
                  style={{ borderColor: 'var(--win-border)', color: 'var(--win-text-secondary)' }}
                >
                  <span>
                    {independentCount} of {APP_MODULES.length} features use custom styles
                  </span>
                  <button
                    type="button"
                    onClick={applyGlobalToAllModules}
                    className="font-semibold hover:underline shrink-0 cursor-pointer"
                    style={{ color: 'var(--win-accent-text)' }}
                  >
                    Apply to all
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Curated Theme Presets */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--win-accent-text)' }} />
              <span>Theme Presets</span>
            </h3>
            {displayedConfig.presetId === 'custom' && (
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: 'var(--win-accent-soft)',
                  color: 'var(--win-accent-text)',
                }}
              >
                Custom
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {THEME_PRESETS.map((preset) => {
              const active = displayedConfig.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.id)}
                  title={`${preset.name} — ${preset.tagline}`}
                  aria-pressed={active}
                  className="group relative flex flex-col rounded-xl border overflow-hidden text-left transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--win-bg-card)',
                    borderColor: active ? preset.config.accentColor : 'var(--win-border)',
                    boxShadow: active ? `0 0 0 1.5px ${preset.config.accentColor}` : 'none',
                  }}
                >
                  {/* Mini visual banner */}
                  <div
                    className="h-9 w-full relative flex items-end justify-between px-2 pb-1.5"
                    style={{
                      background: `linear-gradient(135deg, ${preset.config.accentColor} 0%, ${preset.config.secondaryColor} 100%)`,
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/75"
                        style={{ backgroundColor: preset.config.accentColor }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/75"
                        style={{ backgroundColor: preset.config.secondaryColor }}
                      />
                    </div>
                    {active && (
                      <span className="w-4 h-4 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-xs">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="px-2 py-1.5">
                    <div
                      className="text-[11px] font-semibold truncate"
                      style={{ color: 'var(--win-text-primary)' }}
                    >
                      {preset.name}
                    </div>
                    <div
                      className="text-[9.5px] truncate"
                      style={{ color: 'var(--win-text-tertiary)' }}
                    >
                      {preset.preferredColorMode === 'dark' ? 'Dark · ' : ''}
                      {preset.config.fontStyle === 'serif'
                        ? 'Serif'
                        : preset.config.fontStyle === 'mono'
                          ? 'Mono'
                          : preset.config.cardStyle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Primary Accent Color */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              Accent Color
            </h3>
            <span
              className="text-[10.5px] font-mono uppercase"
              style={{ color: 'var(--win-text-tertiary)' }}
            >
              {displayedConfig.accentColor}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_SWATCHES.map((swatch) => {
              const selected =
                displayedConfig.accentColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={`accent-${swatch.hex}`}
                  type="button"
                  onClick={() => handleStylePatch({ accentColor: swatch.hex })}
                  title={swatch.name}
                  aria-label={`Accent color ${swatch.name}`}
                  aria-pressed={selected}
                  className="w-6.5 h-6.5 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                  style={{
                    backgroundColor: swatch.hex,
                    boxShadow: selected
                      ? `0 0 0 2px var(--win-bg-layer), 0 0 0 4px ${swatch.hex}`
                      : 'inset 0 0 0 1px rgba(0,0,0,0.12)',
                  }}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                </button>
              );
            })}

            <label
              title="Pick any custom accent color"
              className="relative w-6.5 h-6.5 rounded-full border border-dashed flex items-center justify-center cursor-pointer overflow-hidden"
              style={{
                borderColor: 'var(--win-border-strong)',
                background:
                  'conic-gradient(#ef4444, #f59e0b, #10b981, #06b6d4, #6366f1, #ec4899, #ef4444)',
              }}
            >
              <input
                type="color"
                value={displayedConfig.accentColor}
                onChange={(e) => handleStylePatch({ accentColor: e.target.value })}
                aria-label="Custom accent color"
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Secondary / Highlight Color */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              Secondary &amp; Highlight
            </h3>
            <span
              className="text-[10.5px] font-mono uppercase"
              style={{ color: 'var(--win-text-tertiary)' }}
            >
              {displayedConfig.secondaryColor}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_SWATCHES.map((swatch) => {
              const selected =
                displayedConfig.secondaryColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={`secondary-${swatch.hex}`}
                  type="button"
                  onClick={() => handleStylePatch({ secondaryColor: swatch.hex })}
                  title={swatch.name}
                  aria-label={`Secondary color ${swatch.name}`}
                  aria-pressed={selected}
                  className="w-6.5 h-6.5 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                  style={{
                    backgroundColor: swatch.hex,
                    boxShadow: selected
                      ? `0 0 0 2px var(--win-bg-layer), 0 0 0 4px ${swatch.hex}`
                      : 'inset 0 0 0 1px rgba(0,0,0,0.12)',
                  }}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                </button>
              );
            })}

            <label
              title="Pick any custom secondary color"
              className="relative w-6.5 h-6.5 rounded-full border border-dashed flex items-center justify-center cursor-pointer overflow-hidden"
              style={{
                borderColor: 'var(--win-border-strong)',
                background:
                  'conic-gradient(#06b6d4, #6366f1, #ec4899, #f59e0b, #10b981, #06b6d4)',
              }}
            >
              <input
                type="color"
                value={displayedConfig.secondaryColor}
                onChange={(e) => handleStylePatch({ secondaryColor: e.target.value })}
                aria-label="Custom secondary color"
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Background / Canvas Style */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--win-text-secondary)' }}
            >
              Background &amp; Canvas
            </h3>

            <div className="flex items-center gap-1.5">
              <label
                title="Custom background tint color"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--win-bg-card)',
                  borderColor: displayedConfig.customBgTint
                    ? 'var(--win-accent)'
                    : 'var(--win-border)',
                  color: 'var(--win-text-secondary)',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{
                    backgroundColor: displayedConfig.customBgTint ?? displayedConfig.accentColor,
                  }}
                />
                <span>Tint</span>
                <input
                  type="color"
                  value={displayedConfig.customBgTint ?? displayedConfig.accentColor}
                  onChange={(e) => handleStylePatch({ customBgTint: e.target.value })}
                  aria-label="Custom background tint"
                  className="sr-only"
                />
              </label>

              {displayedConfig.customBgTint && (
                <button
                  type="button"
                  onClick={() => handleStylePatch({ customBgTint: null })}
                  className="text-[10.5px] font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--win-text-tertiary)' }}
                >
                  Auto
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {BACKGROUND_OPTIONS.map((opt) => {
              const active = displayedConfig.backgroundStyle === opt.id;
              const accent = displayedConfig.accentColor;
              const secondary = displayedConfig.secondaryColor;
              const previewBg =
                opt.id === 'solid'
                  ? 'var(--win-bg-canvas)'
                  : opt.id === 'gradient'
                    ? `linear-gradient(135deg, ${hexToRgba(accent, 0.28)} 0%, ${hexToRgba(secondary, 0.24)} 100%)`
                    : opt.id === 'glow'
                      ? `radial-gradient(circle at 20% 20%, ${hexToRgba(accent, 0.45)} 0%, transparent 60%), radial-gradient(circle at 80% 80%, ${hexToRgba(secondary, 0.42)} 0%, transparent 60%)`
                      : opt.id === 'dots'
                        ? `radial-gradient(${hexToRgba(accent, 0.55)} 1.2px, transparent 1.2px)`
                        : opt.id === 'grid'
                          ? `linear-gradient(to right, ${hexToRgba(accent, 0.28)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(accent, 0.28)} 1px, transparent 1px)`
                          : `linear-gradient(180deg, ${hexToRgba(displayedConfig.customBgTint ?? accent, 0.34)} 0%, ${hexToRgba(secondary, 0.18)} 100%)`;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStylePatch({ backgroundStyle: opt.id })}
                  aria-pressed={active}
                  className="flex flex-col rounded-xl border overflow-hidden text-left transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--win-bg-card)',
                    borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                    boxShadow: active ? '0 0 0 1px var(--win-accent)' : 'none',
                  }}
                >
                  <div
                    className="h-8 w-full border-b"
                    style={{
                      backgroundColor: 'var(--win-bg-canvas)',
                      backgroundImage: opt.id === 'solid' ? 'none' : previewBg,
                      backgroundSize:
                        opt.id === 'dots'
                          ? '8px 8px'
                          : opt.id === 'grid'
                            ? '10px 10px'
                            : 'auto',
                      borderColor: 'var(--win-border)',
                    }}
                  />
                  <span
                    className="px-2 py-1.5 text-[10.5px] font-semibold truncate"
                    style={{
                      color: active ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                    }}
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card / Surface Style */}
        <section className="space-y-2">
          <h3
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            Card Surface
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {CARD_OPTIONS.map((opt) => {
              const active = displayedConfig.cardStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStylePatch({ cardStyle: opt.id })}
                  aria-pressed={active}
                  className="px-3 py-2 rounded-xl border text-left transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
                    borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                  }}
                >
                  <div
                    className="text-xs font-semibold"
                    style={{
                      color: active ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                    }}
                  >
                    {opt.label}
                  </div>
                  <div className="text-[10.5px]" style={{ color: 'var(--win-text-tertiary)' }}>
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Corner Roundness */}
        <section className="space-y-2">
          <h3
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            Corner Roundness
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {CORNER_OPTIONS.map((opt) => {
              const active = displayedConfig.cornerStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStylePatch({ cornerStyle: opt.id })}
                  aria-pressed={active}
                  className="flex items-center justify-center gap-2 py-2 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
                    borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                    color: active ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 border-2 shrink-0"
                    style={{
                      borderRadius: opt.radius,
                      borderColor: active ? 'var(--win-accent)' : 'var(--win-text-tertiary)',
                    }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Font Style */}
        <section className="space-y-2 pb-2">
          <h3
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--win-text-secondary)' }}
          >
            Typography
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {FONT_OPTIONS.map((opt) => {
              const active = displayedConfig.fontStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStylePatch({ fontStyle: opt.id })}
                  aria-pressed={active}
                  className="flex flex-col items-center justify-center py-2 px-2 rounded-xl border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--win-accent-soft)' : 'var(--win-bg-card)',
                    borderColor: active ? 'var(--win-accent)' : 'var(--win-border)',
                    color: active ? 'var(--win-accent-text)' : 'var(--win-text-primary)',
                    fontFamily: opt.family,
                  }}
                >
                  <span className="text-sm font-bold leading-tight">Aa</span>
                  <span className="text-[10.5px] font-medium mt-0.5 truncate max-w-full">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Footer Quick Actions */}
      <div
        className="px-4 py-3 border-t shrink-0 flex items-center justify-between gap-2"
        style={{
          borderColor: 'var(--win-border)',
          backgroundColor: 'var(--win-bg-layer)',
        }}
      >
        {isGlobalScope ? (
          <>
            <button
              type="button"
              onClick={resetAllCustomization}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--win-border-strong)',
                color: 'var(--win-text-secondary)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
            <button
              type="button"
              onClick={applyGlobalToAllModules}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--win-accent)',
                color: 'var(--win-accent-contrast)',
              }}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Apply to All Features</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => resetModuleCustomization(scope)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium hover:bg-[var(--win-bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--win-border-strong)',
                color: 'var(--win-text-secondary)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset {activeFeatureDef?.shortName}</span>
            </button>
            <button
              type="button"
              onClick={() => copyModuleCustomizationToAll(scope)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-[var(--win-bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--win-accent)',
                backgroundColor: 'var(--win-accent-soft)',
                color: 'var(--win-accent-text)',
              }}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy to All</span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
