import { NextResponse } from 'next/server';
import { digitsOnly } from '@/lib/challenge/points';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 4_000;
const TIMEOUT_MS = 8000;
const MARKS = new Set(['met', 'missed']);
const RULES = ['bedtime', 'games', 'social'] as const;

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
  if (action !== 'login' && action !== 'load' && action !== 'save') return bad('action');
  const phone = digitsOnly(String(body.phone ?? '')).slice(0, 15);
  const code = digitsOnly(String(body.code ?? '')).slice(0, 12);
  if (!phone || !code) return bad('login', 401);

  const payload: Record<string, unknown> = { action, phone, code, secret: process.env.CHALLENGE_WEBHOOK_SECRET ?? '' };
  if (action !== 'login') {
    const kid = String(body.kid ?? '');
    if (!/^[\w-]{1,20}$/.test(kid)) return bad('kid');
    payload.kid = kid;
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
