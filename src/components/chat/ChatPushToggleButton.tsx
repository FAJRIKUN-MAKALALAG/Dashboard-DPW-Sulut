import React, { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, Loader2 } from 'lucide-react';
import { useDialog } from '../ui/AppDialogProvider';
import {
  disablePushNotifications,
  enablePushNotifications,
  isDeviceSubscribedToPush,
  isIosNonStandalone,
  isPushSupported,
  sendTestPushNotification,
} from '../../services/pushNotificationService';

export const ChatPushToggleButton: React.FC = () => {
  const { showAlert } = useDialog();
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [supported] = useState(() => isPushSupported() || isIosNonStandalone());

  useEffect(() => {
    let active = true;
    isDeviceSubscribedToPush().then((ok) => {
      if (active) setSubscribed(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!supported) return null;

  const handleToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (subscribed) {
        const res = await disablePushNotifications();
        setSubscribed(false);
        await showAlert({
          variant: 'info',
          title: 'Notifikasi Push Nonaktif',
          message: res.message,
        });
      } else {
        const res = await enablePushNotifications();
        setSubscribed(res.ok);
        await showAlert({
          variant: res.ok ? 'info' : 'warning',
          title: res.ok ? 'Notifikasi Chat Aktif' : 'Notifikasi Belum Aktif',
          message: res.message,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    if (testing || busy) return;
    setTesting(true);
    try {
      // Pastikan subscription tersinkron ke server sebelum kirim tes
      await enablePushNotifications();
      const res = await sendTestPushNotification(5);
      await showAlert({
        variant: res.ok ? 'info' : 'warning',
        title: res.ok ? 'Tes Notifikasi Dijadwalkan' : 'Tes Gagal',
        message: res.message,
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
          subscribed
            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/80 dark:hover:bg-emerald-950'
            : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title={
          subscribed
            ? 'Notifikasi PWA aktif (klik untuk mematikan)'
            : 'Aktifkan notifikasi PWA meski web sedang ditutup'
        }
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : subscribed ? (
          <Bell className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <BellOff className="w-3.5 h-3.5 text-slate-400" />
        )}
        <span className="hidden sm:inline">{subscribed ? 'Notif Aktif' : 'Aktifkan Notif'}</span>
      </button>

      {subscribed && (
        <button
          type="button"
          onClick={handleTest}
          disabled={testing || busy}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation"
          title="Kirim tes notifikasi 5 detik lagi (tutup webapp untuk uji)"
        >
          {testing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <BellRing className="w-3.5 h-3.5 text-[#1A3282] dark:text-amber-300" />
          )}
          <span className="hidden md:inline">Tes</span>
        </button>
      )}
    </div>
  );
};
