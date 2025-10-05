import { useState, useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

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
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Service Worker registration with auto-update
  const {
    needRefresh: [isUpdateAvailable, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(registration) {
      console.log('✅ SW Registered:', registration);

      // Register periodic background sync (every 12 hours)
      if (registration && 'periodicSync' in registration) {
        registerPeriodicSyncInternal(registration);
      }
    },
    onRegisterError(error) {
      console.error('❌ SW registration error:', error);
    },
  });

  // Detect online/offline status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      console.log('🌐 App is online');
    };

    const handleOffline = () => {
      setIsOnline(false);
      console.log('📴 App is offline');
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
      setDeferredPrompt(e);
      setIsInstallable(true);
      console.log('📲 App is installable');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Listen for app installed
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
      console.log('✅ App installed');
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
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('✅ User accepted install');
    } else {
      console.log('❌ User dismissed install');
    }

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
        console.log('✅ Periodic sync registered');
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
    console.log('🔔 Notification permission:', permission);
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
