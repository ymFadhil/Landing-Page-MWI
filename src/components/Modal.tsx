"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Native dialog: focus is trapped, Escape closes, focus returns to the opener. */
export function Modal({ label, className = "", onClose, children }: { label: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    d.showModal();
    document.documentElement.classList.add("no-scroll");
    return () => {
      document.documentElement.classList.remove("no-scroll");
      d.close();
      opener?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} className={`modal ${className}`} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <button className="close" onClick={onClose}><span className="sr">Close</span><svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
      {children}
    </dialog>
  );
}
