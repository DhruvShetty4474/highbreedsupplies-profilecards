"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const PATTERN = "(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,128}";

/** Admin → Managers: add a manager (promote a customer or create an account). */
export function AddManagerForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
    form.reset();
    setMsg({ ok: true, text: j.promoted ? "Existing customer is now a manager." : "Manager account created." });
    router.refresh();
  }

  if (!open) {
    return (
      <Button type="button" onClick={() => setOpen(true)}>
        + Add manager
      </Button>
    );
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:grid-cols-2">
      <p className="text-sm text-hb-leaf sm:col-span-2">
        If the email already belongs to a customer, they become a manager (no password needed).
        Otherwise a new manager account is created with this password.
      </p>
      <Input name="full_name" label="Full name" required />
      <Input name="email" type="email" label="Email" required />
      <Input name="phone" type="tel" label="Phone (optional)" />
      <Input
        name="password"
        type="password"
        label="Password (new accounts only)"
        autoComplete="new-password"
        pattern={PATTERN}
        title="8+ characters with a capital, a small letter, a number and a special character"
      />
      {msg ? (
        <p className={`text-sm sm:col-span-2 ${msg.ok ? "text-hb-action" : "text-hb-danger"}`} role="status">
          {msg.text}
        </p>
      ) : null}
      <div className="flex gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add manager"}
        </Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function RemoveManagerButton({ userId, name }: { userId: string; name: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function go() {
    if (!window.confirm(`Remove manager role from ${name}? They become a normal customer. Their cards and customers stay linked.`)) return;
    setPending(true);
    const res = await fetch(`/api/admin/customers/${userId}/role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "client" }),
    });
    setPending(false);
    if (!res.ok) window.alert("Could not remove manager");
    router.refresh();
  }
  return (
    <button type="button" onClick={go} disabled={pending} className="text-hb-danger">
      {pending ? "…" : "Remove"}
    </button>
  );
}
