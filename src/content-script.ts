/**
 * Content script for LeetCode submission detection
 * Runs on LeetCode problem pages and detects accepted submissions
 */

// ============ LANGUAGE MAPPING ============

const LANGUAGE_EXTENSION_MAP: Record<string, string> = {
  "C++": "cpp", "cpp": "cpp", "c++": "cpp", "Cpp": "cpp", "CPP": "cpp",
  "C": "c",
  "Java": "java", "java": "java",
  "Python": "py", "python": "py", "Python3": "py", "python3": "py",
  "JavaScript": "js", "javascript": "js", "Javascript": "js",
  "TypeScript": "ts", "typescript": "ts",
  "C#": "cs", "csharp": "cs",
  "Ruby": "rb", "Swift": "swift", "Go": "go", "golang": "go",
  "Scala": "scala", "Kotlin": "kt", "Rust": "rs", "PHP": "php",
  "Dart": "dart", "MySQL": "sql",
};

function getExtension(language: string): string {
  if (LANGUAGE_EXTENSION_MAP[language]) return LANGUAGE_EXTENSION_MAP[language];
  const lower = language.toLowerCase().trim();
  for (const [key, ext] of Object.entries(LANGUAGE_EXTENSION_MAP)) {
    if (key.toLowerCase() === lower) return ext;
  }
  if (language.includes("+")) return "cpp";
  return "txt";
}

// ============ UTILITIES ============

function extractProblemSlug(url: string): string | null {
  const match = url.match(/\/problems\/([a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : null;
}

// ============ MAIN CONTENT SCRIPT ============

let lastProcessedSubmission: string | null = null;
let lastProcessedTime: number = 0;

function init(): void {
  console.log("[LeetCode Sync] Content script loaded v3");
  
  if (isContestPage()) {
    console.log("[LeetCode Sync] Contest detected, auto-sync disabled");
    return;
  }
  
  observeSubmissions();
}

function isContestPage(): boolean {
  return window.location.href.includes("/contest/") || window.location.href.includes("/contests/");
}

function observeSubmissions(): void {
  const observer = new MutationObserver(() => {
    checkForAcceptedSubmission();
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
}

function checkForAcceptedSubmission(): void {
  const submissionResult = document.querySelector('[data-e2e-locator="submission-result"]');
  if (submissionResult?.textContent?.toLowerCase().includes("accepted")) {
    if (isActualSubmission()) {
      handleAcceptedSubmission();
    }
  }
}

function isActualSubmission(): boolean {
  const pageText = document.body.innerText;
  return pageText.includes("Beats") && (/\d+\s*ms/.test(pageText) || /\d+(\.\d+)?\s*MB/.test(pageText));
}

async function handleAcceptedSubmission(): Promise<void> {
  try {
    if (isContestPage()) return;
    
    const problemSlug = extractProblemSlug(window.location.href);
    if (!problemSlug) return;
    
    const now = Date.now();
    if (lastProcessedSubmission === problemSlug && (now - lastProcessedTime) < 30000) {
      return;
    }
    
    const title = extractProblemTitle();
    const problemNumber = extractProblemNumber();
    const language = extractLanguage();
    const isPotd = detectPotd();
    
    // Get full code via background script (which has access to page context)
    console.log("[LeetCode Sync] Requesting code from background...");
    const code = await getCodeViaBackground();
    
    if (!code) {
      console.error("[LeetCode Sync] Failed to get code from background, trying fallback...");
    }
    
    // Fallback to visible lines if background method failed
    const finalCode = code || getVisibleCode();
    
    console.log("[LeetCode Sync] Code obtained, length:", finalCode?.length || 0);
    
    if (!title || !finalCode || !language || !problemNumber) {
      console.error("[LeetCode Sync] Missing data:", {
        title: !!title,
        code: finalCode ? finalCode.length : 0,
        language,
        problemNumber,
      });
      return;
    }
    
    const ext = getExtension(language);
    console.log("[LeetCode Sync] Sending submission:", {
      title, problemNumber, language, extension: ext, isPotd, codeLength: finalCode.length
    });
    
    lastProcessedSubmission = problemSlug;
    lastProcessedTime = now;
    
    chrome.runtime.sendMessage({
      type: "ACCEPTED_SUBMISSION",
      payload: { title, problemSlug, problemNumber, language, code: finalCode, isPotd, isContest: false },
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error("[LeetCode Sync] Send error:", chrome.runtime.lastError.message);
      } else {
        console.log("[LeetCode Sync] Response:", response);
      }
    });
    
  } catch (err) {
    console.error("[LeetCode Sync] Error:", err);
  }
}

/**
 * Get code via background script (uses chrome.scripting.executeScript with world: MAIN)
 */
function getCodeViaBackground(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "GET_CODE" }, (response) => {
      if (chrome.runtime.lastError) {
        console.error("[LeetCode Sync] GET_CODE error:", chrome.runtime.lastError.message);
        resolve(null);
      } else {
        console.log("[LeetCode Sync] GET_CODE response:", response?.code ? `${response.code.length} chars` : "null");
        resolve(response?.code || null);
      }
    });
  });
}

/**
 * Fallback: Get visible lines from DOM
 */
function getVisibleCode(): string | null {
  const viewLines = document.querySelectorAll('.view-lines .view-line');
  if (viewLines.length > 0) {
    const lines: string[] = [];
    viewLines.forEach(line => lines.push(line.textContent || ""));
    console.log("[LeetCode Sync] Fallback: visible lines only, count:", viewLines.length);
    return lines.join("\n");
  }
  return null;
}

function extractProblemNumber(): number | null {
  const titleEl = document.querySelector('[data-cy="question-title"], .text-title-large, h1');
  if (titleEl?.textContent) {
    const match = titleEl.textContent.match(/^(\d+)\./);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

function detectPotd(): boolean {
  const text = document.body.innerText.toLowerCase();
  return text.includes("daily challenge") || text.includes("daily question");
}

function extractProblemTitle(): string | null {
  const el = document.querySelector('[data-cy="question-title"], .text-title-large, h1');
  if (el?.textContent) {
    return el.textContent.trim().replace(/^\d+\.\s*/, "");
  }
  return null;
}

/**
 * Extract language
 */
function extractLanguage(): string | null {
  // Method 1: Look for language in buttons
  const allButtons = document.querySelectorAll('button');
  for (const btn of allButtons) {
    const text = btn.textContent?.trim() || "";
    if (/^(C\+\+|Java|Python|Python3|JavaScript|TypeScript|C#|Go|Ruby|Swift|Kotlin|Rust|Scala|PHP|C)$/.test(text)) {
      return text;
    }
  }
  
  // Method 2: Monaco's data-mode-id
  const modeElement = document.querySelector('[data-mode-id]');
  if (modeElement) {
    const modeId = modeElement.getAttribute('data-mode-id');
    if (modeId) {
      const modeMap: Record<string, string> = {
        "cpp": "C++", "c": "C", "java": "Java", "python": "Python3",
        "javascript": "JavaScript", "typescript": "TypeScript",
        "csharp": "C#", "go": "Go", "rust": "Rust",
      };
      if (modeMap[modeId]) return modeMap[modeId];
      return modeId;
    }
  }
  
  // Method 3: Infer from code
  const codeText = document.querySelector('.view-lines')?.textContent || "";
  if (codeText.includes("#include") && codeText.includes("vector")) return "C++";
  if (codeText.includes("public class")) return "Java";
  if (codeText.includes("def ") && codeText.includes(":")) return "Python3";
  
  return null;
}

// Initialize
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
