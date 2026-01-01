/**
 * Background service worker for LeetCode Sync extension
 * Handles messages from content script and commits to GitHub
 */

import { ExtensionMessage, MessageResponse } from "./types/messages.js";
import { getGitHubConfig, getSettings, isConfigured } from "./services/storage.js";
import { commitFile } from "./services/github.js";
import { buildFileInfo } from "./utils/fileBuilder.js";
import { log, error } from "./utils/logger.js";

// Listen for messages from content script
chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage | { type: string; tabId?: number },
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: MessageResponse | { code: string | null }) => void
  ) => {
    // Handle GET_CODE message specially
    if (message.type === "GET_CODE") {
      const tabId = sender.tab?.id;
      if (tabId) {
        getCodeFromTab(tabId)
          .then((code) => sendResponse({ code }))
          .catch(() => sendResponse({ code: null }));
      } else {
        sendResponse({ code: null });
      }
      return true;
    }
    
    // Handle other messages asynchronously
    handleMessage(message as ExtensionMessage)
      .then(sendResponse)
      .catch((err) => {
        error("Message handling error:", err);
        sendResponse({ success: false, error: err.message });
      });
    
    // Return true to indicate async response
    return true;
  }
);

/**
 * Get code from Monaco editor in the page context
 */
async function getCodeFromTab(tabId: number): Promise<string | null> {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      world: "MAIN", // Execute in page context to access Monaco
      func: () => {
        try {
          // Try to access Monaco editor
          const win = window as any;
          if (win.monaco && win.monaco.editor) {
            const editors = win.monaco.editor.getEditors();
            if (editors && editors.length > 0) {
              for (const editor of editors) {
                const model = editor.getModel();
                if (model) {
                  const code = model.getValue();
                  if (code && code.trim().length > 10) {
                    return code;
                  }
                }
              }
            }
          }
          
          // Fallback: Try to find editor via React
          const editorContainer = document.querySelector('.monaco-editor');
          if (editorContainer) {
            const fiberKey = Object.keys(editorContainer).find(k => k.startsWith('__reactFiber$'));
            if (fiberKey) {
              let fiber = (editorContainer as any)[fiberKey];
              for (let i = 0; i < 30 && fiber; i++) {
                const state = fiber.memoizedState;
                const props = fiber.memoizedProps;
                if (state?.editor?.getValue) {
                  const code = state.editor.getValue();
                  if (code && code.length > 10) return code;
                }
                if (props?.editor?.getValue) {
                  const code = props.editor.getValue();
                  if (code && code.length > 10) return code;
                }
                fiber = fiber.return;
              }
            }
          }
          
          return null;
        } catch (e) {
          console.error("[LeetCode Sync BG] Error in page context:", e);
          return null;
        }
      },
    });
    
    if (results && results.length > 0 && results[0].result) {
      return results[0].result;
    }
    return null;
  } catch (e) {
    console.error("[LeetCode Sync BG] executeScript error:", e);
    return null;
  }
}

/**
 * Handle incoming messages from content script
 */
async function handleMessage(message: ExtensionMessage): Promise<MessageResponse> {
  await log("Received message:", message.type);
  
  switch (message.type) {
    case "ACCEPTED_SUBMISSION":
      return handleAcceptedSubmission(message.payload);
    default:
      return { success: false, error: "Unknown message type" };
  }
}

/**
 * Handle accepted submission by committing to GitHub
 */
async function handleAcceptedSubmission(payload: {
  title: string;
  problemSlug: string;
  problemNumber: number;
  language: string;
  code: string;
  isPotd: boolean;
  isContest: boolean;
}): Promise<MessageResponse> {
  await log("Processing accepted submission:", payload.title);
  
  // Skip if this is a contest submission
  if (payload.isContest) {
    await log("Contest submission detected, skipping commit");
    return { 
      success: true, 
      skipped: true, 
      reason: "Contest submissions are not synced" 
    };
  }
  
  // Check if extension is configured
  const configured = await isConfigured();
  if (!configured) {
    await error("Extension not configured");
    return { success: false, error: "GitHub credentials not configured. Please set up the extension." };
  }
  
  // Check if auto-sync is enabled
  const settings = await getSettings();
  if (!settings.autoSync) {
    await log("Auto-sync disabled, skipping commit");
    return { success: true, skipped: true, reason: "Auto-sync is disabled" };
  }
  
  // Get GitHub configuration
  const config = await getGitHubConfig();
  
  // Build file information
  const fileInfo = buildFileInfo({
    title: payload.title,
    problemSlug: payload.problemSlug,
    problemNumber: payload.problemNumber,
    language: payload.language,
    code: payload.code,
    isPotd: payload.isPotd,
  });
  
  await log("Committing file:", fileInfo.path, "Message:", fileInfo.commitMessage);
  
  // Commit to GitHub
  const result = await commitFile(
    config,
    fileInfo.path,
    fileInfo.content,
    fileInfo.commitMessage
  );
  
  if (result.success) {
    await log("Successfully committed:", result.url);
    // Show notification on success
    showNotification(
      payload.isPotd ? "🌟 POTD Synced!" : "✅ Solution Synced!", 
      `Leetcode-${payload.problemNumber} committed to GitHub`
    );
    return { success: true };
  } else {
    await error("Failed to commit:", result.error);
    return { success: false, error: result.error };
  }
}

/**
 * Show a browser notification
 */
function showNotification(title: string, message: string): void {
  // Check if notifications are supported
  if (!chrome.notifications) {
    return;
  }
  
  chrome.notifications.create({
    type: "basic",
    iconUrl: chrome.runtime.getURL("assets/icon128.png"),
    title,
    message,
  });
}

// Log when service worker starts
log("Background service worker started");
