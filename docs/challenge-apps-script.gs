/**
 * Tech Seeds parents' screen-time challenge -> two Google Sheets.
 *
 * Paste this into Extensions > Apps Script of the ACCOUNTS sheet
 * ("Tech Seeds – تحدي الشاشات – الحسابات"), then deploy it as a web app.
 * Steps: docs/challenge-sheet-setup.md
 *
 * Accounts sheet, FIRST tab "الدخول": one row per login.
 *   A الدور · B الاسم · C الموبايل أو اسم الدخول · D كود الدخول · E رقم العائلة · F رقم الطفل (للطالب) · G ملاحظات
 *   H الفصول (للمدرس): the teacher's classes, separated by commas, e.g. GD1, GD2. * means every class.
 *   الدور: ولي أمر (parent: sees and ticks every child of the family; empty also means parent),
 *          طفل (child: sees only the child in column F), مدرس (teacher: sees the children of his classes, no family).
 *   Children and teachers are view only: the script refuses their saves.
 * Accounts sheet, SECOND tab "الأطفال": one row per child.
 *   A رقم العائلة · B رقم الطفل · C اسم الطفل · D اسم الطفل بالإنجليزي · E ملاحظات · F الفصل (class)
 * Records sheet, first tab, one row per child per day:
 *   آخر تعديل · رقم العائلة · رقم الطفل · اسم الطفل · اليوم · قفل 10:30 · ألعاب ساعة · سوشيال ½ ساعة · نقاط اليوم (formula)
 * Records sheet, tab "نقاط المدرس": points a teacher added or took away, one row each:
 *   الوقت · رقم العائلة · رقم الطفل · اسم الطفل · النقاط (+/−) · السبب · المدرس · الرقم (for Undo)
 */

// The ID of the RECORDS sheet ("Tech Seeds – تحدي الشاشات – السجلات"): the part of its link between /d/ and /edit.
const RECORDS_ID = '1bdNXU1DAUA05kBBUf3cBidFWzWM_4mUQcoeMHCYzrSI';

// Optional. If you set a value here, put the same value in Vercel as CHALLENGE_WEBHOOK_SECRET.
const SECRET = '';

const MET = 'التزم';
const MISSED = 'ما التزمش';
const RULES = ['bedtime', 'games', 'social'];
const TEACHER_TAB = 'نقاط المدرس';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (SECRET && data.secret !== SECRET) return reply({ ok: false, error: 'secret' });

    const user = findLogin(data.login || data.phone || '', data.code || '');
    if (!user) return reply({ ok: false, error: 'login' });

    if (data.action === 'login') {
      return reply({
        ok: true,
        role: user.role,
        canEdit: user.role === 'parent',
        classes: user.classes || [],
        family: { id: user.familyId, kids: user.kids },
      });
    }

    // A teacher's whole class in one call: every child's days and teacher points.
    if (data.action === 'class') {
      if (user.role !== 'teacher') return reply({ ok: false, error: 'teacher-only' });
      const logs = {};
      const extras = {};
      const allLogs = loadAllLogs();
      const allExtras = loadAllExtras();
      user.kids.forEach((k) => {
        const key = k.family + '/' + k.id;
        logs[key] = allLogs[key] || {};
        extras[key] = allExtras[key] || [];
      });
      return reply({ ok: true, logs, extras });
    }

    const kid = findKid(user, String(data.kid || ''), String(data.family || ''));
    if (!kid) return reply({ ok: false, error: 'kid' });

    if (data.action === 'load') {
      const key = kid.family + '/' + kid.id;
      return reply({ ok: true, log: loadLog(kid.family, kid.id), extra: loadAllExtras()[key] || [] });
    }
    if (data.action === 'adjust') {
      if (user.role !== 'teacher') return reply({ ok: false, error: 'teacher-only' });
      const points = Number(data.points);
      if (!Number.isInteger(points) || points === 0 || Math.abs(points) > 500) return reply({ ok: false, error: 'points' });
      const id = addExtra(kid, points, String(data.reason || '').slice(0, 100), user.name);
      return reply({ ok: true, id });
    }
    if (data.action === 'undo') {
      if (user.role !== 'teacher') return reply({ ok: false, error: 'teacher-only' });
      return reply(removeExtra(kid, String(data.id || '')) ? { ok: true } : { ok: false, error: 'not-found' });
    }
    if (data.action === 'save') {
      if (user.role !== 'parent') return reply({ ok: false, error: 'view-only' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date))) return reply({ ok: false, error: 'date' });
      saveDay(kid, String(data.date), data.day || {});
      return reply({ ok: true });
    }
    return reply({ ok: false, error: 'action' });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

/** Spaces removed, Arabic digits made plain, letters in capitals, so "moazgd" matches "MoazGD". */
function norm(value) {
  return String(value)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, '')
    .toUpperCase();
}

function roleOf(cell) {
  const r = String(cell).trim().toLowerCase();
  if (r === 'طفل' || r === 'child' || r === 'student') return 'child';
  if (r === 'مدرس' || r === 'teacher') return 'teacher';
  return 'parent';
}

function tab(index) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheets()[index].getDataRange().getDisplayValues().slice(1);
}

/** Every child on the Kids tab. */
function allKids() {
  return tab(1)
    .filter((r) => String(r[0]).trim() && String(r[1]).trim())
    .map((r) => ({
      id: String(r[1]).trim(),
      family: String(r[0]).trim(),
      name: { ar: String(r[2]).trim(), en: String(r[3]).trim() || String(r[2]).trim() },
      group: norm(r[5]),
    }));
}

/** A teacher's classes from column H: "GD1, GD2" -> ['GD1', 'GD2']. */
function classesOf(cell) {
  return String(cell)
    .split(/[,،]/)
    .map(norm)
    .filter(Boolean);
}

/** What the page gets for a child: no class field. */
function publicKid(k) {
  return { id: k.id, family: k.family, name: k.name };
}

/**
 * One row per login on the first tab.
 * Parent: every child of the family. Child: the one child in column F.
 * Teacher: the children whose class is in column H.
 */
function findLogin(login, code) {
  login = norm(login);
  code = norm(code);
  if (!login || !code) return null;
  const row = tab(0).find((r) => norm(r[2]) === login && norm(r[3]) === code);
  if (!row) return null;
  const role = roleOf(row[0]);
  const family = String(row[4]).trim();
  const kids = allKids();

  if (role === 'teacher') {
    const classes = classesOf(row[7]);
    const all = classes.indexOf('*') !== -1;
    const mine = kids.filter((k) => all || (k.group && classes.indexOf(k.group) !== -1));
    return { role, familyId: 'all', kids: mine.map(publicKid), classes, name: String(row[1]).trim() };
  }
  if (!family) return null;
  if (role === 'child') {
    const kid = kids.find((k) => k.family === family && k.id === String(row[5]).trim());
    return kid ? { role, familyId: family, kids: [publicKid(kid)] } : null;
  }
  const mine = kids.filter((k) => k.family === family);
  return mine.length ? { role, familyId: family, kids: mine.map(publicKid) } : null;
}

/** The child must be one this login may see. A teacher passes the family too. */
function findKid(user, kidId, familyId) {
  const matches = user.kids.filter((k) => k.id === kidId && (!familyId || k.family === familyId));
  return matches.length === 1 ? matches[0] : null;
}

function records() {
  return SpreadsheetApp.openById(RECORDS_ID).getSheets()[0];
}

function toMark(cell) {
  if (cell === MET) return 'met';
  if (cell === MISSED) return 'missed';
  return undefined;
}

function toCell(mark) {
  if (mark === 'met') return MET;
  if (mark === 'missed') return MISSED;
  return '';
}

/**
 * One day's marks from a records row, or null when the row has none.
 * If a child has more than one row for the same day (an old copy, or a row typed by hand),
 * the row with the newest "آخر تعديل" time counts, so the last save always wins.
 */
function dayOf(r) {
  const day = {};
  RULES.forEach((rule, i) => {
    const mark = toMark(r[5 + i]);
    if (mark) day[rule] = mark;
  });
  return Object.keys(day).length ? day : null;
}

/** True when this row is at least as new as the one already kept for that day. */
function newer(seen, key, stamp) {
  return !(key in seen) || String(stamp) >= seen[key];
}

function loadLog(familyId, kidId) {
  const rows = records().getDataRange().getDisplayValues().slice(1);
  const log = {};
  const seen = {};
  rows.forEach((r) => {
    if (r[1] !== familyId || r[2] !== kidId || !r[4]) return;
    if (!newer(seen, r[4], r[0])) return;
    seen[r[4]] = String(r[0]);
    const day = dayOf(r);
    if (day) log[r[4]] = day;
    else delete log[r[4]];
  });
  return log;
}

/** Every child's days in one read: { 'F003/K1': { '2026-12-19': {...} } }. */
function loadAllLogs() {
  const rows = records().getDataRange().getDisplayValues().slice(1);
  const logs = {};
  const seen = {};
  rows.forEach((r) => {
    if (!r[1] || !r[2] || !r[4]) return;
    const key = r[1] + '/' + r[2];
    const dayKey = key + '|' + r[4];
    if (!newer(seen, dayKey, r[0])) return;
    seen[dayKey] = String(r[0]);
    const day = dayOf(r);
    const log = (logs[key] = logs[key] || {});
    if (day) log[r[4]] = day;
    else delete log[r[4]];
  });
  return logs;
}

function teacherTab() {
  return SpreadsheetApp.openById(RECORDS_ID).getSheetByName(TEACHER_TAB);
}

/** Teacher points by child: { 'F003/K1': [{ at, points, reason, by }] }. */
function loadAllExtras() {
  const sheet = teacherTab();
  if (!sheet) return {};
  const out = {};
  sheet.getDataRange().getDisplayValues().slice(1).forEach((r) => {
    const points = Number(r[4]);
    if (!r[1] || !r[2] || !points) return;
    const key = r[1] + '/' + r[2];
    (out[key] = out[key] || []).push({ at: r[0], points, reason: r[5], by: r[6], id: r[7] || '' });
  });
  return out;
}

function addExtra(kid, points, reason, teacher) {
  const sheet = teacherTab();
  if (!sheet) throw new Error('missing tab ' + TEACHER_TAB);
  const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
  // A reason starting with = + - @ would run as a formula, so keep it as text.
  const safeReason = /^[=+\-@]/.test(reason) ? "'" + reason : reason;
  const id = Utilities.getUuid();
  sheet.appendRow([now, kid.family, kid.id, kid.name.ar, points, safeReason, teacher, id]);
  return id;
}

/** Undo: deletes the teacher-points row with this id, only for this child. */
function removeExtra(kid, id) {
  if (!id) return false;
  const sheet = teacherTab();
  if (!sheet) return false;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const rows = sheet.getDataRange().getDisplayValues();
    for (let i = rows.length - 1; i >= 1; i -= 1) {
      if (rows[i][7] === id && rows[i][1] === kid.family && rows[i][2] === kid.id) {
        sheet.deleteRow(i + 1);
        return true;
      }
    }
    return false;
  } finally {
    lock.releaseLock();
  }
}

/** Updates the child's row for that day, or adds one. */
function saveDay(kid, date, day) {
  const familyId = kid.family;
  const sheet = records();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const rows = sheet.getDataRange().getDisplayValues();
    // Saving the same day again updates that day's row. If the day somehow has more than
    // one row, every one of them gets the new marks, so an old copy can never win.
    const matches = [];
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i][1] === familyId && rows[i][2] === kid.id && rows[i][4] === date) matches.push(i + 1);
    }
    if (!matches.length) {
      // First row with nothing in the date column (column I holds a formula for every row).
      const dates = sheet.getRange('E:E').getDisplayValues();
      let rowIndex = dates.findIndex((d, i) => i > 0 && !d[0]) + 1;
      if (rowIndex === 0) rowIndex = dates.length + 1;
      matches.push(rowIndex);
    }
    const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    const values = [now, familyId, kid.id, kid.name.ar, date].concat(RULES.map((r) => toCell(day[r])));
    matches.forEach((rowIndex) => {
      const range = sheet.getRange(rowIndex, 1, 1, values.length);
      range.setNumberFormat('@'); // plain text, so dates stay as typed
      range.setValues([values]);
    });
  } finally {
    lock.releaseLock();
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
