import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { m, AnimatePresence, sheetVariants } from '../../lib/motion';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: ReadonlyArray<string>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_KEY = 'reveal_pwa_install_dismissed';
const DISMISS_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function isSuppressed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number.parseInt(raw, 10);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

export const InstallPrompt: React.FC = () => {
  const { t } = useTranslation();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(err) {
      console.error('SW registration error', err);
    },
  });

  useEffect(() => {
    if (isSuppressed()) return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferred) return;
    try {
      await deferred.prompt();
      await deferred.userChoice;
    } catch (err) {
      console.error('Install prompt error', err);
    } finally {
      setVisible(false);
      setDeferred(null);
    }
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, Date.now().toString());
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  const handleReload = () => {
    updateServiceWorker(true);
  };

  return (
    <div className="fixed right-4 z-[60] flex flex-col items-end gap-2"
         style={{ bottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}>
      <AnimatePresence>
      {needRefresh && (
        <m.div
          variants={sheetVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="bg-stone-900/95 backdrop-blur-xl border border-rose-500/40 rounded-full shadow-2xl flex items-center gap-2 pl-3 pr-1.5 py-1.5"
        >
          <span className="text-stone-300 text-[10px] font-black uppercase tracking-widest">
            {t('pwa.updateAvailable')}
          </span>
          <button
            onClick={handleReload}
            className="bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-black uppercase tracking-widest rounded-full px-3 py-1.5 inline-flex items-center gap-1 transition-colors"
          >
            <RefreshCw size={12} strokeWidth={3} />
            {t('pwa.reload')}
          </button>
          <button
            onClick={() => setNeedRefresh(false)}
            aria-label={t('pwa.installDismiss')}
            className="text-stone-500 hover:text-stone-300 p-1.5 rounded-full transition-colors"
          >
            <X size={14} strokeWidth={3} />
          </button>
        </m.div>
      )}
      </AnimatePresence>
      <AnimatePresence>
      {visible && (
        <m.div
          variants={sheetVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="bg-stone-900/95 backdrop-blur-xl border border-white/10 rounded-full shadow-2xl flex items-center gap-1 pl-1.5 pr-1.5 py-1.5"
        >
          <button
            onClick={handleInstall}
            className="bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-black uppercase tracking-widest rounded-full px-3 py-1.5 inline-flex items-center gap-1 transition-colors"
          >
            <Download size={12} strokeWidth={3} />
            {t('pwa.install')}
          </button>
          <button
            onClick={handleDismiss}
            className="text-stone-400 hover:text-stone-200 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 transition-colors"
          >
            {t('pwa.installDismiss')}
          </button>
        </m.div>
      )}
      </AnimatePresence>
    </div>
  );
};
