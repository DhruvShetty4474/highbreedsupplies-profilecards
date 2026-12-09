"use client";

import { Plus, X } from "lucide-react";
import { useRef } from "react";
import { AddManagerForm } from "@/components/admin/managers-manager";

/** "+ Add manager" button opening the form in a native <dialog> (focus trap + Esc for free). */
export function AddManagerDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="hb-focus inline-flex h-10 items-center gap-1.5 rounded-xl bg-hb-deep px-4 text-sm font-semibold text-white transition hover:brightness-110"
      >
        <Plus className="h-4 w-4" /> Add manager
      </button>
      <dialog
        ref={ref}
        aria-labelledby="add-mgr-title"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="hb-dialog w-[min(92vw,560px)] rounded-2xl bg-transparent p-0 backdrop:bg-hb-ink/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="rounded-2xl bg-hb-fog p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="add-mgr-title" className="font-display text-2xl text-hb-ink">Add manager</h2>
            <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="hb-focus grid h-9 w-9 place-items-center rounded-xl hover:bg-white">
              <X className="h-4 w-4" />
            </button>
          </div>
          <AddManagerForm />
        </div>
      </dialog>
    </>
  );
}
