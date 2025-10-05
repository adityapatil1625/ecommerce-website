# Phone Authentication Setup Guide

## Current Status
Phone authentication is **temporarily disabled** in the LoginModal due to reCAPTCHA Enterprise not being configured.

## Error Details
- **Error**: `Failed to load resource: the server responded with a status of 401`
- **URL**: `https://www.google.com/recaptcha/api2/pat?k=6LcMZR0UAAAAALgPMcgHwga7gY5p8QMg1Hj-bmUv`
- **Root Cause**: Firebase Phone Authentication requires reCAPTCHA Enterprise to be enabled

## How to Enable Phone Authentication

### Step 1: Enable reCAPTCHA Enterprise in Google Cloud

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project: `humnabad-in-5675e`
3. Navigate to **Security** → **reCAPTCHA Enterprise**
4. Click **Enable API**
5. Create a new reCAPTCHA key:
   - **Label**: `humnabad-phone-auth`
   - **Platform**: Website
   - **Domains**: Add your domains (e.g., `localhost`, `humnabad-in-5675e.web.app`)
   - **Type**: Score-based (recommended) or Checkbox

### Step 2: Configure Firebase Authentication

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `humnabad-in-5675e`
3. Navigate to **Authentication** → **Sign-in method**
4. Click on **Phone** provider
5. Enable the provider
6. Under **Phone number sign-in**, select **reCAPTCHA Enterprise**
7. Select the reCAPTCHA key you created in Step 1
8. Save changes

### Step 3: Add Test Phone Numbers (Optional)

For development/testing without sending real SMS:

1. In Firebase Console → **Authentication** → **Settings**
2. Scroll to **Phone numbers for testing**
3. Add test phone numbers with their verification codes:
   - Example: `+919999999999` → `123456`

### Step 4: Enable Phone Auth in Code

1. Open `src/components/auth/LoginModal.tsx`
2. Uncomment lines 114-124 (the phone auth button)
3. Remove the comment on line 113

```tsx
// Remove this line:
{/* Temporarily disabled - Phone auth requires reCAPTCHA Enterprise setup */}

// Uncomment these lines:
<div className={styles.divider}>
  <span>or</span>
</div>

<button
  className={styles.phoneButton}
  onClick={() => setStep('phone')}
>
  <HiOutlinePhone className={styles.icon} />
  <span>Continue with Phone</span>
</button>
```

### Step 5: Test

1. Restart your dev server: `npm run dev`
2. Try phone authentication
3. You should now be able to send OTP without errors

## Alternative: App Check (Recommended for Production)

For additional security, consider implementing Firebase App Check:

1. Enable App Check in Firebase Console
2. Install the package: `npm install firebase/app-check`
3. Initialize App Check in your Firebase config

## Troubleshooting

### Issue: Still getting reCAPTCHA errors
- **Solution**: Clear browser cache and cookies
- **Solution**: Make sure your domain is whitelisted in reCAPTCHA settings

### Issue: SMS not being sent
- **Solution**: Check Firebase billing - Phone Auth requires Blaze plan for production
- **Solution**: Verify phone number format (+91 for India)

### Issue: "auth/quota-exceeded"
- **Solution**: You've hit the SMS quota limit - upgrade your plan or wait 24 hours

## Cost Considerations

- **Free Tier**: 10 verifications/day
- **Blaze Plan**: $0.06 per verification after free tier
- Consider implementing rate limiting to prevent abuse

## Current Workaround

For now, the app uses **Google Sign-In only**, which works perfectly without reCAPTCHA configuration.
