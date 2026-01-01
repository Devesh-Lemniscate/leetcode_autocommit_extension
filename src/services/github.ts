/**
 * GitHub REST API service for committing files
 */

import { GitHubConfig } from "./storage.js";
import { log, error } from "../utils/logger.js";

const GITHUB_API_BASE = "https://api.github.com";

interface GitHubFileResponse {
  sha: string;
  content: string;
}

interface CommitResult {
  success: boolean;
  error?: string;
  url?: string;
}

/**
 * Commits a file to the GitHub repository
 * Handles both creation and update (fetches SHA if file exists)
 */
export async function commitFile(
  config: GitHubConfig,
  path: string,
  content: string,
  commitMessage: string
): Promise<CommitResult> {
  const { username, repository, token } = config;
  const apiUrl = `${GITHUB_API_BASE}/repos/${username}/${repository}/contents/${path}`;
  
  try {
    // Check if file exists to get SHA for updates
    const existingFile = await getExistingFile(apiUrl, token);
    
    // Encode content to base64
    const encodedContent = btoa(unescape(encodeURIComponent(content)));
    
    // Skip if content is unchanged
    if (existingFile && existingFile.content) {
      const existingContent = existingFile.content.replace(/\n/g, "");
      if (existingContent === encodedContent) {
        await log("File content unchanged, skipping commit");
        return { success: true, url: `https://github.com/${username}/${repository}/blob/main/${path}` };
      }
    }
    
    const body: Record<string, string> = {
      message: commitMessage,
      content: encodedContent,
    };
    
    // Include SHA for updates
    if (existingFile?.sha) {
      body.sha = existingFile.sha;
      await log("Updating existing file with SHA:", existingFile.sha);
    } else {
      await log("Creating new file:", path);
    }
    
    const response = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "LeetCode-Sync-Extension",
      },
      body: JSON.stringify(body),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.message || `HTTP ${response.status}`;
      await error("GitHub API error:", errorMessage);
      return { success: false, error: errorMessage };
    }
    
    const result = await response.json();
    await log("File committed successfully:", result.content?.html_url);
    
    return {
      success: true,
      url: result.content?.html_url,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await error("Failed to commit file:", message);
    return { success: false, error: message };
  }
}

/**
 * Fetches existing file info from GitHub (for SHA retrieval)
 * Returns null if file doesn't exist
 */
async function getExistingFile(
  apiUrl: string,
  token: string
): Promise<GitHubFileResponse | null> {
  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "LeetCode-Sync-Extension",
      },
    });
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      return null;
    }
    
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Validates GitHub credentials by attempting to access the repository
 */
export async function validateCredentials(
  config: GitHubConfig
): Promise<{ valid: boolean; error?: string }> {
  const { username, repository, token } = config;
  const apiUrl = `${GITHUB_API_BASE}/repos/${username}/${repository}`;
  
  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "LeetCode-Sync-Extension",
      },
    });
    
    if (response.status === 401) {
      return { valid: false, error: "Invalid GitHub token" };
    }
    
    if (response.status === 404) {
      return { valid: false, error: "Repository not found" };
    }
    
    if (!response.ok) {
      return { valid: false, error: `GitHub API error: ${response.status}` };
    }
    
    return { valid: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    return { valid: false, error: message };
  }
}
