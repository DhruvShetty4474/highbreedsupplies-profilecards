import { eq } from "drizzle-orm";
import { PrintButton } from "@/components/invoice/print-button";
import { getDb, schema } from "@/db";
import { getSessionProfile } from "@/lib/auth";
import { amountInWords } from "@/lib/num-words";
import { formatInr, priceBreakup } from "@/lib/orders";
import { isAdminRole } from "@/lib/roles";
import { getSettings } from "@/lib/settings";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tax Invoice" };

const STATES: Record<string, string> = {
  "27": "MAHARASHTRA", "24": "GUJARAT", "29": "KARNATAKA", "07": "DELHI", "33": "TAMIL NADU",
  "36": "TELANGANA", "09": "UTTAR PRADESH", "19": "WEST BENGAL", "08": "RAJASTHAN", "23": "MADHYA PRADESH",
  "30": "GOA", "32": "KERALA", "06": "HARYANA", "03": "PUNJAB", "37": "ANDHRA PRADESH",
};

function d(iso: string | null | undefined) {
  if (!iso) return "—";
  const x = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  return `${String(x.getUTCDate()).padStart(2, "0")}.${String(x.getUTCMonth() + 1).padStart(2, "0")}.${x.getUTCFullYear()}`;
}

/** GST tax invoice for a paid order (customer, their manager, admins). Print → Save as PDF. */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getSessionProfile();
  if (!viewer) redirect(`/login?next=/invoice/${encodeURIComponent(id)}`);

  const db = getDb();
  const order = await db.select().from(schema.orders).where(eq(schema.orders.id, id)).get();
  const allowed =
    order &&
    (isAdminRole(viewer.role) || order.user_id === viewer.user_id || order.manager_id === viewer.user_id);
  if (!order || !allowed || order.status !== "PAID" || !order.invoice_no) notFound();

  const s = await getSettings(db);
  const b = priceBreakup(order.amount_paise, order.gst_rate_bp);
  const sellerState = s.seller_gstin.slice(0, 2) || "27";
  const buyerState = order.customer_gstin?.slice(0, 2) || sellerState;
  const interState = sellerState !== buyerState;
  const rate = order.gst_rate_bp / 100;
  const half = Math.floor(b.tax / 2);
  const pan = s.seller_gstin ? s.seller_gstin.slice(2, 12) : "";
  const cell = "border border-black px-2 py-1.5 align-top";
  const num = `${cell} text-right whitespace-nowrap`;

  return (
    <main className="min-h-dvh bg-hb-fog px-3 py-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[860px] items-center justify-between gap-3 print:hidden">
        <Link href="/go" className="inline-flex min-h-11 items-center font-semibold text-hb-forest underline-offset-4 hover:underline">
          ← Back
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[860px] bg-white p-5 text-[13px] leading-snug text-black shadow-soft sm:p-10 print:p-0 print:shadow-none">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/highbreed-logo.png" alt="HIGHBREED SUPPLIES" className="h-16 w-auto" />
          <div className="text-right">
            <p className="text-lg font-bold">Tax Invoice/Bill of Supply/Cash Memo</p>
            <p>(Original for Recipient)</p>
          </div>
        </header>

        {/* Parties */}
        <section className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="font-bold">Sold By :</p>
            <p>{s.seller_name}</p>
            {s.seller_address ? <p className="whitespace-pre-line">{s.seller_address}</p> : null}
            <p>IN</p>
            {pan ? (
              <p className="mt-3">
                <b>PAN No:</b> {pan}
              </p>
            ) : null}
            {s.seller_gstin ? (
              <p>
                <b>GST Registration No:</b> {s.seller_gstin}
              </p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <p className="font-bold">Billing Address :</p>
            <p>{order.customer_name}</p>
            {order.customer_address ? <p className="whitespace-pre-line">{order.customer_address}</p> : null}
            <p>IN</p>
            {order.customer_phone ? <p>{order.customer_phone}</p> : null}
            {order.customer_email ? <p>{order.customer_email}</p> : null}
            {order.customer_gstin ? (
              <p>
                <b>GST Registration No:</b> {order.customer_gstin}
              </p>
            ) : null}
            <p>
              <b>State/UT Code:</b> {buyerState}
            </p>
            <p className="mt-2">
              <b>Place of supply:</b> {STATES[buyerState] ?? buyerState}
            </p>
          </div>
        </section>

        <section className="mt-6 grid gap-2 sm:grid-cols-2">
          <div>
            <p>
              <b>Order Number:</b> {order.id}
            </p>
            <p>
              <b>Order Date:</b> {d(order.created_at)}
            </p>
            <p>
              <b>Payment Mode:</b> {order.method === "UPI" ? "UPI" : "Cash"}
            </p>
          </div>
          <div className="sm:text-right">
            <p>
              <b>Invoice Number :</b> {order.invoice_no}
            </p>
            <p>
              <b>Invoice Date :</b> {d(order.paid_at)}
            </p>
          </div>
        </section>

        {/* Items */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead className="bg-neutral-300 text-left text-[12px] font-bold">
              <tr>
                <th className={cell}>Sl. No</th>
                <th className={cell}>Description</th>
                <th className={cell}>Unit Price</th>
                <th className={cell}>Discount</th>
                <th className={cell}>Qty</th>
                <th className={cell}>Net Amount</th>
                <th className={cell}>Tax Rate</th>
                <th className={cell}>Tax Type</th>
                <th className={cell}>Tax Amount</th>
                <th className={cell}>Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {interState ? (
                <tr>
                  <td className={cell}>1</td>
                  <td className={cell}>
                    HIGHBREED NFC HighCard (digital business card) | {order.card_id}
                    <br />
                    HSN:{s.hsn_code}
                  </td>
                  <td className={num}>{formatInr(b.taxable)}</td>
                  <td className={num}>₹0.00</td>
                  <td className={num}>1</td>
                  <td className={num}>{formatInr(b.taxable)}</td>
                  <td className={num}>{rate}%</td>
                  <td className={cell}>IGST</td>
                  <td className={num}>{formatInr(b.tax)}</td>
                  <td className={num}>{formatInr(b.total)}</td>
                </tr>
              ) : (
                <>
                  <tr>
                    <td className={cell} rowSpan={2}>1</td>
                    <td className={cell} rowSpan={2}>
                      HIGHBREED NFC HighCard (digital business card) | {order.card_id}
                      <br />
                      HSN:{s.hsn_code}
                    </td>
                    <td className={num} rowSpan={2}>{formatInr(b.taxable)}</td>
                    <td className={num} rowSpan={2}>₹0.00</td>
                    <td className={num} rowSpan={2}>1</td>
                    <td className={num} rowSpan={2}>{formatInr(b.taxable)}</td>
                    <td className={num}>{rate / 2}%</td>
                    <td className={cell}>CGST</td>
                    <td className={num}>{formatInr(half)}</td>
                    <td className={num} rowSpan={2}>{formatInr(b.total)}</td>
                  </tr>
                  <tr>
                    <td className={num}>{rate / 2}%</td>
                    <td className={cell}>SGST</td>
                    <td className={num}>{formatInr(b.tax - half)}</td>
                  </tr>
                </>
              )}
              <tr className="font-bold">
                <td className={cell} colSpan={8}>TOTAL:</td>
                <td className={`${num} bg-neutral-300`}>{formatInr(b.tax)}</td>
                <td className={`${num} bg-neutral-300`}>{formatInr(b.total)}</td>
              </tr>
              <tr>
                <td className={cell} colSpan={10}>
                  <p className="font-bold">Amount in Words:</p>
                  <p className="font-bold">{amountInWords(b.total)}</p>
                </td>
              </tr>
              <tr>
                <td className={`${cell} text-right`} colSpan={10}>
                  <p className="font-bold">For {s.seller_name}:</p>
                  <div className="h-14" />
                  <p className="font-bold">Authorized Signatory</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2">Whether tax is payable under reverse charge - No</p>
        <p className="mt-6 text-center text-[11px] text-neutral-500">
          This is a computer-generated invoice. All rights reserved under HIGHBREED SUPPLIES.
        </p>
      </article>
    </main>
  );
}
