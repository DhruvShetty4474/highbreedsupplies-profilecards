"use client";

import { AlertTriangle, Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * In-app replacements for window.confirm / window.alert.
 * `await confirmDialog("Remove X? Details…")` → true/false. Mount <DialogHost /> once (root layout).
 */
type Req = { kind: "confirm" | "alert"; text: string; resolve: (ok: boolean) => void };

let push: ((r: Req) => void) | null = null;

function ask(kind: Req["kind"], text: string) {
  return new Promise<boolean>((resolve) => {
    if (!push) return resolve(kind === "alert" ? true : window.confirm(text)); // host not mounted: fall back
    push({ kind, text, resolve });
  });
}
export const confirmDialog = (text: string) => ask("confirm", text);
export const alertDialog = (text: string) => ask("alert", text).then(() => undefined);

const DANGER = /^(remove|delete|deactivate|release|block)/i;

/** "Remove X? Rest of text" → title "Remove X?", body "Rest of text". */
function split(text: string) {
  const i = text.indexOf("?");
  if (i > 0 && i < 120) return { title: text.slice(0, i + 1), body: text.slice(i + 1).trim() };
  return { title: "", body: text };
}

export function DialogHost() {
  const [queue, setQueue] = useState<Req[]>([]);
  const ref = useRef<HTMLDialogElement>(null);
  const okRef = useRef<HTMLButtonElement>(null);
  const cur = queue[0];

  useEffect(() => {
    push = (r) => setQueue((q) => [...q, r]);
    return () => {
      push = null;
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (cur && !d.open) {
      d.showModal();
      okRef.current?.focus();
    }
    if (!cur && d.open) d.close();
  }, [cur]);

  function done(ok: boolean) {
    if (!cur) return;
    cur.resolve(ok);
    setQueue((q) => q.slice(1));
  }

  const { title, body } = split(cur?.text ?? "");
  const danger = cur?.kind === "confirm" && DANGER.test(cur.text);
  const Icon = cur?.kind === "alert" || danger ? AlertTriangle : Info;

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        done(false);
      }}
      onClick={(e) => e.target === ref.current && done(false)}
      aria-labelledby="hb-dlg-title"
      aria-describedby="hb-dlg-body"
      className="hb-dialog w-[min(92vw,440px)] rounded-2xl bg-transparent p-0 backdrop:bg-hb-ink/50 backdrop:backdrop-blur-[2px]"
    >
      {cur ? (
        <div className="rounded-2xl bg-white p-5 shadow-lift sm:p-6">
          <div className="flex gap-4">
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                danger || cur.kind === "alert" ? "bg-red-50 text-hb-danger" : "bg-hb-fog text-hb-forest"
              }`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 pt-1">
              <h2 id="hb-dlg-title" className="text-base font-semibold text-hb-ink">
                {title || (cur.kind === "alert" ? "Something went wrong" : "Are you sure?")}
              </h2>
              {body ? (
                <p id="hb-dlg-body" className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-hb-leaf">
                  {body}
                </p>
              ) : null}
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {cur.kind === "confirm" ? (
              <button
                type="button"
                onClick={() => done(false)}
                className="hb-focus h-10 rounded-xl px-4 text-sm font-semibold text-hb-forest transition-colors hover:bg-hb-fog"
              >
                Cancel
              </button>
            ) : null}
            <button
              ref={okRef}
              type="button"
              onClick={() => done(true)}
              className={`hb-focus h-10 rounded-xl px-5 text-sm font-semibold text-white transition hover:brightness-110 ${
                danger ? "bg-hb-danger" : "bg-hb-deep"
              }`}
            >
              {cur.kind === "alert" ? "OK" : danger ? (title.split(" ")[0] || "Confirm") : "Confirm"}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
