/**
 * The parents' screen-time challenge: calendar weeks and points.
 * Pure functions only, so the rules can be tested and later moved to the server.
 */

export type RuleId = 'bedtime' | 'games' | 'social';
export type Mark = 'met' | 'missed';
/** What a parent logged for one day. A rule with no mark has not been logged yet. */
export type DayLog = Partial<Record<RuleId, Mark>>;
/** Everything logged for one child, keyed by date (YYYY-MM-DD). */
export type ChildLog = Record<string, DayLog>;

export const RULE_IDS: RuleId[] = ['bedtime', 'games', 'social'];

/** Point values agreed for the first version. */
export const POINTS = {
  /** Each rule met on a day. */
  perRule: 1,
  /** Each streak group (Fri-Sun, Mon-Wed) with all rules met every day earns this bonus. */
  streakBonus: 3,
  /** All seven days with all rules met. */
  perfectWeekBonus: 8,
} as const;

/** The challenge week runs Friday to Thursday (0 = Sunday, 5 = Friday). */
export const WEEK_START_DAY = 5;
export const TIME_ZONE = 'Africa/Cairo';

/** Today's date in Cairo, as YYYY-MM-DD. */
export function todayIn(timeZone: string = TIME_ZONE, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function toUTC(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, days: number): string {
  const t = toUTC(date);
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().slice(0, 10);
}

/** The Friday that starts the challenge week holding `date`. */
export function weekStart(date: string): string {
  const dow = toUTC(date).getUTCDay();
  return addDays(date, -((dow - WEEK_START_DAY + 7) % 7));
}

/** The seven dates of the week that starts on `start`, Friday first. */
export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

export type DayState = 'past' | 'today' | 'future';

export function dayState(date: string, today: string): DayState {
  if (date === today) return 'today';
  return date < today ? 'past' : 'future';
}

export function dayPoints(log?: DayLog): number {
  if (!log) return 0;
  return RULE_IDS.filter((r) => log[r] === 'met').length * POINTS.perRule;
}

/** All three rules met that day. */
export function isPerfectDay(log?: DayLog): boolean {
  return !!log && RULE_IDS.every((r) => log[r] === 'met');
}

/** Every rule has a mark (met or missed) that day. */
export function isDayLogged(log?: DayLog): boolean {
  return !!log && RULE_IDS.every((r) => log[r] === 'met' || log[r] === 'missed');
}

export interface WeekScore {
  rulePoints: number;
  streakBonus: number;
  perfectWeekBonus: number;
  total: number;
  perfectDays: number;
}

export const STREAK_LENGTH = 3;
export const FINAL_DAY = 6;

/**
 * Where each day sits in a streak: 0 if it isn't perfect, otherwise 1, 2 or 3.
 * A streak can start on any day. After the third day earns the bonus, the next
 * perfect day starts a fresh count at 1.
 */
export function streakSteps(days: string[], log: ChildLog): number[] {
  let run = 0;
  return days.map((day) => {
    if (!isPerfectDay(log[day])) {
      run = 0;
      return 0;
    }
    run = run === STREAK_LENGTH ? 1 : run + 1;
    return run;
  });
}

export function weekScore(days: string[], log: ChildLog): WeekScore {
  let rulePoints = 0;
  let perfectDays = 0;
  for (const day of days) {
    const entry = log[day];
    rulePoints += dayPoints(entry);
    if (isPerfectDay(entry)) perfectDays += 1;
  }
  const streaks = streakSteps(days, log).filter((step) => step === STREAK_LENGTH).length;
  const streakBonus = streaks * POINTS.streakBonus;
  const perfectWeekBonus = perfectDays === days.length ? POINTS.perfectWeekBonus : 0;
  return { rulePoints, streakBonus, perfectWeekBonus, total: rulePoints + streakBonus + perfectWeekBonus, perfectDays };
}

/** How one day sits in the streak row: its points and the links to its neighbours. */
export interface StreakDay {
  points: number;
  perfect: boolean;
  /** 0 if not perfect, else 1-3: this day's place in its streak. */
  step: number;
  /** A line runs from this day to the next: a streak in progress or the next one to aim for. */
  linkedToNext: boolean;
  /** ...and both days are kept in the same streak, so the line lights up. */
  linkLit: boolean;
  /** The third day of a streak: the bonus was earned here. */
  bonusEarned: boolean;
  /** Where the streak in progress (or a new one) would earn its bonus. */
  goal: boolean;
  /** Thursday, the day with the ring around it. */
  final: boolean;
}

export function streakRow(days: string[], log: ChildLog): StreakDay[] {
  const steps = streakSteps(days, log);
  const logged = days.map((d) => isDayLogged(log[d]));
  const row: StreakDay[] = days.map((day, i) => ({
    points: dayPoints(log[day]),
    perfect: steps[i] > 0,
    step: steps[i],
    linkedToNext: false,
    linkLit: i + 1 < days.length && steps[i] > 0 && steps[i + 1] === steps[i] + 1,
    bonusEarned: steps[i] === STREAK_LENGTH,
    goal: false,
    final: i === FINAL_DAY,
  }));
  for (const d of row) d.linkedToNext = d.linkLit;

  // The path still to go: from a streak in progress, or from the first day not yet logged.
  const first = logged.findIndex((l) => !l);
  if (first !== -1) {
    const before = first > 0 ? steps[first - 1] : 0;
    const inProgress = before > 0 && before < STREAK_LENGTH;
    const from = inProgress ? first - 1 : first;
    const goal = inProgress ? first - 1 + (STREAK_LENGTH - before) : first + STREAK_LENGTH - 1;
    if (goal < days.length && logged.slice(first, goal + 1).every((l) => !l)) {
      for (let i = from; i < goal; i += 1) row[i].linkedToNext = true;
      row[goal].goal = true;
    }
  }
  return row;
}

/**
 * Perfect days in a row up to today, across weeks. Today counts once it's perfect;
 * a miss today resets it to 0; otherwise it counts back from yesterday.
 */
export function currentStreak(log: ChildLog, today: string): number {
  const todayLog = log[today];
  let day = today;
  if (!isPerfectDay(todayLog)) {
    if (todayLog && RULE_IDS.some((r) => todayLog[r] === 'missed')) return 0;
    day = addDays(today, -1);
  }
  let count = 0;
  while (isPerfectDay(log[day])) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/**
 * The most points a teacher can add or take away in one go. The hint in the
 * teacher's points box reads this number, so changing it here changes the hint too.
 * (The sheet script has its own, higher limit of 500.)
 */
export const TEACHER_POINTS_MAX = 100;

/** The most a child can earn in one week. */
export const MAX_WEEK_POINTS = weekScore(
  weekDays('2026-01-02'),
  Object.fromEntries(weekDays('2026-01-02').map((d) => [d, { bedtime: 'met', games: 'met', social: 'met' }])) as ChildLog,
).total;

/** The surprise box opens once every day of the week is logged, or once the week is over. */
export function isWeekRevealed(days: string[], log: ChildLog, today: string): boolean {
  return today > days[days.length - 1] || days.every((d) => isDayLogged(log[d]));
}

/** Points from every week whose box is already open. */
export function savedPoints(log: ChildLog, today: string): number {
  const starts = new Set(Object.keys(log).map(weekStart));
  let total = 0;
  for (const start of starts) {
    const days = weekDays(start);
    if (isWeekRevealed(days, log, today)) total += weekScore(days, log).total;
  }
  return total;
}

/** Turns Arabic-Indic digits into 0-9 and drops everything that is not a digit. */
export function digitsOnly(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, '');
}
