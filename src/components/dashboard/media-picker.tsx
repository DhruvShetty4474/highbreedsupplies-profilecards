"use client";

import { Button } from "@/components/ui/button";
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

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-hb-forest">{label}</p>
          {hint ? <p className="text-xs text-stone-500">{hint}</p> : null}
        </div>
        {value ? (
          <button
            type="button"
            className="hb-focus inline-flex items-center gap-1 rounded px-1 text-xs font-semibold text-hb-danger hover:underline"
            onClick={() => onChange(null)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        ) : null}
      </div>

      <div
        className={
          kind === "banner"
            ? "relative aspect-[16/7] overflow-hidden rounded-lg border border-hb-sand bg-hb-fog"
            : "relative mx-auto aspect-square w-28 overflow-hidden rounded-full border border-hb-sand bg-hb-fog"
        }
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-stone-400">
            <ImagePlus className="h-6 w-6 opacity-60" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" />
          )}
          {pending ? "Uploading…" : "Upload image"}
        </Button>
      </div>

      <Input
        label="Or paste image URL"
        value={value ?? ""}
        placeholder="https://…"
        onChange={(e) => onChange(e.target.value || null)}
      />
      {error ? (
        <p className="text-xs text-hb-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
