'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ErrorToastProps {
  message: string | null;
  onDismiss: () => void;
  autoDismissMs?: number;
}

export function ErrorToast({ message, onDismiss, autoDismissMs = 5000 }: ErrorToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, autoDismissMs);
    return () => clearTimeout(timer);
  }, [message, onDismiss, autoDismissMs]);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-6 right-6 px-4 py-3 rounded-xl bg-jarvis-error/10 border border-jarvis-error/30 backdrop-blur-sm flex items-center gap-3 z-50"
        >
          <span className="text-sm text-jarvis-error">{message}</span>
          <button onClick={onDismiss} className="text-jarvis-error/60 hover:text-jarvis-error text-xs font-medium">
            Dismiss
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
