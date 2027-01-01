export const HARDWARE_GPU_ENV_VAR = 'RADINS_APP_HARDWARE_GPU';

export function shouldDisableHardwareAcceleration(
  platform: string = process.platform,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return platform === 'linux' && env[HARDWARE_GPU_ENV_VAR] !== '1';
}

export function configureGpuAcceleration(
  appLike: { disableHardwareAcceleration: () => void },
  platform: string = process.platform,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (shouldDisableHardwareAcceleration(platform, env)) {
    appLike.disableHardwareAcceleration();
    return true;
  }
  return false;
}
