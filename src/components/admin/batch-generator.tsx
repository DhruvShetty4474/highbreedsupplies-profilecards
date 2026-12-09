"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type ManagerOption = { user_id: string; full_name: string; username: string };

export function BatchGenerator({ managers }: { managers: ManagerOption[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<"single" | "batch">("single");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setResult(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quantity: mode === "single" ? 1 : Number(form.get("quantity")),
        batch_label:
          String(form.get("batch_label") || "").trim() ||
          `Single card — ${new Date().toLocaleDateString("en-IN")}`,
        notes: String(form.get("notes") || ""),
        manager_id: String(form.get("manager_id") || "") || null,
      }),
    });
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Batch generation failed");
      return;
    }
    const body = await res.json();
    setResult(
      body.cards.length === 1
        ? `Created ${body.cards[0]?.card_id}.`
        : `Created ${body.cards.length} cards in ${body.batch_id}. First: ${body.cards[0]?.card_id}`
    );
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-3 rounded-xl border border-hb-sand/80 bg-white p-5 md:grid-cols-2"
    >
      <div className="md:col-span-2 inline-flex w-fit rounded-lg border border-hb-sand bg-hb-fog p-0.5 text-sm font-semibold" role="tablist">
        {(["single", "batch"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`hb-focus rounded-md px-3.5 py-1.5 transition-colors ${mode === m ? "bg-white text-hb-ink shadow-sm ring-1 ring-hb-sand/80" : "text-stone-500 hover:text-hb-ink"}`}
          >
            {m === "single" ? "Single card" : "Batch"}
          </button>
        ))}
      </div>
      <div className={mode === "single" ? "md:col-span-2" : undefined}>
      <Input
        name="batch_label"
        label={mode === "single" ? "Label (optional)" : "Batch label"}
        placeholder={mode === "single" ? "e.g. Rahul Sharma — walk-in" : "e.g. Factory Run — Mumbai"}
        required={mode === "batch"}
      />
      </div>
      {mode === "batch" ? (
        <Input
          name="quantity"
          label="Quantity"
          type="number"
          min={2}
          max={1000}
          defaultValue={5}
          required
        />
      ) : null}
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
        <Input name="notes" label="Notes" placeholder="Optional print notes" />
      </div>
      <div className="md:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Generating…" : mode === "single" ? "Create 1 card" : "Generate cards"}
        </Button>
        {error ? (
          <p className="mt-2 text-sm text-hb-danger" role="alert">
            {error}
          </p>
        ) : null}
        {result ? (
          <p className="mt-2 text-sm text-hb-forest" role="status">{result}</p>
        ) : null}
      </div>
    </form>
  );
}
