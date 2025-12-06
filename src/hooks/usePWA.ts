import { useState, useEffect } from 'react';
// @ts-ignore - virtual module from vite-plugin-pwa
import { useRegisterSW } from 'virtual:pwa-register/react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAState {
  isOnline: boolean;
  isInstalled: boolean;
  isInstallable: boolean;
  isUpdateAvailable: boolean;
  isSyncing: boolean;
}

interface PWAActions {
  install: () => void;
  updateServiceWorker: () => void;
  registerPeriodicSync: () => Promise<void>;
  requestNotificationPermission: () => Promise<NotificationPermission>;
}

export const usePWA = (): [PWAState, PWAActions] => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isSyncing] = useState(false);

  // Service Worker registration with auto-update
  const {
    needRefresh: [isUpdateAvailable],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(registration: ServiceWorkerRegistration | undefined) {
      // Register periodic background sync (every 12 hours)
      if (registration && 'periodicSync' in registration) {
        registerPeriodicSyncInternal(registration);
      }
    },
    onRegisterError(error: Error) {
      console.error('❌ SW registration error:', error);
    },
  });

  // Detect online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Detect install state
  useEffect(() => {
    // Check if app is installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Listen for app installed
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Install app
  const install = async () => {
    if (!deferredPrompt) {
      console.warn('⚠️ Install prompt not available');
      return;
    }

    deferredPrompt.prompt();
    await deferredPrompt.userChoice;

    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  // Register periodic sync
  const registerPeriodicSync = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registerPeriodicSyncInternal(registration);
    } catch (error) {
      console.error('❌ Periodic sync registration failed:', error);
    }
  };

  const registerPeriodicSyncInternal = async (registration: ServiceWorkerRegistration) => {
    try {
      if ('periodicSync' in registration) {
        // @ts-ignore - periodicSync is experimental
        await registration.periodicSync.register('sync-new-content', {
          minInterval: 12 * 60 * 60 * 1000, // 12 hours
        });
      }
    } catch (error) {
      console.error('❌ Periodic sync registration failed:', error);
    }
  };

  // Request notification permission
  const requestNotificationPermission = async (): Promise<NotificationPermission> => {
    if (!('Notification' in window)) {
      console.warn('⚠️ Notifications not supported');
      return 'denied';
    }

    const permission = await Notification.requestPermission();
    return permission;
  };

  const state: PWAState = {
    isOnline,
    isInstalled,
    isInstallable,
    isUpdateAvailable,
    isSyncing,
  };

  const actions: PWAActions = {
    install,
    updateServiceWorker: () => updateServiceWorker(true),
    registerPeriodicSync,
    requestNotificationPermission,
  };

  return [state, actions];
};
