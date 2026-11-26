"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

function Notice({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <p className={`text-sm ${ok ? "text-hb-action" : "text-hb-danger"}`} role={ok ? "status" : "alert"}>
      {children}
    </p>
  );
}

/** Email verification, change password, delete account. */
export function AccountSecurity({
  email,
  emailVerified,
}: {
  email: string;
  emailVerified: boolean;
}) {
  const router = useRouter();
  const [verifyMsg, setVerifyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [delMsg, setDelMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function resend() {
    setBusy("verify");
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: "/dashboard/settings?verified=1",
    });
    setBusy(null);
    setVerifyMsg(
      error
        ? { ok: false, text: authErrorMessage(error)! }
        : { ok: true, text: `Verification link sent to ${email}.` }
    );
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const newPassword = String(form.get("new") || "");
    if (newPassword !== String(form.get("confirm") || "")) {
      setPwMsg({ ok: false, text: "New passwords don't match" });
      return;
    }
    setBusy("pw");
    const { error } = await authClient.changePassword({
      currentPassword: String(form.get("current") || ""),
      newPassword,
      revokeOtherSessions: true,
    });
    setBusy(null);
    if (error) {
      setPwMsg({
        ok: false,
        text: error.status === 400 ? "Current password is incorrect" : authErrorMessage(error)!,
      });
      return;
    }
    formEl.reset();
    setPwMsg({ ok: true, text: "Password changed. Other devices were signed out." });
  }

  async function deleteAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (String(form.get("confirm")) !== "DELETE") {
      setDelMsg('Type DELETE to confirm');
      return;
    }
    setBusy("del");
    const res = await fetch("/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: String(form.get("password") || "") }),
    });
    setBusy(null);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setDelMsg(j.error || "Could not delete account");
      return;
    }
    router.push("/?deleted=1");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-hb-ink">Sign-in email</h2>
        <p className="mt-1 text-sm text-hb-leaf">
          {email} ·{" "}
          {emailVerified ? (
            <span className="font-semibold text-hb-action">Verified</span>
          ) : (
            <span className="font-semibold text-hb-danger">Not verified</span>
          )}
        </p>
        {!emailVerified ? (
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            onClick={resend}
            disabled={busy === "verify"}
          >
            {busy === "verify" ? "Sending…" : "Send verification email"}
          </Button>
        ) : null}
        {verifyMsg ? <div className="mt-2"><Notice ok={verifyMsg.ok}>{verifyMsg.text}</Notice></div> : null}
      </section>

      <section className="rounded-2xl border border-hb-sand/80 bg-white p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-hb-ink">Change password</h2>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={changePassword}>
          <div className="sm:col-span-2">
          <Input name="current" type="password" label="Current password" autoComplete="current-password" required />
          </div>
          <Input name="new" type="password" label="New password" minLength={8} pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,128}" title="8+ characters with a capital, a small letter, a number and a special character" maxLength={128} autoComplete="new-password" required />
          <Input name="confirm" type="password" label="Confirm new password" minLength={8} pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,128}" title="8+ characters with a capital, a small letter, a number and a special character" maxLength={128} autoComplete="new-password" required />
          <p className="text-xs text-hb-leaf sm:col-span-2">8+ characters with a capital, a small letter, a number and a special character.</p>
          {pwMsg ? <div className="sm:col-span-2"><Notice ok={pwMsg.ok}>{pwMsg.text}</Notice></div> : null}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy === "pw"} className="w-full sm:w-auto">
              {busy === "pw" ? "Saving…" : "Change password"}
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-hb-danger/30 bg-white p-5 shadow-soft sm:p-6">
        <h2 className="text-sm font-semibold text-hb-danger">Delete account</h2>
        <p className="mt-1 text-sm text-hb-leaf">
          Your profile is taken offline and you&apos;re signed out. Your HighCard is deactivated.
          To restore your account, contact support.
        </p>
        <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={deleteAccount}>
          <Input name="password" type="password" label="Password" autoComplete="current-password" required />
          <Input name="confirm" label='Type "DELETE" to confirm' autoComplete="off" required />
          {delMsg ? <div className="sm:col-span-2"><Notice ok={false}>{delMsg}</Notice></div> : null}
          <div className="sm:col-span-2">
            <Button type="submit" variant="danger" disabled={busy === "del"} className="w-full sm:w-auto">
              {busy === "del" ? "Deleting…" : "Delete my account"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
