import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';

interface VersionManifest {
  version: string;
  buildId: string;
  builtAt?: string;
}

const CHECK_INTERVAL_MS = 120_000;
const VISIBILITY_COOLDOWN_MS = 15_000;
const RELOAD_GUARD_KEY = 'nasdem_auto_reload_guard';

function isUserBusyEditing(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.querySelector('[role="dialog"]')) return true;
  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;
  const tag = active.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable;
}

function canAutoReloadForBuild(targetBuildId: string): boolean {
  try {
    const raw = sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.buildId === targetBuildId && Date.now() - Number(parsed.at || 0) < 60_000) {
        return false;
      }
    }
  } catch {
    /* ignore */
  }
  return true;
}

function markReloadForBuild(targetBuildId: string) {
  try {
    sessionStorage.setItem(
      RELOAD_GUARD_KEY,
      JSON.stringify({ buildId: targetBuildId, at: Date.now() })
    );
  } catch {
    /* ignore */
  }
}

export function useAutoAppUpdate(onStatusNotice?: (msg: string) => void) {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [latestBuildId, setLatestBuildId] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isReloading, setIsReloading] = useState(false);

  const lastCheckAtRef = useRef<number>(0);
  const reloadingRef = useRef<boolean>(false);

  const performReload = useCallback(async (targetBuildId?: string | null) => {
    if (reloadingRef.current || typeof window === 'undefined') return;
    reloadingRef.current = true;
    setIsReloading(true);

    if (targetBuildId) {
      markReloadForBuild(targetBuildId);
    }

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration('/sw.js');
        await reg?.update().catch(() => undefined);
      }
    } catch {
      /* ignore */
    }

    window.setTimeout(() => {
      window.location.reload();
    }, 900);
  }, []);

  const checkForUpdate = useCallback(
    async (manual = false) => {
      if (typeof window === 'undefined' || reloadingRef.current) return;
      const now = Date.now();
      if (!manual && now - lastCheckAtRef.current < VISIBILITY_COOLDOWN_MS) {
        return;
      }
      lastCheckAtRef.current = now;
      if (manual) setIsChecking(true);

      try {
        const res = await fetch(`/version.json?t=${now}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<VersionManifest>;
        const remoteBuildId = typeof data?.buildId === 'string' ? data.buildId.trim() : '';
        const remoteVersion = typeof data?.version === 'string' ? data.version.trim() : '';

        if (!remoteBuildId || !remoteVersion) return;

        if (remoteBuildId !== APP_CONFIG.buildId) {
          setLatestVersion(remoteVersion);
          setLatestBuildId(remoteBuildId);
          setUpdateAvailable(true);

          if (manual || (!isUserBusyEditing() && canAutoReloadForBuild(remoteBuildId))) {
            await performReload(remoteBuildId);
          }
        } else if (manual) {
          onStatusNotice?.(`Aplikasi sudah berada pada versi terbaru (v${APP_CONFIG.version}).`);
        }
      } catch {
        if (manual) {
          onStatusNotice?.('Gagal memeriksa pembaruan. Periksa koneksi internet Anda.');
        }
      } finally {
        if (manual) setIsChecking(false);
      }
    },
    [onStatusNotice, performReload]
  );

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      checkForUpdate(false);
    }, 2500);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate(false);
      }
    };

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkForUpdate(false);
      }
    }, CHECK_INTERVAL_MS);

    let swListening = false;
    const handleSwControllerChange = () => {
      checkForUpdate(false);
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleSwControllerChange);
      swListening = true;
    }

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      if (swListening && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleSwControllerChange);
      }
    };
  }, [checkForUpdate]);

  return {
    currentVersion: APP_CONFIG.version,
    currentBuildId: APP_CONFIG.buildId,
    updateAvailable,
    latestVersion,
    isChecking,
    isReloading,
    checkForUpdate,
    reloadNow: () => performReload(latestBuildId),
  };
}
