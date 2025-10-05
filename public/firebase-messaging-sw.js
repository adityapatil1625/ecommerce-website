/**
 * Firebase Cloud Messaging Service Worker
 * Handles background push notifications
 */

// Import Firebase scripts
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Initialize Firebase (will use same config as main app)
// In production, this should match your Firebase config
const firebaseConfig = {
  apiKey: 'AIzaSyDummy-Dev-Key-For-Local-Development',
  authDomain: 'humnabad-dev.firebaseapp.com',
  projectId: 'humnabad-dev',
  storageBucket: 'humnabad-dev.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:web:abcdef123456',
};

try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  // Handle background messages
  messaging.onBackgroundMessage((payload) => {
    console.log('📬 Background message received:', payload);

    const notificationTitle = payload.notification?.title || 'Humnabad Community';
    const notificationOptions = {
      body: payload.notification?.body || 'New update available',
      icon: '/icons/icon-placeholder.svg',
      badge: '/icons/icon-placeholder.svg',
      tag: payload.data?.tag || 'humnabad-notification',
      data: payload.data || {},
      vibrate: [200, 100, 200],
      requireInteraction: false,
      actions: [
        { action: 'open', title: 'View' },
        { action: 'close', title: 'Close' }
      ]
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });

  console.log('✅ Firebase Messaging SW initialized');
} catch (error) {
  console.error('❌ Firebase Messaging SW initialization failed:', error);
}
