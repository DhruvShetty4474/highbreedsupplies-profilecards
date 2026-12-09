import { redirect } from "next/navigation";

/** Old link: Payroll now lives in the Managers hub. */
export default async function PayrollRedirect({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await searchParams;
  // ?month=YYYY-MM → a custom range covering that month.
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    redirect(`/admin/managers/payroll?r=custom&from=${month}-01&to=${month}-${String(last).padStart(2, "0")}`);
  }
  redirect("/admin/managers/payroll");
}
