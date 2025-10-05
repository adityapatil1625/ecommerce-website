# reCAPTCHA Enterprise Configuration Verification

## Your reCAPTCHA Key
```
6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf
```

## ✅ Configuration Checklist

Please verify you completed ALL of these steps in the Firebase/Google Cloud Console:

### 1. Google Cloud Console - reCAPTCHA Enterprise

- [ ] Go to [Google Cloud Console](https://console.cloud.google.com/)
- [ ] Select project: `humnabad-in-5675e`
- [ ] Navigate to **Security** → **reCAPTCHA Enterprise**
- [ ] Verify the API is **enabled**
- [ ] Find your key: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
- [ ] Click on the key to view settings

#### Verify Key Settings:
- [ ] **Platform**: Website
- [ ] **Domains**: Must include:
  - `localhost` (for development)
  - `humnabad-in-5675e.web.app` (for Firebase Hosting)
  - `humnabad-in-5675e.firebaseapp.com` (for Firebase Hosting)
  - Any custom domains you use
- [ ] **Type**: Score-based or Checkbox (either works)

### 2. Firebase Console - Phone Authentication

- [ ] Go to [Firebase Console](https://console.firebase.google.com/)
- [ ] Select project: `humnabad-in-5675e`
- [ ] Navigate to **Authentication** → **Sign-in method**
- [ ] Find **Phone** provider
- [ ] Verify it's **enabled** (toggle should be ON)
- [ ] Click on **Phone** to open settings
- [ ] Under "Phone number sign-in", verify **reCAPTCHA Enterprise** is selected
- [ ] Verify the key dropdown shows: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
- [ ] Click **Save**

### 3. Test Phone Numbers (Optional for Development)

To test without sending real SMS:

- [ ] In Firebase Console → **Authentication** → **Settings**
- [ ] Scroll to **Phone numbers for testing**
- [ ] Add a test number (e.g., `+919999999999` → `123456`)
- [ ] Click **Save**

### 4. Billing (Important!)

Phone authentication requires a billing account:

- [ ] Verify your Firebase project is on the **Blaze (Pay as you go)** plan
- [ ] Free tier includes 10 verifications/day
- [ ] After that: $0.06 per verification

To check:
- Firebase Console → ⚙️ **Settings** → **Usage and billing**

## 🧪 Testing

Once all the above is verified, test the phone authentication:

1. Start the dev server: `npm run dev`
2. Navigate to a page that requires login (or click "Post" button)
3. Click "Continue with Phone"
4. Enter a phone number
5. Click "Send OTP"
6. Check for errors in browser console

### Expected Behavior:
✅ No reCAPTCHA errors
✅ OTP should be sent (or mock sent if using test number)
✅ No 401 errors in Network tab

### Common Issues:

**Issue**: Still getting 401 error
- **Solution**: Wait 5-10 minutes for settings to propagate
- **Solution**: Clear browser cache and restart dev server

**Issue**: "reCAPTCHA verification failed"
- **Solution**: Make sure `localhost` is added to allowed domains
- **Solution**: Check if you're using HTTPS in production

**Issue**: "SMS quota exceeded"
- **Solution**: Use test phone numbers for development
- **Solution**: Upgrade Firebase plan if needed

## 🔧 Debugging

If issues persist, check browser console for:

1. **Network Tab**:
   - Look for requests to `recaptcha/api2`
   - Should return 200 OK, not 401

2. **Console Tab**:
   - Look for Firebase Auth errors
   - Note the error code (e.g., `auth/captcha-check-failed`)

3. **Application Tab**:
   - Check if reCAPTCHA iframe is loading
   - Look under "Frames" for reCAPTCHA

## 📝 Next Steps After Testing

If everything works:
- [ ] Remove test phone numbers before production
- [ ] Set up rate limiting to prevent abuse
- [ ] Monitor usage in Firebase Console
- [ ] Consider implementing App Check for additional security

If issues persist:
- Share the exact error message from console
- Check Firebase Console → **Authentication** → **Usage** for any errors
