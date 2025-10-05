# Quick Auth Testing Guide

## Your Dev Server
🌐 **URL**: http://localhost:5174/

## Testing Checklist

### ✅ Step 1: Verify reCAPTCHA Configuration
Before testing, open Firebase Console and confirm:

1. Go to: https://console.firebase.google.com/project/humnabad-in-5675e/authentication/providers
2. Check Phone provider is **enabled**
3. Click on Phone provider → Verify reCAPTCHA Enterprise is selected
4. Verify key: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`

### ✅ Step 2: Test Google Sign-In
1. Open http://localhost:5174/
2. Click "Post" button or Profile icon
3. Login modal should appear
4. Click **"Continue with Google"**
5. Select your Google account

**Expected**: ✅ Logged in successfully, modal closes, you stay on the same page

### ✅ Step 3: Test Phone Authentication
1. If logged in, sign out first
2. Click "Post" button again
3. Click **"Continue with Phone"**
4. Enter phone number (10 digits, no +91)
5. Click **"Send OTP"**

**Watch browser console for:**
- ❌ Any reCAPTCHA errors?
- ❌ Any 401 errors?
- ✅ "OTP sent successfully!" message?

6. If OTP sent, enter the code from your phone
7. Click **"Verify OTP"**

**Expected**: ✅ Logged in successfully

### ✅ Step 4: Test Post Creation Flow
1. Ensure you're logged in
2. Click "Post" button
3. Should navigate to Create Post page (not redirect back)
4. Fill in post details
5. Submit post

**Expected**: ✅ Post created successfully

## 🐛 Common Issues & Quick Fixes

### Issue 1: "reCAPTCHA verification failed"
**Browser Console Shows**: `auth/captcha-check-failed`

**Quick Fix**:
1. Go to: https://console.cloud.google.com/security/recaptcha
2. Select project: `humnabad-in-5675e`
3. Click on your key: `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`
4. Under "Domains", add:
   - `localhost`
   - `127.0.0.1`
5. Save and wait 5 minutes

### Issue 2: Still getting 401 errors
**Network Tab Shows**: 401 on recaptcha/api2 URL

**Quick Fix**:
1. Wait 10 minutes for Google Cloud to propagate settings
2. Clear browser cache: `Cmd+Shift+Delete` (Mac) or `Ctrl+Shift+Delete` (Windows)
3. Restart dev server:
   ```bash
   # Stop current server (Ctrl+C in terminal)
   npm run dev
   ```
4. Try in incognito/private window

### Issue 3: "SMS quota exceeded"
**Firebase Console Shows**: Quota limit reached

**Quick Fix - Use Test Numbers**:
1. Go to: https://console.firebase.google.com/project/humnabad-in-5675e/authentication/settings
2. Scroll to "Phone numbers for testing"
3. Add: `+919999999999` → OTP: `123456`
4. Save
5. Try phone auth again with this number

### Issue 4: "This operation is restricted"
**Error Code**: `auth/operation-not-allowed`

**Quick Fix**:
1. Go to: https://console.firebase.google.com/project/humnabad-in-5675e/authentication/providers
2. Make sure **Phone** sign-in method is **enabled** (toggle ON)
3. Save

### Issue 5: Blank page after login
**You see**: Empty white screen

**This should be fixed**, but if it still happens:
1. Open browser DevTools (F12)
2. Check Console tab for JavaScript errors
3. Report the exact error message

## 📊 What to Check in Browser DevTools

### Console Tab
Look for:
- ✅ "🔧 Firebase initialized..." message
- ✅ "OTP sent successfully" or "Signed in successfully"
- ❌ Any red error messages (share these if you see them)

### Network Tab
1. Filter by "recaptcha"
2. Look for requests to Google reCAPTCHA
3. All should return **200 OK** (not 401)

### Application Tab
1. Navigate to "Local Storage"
2. Should see Firebase auth tokens after login
3. Check "IndexedDB" → "firebaseLocalStorage"

## 🎯 Success Criteria

All of these should work:
- [ ] Google sign-in works
- [ ] Phone auth sends OTP without errors
- [ ] OTP verification works
- [ ] User profile created in Firestore
- [ ] Can create posts after login
- [ ] No redirect to blank page
- [ ] No reCAPTCHA errors in console

## 📞 What to Report If Issues Persist

Please share:
1. **Exact error message** from browser console
2. **Error code** (e.g., `auth/captcha-check-failed`)
3. **Network request** that's failing (from Network tab)
4. **Firebase Console screenshot** of Phone auth settings

---

**Current Time**: Test when you're ready!
**Server**: Running at http://localhost:5174/
**reCAPTCHA Key**: Configured with `6LcT894rAAAAAIIdWh4EZGhYQVDbDOHe4bPjrNVf`

Good luck! 🚀
