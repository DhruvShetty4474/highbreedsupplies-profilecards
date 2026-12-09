"use client";

import { Plus, X } from "lucide-react";
import { useRef } from "react";
import { successDialog } from "@/components/ui/dialogs";
import { AddManagerForm } from "@/components/admin/managers-manager";

/** "+ Add manager" button opening the form in a native <dialog> (focus trap + Esc for free). */
export function AddManagerDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const downOnBackdrop = useRef(false);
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
        onMouseDown={(e) => (downOnBackdrop.current = e.target === ref.current)}
        onClick={(e) => {
          if (downOnBackdrop.current && e.target === ref.current) ref.current?.close();
          downOnBackdrop.current = false;
        }}
        className="hb-dialog w-[min(92vw,560px)] rounded-2xl bg-transparent p-0 backdrop:bg-hb-ink/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="overflow-hidden rounded-2xl bg-white p-5 shadow-lift sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="add-mgr-title" className="font-display text-2xl text-hb-ink">Add manager</h2>
              <p className="mt-1 text-sm text-hb-leaf">
                Create a new manager login, or enter an existing customer&apos;s email to make them a manager.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => ref.current?.close()}
              className="hb-focus -mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-hb-leaf transition-colors hover:bg-hb-fog hover:text-hb-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <AddManagerForm
            bare
            onCancel={() => ref.current?.close()}
            onDone={(text) => {
              ref.current?.close();
              void successDialog(text.includes("is now a manager") ? "Manager added" : "Manager created", text);
            }}
          />
        </div>
      </dialog>
    </>
  );
}
