"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormEvent, useRef, useState } from "react";
import { QrZipButton } from "@/components/admin/qr-zip-button";
import { useRouter } from "next/navigation";

type ManagerOption = { user_id: string; full_name: string; username: string };

/** Assign (or clear) a manager across a card-number series, e.g. HB000001–HB000010. */
export function ReassignRange({ managers }: { managers: ManagerOption[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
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
      ref={formRef}
      onSubmit={onSubmit}
      className="grid gap-3 rounded-xl border border-hb-sand/80 bg-white p-5 md:grid-cols-2"
    >
      <Input
        name="from_card_id"
        label="From"
        placeholder="1 or HB000001"
        required
        autoCapitalize="characters"
      />
      <Input
        name="to_card_id"
        label="To"
        placeholder="10 or HB000010"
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
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Updating…" : "Reassign series"}
          </Button>
          <QrZipButton
            className="hb-focus inline-flex h-11 items-center gap-2 rounded-2xl border border-hb-sand bg-white px-4 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog disabled:opacity-60"
            getQuery={() => {
              const f = new FormData(formRef.current!);
              const from = String(f.get("from_card_id") || "").trim();
              const to = String(f.get("to_card_id") || "").trim();
              if (!from || !to) return { error: "Enter From and To first" };
              return `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
            }}
          />
        </div>
        {error ? (
          <p className="mt-2 text-sm text-hb-danger" role="alert">
            {error}
          </p>
        ) : null}
        {result ? <p className="mt-2 text-sm text-hb-forest" role="status">{result}</p> : null}
      </div>
    </form>
  );
}
