"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import styles from "./modal.module.css";

type ModalProps = {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  size?: "small" | "medium" | "large";
  children: ReactNode;
};

export function Modal({ open, title, description, onClose, size = "medium", children }: ModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const closeHandler = useRef(onClose);

  useEffect(() => {
    closeHandler.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => dialogRef.current?.focus());

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeHandler.current();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus.current?.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.section
            ref={dialogRef}
            className={`${styles.dialog} ${styles[size]}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby={description ? "dialog-description" : undefined}
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
                'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
              );
              if (!focusable?.length) return;
              const first = focusable.item(0);
              const last = focusable.item(focusable.length - 1);
              if (!first || !last) return;
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <header className={styles.header}>
              <div>
                <h2 className={styles.title} id="dialog-title">{title}</h2>
                {description && <p className={styles.description} id="dialog-description">{description}</p>}
              </div>
              <button className={styles.closeButton} type="button" onClick={onClose} aria-label="Close dialog">
                <span aria-hidden="true">×</span>
              </button>
            </header>
            {children}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type ConfirmModalProps = {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  destructive?: boolean;
};

export function ConfirmModal({
  open,
  title,
  description,
  confirmText = "Confirm",
  onClose,
  onConfirm,
  destructive = false,
}: ConfirmModalProps) {
  const [working, setWorking] = useState(false);

  async function confirm() {
    setWorking(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      // The mutation surfaces its own error message and keeps the confirmation open.
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal open={open} title={title} description={description} onClose={onClose} size="small">
      <div className={styles.footer}>
        <button className={styles.secondaryButton} type="button" onClick={onClose} disabled={working}>Cancel</button>
        <button
          className={destructive ? styles.dangerButton : styles.primaryButton}
          type="button"
          onClick={() => void confirm()}
          disabled={working}
        >
          {working ? "Please wait…" : confirmText}
        </button>
      </div>
    </Modal>
  );
}
