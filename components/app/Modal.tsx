"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Pop-up over the current page (intercepted route). A native <dialog> opened with showModal(),
 * so the page behind can't be tabbed to. Escape or tapping outside goes back.
 */
export function Modal({ children, label }: { children: React.ReactNode; label: string }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first button; put the cursor where the form wants it instead.
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        router.back();
      }}
      onClick={(e) => e.target === e.currentTarget && router.back()}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-transparent px-3 py-4 backdrop:bg-ink/45 sm:px-5 sm:py-8"
    >
      <div className="flex min-h-full items-start justify-center sm:items-center [&>*]:[animation:pop-in_340ms_var(--ease-out-soft)_both]" onClick={(e) => e.target === e.currentTarget && router.back()}>
        {children}
      </div>
    </dialog>
  );
}
