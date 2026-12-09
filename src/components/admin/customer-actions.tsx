"use client";

import { alertDialog, confirmDialog } from "@/components/ui/dialogs";
import { Eye, MoreHorizontal, Pencil, Power, PowerOff, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Deactivate / reactivate a customer or manager (sign-in blocked, profile hidden, data kept). */
export async function setCustomerActive(userId: string, name: string, active: boolean) {
  const ok = await confirmDialog(
    active
      ? `Reactivate ${name}? They can sign in again and their profile and card come back.`
      : `Deactivate ${name}? They are signed out, can't sign in, and their profile and card stop working. You can reactivate them later.`
  );
  if (!ok) return false;
  const res = await fetch(`/api/admin/customers/${userId}/status`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: active ? "reactivate" : "deactivate" }),
  });
  if (!res.ok) await alertDialog((await res.json().catch(() => ({}))).error || "Could not update");
  return res.ok;
}

export function CustomerActions({
  userId,
  username,
  name,
  deactivated,
}: {
  userId: string;
  username: string;
  name: string;
  deactivated: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const btn =
    "hb-focus inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:bg-hb-fog";
  const item = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-hb-fog";

  return (
    <div className="flex items-center gap-2">
      <Link href={`/admin/share/${userId}`} className={btn}>
        <Share2 className="h-4 w-4" /> Share
      </Link>
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`More actions for ${name}`}
          className={`${btn} w-9 justify-center px-0`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {open ? (
          <div role="menu" className="hb-menu absolute right-0 z-30 mt-2 w-48 rounded-xl border border-hb-sand/80 bg-white p-1 shadow-lift">
            <Link role="menuitem" href={`/admin/customers/${userId}`} className={`${item} text-hb-forest`}>
              <Pencil className="h-4 w-4" /> Edit profile
            </Link>
            <a role="menuitem" href={`/${username}`} target="_blank" rel="noreferrer" className={`${item} text-hb-forest`}>
              <Eye className="h-4 w-4" /> Visitor view
            </a>
            <div className="my-1 border-t border-hb-sand/70" />
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                if (await setCustomerActive(userId, name, deactivated)) router.refresh();
              }}
              className={`${item} ${deactivated ? "text-hb-forest" : "text-hb-danger"}`}
            >
              {deactivated ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
              {deactivated ? "Reactivate" : "Deactivate"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Edit page button (replaces "Delete user"). */
export function CustomerStatusButton({ userId, name, deactivated }: { userId: string; name: string; deactivated: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        if (await setCustomerActive(userId, name, deactivated)) router.refresh();
      }}
      className={`hb-focus inline-flex h-10 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-sm font-semibold transition-colors ${
        deactivated ? "border-hb-sand text-hb-forest hover:bg-hb-fog" : "border-red-200 text-hb-danger hover:bg-red-50"
      }`}
    >
      {deactivated ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
      {deactivated ? "Reactivate" : "Deactivate"}
    </button>
  );
}
