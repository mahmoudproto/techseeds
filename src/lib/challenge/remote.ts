/**
 * Talks to /api/challenge, which forwards to the Google Sheets script.
 * When the sheets are not connected yet the route answers 503 and the page
 * keeps working with the test accounts and the browser's own storage.
 */

import type { ChildLog, DayLog } from './points';
import type { ChallengeKid } from './content';

export type RemoteResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'off' }
  | { status: 'login' }
  | { status: 'error' };

async function call<T>(body: Record<string, unknown>): Promise<RemoteResult<T>> {
  try {
    const response = await fetch('/api/challenge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 503) return { status: 'off' };
    if (response.status === 401) return { status: 'login' };
    const data = (await response.json().catch(() => null)) as (T & { ok?: boolean }) | null;
    if (!response.ok || !data?.ok) return { status: 'error' };
    return { status: 'ok', data };
  } catch {
    return { status: 'error' };
  }
}

export interface Credentials {
  /** A parent's phone, or a child's or teacher's username. */
  login: string;
  code: string;
}

export type Role = 'parent' | 'child' | 'teacher';

/** Points a teacher added (positive) or took away (negative). */
export interface TeacherPoints {
  at: string;
  points: number;
  reason: string;
  by: string;
  id?: string;
}

export function remoteLogin(c: Credentials) {
  return call<{ role: Role; classes?: string[]; family: { id: string; kids: ChallengeKid[] } }>({ action: 'login', ...c });
}

export function remoteLoad(c: Credentials, kid: ChallengeKid) {
  return call<{ log: ChildLog; extra?: TeacherPoints[] }>({ action: 'load', ...c, kid: kid.id, family: kid.family ?? '' });
}

/** A teacher's whole class: days and teacher points, keyed by "family/kid". */
export function remoteClass(c: Credentials) {
  return call<{ logs: Record<string, ChildLog>; extras: Record<string, TeacherPoints[]> }>({ action: 'class', ...c });
}

export function remoteAdjust(c: Credentials, kid: ChallengeKid, points: number, reason: string) {
  return call<{ ok: true; id?: string }>({ action: 'adjust', ...c, kid: kid.id, family: kid.family ?? '', points, reason });
}

export function remoteUndo(c: Credentials, kid: ChallengeKid, id: string) {
  return call<{ ok: true }>({ action: 'undo', ...c, kid: kid.id, family: kid.family ?? '', id });
}

export function kidKey(kid: ChallengeKid): string {
  return `${kid.family ?? ''}/${kid.id}`;
}

export function remoteSave(c: Credentials, kid: ChallengeKid, date: string, day: DayLog) {
  return call<{ ok: true }>({ action: 'save', ...c, kid: kid.id, family: kid.family ?? '', date, day });
}
