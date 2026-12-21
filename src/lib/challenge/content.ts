/**
 * Text and prizes for the parents' challenge page. Accounts live in the Google Sheet.
 */

import type { Lang } from '@/lib/site-content';
import type { RuleId } from './points';
import type { ChallengeIconName } from '@/components/challenge/ChallengeIcon';

export interface ChallengeKid {
  id: string;
  /** Family id from the sheet. A teacher's list mixes families, so a child is family + id. */
  family?: string;
  name: Record<Lang, string>;
}

export interface ChallengeAccount {
  id: string;
  /** A parent's mobile number (digits), or a child's or teacher's username. */
  phone: string;
  /** Login code the academy gives the family. */
  code: string;
  kids: ChallengeKid[];
  /** 'sheet' when the account came from the Google Sheet, not the test list. */
  source?: 'sheet';
  /** parent can tick and change; child and teacher only look. Missing means parent. */
  role?: 'parent' | 'child' | 'teacher';
  /** A teacher's classes, from the sheet. */
  classes?: string[];
}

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
  /** Asked when a parent with unsaved ticks clicks a link to leave the page. */
  leave: { title: string; text: string; failed: string; save: string; go: string; stay: string };
  /** The Save bar under each child's week (parents only). */
  save: {
    button: string;
    saving: string;
    saved: string;
    dirty: string;
    failed: string;
    retry: string;
    clean: string;
  };
  viewOnly: string;
  streakChip: (days: number) => string;
  rules: Record<RuleId, { full: string; short: string; icon: ChallengeIconName }>;
  days: string[];
  login: {
    title: string;
    text: string;
    phone: string;
    code: string;
    showCode: string;
    hideCode: string;
    submit: string;
    error: string;
    offline: string;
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
  /** Points a teacher added or took away, shown on the child's card. */
  extra: { title: string; line: (points: number, reason: string, at: string) => string };
  teacher: {
    classTitle: (classes: string) => string;
    hint: string;
    week: string;
    total: string;
    streak: string;
    yesterday: { met: string; missed: string; none: string };
    open: (name: string) => string;
    back: string;
    empty: string;
    loading: string;
    loadError: string;
    retry: string;
    adjustTitle: string;
    adjustPoints: string;
    /** The allowed range, shown inside the points box. */
    adjustRange: (max: number) => string;
    adjustReason: string;
    add: string;
    subtract: string;
    adjustSaved: (points: number) => string;
    adjustFailed: string;
    undo: string;
    undone: string;
    undoFailed: string;
  };
  prizes: {
    button: string;
    title: string;
    note: string;
    close: string;
  };
  howPoints: { title: string; lines: string[] };
  /** For visitors who are not signed in: what the challenge is, and a sample week. */
  about: {
    jump: string;
    title: string;
    points: string[];
    sampleLabel: string;
    sampleName: string;
    accounts: string;
  };
}

const AR_DAYS = ['جمعة', 'سبت', 'أحد', 'اتنين', 'تلات', 'أربع', 'خميس'];
const EN_DAYS = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];

export const CHALLENGE: Record<Lang, ChallengeText> = {
  ar: {
    title: 'تحدي الشاشات الأسبوعي',
    intro: 'سجّل كل يوم التزام طفلك بالتحدي. أي 3 أيام ورا بعض يلتزم فيهم بالقواعد التلاتة بياخد 3 نقاط زيادة، وبعدها العد بيبدأ من جديد. ومكافأة يوم الخميس مفاجأة في الصندوق.',
    preview: 'نسخة تجريبية: اللي بتسجّله بيتحفظ على الجهاز ده بس.',
    previewSheet: 'نسخة تجريبية: اللي بتسجّله بيتحفظ في شيت الأكاديمية.',
    syncError: 'آخر تعديل ما اتحفظش. اتأكد من النت ودوس تاني.',
    leave: {
      title: 'في تعديلات لسه ما اتحفظتش',
      text: 'العلامات الجديدة لسه ما وصلتش للأكاديمية. لو خرجت من غير حفظ، هتفضل على الجهاز ده بس لحد ما تدوس حفظ.',
      failed: 'ما قدرناش نحفظ دلوقتي. اتأكد من النت وجرّب تاني، أو اخرج وهتفضل العلامات على الجهاز ده.',
      save: 'احفظ واخرج',
      go: 'اخرج من غير حفظ',
      stay: 'خليني هنا',
    },
    save: {
      button: 'حفظ',
      saving: 'بنحفظ…',
      saved: 'اتحفظ ✓',
      dirty: 'في تعديلات لسه ما اتحفظتش. دوس حفظ.',
      failed: 'ما اتحفظش. اتأكد من النت ودوس حفظ تاني.',
      retry: 'حفظ تاني',
      clean: 'كل اللي متسجّل محفوظ.',
    },
    viewOnly: 'عرض فقط: ولي الأمر هو اللي بيسجّل.',
    streakChip: (n) => (n === 0 ? 'السلسلة: 0' : `${n} ${n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? 'أيام' : 'يوم'} ورا بعض`),
    rules: {
      bedtime: { full: 'كل الأجهزة والشاشات مقفولة الساعة 10:30 بالليل', short: 'قفل 10:30', icon: 'moon' },
      games: { full: 'ألعاب ساعة واحدة في اليوم بالكتير', short: 'ألعاب ساعة', icon: 'game' },
      social: { full: 'سوشيال ميديا نص ساعة في اليوم بالكتير', short: 'سوشيال ½ ساعة', icon: 'phone' },
    },
    days: AR_DAYS,
    login: {
      title: 'تسجيل الدخول',
      text: 'ولي الأمر يدخل برقم الموبايل، والطالب أو المدرس باسم الدخول، ومعاه الكود اللي الأكاديمية بعتته.',
      phone: 'رقم الموبايل أو اسم الدخول',
      code: 'كود الدخول',
      showCode: 'إظهار الكود',
      hideCode: 'إخفاء الكود',
      submit: 'دخول',
      error: 'البيانات أو الكود مش صحيح.',
      offline: 'مش قادرين نوصل دلوقتي. جرّب تاني بعد شوية.',
    },
    logout: 'خروج',
    week: (from, to) => `من ${from} لـ ${to}`,
    thisWeek: 'الأسبوع ده',
    prevWeek: 'الأسبوع اللي فات',
    nextWeek: 'الأسبوع اللي بعده',
    legend: { met: 'التزم', missed: 'ما التزمش', empty: 'لسه ما اتسجلش', tap: 'اضغط على الدايرة مرة لـ ✓، ومرتين لـ ✗، وتالت مرة تمسحها. وبعد ما تخلّص دوس حفظ.' },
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
    extra: {
      title: 'نقاط من المدرس',
      line: (points, reason, at) => `${points > 0 ? '+' : '−'}${Math.abs(points)}${reason ? ` · ${reason}` : ''} · ${at.slice(0, 10)}`,
    },
    teacher: {
      classTitle: (classes) => (classes ? `فصل ${classes}` : 'الفصل'),
      hint: 'دوس على اسم الطالب علشان تشوف أسبوعه وتضيف أو تخصم نقاط.',
      week: 'الأسبوع',
      total: 'الرصيد',
      streak: 'السلسلة',
      yesterday: { met: 'امبارح: التزم بكل القواعد', missed: 'امبارح: فوّت قاعدة', none: 'امبارح: لسه ما اتسجلش' },
      open: (name) => `افتح أسبوع ${name}`,
      back: 'رجوع للفصل',
      empty: 'مفيش طلاب في فصلك لسه.',
      loading: 'بنحمّل الفصل…',
      loadError: 'مش قادرين نحمّل الفصل دلوقتي.',
      retry: 'جرّب تاني',
      adjustTitle: 'نقاط من المدرس',
      adjustPoints: 'عدد النقاط',
      adjustRange: (max) => `من 1 إلى ${max}`,
      adjustReason: 'السبب (اختياري)',
      add: 'إضافة',
      subtract: 'خصم',
      adjustSaved: (points) => `اتسجلت: ${points > 0 ? '+' : '−'}${Math.abs(points)}`,
      adjustFailed: 'ما اتسجلتش. جرّب تاني.',
      undo: 'تراجع عن آخر تعديل',
      undone: 'اتلغت.',
      undoFailed: 'ما لقيناش آخر تعديل، يمكن اتمسح من الشيت.',
    },
    prizes: {
      button: 'الجوايز',
      title: 'جوايز الأكاديمية',
      note: 'صور الجوايز ونقاطها جاية قريب.',
      close: 'قفل',
    },
    howPoints: {
      title: 'إزاي النقاط بتتحسب',
      lines: [
        'نقطة لكل قاعدة التزم بيها في اليوم (3 نقاط في اليوم بالكتير).',
        '3 نقاط مكافأة لأي 3 أيام ورا بعض التزم فيهم بالقواعد التلاتة، من أي يوم يبدأ. بعد المكافأة العد بيبدأ من جديد.',
        'لو فوّت يوم، السلسلة بترجع صفر.',
        'لو الأسبوع كله كامل لحد الخميس، بيكسب مكافأة مفاجأة بتظهر لما الصندوق يتفتح.',
      ],
    },
    about: {
      jump: 'عندك حساب؟ سجّل دخول',
      title: 'التحدي في دقيقة',
      points: [
        'كل يوم ولي الأمر بيعلّم على 3 قواعد: الشاشات مقفولة 10:30، ساعة ألعاب، ونص ساعة سوشيال ميديا.',
        'كل قاعدة اتنفذت بنقطة، و3 أيام ورا بعض كاملين بـ 3 نقاط زيادة.',
        'صندوق النقاط بيتفتح آخر الأسبوع، والنقاط بتتبدل بجوايز من الأكاديمية.',
        'الطفل بيتابع نقاطه بحسابه، والمدرس بيشوف الفصل كله ويقدر يضيف نقاط على المجهود.',
      ],
      sampleLabel: 'مثال لأسبوع (مش حساب حقيقي)',
      sampleName: 'طفلك',
      accounts: 'الحسابات لأهالي طلاب تك سيدز. لو ابنك معانا ومعندكش حساب، كلمنا على واتساب.',
    },
  },
  en: {
    title: 'Weekly screen challenge',
    intro: "Log your child's challenge every day. Any 3 days in a row with all three rules kept earn 3 extra points, then the count starts again. Thursday's reward is a surprise in the box.",
    preview: 'Preview: what you log is saved on this device only.',
    previewSheet: 'Preview: what you log is saved to the academy’s sheet.',
    syncError: 'Your last change wasn’t saved. Check your connection and tap again.',
    leave: {
      title: 'You have changes that aren’t saved',
      text: 'Your new ticks haven’t reached the academy yet. If you leave without saving, they stay on this device only until you press Save.',
      failed: 'We couldn’t save right now. Check your connection and try again, or leave and the ticks stay on this device.',
      save: 'Save and leave',
      go: 'Leave without saving',
      stay: 'Stay here',
    },
    save: {
      button: 'Save',
      saving: 'Saving…',
      saved: 'Saved ✓',
      dirty: 'You have changes that aren’t saved yet. Press Save.',
      failed: 'Not saved. Check your connection and press Save again.',
      retry: 'Save again',
      clean: 'Everything here is saved.',
    },
    viewOnly: 'View only: the parent does the logging.',
    streakChip: (n) => (n === 0 ? 'Streak: 0' : `${n}-day streak`),
    rules: {
      bedtime: { full: 'All devices and screens off at 10:30 PM', short: 'Off 10:30', icon: 'moon' },
      games: { full: 'Games: 1 hour a day at most', short: 'Games 1h', icon: 'game' },
      social: { full: 'Social media: 30 minutes a day at most', short: 'Social 30m', icon: 'phone' },
    },
    days: EN_DAYS,
    login: {
      title: 'Sign in',
      text: 'Parents sign in with their mobile number, students and teachers with their username, plus the code the academy sent.',
      phone: 'Mobile number or username',
      code: 'Login code',
      showCode: 'Show code',
      hideCode: 'Hide code',
      submit: 'Sign in',
      error: 'That login or code is not right.',
      offline: 'We can’t connect right now. Please try again in a moment.',
    },
    logout: 'Sign out',
    week: (from, to) => `${from} to ${to}`,
    thisWeek: 'This week',
    prevWeek: 'Previous week',
    nextWeek: 'Next week',
    legend: { met: 'Kept it', missed: 'Missed it', empty: 'Not logged yet', tap: 'Tap a circle once for ✓, twice for ✗, and a third time to clear it. When you’re done, press Save.' },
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
    extra: {
      title: 'Points from the teacher',
      line: (points, reason, at) => `${points > 0 ? '+' : '−'}${Math.abs(points)}${reason ? ` · ${reason}` : ''} · ${at.slice(0, 10)}`,
    },
    teacher: {
      classTitle: (classes) => (classes ? `Class ${classes}` : 'Class'),
      hint: "Tap a student's name to see their week and add or take away points.",
      week: 'Week',
      total: 'Total',
      streak: 'Streak',
      yesterday: { met: 'Yesterday: all rules kept', missed: 'Yesterday: missed a rule', none: 'Yesterday: not logged yet' },
      open: (name) => `Open ${name}'s week`,
      back: 'Back to the class',
      empty: 'No students in your class yet.',
      loading: 'Loading the class…',
      loadError: 'We can’t load the class right now.',
      retry: 'Try again',
      adjustTitle: 'Points from the teacher',
      adjustPoints: 'Points',
      adjustRange: (max) => `1 to ${max}`,
      adjustReason: 'Reason (optional)',
      add: 'Add',
      subtract: 'Take away',
      adjustSaved: (points) => `Saved: ${points > 0 ? '+' : '−'}${Math.abs(points)}`,
      adjustFailed: 'Not saved. Please try again.',
      undo: 'Undo last change',
      undone: 'Undone.',
      undoFailed: 'Couldn’t find the last change; it may have been removed from the sheet.',
    },
    prizes: {
      button: 'Prizes',
      title: 'Academy prizes',
      note: 'Prize pictures and their points are coming soon.',
      close: 'Close',
    },
    howPoints: {
      title: 'How points work',
      lines: [
        'One point for each rule kept that day (3 a day at most).',
        'A 3-point bonus for any 3 days in a row with all three rules kept, starting on any day. After the bonus the count starts again.',
        'Missing a day resets the streak to 0.',
        'A perfect week through Thursday earns a surprise bonus that shows when the box opens.',
      ],
    },
    about: {
      jump: 'Have an account? Sign in',
      title: 'The challenge in a minute',
      points: [
        'Every day the parent ticks 3 rules: screens off at 10:30, one hour of games, half an hour of social media.',
        'Each rule kept is a point, and 3 full days in a row earn 3 extra points.',
        'The points box opens at the end of the week, and points turn into prizes from the academy.',
        'Children follow their points with their own login; the teacher sees the whole class and can add points for effort.',
      ],
      sampleLabel: 'A sample week (not a real account)',
      sampleName: 'Your child',
      accounts: 'Accounts are for families of TechSeeds students. If your child studies with us and you have no account, message us on WhatsApp.',
    },
  },
};
