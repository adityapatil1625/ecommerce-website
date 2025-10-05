# Quick Configuration Checklist

## ✅ Follow These Steps EXACTLY

### Step 1: Google Cloud Console - Add Domains
🔗 https://console.cloud.google.com/security/recaptcha

- [ ] Open the link above
- [ ] Select project: **humnabad-in-5675e**
- [ ] Find key: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
- [ ] Click **"Edit"** button
- [ ] Under **"Domains"**, make sure you have:
  ```
  localhost
  127.0.0.1
  humnabad-in-5675e.web.app
  humnabad-in-5675e.firebaseapp.com
  ```
- [ ] Click **"Save"**

### Step 2: Firebase Console - Link the Key
🔗 https://console.firebase.google.com/project/humnabad-in-5675e/authentication/providers

- [ ] Open the link above
- [ ] Find **"Phone"** in the providers list
- [ ] Click on **"Phone"**
- [ ] Make sure the toggle is **ON** (blue/enabled)
- [ ] Scroll down to **"Phone number sign-in"**
- [ ] Select the radio button: **⦿ reCAPTCHA Enterprise** (NOT "reCAPTCHA")
- [ ] In the dropdown below, select: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
- [ ] Click **"Save"**

### Step 3: Wait
- [ ] Wait **10 minutes** for settings to propagate

### Step 4: Test
- [ ] Open terminal in your project folder
- [ ] Run: `npm run dev`
- [ ] Open browser: http://localhost:5173/ (or the port shown)
- [ ] Click "Post" button
- [ ] Click "Continue with Phone"
- [ ] Enter a phone number
- [ ] Click "Send OTP"
- [ ] Check browser console - should have NO errors

## 🎯 What Success Looks Like

### In Firebase Console:
```
Phone number sign-in
⦿ reCAPTCHA Enterprise [✓]

reCAPTCHA Enterprise key:
[6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf ▼]
```

### In Browser Console:
```
✅ No reCAPTCHA errors
✅ "OTP sent successfully!" message
```

### In Network Tab:
```
recaptchaenterprise.googleapis.com → Status: 200 ✅
(NOT 401 ❌)
```

## ❌ Common Mistakes

### Mistake 1: Selected "reCAPTCHA" instead of "reCAPTCHA Enterprise"
**Fix**: Go back to Firebase Console and select the **Enterprise** option

### Mistake 2: Forgot to add `localhost` to domains
**Fix**: Add it in Google Cloud Console → reCAPTCHA settings

### Mistake 3: Testing immediately after saving
**Fix**: Wait 10 minutes for Google to propagate settings

### Mistake 4: Browser cache has old tokens
**Fix**: Clear cache (Cmd+Shift+Delete) or use incognito mode

## 🆘 If Still Not Working

Share these details:
1. Screenshot of Firebase Console Phone settings showing reCAPTCHA Enterprise selected
2. Error message from browser console
3. Network tab screenshot showing the failing request

---

**Your reCAPTCHA Key**: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
**Your Project**: `humnabad-in-5675e`
**Your Code**: Already correct, no changes needed!
