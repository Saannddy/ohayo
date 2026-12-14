import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function Modal({ open, title, onClose, children, footer }: Props) {
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.18, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
        >
          {/* Scrim */}
          <div className="absolute inset-0 bg-[rgb(var(--scrim)/0.28)] backdrop-blur-[3px]" onClick={onClose} />

          {/* Card */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full max-w-md p-5 rounded-2xl bg-card border border-border/80 shadow-pop"
            initial={{ scale: 0.96, opacity: 0, y: 6 }}
            animate={{ scale: 1, opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } }}
            exit={{ scale: 0.98, opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }}
          >
            <h3 className="text-[17px] font-semibold text-text-primary mb-3">{title}</h3>
            <div className="text-sm text-text-secondary">{children}</div>
            {footer && <div className="mt-5 flex justify-end gap-2">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
