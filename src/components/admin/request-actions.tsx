"use client";

import { alertDialog } from "@/components/ui/dialogs";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function RequestActions({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function decide(approve: boolean) {
    setPending(true);
    const res = await fetch(`/api/admin/requests/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve }),
    });
    setPending(false);
    if (!res.ok) await alertDialog((await res.json().catch(() => ({}))).error || "Could not update");
    router.refresh();
  }
  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => decide(true)}
        className="h-9 rounded-xl bg-hb-deep px-4 text-xs font-semibold text-white disabled:opacity-50"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => decide(false)}
        className="h-9 rounded-xl border border-hb-sand bg-white px-4 text-xs font-semibold text-hb-danger disabled:opacity-50"
      >
        Reject
      </button>
    </div>
  );
}
