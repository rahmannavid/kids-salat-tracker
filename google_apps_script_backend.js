/**
 * ============================================================
 * My Salat Tracker - Google Apps Script Backend API
 * ============================================================
 * Database: Google Sheets
 * Timezone: Asia/Dhaka
 *
 * Columns:
 * A: Date (YYYY-MM-DD)
 * B: Fajr
 * C: Dhuhr
 * D: Asr
 * E: Maghrib
 * F: Isha
 * G: Completed Count
 * H: Completion %
 */

const SHEET_NAME = 'SalatRecords';
const TIMEZONE = 'Asia/Dhaka';
const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const HEADERS = [
  'Date',
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
  'Completed Count',
  'Completion %'
];

// Optional: Set your Google Sheet ID here if using a standalone script.
// If you create this script from inside your Google Sheet (Extensions > Apps Script),
// leave this empty and it will automatically use the active spreadsheet.
const SPREADSHEET_ID = '';

/**
 * Get the spreadsheet and automatically initialize the SalatRecords sheet if missing.
 */
function getOrInitSheet() {
  const ss = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // Add headers and formatting if empty
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setFontWeight('bold')
      .setBackground('#047857')
      .setFontColor('#FFFFFF')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 130);
    for (let c = 2; c <= 6; c++) sheet.setColumnWidth(c, 95);
    sheet.setColumnWidth(7, 135);
    sheet.setColumnWidth(8, 120);
  }

  return sheet;
}

/**
 * Helper to format any date value from Sheets as YYYY-MM-DD in Asia/Dhaka.
 */
function normalizeDate(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]') {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val).trim();
}

/**
 * Helper to return JSON response.
 */
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET Endpoint: Retrieve all historical records.
 * Usage: GET <WEB_APP_URL>?action=getHistory
 */
function doGet(e) {
  try {
    const sheet = getOrInitSheet();
    const lastRow = sheet.getLastRow();

    if (lastRow <= 1) {
      return jsonResponse({ status: 'success', records: [] });
    }

    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const records = values
      .filter(row => row[0])
      .map(row => ({
        Date: normalizeDate(row[0]),
        Fajr: row[1] || 'Pending',
        Dhuhr: row[2] || 'Pending',
        Asr: row[3] || 'Pending',
        Maghrib: row[4] || 'Pending',
        Isha: row[5] || 'Pending',
        'Completed Count': Number(row[6]) || 0,
        'Completion %': String(row[7] || '0%')
      }));

    // Sort newest date first
    records.sort((a, b) => b.Date.localeCompare(a.Date));

    return jsonResponse({ status: 'success', records: records });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message });
  }
}

/**
 * POST Endpoint: Create or update a prayer status for a given date.
 * Prevents duplicate date rows using LockService.
 * Payload: { action: "updatePrayer", date: "YYYY-MM-DD", prayer: "Fajr", status: "Done"|"Pending" }
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // wait up to 10s to prevent duplicate rows on rapid taps

    const body = JSON.parse(e.postData.contents || '{}');
    const prayer = body.prayer;
    const status = body.status === 'Done' ? 'Done' : 'Pending';
    const dateStr = body.date
      ? String(body.date).trim()
      : Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');

    if (PRAYERS.indexOf(prayer) === -1) {
      return jsonResponse({ status: 'error', message: 'Invalid prayer name.' });
    }

    const sheet = getOrInitSheet();
    const lastRow = sheet.getLastRow();
    const prayerColIndex = PRAYERS.indexOf(prayer) + 2; // Col B=2 ... F=6

    let targetRow = -1;
    if (lastRow > 1) {
      const dates = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < dates.length; i++) {
        if (normalizeDate(dates[i][0]) === dateStr) {
          targetRow = i + 2;
          break;
        }
      }
    }

    // Create a new row if this date does not exist yet
    if (targetRow === -1) {
      const newRow = [dateStr, 'Pending', 'Pending', 'Pending', 'Pending', 'Pending', 0, '0%'];
      sheet.appendRow(newRow);
      targetRow = sheet.getLastRow();
      // Ensure Date cell is stored as plain text so Sheets never shifts timezone
      sheet.getRange(targetRow, 1).setNumberFormat('@').setValue(dateStr);
    }

    // Update the specific prayer cell
    sheet.getRange(targetRow, prayerColIndex).setValue(status);

    // Recalculate Completed Count & Completion %
    const prayerValues = sheet.getRange(targetRow, 2, 1, 5).getValues()[0];
    const completedCount = prayerValues.filter(v => v === 'Done').length;
    const completionPct = Math.round((completedCount / 5) * 100) + '%';

    sheet.getRange(targetRow, 7).setValue(completedCount);
    sheet.getRange(targetRow, 8).setValue(completionPct);

    return jsonResponse({
      status: 'success',
      date: dateStr,
      prayer: prayer,
      value: status,
      completedCount: completedCount,
      completionPct: completionPct
    });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/**
 * Run this once manually in Apps Script Editor if you want to
 * initialize the Google Sheet right away.
 */
function setupSheet() {
  getOrInitSheet();
  Logger.log('SalatRecords sheet is initialized and ready!');
}