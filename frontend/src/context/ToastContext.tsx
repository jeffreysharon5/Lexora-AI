import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Info, 
  X 
} from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration: number;
}

interface ToastContextValue {
  showToast: (toast: { type: ToastType; title: string; description?: string; duration?: number }) => void;
  showSuccess: (title: string, description?: string, duration?: number) => void;
  showError: (title: string, description?: string, duration?: number) => void;
  showWarning: (title: string, description?: string, duration?: number) => void;
  showInfo: (title: string, description?: string, duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timeoutsRef.current.has(id)) {
      clearTimeout(timeoutsRef.current.get(id)!);
      timeoutsRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    ({
      type,
      title,
      description,
      duration,
    }: {
      type: ToastType;
      title: string;
      description?: string;
      duration?: number;
    }) => {
      setToasts((prev) => {
        // Prevent duplicate toast if identical message is already visible
        const isDuplicate = prev.some(
          (t) => t.type === type && t.title === title && t.description === description
        );
        if (isDuplicate) {
          return prev;
        }

        const id = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        // Errors stay longer (7000ms), warning 5000ms, success/info 4000ms
        const finalDuration =
          duration ?? (type === 'error' ? 7000 : type === 'warning' ? 5000 : 4000);

        const newToast: ToastItem = {
          id,
          type,
          title,
          description,
          duration: finalDuration,
        };

        const timeout = setTimeout(() => {
          removeToast(id);
        }, finalDuration);
        timeoutsRef.current.set(id, timeout);

        return [...prev, newToast];
      });
    },
    [removeToast]
  );

  const showSuccess = useCallback(
    (title: string, description?: string, duration?: number) => {
      showToast({ type: 'success', title, description, duration });
    },
    [showToast]
  );

  const showError = useCallback(
    (title: string, description?: string, duration?: number) => {
      showToast({ type: 'error', title, description, duration });
    },
    [showToast]
  );

  const showWarning = useCallback(
    (title: string, description?: string, duration?: number) => {
      showToast({ type: 'warning', title, description, duration });
    },
    [showToast]
  );

  const showInfo = useCallback(
    (title: string, description?: string, duration?: number) => {
      showToast({ type: 'info', title, description, duration });
    },
    [showToast]
  );

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          border: 'border-emerald-200',
          bg: 'bg-white',
          iconBg: 'bg-emerald-50 text-emerald-600',
          titleColor: 'text-emerald-950',
          descColor: 'text-emerald-700',
          icon: <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />,
        };
      case 'error':
        return {
          border: 'border-rose-200',
          bg: 'bg-white',
          iconBg: 'bg-rose-50 text-rose-600',
          titleColor: 'text-rose-950',
          descColor: 'text-rose-700',
          icon: <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />,
        };
      case 'warning':
        return {
          border: 'border-amber-200',
          bg: 'bg-white',
          iconBg: 'bg-amber-50 text-amber-600',
          titleColor: 'text-amber-950',
          descColor: 'text-amber-700',
          icon: <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600" />,
        };
      case 'info':
      default:
        return {
          border: 'border-indigo-200',
          bg: 'bg-white',
          iconBg: 'bg-indigo-50 text-indigo-600',
          titleColor: 'text-slate-900',
          descColor: 'text-slate-600',
          icon: <Info className="w-5 h-5 flex-shrink-0 text-indigo-600" />,
        };
    }
  };

  return (
    <ToastContext.Provider
      value={{ showToast, showSuccess, showError, showWarning, showInfo, removeToast }}
    >
      {children}

      {/* Fixed top-right Toast container */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => {
          const styles = getToastStyles(toast.type);
          return (
            <div
              key={toast.id}
              role="alert"
              className={`pointer-events-auto rounded-xl border ${styles.border} ${styles.bg} p-4 shadow-lg backdrop-blur-xs flex items-start gap-3 transition-all duration-300 animate-in fade-in slide-in-from-top-2`}
            >
              <div className={`p-1.5 rounded-lg ${styles.iconBg}`}>
                {styles.icon}
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <h4 className={`text-sm font-bold ${styles.titleColor}`}>
                  {toast.title}
                </h4>
                {toast.description && (
                  <p className={`text-xs mt-0.5 leading-relaxed ${styles.descColor}`}>
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-slate-700 transition p-1 rounded-md hover:bg-slate-100 flex-shrink-0"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
