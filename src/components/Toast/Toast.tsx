import React, { createContext, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { m, AnimatePresence, sheetVariants } from '../../lib/motion';

export type ToastTone = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  show: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
};

const toneClasses: Record<ToastTone, string> = {
  info: 'bg-stone-900/90 border-white/10 text-stone-100',
  success: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-100',
  error: 'bg-rose-500/15 border-rose-500/30 text-rose-100',
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {createPortal(
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
          <AnimatePresence>
            {toasts.map((t) => (
              <m.div
                key={t.id}
                role="status"
                variants={sheetVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className={cn(
                  'px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl text-xs font-semibold',
                  toneClasses[t.tone],
                )}
              >
                {t.message}
              </m.div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
};
