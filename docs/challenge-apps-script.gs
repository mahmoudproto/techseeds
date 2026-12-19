/**
 * Tech Seeds parents' screen-time challenge -> two Google Sheets.
 *
 * Paste this into Extensions > Apps Script of the ACCOUNTS sheet
 * ("Tech Seeds – تحدي الشاشات – الحسابات"), then deploy it as a web app.
 * Steps: docs/challenge-sheet-setup.md
 *
 * Accounts sheet, first tab, one row per login (a parent has one row per child):
 *   A رقم العائلة · B الاسم · C الموبايل أو اسم الدخول · D كود الدخول · E رقم الطفل
 *   F اسم الطفل · G اسم الطفل بالإنجليزي · H ملاحظات · I الدور
 * الدور (role): ولي أمر (parent, can tick and change; empty also means parent),
 *               طفل (child, sees only his own points), مدرس (teacher, sees every child).
 * Children and teachers are view only: the script refuses their saves.
 * Records sheet, first tab, one row per child per day:
 *   آخر تعديل · رقم العائلة · رقم الطفل · اسم الطفل · اليوم · قفل 10:30 · ألعاب ساعة · سوشيال ½ ساعة · نقاط اليوم (formula)
 */

// The ID of the RECORDS sheet ("Tech Seeds – تحدي الشاشات – السجلات"): the part of its link between /d/ and /edit.
const RECORDS_ID = '1bdNXU1DAUA05kBBUf3cBidFWzWM_4mUQcoeMHCYzrSI';

// Optional. If you set a value here, put the same value in Vercel as CHALLENGE_WEBHOOK_SECRET.
const SECRET = '';

const MET = 'التزم';
const MISSED = 'ما التزمش';
const RULES = ['bedtime', 'games', 'social'];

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
        family: { id: user.familyId, kids: user.kids },
      });
    }

    const kid = findKid(user, String(data.kid || ''), String(data.family || ''));
    if (!kid) return reply({ ok: false, error: 'kid' });

    if (data.action === 'load') return reply({ ok: true, log: loadLog(kid.family, kid.id) });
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

function accountRows() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getDataRange().getDisplayValues().slice(1);
}

function kidOf(r) {
  return {
    id: String(r[4]).trim(),
    family: String(r[0]).trim(),
    name: { ar: String(r[5]).trim(), en: String(r[6]).trim() || String(r[5]).trim() },
  };
}

/**
 * Parent: every parent row with this phone and code (one per child).
 * Child: the one row with this username and code.
 * Teacher: every child listed under a parent, in all families.
 */
function findLogin(login, code) {
  login = norm(login);
  code = norm(code);
  if (!login || !code) return null;
  const rows = accountRows();
  const mine = rows.filter((r) => norm(r[2]) === login && norm(r[3]) === code);
  if (!mine.length) return null;
  const role = roleOf(mine[0][8]);

  if (role === 'teacher') {
    const seen = {};
    const kids = rows
      .filter((r) => roleOf(r[8]) === 'parent' && r[0] && r[4])
      .map(kidOf)
      .filter((k) => !seen[k.family + '/' + k.id] && (seen[k.family + '/' + k.id] = true));
    return { role, familyId: 'all', kids };
  }

  const rowsForRole = mine.filter((r) => roleOf(r[8]) === role && r[0] && r[4]);
  if (!rowsForRole.length) return null;
  const kids = role === 'child' ? [kidOf(rowsForRole[0])] : rowsForRole.map(kidOf);
  return { role, familyId: kids[0].family, kids };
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

function loadLog(familyId, kidId) {
  const rows = records().getDataRange().getDisplayValues().slice(1);
  const log = {};
  rows.forEach((r) => {
    if (r[1] !== familyId || r[2] !== kidId || !r[4]) return;
    const day = {};
    RULES.forEach((rule, i) => {
      const mark = toMark(r[5 + i]);
      if (mark) day[rule] = mark;
    });
    if (Object.keys(day).length) log[r[4]] = day;
  });
  return log;
}

/** Updates the child's row for that day, or adds one. */
function saveDay(kid, date, day) {
  const familyId = kid.family;
  const sheet = records();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const rows = sheet.getDataRange().getDisplayValues();
    let rowIndex = -1;
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i][1] === familyId && rows[i][2] === kid.id && rows[i][4] === date) {
        rowIndex = i + 1;
        break;
      }
    }
    if (rowIndex === -1) {
      // First row with nothing in the date column (column I holds a formula for every row).
      const dates = sheet.getRange('E:E').getDisplayValues();
      rowIndex = dates.findIndex((d, i) => i > 0 && !d[0]) + 1;
      if (rowIndex === 0) rowIndex = dates.length + 1;
    }
    const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    const values = [now, familyId, kid.id, kid.name.ar, date].concat(RULES.map((r) => toCell(day[r])));
    const range = sheet.getRange(rowIndex, 1, 1, values.length);
    range.setNumberFormat('@'); // plain text, so dates stay as typed
    range.setValues([values]);
  } finally {
    lock.releaseLock();
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
