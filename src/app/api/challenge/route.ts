import { NextResponse } from 'next/server';
import { TEACHER_POINTS_MAX } from '@/lib/challenge/points';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 4_000;
// A whole class's days can be a big answer; the request itself stays small.
const TIMEOUT_MS = 15000;
const MARKS = new Set(['met', 'missed']);
const RULES = ['bedtime', 'games', 'social'] as const;

/**
 * Spaces dropped; letters and digits (Arabic digits too) plus _ - . allowed, so a login
 * like test_parent works; at most 40 characters.
 */
function cleanLogin(value: unknown): string {
  const text = String(value ?? '').replace(/\s+/g, '');
  return /^[\p{L}\p{N}_.\-]{1,40}$/u.test(text) ? text : '';
}

function bad(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

/**
 * The parents' challenge talks to the two Google Sheets through this route, so the
 * Apps Script address and secret never reach the browser. Without
 * CHALLENGE_WEBHOOK_URL it answers 503 and the page falls back to its test accounts.
 */
export async function POST(request: Request) {
  const url = process.env.CHALLENGE_WEBHOOK_URL;
  if (!url) return bad('not-configured', 503);

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return bad('too large');
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return bad('invalid body');
    body = parsed as Record<string, unknown>;
  } catch {
    return bad('invalid body');
  }

  const action = body.action;
  if (!['login', 'load', 'save', 'class', 'adjust', 'undo'].includes(String(action))) return bad('action');
  // A parent's phone, or a child's or teacher's username; codes can mix digits and letters.
  const login = cleanLogin(body.login ?? body.phone);
  const code = cleanLogin(body.code);
  if (!login || !code) return bad('login', 401);

  const payload: Record<string, unknown> = { action, login, code, secret: process.env.CHALLENGE_WEBHOOK_SECRET ?? '' };
  if (action !== 'login' && action !== 'class') {
    const kid = String(body.kid ?? '');
    const family = String(body.family ?? '');
    if (!/^[\w-]{1,20}$/.test(kid)) return bad('kid');
    if (!/^[\w-]{0,20}$/.test(family)) return bad('kid');
    payload.kid = kid;
    if (family) payload.family = family;
  }
  if (action === 'undo') {
    const id = String(body.id ?? '');
    if (!/^[\w-]{8,64}$/.test(id)) return bad('id');
    payload.id = id;
  }
  if (action === 'adjust') {
    const points = Number(body.points);
    if (!Number.isInteger(points) || points === 0 || Math.abs(points) > TEACHER_POINTS_MAX) return bad('points');
    payload.points = points;
    payload.reason = String(body.reason ?? '')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, 100);
  }
  if (action === 'save') {
    const date = String(body.date ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad('date');
    const raw = (body.day ?? {}) as Record<string, unknown>;
    const day: Record<string, string> = {};
    for (const rule of RULES) {
      const mark = raw[rule];
      if (typeof mark === 'string' && MARKS.has(mark)) day[rule] = mark;
    }
    payload.date = date;
    payload.day = day;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!data) return bad('sheet', 502);
    if (!data.ok) return bad(data.error === 'login' ? 'login' : 'sheet', data.error === 'login' ? 401 : 502);
    return NextResponse.json(data);
  } catch (error) {
    console.warn('Challenge sheet call failed:', error);
    return bad('sheet', 502);
  }
}
