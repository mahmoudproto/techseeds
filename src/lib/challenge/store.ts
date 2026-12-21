/**
 * Where challenge entries are kept. In this first version everything stays in the
 * browser (localStorage), so nothing about a family leaves the device.
 * Swap these functions for server calls when real parent accounts are added.
 */

import type { ChildLog } from './points';
import type { ChallengeAccount } from './content';

const PREFIX = 'ts-challenge:v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the page still works, it just forgets on reload.
  }
}

export function loadLog(accountId: string, kidId: string): ChildLog {
  return read<ChildLog>(`${PREFIX}:log:${accountId}:${kidId}`, {});
}

export function saveLog(accountId: string, kidId: string, log: ChildLog) {
  write(`${PREFIX}:log:${accountId}:${kidId}`, log);
}

/**
 * Days a parent changed but has not saved to the sheet yet. Kept on the device so a
 * reload or a closed tab never loses them; they go to the sheet only when Save is pressed.
 */
export function loadPending(accountId: string, kidId: string): ChildLog {
  return read<ChildLog>(`${PREFIX}:pending:${accountId}:${kidId}`, {});
}

export function savePending(accountId: string, kidId: string, pending: ChildLog) {
  write(`${PREFIX}:pending:${accountId}:${kidId}`, Object.keys(pending).length ? pending : null);
}

/** A test account is saved by its id; a sheet account is saved whole, so a reload skips the login. */
export function loadSession(): string | ChallengeAccount | null {
  return read<string | ChallengeAccount | null>(`${PREFIX}:session`, null);
}

export function saveSession(account: string | ChallengeAccount | null) {
  write(`${PREFIX}:session`, account);
}
