# Humnabad Pre-Launch Page Setup Guide

This guide will help you set up the pre-launch page with Google Sheets integration for lead capture.

## Files Overview

- **launch.html** - The main pre-launch landing page
- **google-apps-script.js** - Backend script for Google Sheets integration
- **SETUP.md** - This file (setup instructions)

## Complete Setup Process

### Step 1: Create Your Google Sheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Click "+ Blank" to create a new spreadsheet
3. Name it: **"Humnabad Early Access Leads"**
4. Rename the first sheet tab from "Sheet1" to **"Leads"**
5. In Row 1, add these headers:
   ```
   A1: Name
   B1: Phone
   C1: Timestamp
   ```

### Step 2: Get Your Spreadsheet ID

1. Look at your Google Sheet URL in the browser:
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_HERE/edit
   ```
2. Copy the `SPREADSHEET_ID_HERE` part (it's a long string of letters and numbers)
3. Save this ID - you'll need it in the next step

### Step 3: Create the Apps Script

1. In your Google Sheet, go to: **Extensions > Apps Script**
2. You'll see a new tab open with some default code
3. **Delete all the existing code**
4. Open the `google-apps-script.js` file from this folder
5. **Copy the entire contents** and paste it into the Apps Script editor
6. Find this line near the top:
   ```javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   ```
7. Replace `YOUR_SPREADSHEET_ID_HERE` with your actual Spreadsheet ID (from Step 2)
8. Click the **Save** icon (💾) or press `Ctrl+S` / `Cmd+S`
9. Name your project: **"Humnabad Lead Capture"**

### Step 4: Test the Script (Optional but Recommended)

1. In the Apps Script editor, select the `testDoPost` function from the dropdown at the top
2. Click **Run** (▶️)
3. You'll be asked to authorize the script:
   - Click **Review permissions**
   - Choose your Google account
   - Click **Advanced** > **Go to Humnabad Lead Capture (unsafe)**
   - Click **Allow**
4. Check your Google Sheet - you should see a test entry added!
5. Delete the test entry from the sheet

### Step 5: Deploy as Web App

1. In the Apps Script editor, click **Deploy** > **New deployment**
2. Click the gear icon (⚙️) next to "Select type"
3. Choose **Web app**
4. Fill in the deployment settings:
   - **Description:** `Humnabad Lead Capture API`
   - **Execute as:** `Me (your email)`
   - **Who has access:** `Anyone`
5. Click **Deploy**
6. You'll see a "Web app" URL - **COPY THIS URL!** It looks like:
   ```
   https://script.google.com/macros/s/XXXXX/exec
   ```
7. Save this URL somewhere safe

### Step 6: Update the HTML File

1. Open `launch.html` in a text editor
2. Find this line (around line 438):
   ```javascript
   const GOOGLE_SCRIPT_URL = 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE';
   ```
3. Replace `YOUR_GOOGLE_APPS_SCRIPT_URL_HERE` with the Web App URL from Step 5
4. Save the file

### Step 7: Test the Form

1. Open `launch.html` in your web browser
2. Scroll down to the "Request Early Access" form
3. Fill in:
   - Name: Test User
   - Phone: +91 98765 43210
4. Click "Request Early Access"
5. You should see a success message
6. Check your Google Sheet - the test entry should appear!
7. Delete the test entry

### Step 8: Deploy Your Page

You can now deploy `launch.html` to:
- **Static hosting:** Netlify, Vercel, GitHub Pages
- **Your own server**
- **Firebase Hosting**

Just upload the `launch.html` file and you're done!

## Customization Options

### Change Colors

In `launch.html`, find the CSS variables (around line 16):

```css
:root {
    --primary: #1E3A8A;        /* Main blue color */
    --primary-light: #3B82F6;  /* Light blue */
    --accent: #7C3AED;         /* Purple accent */
    --success: #10B981;        /* Green for success */
}
```

### Change Content

All text in the HTML can be easily edited:
- Hero section title and subtitle
- Feature descriptions
- Early access form text
- Footer text

### Add Analytics

Add your Google Analytics or other tracking code before the closing `</body>` tag.

## Viewing Your Leads

### Option 1: Google Sheets Interface
Just open your Google Sheet - all leads appear in real-time!

### Option 2: Apps Script Dashboard

1. In Apps Script editor, select `getAllLeads` function
2. Click **Run**
3. Click **View** > **Logs** to see all leads

### Option 3: Export Data

1. Open your Google Sheet
2. **File** > **Download** > **CSV** or **Excel**

## Troubleshooting

### "Form submission failed"

1. **Check the Web App URL** in `launch.html` - make sure it's correct
2. **Re-deploy the script:**
   - In Apps Script: **Deploy** > **Manage deployments**
   - Click **Edit** (pencil icon) > **Version:** New version
   - Click **Deploy**
3. **Check SPREADSHEET_ID** in the Apps Script matches your actual sheet

### "Authorization required"

1. Run the `testDoPost` function in Apps Script editor
2. Complete the authorization process
3. Try the form again

### Leads not appearing in sheet

1. Check the sheet name is exactly **"Leads"** (case-sensitive)
2. Check column headers are in Row 1: Name, Phone, Timestamp
3. Look at **Apps Script** > **Executions** to see error logs

### CORS errors in browser console

This is normal! We're using `mode: 'no-cors'` which means:
- The form will submit successfully
- You won't see error messages in console
- Check your Google Sheet to confirm submission

## Security Notes

✅ **Good:**
- Only you can access the Google Sheet with all the data
- The Web App URL is public but can only write data, not read
- Data is stored securely in your Google account

⚠️ **Consider:**
- This is best for pre-launch lead capture (100-10,000 leads)
- For production apps with millions of users, consider a proper backend
- Add rate limiting if you get spam (ask me how!)

## Need Help?

If something doesn't work:

1. Check the **Executions** log in Apps Script (View > Executions)
2. Look for error messages in your browser's Developer Console (F12)
3. Make sure you completed ALL steps above
4. Double-check SPREADSHEET_ID and Web App URL

## What's Next?

Once you have leads:
1. Export them from Google Sheets
2. Import to your email marketing tool (Mailchimp, SendGrid, etc.)
3. Send launch announcements when ready!

---

**Made with ❤️ for the people of Humnabad**

A platform by locals, for locals. No corporate nonsense.
