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

/**
 * The week's streak groups, by day index: Fri-Sun and Mon-Wed. Each group with all
 * three rules kept on every day earns the streak bonus. Thursday (index 6) closes
 * the week: if all seven days are perfect it earns the perfect-week bonus.
 */
export const STREAK_GROUPS: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
];
export const FINAL_DAY = 6;

/** Whether the streak group holding day `index` is complete (every day perfect). */
export function groupComplete(group: number[], days: string[], log: ChildLog): boolean {
  return group.every((i) => isPerfectDay(log[days[i]]));
}

export function weekScore(days: string[], log: ChildLog): WeekScore {
  let rulePoints = 0;
  let perfectDays = 0;
  for (const day of days) {
    const entry = log[day];
    rulePoints += dayPoints(entry);
    if (isPerfectDay(entry)) perfectDays += 1;
  }
  const streakBonus = STREAK_GROUPS.filter((g) => groupComplete(g, days, log)).length * POINTS.streakBonus;
  const perfectWeekBonus = perfectDays === days.length ? POINTS.perfectWeekBonus : 0;
  return { rulePoints, streakBonus, perfectWeekBonus, total: rulePoints + streakBonus + perfectWeekBonus, perfectDays };
}

/** How one day sits in the streak row: its points and the links to its neighbours. */
export interface StreakDay {
  points: number;
  perfect: boolean;
  /** This day and the next one are in the same group. */
  linkedToNext: boolean;
  /** ...and both are perfect, so the link lights up. */
  linkLit: boolean;
  /** Last day of a group: where the streak bonus shows. */
  groupEnd: boolean;
  /** The group ending here is complete. */
  bonusEarned: boolean;
  /** Thursday, the day with the ring around it. */
  final: boolean;
}

export function streakRow(days: string[], log: ChildLog): StreakDay[] {
  return days.map((day, i) => {
    const group = STREAK_GROUPS.find((g) => g.includes(i));
    const nextInGroup = !!group && group.includes(i + 1);
    const perfect = isPerfectDay(log[day]);
    const groupEnd = !!group && group[group.length - 1] === i;
    return {
      points: dayPoints(log[day]),
      perfect,
      linkedToNext: nextInGroup,
      linkLit: nextInGroup && perfect && isPerfectDay(log[days[i + 1]]),
      groupEnd,
      bonusEarned: groupEnd && !!group && groupComplete(group, days, log),
      final: i === FINAL_DAY,
    };
  });
}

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
