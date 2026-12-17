/**
 * Text, prizes and test accounts for the parents' challenge page.
 * Prizes and accounts here are PLACEHOLDERS for the first version.
 */

import type { Lang } from '@/lib/site-content';
import type { RuleId } from './points';

export interface ChallengeKid {
  id: string;
  name: Record<Lang, string>;
}

export interface ChallengeAccount {
  id: string;
  /** Egyptian mobile number, digits only. */
  phone: string;
  /** Login code the academy gives the family. */
  code: string;
  kids: ChallengeKid[];
  /** 'sheet' when the account came from the Google Sheet, not the test list. */
  source?: 'sheet';
}

/**
 * TEST ACCOUNTS ONLY. They let the preview be tried before real parent accounts exist.
 * Real accounts must live on the server, never in this file.
 */
export const TEST_ACCOUNTS: ChallengeAccount[] = [
  {
    id: 'test-family-1',
    phone: '01000000001',
    code: '1111',
    kids: [
      { id: 'kid-a', name: { ar: 'يوسف (تجريبي)', en: 'Youssef (test)' } },
      { id: 'kid-b', name: { ar: 'سلمى (تجريبي)', en: 'Salma (test)' } },
    ],
  },
  {
    id: 'test-family-2',
    phone: '01000000002',
    code: '2222',
    kids: [{ id: 'kid-a', name: { ar: 'آدم (تجريبي)', en: 'Adam (test)' } }],
  },
];

/** How many weeks back a parent can open to edit. */
export const WEEKS_BACK = 4;

export interface Prize {
  id: string;
  name: Record<Lang, string>;
  points: number;
  /** Put a picture in /public/media/prizes/ and its path here. Until then an icon shows. */
  image?: string;
  icon: string;
}

/** PLACEHOLDER prizes and point values, to be replaced with the academy's real prizes. */
export const PRIZES: Prize[] = [
  { id: 'stickers', name: { ar: 'باكو استيكرز', en: 'Sticker pack' }, points: 20, icon: '⭐' },
  { id: 'keychain', name: { ar: 'ميدالية TechSeeds', en: 'TechSeeds keychain' }, points: 35, icon: '🔑' },
  { id: 'notebook', name: { ar: 'كشكول المبرمج', en: "Coder's notebook" }, points: 60, icon: '📒' },
  { id: 'tshirt', name: { ar: 'تيشيرت TechSeeds', en: 'TechSeeds T-shirt' }, points: 100, icon: '👕' },
  { id: 'robot', name: { ar: 'روبوت صغير للتركيب', en: 'Mini robot kit' }, points: 150, icon: '🤖' },
];

export interface ChallengeText {
  title: string;
  intro: string;
  preview: string;
  previewSheet: string;
  /** Shown under a child's card when a change could not reach the sheet. */
  syncError: string;
  rules: Record<RuleId, { full: string; short: string; icon: string }>;
  days: string[];
  login: {
    title: string;
    text: string;
    phone: string;
    code: string;
    submit: string;
    error: string;
    offline: string;
    testTitle: string;
    testLine: (phone: string, code: string, kids: number) => string;
  };
  logout: string;
  week: (from: string, to: string) => string;
  thisWeek: string;
  prevWeek: string;
  nextWeek: string;
  legend: { met: string; missed: string; empty: string; tap: string };
  today: string;
  locked: string;
  markLabel: (rule: string, day: string, mark: 'met' | 'missed' | 'empty') => string;
  box: {
    word: string;
    closed: string;
    open: string;
    rules: string;
    streak: string;
    perfect: string;
    total: string;
    soFar: string;
  };
  streak: {
    label: string;
    aria: string;
    dayLabel: (day: string, points: number, bonus: boolean | null) => string;
  };
  saved: (n: number) => string;
  prizes: {
    button: string;
    title: string;
    note: string;
    placeholder: string;
    points: (n: number) => string;
    close: string;
  };
  howPoints: { title: string; lines: string[] };
}

const AR_DAYS = ['جمعة', 'سبت', 'أحد', 'اتنين', 'تلات', 'أربع', 'خميس'];
const EN_DAYS = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];

export const CHALLENGE: Record<Lang, ChallengeText> = {
  ar: {
    title: 'تحدي الشاشات الأسبوعي',
    intro: 'سجّل كل يوم التزام طفلك بالتحدي. كل 3 أيام ورا بعض يلتزم فيهم بالقواعد التلاتة بياخد 3 نقاط زيادة، ومكافأة يوم الخميس مفاجأة في الصندوق.',
    preview: 'نسخة تجريبية: اللي بتسجّله بيتحفظ على الجهاز ده بس.',
    previewSheet: 'نسخة تجريبية: اللي بتسجّله بيتحفظ في شيت الأكاديمية.',
    syncError: 'آخر تعديل ما اتحفظش. اتأكد من النت ودوس تاني.',
    rules: {
      bedtime: { full: 'كل الأجهزة والشاشات مقفولة الساعة 10:30 بالليل', short: 'قفل 10:30', icon: '🌙' },
      games: { full: 'ألعاب ساعة واحدة في اليوم بالكتير', short: 'ألعاب ساعة', icon: '🎮' },
      social: { full: 'سوشيال ميديا نص ساعة في اليوم بالكتير', short: 'سوشيال ½ ساعة', icon: '📱' },
    },
    days: AR_DAYS,
    login: {
      title: 'دخول أولياء الأمور',
      text: 'ادخل برقم الموبايل والكود اللي الأكاديمية بعتتهولك.',
      phone: 'رقم الموبايل',
      code: 'كود الدخول',
      submit: 'دخول',
      error: 'الرقم أو الكود مش صحيح.',
      offline: 'مش قادرين نوصل دلوقتي. جرّب تاني بعد شوية.',
      testTitle: 'حسابات تجريبية للمعاينة',
      testLine: (phone, code, kids) => `${phone} · كود ${code} · ${kids === 1 ? 'طفل واحد' : `${kids} أطفال`}`,
    },
    logout: 'خروج',
    week: (from, to) => `من ${from} لـ ${to}`,
    thisWeek: 'الأسبوع ده',
    prevWeek: 'الأسبوع اللي فات',
    nextWeek: 'الأسبوع اللي بعده',
    legend: { met: 'التزم', missed: 'ما التزمش', empty: 'لسه ما اتسجلش', tap: 'اضغط على الدايرة مرة لـ ✓، ومرتين لـ ✗، وتالت مرة تمسحها.' },
    today: 'النهاردة',
    locked: 'لسه ما جاش',
    markLabel: (rule, day, mark) =>
      `${rule}، ${day}: ${mark === 'met' ? 'التزم' : mark === 'missed' ? 'ما التزمش' : 'لسه ما اتسجلش'}`,
    box: {
      word: 'نقاط',
      closed: 'بيتفتح لما الأسبوع يخلص',
      open: 'نقاط الأسبوع',
      rules: 'نقاط الأيام',
      streak: 'مكافأة السلسلة',
      perfect: 'مفاجأة الأسبوع الكامل',
      total: 'المجموع',
      soFar: 'لحد دلوقتي',
    },
    streak: {
      label: 'السلسلة',
      aria: 'نقاط كل يوم وسلسلة الأيام',
      dayLabel: (day, points, bonus) =>
        `${day}: ${points} نقاط${bonus === null ? '' : bonus ? '، كسب مكافأة السلسلة' : '، كمّل السلسلة علشان المكافأة'}`,
    },
    saved: (n) => `رصيد النقاط: ${n}`,
    prizes: {
      button: 'الجوايز',
      title: 'جوايز الأكاديمية',
      note: 'الصور والنقاط دي أمثلة مؤقتة لحد ما نحدد الجوايز الحقيقية.',
      placeholder: 'صورة مؤقتة',
      points: (n) => `${n} نقطة`,
      close: 'قفل',
    },
    howPoints: {
      title: 'إزاي النقاط بتتحسب',
      lines: [
        'نقطة لكل قاعدة التزم بيها في اليوم (3 نقاط في اليوم بالكتير).',
        '3 نقاط مكافأة لو التزم بالقواعد التلاتة من الجمعة للحد، و3 تانيين من الاتنين للأربع.',
        'لو الأسبوع كله كامل لحد الخميس، بيكسب مكافأة مفاجأة بتظهر لما الصندوق يتفتح. أقصى مجموع في الأسبوع 35 نقطة.',
      ],
    },
  },
  en: {
    title: 'Weekly screen challenge',
    intro: "Log your child's challenge every day. Each 3 days in a row with all three rules kept earn 3 extra points, and Thursday's reward is a surprise in the box.",
    preview: 'Preview: what you log is saved on this device only.',
    previewSheet: 'Preview: what you log is saved to the academy’s sheet.',
    syncError: 'Your last change wasn’t saved. Check your connection and tap again.',
    rules: {
      bedtime: { full: 'All devices and screens off at 10:30 PM', short: 'Off 10:30', icon: '🌙' },
      games: { full: 'Games: 1 hour a day at most', short: 'Games 1h', icon: '🎮' },
      social: { full: 'Social media: 30 minutes a day at most', short: 'Social 30m', icon: '📱' },
    },
    days: EN_DAYS,
    login: {
      title: 'Parent login',
      text: 'Sign in with your mobile number and the code the academy sent you.',
      phone: 'Mobile number',
      code: 'Login code',
      submit: 'Sign in',
      error: 'That number or code is not right.',
      offline: 'We can’t connect right now. Please try again in a moment.',
      testTitle: 'Test accounts for the preview',
      testLine: (phone, code, kids) => `${phone} · code ${code} · ${kids === 1 ? '1 child' : `${kids} children`}`,
    },
    logout: 'Sign out',
    week: (from, to) => `${from} to ${to}`,
    thisWeek: 'This week',
    prevWeek: 'Previous week',
    nextWeek: 'Next week',
    legend: { met: 'Kept it', missed: 'Missed it', empty: 'Not logged yet', tap: 'Tap a circle once for ✓, twice for ✗, and a third time to clear it.' },
    today: 'Today',
    locked: 'Not yet',
    markLabel: (rule, day, mark) =>
      `${rule}, ${day}: ${mark === 'met' ? 'kept it' : mark === 'missed' ? 'missed it' : 'not logged yet'}`,
    box: {
      word: 'Points',
      closed: 'Opens when the week ends',
      open: "This week's points",
      rules: 'Daily points',
      streak: 'Streak bonus',
      perfect: 'Perfect week surprise',
      total: 'Total',
      soFar: 'So far',
    },
    streak: {
      label: 'Streak',
      aria: 'Points for each day and the streak',
      dayLabel: (day, points, bonus) =>
        `${day}: ${points} points${bonus === null ? '' : bonus ? ', streak bonus earned' : ', finish the streak for the bonus'}`,
    },
    saved: (n) => `Points saved: ${n}`,
    prizes: {
      button: 'Prizes',
      title: 'Academy prizes',
      note: 'These pictures and points are placeholders until the real prizes are set.',
      placeholder: 'Placeholder picture',
      points: (n) => `${n} points`,
      close: 'Close',
    },
    howPoints: {
      title: 'How points work',
      lines: [
        'One point for each rule kept that day (3 a day at most).',
        'A 3-point bonus for all three rules kept Friday to Sunday, and another for Monday to Wednesday.',
        'A perfect week through Thursday earns a surprise bonus that shows when the box opens. The most a week can give is 35 points.',
      ],
    },
  },
};
