"use client";

import { MediaPicker } from "@/components/dashboard/media-picker";
import { BlockUploadButton } from "@/components/dashboard/block-upload-button";
import { PreviewPanel, PreviewToggle } from "@/components/dashboard/phone-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_PROFILE_LAYOUT,
  type ContentBlock,
  type Profile,
  type ProfileLayout,
  type SocialLink,
} from "@/lib/types";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  ImageIcon,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

const LAYOUT_TOGGLES: {
  key: keyof Omit<ProfileLayout, "section_order">;
  label: string;
  hint: string;
}[] = [
  { key: "show_hero", label: "Hero (avatar + banner)", hint: "Top cover & photo" },
  { key: "show_exchange_contact", label: "Exchange Contact", hint: "Opens lead form" },
  { key: "show_quick_actions", label: "Quick connections", hint: "Call / Text / Email / Maps / Web" },
  { key: "show_about", label: "About Me", hint: "Bio panel" },
  { key: "show_media", label: "Media & content", hint: "Images, gallery, video, text, files" },
  { key: "show_social", label: "Social channels", hint: "Icon grid" },
  { key: "show_business", label: "Business info", hint: "Email / phone / location" },
  { key: "show_lead_banner", label: "Share Your Info banner", hint: "Sticky footer CTA" },
];

export function ProfileWorkbench({
  profile,
  publicUrl,
  adminUserId,
}: {
  profile: Profile;
  publicUrl: string;
  /** When set, saves are applied to this customer (admin edit mode). */
  adminUserId?: string;
}) {
  const [draft, setDraft] = useState(profile);
  const [copied, setCopied] = useState(false);
  const [links, setLinks] = useState<SocialLink[]>(
    (profile.social_links ?? []).map((l, i) => ({
      ...l,
      visible: l.visible !== false,
      sort_order: l.sort_order ?? i,
    }))
  );
  const [blocks, setBlocks] = useState<ContentBlock[]>(
    (profile.content_blocks ?? []).map((b, i) => ({
      ...b,
      visible: b.visible !== false,
      sort_order: b.sort_order ?? i,
    }))
  );
  const [layout, setLayout] = useState<ProfileLayout>({
    ...DEFAULT_PROFILE_LAYOUT,
    ...profile.layout,
    section_order:
      profile.layout?.section_order?.map((k) =>
        // migrate legacy "video" key
        (k as string) === "video" ? "media" : k
      ) as ProfileLayout["section_order"] ?? DEFAULT_PROFILE_LAYOUT.section_order,
  });
  const [pending, setPending] = useState(false);
  // Preview open/closed is remembered per browser.
  const [showPreview, setShowPreview] = useState(true);
  useEffect(() => {
    try {
      if (window.localStorage.getItem("hb_preview") === "0") setShowPreview(false);
    } catch {
      /* ignore */
    }
  }, []);
  function togglePreview(next = !showPreview) {
    setShowPreview(next);
    try {
      window.localStorage.setItem("hb_preview", next ? "1" : "0");
    } catch {
      /* ignore */
    }
  }
  const [message, setMessage] = useState<string | null>(null);

  const liveProfile = useMemo<Profile>(
    () => ({
      ...draft,
      social_links: links,
      content_blocks: blocks,
      layout,
    }),
    [draft, links, blocks, layout]
  );

  async function save(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(adminUserId ? { user_id: adminUserId } : {}),
        ...draft,
        social_links: links,
        content_blocks: blocks,
        layout,
      }),
    });
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setMessage(body.error || "Save failed");
      return;
    }
    setMessage(
      adminUserId
        ? "Customer profile saved."
        : "Profile saved. Public page updates shortly."
    );
  }

  function updateLink(index: number, patch: Partial<SocialLink>) {
    setLinks((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }

  function updateBlock(index: number, patch: Partial<ContentBlock>) {
    setBlocks((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }

  function move<T>(list: T[], index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }

  return (
    <div>
      <header className="mb-5 flex animate-fade-up flex-wrap items-end justify-between gap-3 sm:mb-6">
        <div className="min-w-0">
          {adminUserId ? (
            <h2 className="text-base font-semibold text-hb-ink">Profile</h2>
          ) : (
            <h1 className="font-display text-[1.375rem] leading-tight text-hb-ink sm:text-[1.75rem]">Customize profile</h1>
          )}
          <p className="mt-1 max-w-md text-sm text-stone-500">
            Photo, background, content blocks and social links. The preview updates as you type.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PreviewToggle open={showPreview} onToggle={() => togglePreview()} />
          <button
            type="button"
            className="hb-focus inline-flex h-10 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:bg-hb-fog"
            onClick={() => {
              void navigator.clipboard.writeText(publicUrl);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-hb-leaf" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy link"}
          </button>
          <Link
            href={`/${draft.username}`}
            target="_blank"
            className="hb-focus inline-flex h-10 items-center gap-1.5 rounded-lg border border-hb-sand bg-white px-3 text-xs font-semibold text-hb-forest transition-colors hover:bg-hb-fog"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open page
          </Link>
        </div>
      </header>
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <form onSubmit={save} className="flex w-full min-w-0 flex-1 flex-col">

        <div className="space-y-5 pb-6 [&_input:not([type=file])]:h-10 [&_input:not([type=file])]:rounded-lg [&_input]:bg-white sm:[&_input]:text-sm [&_label>span:first-child]:text-hb-ink [&_textarea]:min-h-[96px] [&_textarea]:rounded-lg sm:[&_textarea]:text-sm">
          <section className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <SectionHead title="Your details" hint="Name, headline and contact details shown on your page" />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                label="Display name"
                value={draft.full_name}
                onChange={(e) =>
                  setDraft({ ...draft, full_name: e.target.value })
                }
              />
              <Input
                label="Headline"
                value={draft.designation}
                onChange={(e) =>
                  setDraft({ ...draft, designation: e.target.value })
                }
              />
              <Input
                label="Location"
                value={draft.location}
                onChange={(e) =>
                  setDraft({ ...draft, location: e.target.value })
                }
              />
              <Input
                label="Phone"
                value={draft.phone ?? ""}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Email"
                  value={draft.email ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, email: e.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  label="About / bio"
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <SectionHead title="Photos" hint="A wide cover photo behind your name, and a round profile photo" />
            <div className="mt-4 divide-y divide-hb-sand/60 [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
              <MediaPicker
                label="Cover photo"
                hint="Wide photo behind your name (16:7)"
                kind="banner"
                forUserId={adminUserId}
                value={draft.banner_url}
                onChange={(url) => setDraft({ ...draft, banner_url: url })}
              />
              <MediaPicker
                label="Profile photo"
                hint="The round photo. Square works best"
                kind="avatar"
                forUserId={adminUserId}
                value={draft.avatar_url}
                onChange={(url) => setDraft({ ...draft, avatar_url: url })}
              />
            </div>
          </section>

          <section className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <SectionHead title="What shows on your page" hint="Turn parts of your public page on or off" />
            <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
              {LAYOUT_TOGGLES.map((item) => {
                const on = layout[item.key];
                return (
                  <li key={item.key} className="flex items-center justify-between gap-3 border-b border-hb-sand/50 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-hb-ink">{item.label}</p>
                      <p className="truncate text-xs text-stone-500">{item.hint}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={item.label}
                      onClick={() => setLayout((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                      className={`hb-focus relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        on ? "bg-hb-forest" : "bg-stone-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          on ? "translate-x-[22px]" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <SectionHead title="Content" hint="Add text, images, a gallery, a video or a file" />
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["text", "Text"],
                    ["image", "Image"],
                    ["gallery", "Gallery"],
                    ["video", "Video"],
                    ["file", "File"],
                  ] as const
                ).map(([type, label]) => (
                  <Button
                    key={type}
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setBlocks((prev) => [
                        ...prev,
                        {
                          id: `b_${Date.now()}_${type}`,
                          type,
                          title: label,
                          body: type === "text" ? "" : undefined,
                          url: type !== "gallery" && type !== "text" ? "" : undefined,
                          urls:
                            type === "gallery" ? [] : undefined,
                          sort_order: prev.length,
                          visible: true,
                        },
                      ])
                    }
                  >
                    <Plus className="h-3 w-3" />
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {blocks.length === 0 ? (
                <p className="rounded-lg border border-dashed border-hb-sand px-4 py-6 text-center text-sm text-stone-500">
                  <ImageIcon className="mx-auto mb-2 h-5 w-5 text-stone-400" />
                  No content blocks yet. Add an image or text above.
                </p>
              ) : null}
              {blocks.map((block, index) => (
                <div
                  key={block.id}
                  className="rounded-lg border border-hb-sand/70 bg-hb-fog/50 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded bg-white px-2 py-0.5 text-xs font-medium capitalize text-hb-forest ring-1 ring-hb-sand/70">
                      {block.type}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Move up"
                        className="hb-focus grid h-8 w-8 place-items-center rounded-lg border border-hb-sand bg-white text-stone-600 transition-colors hover:bg-hb-fog hover:text-hb-ink"
                        onClick={() =>
                          setBlocks((prev) =>
                            move(prev, index, -1).map((b, i) => ({
                              ...b,
                              sort_order: i,
                            }))
                          )
                        }
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        className="hb-focus grid h-8 w-8 place-items-center rounded-lg border border-hb-sand bg-white text-stone-600 transition-colors hover:bg-hb-fog hover:text-hb-ink"
                        onClick={() =>
                          setBlocks((prev) =>
                            move(prev, index, 1).map((b, i) => ({
                              ...b,
                              sort_order: i,
                            }))
                          )
                        }
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove"
                        className="hb-focus grid h-8 w-8 place-items-center rounded-lg border border-hb-sand bg-white text-hb-danger transition-colors hover:bg-red-50"
                        onClick={() =>
                          setBlocks((prev) =>
                            prev.filter((_, i) => i !== index)
                          )
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Input
                      label="Title"
                      value={block.title}
                      onChange={(e) =>
                        updateBlock(index, { title: e.target.value })
                      }
                    />
                    {block.type === "text" ? (
                      <Textarea
                        label="Body"
                        value={block.body ?? ""}
                        onChange={(e) =>
                          updateBlock(index, { body: e.target.value })
                        }
                      />
                    ) : null}
                    {block.type === "gallery" ? (
                      <BlockUploadButton
                        kind="image"
                        multiple
                        forUserId={adminUserId}
                        label="Upload images"
                        onUploaded={(urls) =>
                          updateBlock(index, { urls: [...(block.urls ?? []), ...urls] })
                        }
                      />
                    ) : null}
                    {block.type === "image" || block.type === "video" ? (
                      <BlockUploadButton
                        kind={block.type}
                        forUserId={adminUserId}
                        label={block.type === "video" ? "Upload MP4/WebM" : "Upload image"}
                        onUploaded={([url]) => updateBlock(index, { url })}
                      />
                    ) : null}
                    {block.type === "gallery" ? (
                      <Textarea
                        label="Image URLs (one per line)"
                        value={(block.urls ?? []).join("\n")}
                        onChange={(e) =>
                          updateBlock(index, {
                            urls: e.target.value
                              .split("\n")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    ) : block.type !== "text" ? (
                      <Input
                        label={
                          block.type === "file"
                            ? "File URL"
                            : block.type === "video"
                              ? "Or YouTube link"
                              : "Or image URL"
                        }
                        value={block.url ?? ""}
                        onChange={(e) =>
                          updateBlock(index, { url: e.target.value })
                        }
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-hb-sand/80 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <SectionHead title="Social links" hint="Shown as icons on your page" />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setLinks((prev) => [
                    ...prev,
                    {
                      id: `s_${Date.now()}`,
                      type: "custom",
                      label: "New link",
                      path: "https://",
                      sort_order: prev.length,
                      visible: true,
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
            <div className="mt-4 space-y-3">
              {links.map((link, index) => (
                <div
                  key={link.id}
                  className="rounded-lg border border-hb-sand/70 bg-hb-fog/50 p-3"
                >
                  <div className="mb-2 flex justify-end gap-1">
                    <button
                      type="button"
                        aria-label="Move up"
                      className="hb-focus grid h-8 w-8 place-items-center rounded-lg border border-hb-sand bg-white text-stone-600 transition-colors hover:bg-hb-fog hover:text-hb-ink"
                      onClick={() =>
                        setLinks((prev) =>
                          move(prev, index, -1).map((l, i) => ({
                            ...l,
                            sort_order: i,
                          }))
                        )
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                        aria-label="Move down"
                      className="hb-focus grid h-8 w-8 place-items-center rounded-lg border border-hb-sand bg-white text-stone-600 transition-colors hover:bg-hb-fog hover:text-hb-ink"
                      onClick={() =>
                        setLinks((prev) =>
                          move(prev, index, 1).map((l, i) => ({
                            ...l,
                            sort_order: i,
                          }))
                        )
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                        aria-label="Remove"
                      className="hb-focus grid h-8 w-8 place-items-center rounded-lg border border-hb-sand bg-white text-hb-danger transition-colors hover:bg-red-50"
                      onClick={() =>
                        setLinks((prev) => prev.filter((_, i) => i !== index))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      label="Label"
                      value={link.label}
                      onChange={(e) =>
                        updateLink(index, { label: e.target.value })
                      }
                    />
                    <Input
                      label="URL"
                      value={link.path}
                      onChange={(e) =>
                        updateLink(index, { path: e.target.value })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 z-10 mt-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hb-sand/80 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_-16px_rgba(26,22,15,0.25)] backdrop-blur">
          <p className="text-sm text-stone-500" role="status">
            {message ?? "Changes show in the preview. Save to publish them."}
          </p>
          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            <Save className="h-4 w-4" />
            {pending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>

      {showPreview ? <PreviewPanel profile={liveProfile} onClose={() => togglePreview(false)} /> : null}
    </div>
    </div>
  );
}

/** Section title + one line of help, used by every editor section. */
function SectionHead({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="min-w-0">
      <h2 className="text-sm font-semibold text-hb-ink">{title}</h2>
      <p className="mt-0.5 text-xs text-stone-500">{hint}</p>
    </div>
  );
}
