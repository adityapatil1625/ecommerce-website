const { onRequest } = require("firebase-functions/v2/https");
const { logger } = require("firebase-functions");
const { google } = require("googleapis");
const cors = require("cors")({ origin: true });

// Configuration
// In a real deployment, these should be set as secrets or environment variables
// firebase functions:secrets:set GOOGLE_SHEETS_ID
// firebase functions:secrets:set GOOGLE_SHEETS_CREDENTIALS (if using a specific service account)

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_ID || "1Us4EWLydOr9lCaEJKOAm5chrSJyYFOi7kseuTaoqZLs"; // Fallback to the one found in the codebase
const SHEET_NAME = "Leads";

exports.submitLead = onRequest({ cors: true }, async (req, res) => {
  // Enable CORS
  return cors(req, res, async () => {
    try {
      if (req.method !== "POST") {
        res.status(405).send({ error: "Method Not Allowed" });
        return;
      }

      const { name, phone, email, location } = req.body;

      if (!name || !phone || !location) {
        res.status(400).send({ error: "Name, phone, and location are required" });
        return;
      }

      const timestamp = new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });

      // Initialize Auth
      let auth;

      // Check if we have specific credentials provided via env/secret
      if (process.env.GOOGLE_SHEETS_CREDENTIALS) {
        const credentials = JSON.parse(process.env.GOOGLE_SHEETS_CREDENTIALS);
        auth = new google.auth.GoogleAuth({
          credentials,
          scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });
      } else {
        // Fallback to default credentials (e.g., App Engine default service account)
        auth = new google.auth.GoogleAuth({
          scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });
      }

      const sheets = google.sheets({ version: "v4", auth });

      // Append to sheet
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: `${SHEET_NAME}!A:E`,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[name, phone, email || "", location, timestamp]],
        },
      });

      logger.info(`Lead added: ${name}, ${phone}`);
      res.status(200).send({ success: true, message: "Lead captured successfully" });

    } catch (error) {
      logger.error("Error submitting lead", error);
      res.status(500).send({ success: false, error: error.message });
    }
  });
});
