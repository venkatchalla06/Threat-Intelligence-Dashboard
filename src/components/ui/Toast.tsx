"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  exiting?: boolean;
}

interface ToastContextValue {
  toast: (opts: { type: ToastType; title: string; message?: string }) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

const CONFIG: Record<ToastType, { icon: any; styles: string; iconStyle: string }> = {
  success: { icon: CheckCircle2, styles: "border-emerald-200 bg-emerald-50",   iconStyle: "text-emerald-500" },
  error:   { icon: XCircle,      styles: "border-red-200 bg-red-50",           iconStyle: "text-red-500" },
  warning: { icon: AlertTriangle, styles: "border-amber-200 bg-amber-50",      iconStyle: "text-amber-500" },
  info:    { icon: Info,          styles: "border-blue-200 bg-blue-50",         iconStyle: "text-blue-500" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 220);
  }, []);

  const toast = useCallback(({ type, title, message }: { type: ToastType; title: string; message?: string }) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none" aria-live="polite">
        {toasts.map(t => {
          const { icon: Icon, styles, iconStyle } = CONFIG[t.type];
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg min-w-[280px] max-w-sm ${styles} ${t.exiting ? "toast-exit" : "toast-enter"}`}
            >
              <Icon size={17} className={`flex-shrink-0 mt-0.5 ${iconStyle}`} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-slate-800">{t.title}</div>
                {t.message && <div className="text-xs mt-0.5 text-slate-600">{t.message}</div>}
              </div>
              <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-600 flex-shrink-0 transition-colors">
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
