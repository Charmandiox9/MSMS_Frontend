"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import Button from "./Button";

export type ModalSize =
  "sm" | "md" | "lg" | "xl" | "2xl" | "4xl" | "6xl" | "full";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  closeLabel: string;
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
  unsavedChanges?: {
    title: string;
    description: string;
    continueEditing: string;
    discard: string;
  };
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
  "6xl": "max-w-6xl",
  full: "max-w-[95vw]",
};

export default function Modal({
  isOpen,
  onClose,
  title,
  eyebrow,
  description,
  headerActions,
  children,
  footer,
  size = "lg",
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  closeLabel,
  ariaLabel,
  className = "",
  contentClassName = "",
  unsavedChanges,
}: ModalProps) {
  const dialogId = useId();
  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;
  const discardTitleId = `${dialogId}-discard-title`;
  const discardDescriptionId = `${dialogId}-discard-description`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const requestClose = useCallback(() => {
    if (unsavedChanges && hasUnsavedChanges) {
      setConfirmingDiscard(true);
      return;
    }
    onClose();
  }, [hasUnsavedChanges, onClose, unsavedChanges]);
  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    const focusable = () => {
      const confirmation = dialog?.querySelector<HTMLElement>(
        '[role="alertdialog"]',
      );
      const focusRoot = confirmingDiscard ? confirmation : dialog;
      return Array.from(
        focusRoot?.querySelectorAll<HTMLElement>(
          "button, a[href], input, select, textarea, [tabindex]",
        ) ?? [],
      ).filter(
        (element) =>
          !element.matches(":disabled") &&
          element.tabIndex >= 0 &&
          !element.closest("[hidden], [inert]"),
      );
    };
    const initialFocus = confirmingDiscard
      ? dialog?.querySelector<HTMLElement>("[autofocus]")
      : null;
    (initialFocus ?? focusable()[0] ?? dialog)?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = focusable();
      const first = elements[0];
      const last = elements.at(-1);
      if (!first) {
        event.preventDefault();
        dialog?.focus();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog?.addEventListener("keydown", trapFocus);
    return () => {
      dialog?.removeEventListener("keydown", trapFocus);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [isOpen, confirmingDiscard]);
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === "Escape") {
        if (confirmingDiscard) setConfirmingDiscard(false);
        else requestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, confirmingDiscard, requestClose, closeOnEscape]);

  if (!isOpen) {
    return null;
  }

  const hasHeader = Boolean(
    title || eyebrow || headerActions || showCloseButton,
  );

  return (
    <div
      data-lenis-prevent
      onClick={(event) => {
        if (
          !confirmingDiscard &&
          event.target === event.currentTarget &&
          closeOnBackdropClick
        ) {
          requestClose();
        }
      }}
      onChangeCapture={() => {
        if (unsavedChanges) setHasUnsavedChanges(true);
      }}
      onClickCapture={(event) => {
        if (!unsavedChanges || !(event.target instanceof Element)) return;
        const dismissButton = event.target.closest("[data-modal-dismiss]");
        if (dismissButton) {
          event.preventDefault();
          event.stopPropagation();
          requestClose();
          return;
        }
        if (event.target.closest("[data-modal-dirty]")) {
          setHasUnsavedChanges(true);
          return;
        }
        const form = event.target.closest("form");
        const button = event.target.closest("button");
        if (form && button && button.type !== "submit")
          setHasUnsavedChanges(true);
      }}
      className="fixed inset-0 z-modal flex items-center justify-center bg-overlay p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      ref={dialogRef}
      tabIndex={-1}
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div
        data-lenis-prevent
        className={`relative flex max-h-full w-full min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-2xl ${SIZE_CLASSES[size]} ${className}`}
      >
        {hasHeader && (
          <header className="flex shrink-0 items-start justify-between gap-2 border-b border-border p-4 sm:gap-4 md:p-6">
            <div className="min-w-0 flex-1">
              {eyebrow && (
                <p className="text-xs font-bold uppercase tracking-widest text-primary wrap-anywhere">
                  {eyebrow}
                </p>
              )}
              {title && (
                <h2
                  id={titleId}
                  className="mt-1 text-xl leading-tight font-black text-foreground wrap-anywhere md:text-2xl"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id={descriptionId}
                  className="mt-1 text-sm text-muted-foreground wrap-anywhere"
                >
                  {description}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {headerActions}
              {showCloseButton && (
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={requestClose}
                  aria-label={closeLabel}
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </div>
          </header>
        )}

        <div
          data-lenis-prevent
          className={`min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-6 ${contentClassName}`}
        >
          {children}
        </div>

        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-muted/20 p-4 md:p-5 shrink-0">
            {footer}
          </footer>
        )}
        {confirmingDiscard && unsavedChanges && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-[2px]"
            onClick={(event) => event.stopPropagation()}
          >
            <section
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={discardTitleId}
              aria-describedby={discardDescriptionId}
              className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xl"
            >
              <h3
                id={discardTitleId}
                className="text-lg font-bold text-foreground"
              >
                {unsavedChanges.title}
              </h3>
              <p
                id={discardDescriptionId}
                className="mt-2 text-sm leading-relaxed text-muted-foreground"
              >
                {unsavedChanges.description}
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={onClose}
                  className="text-danger"
                >
                  {unsavedChanges.discard}
                </Button>
                <Button
                  autoFocus
                  onClick={() => setConfirmingDiscard(false)}
                >
                  {unsavedChanges.continueEditing}
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
