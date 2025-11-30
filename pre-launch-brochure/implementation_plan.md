# Implementation Plan - Redesign Launch Page

## User Review Required
> [!IMPORTANT]
> I will be renaming the API endpoint from `submitLead` to `submit-lead` to follow the requested convention.
> I will be updating the Google Sheet columns. You may need to manually add "Email" and "Location" headers to your Google Sheet if the code doesn't handle it automatically (the code appends rows, so it might just append extra columns, but headers help organization).

## Proposed Changes

### Backend (Firebase Functions)
#### [MODIFY] [index.js](file:///Users/vinayak/Desktop/code/humnabad-site/pre-launch-brochure/functions/index.js)
- Rename export to `submit-lead` (or map it in firebase.json).
- Update logic to extract `email` and `location` from request body.
- Update `values.append` to include these new fields.

### Configuration
#### [MODIFY] [firebase.json](file:///Users/vinayak/Desktop/code/humnabad-site/pre-launch-brochure/firebase.json)
- Update rewrite rule to point `/api/submit-lead` to the new function name.

### Frontend
#### [MODIFY] [index.html](file:///Users/vinayak/Desktop/code/humnabad-site/pre-launch-brochure/index.html)
- **Design Overhaul**:
    -   Simplify the layout.
    -   Use a clean, modern typography-focused design.
    -   Retain the blue/purple/green palette but use it more subtly (gradients, accents).
    -   **Hero Section**: Clear value prop ("Connecting Humnabad").
    -   **Features**: "Verified Community", "Local Marketplace", "Secure Platform".
    -   **Form**: Add Email and Location fields. Style as a clean, single-column card.
- **Functionality**:
    -   Update `fetch` URL to `/api/submit-lead`.
    -   Update payload to include new fields.

## Verification Plan
### Automated Tests
- None.

### Manual Verification
- Run `firebase emulators:start`.
- Verify the page loads with the new design.
- Submit the form with all fields.
- Check the Emulator logs to see the data being sent to Google Sheets.
