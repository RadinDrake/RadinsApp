import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  configureGpuAcceleration,
  HARDWARE_GPU_ENV_VAR,
  shouldDisableHardwareAcceleration,
} from '../electron/gpu';

describe('Linux GPU hardware acceleration configuration', () => {
  it('disables hardware acceleration on Linux by default', () => {
    expect(shouldDisableHardwareAcceleration('linux', {})).toBe(true);
    expect(shouldDisableHardwareAcceleration('linux', { [HARDWARE_GPU_ENV_VAR]: '0' })).toBe(true);
    expect(shouldDisableHardwareAcceleration('linux', { [HARDWARE_GPU_ENV_VAR]: '' })).toBe(true);
  });

  it('allows opting into hardware GPU on Linux with RADINS_APP_HARDWARE_GPU=1', () => {
    expect(shouldDisableHardwareAcceleration('linux', { [HARDWARE_GPU_ENV_VAR]: '1' })).toBe(false);
  });

  it('keeps hardware acceleration enabled on non-Linux platforms', () => {
    expect(shouldDisableHardwareAcceleration('win32', {})).toBe(false);
    expect(shouldDisableHardwareAcceleration('darwin', {})).toBe(false);
  });

  it('invokes app.disableHardwareAcceleration only when Linux fallback applies', () => {
    const linuxApp = { disableHardwareAcceleration: vi.fn() };
    expect(configureGpuAcceleration(linuxApp, 'linux', {})).toBe(true);
    expect(linuxApp.disableHardwareAcceleration).toHaveBeenCalledTimes(1);

    const optInApp = { disableHardwareAcceleration: vi.fn() };
    expect(
      configureGpuAcceleration(optInApp, 'linux', { [HARDWARE_GPU_ENV_VAR]: '1' }),
    ).toBe(false);
    expect(optInApp.disableHardwareAcceleration).not.toHaveBeenCalled();

    const winApp = { disableHardwareAcceleration: vi.fn() };
    expect(configureGpuAcceleration(winApp, 'win32', {})).toBe(false);
    expect(winApp.disableHardwareAcceleration).not.toHaveBeenCalled();
  });

  it('does not pass --ozone-platform-hint=auto in package.json launch scripts', () => {
    const pkgPath = path.resolve(__dirname, '..', 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
      scripts: Record<string, string>;
    };

    expect(pkg.scripts['dev:electron']).not.toContain('--ozone-platform-hint=auto');
    expect(pkg.scripts.start).not.toContain('--ozone-platform-hint=auto');
  });
});
