/**
 * Demo data for previewing the UI with realistic content.
 *
 *   npx tsx scripts/demo-data.ts            # writes .seed/demo.sql and .seed/demo-remove.sql
 *   npx wrangler d1 execute highbreed --remote --file=.seed/demo.sql          # add
 *   npx wrangler d1 execute highbreed --remote --file=.seed/demo-remove.sql   # remove all of it
 *
 * Everything is tagged so it can be removed exactly:
 *   - ids start with "demo_", names start with "Demo ", emails end in ".invalid" (can't receive mail)
 *   - cards use HB900001+ (real numbering is far below), invoices use DEMO/… numbers
 *   - no passwords / sessions: nobody can sign in as a demo user
 *   - counters (card_id, invoice sequence) are never touched
 * Deterministic (fixed seed) and re-runnable: inserts are INSERT OR IGNORE.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const APP_URL = (process.env.APP_URL || "https://highfis.com").replace(/\/$/, "");
const q = (v: string | number | null) =>
  v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`;

// Small deterministic PRNG so every run produces the same data.
let seed = 20261210;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

const NOW = Date.now();
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const daysAgo = (d: number, h = int(9, 20)) => NOW - d * DAY - (24 - h) * 3600_000;

const PRICE = 99_900; // ₹999 incl. GST, in paise
const GST_BP = 1800;

const out: string[] = [];
const tok = (n: number) => `demo${String(n).padStart(4, "0")}${Math.floor(rnd() * 1e9).toString(36)}`;

// ---------- Managers ----------
const managers = [
  { id: "demo_mgr_1", name: "Demo Arjun Mehta", username: "demo_arjun", city: "Mumbai" },
  { id: "demo_mgr_2", name: "Demo Priya Nair", username: "demo_priya", city: "Bengaluru" },
  { id: "demo_mgr_3", name: "Demo Rahul Verma", username: "demo_rahul", city: "Delhi" },
];

function person(id: string, name: string, username: string, role: "manager" | "client", extra: {
  designation: string; location: string; bio: string; phone: string; referred_by?: string | null; created: number;
  views?: number; shares?: number; saves?: number;
}) {
  const email = `${username}@demo.invalid`;
  out.push(
    `INSERT OR IGNORE INTO user (id,name,email,email_verified,created_at,updated_at) VALUES (${q(id)},${q(name)},${q(email)},1,${extra.created},${extra.created});`,
    `INSERT OR IGNORE INTO profiles (user_id,username,full_name,designation,location,bio,phone,email,role,referred_by,stat_reaches,stat_shares,stat_contact_saves,created_at,updated_at) VALUES (` +
      [id, username, name, extra.designation, extra.location, extra.bio, extra.phone, email, role, extra.referred_by ?? null,
        extra.views ?? 0, extra.shares ?? 0, extra.saves ?? 0, iso(extra.created), iso(extra.created)].map(q).join(",") +
      `);`
  );
}

managers.forEach((m, i) => {
  person(m.id, m.name, m.username, "manager", {
    designation: "Sales Manager", location: m.city, bio: "Helps businesses go digital with HighCards.",
    phone: `+91 98${int(10000000, 99999999)}`, created: daysAgo(70 - i * 5), views: int(40, 160), shares: int(5, 30), saves: int(3, 20),
  });
  out.push(
    `INSERT OR IGNORE INTO manager_pay (manager_id,base_salary_paise,commission_per_card_paise,commission_pct_bp) VALUES (${q(m.id)},${[1500000, 1200000, 1000000][i]},${[10000, 7500, 5000][i]},${[200, 300, 0][i]});`
  );
});

// ---------- Batches + cards (HB900001+) ----------
const batches = managers.map((m, i) => ({ id: `demo_batch_${i + 1}`, label: `Demo batch · ${m.city}`, manager: m.id, size: 20 }));
let cardNo = 900000;
const cards: { id: string; manager: string; batch: string; token: string }[] = [];
batches.forEach((b, bi) => {
  out.push(
    `INSERT OR IGNORE INTO card_batches (batch_id,label,quantity,notes,manager_id,created_at) VALUES (${q(b.id)},${q(b.label)},${b.size},'Demo data',${q(b.manager)},${q(iso(daysAgo(65 - bi * 6)))});`
  );
  for (let i = 0; i < b.size; i++) {
    cardNo++;
    const id = `HB${cardNo}`;
    const t = tok(cardNo);
    cards.push({ id, manager: b.manager, batch: b.id, token: t });
    const url = `${APP_URL}/c/${t}`;
    const programmed = i < 14;
    out.push(
      `INSERT OR IGNORE INTO cards (card_id,public_token,nfc_url,qr_url,status,batch_id,manager_id,programming_status,programmed_at,created_at,updated_at) VALUES (` +
        [id, t, url, url, "UNCLAIMED", b.id, b.manager, programmed ? "PROGRAMMED" : "UNPROGRAMMED", programmed ? iso(daysAgo(60 - bi * 6)) : null,
          iso(daysAgo(65 - bi * 6)), iso(daysAgo(65 - bi * 6))].map(q).join(",") + `);`
    );
  }
});
// One unassigned demo card so "No manager" rows have something.
cardNo++;
{
  const t = tok(cardNo);
  const url = `${APP_URL}/c/${t}`;
  out.push(`INSERT OR IGNORE INTO cards (card_id,public_token,nfc_url,qr_url,status,programming_status,created_at,updated_at) VALUES (${q(`HB${cardNo}`)},${q(t)},${q(url)},${q(url)},'UNCLAIMED','UNPROGRAMMED',${q(iso(daysAgo(20)))},${q(iso(daysAgo(20)))});`);
}

// ---------- Customers, activations, paid orders ----------
const first = ["Aisha", "Rohan", "Meera", "Kabir", "Sana", "Vikram", "Neha", "Aditya", "Isha", "Karan", "Pooja", "Siddharth", "Tara", "Nikhil", "Riya", "Dev", "Anaya", "Yash"];
const last = ["Kapoor", "Iyer", "Shah", "Reddy", "Khan", "Desai", "Gupta", "Menon", "Patel", "Bose", "Joshi", "Rao"];
const roles = ["Founder", "Architect", "Interior Designer", "Real Estate Consultant", "Photographer", "Chartered Accountant", "Fitness Coach", "Doctor", "Lawyer", "Marketing Lead"];
const cities = ["Mumbai", "Pune", "Bengaluru", "Delhi", "Hyderabad", "Chennai", "Ahmedabad", "Kochi"];

let invoice = 0;
let orderN = 0;
const customers: string[] = [];
first.forEach((f, i) => {
  const mgrIdx = i % 4 === 3 ? -1 : i % 3; // every 4th has no manager
  const mgr = mgrIdx >= 0 ? managers[mgrIdx].id : null;
  const id = `demo_cust_${i + 1}`;
  const name = `Demo ${f} ${pick(last)}`;
  const username = `demo_${f.toLowerCase()}${i + 1}`;
  const joined = int(1, 58);
  customers.push(id);
  person(id, name, username, "client", {
    designation: pick(roles), location: pick(cities), bio: `${pick(roles)} based in ${pick(cities)}.`,
    phone: `+91 9${int(100000000, 999999999)}`, referred_by: mgr, created: daysAgo(joined),
    views: int(5, 420), shares: int(0, 60), saves: int(0, 45),
  });

  // Card for this customer: from their manager's batch, else the unassigned card for the first one.
  const card = mgr ? cards.find((c) => c.manager === mgr && !(c as { used?: boolean }).used) : undefined;
  if (!card) return;
  (card as { used?: boolean }).used = true;

  // 12 paid (active), 3 cash waiting (reserved), rest registered-not-paid.
  const state = i < 12 ? "paid" : i < 15 ? "cash" : "reserved";
  const reservedAt = daysAgo(Math.max(joined - 1, 0));
  orderN++;
  const orderId = `demo_order_${orderN}`;
  const method = state === "cash" || i % 3 === 0 ? "CASH" : "UPI";
  if (state === "paid") {
    invoice++;
    const paidAt = daysAgo(Math.max(joined - int(0, 2), 0));
    out.push(
      `UPDATE cards SET status='ACTIVE', user_id=${q(id)}, reserved_at=${q(iso(reservedAt))}, activated_at=${q(iso(paidAt))}, updated_at=${q(iso(paidAt))} WHERE card_id=${q(card.id)} AND status='UNCLAIMED';`,
      `INSERT OR IGNORE INTO orders (id,user_id,card_id,manager_id,status,method,amount_paise,gst_rate_bp,customer_name,customer_phone,customer_email,customer_address,terms_accepted_at,cash_approved_by,invoice_no,paid_at,created_at,updated_at) VALUES (` +
        [orderId, id, card.id, mgr, "PAID", method, PRICE, GST_BP, name, "+91 9000000000", `${username}@demo.invalid`, `${pick(cities)}, India`, iso(reservedAt),
          method === "CASH" ? mgr : null, `DEMO/2026-27/${String(invoice).padStart(4, "0")}`, iso(paidAt), iso(reservedAt), iso(paidAt)].map(q).join(",") + `);`
    );
  } else {
    out.push(`UPDATE cards SET status='RESERVED', user_id=${q(id)}, reserved_at=${q(iso(NOW - int(1, 20) * 3600_000))} WHERE card_id=${q(card.id)} AND status='UNCLAIMED';`);
    if (state === "cash") {
      out.push(
        `INSERT OR IGNORE INTO orders (id,user_id,card_id,manager_id,status,method,amount_paise,gst_rate_bp,customer_name,customer_phone,customer_email,customer_address,terms_accepted_at,created_at,updated_at) VALUES (` +
          [orderId, id, card.id, mgr, "PENDING", "CASH", PRICE, GST_BP, name, "+91 9000000000", `${username}@demo.invalid`, `${pick(cities)}, India`, iso(reservedAt), iso(reservedAt), iso(reservedAt)].map(q).join(",") + `);`
      );
    }
  }
});

// A couple of blocked cards.
for (const c of cards.filter((c) => !(c as { used?: boolean }).used).slice(-2)) {
  out.push(`UPDATE cards SET status='BLOCKED', blocked_at=${q(iso(daysAgo(5)))} WHERE card_id=${q(c.id)} AND status='UNCLAIMED';`);
}

// ---------- Leads ----------
const leadNames = ["Ananya", "Harsh", "Zoya", "Manav", "Ira", "Kunal", "Sneha", "Arnav", "Diya", "Varun"];
for (let i = 1; i <= 30; i++) {
  const owner = pick(customers.slice(0, 12));
  const n = pick(leadNames);
  out.push(
    `INSERT OR IGNORE INTO leads (id,cardholder_user_id,visitor_name,visitor_email,visitor_phone,visitor_note,created_at) VALUES (` +
      [`demo_lead_${i}`, owner, `Demo ${n} ${pick(last)}`, `${n.toLowerCase()}${i}@demo.invalid`, `+91 8${int(100000000, 999999999)}`,
        pick(["Met at the expo", "Wants a quote", "Follow up next week", null]), iso(daysAgo(int(0, 40)))].map(q).join(",") + `);`
  );
}

// ---------- Code requests (Needs attention / Requests page) ----------
const unclaimed = cards.filter((c) => !(c as { used?: boolean }).used);
[0, 1].forEach((k) => {
  const c = unclaimed[k];
  out.push(
    `INSERT OR IGNORE INTO code_requests (id,card_id,manager_id,status,created_at) VALUES (${q(`demo_req_${k + 1}`)},${q(c.id)},${q(c.manager)},'PENDING',${q(iso(NOW - (k + 2) * 3600_000))});`
  );
});

// ---------- Removal (exact; children first) ----------
const remove = [
  "DELETE FROM code_requests WHERE id LIKE 'demo\\_%' ESCAPE '\\';",
  "DELETE FROM leads WHERE id LIKE 'demo\\_%' ESCAPE '\\';",
  "DELETE FROM orders WHERE id LIKE 'demo\\_%' ESCAPE '\\';",
  "DELETE FROM card_programming_logs WHERE card_id BETWEEN 'HB900001' AND 'HB900999';",
  "DELETE FROM cards WHERE card_id BETWEEN 'HB900001' AND 'HB900999';",
  "DELETE FROM card_batches WHERE batch_id LIKE 'demo\\_%' ESCAPE '\\';",
  "DELETE FROM manager_pay WHERE manager_id LIKE 'demo\\_%' ESCAPE '\\';",
  // Real customers can't be referred by demo managers, but clear it just in case.
  "UPDATE profiles SET referred_by = NULL WHERE referred_by LIKE 'demo\\_%' ESCAPE '\\' AND user_id NOT LIKE 'demo\\_%' ESCAPE '\\';",
  "DELETE FROM profiles WHERE user_id LIKE 'demo\\_%' ESCAPE '\\';",
  "DELETE FROM user WHERE id LIKE 'demo\\_%' ESCAPE '\\';",
];

mkdirSync(".seed", { recursive: true });
writeFileSync(".seed/demo.sql", out.join("\n") + "\n");
writeFileSync(".seed/demo-remove.sql", remove.join("\n") + "\n");
console.log(`Wrote .seed/demo.sql (${out.length} statements) and .seed/demo-remove.sql`);
