export interface BuildInfo {
  id: string;
  builtAt: string;
}

export const buildInfo: BuildInfo = {
  id: __BUILD_COMMIT__ ?? `local ${__BUILD_TIME__}`,
  builtAt: __BUILD_TIME__,
};
