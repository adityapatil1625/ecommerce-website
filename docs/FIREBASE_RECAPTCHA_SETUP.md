# Firebase Phone Auth with reCAPTCHA Enterprise - Correct Setup

## ⚠️ Important: You DON'T Need Manual API Calls

The reCAPTCHA Enterprise API documentation shows manual integration steps, but **Firebase handles this automatically** when you configure it in the console.

## ✅ Correct Setup Process (Step-by-Step)

### Step 1: Create reCAPTCHA Enterprise Key (You've Done This)

Your key: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`

### Step 2: Configure Domains in reCAPTCHA Enterprise

1. Go to [Google Cloud Console](https://console.cloud.google.com/security/recaptcha)
2. Select project: **humnabad-in-5675e**
3. Click on your key: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
4. Click **"Edit"** or **"Settings"**
5. Under **"Domains"**, add these domains:
   ```
   localhost
   127.0.0.1
   humnabad-in-5675e.web.app
   humnabad-in-5675e.firebaseapp.com
   ```
6. Click **"Save"**

### Step 3: Link reCAPTCHA to Firebase Phone Auth

This is the **CRITICAL** step:

1. Go to [Firebase Console](https://console.firebase.google.com/project/humnabad-in-5675e/authentication/providers)
2. Click on **"Phone"** in the Sign-in providers list
3. Make sure the toggle is **ON** (enabled)
4. Scroll down to **"Phone number sign-in"** section
5. You should see two radio buttons:
   - ⭕ reCAPTCHA (legacy)
   - ⭕ **reCAPTCHA Enterprise** ← Select this one
6. A dropdown should appear showing your reCAPTCHA keys
7. Select: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
8. Click **"Save"**

### Step 4: Wait for Propagation

After saving, wait **5-10 minutes** for the configuration to propagate across Google's servers.

### Step 5: Test

Your code is already set up correctly. Just test:

```bash
npm run dev
```

Then try phone authentication at http://localhost:5173/

## 🔍 How to Verify It's Configured Correctly

### In Firebase Console:

1. Go to: https://console.firebase.google.com/project/humnabad-in-5675e/authentication/providers
2. Click on **Phone** provider
3. You should see:
   ```
   Phone number sign-in
   ⦿ reCAPTCHA Enterprise [✓]

   reCAPTCHA Enterprise key:
   [6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf ▼]
   ```

### In Your Browser (when testing):

1. Open DevTools → Network tab
2. Filter by "recaptcha"
3. When you click "Send OTP", you should see:
   - ✅ Requests to `recaptchaenterprise.googleapis.com` returning **200 OK**
   - ❌ NOT 401 errors

## ❌ What You DON'T Need to Do

### You DON'T need to:

1. ❌ Create `request.json` files
2. ❌ Make manual API calls to `recaptchaenterprise.googleapis.com`
3. ❌ Call `grecaptcha.enterprise.execute()` in your code
4. ❌ Get an API key for manual requests
5. ❌ Write any reCAPTCHA API integration code

### Why?

Because **Firebase SDK handles all of this automatically** when you:
- Use `signInWithPhoneNumber()` in your code (which you already do)
- Configure reCAPTCHA Enterprise in Firebase Console (Step 3 above)

## 📝 Your Current Code (Already Correct)

In [auth.ts](src/services/firebase/auth.ts), you have:

```typescript
export const setupRecaptcha = (containerId: string): RecaptchaVerifier => {
  return new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
};

export const sendOTP = async (
  phoneNumber: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> => {
  const formattedPhone = phoneNumber.startsWith('+')
    ? phoneNumber
    : `+91${phoneNumber}`;

  const confirmationResult = await signInWithPhoneNumber(
    auth,
    formattedPhone,
    recaptchaVerifier
  );

  return confirmationResult;
};
```

This is **perfect**! When you call `signInWithPhoneNumber()`, Firebase:
1. Automatically uses the reCAPTCHA Enterprise key you configured
2. Makes the API calls to `recaptchaenterprise.googleapis.com`
3. Validates the token
4. Sends the SMS

**You don't need to change anything in the code!**

## 🐛 Troubleshooting

### Still getting 401 errors?

**Check these in order:**

1. **Verify reCAPTCHA Enterprise is selected in Firebase Console**
   - Not the legacy reCAPTCHA
   - The dropdown shows your key

2. **Check domains in Google Cloud Console**
   - Must include `localhost`
   - Case-sensitive!

3. **Wait 10 minutes**
   - Google Cloud takes time to propagate settings

4. **Clear browser cache completely**
   ```
   Chrome: Cmd+Shift+Delete → "Cached images and files"
   Firefox: Cmd+Shift+Delete → "Cache"
   ```

5. **Try incognito/private window**

6. **Check Firebase billing**
   - Phone auth requires Blaze plan
   - Check: https://console.firebase.google.com/project/humnabad-in-5675e/usage

### Still not working?

Share the exact error from browser console:
- Error code (e.g., `auth/captcha-check-failed`)
- Network request URL that's failing
- Status code (401, 403, etc.)

## 📊 Expected Behavior

When phone auth is working correctly:

1. User clicks "Send OTP"
2. **Browser Console**: No errors
3. **Network Tab**:
   - POST to `recaptchaenterprise.googleapis.com/v1/projects/humnabad-in-5675e/assessments` → 200 OK
   - POST to Firebase phone auth → 200 OK
4. **User**: Receives SMS with OTP code

## 🎯 Next Steps

1. Double-check Step 3 above (linking in Firebase Console)
2. Wait 10 minutes
3. Test phone authentication
4. If it works → You're done! ✅
5. If not → Share the console error message

---

**Remember**: Firebase handles all the reCAPTCHA Enterprise API integration automatically. You just need to configure it in the console and use the standard Firebase phone auth methods in your code (which you already do).
