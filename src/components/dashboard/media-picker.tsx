"use client";

import { Input } from "@/components/ui/input";
import { uploadMedia } from "@/lib/upload-client";
import { ImagePlus, Link2, Loader2, Trash2 } from "lucide-react";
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
  const [dragging, setDragging] = useState(false);
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex w-full shrink-0 justify-center sm:w-56">
        <button
          type="button"
          disabled={pending}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFile(e.dataTransfer.files?.[0]);
          }}
          aria-label={value ? `Replace ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
          className={`hb-focus group relative overflow-hidden transition-colors ${
            banner ? "aspect-[16/7] w-full rounded-lg" : "aspect-square w-24 rounded-full"
          } ${
            value
              ? "border border-hb-sand"
              : `border border-dashed ${dragging ? "border-hb-forest bg-hb-forest/5" : "border-stone-300 bg-hb-fog hover:border-hb-forest/60 hover:bg-hb-forest/[0.03]"}`
          }`}
        >
          {value ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={value} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-hb-ink/45 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                Replace
              </span>
            </>
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-1 text-stone-500">
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
              <span className="text-xs font-medium">
                {pending ? "Uploading…" : banner ? "Click or drop an image" : "Add photo"}
              </span>
            </span>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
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
              className="hb-focus inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-stone-500 transition-colors hover:bg-red-50 hover:text-hb-danger"
              onClick={() => onChange(null)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          ) : null}
        </div>
        <div className="relative">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input
            aria-label={`${label} link`}
            value={value ?? ""}
            placeholder="or paste an image link"
            className="pl-9"
            onChange={(e) => onChange(e.target.value || null)}
          />
        </div>
        <p className="text-[11px] text-stone-400">JPG, PNG, WebP or GIF</p>
        {error ? (
          <p className="text-xs text-hb-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
