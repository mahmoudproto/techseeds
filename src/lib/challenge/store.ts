/**
 * Where challenge entries are kept. In this first version everything stays in the
 * browser (localStorage), so nothing about a family leaves the device.
 * Swap these functions for server calls when real parent accounts are added.
 */

import { addDays, weekDays, weekStart, type ChildLog } from './points';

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

export function loadSession(): string | null {
  return read<string | null>(`${PREFIX}:session`, null);
}

export function saveSession(accountId: string | null) {
  write(`${PREFIX}:session`, accountId);
}

/**
 * Test data only: fills last week for the first test child, so the preview
 * shows an opened surprise box straight away.
 */
export function seedTestWeek(accountId: string, kidId: string, today: string) {
  if (Object.keys(loadLog(accountId, kidId)).length > 0) return;
  const lastWeek = weekDays(addDays(weekStart(today), -7));
  const log: ChildLog = {};
  lastWeek.forEach((day, i) => {
    log[day] = { bedtime: 'met', games: i === 4 ? 'missed' : 'met', social: 'met' };
  });
  saveLog(accountId, kidId, log);
}
