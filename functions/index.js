const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { logger } = require("firebase-functions");
const { google } = require("googleapis");

// Define secrets - these will be fetched from Secret Manager
const googleSheetsId = defineSecret("GOOGLE_SHEETS_ID");
const googleSheetsCredentials = defineSecret("GOOGLE_SHEETS_CREDENTIALS");

const SHEET_NAME = "Leads";

/**
 * Submit Lead endpoint
 * Captures lead information and stores it in Google Sheets
 */
exports.submitLead = onRequest(
  {
    cors: true,
    region: "asia-south1",
    secrets: [googleSheetsId, googleSheetsCredentials],
  },
  async (req, res) => {
    try {
      const SPREADSHEET_ID = googleSheetsId.value();

      if (!SPREADSHEET_ID) {
        logger.error("GOOGLE_SHEETS_ID secret is not configured");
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

      // Initialize Auth
      let auth;
      const credentialsJson = googleSheetsCredentials.value();

      if (credentialsJson) {
        const credentials = JSON.parse(credentialsJson);
        auth = new google.auth.GoogleAuth({
          credentials,
          scopes: ["https://www.googleapis.com/auth/spreadsheets"],
        });
      } else {
        // Use default service account in Cloud Functions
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

/**
 * Health check endpoint
 */
exports.health = onRequest(
  {
    cors: true,
    region: "asia-south1",
  },
  (req, res) => {
    res.status(200).json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      env: process.env.GCLOUD_PROJECT || "unknown"
    });
  }
);
