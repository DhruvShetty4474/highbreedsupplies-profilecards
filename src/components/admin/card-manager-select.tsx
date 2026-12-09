"use client";

import { alertDialog } from "@/components/ui/dialogs";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ManagerOption = { user_id: string; full_name: string; username: string };

export function CardManagerSelect({
  cardId,
  managerId,
  managers,
}: {
  cardId: string;
  managerId: string | null;
  managers: ManagerOption[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function change(value: string) {
    setPending(true);
    const res = await fetch(`/api/admin/cards/${cardId}/manager`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ manager_id: value || null }),
    });
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      await alertDialog(body.error || "Could not change manager");
    }
    router.refresh();
  }

  return (
    <select
      aria-label={`Manager for ${cardId}`}
      defaultValue={managerId ?? ""}
      disabled={pending}
      onChange={(e) => change(e.target.value)}
      className="h-9 max-w-[180px] rounded-xl border border-hb-sand bg-white px-2 text-xs text-hb-ink"
    >
      <option value="">Unallocated</option>
      {managers.map((m) => (
        <option key={m.user_id} value={m.user_id}>
          {m.full_name || m.username}
        </option>
      ))}
    </select>
  );
}
