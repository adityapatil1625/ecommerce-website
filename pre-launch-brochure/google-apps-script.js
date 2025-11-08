/**
 * Google Apps Script for Humnabad Early Access Lead Capture
 *
 * SETUP INSTRUCTIONS:
 *
 * 1. Create a new Google Sheet:
 *    - Go to https://sheets.google.com
 *    - Create a new spreadsheet
 *    - Name it "Humnabad Early Access Leads"
 *    - Rename the first sheet to "Leads"
 *    - Add headers in Row 1: Name | Phone | Timestamp
 *
 * 2. Get the Spreadsheet ID:
 *    - Look at your Google Sheet URL: https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit
 *    - Copy the SPREADSHEET_ID part
 *    - Replace 'YOUR_SPREADSHEET_ID_HERE' below with your actual ID
 *
 * 3. Create the Apps Script:
 *    - In your Google Sheet, go to Extensions > Apps Script
 *    - Delete any existing code
 *    - Paste this entire script
 *    - Save with a name like "Lead Capture Script"
 *
 * 4. Deploy as Web App:
 *    - Click "Deploy" > "New deployment"
 *    - Click the gear icon next to "Select type" > Choose "Web app"
 *    - Fill in:
 *      * Description: "Humnabad Lead Capture API"
 *      * Execute as: "Me"
 *      * Who has access: "Anyone"
 *    - Click "Deploy"
 *    - Authorize the script when prompted
 *    - Copy the Web App URL
 *
 * 5. Update your HTML file:
 *    - Open launch.html
 *    - Find: const GOOGLE_SCRIPT_URL = 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE';
 *    - Replace with your actual Web App URL
 *
 * That's it! Your form will now save leads to Google Sheets.
 */

// ===== CONFIGURATION =====
const SPREADSHEET_ID = '1Us4EWLydOr9lCaEJKOAm5chrSJyYFOi7kseuTaoqZLs'; // Replace with your actual Spreadsheet ID
const SHEET_NAME = 'Leads';

// ===== MAIN FUNCTION - Handles POST requests =====
function doPost(e) {
  try {
    // Parse the incoming JSON data
    const data = JSON.parse(e.postData.contents);

    // Extract name, phone, and timestamp
    const name = data.name || '';
    const phone = data.phone || '';
    const timestamp = data.timestamp || new Date().toISOString();

    // Validate data
    if (!name || !phone) {
      return ContentService
        .createTextOutput(JSON.stringify({ success: false, error: 'Name and phone are required' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Open the spreadsheet and get the "Leads" sheet
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME);

    // If sheet doesn't exist, create it with headers
    if (!sheet) {
      const newSheet = spreadsheet.insertSheet(SHEET_NAME);
      newSheet.appendRow(['Name', 'Phone', 'Timestamp']);
    }

    // Get the sheet again (in case it was just created)
    const targetSheet = spreadsheet.getSheetByName(SHEET_NAME);

    // Format timestamp for better readability
    const formattedTimestamp = new Date(timestamp).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });

    // Append the new row with the lead data
    targetSheet.appendRow([name, phone, formattedTimestamp]);

    // Log success
    Logger.log(`New lead added: ${name}, ${phone}`);

    // Return success response
    return ContentService
      .createTextOutput(JSON.stringify({ success: true, message: 'Lead captured successfully' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    // Log the error
    Logger.log('Error: ' + error.toString());

    // Return error response
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ===== TEST FUNCTION - For testing in Apps Script editor =====
function testDoPost() {
  // Simulate a POST request
  const testData = {
    postData: {
      contents: JSON.stringify({
        name: 'Test User',
        phone: '+91 98765 43210',
        timestamp: new Date().toISOString()
      })
    }
  };

  const result = doPost(testData);
  Logger.log(result.getContent());
}

// ===== HELPER FUNCTION - Get all leads =====
function getAllLeads() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME);

    if (!sheet) {
      Logger.log('Sheet not found');
      return [];
    }

    const data = sheet.getDataRange().getValues();

    // Remove header row
    const leads = data.slice(1).map(row => ({
      name: row[0],
      phone: row[1],
      timestamp: row[2]
    }));

    Logger.log(`Total leads: ${leads.length}`);
    return leads;

  } catch (error) {
    Logger.log('Error getting leads: ' + error.toString());
    return [];
  }
}

// ===== HELPER FUNCTION - Count total leads =====
function getLeadCount() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME);

    if (!sheet) {
      return 0;
    }

    const lastRow = sheet.getLastRow();
    const count = lastRow > 1 ? lastRow - 1 : 0; // Subtract header row

    Logger.log(`Total leads: ${count}`);
    return count;

  } catch (error) {
    Logger.log('Error counting leads: ' + error.toString());
    return 0;
  }
}
