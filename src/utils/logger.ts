/**
 * Centralized logging utility with debug toggle support
 */

import { getSettings } from "../services/storage.js";

const PREFIX = "[LeetCode Sync]";

export async function log(...args: unknown[]): Promise<void> {
  const settings = await getSettings();
  if (settings.debugLogs) {
    console.log(PREFIX, ...args);
  }
}

export async function error(...args: unknown[]): Promise<void> {
  // Always log errors regardless of debug setting
  console.error(PREFIX, ...args);
}

// Synchronous versions for use in contexts where async isn't ideal
export function logSync(...args: unknown[]): void {
  console.log(PREFIX, ...args);
}

export function errorSync(...args: unknown[]): void {
  console.error(PREFIX, ...args);
}
