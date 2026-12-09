"use client";

import { alertDialog, confirmDialog } from "@/components/ui/dialogs";
import { Input } from "@/components/ui/input";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const PATTERN = "(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,128}";

/** Admin → Managers: add a manager (promote a customer or create an account). */
export function AddManagerForm({
  bare = false,
  onCancel,
  onDone,
}: { bare?: boolean; onCancel?: () => void; onDone?: (text: string) => void } = {}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setPending(true);
    setMsg(null);
    const res = await fetch("/api/admin/managers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: f.get("full_name"),
        email: f.get("email"),
        phone: f.get("phone") || undefined,
        password: f.get("password") || undefined,
      }),
    });
    setPending(false);
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg({ ok: false, text: j.error || "Could not add manager" });
      return;
    }
    const email = String(f.get("email") || "").trim().toLowerCase();
    const text = j.promoted
      ? `${email} is now a manager. They use their existing password and see the Manager dashboard after signing in.`
      : `Manager account created. They sign in with ${email} and the password you set.`;
    form.reset();
    router.refresh();
    if (onDone) onDone(text);
    else setMsg({ ok: true, text });
  }

  return (
    <form
      onSubmit={submit}
      className={bare ? "grid gap-4 sm:grid-cols-2" : "grid gap-3 rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:grid-cols-2"}
    >
      <Input name="full_name" label="Full name" minLength={2} required />
      <Input name="email" type="email" label="Email" required />
      <Input name="phone" type="tel" label="Phone (optional)" />
      <Input
        name="password"
        type="password"
        label="Password"
        hint="Only for a new account. Existing customers are promoted."
        autoComplete="new-password"
        pattern={PATTERN}
        title="8+ characters with a capital, a small letter, a number and a special character"
      />
      {msg ? (
        <p className={`text-sm sm:col-span-2 ${msg.ok ? "text-hb-leaf" : "text-hb-danger"}`} role="status">
          {msg.text}
        </p>
      ) : null}
      <div
        className={
          bare
            ? "-mx-5 -mb-5 mt-2 flex flex-col-reverse gap-2 border-t border-hb-sand/70 bg-hb-fog/60 px-5 py-4 sm:col-span-2 sm:flex-row sm:justify-end sm:-mx-6 sm:-mb-6 sm:px-6"
            : "flex gap-3 sm:col-span-2"
        }
      >
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="hb-focus h-11 rounded-xl px-4 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-sand/40"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="hb-focus h-11 rounded-xl bg-hb-deep px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Add manager"}
        </button>
      </div>
    </form>
  );
}

export function RemoveManagerButton({ userId, name, compact = false }: { userId: string; name: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function go() {
    if (!await confirmDialog(`Remove manager role from ${name}? They become a normal customer. Their cards and customers stay linked.`)) return;
    setPending(true);
    const res = await fetch(`/api/admin/customers/${userId}/role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "client" }),
    });
    setPending(false);
    if (!res.ok) await alertDialog("Could not remove manager");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={go}
      disabled={pending}
      title={`Remove ${name} as manager`}
      aria-label={`Remove ${name} as manager`}
      className={
        compact
          ? "hb-focus grid h-8 w-8 place-items-center rounded-lg text-hb-leaf transition-colors hover:bg-red-50 hover:text-hb-danger disabled:opacity-50"
          : "hb-focus inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-hb-danger transition-colors hover:bg-red-50 disabled:opacity-50"
      }
    >
      <Trash2 className="h-4 w-4" />
      {compact ? null : pending ? "Removing…" : "Remove manager"}
    </button>
  );
}
