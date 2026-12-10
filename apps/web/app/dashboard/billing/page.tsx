"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Image as ImageIcon, Loader2, MessageCircle, Rocket, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataCard, PageHeader, StatCard } from "@/components/dashboard";
import { CheckoutDialog } from "@/components/billing/checkout-dialog";
import { useAuth } from "@/context/auth-context";
import api from "@/lib/api";
import { apiError, rs, waLink } from "@/lib/booking";
import { cn } from "@/lib/utils";

const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
const monthName = (p: string) => (p ? new Date(`${p}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : "");
const title = (i: any) => (i.kind === "boost" ? `Boost · ${i.propertyTitle || ""}` : `Commission · ${monthName(i.period)}`);
const STATE: Record<string, [string, string]> = {
  unpaid: ["Unpaid", "bg-amber-50 text-amber-800"],
  submitted: ["Being checked", "bg-sky-50 text-sky-800"],
  paid: ["Paid", "bg-emerald-50 text-emerald-800"],
  rejected: ["Payment not found", "bg-rose-50 text-rose-700"],
  void: ["Cancelled", "bg-slate-100 text-slate-600"],
};

/** Commission invoices and boosts — the owner's side, or the admin's collection desk. */
export default function BillingPage() {
  const { user } = useAuth();
  if (!user) return null;
  return user.role === "ADMIN" ? <AdminBilling /> : <OwnerBilling />;
}

/* ───────────────────────── owner ───────────────────────── */

function OwnerBilling() {
  const [d, setD] = useState<any>(null);
  const [paying, setPaying] = useState<any>(null);
  const [busy, setBusy] = useState("");
  const load = useCallback(() => {
    api.get("/billing/mine").then((r) => setD(r.data)).catch((e) => toast.error(apiError(e)));
  }, []);
  useEffect(load, [load]);

  const buy = async (planId: string, propertyId: string) => {
    setBusy(planId + propertyId);
    try {
      const inv = (await api.post(`/billing/boosts/${planId}/buy`, { propertyId })).data;
      if (inv.status === "paid") toast.success("Boost started.");
      else setPaying(inv);
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy("");
    }
  };

  if (!d) return <div className="grid min-h-[40vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-5">
      <PageHeader title="Billing" description="Commission on completed online stays, boosts, and how to pay." />
      {d.billingHold && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-[14px] text-rose-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          Online bookings on your guest houses are paused because commission is overdue. Pay the invoice below — bookings resume as soon as it is verified.
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard icon={Wallet} label="Your plan" value={d.plan} />
        <StatCard icon={Wallet} label="Commission" value={d.commissionPercent ? `${d.commissionPercent}%` : "0%"} tone={d.commissionPercent ? "neutral" : "success"} />
        <StatCard icon={Wallet} label="To pay" value={rs(d.balance)} tone={d.balance ? "warning" : "success"} />
        <StatCard icon={Wallet} label="This month so far" value={rs(d.thisMonth.amount)} />
      </div>
      {d.commissionPercent > 0 && (
        <p className="text-[13.5px] text-muted-foreground">
          {d.commissionPercent}% is charged only on online stays that are completed, invoiced on the 3rd of each month. Phone bookings you add yourself and no-shows carry no commission.{" "}
          <Link href="/packages" className="font-semibold text-primary">Lower it with a plan →</Link>
        </p>
      )}

      <DataCard>
        <h3 className="text-[16px] font-bold">Invoices</h3>
        {d.invoices.length === 0 ? (
          <p className="mt-2 text-[14px] text-muted-foreground">No invoices yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {d.invoices.map((i: any) => (
              <li key={i._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block text-[14.5px] font-semibold">{title(i)}</span>
                  <span className="block text-[12.5px] text-muted-foreground">{i.number} · due {fmtDate(i.dueDate)}{i.overdue ? " · overdue" : ""}{i.rejectionReason && i.status === "rejected" ? ` · ${i.rejectionReason}` : ""}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{rs(i.amount)}</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", STATE[i.status]?.[1])}>{STATE[i.status]?.[0] ?? i.status}</span>
                  {["unpaid", "rejected"].includes(i.status) && <Button size="sm" onClick={() => setPaying(i)}>Pay</Button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DataCard>

      {d.thisMonth.items.length > 0 && (
        <DataCard>
          <h3 className="text-[16px] font-bold">Completed stays not invoiced yet</h3>
          <ul className="mt-2 divide-y divide-border text-[14px]">
            {d.thisMonth.items.map((b: any) => (
              <li key={b.ref} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{b.guestName} · {b.listing} · {b.dates}</span>
                <span className="text-muted-foreground">{rs(b.total)} × {b.percent}% = <strong className="text-foreground">{rs(b.amount)}</strong></span>
              </li>
            ))}
          </ul>
        </DataCard>
      )}

      <DataCard>
        <h3 className="flex items-center gap-1.5 text-[16px] font-bold"><Rocket className="h-4 w-4 text-primary" /> Boost a guest house</h3>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">Top of city: above the others in its city and area, with a Featured tag. Homepage: in the “Featured guest houses” row. A boost starts when the payment is verified.</p>
        <div className="mt-3 space-y-4">
          {d.listings.filter((l: any) => l.status === "approved").map((l: any) => (
            <div key={l._id} className="rounded-xl border border-border p-3">
              <p className="text-[14.5px] font-semibold">{l.title}</p>
              <p className="text-[12.5px] text-muted-foreground">
                {l.top ? `Top of city until ${fmtDate(l.top)}` : "Not boosted"}{l.home ? ` · Homepage until ${fmtDate(l.home)}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {d.boostPlans.map((p: any) => (
                  <Button key={p._id} size="sm" variant={p.highlight ? "default" : "outline"} disabled={!!busy} onClick={() => buy(p._id, l._id)}>
                    {busy === p._id + l._id && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}
                    {p.name} · {rs(p.price)}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DataCard>

      <CheckoutDialog
        invoice={paying ? { _id: paying._id, invoiceNumber: paying.number, planName: title(paying), amount: paying.amount } : null}
        onClose={() => setPaying(null)}
        onSubmitted={load}
        onPay={(p) => api.post(`/billing/invoices/${paying._id}/payment`, p)}
        doneText="We will verify the payment shortly — usually the same day."
      />
    </div>
  );
}

/* ───────────────────────── admin ───────────────────────── */

function AdminBilling() {
  const [tab, setTab] = useState("submitted");
  const [sum, setSum] = useState<any>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [follow, setFollow] = useState<any[] | null>(null);
  const [boosts, setBoosts] = useState<any[] | null>(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    api.get("/billing/admin/summary").then((r) => setSum(r.data)).catch(() => undefined);
    if (tab === "follow") api.get("/billing/admin/follow-ups").then((r) => setFollow(r.data)).catch((e) => toast.error(apiError(e)));
    else if (tab === "boosts") api.get("/billing/admin/boosts").then((r) => setBoosts(r.data)).catch((e) => toast.error(apiError(e)));
    else api.get("/billing/admin/invoices", { params: { status: tab } }).then((r) => setRows(r.data.items)).catch((e) => toast.error(apiError(e)));
  }, [tab]);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>, ok: string, key: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(ok);
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy("");
    }
  };
  const lastMonth = (() => {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 1);
    return d.toISOString().slice(0, 7);
  })();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing"
        description="Verify owner payments, chase what is overdue, and set boost prices."
        actions={<Button variant="outline" disabled={!!busy} onClick={() => act(() => api.post("/billing/admin/generate", { period: lastMonth }), `Commission for ${monthName(lastMonth)} issued.`, "gen")}>Bill {monthName(lastMonth)}</Button>}
      />
      {sum && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatCard icon={Wallet} label="To verify" value={`${sum.verify.n} · ${rs(sum.verify.amount)}`} tone={sum.verify.n ? "warning" : "neutral"} />
          <StatCard icon={Wallet} label="Overdue" value={`${sum.overdue.n} · ${rs(sum.overdue.amount)}`} tone={sum.overdue.n ? "danger" : "neutral"} />
          <StatCard icon={Wallet} label="Outstanding" value={rs(sum.outstanding.amount)} />
          <StatCard icon={Wallet} label="Collected this month" value={rs(sum.collected.amount)} tone="success" />
          <StatCard icon={Wallet} label="Paused owners" value={sum.holds} tone={sum.holds ? "danger" : "neutral"} />
        </div>
      )}
      <div className="no-scrollbar flex gap-1 overflow-x-auto">
        {[["submitted", "To verify"], ["follow", "Follow-ups"], ["open", "Unpaid"], ["all", "All invoices"], ["boosts", "Boost prices"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k as string)} className={cn("shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold", tab === k ? "bg-primary text-white" : "bg-background ring-1 ring-border")}>{l}</button>
        ))}
      </div>

      {tab === "follow" ? (
        !follow ? <Spin /> : follow.length === 0 ? <DataCard><p className="py-6 text-center text-muted-foreground">Nothing to chase today.</p></DataCard> : (
          <div className="space-y-2">
            {follow.map((f) => (
              <DataCard key={f.kind + f.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold">{f.title}</span>
                    <span className="block text-[13px] text-muted-foreground">{f.ownerName}{f.phone ? ` · ${f.phone}` : ""}{f.amount ? ` · ${rs(f.amount)}` : ""}{f.note ? ` · “${f.note}”` : ""}</span>
                  </span>
                  {f.whatsapp && (
                    <Button asChild size="sm" variant="outline" onClick={() => f.kind !== "dispute" && f.kind.startsWith("over") && api.patch(`/billing/admin/invoices/${f.id}`, { reminded: true }).catch(() => undefined)}>
                      <a href={waLink(f.whatsapp, f.message)} target="_blank" rel="noopener"><MessageCircle className="mr-1 h-3.5 w-3.5" /> WhatsApp</a>
                    </Button>
                  )}
                </div>
              </DataCard>
            ))}
          </div>
        )
      ) : tab === "boosts" ? (
        !boosts ? <Spin /> : (
          <DataCard>
            <ul className="divide-y divide-border">
              {[...boosts, { _id: "", name: "", placement: "top", days: 7, price: 0, isActive: true }].map((b) => <BoostRow key={b._id || "new"} row={b} onSaved={load} />)}
            </ul>
          </DataCard>
        )
      ) : !rows ? <Spin /> : rows.length === 0 ? (
        <DataCard><p className="py-6 text-center text-muted-foreground">No invoices here.</p></DataCard>
      ) : (
        <div className="space-y-2">
          {rows.map((i) => (
            <DataCard key={i._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-[14.5px] font-semibold">{title(i)} · {rs(i.amount)}</span>
                  <span className="block text-[13px] text-muted-foreground">{i.number} · {i.owner?.name || i.ownerName} {i.owner?.phone ? `· ${i.owner.phone}` : ""} · due {fmtDate(i.dueDate)}{i.overdue ? " · overdue" : ""}</span>
                  {i.paymentMethod && <span className="block text-[13px]">Paid via {i.paymentMethod}{i.paymentNote ? ` · ${i.paymentNote}` : ""}</span>}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", STATE[i.status]?.[1])}>{STATE[i.status]?.[0]}</span>
                  {i.proofUrl && <Button asChild size="sm" variant="outline"><a href={i.proofUrl} target="_blank" rel="noopener"><ImageIcon className="mr-1 h-3.5 w-3.5" /> Screenshot</a></Button>}
                  {i.status === "submitted" && (
                    <>
                      <Button size="sm" disabled={!!busy} onClick={() => act(() => api.post(`/billing/admin/invoices/${i._id}/approve`), "Verified.", i._id)}>Verify</Button>
                      <Button size="sm" variant="outline" disabled={!!busy} onClick={() => { const r = prompt("What is wrong with the payment?"); if (r !== null) act(() => api.post(`/billing/admin/invoices/${i._id}/reject`, { reason: r }), "The owner has been told.", i._id); }}>Not found</Button>
                    </>
                  )}
                  {["unpaid", "rejected"].includes(i.status) && (
                    <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => { const r = prompt("Cancel this invoice? Note (optional)"); if (r !== null) act(() => api.post(`/billing/admin/invoices/${i._id}/void`, { note: r }), "Cancelled.", i._id); }}>Cancel</Button>
                  )}
                </span>
              </div>
            </DataCard>
          ))}
        </div>
      )}
    </div>
  );
}

function BoostRow({ row, onSaved }: { row: any; onSaved: () => void }) {
  const [r, setR] = useState(row);
  const save = async () => {
    try {
      if (r._id) await api.put(`/billing/admin/boosts/${r._id}`, r);
      else await api.post("/billing/admin/boosts", r);
      toast.success("Saved.");
      onSaved();
    } catch (e) {
      toast.error(apiError(e));
    }
  };
  const f = "h-9 rounded-lg border border-input bg-background px-2 text-[14px]";
  return (
    <li className="flex flex-wrap items-center gap-2 py-2.5">
      <input className={cn(f, "w-56")} placeholder="Name, e.g. Top of city · 7 days" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} />
      <select className={f} value={r.placement} onChange={(e) => setR({ ...r, placement: e.target.value })}>
        <option value="top">Top of city</option>
        <option value="home">Homepage</option>
      </select>
      <input className={cn(f, "w-20")} inputMode="numeric" value={r.days} onChange={(e) => setR({ ...r, days: Number(e.target.value.replace(/\D/g, "")) || 1 })} /> days
      <input className={cn(f, "w-28")} inputMode="numeric" value={r.price} onChange={(e) => setR({ ...r, price: Number(e.target.value.replace(/\D/g, "")) || 0 })} /> Rs
      <label className="inline-flex items-center gap-1 text-[13px]"><input type="checkbox" checked={r.isActive !== false} onChange={(e) => setR({ ...r, isActive: e.target.checked })} /> On</label>
      <Button size="sm" onClick={save} disabled={!r.name}>{r._id ? "Save" : "Add"}</Button>
      {r._id && <Button size="sm" variant="ghost" onClick={() => api.delete(`/billing/admin/boosts/${r._id}`).then(onSaved)}>Remove</Button>}
    </li>
  );
}

function Spin() {
  return <div className="grid min-h-[20vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
}
