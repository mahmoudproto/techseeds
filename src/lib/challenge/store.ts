/**
 * Where challenge entries are kept. In this first version everything stays in the
 * browser (localStorage), so nothing about a family leaves the device.
 * Swap these functions for server calls when real parent accounts are added.
 */

import { addDays, weekDays, weekStart, type ChildLog } from './points';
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

/** A test account is saved by its id; a sheet account is saved whole, so a reload skips the login. */
export function loadSession(): string | ChallengeAccount | null {
  return read<string | ChallengeAccount | null>(`${PREFIX}:session`, null);
}

export function saveSession(account: string | ChallengeAccount | null) {
  write(`${PREFIX}:session`, account);
}

/**
 * Test data only: fills last week, and this week up to yesterday, for the first
 * test child, so the preview shows an opened box and a streak in progress.
 * Each week is filled only if nothing was logged in it yet.
 */
export function seedTestWeek(accountId: string, kidId: string, today: string) {
  const log = loadLog(accountId, kidId);
  const empty = (days: string[]) => days.every((d) => !log[d]);
  const lastWeek = weekDays(addDays(weekStart(today), -7));
  if (empty(lastWeek)) {
    lastWeek.forEach((day, i) => {
      log[day] = { bedtime: 'met', games: i === 4 ? 'missed' : 'met', social: 'met' };
    });
  }
  const thisWeek = weekDays(weekStart(today)).filter((d) => d < today);
  if (empty(thisWeek)) {
    thisWeek.forEach((day, i) => {
      // Fri-Mon kept in full; Tuesday misses one rule, so the second link stays dim.
      log[day] = { bedtime: 'met', games: 'met', social: i === 4 ? 'missed' : 'met' };
    });
  }
  saveLog(accountId, kidId, log);
}
