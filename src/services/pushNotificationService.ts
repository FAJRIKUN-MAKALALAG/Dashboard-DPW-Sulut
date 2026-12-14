import { API_BASE_URL } from '../config/api';
import { apiFetch, getToken } from './http';

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer as ArrayBuffer;
}

function arrayBufferToBase64Url(buf: ArrayBuffer | null | undefined): string {
  if (!buf) return '';
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function isPushSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const isLocal =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const isSecure = window.location.protocol === 'https:' || isLocal;
  return (
    isSecure &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIosNonStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true;
  return !isStandalone;
}

export function getPushPermissionState(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

async function getReadyServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    let reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
    } else {
      await reg.update().catch(() => {});
    }
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function isDeviceSubscribedToPush(): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== 'granted') return false;
  const reg = await getReadyServiceWorkerRegistration();
  if (!reg) return false;
  try {
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub);
  } catch {
    return false;
  }
}

export async function fetchServerVapidKey(): Promise<{
  configured: boolean;
  publicKey?: string | null;
}> {
  return apiFetch<{ configured: boolean; publicKey?: string | null }>(
    '/push/vapid-public-key'
  );
}

async function sendSubscriptionToServer(sub: PushSubscription): Promise<void> {
  const json = sub.toJSON();
  await apiFetch('/push/subscribe', {
    method: 'POST',
    body: {
      subscription: {
        endpoint: json.endpoint,
        keys: json.keys,
      },
    },
  });
}

/**
 * Sinkronkan langganan push perangkat ini ke akun yang baru login
 * jika sebelumnya izin notifikasi sudah pernah diberikan oleh pengguna.
 */
export async function syncExistingPushSubscription(): Promise<void> {
  if (!getToken() || !isPushSupported() || Notification.permission !== 'granted') {
    return;
  }
  try {
    const reg = await getReadyServiceWorkerRegistration();
    if (!reg) return;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const cfg = await fetchServerVapidKey();
      if (!cfg.configured || !cfg.publicKey) return;
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
      });
    }
    await sendSubscriptionToServer(sub);
  } catch {
    /* abaikan diam-diam agar tidak mengganggu login normal */
  }
}

export async function enablePushNotifications(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (isIosNonStandalone()) {
    return {
      ok: false,
      message:
        'Di iPhone/iPad, instal webapp ini ke Home Screen terlebih dahulu (Bagikan -> Tambah ke Layar Utama), lalu buka dari ikon Home Screen untuk mengaktifkan notifikasi.',
    };
  }
  if (!isPushSupported()) {
    return {
      ok: false,
      message:
        'Browser ini belum mendukung notifikasi Web Push atau halaman tidak berjalan di HTTPS.',
    };
  }

  let cfg: { configured: boolean; publicKey?: string | null };
  try {
    cfg = await fetchServerVapidKey();
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Gagal memeriksa konfigurasi notifikasi di server.',
    };
  }

  if (!cfg.configured || !cfg.publicKey) {
    return {
      ok: false,
      message:
        'Notifikasi push belum aktif di server (VAPID key di .env backend belum ditambahkan).',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      message:
        permission === 'denied'
          ? 'Izin notifikasi diblokir browser. Aktifkan izin notifikasi di pengaturan situs browser Anda.'
          : 'Izin notifikasi belum disetujui.',
    };
  }

  const reg = await getReadyServiceWorkerRegistration();
  if (!reg) {
    return {
      ok: false,
      message: 'Service Worker PWA belum siap. Silakan muat ulang halaman lalu coba lagi.',
    };
  }

  try {
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      const currentKey = arrayBufferToBase64Url(sub.options?.applicationServerKey);
      const expectedKey = cfg.publicKey.replace(/=+$/, '');
      if (!currentKey || currentKey !== expectedKey) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
      });
    }
    await sendSubscriptionToServer(sub);
    return {
      ok: true,
      message: 'Notifikasi chat PWA aktif! Anda akan menerima pemberitahuan pesan masuk meskipun web sedang ditutup.',
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Gagal mendaftarkan perangkat untuk notifikasi push.',
    };
  }
}

export async function sendTestPushNotification(delaySeconds = 5): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    await apiFetch('/push/test', {
      method: 'POST',
      body: { delaySeconds },
    });
    return {
      ok: true,
      message: `Notifikasi tes dijadwalkan ${delaySeconds} detik lagi. Tutup atau minimize webapp sekarang untuk menguji apakah notifikasi masuk di perangkat ini.`,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Gagal menjadwalkan notifikasi tes.',
    };
  }
}

export async function disablePushNotifications(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isPushSupported()) {
    return { ok: true, message: 'Notifikasi dinonaktifkan.' };
  }
  try {
    const reg = await getReadyServiceWorkerRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub) {
      if (getToken()) {
        await apiFetch('/push/unsubscribe', {
          method: 'POST',
          body: { endpoint: sub.endpoint },
        }).catch(() => {});
      }
      await sub.unsubscribe().catch(() => {});
    }
    return {
      ok: true,
      message: 'Notifikasi chat PWA pada perangkat ini telah dinonaktifkan.',
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Gagal menonaktifkan notifikasi push.',
    };
  }
}

/**
 * Wajib dipanggil SEBELUM clearToken() saat logout agar perangkat ini
 * tidak terus menerima notifikasi akun sebelumnya jika berganti akun.
 */
export async function unsubscribePushOnLogout(): Promise<void> {
  if (!isPushSupported()) return;
  const token = getToken();
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (!sub) return;

    if (token) {
      const cleanBase = API_BASE_URL.replace(/\/$/, '');
      await fetch(`${cleanBase}/push/unsubscribe`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
    }
    await sub.unsubscribe().catch(() => {});
  } catch {
    /* abaikan agar proses logout tetap berjalan lancar */
  }
}
