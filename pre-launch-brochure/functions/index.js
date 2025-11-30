const { onRequest } = require("firebase-functions/v2/https");
const { logger } = require("firebase-functions");
const { google } = require("googleapis");

// Configuration
// Set these as environment variables or Firebase secrets:
// firebase functions:secrets:set GOOGLE_SHEETS_ID
// firebase functions:secrets:set GOOGLE_SHEETS_CREDENTIALS

const SHEET_NAME = "Leads"; // Default Google Sheets tab name

exports.submitLead = onRequest(
  {
    cors: true, // Handles CORS automatically
    region: "asia-south1", // Mumbai - closest to Humnabad
  },
  async (req, res) => {
    try {
      // Get spreadsheet ID from environment (loaded at runtime)
      const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_ID;
      if (!SPREADSHEET_ID) {
        logger.error("GOOGLE_SHEETS_ID environment variable is not set");
        res.status(500).json({ error: "Server configuration error" });
        return;
      }

      if (req.method !== "POST") {
        res.status(405).json({ error: "Method Not Allowed" });
        return;
      }

      const { name, phone, email, location } = req.body;

      if (!name || !phone || !location) {
        res.status(400).json({ error: "Name, phone, and location are required" });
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

      // Initialize Auth - uses default service account in Cloud Functions
      let auth;

      if (process.env.GOOGLE_SHEETS_CREDENTIALS) {
        const credentials = JSON.parse(process.env.GOOGLE_SHEETS_CREDENTIALS);
        auth = new google.auth.GoogleAuth({
          credentials,
          scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });
      } else {
        auth = new google.auth.GoogleAuth({
          scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });
      }

      const sheets = google.sheets({ version: "v4", auth });

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: `${SHEET_NAME}!A:E`,
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[name, phone, email || "", location, timestamp]],
        },
      });

      logger.info(`Lead added: ${name}, ${phone}`);
      res.status(200).json({ success: true, message: "Lead captured successfully" });

    } catch (error) {
      logger.error("Error submitting lead", error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
);
