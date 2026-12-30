"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PanelLeft, X } from "lucide-react";

/** On narrow windows the sidebar opens as a drawer. */
export function NavDrawer({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => dialog.current?.close(), [path]);

  return (
    <span className="lg:hidden">
      <button type="button" className="tab !px-2" aria-label="Open the list of pages" onClick={() => dialog.current?.showModal()}>
        <PanelLeft className="size-[18px]" strokeWidth={1.75} aria-hidden />
      </button>
      <dialog
        ref={dialog}
        className="drawer"
        aria-label="Documentation pages"
        onClick={(event) => {
          if (event.target === dialog.current || (event.target as Element).closest("a")) dialog.current?.close();
        }}
      >
        <button type="button" className="tab !px-2 ml-auto" aria-label="Close" onClick={() => dialog.current?.close()}>
          <X className="size-[18px]" strokeWidth={1.75} aria-hidden />
        </button>
        {children}
      </dialog>
    </span>
  );
}
