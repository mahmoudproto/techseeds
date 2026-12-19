'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/site-content';
import { CHALLENGE, TEST_ACCOUNTS, WEEKS_BACK, type ChallengeAccount, type ChallengeKid, type ChallengeText } from '@/lib/challenge/content';
import {
  POINTS,
  RULE_IDS,
  addDays,
  dayOfMonth,
  dayState,
  digitsOnly,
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
import { loadLog, loadSession, saveLog, saveSession, seedTestWeek } from '@/lib/challenge/store';
import { remoteLoad, remoteLogin, remoteSave } from '@/lib/challenge/remote';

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
    } else {
      const found = TEST_ACCOUNTS.find((a) => a.id === saved) ?? null;
      if (found && found.id === TEST_ACCOUNTS[0].id) seedTestWeek(found.id, found.kids[0].id, now);
      setAccount(found);
    }
    setReady(true);
  }, []);

  function signIn(found: ChallengeAccount) {
    if (found.source === 'sheet') {
      saveSession(found);
    } else {
      if (found.id === TEST_ACCOUNTS[0].id) seedTestWeek(found.id, found.kids[0].id, today);
      saveSession(found.id);
    }
    setAccount(found);
  }

  function signOut() {
    saveSession(null);
    setAccount(null);
  }

  return (
    <div className="shell shell--narrow ch">
      <h1 className="ch__title">{t.title}</h1>
      <p className="ch__intro">{t.intro}</p>
      <p className="ch__preview" role="note">{account?.source === 'sheet' ? t.previewSheet : t.preview}</p>
      {!ready ? (
        <div className="ch__loading" aria-busy="true" />
      ) : account ? (
        <Dashboard t={t} lang={lang} account={account} today={today} onSignOut={signOut} />
      ) : (
        <Login t={t} onSignIn={signIn} />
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
      onSignIn({ id, phone: p, code: c, kids, source: 'sheet', role: result.data.role });
      return;
    }
    if (result.status === 'off') {
      // The sheets are not connected yet: use the test accounts.
      const found = TEST_ACCOUNTS.find((a) => a.phone === digitsOnly(p) && a.code === digitsOnly(c));
      if (found) onSignIn(found);
      else setError('login');
      return;
    }
    setError(result.status === 'login' ? 'login' : 'offline');
  }

  return (
    <form className="card ch-login" onSubmit={submit} noValidate>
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
        <input
          className="input"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(null);
          }}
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
      <div className="ch-login__test">
        <strong>{t.login.testTitle}</strong>
        <ul>
          {TEST_ACCOUNTS.map((a) => (
            <li key={a.id} dir="auto">
              {t.login.testLine(a.phone, a.code, a.kids.length)}
            </li>
          ))}
          <li dir="auto">{t.login.testChild}</li>
        </ul>
      </div>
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
          <span aria-hidden="true">🎁</span>
          <span>{t.prizes.button}</span>
        </button>
        <button className="ch-link" type="button" onClick={onSignOut}>
          {t.logout}
        </button>
      </div>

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
    </>
  );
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
}: {
  t: ChallengeText;
  lang: Lang;
  account: ChallengeAccount;
  kid: ChallengeKid;
  days: string[];
  today: string;
}) {
  // A teacher sees children from many families, so each child's copy is kept under its own family.
  const storeId = kid.family ?? account.id;
  const [log, setLog] = useState<ChildLog>(() => loadLog(storeId, kid.id));
  const [syncFailed, setSyncFailed] = useState(false);
  const fromSheet = account.source === 'sheet';
  const editable = canEdit(account);
  const credentials = { login: account.phone, code: account.code };

  useEffect(() => {
    // A sheet account shows the copy kept on this device first, then the sheet's.
    if (!fromSheet) return;
    let live = true;
    remoteLoad({ login: account.phone, code: account.code }, kid).then((result) => {
      if (!live || result.status !== 'ok') return;
      setLog(result.data.log);
      saveLog(storeId, kid.id, result.data.log);
    });
    return () => {
      live = false;
    };
  }, [fromSheet, storeId, account.phone, account.code, kid]);

  function toggle(day: string, rule: RuleId) {
    if (!editable) return;
    const entry = { ...(log[day] ?? {}) };
    const mark = nextMark(entry[rule]);
    if (mark) entry[rule] = mark;
    else delete entry[rule];
    const next = { ...log };
    if (Object.keys(entry).length) next[day] = entry;
    else delete next[day];
    setLog(next);
    saveLog(storeId, kid.id, next);
    if (fromSheet) {
      remoteSave(credentials, kid, day, entry).then((result) => setSyncFailed(result.status !== 'ok'));
    }
  }

  const revealed = isWeekRevealed(days, log, today);
  const score = weekScore(days, log);
  const saved = savedPoints(log, today);
  const streak = currentStreak(log, today);
  const name = kid.name[lang];

  return (
    <section className="card ch-kid" aria-label={name}>
      <header className="ch-kid__head">
        <h2 className="ch-kid__name">
          {name}
          <span className={`ch-kid__streak${streak > 0 ? ' ch-kid__streak--on' : ''}`}>{t.streakChip(streak)}</span>
        </h2>
        <span className="ch-kid__saved">{t.saved(saved)}</span>
      </header>

      <div className="ch-grid">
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

        <MysteryBox t={t} revealed={revealed} total={score.total} />

        {RULE_IDS.map((rule) => {
          const r = t.rules[rule];
          return (
            <Fragment key={rule}>
              <span className="ch-rule" title={r.full}>
                <span className="ch-rule__icon" aria-hidden="true">{r.icon}</span>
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
                    className={`ch-cell${mark ? ` ch-cell--${mark}` : ''}${state === 'today' ? ' ch-cell--today' : ''}`}
                    aria-label={t.markLabel(r.full, dayName, mark ?? 'empty')}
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
      {syncFailed && (
        <p className="ch-kid__sync" role="alert">
          {t.syncError}
        </p>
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
        <span className="ch-rule__icon" aria-hidden="true">🔗</span>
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
          <span className="ch-prizes__gift" aria-hidden="true">🎁</span>
          <p className="ch-prizes__note">{t.prizes.note}</p>
        </div>
      </div>
    </dialog>
  );
}
