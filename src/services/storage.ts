/**
 * Chrome storage service for extension configuration
 */

export interface GitHubConfig {
  username: string;
  repository: string;
  token: string;
}

export interface Settings {
  autoSync: boolean;
  debugLogs: boolean;
}

export interface StorageData {
  github: GitHubConfig;
  settings: Settings;
}

const DEFAULT_SETTINGS: Settings = {
  autoSync: true,
  debugLogs: false,
};

const DEFAULT_GITHUB_CONFIG: GitHubConfig = {
  username: "",
  repository: "",
  token: "",
};

/**
 * Get GitHub configuration from storage
 */
export async function getGitHubConfig(): Promise<GitHubConfig> {
  const result = await chrome.storage.local.get("github");
  return result.github || DEFAULT_GITHUB_CONFIG;
}

/**
 * Save GitHub configuration to storage
 */
export async function saveGitHubConfig(config: GitHubConfig): Promise<void> {
  await chrome.storage.local.set({ github: config });
}

/**
 * Get extension settings from storage
 */
export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...result.settings };
}

/**
 * Save extension settings to storage
 */
export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ settings });
}

/**
 * Check if GitHub configuration is complete
 */
export async function isConfigured(): Promise<boolean> {
  const config = await getGitHubConfig();
  return !!(config.username && config.repository && config.token);
}

/**
 * Get all storage data
 */
export async function getAllData(): Promise<StorageData> {
  const [github, settings] = await Promise.all([
    getGitHubConfig(),
    getSettings(),
  ]);
  return { github, settings };
}
