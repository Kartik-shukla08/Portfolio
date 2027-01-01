/**
 * Google Apps Script — Portfolio Contact Sheet + Instant Gmail Alert
 *
 * Setup (takes ~2 minutes):
 * 1. Create a Google Sheet (e.g., "Portfolio Contact Inbox").
 * 2. Open Extensions -> Apps Script, replace Code.gs with this file, and Save.
 * 3. (Optional) Set SHARED_SECRET below to any random string and add the same
 *    value as CONTACT_SHARED_SECRET in Vercel Environment Variables.
 * 4. Click Deploy -> New deployment -> Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL (https://script.google.com/macros/s/.../exec) and
 *    add it to Vercel (and local .env) as CONTACT_SCRIPT_URL.
 */

const ALERT_EMAIL = "kartiksshukla04@gmail.com";
const SHEET_NAME = "Inbox";
const SHARED_SECRET = ""; // Optional: match CONTACT_SHARED_SECRET in Vercel

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    if (SHARED_SECRET && data.secret !== SHARED_SECRET) {
      return jsonOut({ ok: false, error: "Unauthorized" });
    }

    const name = String(data.name || "").trim().slice(0, 80);
    const email = String(data.email || "").trim().slice(0, 120);
    const message = String(data.message || "").trim().slice(0, 2000);
    const source = String(data.source || "portfolio").trim().slice(0, 120);

    if (name.length < 2 || email.indexOf("@") === -1 || message.length < 10) {
      return jsonOut({ ok: false, error: "Invalid submission" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Timestamp (IST)", "Name", "Email", "Message", "Source"]);
      sheet.getRange(1, 1, 1, 5).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }

    const istTime = Utilities.formatDate(
      new Date(),
      "Asia/Kolkata",
      "yyyy-MM-dd HH:mm:ss 'IST'"
    );

    sheet.appendRow([istTime, name, email, message, source]);

    MailApp.sendEmail({
      to: ALERT_EMAIL,
      replyTo: email,
      subject: "[Portfolio] New message from " + name,
      body:
        "Name: " + name + "\n" +
        "Email: " + email + "\n" +
        "Time: " + istTime + "\n" +
        "Source: " + source + "\n\n" +
        "Message:\n" + message + "\n\n" +
        "— Hit Reply to respond directly to " + email,
    });

    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
