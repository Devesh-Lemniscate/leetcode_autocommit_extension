/**
 * Popup script for LeetCode Sync extension configuration
 */

import { 
  getGitHubConfig, 
  saveGitHubConfig, 
  getSettings, 
  saveSettings,
  GitHubConfig,
  Settings
} from "../src/services/storage.js";
import { validateCredentials } from "../src/services/github.js";

// DOM Elements
const form = document.getElementById("config-form") as HTMLFormElement;
const usernameInput = document.getElementById("username") as HTMLInputElement;
const repositoryInput = document.getElementById("repository") as HTMLInputElement;
const tokenInput = document.getElementById("token") as HTMLInputElement;
const autoSyncCheckbox = document.getElementById("auto-sync") as HTMLInputElement;
const debugLogsCheckbox = document.getElementById("debug-logs") as HTMLInputElement;
const validateBtn = document.getElementById("validate-btn") as HTMLButtonElement;
const statusDiv = document.getElementById("status") as HTMLDivElement;

/**
 * Initialize popup with saved configuration
 */
async function init(): Promise<void> {
  try {
    const [config, settings] = await Promise.all([
      getGitHubConfig(),
      getSettings(),
    ]);
    
    // Populate form fields
    usernameInput.value = config.username;
    repositoryInput.value = config.repository;
    tokenInput.value = config.token;
    autoSyncCheckbox.checked = settings.autoSync;
    debugLogsCheckbox.checked = settings.debugLogs;
  } catch (err) {
    showStatus("Failed to load configuration", "error");
  }
}

/**
 * Save configuration when form is submitted
 */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const config: GitHubConfig = {
    username: usernameInput.value.trim(),
    repository: repositoryInput.value.trim(),
    token: tokenInput.value.trim(),
  };
  
  const settings: Settings = {
    autoSync: autoSyncCheckbox.checked,
    debugLogs: debugLogsCheckbox.checked,
  };
  
  try {
    await Promise.all([
      saveGitHubConfig(config),
      saveSettings(settings),
    ]);
    
    showStatus("Configuration saved!", "success");
  } catch (err) {
    showStatus("Failed to save configuration", "error");
  }
});

/**
 * Validate GitHub credentials
 */
validateBtn.addEventListener("click", async () => {
  const config: GitHubConfig = {
    username: usernameInput.value.trim(),
    repository: repositoryInput.value.trim(),
    token: tokenInput.value.trim(),
  };
  
  if (!config.username || !config.repository || !config.token) {
    showStatus("Please fill in all fields", "error");
    return;
  }
  
  validateBtn.disabled = true;
  validateBtn.textContent = "Validating...";
  
  try {
    const result = await validateCredentials(config);
    
    if (result.valid) {
      showStatus("✓ Credentials are valid!", "success");
    } else {
      showStatus(`✗ ${result.error}`, "error");
    }
  } catch (err) {
    showStatus("Validation failed", "error");
  } finally {
    validateBtn.disabled = false;
    validateBtn.textContent = "Validate";
  }
});

/**
 * Show status message
 */
function showStatus(message: string, type: "success" | "error"): void {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  
  // Auto-hide after delay
  setTimeout(() => {
    statusDiv.className = "status hidden";
  }, 4000);
}

// Initialize on load
init();
