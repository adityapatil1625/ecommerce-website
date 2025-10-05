# Humnabad Community - PWA Implementation Guide

## 📱 Overview

The Humnabad Community app is a **Progressive Web App (PWA)** with advanced mobile-first features including:

- ✅ Offline-first architecture
- ✅ Push notifications (Firebase Cloud Messaging)
- ✅ Background sync for offline actions
- ✅ Custom install prompts
- ✅ Share Target API integration
- ✅ Periodic background sync
- ✅ App badging
- ✅ Advanced caching strategies

---

## 🚀 Features

### 1. **Installability**
- Custom install prompt appears immediately on first visit (MVP)
- App can be installed on Android, iOS, Windows, macOS
- Standalone mode for native-like experience
- App shortcuts for quick actions (New Post, Events)

### 2. **Offline Support**
- **Network-first** for API calls with 10s timeout
- **Cache-first** for images and static assets
- Offline page with auto-retry when connection restored
- Previously loaded feeds available offline
- Up to 7 days of cached content

### 3. **Push Notifications**
- Category-based subscriptions (Events, Announcements, Posts)
- Consolidated notifications per category
- Background message handling
- Foreground notification display
- Click actions to navigate to relevant content

### 4. **Background Sync**
- Offline post creation (queued for up to 24 hours)
- Offline likes (automatic sync when online)
- Periodic sync every 12 hours for new content
- App badge shows unread count

### 5. **Share Target API**
- Share TO the app from other apps
- Supports text, links, and images
- Automatically opens create post form with shared content

### 6. **Advanced Caching**
- **Firestore API**: Network-first, 7-day cache
- **Firebase Storage**: Cache-first, 30-day cache
- **Images**: Cache-first, 7-day cache, max 200 entries
- **Google Fonts**: Cache-first, 1-year cache
- Auto cleanup of outdated caches

---

## 🛠️ Technical Implementation

### **Tech Stack**
- **Vite PWA Plugin**: Automated service worker generation
- **Workbox**: Advanced caching and sync strategies
- **Firebase Cloud Messaging**: Push notifications
- **React**: UI components and hooks
- **TypeScript**: Type-safe development

### **Key Files**

#### Configuration
- `vite.config.ts` - PWA manifest and workbox configuration
- `public/manifest.webmanifest` - Auto-generated app manifest
- `public/sw.js` - Auto-generated service worker
- `public/sw-custom.js` - Custom service worker extensions
- `public/firebase-messaging-sw.js` - FCM background handler

#### Components
- `src/components/pwa/InstallPrompt.tsx` - Custom install UI
- `src/components/pwa/OfflineIndicator.tsx` - Network status banner
- `src/components/pwa/UpdateBanner.tsx` - SW update notification
- `src/components/pwa/NotificationSettings.tsx` - Subscription management

#### Hooks & Utilities
- `src/hooks/usePWA.ts` - PWA state and actions hook
- `src/utils/notifications.ts` - FCM integration utilities

#### Pages
- `src/pages/ShareTarget.tsx` - Share Target handler
- `public/offline.html` - Offline fallback page

---

## 🧪 Testing Guide

### **1. Test Installation**

#### Desktop (Chrome/Edge)
1. Open http://localhost:5173
2. Click install icon in address bar OR
3. Wait for custom install prompt at bottom
4. Click "Install" → App opens in standalone window
5. Check: App appears in Applications folder

#### Mobile (Android)
1. Open site in Chrome
2. Tap custom install banner
3. Tap "Add to Home Screen"
4. App appears on home screen with icon

#### Mobile (iOS)
1. Open site in Safari
2. Tap Share button
3. Tap "Add to Home Screen"
4. Enter name → Add
5. App appears on home screen

### **2. Test Offline Mode**

1. Open DevTools → Network tab
2. Set to "Offline"
3. Navigate between pages → Should load cached content
4. Try to like a post → Should queue for background sync
5. Go online → Check console for sync completion
6. Navigate to uncached page → See offline.html fallback

### **3. Test Push Notifications**

#### Setup
1. Open app → Allow notifications when prompted
2. Go to Settings or Profile
3. Enable notification categories (Events, Announcements, Posts)

#### Simulate Notification (Dev Console)
```javascript
// In browser console
const registration = await navigator.serviceWorker.ready;
registration.showNotification('Test Event', {
  body: 'Upcoming festival tomorrow!',
  icon: '/icons/icon-placeholder.svg',
  tag: 'test-event',
  data: { url: '/?filter=event' }
});
```

#### Production Testing
- Use Firebase Console → Cloud Messaging
- Send test message to FCM token
- Check both background and foreground delivery

### **4. Test Background Sync**

1. Set network to "Offline" in DevTools
2. Try to create a post
3. Submit → Check console for "queued" message
4. Go online
5. Check console for "synced" message
6. Verify post appears in Firestore

### **5. Test Share Target**

#### Android
1. Install app to home screen
2. Open another app (e.g., Photos, Chrome)
3. Tap Share → Select "Humnabad"
4. App opens with create post form pre-filled

#### Desktop (Chrome 114+)
1. Install app
2. Right-click image/link in browser
3. "Share" → Select "Humnabad"
4. App opens with shared content

### **6. Test Periodic Sync**

```javascript
// In browser console
const registration = await navigator.serviceWorker.ready;
await registration.periodicSync.register('sync-new-content', {
  minInterval: 12 * 60 * 60 * 1000 // 12 hours
});
console.log('Periodic sync registered');
```

Check:
- Console logs "Synced new content" every 12 hours
- App badge updates with new post count

### **7. Test App Update**

1. Make a code change
2. Build: `npm run build`
3. Serve: `npm run preview`
4. Open app → See update banner at top
5. Click "Update" → App reloads with new version

---

## 📊 Performance Metrics

### **Lighthouse Scores (Target)**
- Performance: 90+
- Accessibility: 95+
- Best Practices: 95+
- SEO: 90+
- **PWA: 100** ✅

### **Cache Limits**
- Images: 200 entries, 7 days
- Firestore: 50 entries, 7 days
- Firebase Storage: 100 entries, 30 days
- Total cache size: ~50MB max

### **Network Strategies**
- API calls: 10s timeout → Cache fallback
- Images: Cache-first → Network fallback
- Fonts: Cache-first (1 year)

---

## 🔐 Security Considerations

1. **HTTPS Required**: PWAs only work on HTTPS (localhost exception)
2. **VAPID Keys**: Store in environment variables
3. **FCM Tokens**: Securely stored, user-specific
4. **Cache Poisoning**: Content validation before caching
5. **Service Worker Scope**: Limited to app origin

---

## 🌐 Browser Support

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Installation | ✅ | ✅ | ✅ (iOS 16.4+) | ✅ |
| Push Notifications | ✅ | ✅ | ✅ (iOS 16.4+) | ✅ |
| Background Sync | ✅ | ❌ | ❌ | ✅ |
| Periodic Sync | ✅ | ❌ | ❌ | ✅ |
| Share Target | ✅ | ❌ | ✅ (iOS 15+) | ✅ |
| App Badging | ✅ | ❌ | ✅ (iOS 16.4+) | ✅ |

---

## 🚀 Deployment Checklist

### **Before Production**

- [ ] Replace dummy Firebase config with real credentials
- [ ] Add real VAPID key to environment variables
- [ ] Generate actual app icons (512x512 PNG)
- [ ] Test on real devices (Android, iOS)
- [ ] Configure Firebase Cloud Functions for notifications
- [ ] Set up Firestore security rules
- [ ] Enable Firebase Cloud Messaging
- [ ] Configure backend API for FCM token storage
- [ ] Test notification delivery end-to-end
- [ ] Optimize cache sizes based on analytics

### **Environment Variables**

Create `.env.production`:
```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_VAPID_KEY=your-vapid-key
```

### **Build for Production**

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Preview production build
npm run preview

# Deploy to hosting
# (Firebase, Vercel, Netlify, etc.)
```

---

## 📱 User Guide

### **How to Install**

1. Visit the Humnabad website
2. Look for "Install" button at bottom of screen
3. Tap "Install" → App installs to your device
4. Open from home screen like any other app

### **Enable Notifications**

1. Open app → Go to Settings/Profile
2. Find "Notification Preferences"
3. Enable categories you want (Events, Announcements, Posts)
4. Allow notifications when prompted

### **Share to Humnabad**

1. Find image/link you want to share
2. Tap device Share button
3. Select "Humnabad" from share menu
4. Create post form opens with your content

### **Offline Usage**

- Previously viewed feeds work offline automatically
- Create posts offline → They'll sync when you're online
- "You're offline" banner appears when no connection
- Offline page shows if you navigate to new content

---

## 🐛 Troubleshooting

### **Install button doesn't appear**
- Ensure HTTPS (or localhost)
- Check browser supports PWA
- Try clearing cache and reload

### **Notifications not working**
- Check permission in browser settings
- Verify FCM configured correctly
- Check console for errors
- Ensure Firebase project set up

### **Offline mode not working**
- Check service worker registered (DevTools → Application)
- Verify cache populated (Application → Cache Storage)
- Check network in DevTools

### **App not updating**
- Clear all caches in DevTools
- Unregister service worker
- Hard reload (Ctrl+Shift+R)
- Reinstall app

---

## 📚 Resources

- [Web.dev PWA Guide](https://web.dev/progressive-web-apps/)
- [Workbox Documentation](https://developer.chrome.com/docs/workbox/)
- [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)
- [PWA Builder](https://www.pwabuilder.com/)
- [MDN Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)

---

## 🎯 Roadmap

### **Future Enhancements**
- [ ] WebAuthn for biometric login
- [ ] Web Bluetooth for IoT integration
- [ ] File System Access API for local storage
- [ ] Contact Picker API for sharing
- [ ] Geolocation for location-based events
- [ ] Payment Request API for transactions
- [ ] Screen Wake Lock for live events

---

**Built with ❤️ for the Humnabad Community**
