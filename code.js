/**
 * ============================================================
 * My Salat Tracker - Multi-Profile Google Apps Script Backend
 * ============================================================
 * Database: Google Sheets (2 Worksheets)
 * Timezone: Asia/Dhaka
 *
 * Worksheet 1: KidsProfiles
 * A: ProfileID | B: ChildName | C: Avatar | D: DateOfBirth | E: Status | F: CreatedAt
 *
 * Worksheet 2: SalatRecords
 * A: RecordID | B: ProfileID | C: Date | D: Fajr | E: Dhuhr | F: Asr
 * G: Maghrib  | H: Isha      | I: CompletedCount | J: CompletionPercentage | K: UpdatedAt
 * L: QuranFromPage | M: QuranToPage | N: QuranPages | O: QuranPara
 */

const PROFILES_SHEET = 'KidsProfiles';
const RECORDS_SHEET  = 'SalatRecords';
const TIMEZONE       = 'Asia/Dhaka';
const PRAYERS        = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const MAX_QURAN_PAGE = 1000;
const MAX_QURAN_PARA = 30;

const PROFILES_HEADERS = ['ProfileID', 'ChildName', 'Avatar', 'DateOfBirth', 'Status', 'CreatedAt'];
const RECORDS_HEADERS  = [
  'RecordID', 'ProfileID', 'Date', 'Fajr', 'Dhuhr', 'Asr',
  'Maghrib', 'Isha', 'CompletedCount', 'CompletionPercentage', 'UpdatedAt',
  'QuranFromPage', 'QuranToPage', 'QuranPages', 'QuranPara'
];

// Optional: Set your Google Sheet ID if using a standalone script.
const SPREADSHEET_ID = '';

function getSpreadsheet() {
  return SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

function getOrInitSheet(sheetName, headers) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#047857')
      .setFontColor('#FFFFFF')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    headers.forEach((_, idx) => sheet.setColumnWidth(idx + 1, 125));
  } else {
    // Ensure newly added trailing header columns exist on existing sheets
    const existingCols = sheet.getLastColumn();
    if (sheetName === RECORDS_SHEET && existingCols >= 12 && String(sheet.getRange(1, 12).getValue()).trim() === 'QuranPara') {
      sheet.getRange(1, 12)
        .setValue('QuranFromPage')
        .setFontWeight('bold')
        .setBackground('#047857')
        .setFontColor('#FFFFFF')
        .setHorizontalAlignment('center');
      sheet.setColumnWidth(12, 125);
    }
    if (existingCols < headers.length) {
      for (let col = existingCols + 1; col <= headers.length; col++) {
        sheet.getRange(1, col)
          .setValue(headers[col - 1])
          .setFontWeight('bold')
          .setBackground('#047857')
          .setFontColor('#FFFFFF')
          .setHorizontalAlignment('center');
        sheet.setColumnWidth(col, 125);
      }
    }
  }
  return sheet;
}

function normalizePageNumber(val) {
  if (val === '' || val === null || val === undefined) return '';
  const num = Number(val);
  if (!isFinite(num) || !Number.isInteger(num) || num < 1 || num > MAX_QURAN_PAGE) return '';
  return num;
}

function calcQuranPages(fromPage, toPage) {
  if (fromPage === '' || toPage === '') return 0;
  if (toPage < fromPage) return 0;
  return toPage - fromPage + 1;
}

function normalizeQuranPara(val) {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(val);
  if (!isFinite(num) || num < 0) return 0;
  return Math.round(Math.min(num, MAX_QURAN_PARA) * 100) / 100;
}

function mapRecordRow(r) {
  const fromPage = normalizePageNumber(r[11]);
  const toPage = normalizePageNumber(r[12]);
  return {
    RecordID: String(r[0]),
    ProfileID: String(r[1]),
    Date: normalizeDate(r[2]),
    Fajr: r[3] || 'Pending',
    Dhuhr: r[4] || 'Pending',
    Asr: r[5] || 'Pending',
    Maghrib: r[6] || 'Pending',
    Isha: r[7] || 'Pending',
    CompletedCount: Number(r[8]) || 0,
    CompletionPercentage: String(r[9] || '0%'),
    UpdatedAt: String(r[10] || ''),
    QuranFromPage: fromPage,
    QuranToPage: toPage,
    QuranPages: calcQuranPages(fromPage, toPage),
    QuranPara: normalizeQuranPara(r[14])
  };
}

function normalizeDate(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]') {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val).trim();
}

function nowTimestamp() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function todayDhaka() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function nextSequentialId(sheet, prefix) {
  const lastRow = sheet.getLastRow();
  let maxNum = 0;
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    ids.forEach(r => {
      const m = String(r[0]).match(new RegExp('^' + prefix + '(\\d+)$'));
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
  }
  return prefix + String(maxNum + 1).padStart(3, '0');
}

/**
 * Validate that a ProfileID exists in KidsProfiles (optionally requiring Active).
 */
function findProfileRow(profileID) {
  const sheet = getOrInitSheet(PROFILES_SHEET, PROFILES_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;

  const rows = sheet.getRange(2, 1, lastRow - 1, PROFILES_HEADERS.length).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === String(profileID).trim()) {
      return {
        rowIndex: i + 2,
        data: {
          ProfileID: String(rows[i][0]),
          ChildName: String(rows[i][1]),
          Avatar: String(rows[i][2]),
          DateOfBirth: normalizeDate(rows[i][3]),
          Status: String(rows[i][4] || 'Active'),
          CreatedAt: String(rows[i][5] || '')
        }
      };
    }
  }
  return null;
}

/* ============================================================
 * 1-4: PROFILE MANAGEMENT FUNCTIONS
 * ============================================================ */

function getKidsProfiles(includeInactive) {
  const sheet = getOrInitSheet(PROFILES_SHEET, PROFILES_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const rows = sheet.getRange(2, 1, lastRow - 1, PROFILES_HEADERS.length).getValues();
  return rows
    .filter(r => r[0] && (includeInactive || String(r[4]) !== 'Inactive'))
    .map(r => ({
      ProfileID: String(r[0]),
      ChildName: String(r[1]),
      Avatar: String(r[2] || '👦'),
      DateOfBirth: normalizeDate(r[3]),
      Status: String(r[4] || 'Active'),
      CreatedAt: String(r[5] || '')
    }));
}

function addKidProfile(payload) {
  const childName = String(payload.childName || '').trim();
  const avatar = String(payload.avatar || '👦').trim();
  const dob = String(payload.dateOfBirth || '').trim();

  if (!childName) throw new Error('Child name is required.');

  const sheet = getOrInitSheet(PROFILES_SHEET, PROFILES_HEADERS);
  const profileID = nextSequentialId(sheet, 'KID');
  const createdAt = nowTimestamp();

  sheet.appendRow([profileID, childName, avatar, dob, 'Active', createdAt]);
  const r = sheet.getLastRow();
  if (dob) sheet.getRange(r, 4).setNumberFormat('@').setValue(dob);

  return { ProfileID: profileID, ChildName: childName, Avatar: avatar, DateOfBirth: dob, Status: 'Active', CreatedAt: createdAt };
}

function updateKidProfile(payload) {
  const profileID = String(payload.profileID || '').trim();
  const found = findProfileRow(profileID);
  if (!found) throw new Error('Profile not found.');

  const sheet = getOrInitSheet(PROFILES_SHEET, PROFILES_HEADERS);
  const childName = payload.childName !== undefined ? String(payload.childName).trim() : found.data.ChildName;
  const avatar = payload.avatar !== undefined ? String(payload.avatar).trim() : found.data.Avatar;
  const dob = payload.dateOfBirth !== undefined ? String(payload.dateOfBirth).trim() : found.data.DateOfBirth;
  const status = payload.status === 'Active' || payload.status === 'Inactive' ? payload.status : found.data.Status;

  if (!childName) throw new Error('Child name cannot be empty.');

  sheet.getRange(found.rowIndex, 2).setValue(childName);
  sheet.getRange(found.rowIndex, 3).setValue(avatar);
  sheet.getRange(found.rowIndex, 4).setNumberFormat('@').setValue(dob);
  sheet.getRange(found.rowIndex, 5).setValue(status);

  return { ProfileID: profileID, ChildName: childName, Avatar: avatar, DateOfBirth: dob, Status: status, CreatedAt: found.data.CreatedAt };
}

function deactivateKidProfile(profileID) {
  const found = findProfileRow(profileID);
  if (!found) throw new Error('Profile not found.');

  const sheet = getOrInitSheet(PROFILES_SHEET, PROFILES_HEADERS);
  sheet.getRange(found.rowIndex, 5).setValue('Inactive');
  return { ProfileID: found.data.ProfileID, Status: 'Inactive' };
}

/* ============================================================
 * 5-8: SALAT RECORD & STATISTICS FUNCTIONS
 * ============================================================ */

function getSalatHistory(profileID, startDate, endDate) {
  if (!profileID) throw new Error('ProfileID is required.');
  const sheet = getOrInitSheet(RECORDS_SHEET, RECORDS_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const rows = sheet.getRange(2, 1, lastRow - 1, RECORDS_HEADERS.length).getValues();
  return rows
    .filter(r => String(r[1]).trim() === String(profileID).trim() && r[2])
    .map(mapRecordRow)
    .filter(rec => {
      if (startDate && rec.Date < startDate) return false;
      if (endDate && rec.Date > endDate) return false;
      return true;
    })
    .sort((a, b) => b.Date.localeCompare(a.Date));
}

function getDailySalat(profileID, dateStr) {
  const d = dateStr || todayDhaka();
  const list = getSalatHistory(profileID, d, d);
  if (list.length > 0) return list[0];
  return {
    RecordID: '',
    ProfileID: profileID,
    Date: d,
    Fajr: 'Pending',
    Dhuhr: 'Pending',
    Asr: 'Pending',
    Maghrib: 'Pending',
    Isha: 'Pending',
    CompletedCount: 0,
    CompletionPercentage: '0%',
    QuranFromPage: '',
    QuranToPage: '',
    QuranPages: 0,
    QuranPara: 0
  };
}

function updateSalat(profileID, dateStr, prayerName, status) {
  if (!profileID) throw new Error('ProfileID is required.');
  const foundProfile = findProfileRow(profileID);
  if (!foundProfile) throw new Error('Invalid ProfileID. Profile does not exist.');
  if (PRAYERS.indexOf(prayerName) === -1) throw new Error('Invalid prayer name.');

  const cleanStatus = status === 'Done' ? 'Done' : 'Pending';
  const cleanDate = dateStr ? String(dateStr).trim() : todayDhaka();
  const prayerCol = PRAYERS.indexOf(prayerName) + 4; // Col D=4 ... H=8

  const sheet = getOrInitSheet(RECORDS_SHEET, RECORDS_HEADERS);
  const lastRow = sheet.getLastRow();

  let targetRow = -1;
  if (lastRow > 1) {
    const keys = sheet.getRange(2, 2, lastRow - 1, 2).getValues(); // ProfileID, Date
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]).trim() === String(profileID).trim() && normalizeDate(keys[i][1]) === cleanDate) {
        targetRow = i + 2;
        break;
      }
    }
  }

  const ts = nowTimestamp();
  if (targetRow === -1) {
    const recId = nextSequentialId(sheet, 'REC');
    sheet.appendRow([recId, profileID, cleanDate, 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 0, '0%', ts, '', '', 0, 0]);
    targetRow = sheet.getLastRow();
    sheet.getRange(targetRow, 3).setNumberFormat('@').setValue(cleanDate);
  }

  sheet.getRange(targetRow, prayerCol).setValue(cleanStatus);

  const prayerVals = sheet.getRange(targetRow, 4, 1, 5).getValues()[0];
  const completedCount = prayerVals.filter(v => v === 'Done').length;
  const pct = Math.round((completedCount / 5) * 100) + '%';

  sheet.getRange(targetRow, 9).setValue(completedCount);
  sheet.getRange(targetRow, 10).setValue(pct);
  sheet.getRange(targetRow, 11).setValue(ts);

  return {
    ProfileID: profileID,
    Date: cleanDate,
    prayer: prayerName,
    value: cleanStatus,
    CompletedCount: completedCount,
    CompletionPercentage: pct
  };
}

function updateQuranRecitation(profileID, dateStr, fromPageRaw, toPageRaw, quranParaRaw) {
  if (!profileID) throw new Error('ProfileID is required.');
  const foundProfile = findProfileRow(profileID);
  if (!foundProfile) throw new Error('Invalid ProfileID. Profile does not exist.');

  const fromEmpty = fromPageRaw === '' || fromPageRaw === null || fromPageRaw === undefined;
  const toEmpty = toPageRaw === '' || toPageRaw === null || toPageRaw === undefined;
  const paraEmpty = quranParaRaw === '' || quranParaRaw === null || quranParaRaw === undefined;

  let fromPage = '';
  let toPage = '';
  let pagesCount = 0;
  let quranPara = 0;

  if (!fromEmpty || !toEmpty) {
    if (fromEmpty || toEmpty) {
      throw new Error('Please enter both From Page and To Page numbers.');
    }
    const f = Number(fromPageRaw);
    const t = Number(toPageRaw);
    if (!isFinite(f) || !Number.isInteger(f) || f < 1 || f > MAX_QURAN_PAGE) {
      throw new Error('From Page must be a whole number between 1 and ' + MAX_QURAN_PAGE + '.');
    }
    if (!isFinite(t) || !Number.isInteger(t) || t < 1 || t > MAX_QURAN_PAGE) {
      throw new Error('To Page must be a whole number between 1 and ' + MAX_QURAN_PAGE + '.');
    }
    if (t < f) {
      throw new Error('To Page must be greater than or equal to From Page.');
    }
    fromPage = f;
    toPage = t;
    pagesCount = t - f + 1;
  }

  if (!paraEmpty) {
    const p = Number(quranParaRaw);
    if (!isFinite(p) || p < 0 || p > MAX_QURAN_PARA) {
      throw new Error('Quran Para must be a number between 0 and ' + MAX_QURAN_PARA + '.');
    }
    quranPara = Math.round(p * 100) / 100;
  }

  const cleanDate = dateStr ? String(dateStr).trim() : todayDhaka();
  const sheet = getOrInitSheet(RECORDS_SHEET, RECORDS_HEADERS);
  const lastRow = sheet.getLastRow();

  let targetRow = -1;
  if (lastRow > 1) {
    const keys = sheet.getRange(2, 2, lastRow - 1, 2).getValues(); // ProfileID, Date
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]).trim() === String(profileID).trim() && normalizeDate(keys[i][1]) === cleanDate) {
        targetRow = i + 2;
        break;
      }
    }
  }

  const ts = nowTimestamp();
  if (targetRow === -1) {
    const recId = nextSequentialId(sheet, 'REC');
    sheet.appendRow([recId, profileID, cleanDate, 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 0, '0%', ts, fromPage, toPage, pagesCount, quranPara]);
    targetRow = sheet.getLastRow();
    sheet.getRange(targetRow, 3).setNumberFormat('@').setValue(cleanDate);
  } else {
    sheet.getRange(targetRow, 11).setValue(ts);
    sheet.getRange(targetRow, 12, 1, 4).setValues([[fromPage, toPage, pagesCount, quranPara]]);
  }

  return {
    ProfileID: profileID,
    Date: cleanDate,
    QuranFromPage: fromPage,
    QuranToPage: toPage,
    QuranPages: pagesCount,
    QuranPara: quranPara,
    UpdatedAt: ts
  };
}

function getSalatStatistics(profileID) {
  const history = getSalatHistory(profileID);
  const byDate = {};
  const pagesByDate = {};
  const paraByDate = {};
  let totalDone = 0;
  let totalQuranPages = 0;
  let totalQuranPara = 0;
  let perfectDays = 0;

  history.forEach(r => {
    byDate[r.Date] = r.CompletedCount;
    pagesByDate[r.Date] = r.QuranPages;
    paraByDate[r.Date] = r.QuranPara;
    totalDone += r.CompletedCount;
    totalQuranPages += r.QuranPages;
    totalQuranPara += r.QuranPara;
    if (r.CompletedCount === 5) perfectDays++;
  });

  // Streak calculation in Asia/Dhaka
  let streak = 0;
  const cursor = new Date();
  let key = Utilities.formatDate(cursor, TIMEZONE, 'yyyy-MM-dd');
  if ((byDate[key] || 0) < 5) {
    cursor.setDate(cursor.getDate() - 1);
    key = Utilities.formatDate(cursor, TIMEZONE, 'yyyy-MM-dd');
  }
  while ((byDate[key] || 0) === 5) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
    key = Utilities.formatDate(cursor, TIMEZONE, 'yyyy-MM-dd');
  }

  // Last 7 days completion rate and Quran recitation
  let weekDone = 0;
  let weeklyQuranPages = 0;
  let weeklyQuranPara = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = Utilities.formatDate(d, TIMEZONE, 'yyyy-MM-dd');
    weekDone += (byDate[k] || 0);
    weeklyQuranPages += (pagesByDate[k] || 0);
    weeklyQuranPara += (paraByDate[k] || 0);
  }

  return {
    ProfileID: profileID,
    totalDone: totalDone,
    totalQuranPages: totalQuranPages,
    weeklyQuranPages: weeklyQuranPages,
    totalQuranPara: Math.round(totalQuranPara * 100) / 100,
    weeklyQuranPara: Math.round(weeklyQuranPara * 100) / 100,
    perfectDays: perfectDays,
    streak: streak,
    weeklyRate: Math.round((weekDone / 35) * 100)
  };
}

/* ============================================================
 * HTTP ROUTERS (doGet & doPost)
 * ============================================================ */

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = p.action || 'getKidsProfiles';

    if (action === 'getKidsProfiles') {
      const includeInactive = p.includeInactive === 'true';
      return jsonResponse({ status: 'success', profiles: getKidsProfiles(includeInactive) });
    }
    if (action === 'getDailySalat') {
      return jsonResponse({ status: 'success', record: getDailySalat(p.profileID, p.date) });
    }
    if (action === 'getSalatHistory') {
      return jsonResponse({ status: 'success', records: getSalatHistory(p.profileID, p.startDate, p.endDate) });
    }
    if (action === 'getSalatStatistics') {
      return jsonResponse({ status: 'success', stats: getSalatStatistics(p.profileID) });
    }
    if (action === 'getAllFamilyData') {
      const profiles = getKidsProfiles(true);
      const sheet = getOrInitSheet(RECORDS_SHEET, RECORDS_HEADERS);
      const lastRow = sheet.getLastRow();
      const records = lastRow > 1
        ? sheet.getRange(2, 1, lastRow - 1, RECORDS_HEADERS.length).getValues()
            .filter(r => r[1] && r[2])
            .map(mapRecordRow)
        : [];
      return jsonResponse({ status: 'success', profiles: profiles, records: records });
    }

    return jsonResponse({ status: 'error', message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;

    if (action === 'addKidProfile') {
      return jsonResponse({ status: 'success', profile: addKidProfile(body) });
    }
    if (action === 'updateKidProfile') {
      return jsonResponse({ status: 'success', profile: updateKidProfile(body) });
    }
    if (action === 'deactivateKidProfile') {
      return jsonResponse({ status: 'success', result: deactivateKidProfile(body.profileID) });
    }
    if (action === 'updateSalat') {
      const res = updateSalat(body.profileID, body.date, body.prayer, body.status);
      return jsonResponse({ status: 'success', result: res });
    }
    if (action === 'updateQuranRecitation') {
      const res = updateQuranRecitation(body.profileID, body.date, body.fromPage, body.toPage, body.quranPara);
      return jsonResponse({ status: 'success', result: res });
    }

    return jsonResponse({ status: 'error', message: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/**
 * Run once manually to initialize both Google Sheets worksheets.
 */
function setupSheets() {
  getOrInitSheet(PROFILES_SHEET, PROFILES_HEADERS);
  getOrInitSheet(RECORDS_SHEET, RECORDS_HEADERS);
  Logger.log('KidsProfiles and SalatRecords worksheets are initialized!');
}