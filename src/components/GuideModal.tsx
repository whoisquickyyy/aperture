import { useEffect, useId, useRef } from "react";
import { getCopy } from "../lib/i18n";
import type { AppLanguage } from "../types/display";

interface GuideModalProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

export function GuideModal({ isOpen, language, onClose }: GuideModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const t = getCopy(language);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="w-full max-w-xl border border-[#262626] bg-[#0E0E0E] text-[#EAEAEA] shadow-2xl"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3">
          <h1 id={titleId} className="text-xs font-bold tracking-[0.18em] uppercase">
            {t.guideTitle}
          </h1>
          <button
            type="button"
            onClick={handleClose}
            className="brutal-btn border border-[#262626] px-2 py-0.5 text-[10px] text-[#666666] hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          >
            [ ESC ]
          </button>
        </div>

        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {t.guideSections.map((sec) => (
            <div
              key={sec.head}
              className="border border-[#262626] bg-[#050505] p-3 space-y-1.5"
            >
              <div className="text-[11px] font-bold tracking-widest text-[#EAEAEA] uppercase">
                {sec.head}
              </div>
              <p className="text-[11px] leading-relaxed text-[#999999]">
                {sec.body}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-[#262626] pt-3">
          <button
            type="button"
            autoFocus
            onClick={handleClose}
            className="brutal-btn border border-[#EAEAEA] bg-[#EAEAEA] px-4 py-1.5 text-[10px] font-bold tracking-widest text-[#050505] uppercase hover:bg-[#050505] hover:text-[#EAEAEA] cursor-pointer"
          >
            {t.doneBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}
