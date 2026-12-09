"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { btnPrimary, btnSecondary } from "@/components/admin/page-header";
import { successDialog } from "@/components/ui/dialogs";

/** "+ New customer" button opening the form in a native <dialog>. Opens on load with ?new=1 (Overview shortcut). */
export function CreateCustomerDialog({ openOnLoad = false }: { openOnLoad?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Close on a backdrop click only if the press also started there (dragging out of a field must not close it).
  const downOnBackdrop = useRef(false);
  const router = useRouter();
  useEffect(() => {
    if (!openOnLoad) return;
    ref.current?.showModal();
    router.replace("/admin/customers", { scroll: false });
  }, [openOnLoad, router]);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={btnPrimary}>
        <Plus className="h-4 w-4" /> New customer
      </button>
      <dialog
        ref={ref}
        aria-labelledby="new-customer-title"
        onMouseDown={(e) => (downOnBackdrop.current = e.target === ref.current)}
        onClick={(e) => {
          if (downOnBackdrop.current && e.target === ref.current) ref.current?.close();
          downOnBackdrop.current = false;
        }}
        className="hb-dialog w-[min(92vw,640px)] rounded-2xl bg-transparent p-0 backdrop:bg-hb-ink/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="max-h-[88vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-lift sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="new-customer-title" className="font-display text-2xl text-hb-ink">New customer</h2>
              <p className="mt-1 text-sm text-stone-500">Creates a login and a public page. Customers can also sign up at /register.</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => ref.current?.close()}
              className="hb-focus -mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-500 transition-colors hover:bg-hb-fog hover:text-hb-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <CreateCustomerForm
            bare
            onCancel={() => ref.current?.close()}
            onCreated={(text) => {
              ref.current?.close();
              void successDialog("Customer created", text);
            }}
          />
        </div>
      </dialog>
    </>
  );
}

export function CreateCustomerForm({
  bare = false,
  onCancel,
  onCreated,
}: { bare?: boolean; onCancel?: () => void; onCreated?: (text: string) => void } = {}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setSuccess(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        login_id: String(form.get("login_id") || "").trim(),
        password: form.get("password"),
        username: String(form.get("username") || "").trim() || undefined,
        full_name: form.get("full_name"),
        email: form.get("email") || undefined,
        phone: form.get("phone") || undefined,
        designation: form.get("designation") || undefined,
      }),
    });
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not create customer");
      return;
    }
    const body = await res.json();
    const text = `${body.customer.full_name} can sign in with login ID "${body.customer.login_id}" and the password you set. Their page is highfis.com/${body.customer.username}.`;
    (e.target as HTMLFormElement).reset();
    router.refresh();
    if (onCreated) onCreated(text);
    else setSuccess(text);
  }

  return (
    <form
      onSubmit={onSubmit}
      className={`grid gap-3 md:grid-cols-2 ${bare ? "" : "rounded-xl border border-hb-sand/80 bg-white p-5"}`}
    >
      <Input
        name="login_id"
        label="Login ID"
        placeholder="e.g. ananya"
        hint="3 to 32 letters, numbers or _"
        pattern="[A-Za-z0-9_]{3,32}"
        title="3 to 32 letters, numbers or underscore. No spaces, dots or dashes."
        autoComplete="off"
        required
      />
      <Input
        name="password"
        type="password"
        label="Temporary password"
        minLength={8}
        pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,128}"
        title="8+ characters with a capital, a small letter, a number and a special character"
        hint="8+ characters with a capital, a small letter, a number and a special character"
        required
      />
      <Input
        name="username"
        label="Public username (optional)"
        placeholder="Same as login ID"
        hint="Becomes highfis.com/username. Letters, numbers or _"
        pattern="[A-Za-z0-9_]{3,32}"
        title="3 to 32 letters, numbers or underscore. No spaces, dots or dashes."
        autoComplete="off"
      />
      <Input name="full_name" label="Full name" minLength={2} required />
      <Input name="email" label="Email" type="email" />
      <Input name="phone" label="Phone" />
      <div className="md:col-span-2">
        <Input name="designation" label="Headline / designation" />
      </div>
      <div className="md:col-span-2">
        {bare ? (
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            {onCancel ? (
              <button type="button" onClick={onCancel} className={btnSecondary}>
                Cancel
              </button>
            ) : null}
            <button type="submit" disabled={pending} className={btnPrimary}>
              {pending ? "Creating…" : "Create customer"}
            </button>
          </div>
        ) : (
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create customer account"}
          </Button>
        )}
        {error ? (
          <p className="mt-2 text-sm text-hb-danger" role="alert">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="mt-2 text-sm text-hb-forest" role="status">{success}</p>
        ) : null}
      </div>
    </form>
  );
}
