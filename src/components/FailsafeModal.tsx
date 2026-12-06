import { useEffect, useId, useRef, useState } from "react";
import { getCopy } from "../lib/i18n";
import type { AppLanguage } from "../types/display";

interface FailsafeModalProps {
  isOpen: boolean;
  presetName: string;
  language: AppLanguage;
  onConfirm: () => void;
  onRollback: () => void;
}

const FAILSAFE_SECONDS = 10;

export function FailsafeModal({
  isOpen,
  presetName,
  language,
  onConfirm,
  onRollback,
}: FailsafeModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const t = getCopy(language);
  const [secondsLeft, setSecondsLeft] = useState(FAILSAFE_SECONDS);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      setSecondsLeft(FAILSAFE_SECONDS);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.returnValue = "";
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          onRollback();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen, onRollback]);

  const progressPct = (secondsLeft / FAILSAFE_SECONDS) * 100;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "none" } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        onRollback();
      }}
      className="w-full max-w-md border border-[#991B1B] bg-[#0E0E0E] text-[#EAEAEA] shadow-2xl"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#991B1B] animate-pulse" />
            <h1 id={titleId} className="text-xs font-bold tracking-[0.18em] uppercase">
              {t.failsafeTitle}
            </h1>
          </div>
          <span className="text-xs font-bold text-[#991B1B]">
            {String(secondsLeft).padStart(2, "0")}S
          </span>
        </div>

        <p className="text-xs text-[#EAEAEA] leading-relaxed uppercase">
          {t.injectedProfile}: <span className="font-bold">{presetName}</span>
        </p>
        <p className="text-[11px] text-[#666666] leading-relaxed uppercase">
          {t.failsafeDesc(secondsLeft)}
        </p>

        <div className="w-full h-2 border border-[#262626] bg-[#050505] overflow-hidden">
          <div
            className="h-full bg-[#991B1B] transition-all duration-1000 linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            autoFocus
            onClick={onRollback}
            className="brutal-btn border border-[#262626] bg-[#050505] px-3 py-1.5 text-[10px] font-bold tracking-widest text-[#EAEAEA] uppercase hover:border-[#991B1B] hover:bg-[#991B1B] cursor-pointer"
          >
            {t.rollbackBtn}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="brutal-btn border border-[#EAEAEA] bg-[#EAEAEA] px-4 py-1.5 text-[10px] font-bold tracking-widest text-[#050505] uppercase hover:bg-[#050505] hover:text-[#EAEAEA] cursor-pointer"
          >
            {t.confirmBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}
