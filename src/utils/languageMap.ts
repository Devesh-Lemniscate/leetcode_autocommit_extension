/**
 * Language to file extension mapping
 */

export const languageExtensionMap: Record<string, string> = {
  "C++": "cpp",
  "C": "c",
  "Java": "java",
  "Python": "py",
  "Python3": "py",
  "JavaScript": "js",
  "TypeScript": "ts",
  "C#": "cs",
  "Ruby": "rb",
  "Swift": "swift",
  "Go": "go",
  "Scala": "scala",
  "Kotlin": "kt",
  "Rust": "rs",
  "PHP": "php",
  "Dart": "dart",
  "Racket": "rkt",
  "Erlang": "erl",
  "Elixir": "ex",
};

export function getFileExtension(language: string): string {
  return languageExtensionMap[language] || "txt";
}
