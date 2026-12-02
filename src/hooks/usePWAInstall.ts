import { useEffect, useState } from 'react';
import { syncDeviceInstallAndUsage } from '../utils/installStats';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const PWA_INSTALLED_FLAG_KEY = 'sithirai_pwa_installed_v1';

function readPersistedInstalledFlag(): boolean {
  try {
    return localStorage.getItem(PWA_INSTALLED_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

function writePersistedInstalledFlag(installed: boolean): void {
  try {
    if (installed) {
      localStorage.setItem(PWA_INSTALLED_FLAG_KEY, '1');
    } else {
      localStorage.removeItem(PWA_INSTALLED_FLAG_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    return isStandalone || readPersistedInstalledFlag();
  });
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const checkInstalled = async () => {
      const isStandalone =
        standaloneQuery.matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;

      let relatedInstalled = false;
      const navWithRelated = window.navigator as Navigator & {
        getInstalledRelatedApps?: () => Promise<unknown[]>;
      };
      if (typeof navWithRelated.getInstalledRelatedApps === 'function') {
        try {
          const apps = await navWithRelated.getInstalledRelatedApps();
          relatedInstalled = Array.isArray(apps) && apps.length > 0;
        } catch {
          relatedInstalled = false;
        }
      }

      if (isStandalone || relatedInstalled) {
        writePersistedInstalledFlag(true);
        setIsInstalled(true);
      }
    };

    void checkInstalled();

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // Browser fires beforeinstallprompt only when the PWA is not currently installed
      writePersistedInstalledFlag(false);
      setIsInstalled(false);
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      writePersistedInstalledFlag(true);
      setIsInstalled(true);
      setDeferredPrompt(null);
      void syncDeviceInstallAndUsage(true);
    };

    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        writePersistedInstalledFlag(true);
        setIsInstalled(true);
        void syncDeviceInstallAndUsage(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneQuery.addEventListener('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneQuery.removeEventListener('change', handleDisplayModeChange);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      writePersistedInstalledFlag(true);
      setIsInstalled(true);
      setDeferredPrompt(null);
      void syncDeviceInstallAndUsage(true);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

