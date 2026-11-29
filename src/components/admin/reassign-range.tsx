"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type ManagerOption = { user_id: string; full_name: string; username: string };

/** Assign (or clear) a manager across a card-number series, e.g. HB000001–HB000010. */
export function ReassignRange({ managers }: { managers: ManagerOption[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setResult(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/cards/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_card_id: String(form.get("from_card_id") || "").trim(),
        to_card_id: String(form.get("to_card_id") || "").trim(),
        manager_id: String(form.get("manager_id") || "") || null,
      }),
    });
    setPending(false);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "Could not reassign cards");
      return;
    }
    setResult(
      body.updated
        ? `Updated ${body.updated} card${body.updated === 1 ? "" : "s"} (${body.from}–${body.to}).`
        : `No cards found in ${body.from}–${body.to}.`
    );
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-6 grid gap-3 rounded-[28px] border border-white/70 bg-white/90 p-5 shadow-soft md:grid-cols-2"
    >
      <div className="md:col-span-2">
        <h2 className="font-display text-xl text-hb-ink">Reassign by series</h2>
        <p className="mt-1 text-sm text-hb-leaf">
          Move a run of card numbers to a manager — or leave them unallocated. Works for
          Not active, Active, and Deactivated cards.
        </p>
      </div>
      <Input
        name="from_card_id"
        label="From"
        placeholder="HB000001"
        required
        autoCapitalize="characters"
      />
      <Input
        name="to_card_id"
        label="To"
        placeholder="HB000010"
        required
        autoCapitalize="characters"
      />
      <label className="block space-y-1.5 md:col-span-2">
        <span className="text-sm font-medium text-hb-forest">Manager</span>
        <select
          name="manager_id"
          defaultValue=""
          className="h-12 w-full rounded-2xl border border-hb-sand bg-white/90 px-4 text-base text-hb-ink hb-focus"
        >
          <option value="">Unallocated (no manager)</option>
          {managers.map((m) => (
            <option key={m.user_id} value={m.user_id}>
              {m.full_name || m.username} (@{m.username})
            </option>
          ))}
        </select>
      </label>
      <div className="md:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Updating…" : "Reassign series"}
        </Button>
        {error ? (
          <p className="mt-2 text-sm text-hb-danger" role="alert">
            {error}
          </p>
        ) : null}
        {result ? <p className="mt-2 text-sm text-hb-action">{result}</p> : null}
      </div>
    </form>
  );
}
