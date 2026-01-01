/**
 * File builder for GitHub commits
 * Formats files as Leetcode-{number}.{ext} with date-based commit messages
 */

export interface FileInfo {
  path: string;
  content: string;
  commitMessage: string;
}

export interface ProblemData {
  title: string;
  problemSlug: string;
  problemNumber: number;
  language: string;
  code: string;
  isPotd: boolean;
}

/**
 * Language to file extension mapping with case variations
 */
const LANGUAGE_EXTENSION_MAP: Record<string, string> = {
  "C++": "cpp",
  "cpp": "cpp",
  "c++": "cpp",
  "C": "c",
  "Java": "java",
  "java": "java",
  "Python": "py",
  "python": "py",
  "Python3": "py",
  "python3": "py",
  "JavaScript": "js",
  "javascript": "js",
  "TypeScript": "ts",
  "typescript": "ts",
  "C#": "cs",
  "csharp": "cs",
  "Ruby": "rb",
  "ruby": "rb",
  "Swift": "swift",
  "swift": "swift",
  "Go": "go",
  "go": "go",
  "golang": "go",
  "Scala": "scala",
  "scala": "scala",
  "Kotlin": "kt",
  "kotlin": "kt",
  "Rust": "rs",
  "rust": "rs",
  "PHP": "php",
  "php": "php",
  "Dart": "dart",
  "dart": "dart",
  "Racket": "rkt",
  "Erlang": "erl",
  "Elixir": "ex",
  "MySQL": "sql",
  "mysql": "sql",
  "MS SQL Server": "sql",
  "Oracle": "sql",
  "PostgreSQL": "sql",
};

function getFileExtension(language: string): string {
  // Try exact match first
  if (LANGUAGE_EXTENSION_MAP[language]) {
    return LANGUAGE_EXTENSION_MAP[language];
  }
  // Try lowercase
  const lower = language.toLowerCase();
  if (LANGUAGE_EXTENSION_MAP[lower]) {
    return LANGUAGE_EXTENSION_MAP[lower];
  }
  // Try partial match for C++
  if (language.includes("+")) {
    return "cpp";
  }
  return "txt";
}

/**
 * Month names for commit messages
 */
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

/**
 * Builds file information for GitHub commit
 */
export function buildFileInfo(data: ProblemData): FileInfo {
  const extension = getFileExtension(data.language);
  
  // Filename: Leetcode-{number}.{ext}
  const filename = `Leetcode-${data.problemNumber}.${extension}`;
  
  // Store in root
  const path = filename;
  
  // Build file content with header comment
  const header = buildHeader(data, extension);
  const content = `${header}\n${data.code}`;
  
  // Build commit message based on POTD status
  const commitMessage = buildCommitMessage(data.isPotd);
  
  return { path, content, commitMessage };
}

/**
 * Builds commit message with date
 * POTD: "POTD-DD Month_Name YYYY"
 * Regular: "DD Month_Name YYYY"
 */
function buildCommitMessage(isPotd: boolean): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = MONTH_NAMES[now.getMonth()];
  const year = now.getFullYear();
  
  if (isPotd) {
    return `POTD-${day} ${month} ${year}`;
  } else {
    return `${day} ${month} ${year}`;
  }
}

/**
 * Builds a header comment for the solution file
 */
function buildHeader(data: ProblemData, extension: string): string {
  const potdLabel = data.isPotd ? " (POTD)" : "";
  
  // Python uses triple quotes
  if (extension === "py") {
    return `"""
Problem ${data.problemNumber}: ${data.title}${potdLabel}
Language: ${data.language}
"""`;
  }
  
  // C-style comments for most languages
  return `/*
 * Problem ${data.problemNumber}: ${data.title}${potdLabel}
 * Language: ${data.language}
 */`;
}
