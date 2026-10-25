/**
 * EdgeIIT Program Inquiry — Google Apps Script Backend
 * 
 * Target Destination:
 * Google Spreadsheet: "EdgeIIT Program Enquires"
 * Spreadsheet ID: 110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g
 * Link: https://docs.google.com/spreadsheets/d/110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g/edit?usp=sharing
 * 
 * Required Headers (in exact order):
 * 1. Full Name
 * 2. Mobile Number
 * 3. Target Program
 * 4. Current School/Institute
 * 5. Specific Questions
 * 6. Submission Timestamp
 */

var SPREADSHEET_ID = "110kBszRcXF9K6NJXgGd7M9dbHAC1fkfrTDYfjvt8T3g";

var REQUIRED_HEADERS = [
  "Full Name",
  "Mobile Number",
  "Target Program",
  "Current School/Institute",
  "Specific Questions",
  "Submission Timestamp"
];

var ALLOWED_PROGRAMS = [
  "JEE — Class 11",
  "JEE — Class 12",
  "JEE — Dropper",
  "NEET — Class 11",
  "NEET — Class 12",
  "NEET — Dropper",
  "General Guidance Inquiry"
];

/**
 * Resolves the target spreadsheet.
 * Works whether bound directly to the sheet or running as a standalone script.
 */
function getTargetSheet() {
  var ss;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {
    // Standalone script
  }
  if (!ss) {
    ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  return ss.getActiveSheet() || ss.getSheets()[0];
}

/**
 * Ensures header row exists in Row 1 with exact required headers.
 */
function ensureHeaders(sheet) {
  var lastRow = sheet.getLastRow();
  var needsHeaders = false;

  if (lastRow === 0) {
    needsHeaders = true;
  } else {
    var firstRow = sheet.getRange(1, 1, 1, REQUIRED_HEADERS.length).getValues()[0];
    var hasContent = firstRow.some(function(val) {
      return val && String(val).trim().length > 0;
    });
    if (!hasContent) {
      needsHeaders = true;
    }
  }

  if (needsHeaders) {
    sheet.getRange(1, 1, 1, REQUIRED_HEADERS.length).setValues([REQUIRED_HEADERS]);
    var headerRange = sheet.getRange(1, 1, 1, REQUIRED_HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#173F7A");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setHorizontalAlignment("center");
    sheet.setFrozenRows(1);

    // Auto-adjust column widths for readability
    for (var i = 1; i <= REQUIRED_HEADERS.length; i++) {
      sheet.setColumnWidth(i, i === 1 ? 200 : i === 2 ? 140 : i === 3 ? 180 : i === 4 ? 220 : i === 5 ? 280 : 180);
    }
  }
}

/**
 * JSON Response helper with appropriate headers and mime type.
 */
function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handles GET requests (health check and status).
 */
function doGet(e) {
  try {
    var sheet = getTargetSheet();
    ensureHeaders(sheet);
    return jsonResponse({
      status: "ok",
      service: "EdgeIIT Program Inquiry Integration",
      spreadsheetId: SPREADSHEET_ID,
      headers: REQUIRED_HEADERS,
      rowCount: sheet.getLastRow(),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse({
      status: "error",
      error: err.toString(),
      spreadsheetId: SPREADSHEET_ID
    });
  }
}

/**
 * Handles POST requests (Program Inquiry form submissions).
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  
  // Wait up to 15 seconds to prevent concurrent write collisions
  try {
    lock.waitLock(15000);
  } catch (lockErr) {
    return jsonResponse({
      success: false,
      error: "Server busy processing other inquiries. Please try again in a few moments."
    });
  }

  try {
    var payload = {};

    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (jsonErr) {
        // Fallback if form-urlencoded
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    var fullName = String(payload.fullName || payload.name || "").trim();
    var mobile = String(payload.mobileNumber || payload.phone || "").replace(/\D/g, "");
    var targetProgram = String(payload.targetProgram || payload.program || "").trim();
    var currentSchool = String(payload.currentSchool || payload.currentClass || "").trim();
    var specificQuestions = String(payload.specificQuestions || payload.message || "").trim();

    // 1. Validate Full Name
    if (!fullName || fullName.length < 2) {
      return jsonResponse({
        success: false,
        error: "Full Name is required (minimum 2 characters)."
      });
    }

    // 2. Validate Mobile Number (exactly 10 digits)
    if (mobile.length !== 10) {
      return jsonResponse({
        success: false,
        error: "Mobile Number must be exactly 10 digits."
      });
    }

    // 3. Validate Target Program
    if (!targetProgram) {
      return jsonResponse({
        success: false,
        error: "Target Program is required."
      });
    }

    // 4. Record Timestamp automatically (IST / Asia/Kolkata)
    var timestamp = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss 'IST'");

    // 5. Append row to verified Google Sheet
    var sheet = getTargetSheet();
    ensureHeaders(sheet);

    // Write row with single quote prefix on mobile to enforce string treatment
    sheet.appendRow([
      fullName,
      "'" + mobile,
      targetProgram,
      currentSchool,
      specificQuestions,
      timestamp
    ]);

    return jsonResponse({
      success: true,
      message: "Inquiry saved successfully",
      data: {
        fullName: fullName,
        mobileNumber: mobile,
        targetProgram: targetProgram,
        timestamp: timestamp
      }
    });

  } catch (err) {
    return jsonResponse({
      success: false,
      error: "Failed to save inquiry: " + err.toString()
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {}
  }
}
