/**
 * Returns a child process environment object without `npm_config_cache_dir`,
 * which Vercel or older tooling injects and npm v10+/v11 warns about.
 */
export function getCleanNpmEnv(baseEnv = process.env) {
  const cleanEnv = { ...baseEnv };
  const legacyCacheDir =
    cleanEnv.npm_config_cache_dir || cleanEnv.NPM_CONFIG_CACHE_DIR;

  if (legacyCacheDir && !cleanEnv.npm_config_cache && !cleanEnv.NPM_CONFIG_CACHE) {
    cleanEnv.npm_config_cache = legacyCacheDir;
  }

  delete cleanEnv.npm_config_cache_dir;
  delete cleanEnv.NPM_CONFIG_CACHE_DIR;
  return cleanEnv;
}
