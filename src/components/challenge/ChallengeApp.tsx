'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/site-content';
import { CHALLENGE, WEEKS_BACK, type ChallengeAccount, type ChallengeKid, type ChallengeText } from '@/lib/challenge/content';
import {
  POINTS,
  RULE_IDS,
  TEACHER_POINTS_MAX,
  addDays,
  dayOfMonth,
  dayState,
  isPerfectDay,
  isWeekRevealed,
  savedPoints,
  currentStreak,
  streakRow,
  todayIn,
  weekDays,
  weekScore,
  weekStart,
  type ChildLog,
  type Mark,
  type RuleId,
  type StreakDay,
} from '@/lib/challenge/points';
import ChallengeIcon from '@/components/challenge/ChallengeIcon';
import { loadLog, loadPending, loadSession, saveLog, savePending, saveSession } from '@/lib/challenge/store';
import {
  kidKey,
  remoteAdjust,
  remoteClass,
  remoteLoad,
  remoteLogin,
  remoteSave,
  remoteUndo,
  type TeacherPoints,
} from '@/lib/challenge/remote';

const POINT_VALUES = { streak: POINTS.streakBonus, perfect: POINTS.perfectWeekBonus };

/** The parents' screen-time challenge: login, then one section per child. */
export default function ChallengeApp({ lang }: { lang: Lang }) {
  const t = CHALLENGE[lang];
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState('');
  const [account, setAccount] = useState<ChallengeAccount | null>(null);

  useEffect(() => {
    // Read the date and the saved login only in the browser, after the first render.
    const now = todayIn();
    setToday(now);
    const saved = loadSession();
    if (saved && typeof saved === 'object' && saved.source === 'sheet') {
      setAccount(saved);
      // The sheet may have changed since this login (children added, renamed or removed),
      // so ask it again for the current list every time the page opens.
      remoteLogin({ login: saved.phone, code: saved.code }).then((result) => {
        if (result.status === 'login') {
          saveSession(null);
          setAccount(null);
        } else if (result.status === 'ok') {
          const fresh: ChallengeAccount = {
            ...saved,
            id: result.data.family.id,
            kids: result.data.family.kids,
            role: result.data.role,
            classes: result.data.classes ?? [],
          };
          saveSession(fresh);
          setAccount(fresh);
        }
      });
    } else if (saved) {
      saveSession(null); // an old built-in test login
    }
    setReady(true);
  }, []);

  function signIn(found: ChallengeAccount) {
    saveSession(found);
    setAccount(found);
  }

  function signOut() {
    saveSession(null);
    setAccount(null);
  }

  return (
    <div className={`shell ${account?.role === 'teacher' ? 'ch--wide' : 'shell--narrow'} ch`}>
      <h1 className="ch__title">{t.title}</h1>
      <p className="ch__intro">{t.intro}</p>
      {!ready ? (
        <div className="ch__loading" aria-busy="true" />
      ) : account?.role === 'teacher' ? (
        <TeacherDashboard t={t} lang={lang} account={account} today={today} onSignOut={signOut} />
      ) : account ? (
        <Dashboard t={t} lang={lang} account={account} today={today} onSignOut={signOut} />
      ) : (
        <>
          <About t={t} lang={lang} today={today} />
          <Login t={t} onSignIn={signIn} />
        </>
      )}
    </div>
  );
}

function Login({ t, onSignIn }: { t: ChallengeText; onSignIn: (a: ChallengeAccount) => void }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<'login' | 'offline' | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const p = plain(phone);
    const c = plain(code);
    if (!p || !c) {
      setError('login');
      return;
    }
    setBusy(true);
    setError(null);
    const result = await remoteLogin({ login: p, code: c });
    setBusy(false);
    if (result.status === 'ok') {
      const { id, kids } = result.data.family;
      onSignIn({ id, phone: p, code: c, kids, source: 'sheet', role: result.data.role, classes: result.data.classes ?? [] });
      return;
    }
    setError(result.status === 'login' ? 'login' : 'offline');
  }

  return (
    <form className="card ch-login" id="ch-login" onSubmit={submit} noValidate>
      <h2 className="ch-login__title">{t.login.title}</h2>
      <p className="ch-login__text">{t.login.text}</p>
      <label className="ch-field">
        <span>{t.login.phone}</span>
        <input
          className="input"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setError(null);
          }}
        />
      </label>
      <label className="ch-field">
        <span>{t.login.code}</span>
        <CodeInput
          value={code}
          onChange={(value) => {
            setCode(value);
            setError(null);
          }}
          showLabel={t.login.showCode}
          hideLabel={t.login.hideCode}
        />
      </label>
      {error && (
        <p className="ch-login__error" role="alert">
          {error === 'offline' ? t.login.offline : t.login.error}
        </p>
      )}
      <button className="btn btn--block" type="submit" disabled={busy} aria-busy={busy}>
        {t.login.submit}
      </button>
    </form>
  );
}

/** Spaces dropped and Arabic digits made plain, so a pasted phone or code still works. */
function plain(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, '');
}

/** Children and teachers look; only parents tick. */
function canEdit(account: ChallengeAccount): boolean {
  return !account.role || account.role === 'parent';
}

function formatDate(date: string, lang: Lang): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function Dashboard({
  t,
  lang,
  account,
  today,
  onSignOut,
}: {
  t: ChallengeText;
  lang: Lang;
  account: ChallengeAccount;
  today: string;
  onSignOut: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const prizesRef = useRef<HTMLDialogElement>(null);
  const start = addDays(weekStart(today), offset * 7);
  const days = weekDays(start);

  return (
    <>
      <div className="ch-bar">
        <button className="btn btn--small ch-bar__prizes" type="button" onClick={() => prizesRef.current?.showModal()}>
          <ChallengeIcon name="gift" />
          <span>{t.prizes.button}</span>
        </button>
        <button className="ch-link" type="button" onClick={onSignOut}>
          {t.logout}
        </button>
      </div>

      <WeekNav t={t} lang={lang} days={days} offset={offset} setOffset={setOffset} />

      <ul className="ch-legend" aria-label={canEdit(account) ? t.legend.tap : t.viewOnly}>
        <li><span className="ch-dot ch-dot--met" aria-hidden="true">✓</span>{t.legend.met}</li>
        <li><span className="ch-dot ch-dot--missed" aria-hidden="true">✕</span>{t.legend.missed}</li>
        <li><span className="ch-dot" aria-hidden="true" />{t.legend.empty}</li>
      </ul>
      <p className="ch-hint">{canEdit(account) ? t.legend.tap : t.viewOnly}</p>

      {account.kids.map((kid) => (
        <KidCard key={`${kid.family ?? account.id}:${kid.id}`} t={t} lang={lang} account={account} kid={kid} days={days} today={today} />
      ))}

      <details className="ch-how">
        <summary>{t.howPoints.title}</summary>
        <ul>
          {t.howPoints.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>

      <PrizesDialog t={t} dialogRef={prizesRef} />
      {canEdit(account) && <LeaveGuard t={t} />}
    </>
  );
}

function WeekNav({
  t,
  lang,
  days,
  offset,
  setOffset,
}: {
  t: ChallengeText;
  lang: Lang;
  days: string[];
  offset: number;
  setOffset: (update: (o: number) => number) => void;
}) {
  return (
    <div className="ch-week">
      <button
        className="ch-week__arrow"
        type="button"
        aria-label={t.prevWeek}
        disabled={offset <= -WEEKS_BACK}
        onClick={() => setOffset((o) => o - 1)}
      >
        <span aria-hidden="true">{lang === 'ar' ? '→' : '←'}</span>
      </button>
      <div className="ch-week__label" aria-live="polite">
        {offset === 0 && <strong>{t.thisWeek}</strong>}
        <span>{t.week(formatDate(days[0], lang), formatDate(days[6], lang))}</span>
      </div>
      <button
        className="ch-week__arrow"
        type="button"
        aria-label={t.nextWeek}
        disabled={offset >= 0}
        onClick={() => setOffset((o) => o + 1)}
      >
        <span aria-hidden="true">{lang === 'ar' ? '←' : '→'}</span>
      </button>
    </div>
  );
}

function sumPoints(extra: TeacherPoints[]): number {
  return extra.reduce((n, e) => n + e.points, 0);
}

type DotState = 'met' | 'missed' | 'none';

/** Yesterday at a glance: all rules kept, one missed, or nothing logged. */
function yesterdayState(log: ChildLog, today: string): DotState {
  const day = log[addDays(today, -1)];
  if (isPerfectDay(day)) return 'met';
  if (day && RULE_IDS.some((r) => day[r] === 'missed')) return 'missed';
  return 'none';
}

/**
 * The teacher's class: one short row per student (yesterday's dot, name, streak,
 * this week's points and the running total). A tap opens that student's week,
 * view only, with a box to add or take away points.
 */
function TeacherDashboard({
  t,
  lang,
  account,
  today,
  onSignOut,
}: {
  t: ChallengeText;
  lang: Lang;
  account: ChallengeAccount;
  today: string;
  onSignOut: () => void;
}) {
  const tt = t.teacher;
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ logs: Record<string, ChildLog>; extras: Record<string, TeacherPoints[]> } | null>(null);
  const [failed, setFailed] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  // The teacher's most recent points entry: the only one Undo can take back.
  const [last, setLast] = useState<{ key: string; id: string } | null>(null);
  const prizesRef = useRef<HTMLDialogElement>(null);
  const days = weekDays(addDays(weekStart(today), offset * 7));

  useEffect(() => {
    let live = true;
    setFailed(false);
    remoteClass({ login: account.phone, code: account.code }).then((result) => {
      if (!live) return;
      if (result.status === 'ok') setData({ logs: result.data.logs, extras: result.data.extras });
      else setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [account.phone, account.code, version]);

  const classes = (account.classes ?? []).filter((c) => c !== '*').join('، ');

  return (
    <>
      <div className="ch-bar">
        <button className="btn btn--small ch-bar__prizes" type="button" onClick={() => prizesRef.current?.showModal()}>
          <ChallengeIcon name="gift" />
          <span>{t.prizes.button}</span>
        </button>
        <button className="ch-link" type="button" onClick={onSignOut}>
          {t.logout}
        </button>
      </div>

      <h2 className="ch-class__title">{tt.classTitle(classes)}</h2>
      <WeekNav t={t} lang={lang} days={days} offset={offset} setOffset={setOffset} />

      {failed ? (
        <div className="card ch-class__note" role="alert">
          <p>{tt.loadError}</p>
          <button className="btn btn--small" type="button" onClick={() => setVersion((v) => v + 1)}>
            {tt.retry}
          </button>
        </div>
      ) : !data ? (
        <ClassSkeleton label={tt.loading} rows={Math.min(Math.max(account.kids.length, 3), 6)} />
      ) : account.kids.length === 0 ? (
        <p className="ch-class__note">{tt.empty}</p>
      ) : (
        <>
          <p className="ch-hint">{tt.hint}</p>
          <ul className={`card ch-class${openKey ? ' ch-class--wide' : ''}`}>
            <li className="ch-class__head" aria-hidden="true">
              <span />
              <span />
              <span>{tt.streak}</span>
              <span>{tt.week}</span>
              <span>{tt.total}</span>
            </li>
            {account.kids.map((kid) => {
              const key = kidKey(kid);
              const log = data.logs[key] ?? {};
              const extra = data.extras[key] ?? [];
              const score = weekScore(days, log);
              const week = isWeekRevealed(days, log, today) ? score.total : score.rulePoints + score.streakBonus;
              const total = savedPoints(log, today) + sumPoints(extra);
              const dot = yesterdayState(log, today);
              const streak = currentStreak(log, today);
              const name = kid.name[lang];
              return (
                <Fragment key={key}>
                <li>
                  <button
                    className={`ch-class__row${openKey === key ? ' ch-class__row--open' : ''}`}
                    type="button"
                    aria-expanded={openKey === key}
                    title={tt.open(name)}
                    onClick={() => setOpenKey(openKey === key ? null : key)}
                  >
                    <span className={`ch-class__dot ch-class__dot--${dot}`} title={tt.yesterday[dot]}>
                      <span aria-hidden="true">{dot === 'met' ? '✓' : dot === 'missed' ? '✕' : ''}</span>
                      <span className="sr-only">{tt.yesterday[dot]}</span>
                    </span>
                    <span className="ch-class__name">{name}</span>
                    <span className={`ch-class__streak${streak > 0 ? ' ch-class__streak--on' : ''}`}>
                      <span className="sr-only">{tt.streak}: </span>
                      {streak > 0 && <ChallengeIcon name="flame" size={14} />}
                      {streak}
                    </span>
                    <span className="ch-class__num">
                      <span className="sr-only">{tt.week}: </span>
                      {week}
                    </span>
                    <span className="ch-class__num ch-class__num--total">
                      <span className="sr-only">{tt.total}: </span>
                      {total}
                    </span>
                  </button>
                </li>
                {openKey === key && (
                  <li className="ch-class__open">
                    {/* The points card sits on the left on wide screens, under the week on phones. */}
                    <div className="ch-class__body">
                      <AdjustForm
                        t={t}
                        canUndo={last?.key === key}
                        onSave={async (points, reason) => {
                          const result = await remoteAdjust({ login: account.phone, code: account.code }, kid, points, reason);
                          if (result.status !== 'ok') return false;
                          setLast(result.data.id ? { key, id: result.data.id } : null);
                          setVersion((v) => v + 1);
                          return true;
                        }}
                        onUndo={async () => {
                          if (!last || last.key !== key) return false;
                          const result = await remoteUndo({ login: account.phone, code: account.code }, kid, last.id);
                          setLast(null);
                          if (result.status === 'ok') setVersion((v) => v + 1);
                          return result.status === 'ok';
                        }}
                      />
                      <KidCard
                        key={`${key}:${version}`}
                        t={t}
                        lang={lang}
                        account={account}
                        kid={kid}
                        days={days}
                        today={today}
                      />
                    </div>
                  </li>
                )}
                </Fragment>
              );
            })}
          </ul>
        </>
      )}

      <PrizesDialog t={t} dialogRef={prizesRef} />
    </>
  );
}

/** The teacher's box to add or take away points from the open student, with Undo for the last entry. */
function AdjustForm({
  t,
  canUndo,
  onSave,
  onUndo,
}: {
  t: ChallengeText;
  /** True while this student holds the teacher's most recent entry. */
  canUndo: boolean;
  onSave: (points: number, reason: string) => Promise<boolean>;
  onUndo: () => Promise<boolean>;
}) {
  const tt = t.teacher;
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const value = Number(digitsFrom(amount));
  const valid = Number.isInteger(value) && value > 0 && value <= TEACHER_POINTS_MAX;

  async function save(sign: 1 | -1) {
    if (!valid || busy) return;
    setBusy(true);
    setNote(null);
    const ok = await onSave(sign * value, reason.trim());
    setBusy(false);
    if (!ok) {
      setNote({ ok: false, text: tt.adjustFailed });
      return;
    }
    setNote({ ok: true, text: tt.adjustSaved(sign * value) });
    setAmount('');
    setReason('');
  }

  async function undo() {
    if (!canUndo || busy) return;
    setBusy(true);
    const ok = await onUndo();
    setBusy(false);
    setNote(ok ? { ok: true, text: tt.undone } : { ok: false, text: tt.undoFailed });
  }

  return (
    <form className="card ch-adjust" onSubmit={(e) => e.preventDefault()}>
      <h3 className="ch-adjust__title">{tt.adjustTitle}</h3>
      <div className="ch-adjust__fields">
        <label className="ch-field ch-adjust__amount">
          <span>{tt.adjustPoints}</span>
          <input
            className="input"
            type="text"
            inputMode="numeric"
            dir="ltr"
            maxLength={String(TEACHER_POINTS_MAX).length}
            placeholder={tt.adjustRange(TEACHER_POINTS_MAX)}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="ch-field ch-adjust__reason">
          <span>{tt.adjustReason}</span>
          <input className="input" type="text" maxLength={100} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      </div>
      <div className="ch-adjust__buttons">
        <button className="btn btn--small" type="button" disabled={!valid || busy} onClick={() => save(1)}>
          + {tt.add}
        </button>
        <button className="btn btn--small ch-adjust__minus" type="button" disabled={!valid || busy} onClick={() => save(-1)}>
          − {tt.subtract}
        </button>
      </div>
      {note && (
        <p className={`ch-adjust__note${note.ok ? '' : ' ch-adjust__note--bad'}`} role="status">
          <span>{note.text}</span>
        </p>
      )}
      {canUndo && (
        <button className="ch-link ch-adjust__undo" type="button" disabled={busy} onClick={undo}>
          {tt.undo}
        </button>
      )}
    </form>
  );
}

/** Arabic digits made plain and everything else dropped. */
function digitsFrom(value: string): string {
  return plain(value).replace(/\D/g, '');
}

function nextMark(mark?: Mark): Mark | undefined {
  if (!mark) return 'met';
  if (mark === 'met') return 'missed';
  return undefined;
}

function KidCard({
  t,
  lang,
  account,
  kid,
  days,
  today,
  sample,
}: {
  t: ChallengeText;
  lang: Lang;
  account: ChallengeAccount;
  kid: ChallengeKid;
  days: string[];
  today: string;
  /** A made-up week shown to visitors: read only, nothing loaded or kept on the device. */
  sample?: ChildLog;
}) {
  // A teacher sees children from many families, so each child's copy is kept under its own family.
  const storeId = kid.family ?? account.id;
  // Two layers: `saved` is what the sheet holds (the last copy read from it), `pending` is
  // what the parent changed on this device and has not saved yet. A tap only changes
  // `pending`; reading the sheet only changes `saved`. So a slow or repeated read of the
  // sheet can never undo a tap: that was the bug where ticks jumped back to empty.
  const [savedLog, setSavedLog] = useState<ChildLog>(() => sample ?? loadLog(storeId, kid.id));
  const [pending, setPending] = useState<ChildLog>(() => (sample ? {} : loadPending(storeId, kid.id)));
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [extra, setExtra] = useState<TeacherPoints[]>([]);
  const fromSheet = account.source === 'sheet';
  // Until the sheet answers, a grey outline of the tracker shows instead of empty circles.
  const [loaded, setLoaded] = useState(() => !fromSheet || Boolean(sample));
  const editable = canEdit(account);
  const dirty = Object.keys(pending).length > 0;
  const log = mergeLog(savedLog, pending);

  useEffect(() => {
    // A sheet account shows the copy kept on this device first, then the sheet's.
    // Keyed on the child's id, not the child object: the login is checked again when the
    // page opens and brings fresh objects, which used to start a second read here.
    if (!fromSheet) return;
    let live = true;
    remoteLoad({ login: account.phone, code: account.code }, { id: kid.id, family: kid.family } as ChallengeKid).then((result) => {
      if (!live) return;
      setLoaded(true);
      if (result.status !== 'ok') return;
      setSavedLog(result.data.log);
      setExtra(result.data.extra ?? []);
      saveLog(storeId, kid.id, result.data.log);
    });
    return () => {
      live = false;
    };
  }, [fromSheet, storeId, account.phone, account.code, kid.id, kid.family]);

  // Leaving the page with unsaved ticks asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (LEAVING.now) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function toggle(day: string, rule: RuleId) {
    if (!editable || saveState === 'saving') return;
    const entry = { ...(log[day] ?? {}) };
    const mark = nextMark(entry[rule]);
    if (mark) entry[rule] = mark;
    else delete entry[rule];
    const next = { ...pending };
    if (sameDay(entry, savedLog[day])) delete next[day];
    else next[day] = entry; // an empty entry means "clear this day"
    setPending(next);
    savePending(storeId, kid.id, next);
    setSaveState('idle');
  }

  async function save(): Promise<boolean> {
    if (!dirty) return true;
    if (saveState === 'saving') return false;
    setSaveState('saving');
    let left = { ...pending };
    let base = { ...savedLog };

    if (!fromSheet) {
      base = mergeLog(base, left);
      left = {};
    } else {
      const credentials = { login: account.phone, code: account.code };
      // One day at a time, in order, so a later change can never land before an earlier one.
      for (const day of Object.keys(left).sort()) {
        const result = await remoteSave(credentials, kid, day, left[day]);
        if (result.status !== 'ok') break;
        base = mergeLog(base, { [day]: left[day] });
        left = { ...left };
        delete left[day];
      }
      // Read the sheet back and check every saved day really is there.
      if (!Object.keys(left).length) {
        const check = await remoteLoad(credentials, kid);
        if (check.status === 'ok') {
          for (const day of Object.keys(pending)) {
            if (!sameDay(check.data.log[day], pending[day])) left[day] = pending[day];
          }
          base = check.data.log;
          setExtra(check.data.extra ?? []);
        }
      }
    }

    setSavedLog(base);
    saveLog(storeId, kid.id, base);
    setPending(left);
    savePending(storeId, kid.id, left);
    setSaveState(Object.keys(left).length ? 'failed' : 'saved');
    return Object.keys(left).length === 0;
  }

  // While this child has unsaved ticks, the leave guard can save them before leaving.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const id = `${storeId}:${kid.id}`;
    if (!dirty || sample) {
      UNSAVED.delete(id);
      return;
    }
    UNSAVED.set(id, () => saveRef.current());
    return () => {
      UNSAVED.delete(id);
    };
  }, [dirty, sample, storeId, kid.id]);

  const revealed = isWeekRevealed(days, log, today);
  const score = weekScore(days, log);
  const saved = savedPoints(log, today) + sumPoints(extra);
  const streak = currentStreak(log, today);
  const name = kid.name[lang];

  if (!loaded) return <KidSkeleton lang={lang} name={name} box={account.role !== 'teacher'} save={editable} />;

  return (
    <section className="card ch-kid" aria-label={name}>
      <header className="ch-kid__head">
        <h2 className="ch-kid__name">
          {name}
          <span className={`ch-kid__streak${streak > 0 ? ' ch-kid__streak--on' : ''}`}>
            {streak > 0 && <ChallengeIcon name="flame" size={14} />}
            {t.streakChip(streak)}
          </span>
        </h2>
        <span className="ch-kid__saved">{t.saved(saved)}</span>
      </header>

      <div className={`ch-grid${account.role === 'teacher' ? ' ch-grid--nobox' : ''}`}>
        <span className="ch-grid__corner" aria-hidden="true" />
        {days.map((day, i) => {
          const state = dayState(day, today);
          return (
            <span key={day} className={`ch-day ch-day--${state}`}>
              <span className="ch-day__name">{t.days[i]}</span>
              <span className="ch-day__num">{dayOfMonth(day)}</span>
              {state === 'today' && <span className="ch-day__today">{t.today}</span>}
            </span>
          );
        })}

        {/* The teacher view leaves out the points box; parents and children still see it. */}
        {account.role !== 'teacher' && <MysteryBox t={t} revealed={revealed} total={score.total} />}

        {RULE_IDS.map((rule) => {
          const r = t.rules[rule];
          return (
            <Fragment key={rule}>
              <span className="ch-rule" title={r.full}>
                <span className="ch-rule__icon" aria-hidden="true"><ChallengeIcon name={r.icon} /></span>
                <span className="ch-rule__text">{r.short}</span>
              </span>
              {days.map((day, i) => {
                const state = dayState(day, today);
                const mark = log[day]?.[rule];
                const dayName = `${t.days[i]} ${dayOfMonth(day)}`;
                if (state === 'future') {
                  return (
                    <span key={day} className="ch-cell ch-cell--future" title={t.locked}>
                      <span className="sr-only">{`${r.full}${lang === 'ar' ? '،' : ','} ${dayName}: ${t.locked}`}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" />
                      </svg>
                    </span>
                  );
                }
                if (!editable) {
                  return (
                    <span
                      key={day}
                      role="img"
                      className={`ch-cell ch-cell--view${mark ? ` ch-cell--${mark}` : ''}${state === 'today' ? ' ch-cell--today' : ''}`}
                      aria-label={t.markLabel(r.full, dayName, mark ?? 'empty')}
                    >
                      <span aria-hidden="true">{mark === 'met' ? '✓' : mark === 'missed' ? '✕' : ''}</span>
                    </span>
                  );
                }
                return (
                  <button
                    key={day}
                    type="button"
                    className={`ch-cell${mark ? ` ch-cell--${mark}` : ''}${state === 'today' ? ' ch-cell--today' : ''}${pending[day] && pending[day][rule] !== savedLog[day]?.[rule] ? ' ch-cell--unsaved' : ''}`}
                    aria-label={t.markLabel(r.full, dayName, mark ?? 'empty')}
                    disabled={saveState === 'saving'}
                    onClick={() => toggle(day, rule)}
                  >
                    <span aria-hidden="true">{mark === 'met' ? '✓' : mark === 'missed' ? '✕' : ''}</span>
                  </button>
                );
              })}
            </Fragment>
          );
        })}

        <StreakRow t={t} days={days} row={streakRow(days, log)} revealed={revealed} perfectWeek={score.perfectWeekBonus > 0} />
      </div>

      <p className="ch-breakdown" aria-live="polite">
        <span>{t.box.rules} <strong>{score.rulePoints}</strong></span>
        <span>{t.box.streak} <strong>{score.streakBonus}</strong></span>
        {revealed && <span>{t.box.perfect} <strong>{score.perfectWeekBonus}</strong></span>}
        <span className="ch-breakdown__total">
          {revealed ? t.box.total : t.box.soFar} <strong>{revealed ? score.total : score.rulePoints + score.streakBonus}</strong>
        </span>
      </p>
      {editable && (
        <div className={`ch-save ch-save--${dirty && saveState !== 'saving' ? (saveState === 'failed' ? 'failed' : 'dirty') : saveState}`}>
          <p className="ch-save__note" role="status">
            {saveState === 'saving'
              ? t.save.saving
              : saveState === 'failed'
                ? t.save.failed
                : dirty
                  ? t.save.dirty
                  : saveState === 'saved'
                    ? t.save.saved
                    : t.save.clean}
          </p>
          <button className="btn btn--small ch-save__btn" type="button" disabled={!dirty || saveState === 'saving'} onClick={() => void save()}>
            {saveState === 'saving' ? t.save.saving : saveState === 'failed' ? t.save.retry : t.save.button}
          </button>
        </div>
      )}
      {extra.length > 0 && (
        <div className="ch-extra">
          <strong>{t.extra.title}</strong>
          <ul>
            {extra.map((e, i) => (
              <li key={`${e.at}-${i}`} className={e.points > 0 ? 'ch-extra--plus' : 'ch-extra--minus'}>
                {t.extra.line(e.points, e.reason, e.at)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * The streak row under the circles: each day's points, white lines that follow the
 * child's actual streak (any 3 kept days in a row), a dashed +3 where the streak in
 * progress would pay off, and a white ring around Thursday.
 */
function StreakRow({
  t,
  days,
  row,
  revealed,
  perfectWeek,
}: {
  t: ChallengeText;
  days: string[];
  row: StreakDay[];
  revealed: boolean;
  perfectWeek: boolean;
}) {
  return (
    <>
      <span className="ch-rule ch-rule--streak">
        <span className="ch-rule__icon" aria-hidden="true"><ChallengeIcon name="link" /></span>
        <span className="ch-rule__text">{t.streak.label}</span>
      </span>
      <ol className="ch-streak" aria-label={t.streak.aria}>
        {row.map((d, i) => {
          const classes = [
            'ch-node',
            d.perfect ? 'ch-node--perfect' : d.points > 0 ? 'ch-node--some' : '',
            d.final ? 'ch-node--final' : '',
            d.final && revealed && perfectWeek ? 'ch-node--won' : '',
          ]
            .filter(Boolean)
            .join(' ');
          let tag: React.ReactNode = null;
          if (d.bonusEarned || d.goal) {
            tag = (
              <span className={`ch-tag${d.bonusEarned ? ' ch-tag--earned' : ''}`}>
                +{POINT_VALUES.streak}
              </span>
            );
          } else if (d.final) {
            tag = (
              <span className={`ch-tag ch-tag--final${revealed && perfectWeek ? ' ch-tag--earned' : ''}`}>
                {revealed && perfectWeek ? `+${POINT_VALUES.perfect}` : '?'}
              </span>
            );
          }
          return (
            <li
              key={days[i]}
              className={`ch-streak__day${d.linkedToNext ? ' ch-streak__day--linked' : ''}${d.linkLit ? ' ch-streak__day--lit' : ''}`}
            >
              <span className={classes}>
                <span className="ch-node__dot">{d.points}</span>
              </span>
              {tag}
              <span className="sr-only">{t.streak.dayLabel(`${t.days[i]} ${dayOfMonth(days[i])}`, d.points, d.bonusEarned ? true : d.goal ? false : null)}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function MysteryBox({ t, revealed, total }: { t: ChallengeText; revealed: boolean; total: number }) {
  return (
    <div className={`ch-box${revealed ? ' ch-box--open' : ''}`} aria-live="polite">
      <span className="ch-box__gift" aria-hidden="true">
        <span className="ch-box__lid" />
        <span className="ch-box__body">
          {revealed ? <span className="ch-box__total">{total}</span> : <span className="ch-box__q">?</span>}
        </span>
      </span>
      <span className="ch-box__word">{t.box.word}</span>
      <span className="sr-only">{revealed ? `${t.box.open}: ${total}` : t.box.closed}</span>
      {!revealed && (
        <span className="ch-box__hint" aria-hidden="true">
          {t.box.closed}
        </span>
      )}
    </div>
  );
}

function PrizesDialog({
  t,
  dialogRef,
}: {
  t: ChallengeText;
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}) {
  return (
    <dialog
      ref={dialogRef}
      className="ch-prizes"
      aria-labelledby="ch-prizes-title"
      onClick={(e) => {
        // A tap on the dark backdrop closes it.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="ch-prizes__inner">
        <div className="ch-prizes__head">
          <h2 id="ch-prizes-title">{t.prizes.title}</h2>
          <button className="ch-link" type="button" onClick={() => dialogRef.current?.close()}>
            {t.prizes.close}
          </button>
        </div>
        <div className="ch-prizes__soon">
          <span className="ch-prizes__gift" aria-hidden="true"><ChallengeIcon name="gift" size={44} /></span>
          <p className="ch-prizes__note">{t.prizes.note}</p>
        </div>
      </div>
    </dialog>
  );
}

/** The sheet's copy with the unsaved changes on top. An empty day in `top` clears that day. */
function mergeLog(base: ChildLog, top: ChildLog): ChildLog {
  const out: ChildLog = { ...base };
  for (const [day, entry] of Object.entries(top)) {
    if (Object.keys(entry).length) out[day] = entry;
    else delete out[day];
  }
  return out;
}

/** True when two days hold the same marks (a missing day counts as empty). */
function sameDay(a: ChildLog[string] | undefined, b: ChildLog[string] | undefined): boolean {
  const x = a ?? {};
  const y = b ?? {};
  return RULE_IDS.every((rule) => x[rule] === y[rule]);
}

/**
 * For visitors who are not signed in: a few plain lines on how the challenge works and a
 * sample of last week's tracker with a made-up child. Nothing here is a real family.
 */
function About({ t, lang, today }: { t: ChallengeText; lang: Lang; today: string }) {
  const days = weekDays(addDays(weekStart(today), -7));
  const all: ChildLog[string] = { bedtime: 'met', games: 'met', social: 'met' };
  const pattern: ChildLog[string][] = [all, all, all, { bedtime: 'met', games: 'missed', social: 'met' }, all, all, all];
  const sample: ChildLog = Object.fromEntries(days.map((d, i) => [d, pattern[i]]));
  const account: ChallengeAccount = { id: 'sample', phone: '', code: '', kids: [], role: 'child' };
  const kid: ChallengeKid = { id: 'sample', name: { ar: t.about.sampleName, en: t.about.sampleName } };

  return (
    <section className="ch-about" aria-labelledby="ch-about-title">
      <a className="ch-link ch-about__jump" href="#ch-login">{t.about.jump}</a>
      <h2 className="ch-about__title" id="ch-about-title">{t.about.title}</h2>
      <ul className="ch-about__points">
        {t.about.points.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <figure className="ch-sample">
        <figcaption className="ch-sample__label">{t.about.sampleLabel}</figcaption>
        <div className="ch-sample__view" inert>
          <KidCard t={t} lang={lang} account={account} kid={kid} days={days} today={today} sample={sample} />
        </div>
      </figure>
      <p className="ch-about__accounts">{t.about.accounts}</p>
    </section>
  );
}

/**
 * A grey outline of one child's tracker (name, streak chip, day row, three rows of
 * circles, the Save bar) with a soft shimmer, shown until the sheet's records arrive.
 */
function KidSkeleton({ lang, name, box, save }: { lang: Lang; name: string; box: boolean; save: boolean }) {
  return (
    <section className="card ch-kid ch-skel" aria-busy="true" aria-label={name}>
      <span className="sr-only">{lang === 'ar' ? 'بنحمّل الأيام…' : 'Loading the days…'}</span>
      <div className="ch-skel__head" aria-hidden="true">
        <span className="ch-skel__bar ch-skel__bar--name" />
        <span className="ch-skel__bar ch-skel__bar--chip" />
        <span className="ch-skel__bar ch-skel__bar--saved" />
      </div>
      <div className={`ch-skel__grid${box ? ' ch-skel__grid--box' : ''}`} aria-hidden="true">
        <span />
        {Array.from({ length: 7 }, (_, i) => (
          <span key={`d${i}`} className="ch-skel__bar ch-skel__bar--day" />
        ))}
        {box && <span className="ch-skel__box" />}
        {[0, 1, 2].map((row) => (
          <Fragment key={row}>
            <span className="ch-skel__bar ch-skel__bar--rule" />
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className="ch-skel__dot" />
            ))}
          </Fragment>
        ))}
      </div>
      {save && (
        <div className="ch-skel__save" aria-hidden="true">
          <span className="ch-skel__bar ch-skel__bar--note" />
          <span className="ch-skel__bar ch-skel__bar--btn" />
        </div>
      )}
    </section>
  );
}

/** The teacher's class list in grey, row for row, until the class's records arrive. */
function ClassSkeleton({ label, rows }: { label: string; rows: number }) {
  return (
    <ul className="card ch-class ch-skel" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} aria-hidden="true">
          <span className="ch-class__row ch-skel__row">
            <span className="ch-skel__dot ch-skel__dot--small" />
            <span className="ch-skel__bar ch-skel__bar--student" />
            <span className="ch-skel__bar ch-skel__bar--num" />
            <span className="ch-skel__bar ch-skel__bar--num" />
            <span className="ch-skel__bar ch-skel__bar--num" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The login code box: each letter shows for a second after it is typed, then turns into a
 * dot, like a phone's password box. The real field keeps the real code (so typing, paste,
 * backspace and phone keyboards all work as normal); its text is see-through and a row of
 * dots is drawn exactly over it. The eye button shows or hides the whole code.
 */
function CodeInput({
  value,
  onChange,
  showLabel,
  hideLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  showLabel: string;
  hideLabel: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState(false);
  const [reveal, setReveal] = useState(-1);
  const [scroll, setScroll] = useState(0);

  // The newly typed letter turns into a dot after one second.
  useEffect(() => {
    if (reveal < 0) return;
    const timer = window.setTimeout(() => setReveal(-1), 1000);
    return () => window.clearTimeout(timer);
  }, [reveal, value]);

  function syncScroll() {
    const el = inputRef.current;
    if (el) setScroll(el.scrollLeft);
  }

  return (
    <span className={`ch-code${shown ? ' ch-code--shown' : ''}`}>
      <input
        ref={inputRef}
        className="input ch-code__input"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        dir="ltr"
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          const caret = e.target.selectionStart ?? next.length;
          // One letter typed: show that one. Paste or delete: show none.
          setReveal(next.length === value.length + 1 && caret > 0 ? caret - 1 : -1);
          onChange(next);
          requestAnimationFrame(syncScroll);
        }}
        onScroll={syncScroll}
        onSelect={syncScroll}
      />
      {!shown && (
        <span className="ch-code__mask" aria-hidden="true">
          <span style={{ transform: `translateX(${-scroll}px)` }}>
            {Array.from(value).map((ch, i) => (
              <span key={i} className={i === reveal ? 'ch-code__ch ch-code__ch--open' : 'ch-code__ch'}>
                {i === reveal ? ch : '•'}
              </span>
            ))}
          </span>
        </span>
      )}
      <button
        type="button"
        className="ch-code__eye"
        aria-label={shown ? hideLabel : showLabel}
        aria-pressed={shown}
        onClick={() => {
          setShown((s) => !s);
          inputRef.current?.focus();
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </span>
  );
}

/** Children whose ticks are not saved yet, each with a way to save them. */
const UNSAVED = new Map<string, () => Promise<boolean>>();
/** Set once the parent chose to leave, so the browser's own warning doesn't ask again. */
const LEAVING = { now: false };

/**
 * When a parent with unsaved ticks clicks any link on the site (menu, logo, footer,
 * language), this asks first: save and leave, leave without saving, or stay.
 */
function LeaveGuard({ t }: { t: ChallengeText }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!UNSAVED.size || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // new tab or window
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      const here = new URL(window.location.href);
      if (url.origin === here.origin && url.pathname === here.pathname && url.hash) return; // a jump on this page
      event.preventDefault();
      event.stopPropagation();
      setTarget(link.href);
      setFailed(false);
      dialogRef.current?.showModal();
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  function leave() {
    if (!target) return;
    LEAVING.now = true;
    window.location.assign(target);
  }

  async function saveAndLeave() {
    setBusy(true);
    const results = await Promise.all(Array.from(UNSAVED.values()).map((save) => save()));
    setBusy(false);
    if (results.every(Boolean)) leave();
    else setFailed(true);
  }

  return (
    <dialog ref={dialogRef} className="ch-leave" aria-labelledby="ch-leave-title">
      <h2 id="ch-leave-title" className="ch-leave__title">{t.leave.title}</h2>
      <p className="ch-leave__text">{failed ? t.leave.failed : t.leave.text}</p>
      <div className="ch-leave__actions">
        <button className="btn btn--small" type="button" disabled={busy} onClick={() => void saveAndLeave()}>
          {busy ? t.save.saving : t.leave.save}
        </button>
        <button className="ch-link" type="button" disabled={busy} onClick={leave}>
          {t.leave.go}
        </button>
        <button className="ch-link" type="button" disabled={busy} onClick={() => dialogRef.current?.close()}>
          {t.leave.stay}
        </button>
      </div>
    </dialog>
  );
}
