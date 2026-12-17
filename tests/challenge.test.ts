import { describe, expect, it } from 'vitest';
import {
  MAX_WEEK_POINTS,
  digitsOnly,
  isWeekRevealed,
  savedPoints,
  streakRow,
  todayIn,
  weekDays,
  weekScore,
  weekStart,
  type ChildLog,
  type DayLog,
} from '@/lib/challenge/points';

const ALL: DayLog = { bedtime: 'met', games: 'met', social: 'met' };
const days = weekDays('2026-12-11'); // Friday 11 to Thursday 17 December 2026

function week(entries: (DayLog | undefined)[]): ChildLog {
  const log: ChildLog = {};
  entries.forEach((e, i) => {
    if (e) log[days[i]] = e;
  });
  return log;
}

describe('challenge calendar', () => {
  it('starts every week on Friday', () => {
    expect(weekStart('2026-12-11')).toBe('2026-12-11'); // Friday
    expect(weekStart('2026-12-17')).toBe('2026-12-11'); // Thursday
    expect(weekStart('2026-12-18')).toBe('2026-12-18'); // next Friday
    expect(weekStart('2026-12-13')).toBe('2026-12-11'); // Sunday
  });

  it('uses Cairo time for today', () => {
    // 23:30 UTC on 17 Dec is already 18 Dec in Cairo (UTC+2)
    expect(todayIn('Africa/Cairo', new Date('2026-12-17T23:30:00Z'))).toBe('2026-12-18');
  });
});

describe('challenge points', () => {
  it('gives 35 for a perfect week: 21 + 6 + 8', () => {
    const s = weekScore(days, week(Array(7).fill(ALL)));
    expect(s).toMatchObject({ rulePoints: 21, streakBonus: 6, perfectWeekBonus: 8, total: 35 });
    expect(MAX_WEEK_POINTS).toBe(35);
  });

  it('counts one point per rule kept', () => {
    expect(weekScore(days, week([{ bedtime: 'met', games: 'missed', social: 'met' }])).total).toBe(2);
  });

  it('gives a streak bonus only for 3 perfect days in a row', () => {
    const broken = week([ALL, ALL, { ...ALL, games: 'missed' }, ALL, ALL, ALL, undefined]);
    expect(weekScore(days, broken)).toMatchObject({ rulePoints: 17, streakBonus: 3, perfectWeekBonus: 0, total: 20 });
  });

  it('gives the streak bonus only for the fixed groups Fri-Sun and Mon-Wed', () => {
    const offset = week([undefined, ALL, ALL, ALL, undefined, undefined, undefined]); // Sat-Mon
    expect(weekScore(days, offset).streakBonus).toBe(0);
    const firstGroup = week([ALL, ALL, ALL]);
    expect(weekScore(days, firstGroup).streakBonus).toBe(3);
  });

  it('lights the links between perfect days in the same group', () => {
    const row = streakRow(days, week([ALL, ALL, { ...ALL, social: 'missed' }, ALL, ALL, ALL, ALL]));
    expect(row.map((d) => d.linkLit)).toEqual([true, false, false, true, true, false, false]);
    expect(row.map((d) => d.linkedToNext)).toEqual([true, true, false, true, true, false, false]);
    expect(row.map((d) => d.bonusEarned)).toEqual([false, false, false, false, false, true, false]);
    expect(row[6].final).toBe(true);
    expect(row[2].points).toBe(2);
  });

  it('opens the box when every day is logged or the week is over', () => {
    const half = week([ALL, ALL]);
    expect(isWeekRevealed(days, half, '2026-12-15')).toBe(false);
    expect(isWeekRevealed(days, half, '2026-12-18')).toBe(true);
    const full = week(Array(7).fill({ bedtime: 'missed', games: 'met', social: 'missed' }));
    expect(isWeekRevealed(days, full, '2026-12-17')).toBe(true);
  });

  it('saves points only from opened weeks', () => {
    const log = { ...week([ALL]), '2026-12-04': ALL };
    expect(savedPoints(log, '2026-12-14')).toBe(3); // last week is over, this week still closed
  });

  it('reads Arabic digits in phone numbers', () => {
    expect(digitsOnly('٠١٠٠ ٠٠٠ ٠٠٠١')).toBe('01000000001');
  });
});
