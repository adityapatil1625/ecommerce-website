# Firebase Setup Instructions

## 📋 Quick Setup Checklist

### ✅ Step 1: Create Firebase Project (5 minutes)

1. Go to: https://console.firebase.google.com/
2. Click **"Add project"**
3. Project name: `humnabad-site`
4. Disable Analytics (optional)
5. Click **"Create project"**

---

### ✅ Step 2: Register Web App (2 minutes)

1. Click the **Web icon** (`</>`) in project overview
2. App nickname: `Humnabad Web App`
3. Click **"Register app"**
4. **COPY the config object** - you'll need it for Step 6

Example config you'll see:
```javascript
{
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:xxxxxxxxxxxxx"
}
```

---

### ✅ Step 3: Enable Google Authentication (2 minutes)

1. In Firebase Console → **"Build" → "Authentication"**
2. Click **"Get started"**
3. Go to **"Sign-in method"** tab
4. Click on **"Google"** provider
5. Toggle **"Enable"**
6. Set **"Project support email"** (your email)
7. Click **"Save"**

---

### ✅ Step 4: Enable Phone Authentication (1 minute)

1. Still in **"Authentication" → "Sign-in method"**
2. Click on **"Phone"** provider
3. Toggle **"Enable"**
4. Click **"Save"**

**Note:** Test mode allows 10 SMS/day for free. For production, you'll need to enable billing.

---

### ✅ Step 5: Create Firestore Database (3 minutes)

1. Go to **"Build" → "Firestore Database"**
2. Click **"Create database"**
3. Select **"Start in test mode"**
4. Choose location: **`asia-south1` (Mumbai)** (closest to India)
5. Click **"Enable"**

---

### ✅ Step 6: Enable Cloud Storage (2 minutes)

1. Go to **"Build" → "Storage"**
2. Click **"Get started"**
3. Select **"Start in test mode"**
4. Use same location: **`asia-south1`**
5. Click **"Done"**

---

### ✅ Step 7: Update Environment Variables

Edit the `.env` file in your project root:

```bash
# Open .env file and replace with your real credentials
nano .env
```

Replace these values with YOUR config from Step 2:

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:xxxxxxxxxxxxx
```

---

### ✅ Step 8: Initialize Firebase in Project (Optional)

If you want to deploy Firestore rules and indexes:

```bash
# Login to Firebase
firebase login

# Initialize Firebase in this project
firebase init

# Select:
# - Firestore (rules and indexes)
# - Use existing project: humnabad-site
# - Keep default files: firestore.rules, firestore.indexes.json
```

Then deploy:
```bash
firebase deploy --only firestore
```

---

### ✅ Step 9: Restart Dev Server

After updating `.env`:

```bash
# Stop the server (Ctrl+C)
# Start again
npm run dev
```

---

## 🧪 Test Authentication

1. Open: http://localhost:5174/
2. Click **"Profile"** or **"Post"** button
3. Try **"Continue with Google"**
   - Should open Google sign-in popup
   - Select your Google account
   - You should be logged in!

4. Try **"Continue with Phone"**
   - Enter Indian phone number (10 digits)
   - Click "Send OTP"
   - Enter the 6-digit code you receive via SMS
   - You should be logged in!

---

## 🔒 Security Rules (Production Ready)

The files `firestore.rules` and `firestore.indexes.json` are already configured with:

✅ **Firestore Rules:**
- Public read for approved posts
- Authenticated users can create posts (pending approval)
- Only authors/admins can update/delete
- Admin-only analytics

✅ **Firestore Indexes:**
- Optimized queries for feed sorting
- Category filtering
- Village-based filtering

---

## 📊 Firebase Quotas (Free Tier)

**Authentication:**
- Phone Auth: 10,000 verifications/month (FREE)
- Google Auth: Unlimited (FREE)

**Firestore:**
- 50,000 reads/day
- 20,000 writes/day
- 1 GB storage

**Storage:**
- 5 GB storage
- 1 GB/day downloads

**Note:** This is more than enough for testing and early users!

---

## 🚨 Common Issues

### Issue: "API key not valid"
**Solution:** Make sure you:
1. Copied the EXACT API key from Firebase Console
2. Updated the `.env` file
3. Restarted the dev server (`npm run dev`)

### Issue: "Project not found"
**Solution:** Check that `VITE_FIREBASE_PROJECT_ID` matches your Firebase project ID

### Issue: Phone auth not working
**Solution:**
1. Make sure Phone provider is enabled in Firebase Console
2. Check that reCAPTCHA is not blocked by browser
3. For testing, use test phone numbers in Firebase Console

### Issue: Google sign-in popup blocked
**Solution:** Allow popups for `localhost:5174` in your browser

---

## ✅ Checklist Before Moving to Production

- [ ] Firebase project created
- [ ] Google Auth enabled
- [ ] Phone Auth enabled
- [ ] Firestore database created
- [ ] Cloud Storage enabled
- [ ] `.env` updated with real credentials
- [ ] Dev server restarted
- [ ] Login tested successfully
- [ ] Security rules deployed (`firebase deploy --only firestore`)

---

## 📞 Need Help?

If you encounter issues:
1. Check Firebase Console for error messages
2. Look at browser DevTools Console
3. Verify all services are enabled in Firebase
4. Make sure `.env` values are correct (no quotes, no spaces)

---

**Next:** Once authentication works, we'll build the feed system and marketplace! 🚀
