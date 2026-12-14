import { MessageCircle, Phone, Mail, Pencil, QrCode } from "lucide-react";
import type { ReactNode } from "react";

/**
 * "What paper can't do": six cards, each with a small live-looking visual that
 * reacts on hover (CSS only, via group-hover).
 */
const ITEMS: { title: string; body: string; visual: ReactNode; wide?: boolean }[] = [
  {
    title: "Saved in one tap",
    body: "Their phone gets your name, number, email and photo as a contact. No typing.",
    wide: true,
    visual: (
      <div className="relative mx-auto w-full max-w-[300px]">
        <div className="rounded-2xl bg-white p-4 shadow-md ring-1 ring-hb-ink/5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-hb-forest font-display text-white">YN</span>
            <span><span className="block font-semibold">Your Name</span><span className="text-xs text-stone-500">+91 98xxx xxxxx</span></span>
          </div>
        </div>
        <span className="absolute -bottom-4 right-4 rounded-full bg-hb-ink px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-105">
          Saved to contacts ✓
        </span>
      </div>
    ),
  },
  {
    title: "Leads come back to you",
    body: "Visitors leave their name and number. Every lead lands in your dashboard.",
    visual: (
      <div className="mx-auto w-full max-w-[240px] space-y-2">
        {["Ananya R.", "Karan M.", "Dr. Iyer"].map((n, i) => (
          <div
            key={n}
            className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-hb-ink/5 transition-transform duration-500 group-hover:translate-x-2"
            style={{ transitionDelay: `${i * 70}ms` }}
          >
            <span className="h-2 w-2 rounded-full bg-hb-forest" />
            {n}
            <span className="ml-auto text-xs text-stone-400">{["2m", "18m", "1h"][i]}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "Call. WhatsApp. Done.",
    body: "Big buttons for call, WhatsApp, email and every link you add.",
    visual: (
      <div className="flex justify-center gap-3">
        {[Phone, MessageCircle, Mail].map((I, i) => (
          <span
            key={i}
            className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-hb-forest shadow-sm ring-1 ring-hb-ink/5 transition-[transform,background-color,color] duration-500 group-hover:-translate-y-2 group-hover:bg-hb-forest group-hover:text-white"
            style={{ transitionDelay: `${i * 70}ms` }}
          >
            <I className="h-6 w-6" />
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "QR for every other phone",
    body: "No NFC? They scan the back of the card and land on the same page.",
    visual: (
      <div className="relative mx-auto grid h-28 w-28 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-hb-ink/5">
        <QrCode className="h-16 w-16 text-hb-ink" strokeWidth={1.4} />
        <span className="absolute inset-x-3 top-3 h-0.5 rounded bg-hb-forest/70 opacity-0 group-hover:animate-[hb-scan_1.4s_ease-in-out_infinite] group-hover:opacity-100" />
      </div>
    ),
  },
  {
    title: "Edit it, it's live",
    body: "New number or new role? Save and it's updated. No reprinting.",
    visual: (
      <div className="mx-auto w-full max-w-[240px] rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-hb-ink/5">
        <span className="text-xs text-stone-500">Role</span>
        <div className="mt-1 flex items-center rounded-lg bg-hb-fog px-3 py-2 ring-1 ring-hb-sand">
          <span className="relative h-5 flex-1 overflow-hidden">
            <span className="absolute inset-0 transition-transform duration-500 group-hover:-translate-y-full">Manager</span>
            <span className="absolute inset-0 translate-y-full font-medium text-hb-forest transition-transform duration-500 group-hover:translate-y-0">Founder</span>
          </span>
          <Pencil className="h-3.5 w-3.5 text-stone-400" />
        </div>
      </div>
    ),
  },
  {
    title: "Know what works",
    body: "Views, shares and saved contacts, counted for you.",
    wide: true,
    visual: (
      <div className="mx-auto flex h-28 w-full max-w-[320px] items-end gap-2">
        {[35, 55, 40, 70, 60, 85, 100].map((h, i) => (
          <span
            key={i}
            className="flex-1 origin-bottom rounded-t-md bg-hb-forest/25 transition-[transform,background-color] duration-500 group-hover:bg-hb-forest"
            style={{ height: `${h}%`, transitionDelay: `${i * 40}ms` }}
          />
        ))}
      </div>
    ),
  },
];

export function FeatureGrid() {
  return (
    <ul data-reveal className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {ITEMS.map((f) => (
        <li
          key={f.title}
          data-reveal-item
          className={`group flex flex-col overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-hb-ink/[0.07] transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-35px_rgba(6,38,29,0.45)] ${f.wide ? "lg:col-span-2" : ""}`}
        >
          <div className="grid h-48 place-items-center bg-[radial-gradient(90%_90%_at_50%_20%,#F6F1E7_0%,#ffffff_75%)] px-6">{f.visual}</div>
          <div className="p-6 pt-2 sm:p-7 sm:pt-2">
            <h3 className="font-display text-2xl tracking-tight sm:text-3xl">{f.title}</h3>
            <p className="mt-2 max-w-md text-stone-600">{f.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
