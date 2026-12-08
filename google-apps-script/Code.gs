/**
 * ============================================================================
 * GGD YATRA 2027 (TIRUPATI & KANCHIPURAM) — GOOGLE SHEETS RECEIVER
 * ============================================================================
 * Paste this entire file into Extensions -> Apps Script in your Master Google Sheet.
 * Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone.
 * Copy the resulting Web App URL into config.js -> googleSheetWebhookUrl.
 *
 * Writes ONE clean row per devotee (flattening family submissions) with exact
 * Aadhaar details, ₹5,000/person advance calculation, and UPI UTR reference so
 * coordinators can verify First-10-Families gifts, assign TTD batches, and
 * submit IRCTC CRS bulk railway booking lists.
 */

const SHEET_NAME = "Yatri_Master_List";

const HEADERS = [
  "Registration ID",
  "Submitted At (IST)",
  "Full Name (As Per Aadhaar)",
  "Age",
  "Gender",
  "Aadhaar Number",
  "Devotee Mobile",
  "Primary Contact Mobile",
  "Primary Email",
  "Member #",
  "Family Size",
  "Travel Mode",
  "Advance Due (INR)",
  "UPI / UTR Reference",
  "Seva Volunteering",
  "Coordinator: TTD Batch",
  "Coordinator: Advance Verified / Notes"
];

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setBackground("#6D1B1B")
      .setFontColor("#FAF6EE")
      .setFontWeight("bold")
      .setVerticalAlignment("middle");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 140);
    sheet.setColumnWidth(2, 165);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidth(6, 155);
    sheet.setColumnWidth(12, 200);
    sheet.setColumnWidth(14, 185);
    sheet.setColumnWidth(15, 220);
  }
  return sheet;
}

function formatIST_(date) {
  return Utilities.formatDate(date, "Asia/Kolkata", "dd-MMM-yyyy hh:mm:ss a");
}

function doGet() {
  const sheet = getOrCreateSheet_();
  const registeredCount = Math.max(0, sheet.getLastRow() - 1);
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: "GGD Yatra 2027 Registration",
      registeredYatris: registeredCount
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: "Empty request body." });
    }

    const payload = JSON.parse(e.postData.contents);
    const members = Array.isArray(payload.members) ? payload.members : [];

    if (members.length === 0) {
      return jsonResponse_({ ok: false, error: "At least one devotee is required." });
    }

    const sheet = getOrCreateSheet_();
    const now = new Date();
    const submittedAt = formatIST_(now);
    const regId =
      payload.registrationId ||
      "GGD27-" + Utilities.formatDate(now, "Asia/Kolkata", "MMddHHmm") + "-" + Math.floor(100 + Math.random() * 900);

    const primaryMobile = String(payload.primaryMobile || "").trim();
    const primaryEmail = String(payload.primaryEmail || "").trim();
    const travelMode = String(payload.travelMode || "Joining Group Train from Pune").trim();
    const advancePerPerson = Number(payload.advancePerPersonINR) || 5000;
    const totalAdvance = advancePerPerson * members.length;
    const paymentRef = String(payload.paymentRef || "Will pay via coordinator").trim();
    const sevaTeams =
      Array.isArray(payload.sevaTeams) && payload.sevaTeams.length > 0
        ? payload.sevaTeams.join(", ")
        : "None";

    const rowsToAppend = members.map(function (member, idx) {
      const cleanAadhaar = String(member.aadhaar || "").replace(/\D/g, "");
      const formattedAadhaar =
        cleanAadhaar.length === 12
          ? cleanAadhaar.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3")
          : String(member.aadhaar || "").trim();

      return [
        regId,
        submittedAt,
        String(member.fullName || "").trim(),
        Number(member.age) || "",
        String(member.gender || "").trim(),
        "'" + formattedAadhaar,
        "'" + String(member.mobile || primaryMobile).trim(),
        "'" + primaryMobile,
        primaryEmail,
        idx + 1,
        members.length,
        travelMode,
        idx === 0 ? totalAdvance : "",
        idx === 0 ? "'" + paymentRef : "",
        idx === 0 ? sevaTeams : "",
        "",
        ""
      ];
    });

    const startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, rowsToAppend.length, HEADERS.length).setValues(rowsToAppend);

    return jsonResponse_({
      ok: true,
      registrationId: regId,
      addedCount: rowsToAppend.length,
      totalRegistered: Math.max(0, sheet.getLastRow() - 1)
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : "Unexpected server error."
    });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
