/**
 * Tech Seeds parents' screen-time challenge -> two Google Sheets.
 *
 * Paste this into Extensions > Apps Script of the ACCOUNTS sheet
 * ("Tech Seeds – تحدي الشاشات – الحسابات"), then deploy it as a web app.
 * Steps: docs/challenge-sheet-setup.md
 *
 * Accounts sheet, first tab, one row per child:
 *   رقم العائلة · اسم ولي الأمر · الموبايل · كود الدخول · رقم الطفل · اسم الطفل · اسم الطفل بالإنجليزي · ملاحظات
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

    const family = findFamily(String(data.phone || ''), String(data.code || ''));
    if (!family) return reply({ ok: false, error: 'login' });

    if (data.action === 'login') {
      return reply({ ok: true, family: { id: family.id, kids: family.kids } });
    }

    const kid = family.kids.find((k) => k.id === data.kid);
    if (!kid) return reply({ ok: false, error: 'kid' });

    if (data.action === 'load') return reply({ ok: true, log: loadLog(family.id, kid.id) });
    if (data.action === 'save') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date))) return reply({ ok: false, error: 'date' });
      saveDay(family.id, kid, String(data.date), data.day || {});
      return reply({ ok: true });
    }
    return reply({ ok: false, error: 'action' });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function digits(value) {
  return String(value).replace(/\D/g, '');
}

/** Every row with this phone and code belongs to one family; each row is one child. */
function findFamily(phone, code) {
  phone = digits(phone);
  code = digits(code);
  if (!phone || !code) return null;
  const rows = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getDataRange().getDisplayValues().slice(1);
  const mine = rows.filter((r) => digits(r[2]) === phone && digits(r[3]) === code && r[0] && r[4]);
  if (!mine.length) return null;
  return {
    id: String(mine[0][0]).trim(),
    kids: mine.map((r) => ({
      id: String(r[4]).trim(),
      name: { ar: String(r[5]).trim(), en: String(r[6]).trim() || String(r[5]).trim() },
    })),
  };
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
function saveDay(familyId, kid, date, day) {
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
