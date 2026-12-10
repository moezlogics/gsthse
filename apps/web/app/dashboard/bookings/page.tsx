"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BedDouble, BellRing, DoorOpen, Wallet, CalendarDays, Check, ExternalLink, Image as ImageIcon, Loader2, MessageCircle, Pencil, Phone, Plus, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataCard, PageHeader, StatCard } from "@/components/dashboard";
import { useAuth } from "@/context/auth-context";
import api from "@/lib/api";
import {
  ACTION_LABEL, apiError, bookingApi, fmtDay, rs, STATUS_LABEL, STATUS_TONE, timeLeft, waLink,
  type Booking, type BookingStatus, type ManagedListing,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "requests", label: "Requests" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
] as const;

const input = "h-11 w-full rounded-xl border border-input bg-background px-3 text-[14px] outline-none focus:border-primary";

/**
 * Every booking for the owner's guest houses (all of them, for an admin):
 * requests to answer first, then who is coming, then the past. Each card has
 * the next step as one button, and Call / WhatsApp to the guest.
 */
export default function BookingsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const sp = useSearchParams();
  const [tab, setTab] = useState<string>(sp.get("tab") || "requests");
  const [q, setQ] = useState(sp.get("q") || "");
  const [propertyId, setPropertyId] = useState("");
  const [data, setData] = useState<{ items: Booking[]; total: number; pages: number } | null>(null);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof bookingApi.stats>> | null>(null);
  const [listings, setListings] = useState<ManagedListing[]>([]);
  const [busy, setBusy] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);

  const load = useCallback(() => {
    bookingApi
      .list({ tab: q ? "all" : tab, q: q || undefined, page, propertyId: propertyId || undefined })
      .then(setData)
      .catch((e) => toast.error(apiError(e)));
    bookingApi.stats(propertyId || undefined).then(setStats).catch(() => undefined);
  }, [tab, q, page, propertyId]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    bookingApi.listings().then((r) => setListings(r.items)).catch(() => undefined);
  }, []);
  // Requests: on the first visit with nothing waiting, show what is coming instead.
  useEffect(() => {
    if (stats && tab === "requests" && stats.requests === 0 && !sp.get("tab") && stats.upcoming > 0) setTab("upcoming");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats?.requests]);

  const act = async (b: Booking, status: BookingStatus) => {
    let note = "";
    if (status === "declined" || status === "cancelled") {
      const r = prompt(status === "declined" ? "Reason (the guest sees it)" : "Why is it cancelled? (the guest sees it)", status === "declined" ? "Not available on these dates" : "");
      if (r === null) return;
      note = r;
    }
    if (status === "no_show" && !confirm("Mark the guest as not arrived? The nights become free and no commission is charged.")) return;
    setBusy(b._id + status);
    try {
      await bookingApi.setStatus(b._id!, status, note);
      toast.success(status === "confirmed" ? "Confirmed — the guest has been told." : "Updated.");
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy("");
    }
  };

  const advance = async (b: Booking, v: "verified" | "rejected") => {
    setBusy(b._id + v);
    try {
      await bookingApi.setAdvance(b._id!, v);
      toast.success(v === "verified" ? "Advance marked received." : "The guest has been asked to check the payment.");
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy("");
    }
  };

  const dispute = async (b: Booking, decision: "upheld" | "rejected") => {
    setBusy(b._id + decision);
    try {
      await api.post(`/billing/admin/disputes/${b._id}`, { decision });
      toast.success(decision === "upheld" ? "Marked as stayed — it will be billed." : "Claim closed.");
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy("");
    }
  };

  const tabs = isAdmin ? [...TABS, { key: "disputes", label: "Disputes" }] : TABS;
  const site = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bookings"
        description="Answer requests, see who is arriving, and keep each stay up to date."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/dashboard/calendar"><CalendarDays className="mr-1.5 h-4 w-4" /> Calendar</Link>
            </Button>
            <Button onClick={() => setManualOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Phone booking</Button>
          </div>
        }
      />

      {stats && (
        /* Phones: one compact strip, so waiting requests are on the first screen. */
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 md:hidden">
          {[
            ["Requests", stats.requests, stats.requests ? "bg-amber-50 text-amber-800 ring-amber-200" : ""],
            ["Arriving today", stats.arrivals, ""],
            ["Staying", stats.staying, ""],
            ["Upcoming", stats.upcoming, ""],
            ["This month", rs(stats.month.revenue), "bg-emerald-50 text-emerald-800 ring-emerald-200"],
          ].map(([label, value, tone]) => (
            <div key={label as string} className={cn("shrink-0 rounded-2xl bg-background px-3.5 py-2 ring-1 ring-border", tone as string)}>
              <p className="text-[11.5px] font-medium opacity-75">{label}</p>
              <p className="text-[17px] font-bold leading-tight">{value}</p>
            </div>
          ))}
        </div>
      )}

      {stats && (
        <div className="hidden gap-3 md:grid md:grid-cols-5">
          <StatCard icon={BellRing} label="Requests" value={stats.requests} tone={stats.requests ? "warning" : "neutral"} />
          <StatCard icon={DoorOpen} label="Arriving today" value={stats.arrivals} />
          <StatCard icon={BedDouble} label="Staying now" value={stats.staying} />
          <StatCard icon={CalendarDays} label="Upcoming" value={stats.upcoming} />
          <StatCard icon={Wallet} label="This month" value={rs(stats.month.revenue)} tone="success" />
        </div>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => { setTab(t.key); setPage(1); setQ(""); }}
              className={cn("shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold transition", tab === t.key && !q ? "bg-primary text-white" : "bg-background text-foreground ring-1 ring-border hover:ring-primary/40")}
            >
              {t.label}
              {t.key === "requests" && stats?.requests ? <span className="ml-1.5 rounded-full bg-white/25 px-1.5 text-[12px]">{stats.requests}</span> : null}
              {t.key === "disputes" && stats?.disputes ? <span className="ml-1.5 rounded-full bg-rose-500 px-1.5 text-[12px] text-white">{stats.disputes}</span> : null}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {listings.length > 1 && (
            <select value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setPage(1); }} className={cn(input, "max-w-[220px]")}>
              <option value="">All guest houses</option>
              {listings.map((l) => (
                <option key={l._id} value={l._id}>{l.title}</option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name, phone or GH-…" className={cn(input, "w-[200px] pl-9")} />
          </div>
        </div>
      </div>

      {!data ? (
        <div className="grid min-h-[30vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : data.items.length === 0 ? (
        <DataCard>
          <div className="py-10 text-center">
            <p className="text-[16px] font-semibold">{tab === "requests" && !q ? "No requests waiting" : "Nothing here yet"}</p>
            <p className="mt-1 text-[14px] text-muted-foreground">New requests arrive as notifications; keep your calendar open so guests can book.</p>
          </div>
        </DataCard>
      ) : (
        <div className="space-y-3">
          {data.items.map((b) => (
            <DataCard key={b.ref}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1", STATUS_TONE[b.status])}>{STATUS_LABEL[b.status]}</span>
                    {b.source === "owner" && <span className="rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">Phone booking</span>}
                    {b.status === "pending" && b.expiresAt && <span className="text-[12.5px] font-semibold text-amber-700">Answer within {timeLeft(b.expiresAt)}</span>}
                    <span className="font-mono text-[12px] text-muted-foreground">{b.ref}</span>
                  </div>
                  <p className="text-[17px] font-bold">{b.guestName}</p>
                  <p className="text-[13.5px] text-muted-foreground">{b.propertyTitle}</p>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-primary" /> {fmtDay(b.checkIn, { weekday: "short", day: "numeric", month: "short" })} – {fmtDay(b.checkOut, { weekday: "short", day: "numeric", month: "short" })} · {b.nights} night{b.nights === 1 ? "" : "s"}</span>
                    <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" /> {b.guests}</span>
                    <span className="font-semibold">{rs(b.total)}</span>
                    {b.commissionPercent ? <span className="text-[12.5px] text-muted-foreground">{b.commissionPercent}% commission{b.commissionAmount ? ` · ${rs(b.commissionAmount)}` : ""}</span> : null}
                  </p>
                  {(b.arrivalTime || b.specialRequests) && (
                    <p className="text-[13.5px] text-muted-foreground">{[b.arrivalTime && `Arriving ${b.arrivalTime}`, b.specialRequests && `“${b.specialRequests}”`].filter(Boolean).join(" · ")}</p>
                  )}
                  {b.paymentMode === "advance" && (
                    <p className="text-[13.5px]">
                      Advance {rs(b.advanceAmount)} · <span className="font-semibold">{b.advanceStatus === "submitted" ? "screenshot sent" : b.advanceStatus === "verified" ? "received" : b.advanceStatus === "rejected" ? "not found" : "not sent yet"}</span>
                      {b.advanceProofUrl && (
                        <a href={b.advanceProofUrl} target="_blank" rel="noopener" className="ml-2 inline-flex items-center gap-1 font-semibold text-primary"><ImageIcon className="h-3.5 w-3.5" /> View</a>
                      )}
                    </p>
                  )}
                  {b.dispute === "open" && <p className="rounded-lg bg-rose-50 p-2 text-[13px] text-rose-700">Guest says they stayed{(b as any).disputeNote ? `: “${(b as any).disputeNote}”` : ""}</p>}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-[340px] lg:justify-end">
                  {(b.next ?? []).map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={s === "confirmed" || s === "checked_in" || s === "completed" ? "default" : "outline"}
                      className={cn(s === "confirmed" && "bg-emerald-600 hover:bg-emerald-700", (s === "declined" || s === "cancelled" || s === "no_show") && "text-rose-600")}
                      disabled={!!busy}
                      onClick={() => act(b, s)}
                    >
                      {busy === b._id + s ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : s === "confirmed" ? <Check className="mr-1 h-3.5 w-3.5" /> : null}
                      {ACTION_LABEL[s] ?? s}
                    </Button>
                  ))}
                  {b.advanceStatus === "submitted" && (
                    <>
                      <Button size="sm" variant="outline" disabled={!!busy} onClick={() => advance(b, "verified")}>Advance received</Button>
                      <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => advance(b, "rejected")}>Not received</Button>
                    </>
                  )}
                  <Button asChild size="sm" variant="outline">
                    <a href={`tel:${b.guestPhone.replace(/[^\d+]/g, "")}`}><Phone className="mr-1 h-3.5 w-3.5" /> Call</a>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href={waLink(b.guestPhone, `Assalam o Alaikum ${b.guestName.split(" ")[0]}, about your booking ${b.ref} at ${b.propertyTitle} (${fmtDay(b.checkIn)}).`)} target="_blank" rel="noopener"><MessageCircle className="mr-1 h-3.5 w-3.5" /> WhatsApp</a>
                  </Button>
                  {["pending", "confirmed", "checked_in"].includes(b.status) && (
                    <Button size="sm" variant="ghost" onClick={() => setEditing(b)}><Pencil className="mr-1 h-3.5 w-3.5" /> Dates</Button>
                  )}
                  {isAdmin && b.ownerLink && b.status === "pending" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => { navigator.clipboard.writeText(`New booking request ${b.ref} for ${b.propertyTitle}: ${b.guestName}, ${fmtDay(b.checkIn)} – ${fmtDay(b.checkOut)}, ${rs(b.total)}. Confirm or decline here (no login): ${site}${b.ownerLink}`); toast.success("Message for the owner copied — paste it in WhatsApp."); }}
                    >
                      <ExternalLink className="mr-1 h-3.5 w-3.5" /> Owner link
                    </Button>
                  )}
                  {isAdmin && b.dispute === "open" && (
                    <>
                      <Button size="sm" disabled={!!busy} onClick={() => dispute(b, "upheld")}>Guest stayed</Button>
                      <Button size="sm" variant="outline" disabled={!!busy} onClick={() => dispute(b, "rejected")}>Not upheld</Button>
                    </>
                  )}
                </div>
              </div>
            </DataCard>
          ))}
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-[13px] text-muted-foreground">Page {page} of {data.pages}</span>
              <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </div>
      )}

      <ManualBooking open={manualOpen} onClose={() => setManualOpen(false)} listings={listings} onDone={load} />
      <ChangeDates booking={editing} onClose={() => setEditing(null)} onDone={load} />
    </div>
  );
}

/** A stay the owner took by phone or at the door: it blocks the nights like any booking. */
function ManualBooking({ open, onClose, listings, onDone }: { open: boolean; onClose: () => void; listings: ManagedListing[]; onDone: () => void }) {
  const [f, setF] = useState({ propertyId: "", checkIn: "", checkOut: "", guestName: "", guestPhone: "", guests: 1, total: "", note: "" });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open && !f.propertyId && listings[0]) setF((v) => ({ ...v, propertyId: listings[0]!._id }));
  }, [open, listings, f.propertyId]);
  const save = async () => {
    setSaving(true);
    try {
      const r = await bookingApi.manual({ ...f, total: f.total === "" ? undefined : Number(f.total) });
      toast.success(`Added — ${r.ref}. Those nights are now blocked.`);
      onClose();
      onDone();
      setF((v) => ({ ...v, checkIn: "", checkOut: "", guestName: "", guestPhone: "", total: "", note: "" }));
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Add a phone booking</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <select className={input} value={f.propertyId} onChange={(e) => setF({ ...f, propertyId: e.target.value })}>
            {listings.map((l) => <option key={l._id} value={l._id}>{l.title}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[12.5px] font-semibold">Check-in<input type="date" className={input} value={f.checkIn} onChange={(e) => setF({ ...f, checkIn: e.target.value })} /></label>
            <label className="text-[12.5px] font-semibold">Check-out<input type="date" className={input} value={f.checkOut} onChange={(e) => setF({ ...f, checkOut: e.target.value })} /></label>
          </div>
          <input className={input} placeholder="Guest name" value={f.guestName} onChange={(e) => setF({ ...f, guestName: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={input} placeholder="Mobile" inputMode="tel" value={f.guestPhone} onChange={(e) => setF({ ...f, guestPhone: e.target.value })} />
            <input className={input} placeholder="Total (optional)" inputMode="numeric" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value.replace(/\D/g, "") })} />
          </div>
          <input className={input} placeholder="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          <p className="text-[12.5px] text-muted-foreground">No commission on bookings you add yourself.</p>
          <Button className="w-full" disabled={saving || !f.propertyId || !f.checkIn || !f.checkOut} onClick={save}>
            {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Add and block the nights
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ChangeDates({ booking, onClose, onDone }: { booking: Booking | null; onClose: () => void; onDone: () => void }) {
  const [ci, setCi] = useState("");
  const [co, setCo] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (booking) {
      setCi(booking.checkIn);
      setCo(booking.checkOut);
    }
  }, [booking]);
  const save = async () => {
    if (!booking) return;
    setSaving(true);
    try {
      await bookingApi.setDates(booking._id!, { checkIn: ci, checkOut: co });
      toast.success("Dates changed — the price was worked out again.");
      onClose();
      onDone();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog open={!!booking} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Change dates · {booking?.guestName}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[12.5px] font-semibold">Check-in<input type="date" className={input} value={ci} onChange={(e) => setCi(e.target.value)} /></label>
          <label className="text-[12.5px] font-semibold">Check-out<input type="date" className={input} value={co} onChange={(e) => setCo(e.target.value)} /></label>
        </div>
        <Button className="mt-3 w-full" disabled={saving || !ci || !co} onClick={save}>
          {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save new dates
        </Button>
      </DialogContent>
    </Dialog>
  );
}
