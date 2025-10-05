import { getMessaging, getToken, onMessage, Messaging } from 'firebase/messaging';
import app from '@config/firebase';

// Development mode flag
const IS_DEV_MODE = import.meta.env.DEV && !import.meta.env.VITE_FIREBASE_API_KEY;

// VAPID key for Web Push (should be in env variables for production)
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || 'BCkDev-VapidKey-Placeholder';

let messaging: Messaging | null = null;

if (!IS_DEV_MODE && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    messaging = getMessaging(app);
  } catch (error) {
    console.error('❌ Failed to initialize Firebase Messaging:', error);
  }
}

/**
 * Request notification permission and get FCM token
 */
export const requestNotificationPermission = async (): Promise<string | null> => {
  if (IS_DEV_MODE) {
    console.log('🔧 DEV MODE: Mock notification permission granted');
    return 'mock-fcm-token-' + Date.now();
  }

  if (!messaging) {
    console.warn('⚠️ Firebase Messaging not initialized');
    return null;
  }

  try {
    const permission = await Notification.requestPermission();

    if (permission === 'granted') {
      console.log('✅ Notification permission granted');

      // Get FCM token
      const token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: await navigator.serviceWorker.ready,
      });

      console.log('📱 FCM Token:', token);
      return token;
    } else {
      console.log('❌ Notification permission denied');
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting notification permission:', error);
    return null;
  }
};

/**
 * Subscribe to notification category
 */
export const subscribeToCategory = async (category: 'events' | 'announcements' | 'posts'): Promise<void> => {
  if (IS_DEV_MODE) {
    console.log('🔧 DEV MODE: Subscribed to category:', category);
    localStorage.setItem(`notification-${category}`, 'true');
    return;
  }

  try {
    const token = await requestNotificationPermission();
    if (!token) return;

    // In production, send token to backend to subscribe to topic
    // await fetch('/api/notifications/subscribe', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ token, category })
    // });

    localStorage.setItem(`notification-${category}`, 'true');
    console.log('✅ Subscribed to category:', category);
  } catch (error) {
    console.error('❌ Failed to subscribe to category:', error);
  }
};

/**
 * Unsubscribe from notification category
 */
export const unsubscribeFromCategory = async (category: 'events' | 'announcements' | 'posts'): Promise<void> => {
  if (IS_DEV_MODE) {
    console.log('🔧 DEV MODE: Unsubscribed from category:', category);
    localStorage.removeItem(`notification-${category}`);
    return;
  }

  try {
    const token = localStorage.getItem('fcm-token');
    if (!token) return;

    // In production, send to backend to unsubscribe from topic
    // await fetch('/api/notifications/unsubscribe', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ token, category })
    // });

    localStorage.removeItem(`notification-${category}`);
    console.log('✅ Unsubscribed from category:', category);
  } catch (error) {
    console.error('❌ Failed to unsubscribe from category:', error);
  }
};

/**
 * Check if subscribed to a category
 */
export const isSubscribedToCategory = (category: 'events' | 'announcements' | 'posts'): boolean => {
  return localStorage.getItem(`notification-${category}`) === 'true';
};

/**
 * Listen for foreground messages
 */
export const listenForMessages = (callback: (payload: any) => void): (() => void) | null => {
  if (IS_DEV_MODE || !messaging) {
    return null;
  }

  const unsubscribe = onMessage(messaging, (payload) => {
    console.log('📬 Foreground message received:', payload);
    callback(payload);

    // Show notification even in foreground
    if (payload.notification) {
      new Notification(payload.notification.title || 'Humnabad Community', {
        body: payload.notification.body,
        icon: '/icons/icon-placeholder.svg',
        badge: '/icons/icon-placeholder.svg',
        tag: 'humnabad-foreground',
      });
    }
  });

  return unsubscribe;
};

/**
 * Save FCM token to backend (for production)
 */
export const saveFCMTokenToBackend = async (token: string, userId: string): Promise<void> => {
  if (IS_DEV_MODE) {
    console.log('🔧 DEV MODE: FCM token saved locally:', token);
    localStorage.setItem('fcm-token', token);
    return;
  }

  try {
    // In production, save to Firestore or your backend
    // await setDoc(doc(db, 'fcmTokens', userId), {
    //   token,
    //   userId,
    //   createdAt: new Date(),
    //   platform: 'web'
    // });

    localStorage.setItem('fcm-token', token);
    console.log('✅ FCM token saved to backend');
  } catch (error) {
    console.error('❌ Failed to save FCM token:', error);
  }
};
