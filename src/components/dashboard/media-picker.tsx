"use client";

import { Input } from "@/components/ui/input";
import { uploadMedia } from "@/lib/upload-client";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

type Props = {
  label: string;
  hint?: string;
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  kind?: "avatar" | "banner";
  /** Admin editing a customer: upload into the customer's storage. */
  forUserId?: string;
};

export function MediaPicker({
  label,
  hint,
  value,
  onChange,
  kind = "avatar",
  forUserId,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setPending(true);
    setError(null);
    try {
      onChange(await uploadMedia(file, kind, forUserId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setPending(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const banner = kind === "banner";
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex w-full shrink-0 justify-center sm:w-56">
        <div
          className={
            banner
              ? "relative aspect-[16/7] w-full overflow-hidden rounded-lg border border-hb-sand bg-hb-fog"
              : "relative aspect-square w-24 overflow-hidden rounded-full border border-hb-sand bg-hb-fog"
          }
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-stone-400">
              <ImagePlus className="h-5 w-5 opacity-60" />
            </div>
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-hb-ink">{label}</p>
            {hint ? <p className="text-xs text-stone-500">{hint}</p> : null}
          </div>
          {value ? (
            <button
              type="button"
              className="hb-focus inline-flex shrink-0 items-center gap-1 rounded px-1 text-xs font-semibold text-hb-danger hover:underline"
              onClick={() => onChange(null)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
            className="hb-focus inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-hb-forest px-3.5 text-sm font-medium text-white transition-colors hover:bg-hb-forest/90 disabled:opacity-50"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {pending ? "Uploading…" : "Upload"}
          </button>
          <div className="min-w-0 flex-1">
            <Input
              aria-label={`${label} link`}
              value={value ?? ""}
              placeholder="or paste an image link (https://…)"
              onChange={(e) => onChange(e.target.value || null)}
            />
          </div>
        </div>
        {error ? (
          <p className="text-xs text-hb-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
