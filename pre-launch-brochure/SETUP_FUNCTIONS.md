# Firebase Functions Setup for Google Sheets

This guide explains how to set up the Google Sheets integration using Firebase Cloud Functions.

## Prerequisites

1.  **Google Sheets API Enabled**:
    *   Go to the [Google Cloud Console](https://console.cloud.google.com/).
    *   Select your Firebase project.
    *   Go to **APIs & Services > Library**.
    *   Search for "Google Sheets API" and enable it.

## Authentication Setup

To allow the Cloud Function to write to your Google Sheet, you need to grant it access.

### Option 1: Using the Default Service Account (Recommended)

1.  Find your App Engine default service account email:
    *   Go to **IAM & Admin > IAM** in the Google Cloud Console.
    *   Look for an email ending in `@appspot.gserviceaccount.com`.
2.  **Share your Google Sheet**:
    *   Open your "Humnabad Early Access Leads" Google Sheet.
    *   Click **Share**.
    *   Paste the service account email.
    *   Give it **Editor** access.
    *   Uncheck "Notify people" (optional).
    *   Click **Share**.

### Option 2: Using a Specific Service Account (If you have a JSON key)

If you prefer to use a specific service account and have its JSON key:

1.  **Set the Credentials Secret**:
    *   Run the following command in your terminal (paste the entire JSON content):
        ```bash
        firebase functions:secrets:set GOOGLE_SHEETS_CREDENTIALS
        ```
    *   When prompted, paste the content of your service account JSON file.

2.  **Update the Function to use Secrets**:
    *   Modify `functions/index.js` to use `defineSecret` (currently it uses `process.env` which works with `functions:config:set` or `.env` files, but Secrets are more secure).
    *   *Note: The current code checks `process.env.GOOGLE_SHEETS_CREDENTIALS`. You can set this via `.env` file in `functions/` directory for local testing, or use `firebase functions:config:set`.*

## Deployment

To deploy the functions and hosting:

```bash
firebase deploy
```

## Testing

1.  Open your website.
2.  Fill out the "Request Early Access" form.
3.  Check your Google Sheet to see if the new row is added.
