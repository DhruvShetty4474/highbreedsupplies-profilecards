"use client";

import { alertDialog, confirmDialog } from "@/components/ui/dialogs";
import type { CardStatus } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Code2, MoreHorizontal, Power, PowerOff, QrCode, Trash2, Undo2 } from "lucide-react";
import { AdminActivateButton } from "@/components/admin/admin-activate-button";
import { CardQrButton } from "@/components/admin/card-qr-button";

export function CardRowActions({
  cardId,
  status,
  isSuperAdmin = false,
}: {
  cardId: string;
  status: CardStatus;
  isSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  // Close the menu on outside click / Escape.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);
  const blocked = status === "BLOCKED";

  async function release() {
    if (!await confirmDialog(`Release ${cardId}? The unpaid reservation is cancelled and anyone with the card can register it again.`)) return;
    await send("release");
  }

  async function toggle() {
    const action = blocked ? "unblock" : "block";
    if (
      action === "block" &&
      !await confirmDialog(`Deactivate ${cardId}? Taps/scans will show a "card disabled" page.`)
    ) {
      return;
    }
    await send(action);
  }

  async function remove() {
    if (!await confirmDialog(`Delete ${cardId}? It disappears from the inventory and its link stops working. (Kept in records, can be restored.)`)) return;
    setPending(true);
    const res = await fetch(`/api/admin/cards/${cardId}`, { method: "DELETE" });
    setPending(false);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      await alertDialog(body.error || "Could not delete card");
      return;
    }
    router.refresh();
  }

  async function send(action: "block" | "unblock" | "release") {
    setPending(true);
    const res = await fetch(`/api/admin/cards/${cardId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setPending(false);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      await alertDialog(body.error || "Could not update card");
      return;
    }
    router.refresh();
  }

  const btn =
    "hb-focus inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:opacity-50";
  const item =
    "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-hb-fog disabled:opacity-50";

  return (
    <div className="flex items-center gap-2">
      <CardQrButton cardId={cardId} className={`${btn} border-hb-sand bg-white text-hb-forest hover:bg-hb-fog`}>
        <QrCode className="h-4 w-4" />
        QR
      </CardQrButton>
      {status === "RESERVED" ? (
        <AdminActivateButton
          cardId={cardId}
          className={`${btn} border-transparent bg-hb-deep text-white hover:bg-hb-forest`}
        />
      ) : null}

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenu((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={menu}
          aria-label={`More actions for ${cardId}`}
          disabled={pending}
          className={`${btn} w-9 justify-center border-hb-sand bg-white px-0 text-hb-forest hover:bg-hb-fog`}
        >
          {pending ? "…" : <MoreHorizontal className="h-4 w-4" />}
        </button>
        {menu ? (
          <div
            role="menu"
            className="hb-menu absolute right-0 z-30 mt-2 w-52 rounded-xl border border-hb-sand/80 bg-white p-1 shadow-lift"
          >
            {status === "RESERVED" ? (
              <button type="button" role="menuitem" onClick={() => { setMenu(false); void release(); }} className={`${item} text-hb-forest`}>
                <Undo2 className="h-4 w-4" /> Release reservation
              </button>
            ) : null}
            <button
              type="button"
              role="menuitem"
              onClick={() => { setMenu(false); void toggle(); }}
              className={`${item} ${blocked ? "text-hb-forest" : "text-hb-danger"}`}
            >
              {blocked ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
              {blocked ? "Reactivate card" : "Deactivate card"}
            </button>
            {isSuperAdmin ? (
              <a role="menuitem" href={`/api/admin/cards/${cardId}/programming-data`} className={`${item} text-stone-600`}>
                <Code2 className="h-4 w-4" /> Programming data
              </a>
            ) : null}
            {status !== "ACTIVE" && status !== "RESERVED" ? (
              <>
                <div className="my-1 border-t border-hb-sand/70" />
                <button type="button" role="menuitem" onClick={() => { setMenu(false); void remove(); }} className={`${item} text-hb-danger`}>
                  <Trash2 className="h-4 w-4" /> Delete card
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
