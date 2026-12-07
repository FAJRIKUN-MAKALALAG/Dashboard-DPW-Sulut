import { useState, useEffect, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

function clearInstallQueryParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('install')) {
      url.searchParams.delete('install');
      const next = `${url.pathname}${url.search ? url.search : ''}${url.hash}`;
      window.history.replaceState({}, '', next);
    }
  } catch {
    /* abaikan */
  }
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isQrInstallMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return new URLSearchParams(window.location.search).get('install') === '1';
    } catch {
      return false;
    }
  });
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return new URLSearchParams(window.location.search).get('install') === '1';
    } catch {
      return false;
    }
  });

  // Platform & In-App Browser detection
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIos = /iphone|ipad|ipod/i.test(userAgent);
  const isAndroid = /android/i.test(userAgent);
  const isMobile = isIos || isAndroid;
  const isInAppBrowser = /MicroMessenger|FBAN|FBAV|Instagram|Line|WhatsApp|BytedanceWebview|musical_ly|TikTok|\bwv\b/i.test(
    userAgent
  );

  useEffect(() => {
    // Cek apakah sudah berjalan dalam mode standalone (PWA terinstall)
    const checkIsInstalled = () => {
      const isStandaloneMedia = window.matchMedia('(display-mode: standalone)').matches;
      const isIosStandalone = (window.navigator as any).standalone === true;
      const isDocumentReferrer = document.referrer.includes('android-app://');
      return isStandaloneMedia || isIosStandalone || isDocumentReferrer;
    };

    setIsInstalled(checkIsInstalled());

    const earlyPrompt = (window as any).__deferredPwaPrompt as BeforeInstallPromptEvent | null;
    if (earlyPrompt) {
      setDeferredPrompt(earlyPrompt);
      setIsInstallable(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      (window as any).__deferredPwaPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      (window as any).__deferredPwaPrompt = null;
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
      setIsInstallModalOpen(false);
      clearInstallQueryParam();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    if (!deferredPrompt) {
      return 'manual';
    }

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        (window as any).__deferredPwaPrompt = null;
        setIsInstalled(true);
        setIsInstallable(false);
        setDeferredPrompt(null);
        return 'accepted';
      }
      return 'dismissed';
    } catch (err) {
      console.warn('Install prompt error:', err);
      return 'manual';
    }
  }, [deferredPrompt]);

  return {
    isInstallable,
    isInstalled,
    isIos,
    isAndroid,
    isMobile,
    isInAppBrowser,
    isQrInstallMode,
    isInstallModalOpen,
    setIsInstallModalOpen,
    openInstallModal: () => setIsInstallModalOpen(true),
    closeInstallModal: () => {
      setIsInstallModalOpen(false);
      clearInstallQueryParam();
    },
    triggerInstall,
  };
}

